const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeBilibiliSpaceVideoRecords,
} = require("../platforms/bilibili/space-videos.js");

test("normalizeBilibiliSpaceVideoRecords keeps bilibili fields and removes duplicates", () => {
  const records = normalizeBilibiliSpaceVideoRecords([
    {
      title: "视频一",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx/?spm_id_from=333.1387.upload.video_card.click",
      viewCountText: "1.2万",
      durationText: "09:55",
    },
    {
      title: "视频一重复",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx/",
      viewCountText: "9999",
      durationText: "09:55",
    },
    {
      title: "视频二",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz/",
      viewCountText: "81",
      durationText: "07:36",
    },
  ]);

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
      url: "https://www.bilibili.com/video/BV1sdVm67ESz",
      channelUrl: "",
      viewCount: "81",
      duration: "07:36",
    },
  ]);
});
