(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./columns.js"),
      require("./scrapers.js"),
    );
    return;
  }

  root.ExportTemplates = factory(root.ExportColumns, root.ScraperCatalog);
})(typeof globalThis !== "undefined" ? globalThis : this, function (columnsModule, scrapersModule) {
  const STORAGE_KEY = "templates";
  const columnKeys = columnsModule.getDefaultColumnOrder();

  function buildTemplate(id, name, scraperId, urlPatterns, enabledKeys, options = {}) {
    return {
      id,
      name,
      scraperId,
      urlPatterns,
      options: JSON.parse(JSON.stringify(options)),
      columns: columnKeys.map((key) => ({
        key,
        enabled: enabledKeys.includes(key),
      })),
    };
  }

  const DEFAULT_TEMPLATES = [
    buildTemplate(
      "youtube-search-basic",
      "YouTube 搜索结果",
      "youtube-search-results",
      ["*://www.youtube.com/results*", "*://youtube.com/results*"],
      ["title", "viewCountText", "viewCountValue", "authorUrl", "contentUrl"],
    ),
    buildTemplate(
      "youtube-channel-videos",
      "YouTube 频道视频",
      "youtube-channel-videos",
      ["*://www.youtube.com/*/videos*", "*://youtube.com/*/videos*"],
      ["title", "viewCountText", "viewCountValue", "authorUrl", "contentUrl"],
    ),
    buildTemplate(
      "bilibili-space-videos",
      "B 站投稿视频",
      "bilibili-space-videos",
      ["*://space.bilibili.com/*/upload/video*"],
      ["title", "viewCountText", "viewCountValue", "durationText", "publishDateText", "contentUrl"],
    ),
    buildTemplate(
      "bilibili-video-multi-page",
      "B 站多 P 播放页",
      "bilibili-video-multi-page",
      ["*://www.bilibili.com/video/*"],
      ["title", "durationText", "contentUrl"],
    ),
    buildTemplate(
      "bilibili-search-results",
      "B 站搜索结果",
      "bilibili-search-results",
      ["*://search.bilibili.com/all*"],
      ["title", "viewCountText", "viewCountValue", "durationText", "publishDateText", "contentUrl"],
    ),
    buildTemplate(
      "douyin-user-videos",
      "抖音用户主页",
      "douyin-user-videos",
      ["*://www.douyin.com/user/*"],
      ["title", "contentUrl"],
    ),
    buildTemplate(
      "douyin-search-results",
      "抖音搜索结果",
      "douyin-search-results",
      [
        "*://www.douyin.com/root/search/*",
        "*://www.douyin.com/follow/search/*",
        "*://www.douyin.com/jingxuan/search/*",
      ],
      [
        "title",
        "contentType",
        "likeCountText",
        "likeCountValue",
        "authorName",
        "durationText",
        "publishDateText",
        "contentUrl",
      ],
    ),
    buildTemplate(
      "weread-reader",
      "微信读书阅读页",
      "weread-reader",
      ["*://weread.qq.com/web/reader/*"],
      ["title"],
    ),
    buildTemplate(
      "boss-job-search-results",
      "Boss 直聘职位搜索",
      "boss-job-search-results",
      ["https://www.zhipin.com/web/geek/jobs*"],
      [
        "jobTitle", "salaryText", "experienceText", "educationText",
        "companyName", "locationText", "jobUrl", "companyUrl",
      ],
      { includeHeadhunters: false },
    ),
    buildTemplate(
      "zhihu-user-articles",
      "知乎用户文章",
      "zhihu-user-articles",
      [
        "https://www.zhihu.com/people/*/posts*",
        "https://www.zhihu.com/org/*/posts*",
      ],
      ["title", "contentUrl"],
    ),
  ];

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function createUrlMatcher(pattern) {
    const regex = new RegExp(
      "^" + String(pattern || "").split("*").map(escapeRegExp).join(".*") + "$",
    );
    return function matchUrl(url) {
      return regex.test(url || "");
    };
  }

  function matchTemplateByUrl(templates, url) {
    for (const template of templates || []) {
      for (const pattern of template.urlPatterns || []) {
        if (createUrlMatcher(pattern)(url)) {
          return template;
        }
      }
    }

    return null;
  }

  function cloneTemplates(templates) {
    return JSON.parse(JSON.stringify(templates));
  }

  function normalizeTemplate(template, allColumnKeys) {
    const byKey = new Map(
      (template.columns || []).map((column) => [column.key, Boolean(column.enabled)]),
    );
    const columns = [];
    const normalizedOrder = (template.columns || [])
      .map((column) => column.key)
      .filter((key, index, list) => allColumnKeys.includes(key) && list.indexOf(key) === index);

    for (const key of normalizedOrder) {
      if (byKey.has(key)) {
        columns.push({ key, enabled: byKey.get(key) });
      }
    }

    for (const key of allColumnKeys) {
      if (!byKey.has(key)) {
        columns.push({ key, enabled: false });
      }
    }

    return {
      id: template.id,
      name: template.name,
      scraperId: template.scraperId
        || scrapersModule.inferScraperIdFromTemplateId(template.id),
      urlPatterns: Array.isArray(template.urlPatterns)
        ? template.urlPatterns.filter(Boolean)
        : [],
      options: template?.options && typeof template.options === "object"
        ? JSON.parse(JSON.stringify(template.options))
        : {},
      columns,
    };
  }

  async function loadTemplates(storage) {
    const result = await storage.get(STORAGE_KEY);
    const saved = result?.[STORAGE_KEY];

    if (!Array.isArray(saved) || saved.length === 0) {
      const defaults = cloneTemplates(DEFAULT_TEMPLATES);
      await storage.set({ [STORAGE_KEY]: defaults });
      return defaults;
    }

    const normalizedSaved = saved.map((template) =>
      normalizeTemplate(template, columnKeys),
    );
    const savedIds = new Set(normalizedSaved.map((template) => template.id));
    const missingDefaults = DEFAULT_TEMPLATES
      .filter((template) => !savedIds.has(template.id))
      .map((template) => normalizeTemplate(template, columnKeys));
    const templates = normalizedSaved.concat(missingDefaults);

    if (missingDefaults.length > 0) {
      await storage.set({ [STORAGE_KEY]: templates });
    }

    return templates;
  }

  async function saveTemplates(storage, templates) {
    for (const template of templates || []) {
      if (!(template.columns || []).some((column) => column.enabled)) {
        throw new Error("每个模板至少启用一列。");
      }

      const definition = scrapersModule.getScraperDefinition(template.scraperId);
      if (!definition) {
        throw new Error(`模板“${template.name || "未命名模板"}”必须选择抓取类型。`);
      }
      for (const pattern of template.urlPatterns || []) {
        if (!scrapersModule.isPatternAllowedForScraper(template.scraperId, pattern)) {
          throw new Error(
            `URL 规则“${pattern}”与抓取类型“${definition.label}”的平台不一致。`,
          );
        }
      }
    }

    const normalized = (templates || []).map((template) =>
      normalizeTemplate(template, columnKeys),
    );
    await storage.set({ [STORAGE_KEY]: normalized });
    return normalized;
  }

  return {
    DEFAULT_TEMPLATES,
    STORAGE_KEY,
    createUrlMatcher,
    loadTemplates,
    matchTemplateByUrl,
    saveTemplates,
  };
});
