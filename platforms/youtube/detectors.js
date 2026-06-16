(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.YouTubeDetectors = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com"]);

  function detectYouTubePageType(_doc, urlString) {
    const targetUrl = typeof urlString === "string" ? urlString : _doc;
    try {
      const url = new URL(targetUrl);
      if (!YOUTUBE_HOSTS.has(url.hostname)) {
        return null;
      }

      if (/^\/results\/?$/i.test(url.pathname)) {
        return "search-results";
      }

      if (/\/videos(?:\/)?$/i.test(url.pathname)) {
        return "channel-videos";
      }

      return null;
    } catch (_error) {
      return null;
    }
  }

  return {
    detectYouTubePageType,
  };
});
