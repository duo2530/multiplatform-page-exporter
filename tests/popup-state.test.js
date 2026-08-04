const test = require("node:test");
const assert = require("node:assert/strict");

const {
  resolvePopupState,
} = require("../core/popup-state.js");

test("resolvePopupState returns no-template state for supported page without template", () => {
  const state = resolvePopupState({
    scrapeResult: {
      ok: true,
      currentUrl: "https://www.youtube.com/results?search_query=test",
      records: [{ title: "Alpha" }],
      total: 1,
    },
    template: null,
  });

  assert.equal(state.kind, "no-template");
  assert.match(state.message, /没有匹配的导出模板/);
});

test("resolvePopupState returns ready state when template projection exists", () => {
  const state = resolvePopupState({
    scrapeResult: {
      ok: true,
      currentUrl: "https://www.youtube.com/results?search_query=test",
      records: [{ title: "Alpha" }],
      total: 1,
    },
    template: { id: "youtube-search-basic" },
    projected: {
      columns: [{ key: "title", label: "标题" }],
      rows: [{ title: "Alpha" }],
    },
  });

  assert.equal(state.kind, "ready");
  assert.equal(state.columns[0].key, "title");
  assert.equal(state.rows[0].title, "Alpha");
});

test("resolvePopupState reports filtered Boss headhunter count", () => {
  const state = resolvePopupState({
    scrapeResult: {
      ok: true,
      records: [{ jobTitle: "Java" }],
      total: 67,
      filteredHeadhunterCount: 3,
    },
    template: { id: "boss-job-search-results" },
    projected: {
      columns: [{ key: "jobTitle", label: "职位" }],
      rows: [{ jobTitle: "Java" }],
    },
  });
  assert.equal(state.kind, "ready");
  assert.equal(state.message, "已抓取 67 条，已排除 3 条猎头职位");
});

test("resolvePopupState returns ready-text for text payload", () => {
  const state = resolvePopupState({
    scrapeResult: {
      ok: true,
      platform: "weread",
      pageType: "reader",
      mode: "text",
      previewText: "这是预览",
      textContent: "这是完整文本",
    },
    template: null,
    projected: null,
  });

  assert.equal(state.kind, "ready-text");
  assert.equal(state.previewText, "这是预览");
  assert.equal(state.textContent, "这是完整文本");
});

test("resolvePopupState distinguishes a matched template with no content", () => {
  const state = resolvePopupState({
    scrapeResult: {
      ok: false,
      error: "没有有效记录",
    },
    template: {
      id: "douyin-search-results",
      name: "抖音搜索结果",
    },
  });

  assert.equal(state.kind, "matched-empty");
  assert.match(state.message, /已匹配“抖音搜索结果”模板/);
  assert.match(state.message, /没有识别到可导出的内容/);
});
