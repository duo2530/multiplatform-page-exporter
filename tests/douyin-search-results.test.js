const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildDouyinSearchContentUrl,
  buildDouyinSearchVideoUrl,
  collectDouyinSearchResultCandidates,
  extractDouyinSearchVideoId,
  normalizeDouyinSearchResultRecords,
  parseDouyinSearchCardText,
  scrape,
} = require("../platforms/douyin/search-results.js");

test("extractDouyinSearchVideoId reads only numeric waterfall item ids", () => {
  assert.equal(
    extractDouyinSearchVideoId("waterfall_item_7661167298228538687"),
    "7661167298228538687",
  );
  assert.equal(extractDouyinSearchVideoId("waterfall_item_answer"), "");
});

test("buildDouyinSearchVideoUrl creates a canonical video link", () => {
  assert.equal(
    buildDouyinSearchVideoUrl("7661167298228538687"),
    "https://www.douyin.com/video/7661167298228538687",
  );
  assert.equal(buildDouyinSearchVideoUrl("invalid"), null);
});

test("parseDouyinSearchCardText separates stable card fields", () => {
  assert.deepEqual(
    parseDouyinSearchCardText([
      "06:20",
      "7.2万",
      "第一行标题",
      "第二行完整文案 #Codex",
      "@FredTalk",
      "· 5月7日",
    ].join("\n")),
    {
      contentType: "视频",
      durationText: "06:20",
      likeCountText: "7.2万",
      title: "第一行标题\n第二行完整文案 #Codex",
      authorName: "FredTalk",
      publishDateText: "5月7日",
    },
  );
  assert.equal(parseDouyinSearchCardText("为你生成回答\n没有视频时长"), null);
});

test("parseDouyinSearchCardText accepts a full Chinese publish date", () => {
  assert.deepEqual(
    parseDouyinSearchCardText([
      "02:28",
      "55",
      "你属于那种程序员 #程序员",
      "@码农小博士",
      "· 2025年2月13日",
    ].join("\n")),
    {
      contentType: "视频",
      durationText: "02:28",
      likeCountText: "55",
      title: "你属于那种程序员 #程序员",
      authorName: "码农小博士",
      publishDateText: "2025年2月13日",
    },
  );
});

test("parseDouyinSearchCardText identifies video and note cards", () => {
  assert.equal(
    parseDouyinSearchCardText(
      "00:31\n109\n视频标题\n@作者\n· 2023年12月25日",
    ).contentType,
    "视频",
  );
  assert.deepEqual(
    parseDouyinSearchCardText(
      "图文\n4953\n图文标题\n@程序员泡泡\n· 2024年9月9日",
    ),
    {
      contentType: "图文",
      durationText: "",
      likeCountText: "4953",
      title: "图文标题",
      authorName: "程序员泡泡",
      publishDateText: "2024年9月9日",
    },
  );
});

test("buildDouyinSearchContentUrl creates video and note links", () => {
  assert.equal(
    buildDouyinSearchContentUrl("1", "视频"),
    "https://www.douyin.com/video/1",
  );
  assert.equal(
    buildDouyinSearchContentUrl("2", "图文"),
    "https://www.douyin.com/note/2",
  );
  assert.equal(buildDouyinSearchContentUrl("2", "直播"), null);
});

test("normalizeDouyinSearchResultRecords keeps mixed content in page order", () => {
  const records = normalizeDouyinSearchResultRecords([
    {
      contentId: "1",
      contentType: "视频",
      durationText: "00:31",
      title: "视频",
      likeCountText: "109",
    },
    {
      contentId: "2",
      contentType: "图文",
      durationText: "",
      title: "图文",
      likeCountText: "4953",
    },
  ]);

  assert.deepEqual(records.map((item) => item.contentType), ["视频", "图文"]);
  assert.deepEqual(records.map((item) => item.contentUrl), [
    "https://www.douyin.com/video/1",
    "https://www.douyin.com/note/2",
  ]);
  assert.equal(records[1].durationText, "");
});

test("parseDouyinSearchCardText keeps a typed item when optional metadata is missing", () => {
  assert.deepEqual(
    parseDouyinSearchCardText("图文\n只有标题"),
    {
      contentType: "图文",
      durationText: "",
      likeCountText: "",
      title: "只有标题",
      authorName: "",
      publishDateText: "",
    },
  );
});

test("normalizeDouyinSearchResultRecords keeps order and skips invalid duplicates", () => {
  const records = normalizeDouyinSearchResultRecords([
    {
      videoId: "7661167298228538687",
      title: "第一条",
      likeCountText: "7.2万",
      durationText: "06:20",
      authorName: "FredTalk",
      publishDateText: "5月7日",
    },
    {
      videoId: "7661167298228538687",
      title: "重复条目",
      likeCountText: "1",
      durationText: "00:10",
      authorName: "重复作者",
      publishDateText: "1天前",
    },
    {
      videoId: "invalid",
      title: "非法条目",
      likeCountText: "86",
      durationText: "03:39",
      authorName: "测试作者",
      publishDateText: "2天前",
    },
  ]);

  assert.equal(records.length, 1);
  assert.equal(records[0].likeCountText, "7.2万");
  assert.equal(records[0].likeCountValue, 72000);
  assert.equal(records[0].viewCountText, "");
  assert.equal(records[0].viewCountValue, 0);
  assert.equal(records[0].authorName, "FredTalk");
  assert.equal(
    records[0].contentUrl,
    "https://www.douyin.com/video/7661167298228538687",
  );
});

test("collectDouyinSearchResultCandidates skips AI cards and keeps page order", () => {
  const cards = [
    {
      id: "waterfall_item_7661167298228538687",
      innerText: "08:45\n1654\n第一条视频\n@珍妮丁丁说AI\n· 1周前",
      querySelector(selector) {
        return selector === ".search-result-card" ? {} : null;
      },
    },
    {
      id: "waterfall_item_7662773481733360938",
      innerText: "为你生成回答\n没有视频时长",
      querySelector(selector) {
        return selector === ".search-result-card" ? {} : null;
      },
    },
  ];
  const doc = {
    querySelectorAll(selector) {
      assert.equal(selector, '[id^="waterfall_item_"]');
      return cards;
    },
  };

  assert.deepEqual(collectDouyinSearchResultCandidates(doc), [
    {
      contentId: "7661167298228538687",
      contentType: "视频",
      durationText: "08:45",
      likeCountText: "1654",
      title: "第一条视频",
      authorName: "珍妮丁丁说AI",
      publishDateText: "1周前",
    },
  ]);
});

test("scrape returns a clear error when no valid video exists", () => {
  const result = scrape(
    { querySelectorAll() { return []; } },
    {
      platform: "douyin",
      pageType: "search-results",
      currentUrl: "https://www.douyin.com/root/search/codex",
    },
  );
  assert.equal(result.ok, false);
  assert.match(result.error, /等待页面加载完成/);
});
