const test = require("node:test");
const assert = require("node:assert/strict");
const { createDefaultRouter } = require("../core/router.js");
const { DEFAULT_TEMPLATES } = require("../core/templates.js");
const { prepareScrapeRequest } = require("../core/popup-flow.js");
const { projectRecordsForTemplate } = require("../core/projection.js");
const ZhihuUserArticlesPage = require("../platforms/zhihu/user-articles.js");

const router = createDefaultRouter({ ZhihuUserArticlesPage });
const organizationUrl = "https://www.zhihu.com/org/teng-xun-ji-zhu-gong-cheng/posts";

test("Zhihu profile article templates export only canonical article titles and links", () => {
  const doc = {
    querySelectorAll(selector) {
      assert.equal(selector, "#Profile-posts .ArticleItem .ContentItem-title a[href]");
      return [
        [" 第一篇 ", "//zhuanlan.zhihu.com/p/2113281837405565984"],
        ["重复文章", "https://zhuanlan.zhihu.com/p/2113281837405565984/?from=profile"],
        ["外站地址", "https://example.com/p/123"],
        ["问题", "https://www.zhihu.com/question/123"],
        [" ", "//zhuanlan.zhihu.com/p/456"],
        ["第二篇", "https://zhuanlan.zhihu.com/p/2112203944206276167#section"],
      ].map(([textContent, href]) => ({ textContent, getAttribute: () => href }));
    },
  };

  for (const url of [organizationUrl, "https://www.zhihu.com/people/example/posts/?page=2"]) {
    const { template, message } = prepareScrapeRequest(DEFAULT_TEMPLATES, url);
    const result = router.scrapePage(doc, url, message);
    assert.equal(result.ok, true);
    assert.equal(result.pageType, "user-articles");
    const projected = projectRecordsForTemplate(result.records, template);
    assert.deepEqual(projected.columns.map(({ key }) => key), ["title", "contentUrl"]);
    assert.deepEqual(projected.rows, [
      { title: "第一篇", contentUrl: "https://zhuanlan.zhihu.com/p/2113281837405565984" },
      { title: "第二篇", contentUrl: "https://zhuanlan.zhihu.com/p/2112203944206276167" },
    ]);
  }
});

test("Zhihu article scraper rejects other paths and domains, and reports empty lists", () => {
  const context = { scraperId: "zhihu-user-articles" };
  assert.match(router.scrapePage({}, organizationUrl + "/included", context).error, /文章.*标签/);
  assert.match(router.scrapePage({}, "https://zhuanlan.zhihu.com/p/123", context).error, /域名/);
  assert.match(router.scrapePage({ querySelectorAll: () => [] }, organizationUrl, context).error, /没有可导出的文章/);
});
