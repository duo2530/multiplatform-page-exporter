const test = require("node:test");
const assert = require("node:assert/strict");

const {
  DEFAULT_TEMPLATES,
  createUrlMatcher,
  loadTemplates,
  matchTemplateByUrl,
  saveTemplates,
} = require("../core/templates.js");

test("templates exposes defaults for supported video platforms", () => {
  assert.equal(DEFAULT_TEMPLATES.length, 9);
  assert.equal(DEFAULT_TEMPLATES[0].name, "YouTube 搜索结果");
  assert.match(DEFAULT_TEMPLATES[2].urlPatterns[0], /space\.bilibili\.com/);
  assert.match(DEFAULT_TEMPLATES[3].urlPatterns[0], /www\.bilibili\.com\/video/);
  assert.equal(
    DEFAULT_TEMPLATES[2].columns.some(
      (column) => column.key === "publishDateText" && column.enabled,
    ),
    true,
  );
  const searchTemplate = DEFAULT_TEMPLATES.find((template) => template.id === "bilibili-search-results");
  assert.ok(searchTemplate);
  assert.deepEqual(
    searchTemplate.columns.filter((column) => column.enabled).map((column) => column.key),
    ["title", "viewCountText", "viewCountValue", "durationText", "publishDateText", "contentUrl"],
  );
  assert.match(searchTemplate.urlPatterns[0], /search\.bilibili\.com\/all/);

  const douyinTemplate = DEFAULT_TEMPLATES.find(
    (template) => template.id === "douyin-user-videos",
  );
  assert.ok(douyinTemplate);
  assert.deepEqual(
    douyinTemplate.columns
      .filter((column) => column.enabled)
      .map((column) => column.key),
    ["title", "contentUrl"],
  );
  assert.deepEqual(douyinTemplate.urlPatterns, ["*://www.douyin.com/user/*"]);

  const douyinSearchTemplate = DEFAULT_TEMPLATES.find(
    (template) => template.id === "douyin-search-results",
  );
  assert.ok(douyinSearchTemplate);
  assert.deepEqual(
    douyinSearchTemplate.columns
      .filter((column) => column.enabled)
      .map((column) => column.key),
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
  );
  assert.deepEqual(
    douyinSearchTemplate.urlPatterns,
    [
      "*://www.douyin.com/root/search/*",
      "*://www.douyin.com/follow/search/*",
      "*://www.douyin.com/jingxuan/search/*",
    ],
  );
});

test("default Boss template owns columns and excludes headhunters", () => {
  const template = DEFAULT_TEMPLATES.find((item) => item.id === "boss-job-search-results");
  assert.equal(template.scraperId, "boss-job-search-results");
  assert.deepEqual(template.urlPatterns, ["https://www.zhipin.com/web/geek/jobs*"]);
  assert.deepEqual(
    template.columns.filter((column) => column.enabled).map((column) => column.key),
    [
      "jobTitle", "salaryText", "experienceText", "educationText",
      "companyName", "locationText", "jobUrl", "companyUrl",
    ],
  );
  assert.deepEqual(template.options, { includeHeadhunters: false });
});

test("douyin search template owns scraper and default route variants", () => {
  const template = DEFAULT_TEMPLATES.find(
    (item) => item.id === "douyin-search-results",
  );
  assert.equal(template.scraperId, "douyin-search-results");
  assert.deepEqual(template.urlPatterns, [
    "*://www.douyin.com/root/search/*",
    "*://www.douyin.com/follow/search/*",
    "*://www.douyin.com/jingxuan/search/*",
  ]);
});

test("templates include a weread reader route for preflight matching", () => {
  const template = DEFAULT_TEMPLATES.find(
    (item) => item.id === "weread-reader",
  );
  assert.equal(template.scraperId, "weread-reader");
  assert.deepEqual(template.urlPatterns, ["*://weread.qq.com/web/reader/*"]);
});

test("loadTemplates migrates known templates and preserves unknown custom templates", async () => {
  const storage = {
    async get() {
      return {
        templates: [
          {
            id: "douyin-search-results",
            name: "我的抖音模板",
            urlPatterns: ["*://www.douyin.com/custom/search/*"],
            columns: [{ key: "title", enabled: true }],
          },
          {
            id: "template-123",
            name: "旧自定义模板",
            urlPatterns: ["*://www.douyin.com/other/*"],
            columns: [{ key: "title", enabled: true }],
          },
        ],
      };
    },
    async set() {},
  };

  const templates = await loadTemplates(storage);
  assert.equal(templates[0].scraperId, "douyin-search-results");
  assert.deepEqual(templates[0].options, {});
  assert.deepEqual(templates[0].urlPatterns, [
    "*://www.douyin.com/custom/search/*",
  ]);
  assert.equal(templates[1].scraperId, "");
  assert.deepEqual(templates[1].options, {});
});

