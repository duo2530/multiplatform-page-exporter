(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.BilibiliDetectors = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const BILIBILI_HOSTS = new Set(["space.bilibili.com"]);

  function detectBilibiliPageType(urlString) {
    try {
      const url = new URL(urlString);
      if (!BILIBILI_HOSTS.has(url.hostname)) {
        return null;
      }

      if (/^\/\d+\/upload\/video\/?$/i.test(url.pathname)) {
        return "space-videos";
      }

      return null;
    } catch (_error) {
      return null;
    }
  }

  return {
    detectBilibiliPageType,
  };
});
