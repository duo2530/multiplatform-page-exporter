const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractLinkTitle,
  resolveChannelName,
  normalizeVideoRecords,
  buildExportFilename,
  isYouTubeVideosPage,
} = require("../lib/extractor.js");

test("isYouTubeVideosPage accepts youtube videos paths", () => {
  assert.equal(
    isYouTubeVideosPage("https://www.youtube.com/@StirlingCooper/videos"),
    true,
  );
  assert.equal(
    isYouTubeVideosPage("https://youtube.com/channel/abc/videos?view=0"),
    true,
  );
});

test("isYouTubeVideosPage rejects non videos pages", () => {
  assert.equal(isYouTubeVideosPage("https://www.youtube.com/@abc"), false);
  assert.equal(isYouTubeVideosPage("https://example.com/@abc/videos"), false);
});

test("normalizeVideoRecords keeps page order and removes duplicates and invalid rows", () => {
  const records = normalizeVideoRecords([
    {
      title: "First Video",
      url: "https://www.youtube.com/watch?v=aaa111&pp=abc",
    },
    {
      title: "First Video duplicate",
      url: "https://www.youtube.com/watch?v=aaa111&t=20s",
    },
    {
      title: "Missing watch id",
      url: "https://www.youtube.com/@StirlingCooper/videos",
    },
    {
      title: "Second Video",
      url: "https://youtube.com/watch?v=bbb222",
    },
    {
      title: "   ",
      url: "https://www.youtube.com/watch?v=ccc333",
    },
  ]);

  assert.deepEqual(records, [
    {
      index: 1,
      title: "First Video",
      url: "https://www.youtube.com/watch?v=aaa111",
    },
    {
      index: 2,
      title: "Second Video",
      url: "https://www.youtube.com/watch?v=bbb222",
    },
  ]);
});

test("buildExportFilename uses sanitized channel name and fallback", () => {
  assert.equal(
    buildExportFilename("Stirling Cooper"),
    "Stirling Cooper视频列表.csv",
  );
  assert.equal(buildExportFilename(""), "youtube-videos.csv");
  assert.equal(
    buildExportFilename('A/B:C*D?"E<F>G|'),
    "ABCDEFG视频列表.csv",
  );
});

test("extractLinkTitle prefers metadata title over duration text", () => {
  const fakeLink = {
    textContent: "12:34",
    getAttribute(name) {
      if (name === "title") {
        return "Real Video Title";
      }
      return "";
    },
  };

  assert.equal(extractLinkTitle(fakeLink), "Real Video Title");
});

test("resolveChannelName prefers visible header over stale meta title", () => {
  assert.equal(
    resolveChannelName({
      currentUrl: "https://www.youtube.com/@NewChannel/videos",
      headerTitle: "New Channel",
      metaTitle: "Old Channel - YouTube",
      documentTitle: "Old Channel - YouTube",
    }),
    "New Channel",
  );
});

test("resolveChannelName falls back to current url handle before stale titles", () => {
  assert.equal(
    resolveChannelName({
      currentUrl: "https://www.youtube.com/@FreshHandle/videos",
      headerTitle: "",
      metaTitle: "Old Channel - YouTube",
      documentTitle: "Old Channel - YouTube",
    }),
    "FreshHandle",
  );
});
