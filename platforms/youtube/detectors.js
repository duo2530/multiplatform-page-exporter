(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.YouTubeDetectors = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com"]);

  function detectYouTubePageType(urlString) {
    try {
      const url = new URL(urlString);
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
