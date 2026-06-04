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

const dynamicColumns = [
  { key: "contentUrl", label: "内容链接" },
  { key: "title", label: "标题" },
];

test("buildCsvContent writes only selected columns in provided order", () => {
  const csv = buildCsvContent([
    {
      title: "Alpha",
      contentUrl: "https://www.youtube.com/watch?v=aaa111",
    },
  ], dynamicColumns);

  assert.equal(
    csv,
    "内容链接,标题\nhttps://www.youtube.com/watch?v=aaa111,Alpha",
  );
});

test("buildTsvContent writes spreadsheet-friendly tab separated rows", () => {
  const tsv = buildTsvContent([
    {
      title: 'Alpha "Video"',
      contentUrl: "https://www.youtube.com/watch?v=aaa111",
    },
    {
      title: "Beta\tVideo",
      contentUrl: "https://www.bilibili.com/video/BV1sdVm67ESz",
    },
  ], dynamicColumns);

  assert.equal(
    tsv,
    "内容链接\t标题\n"
      + "https://www.youtube.com/watch?v=aaa111\tAlpha \"Video\"\n"
      + "https://www.bilibili.com/video/BV1sdVm67ESz\tBeta Video",
  );
});

test("buildHtmlTable writes clipboard-friendly html table", () => {
  const html = buildHtmlTable([
    {
      title: "Alpha & Beta",
      contentUrl: "https://www.youtube.com/watch?v=aaa111",
    },
  ], dynamicColumns);

  assert.match(html, /^<table><thead><tr><th>内容链接<\/th><th>标题<\/th><\/tr><\/thead>/);
  assert.match(html, /<td>https:\/\/www\.youtube\.com\/watch\?v=aaa111<\/td>/);
  assert.match(html, /<td>Alpha &amp; Beta<\/td>/);
});
