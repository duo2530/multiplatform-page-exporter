const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildBilibiliInitialStatePayload,
} = require("../page-bridge/bilibili-state.js");
const { scrape } = require("../platforms/bilibili/video-multi-page.js");

test("Bilibili playback exports bridged season episodes in section order and prefers multi-P", () => {
  const pages = [{ page: 1, part: "开篇词", duration: 151 }];
  const first = { bvid: "BV1KX4y1x7nz", title: "开篇词", arc: { duration: 151 } };
  const state = {
    bvid: first.bvid,
    videoData: {
      pages,
      ugc_season: {
        title: "消息队列进阶课",
        sections: [
          { episodes: [first, { bvid: "../invalid", title: "无效条目" }] },
          { episodes: [first, { bvid: "BV12r4y1Z7wW", title: "异步处理" }] },
        ],
      },
    },
  };
  const context = {
    currentUrl: "https://www.bilibili.com/video/BV1KX4y1x7nz/",
    platform: "bilibili",
    pageType: "video-multi-page",
  };
  const scrapeBridgedState = () => {
    const payload = buildBilibiliInitialStatePayload(state);
    const doc = { querySelectorAll: () => [{
      textContent: `window.__INITIAL_STATE__=${JSON.stringify(payload)};`,
    }] };
    return scrape(doc, context);
  };

  const result = scrapeBridgedState();
  assert.deepEqual(result.records.map(({ title, contentUrl, durationText }) => (
    [title, contentUrl, durationText]
  )), [
    ["开篇词", "https://www.bilibili.com/video/BV1KX4y1x7nz/", "02:31"],
    ["异步处理", "https://www.bilibili.com/video/BV12r4y1Z7wW/", ""],
  ]);

  pages.push({ page: 2, part: "第二分 P", duration: 90 });
  assert.deepEqual(scrapeBridgedState().records.map(({ contentUrl }) => contentUrl), [
    "https://www.bilibili.com/video/BV1KX4y1x7nz/?p=1",
    "https://www.bilibili.com/video/BV1KX4y1x7nz/?p=2",
  ]);
});

test("buildBilibiliInitialStatePayload keeps only clonable fields needed by extension", () => {
  const payload = buildBilibiliInitialStatePayload({
    bvid: "BV1RPET6tEp2",
    videoData: {
      title: "零基础Vibe Coding教程",
      pages: [
        {
          page: 1,
          part: "01_Vibe Coding课程介绍",
          duration: 469,
          from: "vupload",
          fn: () => "not clonable",
        },
        {
          page: 2,
          part: "02_Vibe Coding介绍",
          duration: 615,
          extra: {
            nested: true,
          },
        },
      ],
      kernel: {
        fn: () => "ignore me",
      },
    },
  });

  assert.deepEqual(payload, {
    bvid: "BV1RPET6tEp2",
    videoData: {
      title: "零基础Vibe Coding教程",
      pages: [
        {
          page: 1,
          part: "01_Vibe Coding课程介绍",
          duration: 469,
        },
        {
          page: 2,
          part: "02_Vibe Coding介绍",
          duration: 615,
        },
      ],
    },
  });
});
