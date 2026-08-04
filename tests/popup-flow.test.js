const test = require("node:test");
const assert = require("node:assert/strict");

const {
  prepareScrapeRequest,
} = require("../core/popup-flow.js");

test("prepareScrapeRequest matches template before building message", () => {
  const result = prepareScrapeRequest([
    {
      id: "douyin-search-results",
      name: "抖音搜索结果",
      scraperId: "douyin-search-results",
      urlPatterns: ["*://www.douyin.com/custom/search/*"],
    },
  ], "https://www.douyin.com/custom/search/程序员");

  assert.equal(result.ok, true);
  assert.equal(result.template.id, "douyin-search-results");
  assert.deepEqual(result.message, {
    type: "SCRAPE_CURRENT_PAGE",
    scraperId: "douyin-search-results",
    templateName: "抖音搜索结果",
    options: {},
  });
});

test("prepareScrapeRequest forwards Boss template options", () => {
  const template = {
    id: "boss-job-search-results",
    name: "Boss 直聘职位搜索",
    scraperId: "boss-job-search-results",
    urlPatterns: ["https://www.zhipin.com/web/geek/jobs*"],
    options: { includeHeadhunters: true },
  };
  const result = prepareScrapeRequest(
    [template],
    "https://www.zhipin.com/web/geek/jobs?query=java",
  );

  assert.deepEqual(result.message.options, { includeHeadhunters: true });
  assert.notEqual(result.message.options, template.options);
});

test("prepareScrapeRequest stops when no template matches", () => {
  const result = prepareScrapeRequest(
    [],
    "https://www.douyin.com/follow/search/程序员",
  );

  assert.equal(result.ok, false);
  assert.match(result.error, /没有匹配的抓取模板/);
  assert.equal(result.message, undefined);
});

test("prepareScrapeRequest rejects a migrated custom template without scraper type", () => {
  const result = prepareScrapeRequest([
    {
      id: "template-123",
      name: "旧自定义模板",
      scraperId: "",
      urlPatterns: ["*://www.douyin.com/follow/search/*"],
    },
  ], "https://www.douyin.com/follow/search/程序员");

  assert.equal(result.ok, false);
  assert.equal(result.template.name, "旧自定义模板");
  assert.match(result.error, /尚未选择抓取类型/);
});
