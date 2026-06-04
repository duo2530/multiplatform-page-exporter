const test = require("node:test");
const assert = require("node:assert/strict");

const { escapeCsvCell, buildCsvContent } = require("../lib/csv.js");

test("escapeCsvCell quotes commas quotes and newlines", () => {
  assert.equal(escapeCsvCell("plain"), "plain");
  assert.equal(escapeCsvCell('he said "hi"'), '"he said ""hi"""');
  assert.equal(escapeCsvCell("a,b"), '"a,b"');
  assert.equal(escapeCsvCell("a\nb"), '"a\nb"');
});

test("buildCsvContent writes fixed headers and rows", () => {
  const csv = buildCsvContent([
    {
      index: 1,
      platform: "youtube",
      pageType: "search-results",
      title: 'Alpha "Video"',
      viewCountText: "9.9万次观看",
      viewCountValue: 99000,
      authorUrl: "https://www.youtube.com/@alpha",
      durationText: "",
      contentUrl: "https://www.youtube.com/watch?v=aaa111",
    },
    {
      index: 2,
      platform: "bilibili",
      pageType: "space-videos",
      title: "Beta, Video",
      viewCountText: "53万",
      viewCountValue: 530000,
      authorUrl: "",
      durationText: "07:36",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz",
    },
  ]);

  assert.equal(
    csv,
    '平台,页面类型,标题,播放量,播放量数值,发布者链接,时长,内容链接\nyoutube,search-results,"Alpha ""Video""",9.9万次观看,99000,https://www.youtube.com/@alpha,,https://www.youtube.com/watch?v=aaa111\nbilibili,space-videos,"Beta, Video",53万,530000,,07:36,https://www.bilibili.com/video/BV1sdVm67ESz',
  );
});
