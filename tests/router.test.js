const test = require("node:test");
const assert = require("node:assert/strict");

const {
  detectYouTubePageType,
} = require("../platforms/youtube/detectors.js");
const {
  detectBilibiliPageType,
} = require("../platforms/bilibili/detectors.js");
const {
  detectWeReadPageType,
} = require("../platforms/weread/detectors.js");
const {
  detectDouyinPageType,
} = require("../platforms/douyin/detectors.js");
const {
  createDefaultRouter,
  createRouter,
} = require("../core/router.js");

test("youtube detector identifies search results and channel videos pages", () => {
  assert.equal(
    detectYouTubePageType("https://www.youtube.com/results?search_query=test"),
    "search-results",
  );
  assert.equal(
    detectYouTubePageType("https://www.youtube.com/@RenaMalikMD/videos"),
    "channel-videos",
  );
  assert.equal(
    detectYouTubePageType("https://www.youtube.com/watch?v=abc123"),
    null,
  );
});

test("youtube detector accepts router-style arguments", () => {
  assert.equal(
    detectYouTubePageType({}, "https://www.youtube.com/results?search_query=test"),
    "search-results",
  );
  assert.equal(
    detectYouTubePageType({}, "https://www.youtube.com/@RenaMalikMD/videos"),
    "channel-videos",
  );
});

test("bilibili detector identifies uploader video page", () => {
  assert.equal(
    detectBilibiliPageType({}, "https://space.bilibili.com/3546902345812721/upload/video"),
    "space-videos",
  );
  assert.equal(
    detectBilibiliPageType({}, "https://www.bilibili.com/video/BV1K9Vm6UEwx"),
    null,
  );
});

test("bilibili detector identifies search results page", () => {
  assert.equal(typeof detectBilibiliPageType, "function");
  assert.equal(
    detectBilibiliPageType({}, "https://search.bilibili.com/all?keyword=%E9%AB%98%E6%95%8F%E6%84%9F"),
    "search-results",
  );
});

test("bilibili detector identifies only multi-page video pages", () => {
  const multiPageDoc = {
    querySelectorAll() {
      return [
        {
          textContent: 'window.__INITIAL_STATE__={"videoData":{"pages":[{"page":1,"part":"第一集","duration":120},{"page":2,"part":"第二集","duration":180}]}};',
        },
      ];
    },
  };
  assert.equal(
    detectBilibiliPageType(multiPageDoc, "https://www.bilibili.com/video/BV1RPET6tEp2"),
    "video-multi-page",
  );

  const singlePageDoc = {
    querySelectorAll() {
      return [
        {
          textContent: 'window.__INITIAL_STATE__={"videoData":{"pages":[{"page":1,"part":"只有一集","duration":120}]}};',
        },
      ];
    },
  };

  assert.equal(
    detectBilibiliPageType(singlePageDoc, "https://www.bilibili.com/video/BV1K9Vm6UEwx"),
    null,
  );
});

test("weread detector identifies reader pages only", () => {
  assert.equal(
    detectWeReadPageType({}, "https://weread.qq.com/web/reader/abc123"),
    "reader",
  );
  assert.equal(
    detectWeReadPageType({}, "https://weread.qq.com/web/shelf"),
    null,
  );
  assert.equal(
    detectWeReadPageType({}, "https://www.youtube.com/results?search_query=test"),
    null,
  );
});

test("douyin detector identifies user and search result pages only", () => {
  assert.equal(
    detectDouyinPageType({}, "https://www.douyin.com/user/MS4wLjABAAAAexample"),
    "user-videos",
  );
  assert.equal(
    detectDouyinPageType({}, "https://www.douyin.com/"),
    null,
  );
  assert.equal(
    detectDouyinPageType({}, "https://www.douyin.com/video/7582140831805836602"),
    null,
  );
  assert.equal(
    detectDouyinPageType(
      {},
      "https://www.douyin.com/root/search/codex%E6%80%8E%E4%B9%88%E5%AE%89%E8%A3%85skill?type=general",
    ),
    "search-results",
  );
  assert.equal(
    detectDouyinPageType({}, "https://www.douyin.com/root/search/"),
    null,
  );
  assert.equal(
    detectDouyinPageType({}, "https://example.com/user/MS4wLjABAAAAexample"),
    null,
  );
});

