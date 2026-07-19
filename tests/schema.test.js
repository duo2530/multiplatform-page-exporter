const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizePublishDateText,
  normalizeRecord,
} = require("../core/schema.js");

test("normalizeRecord keeps like counts and author name separate from views", () => {
  const record = normalizeRecord({
    title: "测试视频",
    likeCountText: "7.2万",
    likeCountValue: 72000,
    authorName: "FredTalk",
    viewCountText: "",
    viewCountValue: 0,
  });

  assert.equal(record.likeCountText, "7.2万");
  assert.equal(record.likeCountValue, 72000);
  assert.equal(record.authorName, "FredTalk");
  assert.equal(record.viewCountText, "");
  assert.equal(record.viewCountValue, 0);
});

test("normalizeRecord keeps supported content types", () => {
  assert.equal(normalizeRecord({ contentType: "视频" }).contentType, "视频");
  assert.equal(normalizeRecord({ contentType: "图文" }).contentType, "图文");
  assert.equal(normalizeRecord({ contentType: "直播" }).contentType, "");
  assert.equal(normalizeRecord({}).contentType, "");
});

test("normalizePublishDateText supports Chinese week and month-day text", () => {
  const RealDate = Date;
  global.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : ["2026-07-19T08:00:00+08:00"]));
    }

    static now() {
      return new RealDate("2026-07-19T08:00:00+08:00").getTime();
    }
  };

  try {
    assert.equal(normalizePublishDateText("1周前"), "2026-07-12");
    assert.equal(normalizePublishDateText("5月7日"), "2026-05-07");
    assert.equal(normalizePublishDateText("2025年2月13日"), "2025-02-13");
    assert.equal(normalizePublishDateText("无法识别"), "");
  } finally {
    global.Date = RealDate;
  }
});
