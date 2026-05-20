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
      url: "https://www.youtube.com/watch?v=aaa111",
    },
    {
      index: 2,
      title: "Beta, Video",
      url: "https://www.youtube.com/watch?v=bbb222",
    },
  ]);

  assert.equal(
    csv,
    '标题,链接\n"Alpha ""Video""",https://www.youtube.com/watch?v=aaa111\n"Beta, Video",https://www.youtube.com/watch?v=bbb222',
  );
});
