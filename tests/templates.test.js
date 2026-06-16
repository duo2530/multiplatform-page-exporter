const test = require("node:test");
const assert = require("node:assert/strict");

const {
  DEFAULT_TEMPLATES,
  createUrlMatcher,
  loadTemplates,
  matchTemplateByUrl,
  saveTemplates,
} = require("../core/templates.js");

test("templates exposes defaults for youtube and bilibili", () => {
  assert.equal(DEFAULT_TEMPLATES.length, 5);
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

  assert.equal(templates.length, 5);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].templates.length, 5);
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