test("createUrlMatcher supports wildcard matching", () => {
  const matcher = createUrlMatcher("*://www.youtube.com/results*");
  assert.equal(matcher("https://www.youtube.com/results?search_query=test"), true);
  assert.equal(matcher("https://www.youtube.com/@abc/videos"), false);
});

test("matchTemplateByUrl returns first matched template by list order", () => {
  const templates = [
    { id: "first", urlPatterns: ["*://www.youtube.com/*"] },
    { id: "second", urlPatterns: ["*://www.youtube.com/results*"] },
  ];

  const matched = matchTemplateByUrl(
    templates,
    "https://www.youtube.com/results?search_query=test",
  );
  assert.equal(matched.id, "first");
});

test("loadTemplates initializes defaults when storage is empty", async () => {
  const calls = [];
  const storage = {
    async get() {
      return {};
    },
    async set(value) {
      calls.push(value);
    },
  };

  const templates = await loadTemplates(storage);

  assert.equal(templates.length, 9);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].templates.length, 9);
});

test("loadTemplates appends missing defaults without replacing saved templates", async () => {
  const calls = [];
  const savedTemplate = {
    id: "youtube-search-basic",
    name: "我的 YouTube 模板",
    urlPatterns: ["*://www.youtube.com/results*"],
    columns: [
      { key: "contentUrl", enabled: true },
      { key: "title", enabled: true },
    ],
  };
  const storage = {
    async get() {
      return { templates: [savedTemplate] };
    },
    async set(value) {
      calls.push(value);
    },
  };

  const templates = await loadTemplates(storage);
  const preserved = templates.find((template) => template.id === savedTemplate.id);
  const douyinTemplate = templates.find(
    (template) => template.id === "douyin-user-videos",
  );

  assert.equal(preserved.name, "我的 YouTube 模板");
  assert.deepEqual(
    preserved.columns.slice(0, 2).map((column) => column.key),
    ["contentUrl", "title"],
  );
  assert.equal(
    preserved.columns.find((column) => column.key === "likeCountText").enabled,
    false,
  );
  assert.equal(
    preserved.columns.find((column) => column.key === "authorName").enabled,
    false,
  );
  assert.ok(douyinTemplate);
  assert.deepEqual(
    douyinTemplate.columns
      .filter((column) => column.enabled)
      .map((column) => column.key),
    ["title", "contentUrl"],
  );
  assert.equal(calls.length, 1);
});

test("saveTemplates rejects templates with no enabled columns", async () => {
  const storage = {
    async set() {},
  };

  await assert.rejects(
    saveTemplates(storage, [
      {
        id: "broken",
        name: "Broken",
        urlPatterns: ["*://example.com/*"],
        columns: [{ key: "title", enabled: false }],
      },
    ]),
    /至少启用一列/,
  );
});

test("saveTemplates rejects a template without scraper type", async () => {
  await assert.rejects(
    saveTemplates({ async set() {} }, [
      {
        id: "template-123",
        name: "旧自定义模板",
        scraperId: "",
        urlPatterns: ["*://www.douyin.com/other/*"],
        columns: [{ key: "title", enabled: true }],
      },
    ]),
    /必须选择抓取类型/,
  );
});

test("saveTemplates rejects cross-platform url rules", async () => {
  await assert.rejects(
    saveTemplates({ async set() {} }, [
      {
        id: "douyin-search-results",
        name: "抖音搜索结果",
        scraperId: "douyin-search-results",
        urlPatterns: ["*://www.youtube.com/results*"],
        columns: [{ key: "title", enabled: true }],
      },
    ]),
    /平台不一致/,
  );
});

test("saveTemplates preserves custom column order", async () => {
  let savedValue = null;
  const storage = {
    async set(value) {
      savedValue = value;
    },
  };

  await saveTemplates(storage, [
      {
        id: "bilibili-video-multi-page",
        name: "B 站多 P 播放页",
        scraperId: "bilibili-video-multi-page",
        urlPatterns: ["*://www.bilibili.com/video/*"],
      columns: [
        { key: "title", enabled: true },
        { key: "contentUrl", enabled: true },
        { key: "durationText", enabled: true },
      ],
    },
  ]);

  assert.deepEqual(
    savedValue.templates[0].columns.slice(0, 3).map((column) => column.key),
    ["title", "contentUrl", "durationText"],
  );
});

test("saveTemplates preserves Boss headhunter option", async () => {
  let savedValue = null;
  const storage = {
    async set(value) {
      savedValue = value;
    },
  };

  const templates = await saveTemplates(storage, [
    {
      id: "boss-job-search-results",
      name: "Boss 直聘职位搜索",
      scraperId: "boss-job-search-results",
      urlPatterns: ["https://www.zhipin.com/web/geek/jobs*"],
      columns: [{ key: "jobTitle", enabled: true }],
      options: { includeHeadhunters: true },
    },
  ]);

  assert.deepEqual(templates[0].options, { includeHeadhunters: true });
  assert.deepEqual(savedValue.templates[0].options, { includeHeadhunters: true });
});
