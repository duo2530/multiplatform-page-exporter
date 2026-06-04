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