test("router selects scraper by explicit scraper id", () => {
  const calls = [];
  const router = createRouter({
    "youtube-search-results": {
      platform: "youtube",
      pageType: "search-results",
      scraper: {
        scrape(_doc, context) {
          calls.push(context);
          return { ok: true, records: [], total: 0 };
        },
      },
    },
    "bilibili-space-videos": {
      platform: "bilibili",
      pageType: "space-videos",
      scraper: {
        scrape() {
          return { ok: true, records: [{ title: "bili" }], total: 1 };
        },
      },
    },
  });

  const youtubeResult = router.scrapePage(
    {},
    "https://www.youtube.com/results?search_query=test",
    { scraperId: "youtube-search-results" },
  );
  const bilibiliResult = router.scrapePage(
    {},
    "https://space.bilibili.com/3546902345812721/upload/video",
    { scraperId: "bilibili-space-videos" },
  );

  assert.equal(youtubeResult.ok, true);
  assert.equal(calls[0].platform, "youtube");
  assert.equal(calls[0].pageType, "search-results");
  assert.equal(bilibiliResult.records[0].title, "bili");
});

test("router selects weread reader scraper by explicit id", () => {
  let called = false;
  const router = createRouter({
    "weread-reader": {
      platform: "weread",
      pageType: "reader",
      scraper: {
        scrape(_doc, context) {
          called = true;
          return {
            ok: true,
            platform: context.platform,
            pageType: context.pageType,
            mode: "text",
            currentUrl: context.currentUrl,
            previewText: "预览文本",
            textContent: "完整文本",
          };
        },
      },
    },
  });

  const result = router.scrapePage(
    {},
    "https://weread.qq.com/web/reader/mock",
    { scraperId: "weread-reader" },
  );

  assert.equal(called, true);
  assert.equal(result.ok, true);
  assert.equal(result.mode, "text");
  assert.equal(result.pageType, "reader");
});

test("default router selects douyin user video scraper", () => {
  const router = createDefaultRouter({
    DouyinUserVideosPage: {
      scrape(_doc, context) {
        return {
          ok: true,
          platform: context.platform,
          pageType: context.pageType,
          records: [],
          total: 0,
        };
      },
    },
  });

  const result = router.scrapePage(
    {},
    "https://www.douyin.com/user/MS4wLjABAAAAexample",
    { scraperId: "douyin-user-videos" },
  );

  assert.equal(result.ok, true);
  assert.equal(result.platform, "douyin");
  assert.equal(result.pageType, "user-videos");
});

test("default router selects douyin search results scraper", () => {
  const router = createDefaultRouter({
    DouyinSearchResultsPage: {
      scrape(_doc, context) {
        return {
          ok: true,
          platform: context.platform,
          pageType: context.pageType,
          records: [],
          total: 0,
        };
      },
    },
  });

  const result = router.scrapePage(
    {},
    "https://www.douyin.com/root/search/codex?type=general",
    { scraperId: "douyin-search-results" },
  );
  assert.equal(result.ok, true);
  assert.equal(result.platform, "douyin");
  assert.equal(result.pageType, "search-results");
});

test("default router selects Boss scraper and keeps options", () => {
  let receivedContext = null;
  const router = createDefaultRouter({
    BossJobSearchResultsPage: {
      scrape(_doc, context) {
        receivedContext = context;
        return { ok: true, records: [], total: 0 };
      },
    },
  });
  const result = router.scrapePage(
    {},
    "https://www.zhipin.com/web/geek/jobs?query=java",
    {
      scraperId: "boss-job-search-results",
      options: { includeHeadhunters: true },
    },
  );
  assert.equal(result.ok, true);
  assert.equal(receivedContext.platform, "boss");
  assert.equal(receivedContext.pageType, "job-search-results");
  assert.deepEqual(receivedContext.options, { includeHeadhunters: true });
});

test("router returns an error when scraper id is missing", () => {
  const router = createRouter({});
  const result = router.scrapePage({}, "https://example.com/");

  assert.deepEqual(result, {
    ok: false,
    error: "没有指定有效的抓取类型。",
  });
});

test("router selects scraper by explicit scraperId on a custom path", () => {
  const router = createDefaultRouter({
    DouyinSearchResultsPage: {
      scrape(_doc, context) {
        return {
          ok: true,
          platform: context.platform,
          pageType: context.pageType,
          records: [],
          total: 0,
        };
      },
    },
  });

  const result = router.scrapePage(
    {},
    "https://www.douyin.com/custom/search/程序员",
    { scraperId: "douyin-search-results" },
  );
  assert.equal(result.ok, true);
  assert.equal(result.platform, "douyin");
  assert.equal(result.pageType, "search-results");
});

test("router rejects scraper on a foreign host", () => {
  const router = createDefaultRouter({
    DouyinSearchResultsPage: {
      scrape() {
        return { ok: true };
      },
    },
  });

  const result = router.scrapePage(
    {},
    "https://example.com/search/程序员",
    { scraperId: "douyin-search-results" },
  );
  assert.equal(result.ok, false);
  assert.match(result.error, /不能在当前域名运行/);
});
