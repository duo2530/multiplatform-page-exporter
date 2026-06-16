(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../../lib/extractor.js"));
    return;
  }

  root.BilibiliDetectors = factory(root.ExtractorUtils);
})(typeof globalThis !== "undefined" ? globalThis : this, function (extractor) {
  const debug = globalThis.ExtensionDebug;
  const BILIBILI_HOSTS = new Set(["space.bilibili.com", "www.bilibili.com", "search.bilibili.com"]);

  function hasMultipleVideoPages(doc) {
    const pages = extractor?.resolveBilibiliInitialState?.(doc, globalThis)?.videoData?.pages;
    debug?.log?.("bilibili detector checked multi-page state", {
      pageCount: Array.isArray(pages) ? pages.length : 0,
    });
    return Array.isArray(pages) && pages.length > 1;
  }

  function detectBilibiliPageType(doc, urlString) {
    try {
      const url = new URL(urlString);
      if (!BILIBILI_HOSTS.has(url.hostname)) {
        return null;
      }

      if (url.hostname === "search.bilibili.com" && /^\/all\/?$/i.test(url.pathname)) {
        debug?.log?.("bilibili detector matched search-results", {
          url: urlString,
        });
        return "search-results";
      }

      if (/^\/\d+\/upload\/video\/?$/i.test(url.pathname)) {
        debug?.log?.("bilibili detector matched space-videos", {
          url: urlString,
        });
        return "space-videos";
      }

      if (/^\/video\/BV[0-9A-Za-z]+\/?$/i.test(url.pathname) && hasMultipleVideoPages(doc)) {
        debug?.log?.("bilibili detector matched video-multi-page", {
          url: urlString,
        });
        return "video-multi-page";
      }

      debug?.log?.("bilibili detector found no supported pageType", {
        url: urlString,
        pathname: url.pathname,
      });
      return null;
    } catch (_error) {
      return null;
    }
  }

  return {
    detectBilibiliPageType,
    hasMultipleVideoPages,
  };
});
