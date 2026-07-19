(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.PlatformRouter = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const debug = globalThis.ExtensionDebug;
  const UNSUPPORTED_ERROR = "当前页面暂不支持。请打开 YouTube 搜索结果页、YouTube 频道 /videos 页面、B 站 UP 主页投稿视频页、B 站多 P 播放页、抖音用户主页、抖音搜索结果页，或微信读书阅读页后再试。";

  function createRouter(platforms) {
    const activePlatforms = Array.isArray(platforms) ? platforms : [];

    function scrapePage(doc, currentUrl, extraContext) {
      for (const platform of activePlatforms) {
        if (!platform || typeof platform.detectPageType !== "function") {
          continue;
        }

        const pageType = platform.detectPageType(doc, currentUrl);
        debug?.log?.("router detectPageType result", {
          url: currentUrl,
          platform: platform.platform,
          pageType: pageType || "",
        });
        if (!pageType) {
          continue;
        }

        const scraper = platform.scrapers?.[pageType];
        if (!scraper || typeof scraper.scrape !== "function") {
          debug?.log?.("router missing scraper for pageType", {
            url: currentUrl,
            platform: platform.platform,
            pageType,
          });
          break;
        }

        const result = scraper.scrape(doc, {
          currentUrl,
          pageType,
          platform: platform.platform,
          ...(extraContext || {}),
        });
        debug?.log?.("router scraper result", {
          url: currentUrl,
          platform: platform.platform,
          pageType,
          ok: result?.ok,
          total: result?.total || 0,
          error: result?.error || "",
        });
        return result;
      }

      debug?.log?.("router unsupported page", {
        url: currentUrl,
      });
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
          "video-multi-page": rootObject.BilibiliMultiPageVideoPage,
          "search-results": rootObject.BilibiliSearchResultsPage,
        },
      },
      {
        platform: "weread",
        detectPageType: rootObject.WeReadDetectors?.detectWeReadPageType,
        scrapers: {
          reader: rootObject.WeReadReaderPage,
        },
      },
      {
        platform: "douyin",
        detectPageType: rootObject.DouyinDetectors?.detectDouyinPageType,
        scrapers: {
          "user-videos": rootObject.DouyinUserVideosPage,
          "search-results": rootObject.DouyinSearchResultsPage,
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
