const test = require("node:test");
const assert = require("node:assert/strict");

const weread = require("../platforms/weread/reader.js");

test("buildWeReadPageText joins current page chars by y/x order", () => {
  const result = weread.buildWeReadPageText([
    { t: "你", x: 10, y: 10 },
    { t: "好", x: 20, y: 10 },
    { t: "世", x: 10, y: 30 },
    { t: "界", x: 20, y: 30 },
  ]);

  assert.equal(result, "你好\n世界");
});

test("buildPreviewText trims to 50 characters", () => {
  const text = "甲".repeat(60);
  assert.equal(weread.buildPreviewText(text), "甲".repeat(50));
});

test("scrape returns explicit error when current page text is empty", () => {
  const result = weread.scrape({}, {
    currentUrl: "https://weread.qq.com/web/reader/mock",
    platform: "weread",
    pageType: "reader",
    pageChars: [],
  });

  assert.equal(result.ok, false);
  assert.match(result.error, /翻页|切换章节|新的绘制/);
});
