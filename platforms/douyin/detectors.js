(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.DouyinDetectors = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function detectDouyinPageType(_doc, urlString) {
    try {
      const url = new URL(urlString);
      if (url.hostname !== "www.douyin.com") {
        return null;
      }

      if (/^\/user\/[^/]+\/?$/i.test(url.pathname)) {
        return "user-videos";
      }
      if (/^\/root\/search\/[^/]+\/?$/i.test(url.pathname)) {
        return "search-results";
      }
      return null;
    } catch (_error) {
      return null;
    }
  }

  return {
    detectDouyinPageType,
  };
});
