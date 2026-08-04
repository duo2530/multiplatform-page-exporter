(function () {
  const extractor = globalThis.ExtractorUtils;
  const debug = globalThis.ExtensionDebug;
  const routerFactory = globalThis.PlatformRouter;
  if (!routerFactory) {
    return;
  }

  debug?.ensureDefaultFlag?.(globalThis);
  const router = routerFactory.createDefaultRouter(globalThis);

  function isBilibiliVideoPage(urlString) {
    try {
      const url = new URL(urlString);
      return url.hostname === "www.bilibili.com" && /^\/video\/BV[0-9A-Za-z]+\/?$/i.test(url.pathname);
    } catch (_error) {
      return false;
    }
  }

  function isWeReadReaderPage(urlString) {
    try {
      const url = new URL(urlString);
      return url.hostname === "weread.qq.com" && /^\/web\/reader\/.+$/i.test(url.pathname);
    } catch (_error) {
      return false;
    }
  }

  function cacheBilibiliInitialState(state) {
    const cacheKey = extractor?.BILIBILI_STATE_CACHE_KEY || "__TOPIC_ASSISTANT_PAGE_STATE_CACHE__";
    if (!globalThis[cacheKey]) {
      globalThis[cacheKey] = {};
    }
    globalThis[cacheKey].bilibiliInitialState = state || null;
  }

  function requestBilibiliInitialStateFromPage() {
    return new Promise((resolve) => {
      const timeoutMs = 1500;
      const bridgeUrl = chrome.runtime.getURL("page-bridge/bilibili-state.js");

      function cleanup(script, handler, timer) {
        window.removeEventListener("message", handler);
        if (timer) {
          clearTimeout(timer);
        }
        if (script?.parentNode) {
          script.parentNode.removeChild(script);
        }
      }

      const handler = (event) => {
        if (event.source !== window) {
          return;
        }

        const data = event.data;
        if (data?.source !== "topic-assistant-extension-page-bridge" || data?.type !== "BILIBILI_INITIAL_STATE") {
          return;
        }

        cleanup(script, handler, timer);
        resolve(data.state || null);
      };

      const script = document.createElement("script");
      script.src = bridgeUrl;
      script.async = false;
      script.onload = () => {
        debug?.log?.("content bilibili state bridge script loaded", {
          bridgeUrl,
        });
      };
      script.onerror = () => {
        cleanup(script, handler, timer);
        resolve(null);
      };

      const timer = window.setTimeout(() => {
        cleanup(script, handler, timer);
        resolve(null);
      }, timeoutMs);

      window.addEventListener("message", handler);
      (document.head || document.documentElement).appendChild(script);
    });
  }

  let wereadBridgeLoaded = false;

  function ensureWeReadCanvasBridge() {
    return new Promise((resolve) => {
      if (wereadBridgeLoaded) {
        resolve(true);
        return;
      }

      const bridgeUrl = chrome.runtime.getURL("page-bridge/weread-canvas.js");
      const script = document.createElement("script");
      script.src = bridgeUrl;
      script.async = false;
      script.onload = () => {
        debug?.log?.("content weread canvas bridge script loaded", {
          bridgeUrl,
        });
        wereadBridgeLoaded = true;
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
        resolve(true);
      };
      script.onerror = () => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
        resolve(false);
      };

      (document.head || document.documentElement).appendChild(script);
    });
  }

  function requestWeReadPageCharsFromPage() {
    return new Promise((resolve) => {
      const timeoutMs = 1500;

      function cleanup(handler, timer) {
        window.removeEventListener("message", handler);
        if (timer) {
          clearTimeout(timer);
        }
      }

      const handler = (event) => {
        if (event.source !== window) {
          return;
        }

        const data = event.data;
        if (data?.source !== "topic-assistant-extension-page-bridge" || data?.type !== "WEREAD_PAGE_CHARS_RESPONSE") {
          return;
        }

        cleanup(handler, timer);
        resolve(Array.isArray(data.chars) ? data.chars : []);
      };

      const timer = window.setTimeout(() => {
        cleanup(handler, timer);
        resolve([]);
      }, timeoutMs);

      window.addEventListener("message", handler);
      window.postMessage({
        source: "topic-assistant-extension-content-script",
        type: "WEREAD_PAGE_CHARS_REQUEST",
      }, window.location.origin);
    });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "SCRAPE_CURRENT_PAGE") {
      return false;
    }

    (async () => {
      debug?.log?.("content received scrape request", {
        messageType: message?.type,
        url: globalThis.location.href,
      });

      if (message.scraperId === "bilibili-video-multi-page") {
        const bridgedState = await requestBilibiliInitialStateFromPage();
        cacheBilibiliInitialState(bridgedState);
        debug?.log?.("content cached bilibili initial state from page bridge", {
          hasState: Boolean(bridgedState),
          pageCount: bridgedState?.videoData?.pages?.length || 0,
          title: bridgedState?.videoData?.title || "",
        });
      }

      let extraContext = null;
      if (message.scraperId === "weread-reader") {
        const bridgeLoaded = await ensureWeReadCanvasBridge();
        const pageChars = bridgeLoaded ? await requestWeReadPageCharsFromPage() : [];
        extraContext = { pageChars };
        debug?.log?.("content read weread page chars", {
          bridgeLoaded,
          charCount: pageChars.length,
          url: globalThis.location.href,
        });
      }

      const response = router.scrapePage(document, globalThis.location.href, {
        ...(extraContext || {}),
        scraperId: message.scraperId,
        templateName: message.templateName,
        options: message.options && typeof message.options === "object"
          ? message.options
          : {},
      });
      debug?.log?.("content sending scrape response", {
        ok: response?.ok,
        pageType: response?.pageType || "",
        platform: response?.platform || "",
        total: response?.total || 0,
        error: response?.error || "",
      });
      sendResponse(response);
    })().catch((error) => {
      debug?.log?.("content scrape request failed", {
        message: error?.message || String(error),
      });
      sendResponse({
        ok: false,
        error: error?.message || "抓取失败",
      });
    });
    return true;
  });
})();
