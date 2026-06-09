const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractBilibiliInitialState,
  extractLinkTitle,
  findPrimaryVideoLink,
  parseViewCountText,
  parseWindowAssignedJson,
  resolveChannelName,
  normalizeVideoRecords,
  normalizeSearchResultRecords,
  buildExportFilename,
  isYouTubeVideosPage,
  isYouTubeSearchResultsPage,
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

test("isYouTubeSearchResultsPage accepts youtube results urls", () => {
  assert.equal(
    isYouTubeSearchResultsPage("https://www.youtube.com/results?search_query=how+to+last+longer"),
    true,
  );
  assert.equal(
    isYouTubeSearchResultsPage("https://youtube.com/results?search_query=test&sp=CAI%253D"),
    true,
  );
});

test("isYouTubeSearchResultsPage rejects non search pages", () => {
  assert.equal(isYouTubeSearchResultsPage("https://www.youtube.com/@abc/videos"), false);
  assert.equal(isYouTubeSearchResultsPage("https://www.youtube.com/watch?v=abc123"), false);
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

test("normalizeSearchResultRecords keeps wanted fields and filters ads duplicates and invalid rows", () => {
  const records = normalizeSearchResultRecords([
    {
      title: "First Search Result",
      url: "https://www.youtube.com/watch?v=aaa111&pp=abc",
      channelUrl: "https://www.youtube.com/@ChannelOne",
      viewCount: "9.9万次观看",
    },
    {
      title: "Ad Result",
      url: "https://www.googleadservices.com/pagead/aclk?x=1",
      channelUrl: "https://www.youtube.com/@AdChannel",
      viewCount: "广告",
    },
    {
      title: "Duplicate Search Result",
      url: "https://www.youtube.com/watch?v=aaa111&t=20s",
      channelUrl: "https://www.youtube.com/@ChannelOneDup",
      viewCount: "10万次观看",
    },
    {
      title: "Missing Channel Url",
      url: "https://www.youtube.com/watch?v=bbb222",
      channelUrl: "",
      viewCount: "1万次观看",
    },
    {
      title: "Missing Views",
      url: "https://www.youtube.com/watch?v=ccc333",
      channelUrl: "https://www.youtube.com/@ChannelThree",
      viewCount: "",
    },
    {
      title: "Second Search Result",
      url: "https://youtube.com/watch?v=ddd444",
      channelUrl: "https://youtube.com/@ChannelFour",
      viewCount: "53万次观看",
    },
  ]);

  assert.deepEqual(records, [
    {
      index: 1,
      title: "First Search Result",
      url: "https://www.youtube.com/watch?v=aaa111",
      channelUrl: "https://www.youtube.com/@ChannelOne",
      viewCount: "9.9万次观看",
      viewCountValue: 99000,
    },
    {
      index: 2,
      title: "Second Search Result",
      url: "https://www.youtube.com/watch?v=ddd444",
      channelUrl: "https://www.youtube.com/@ChannelFour",
      viewCount: "53万次观看",
      viewCountValue: 530000,
    },
  ]);
});

test("parseViewCountText normalizes chinese and plain counts for sorting", () => {
  assert.equal(parseViewCountText("9.9万次观看"), 99000);
  assert.equal(parseViewCountText("1.2亿次观看"), 120000000);
  assert.equal(parseViewCountText("5346次观看"), 5346);
  assert.equal(parseViewCountText("4.1万次观看"), 41000);
  assert.equal(parseViewCountText("无观看数据"), 0);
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

test("findPrimaryVideoLink prefers explicit title link over thumbnail watch link", () => {
  const titleLink = {
    id: "video-title-link",
    href: "https://www.youtube.com/watch?v=title123",
  };
  const thumbnailLink = {
    id: "thumbnail",
    href: "https://www.youtube.com/watch?v=thumb999",
  };
  const fakeRoot = {
    querySelector(selector) {
      if (selector === "#video-title-link, a#video-title-link, #video-title, a.ytLockupMetadataViewModelTitle") {
        return titleLink;
      }
      if (selector === "a[href*='/watch?v=']") {
        return thumbnailLink;
      }
      return null;
    },
  };

  assert.equal(findPrimaryVideoLink(fakeRoot), titleLink);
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

test("parseWindowAssignedJson reads inline assigned json object", () => {
  const scriptText = 'window.__INITIAL_STATE__={"bvid":"BV1RPET6tEp2","videoData":{"pages":[{"page":1},{"page":2}]}};(function(){})();';
  assert.deepEqual(parseWindowAssignedJson(scriptText, "__INITIAL_STATE__"), {
    bvid: "BV1RPET6tEp2",
    videoData: {
      pages: [{ page: 1 }, { page: 2 }],
    },
  });
});

test("extractBilibiliInitialState reads initial state from document scripts", () => {
  const doc = {
    querySelectorAll(selector) {
      assert.equal(selector, "script");
      return [
        { textContent: "console.log('before');" },
        {
          textContent: 'window.__INITIAL_STATE__={"bvid":"BV1RPET6tEp2","videoData":{"pages":[{"page":1,"part":"第一集","duration":100},{"page":2,"part":"第二集","duration":200}]}};',
        },
      ];
    },
  };

  assert.deepEqual(extractBilibiliInitialState(doc), {
    bvid: "BV1RPET6tEp2",
    videoData: {
      pages: [
        { page: 1, part: "第一集", duration: 100 },
        { page: 2, part: "第二集", duration: 200 },
      ],
    },
  });
});
