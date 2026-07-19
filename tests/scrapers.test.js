const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getScraperDefinition,
  inferScraperIdFromTemplateId,
  isPatternAllowedForScraper,
  isUrlAllowedForScraper,
} = require("../core/scrapers.js");

test("scraper catalog exposes douyin search metadata", () => {
  assert.deepEqual(getScraperDefinition("douyin-search-results"), {
    id: "douyin-search-results",
    label: "抖音搜索结果",
    platform: "douyin",
    allowedHosts: ["www.douyin.com"],
  });
});

test("scraper catalog enforces platform hosts", () => {
  assert.equal(
    isUrlAllowedForScraper(
      "douyin-search-results",
      "https://www.douyin.com/follow/search/程序员",
    ),
    true,
  );
  assert.equal(
    isUrlAllowedForScraper(
      "douyin-search-results",
      "https://www.youtube.com/results",
    ),
    false,
  );
  assert.equal(
    isPatternAllowedForScraper(
      "douyin-search-results",
      "*://www.douyin.com/custom/search/*",
    ),
    true,
  );
  assert.equal(
    isPatternAllowedForScraper("douyin-search-results", "*://example.com/*"),
    false,
  );
});

test("built-in template ids migrate to scraper ids", () => {
  assert.equal(
    inferScraperIdFromTemplateId("douyin-search-results"),
    "douyin-search-results",
  );
  assert.equal(
    inferScraperIdFromTemplateId("youtube-search-basic"),
    "youtube-search-results",
  );
  assert.equal(inferScraperIdFromTemplateId("template-123"), "");
});
