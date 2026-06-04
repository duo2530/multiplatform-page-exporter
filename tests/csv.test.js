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
      title: 'Alpha "Video"',
      viewCount: "9.9万次观看",
      viewCountValue: 99000,
      channelUrl: "https://www.youtube.com/@alpha",
      url: "https://www.youtube.com/watch?v=aaa111",
    },
    {
      index: 2,
      title: "Beta, Video",
      viewCount: "53万次观看",
      viewCountValue: 530000,
      channelUrl: "https://www.youtube.com/@beta",
      url: "https://www.youtube.com/watch?v=bbb222",
    },
  ]);

  assert.equal(
    csv,
    '标题,播放量,播放量数值,发布者链接,视频链接\n"Alpha ""Video""",9.9万次观看,99000,https://www.youtube.com/@alpha,https://www.youtube.com/watch?v=aaa111\n"Beta, Video",53万次观看,530000,https://www.youtube.com/@beta,https://www.youtube.com/watch?v=bbb222',
  );
});
