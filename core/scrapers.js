(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ScraperCatalog = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SCRAPER_DEFINITIONS = [
    {
      id: "zhihu-user-articles",
      label: "知乎用户文章",
      platform: "zhihu",
      allowedHosts: ["www.zhihu.com"],
    },
    {
      id: "youtube-search-results",
      label: "YouTube 搜索结果",
      platform: "youtube",
      allowedHosts: ["www.youtube.com", "youtube.com"],
    },
    {
      id: "youtube-channel-videos",
      label: "YouTube 频道视频",
      platform: "youtube",
      allowedHosts: ["www.youtube.com", "youtube.com"],
    },
    {
      id: "bilibili-space-videos",
      label: "B 站投稿视频",
      platform: "bilibili",
      allowedHosts: ["space.bilibili.com"],
    },
    {
      id: "bilibili-video-multi-page",
      label: "B 站多 P / 合集播放页",
      platform: "bilibili",
      allowedHosts: ["www.bilibili.com"],
    },
    {
      id: "bilibili-search-results",
      label: "B 站搜索结果",
      platform: "bilibili",
      allowedHosts: ["search.bilibili.com"],
    },
    {
      id: "douyin-user-videos",
      label: "抖音用户主页",
      platform: "douyin",
      allowedHosts: ["www.douyin.com"],
    },
    {
      id: "douyin-search-results",
      label: "抖音搜索结果",
      platform: "douyin",
      allowedHosts: ["www.douyin.com"],
    },
    {
      id: "weread-reader",
      label: "微信读书阅读页",
      platform: "weread",
      allowedHosts: ["weread.qq.com"],
    },
    {
      id: "boss-job-search-results",
      label: "Boss 直聘职位搜索",
      platform: "boss",
      allowedHosts: ["www.zhipin.com"],
    },
  ];

  const TEMPLATE_SCRAPER_IDS = {
    "zhihu-user-articles": "zhihu-user-articles",
    "youtube-search-basic": "youtube-search-results",
    "youtube-channel-videos": "youtube-channel-videos",
    "bilibili-space-videos": "bilibili-space-videos",
    "bilibili-video-multi-page": "bilibili-video-multi-page",
    "bilibili-search-results": "bilibili-search-results",
    "douyin-user-videos": "douyin-user-videos",
    "douyin-search-results": "douyin-search-results",
    "weread-reader": "weread-reader",
    "boss-job-search-results": "boss-job-search-results",
  };

  function getScraperDefinition(scraperId) {
    return SCRAPER_DEFINITIONS.find((item) => item.id === scraperId) || null;
  }

  function inferScraperIdFromTemplateId(templateId) {
    return TEMPLATE_SCRAPER_IDS[templateId] || "";
  }

  function isUrlAllowedForScraper(scraperId, urlString) {
    const definition = getScraperDefinition(scraperId);
    try {
      const url = new URL(urlString);
      return Boolean(definition && definition.allowedHosts.includes(url.hostname));
    } catch (_error) {
      return false;
    }
  }

  function isPatternAllowedForScraper(scraperId, pattern) {
    const definition = getScraperDefinition(scraperId);
    const match = String(pattern || "")
      .trim()
      .match(/^(?:\*|https?):\/\/([^/*]+)(?:\/|$)/i);
    return Boolean(
      definition
      && match
      && definition.allowedHosts.includes(match[1].toLowerCase()),
    );
  }

  return {
    SCRAPER_DEFINITIONS,
    getScraperDefinition,
    inferScraperIdFromTemplateId,
    isPatternAllowedForScraper,
    isUrlAllowedForScraper,
  };
});
