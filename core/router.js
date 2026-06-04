(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.PlatformRouter = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const UNSUPPORTED_ERROR = "当前页面暂不支持。请打开 YouTube 搜索结果页、YouTube 频道 /videos 页面，或 B 站 UP 主页投稿视频页后再试。";

  function createRouter(platforms) {
    const activePlatforms = Array.isArray(platforms) ? platforms : [];

    function scrapePage(doc, currentUrl) {
      for (const platform of activePlatforms) {
        if (!platform || typeof platform.detectPageType !== "function") {
          continue;
        }

        const pageType = platform.detectPageType(currentUrl);
        if (!pageType) {
          continue;
        }

        const scraper = platform.scrapers?.[pageType];
        if (!scraper || typeof scraper.scrape !== "function") {
          break;
        }

        return scraper.scrape(doc, {
          currentUrl,
          pageType,
          platform: platform.platform,
        });
      }

      return {
        ok: false,
        error: UNSUPPORTED_ERROR,
      };
    }

    return {
      scrapePage,
    };
  }

  function createDefaultRouter(globals) {
    const rootObject = globals || globalThis;
    return createRouter([
      {
        platform: "youtube",
        detectPageType: rootObject.YouTubeDetectors?.detectYouTubePageType,
        scrapers: {
          "search-results": rootObject.YouTubeSearchResultsPage,
          "channel-videos": rootObject.YouTubeChannelVideosPage,
        },
      },
      {
        platform: "bilibili",
        detectPageType: rootObject.BilibiliDetectors?.detectBilibiliPageType,
        scrapers: {
          "space-videos": rootObject.BilibiliSpaceVideosPage,
        },
      },
    ]);
  }

  return {
    UNSUPPORTED_ERROR,
    createDefaultRouter,
    createRouter,
  };
});
