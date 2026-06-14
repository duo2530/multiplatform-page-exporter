(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  const api = factory();
  root.WeReadCanvasBridge = api;

  api.ensureWeReadCanvasHook(root, root);
  root.addEventListener("message", (event) => {
    if (event.source !== root) {
      return;
    }

    const data = event.data;
    if (data?.source !== "topic-assistant-extension-content-script" || data?.type !== "WEREAD_PAGE_CHARS_REQUEST") {
      return;
    }

    root.postMessage({
      source: "topic-assistant-extension-page-bridge",
      type: "WEREAD_PAGE_CHARS_RESPONSE",
      chars: api.readWeReadPageChars(root),
    }, root.location.origin);
  });
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const HOOK_FLAG = "__TOPIC_ASSISTANT_WEREAD_HOOK_INSTALLED__";
  const CHARS_KEY = "__TOPIC_ASSISTANT_WEREAD_PAGE_CHARS__";
  const LAST_RENDER_URL_KEY = "__TOPIC_ASSISTANT_WEREAD_LAST_RENDER_URL__";

  function normalizeWeReadCanvasPayload(chars) {
    return (chars || []).filter((item) => item && typeof item.t === "string")
      .map((item) => ({
        t: item.t,
        x: Number(item.x) || 0,
        y: Number(item.y) || 0,
      }));
  }

  function ensureWeReadCanvasHook(target, rootObject) {
    if (target?.[HOOK_FLAG]) {
      return;
    }

    target[CHARS_KEY] = [];
    target[LAST_RENDER_URL_KEY] = "";
    const context2d = rootObject?.CanvasRenderingContext2D?.prototype;
    if (!context2d?.fillText) {
      target[HOOK_FLAG] = true;
      return;
    }

    const originalFillText = context2d.fillText;
    context2d.fillText = function fillTextPatched(text, x, y) {
      if (typeof text === "string" && text.trim()) {
        const currentUrl = typeof rootObject?.location?.href === "string" ? rootObject.location.href : "";
        if (target[LAST_RENDER_URL_KEY] !== currentUrl) {
          target[CHARS_KEY] = [];
          target[LAST_RENDER_URL_KEY] = currentUrl;
        }
        target[CHARS_KEY].push({ t: text, x, y });
      }
      return originalFillText.apply(this, arguments);
    };
    target[HOOK_FLAG] = true;
  }

  function readWeReadPageChars(target) {
    return normalizeWeReadCanvasPayload(target?.[CHARS_KEY] || []);
  }

  return {
    CHARS_KEY,
    HOOK_FLAG,
    LAST_RENDER_URL_KEY,
    ensureWeReadCanvasHook,
    normalizeWeReadCanvasPayload,
    readWeReadPageChars,
  };
});
