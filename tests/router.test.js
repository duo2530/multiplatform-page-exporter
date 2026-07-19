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

test("router selects scraper by platform and page type", () => {
  const calls = [];
  const router = createRouter([
    {
      platform: "youtube",
      detectPageType(_doc, url) {
        return /youtube/.test(url) ? "search-results" : null;
      },
      scrapers: {
        "search-results": {
          scrape(_doc, context) {
            calls.push(context);
            return { ok: true, records: [], total: 0 };
          },
        },
      },
    },
    {
      platform: "bilibili",
      detectPageType(_doc, url) {
        return /bilibili/.test(url) ? "space-videos" : null;
      },
      scrapers: {
        "space-videos": {
          scrape() {
            return { ok: true, records: [{ title: "bili" }], total: 1 };
          },
        },
      },
    },
  ]);

  const youtubeResult = router.scrapePage({}, "https://www.youtube.com/results?search_query=test");
  const bilibiliResult = router.scrapePage({}, "https://space.bilibili.com/3546902345812721/upload/video");

  assert.equal(youtubeResult.ok, true);
  assert.equal(calls[0].platform, "youtube");
  assert.equal(calls[0].pageType, "search-results");
  assert.equal(bilibiliResult.records[0].title, "bili");
});

test("router selects weread reader scraper for wechat read pages", () => {
  let called = false;
  const router = createRouter([
    {
      platform: "weread",
      detectPageType() {
        return "reader";
      },
      scrapers: {
        reader: {
          scrape(_doc, context) {
            called = true;
            return {
              ok: true,
              platform: "weread",
              pageType: "reader",
              mode: "text",
              currentUrl: context.currentUrl,
              previewText: "预览文本",
              textContent: "完整文本",
            };
          },
        },
      },
    },
  ]);

  const result = router.scrapePage({}, "https://weread.qq.com/web/reader/mock");

  assert.equal(called, true);
  assert.equal(result.ok, true);
  assert.equal(result.mode, "text");
  assert.equal(result.pageType, "reader");
});

test("default router selects douyin user video scraper", () => {
  const router = createDefaultRouter({
    DouyinDetectors: {
      detectDouyinPageType(_doc, url) {
        return /douyin\.com\/user\//.test(url) ? "user-videos" : null;
      },
    },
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
  );

  assert.equal(result.ok, true);
  assert.equal(result.platform, "douyin");
  assert.equal(result.pageType, "user-videos");
});

test("default router selects douyin search results scraper", () => {
  const router = createDefaultRouter({
    DouyinDetectors: {
      detectDouyinPageType(_doc, url) {
        return url.includes("/root/search/") ? "search-results" : null;
      },
    },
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
  );
  assert.equal(result.ok, true);
  assert.equal(result.platform, "douyin");
  assert.equal(result.pageType, "search-results");
});

test("router returns unsupported response when no platform page matches", () => {
  const router = createRouter([]);
  const result = router.scrapePage({}, "https://example.com/");

  assert.deepEqual(result, {
    ok: false,
    error: "当前页面暂不支持。请打开 YouTube 搜索结果页、YouTube 频道 /videos 页面、B 站 UP 主页投稿视频页、B 站多 P 播放页、抖音用户主页、抖音搜索结果页，或微信读书阅读页后再试。",
  });
});
