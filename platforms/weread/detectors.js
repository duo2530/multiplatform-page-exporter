(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.WeReadDetectors = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function detectWeReadPageType(_doc, urlString) {
    try {
      const url = new URL(urlString);
      if (url.hostname !== "weread.qq.com") {
        return null;
      }

      return /^\/web\/reader\/.+$/i.test(url.pathname) ? "reader" : null;
    } catch (_error) {
      return null;
    }
  }

  return {
    detectWeReadPageType,
  };
});
