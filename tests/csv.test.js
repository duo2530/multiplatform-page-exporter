const test = require("node:test");
const assert = require("node:assert/strict");

const {
  escapeCsvCell,
  buildCsvContent,
  buildTsvContent,
  buildHtmlTable,
} = require("../lib/csv.js");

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

test("buildTsvContent writes spreadsheet-friendly tab separated rows", () => {
  const tsv = buildTsvContent([
    {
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
      platform: "bilibili",
      pageType: "space-videos",
      title: "Beta\tVideo",
      viewCountText: "53万",
      viewCountValue: 530000,
      authorUrl: "",
      durationText: "07:36",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz",
    },
  ]);

  assert.equal(
    tsv,
    "平台\t页面类型\t标题\t播放量\t播放量数值\t发布者链接\t时长\t内容链接\n"
      + "youtube\tsearch-results\tAlpha \"Video\"\t9.9万次观看\t99000\thttps://www.youtube.com/@alpha\t\thttps://www.youtube.com/watch?v=aaa111\n"
      + "bilibili\tspace-videos\tBeta Video\t53万\t530000\t\t07:36\thttps://www.bilibili.com/video/BV1sdVm67ESz",
  );
});

test("buildHtmlTable writes clipboard-friendly html table", () => {
  const html = buildHtmlTable([
    {
      platform: "youtube",
      pageType: "search-results",
      title: "Alpha & Beta",
      viewCountText: "9.9万次观看",
      viewCountValue: 99000,
      authorUrl: "https://www.youtube.com/@alpha",
      durationText: "",
      contentUrl: "https://www.youtube.com/watch?v=aaa111",
    },
  ]);

  assert.match(html, /^<table><thead><tr><th>平台<\/th>/);
  assert.match(html, /<td>youtube<\/td>/);
  assert.match(html, /<td>search-results<\/td>/);
  assert.match(html, /<td>Alpha &amp; Beta<\/td>/);
  assert.match(html, /<td>99000<\/td>/);
  assert.match(html, /<td>https:\/\/www\.youtube\.com\/watch\?v=aaa111<\/td>/);
});
