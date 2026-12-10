(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./scrapers.js"));
    return;
  }

  root.PlatformRouter = factory(root.ScraperCatalog);
})(typeof globalThis !== "undefined" ? globalThis : this, function (scraperCatalog) {
  const debug = typeof globalThis !== "undefined"
    ? globalThis.ExtensionDebug
    : null;
  const UNSUPPORTED_ERROR = "没有指定有效的抓取类型。";

  function createRouter(registrations) {
    const activeRegistrations = registrations || {};

    function scrapePage(doc, currentUrl, extraContext) {
      const scraperId = extraContext?.scraperId || "";
      const definition = scraperCatalog.getScraperDefinition(scraperId);
      if (!definition) {
        return {
          ok: false,
          error: UNSUPPORTED_ERROR,
        };
      }

      if (!scraperCatalog.isUrlAllowedForScraper(scraperId, currentUrl)) {
        return {
          ok: false,
          error: `抓取类型“${definition.label}”不能在当前域名运行。`,
        };
      }

      const registration = activeRegistrations[scraperId];
      if (!registration?.scraper || typeof registration.scraper.scrape !== "function") {
        return {
          ok: false,
          error: `抓取类型“${definition.label}”尚未加载。`,
        };
      }

      const context = {
        ...(extraContext || {}),
        currentUrl,
        scraperId,
        platform: registration.platform,
        pageType: registration.pageType,
      };
      const result = registration.scraper.scrape(doc, context);
      debug?.log?.("router scraper result", {
        url: currentUrl,
        scraperId,
        platform: registration.platform,
        pageType: registration.pageType,
        ok: result?.ok,
        total: result?.total || 0,
        error: result?.error || "",
      });
      return result;
    }

    return {
      scrapePage,
    };
  }

  function createDefaultRouter(globals) {
    const rootObject = globals || globalThis;
    return createRouter({
      "zhihu-user-articles": {
        platform: "zhihu",
        pageType: "user-articles",
        scraper: rootObject.ZhihuUserArticlesPage,
      },
      "youtube-search-results": {
        platform: "youtube",
        pageType: "search-results",
        scraper: rootObject.YouTubeSearchResultsPage,
      },
      "youtube-channel-videos": {
        platform: "youtube",
        pageType: "channel-videos",
        scraper: rootObject.YouTubeChannelVideosPage,
      },
      "bilibili-space-videos": {
        platform: "bilibili",
        pageType: "space-videos",
        scraper: rootObject.BilibiliSpaceVideosPage,
      },
      "bilibili-video-multi-page": {
        platform: "bilibili",
        pageType: "video-multi-page",
        scraper: rootObject.BilibiliMultiPageVideoPage,
      },
      "bilibili-search-results": {
        platform: "bilibili",
        pageType: "search-results",
        scraper: rootObject.BilibiliSearchResultsPage,
      },
      "weread-reader": {
        platform: "weread",
        pageType: "reader",
        scraper: rootObject.WeReadReaderPage,
      },
      "douyin-user-videos": {
        platform: "douyin",
        pageType: "user-videos",
        scraper: rootObject.DouyinUserVideosPage,
      },
      "douyin-search-results": {
        platform: "douyin",
        pageType: "search-results",
        scraper: rootObject.DouyinSearchResultsPage,
      },
      "boss-job-search-results": {
        platform: "boss",
        pageType: "job-search-results",
        scraper: rootObject.BossJobSearchResultsPage,
      },
    });
  }

  return {
    UNSUPPORTED_ERROR,
    createDefaultRouter,
    createRouter,
  };
});
