const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeBilibiliSpaceVideoRecords,
} = require("../platforms/bilibili/space-videos.js");
const {
  normalizeBilibiliMultiPageVideoRecords,
} = require("../platforms/bilibili/video-multi-page.js");

test("normalizeBilibiliSpaceVideoRecords keeps bilibili fields and removes duplicates", () => {
  const records = normalizeBilibiliSpaceVideoRecords([
    {
      title: "视频一",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx/?spm_id_from=333.1387.upload.video_card.click",
      viewCountText: "1.2万",
      durationText: "09:55",
      publishDateText: "06-11",
    },
    {
      title: "视频一重复",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx/",
      viewCountText: "9999",
      durationText: "09:55",
      publishDateText: "06-12",
    },
    {
      title: "视频二",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz/",
      viewCountText: "81",
      durationText: "07:36",
      publishDateText: "2025/06/07",
    },
  ]);
  const currentYear = new Date().getFullYear();

  assert.deepEqual(records, [
    {
      index: 1,
      platform: "bilibili",
      pageType: "space-videos",
      title: "视频一",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx",
      authorUrl: "",
      viewCountText: "1.2万",
      viewCountValue: 12000,
      durationText: "09:55",
      publishDateText: `${currentYear}-06-11`,
      url: "https://www.bilibili.com/video/BV1K9Vm6UEwx",
      channelUrl: "",
      viewCount: "1.2万",
      duration: "09:55",
    },
    {
      index: 2,
      platform: "bilibili",
      pageType: "space-videos",
      title: "视频二",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz",
      authorUrl: "",
      viewCountText: "81",
      viewCountValue: 81,
      durationText: "07:36",
      publishDateText: "2025-06-07",
      url: "https://www.bilibili.com/video/BV1sdVm67ESz",
      channelUrl: "",
      viewCount: "81",
      duration: "07:36",
    },
  ]);
});

test("normalizeBilibiliMultiPageVideoRecords builds episode links and durations for multi-page video", () => {
  const records = normalizeBilibiliMultiPageVideoRecords({
    bvid: "BV1RPET6tEp2",
    currentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?vd_source=testsource",
    pages: [
      { page: 1, part: "01_Vibe Coding课程介绍", duration: 469 },
      { page: 2, part: "02_Vibe Coding介绍", duration: 615 },
      { page: 2, part: "02_Vibe Coding介绍重复", duration: 615 },
      { page: 68, part: "68_Vibe Coding总结", duration: 263 },
    ],
  });

  assert.deepEqual(records, [
    {
      index: 1,
      platform: "bilibili",
      pageType: "video-multi-page",
      title: "01_Vibe Coding课程介绍",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=1",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      durationText: "07:49",
      publishDateText: "",
      url: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=1",
      channelUrl: "",
      viewCount: "",
      duration: "07:49",
    },
    {
      index: 2,
      platform: "bilibili",
      pageType: "video-multi-page",
      title: "02_Vibe Coding介绍",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=2",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      durationText: "10:15",
      publishDateText: "",
      url: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=2",
      channelUrl: "",
      viewCount: "",
      duration: "10:15",
    },
    {
      index: 3,
      platform: "bilibili",
      pageType: "video-multi-page",
      title: "68_Vibe Coding总结",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=68",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      durationText: "04:23",
      publishDateText: "",
      url: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=68",
      channelUrl: "",
      viewCount: "",
      duration: "04:23",
    },
  ]);
});
