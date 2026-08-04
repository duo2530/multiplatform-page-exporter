const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeBilibiliSpaceVideoRecords,
} = require("../platforms/bilibili/space-videos.js");
const {
  normalizePublishDateText,
} = require("../core/schema.js");
const {
  normalizeBilibiliMultiPageVideoRecords,
} = require("../platforms/bilibili/video-multi-page.js");
const {
  collectBilibiliSearchResultCandidates,
  normalizeBilibiliSearchResultRecords,
} = require("../platforms/bilibili/search-results.js");

const EMPTY_BOSS_JOB_FIELDS = {
  jobTitle: "",
  rawSalaryText: "",
  salaryText: "",
  experienceText: "",
  educationText: "",
  companyName: "",
  locationText: "",
  jobUrl: "",
  companyUrl: "",
};

function withEmptyBossJobFields(records) {
  return records.map((record) => ({ ...record, ...EMPTY_BOSS_JOB_FIELDS }));
}

function formatDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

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

  assert.deepEqual(records, withEmptyBossJobFields([
    {
      index: 1,
      platform: "bilibili",
      pageType: "space-videos",
      title: "视频一",
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1K9Vm6UEwx",
      authorUrl: "",
      viewCountText: "1.2万",
      viewCountValue: 12000,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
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
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz",
      authorUrl: "",
      viewCountText: "81",
      viewCountValue: 81,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "07:36",
      publishDateText: "2025-06-07",
      url: "https://www.bilibili.com/video/BV1sdVm67ESz",
      channelUrl: "",
      viewCount: "81",
      duration: "07:36",
    },
  ]));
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

  assert.deepEqual(records, withEmptyBossJobFields([
    {
      index: 1,
      platform: "bilibili",
      pageType: "video-multi-page",
      title: "01_Vibe Coding课程介绍",
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=1",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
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
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=2",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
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
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=68",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "04:23",
      publishDateText: "",
      url: "https://www.bilibili.com/video/BV1RPET6tEp2/?p=68",
      channelUrl: "",
      viewCount: "",
      duration: "04:23",
    },
  ]));
});

test("normalizeBilibiliSearchResultRecords keeps only standard BV video cards", () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const records = normalizeBilibiliSearchResultRecords([
    {
      title: "“你本该自由又热烈地活着”|高敏感人群生存指南",
      contentUrl: "https://www.bilibili.com/video/BV13m4y1o75A/?spm_id_from=333.337.search-card.all.click",
      viewCountText: "170.6万",
      durationText: "14:19",
      publishDateText: "2022-02-22",
    },
    {
      title: "【高敏者专属】请给你的“高敏感”安个开关。",
      contentUrl: "https://www.bilibili.com/video/BV1uvJG6iEMf/",
      viewCountText: "749",
      durationText: "28:21",
      publishDateText: "昨天",
    },
    {
      title: "高敏感家庭教育手册",
      contentUrl: "",
      viewCountText: "439",
      durationText: "",
      publishDateText: "",
    },
    {
      title: "重复视频",
      contentUrl: "https://www.bilibili.com/video/BV13m4y1o75A/",
      viewCountText: "999",
      durationText: "14:19",
      publishDateText: "06-11",
    },
  ]);

  assert.deepEqual(records, withEmptyBossJobFields([
    {
      index: 1,
      platform: "bilibili",
      pageType: "search-results",
      title: "“你本该自由又热烈地活着”|高敏感人群生存指南",
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV13m4y1o75A",
      authorUrl: "",
      viewCountText: "170.6万",
      viewCountValue: 1706000,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "14:19",
      publishDateText: "2022-02-22",
      url: "https://www.bilibili.com/video/BV13m4y1o75A",
      channelUrl: "",
      viewCount: "170.6万",
      duration: "14:19",
    },
    {
      index: 2,
      platform: "bilibili",
      pageType: "search-results",
      title: "【高敏者专属】请给你的“高敏感”安个开关。",
      contentType: "",
      contentUrl: "https://www.bilibili.com/video/BV1uvJG6iEMf",
      authorUrl: "",
      viewCountText: "749",
      viewCountValue: 749,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "28:21",
      publishDateText: formatDate(yesterday),
      url: "https://www.bilibili.com/video/BV1uvJG6iEMf",
      channelUrl: "",
      viewCount: "749",
      duration: "28:21",
    },
  ]));
  assert.equal(records[1].publishDateText, formatDate(yesterday));
});

test("collectBilibiliSearchResultCandidates trims search date text before normalization", () => {
  const dateNode = { textContent: " · 2022-02-22" };
  const titleNode = { textContent: "示例标题" };
  const durationNode = { textContent: "14:19" };
  const titleLink = { href: "https://www.bilibili.com/video/BV13m4y1o75A/" };
  const statNodes = [{ textContent: "170.6万" }, { textContent: "1.4万" }];
  const card = {
    querySelector(selector) {
      if (selector === ".bili-video-card__info--tit a") {
        return titleLink;
      }
      if (selector === ".bili-video-card__info--tit") {
        return titleNode;
      }
      if (selector === ".bili-video-card__stats__duration") {
        return durationNode;
      }
      if (selector === ".bili-video-card__info--date") {
        return dateNode;
      }
      return null;
    },
    querySelectorAll(selector) {
      if (selector === ".bili-video-card__stats--item") {
        return statNodes;
      }
      if (selector === "a") {
        return [titleLink];
      }
      return [];
    },
  };
  const doc = {
    querySelectorAll(selector) {
      if (selector === ".bili-video-card") {
        return [card];
      }
      return [];
    },
  };

  const candidates = collectBilibiliSearchResultCandidates(doc);

  assert.equal(candidates[0].publishDateText, "2022-02-22");
});

test("normalizePublishDateText resolves absolute and relative chinese date text to yyyy-mm-dd", () => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const dayBeforeYesterday = new Date();
  dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const currentYear = today.getFullYear();

  assert.equal(normalizePublishDateText("2022-02-22"), "2022-02-22");
  assert.equal(normalizePublishDateText("06-11"), `${currentYear}-06-11`);
  assert.equal(normalizePublishDateText("昨天"), formatDate(yesterday));
  assert.equal(normalizePublishDateText("前天"), formatDate(dayBeforeYesterday));
  assert.equal(normalizePublishDateText("3天前"), formatDate(threeDaysAgo));
  assert.equal(normalizePublishDateText("8小时前"), formatDate(today));
});
