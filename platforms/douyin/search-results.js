(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory({
      extractor: require("../../lib/extractor.js"),
      schema: require("../../core/schema.js"),
    });
    return;
  }

  root.DouyinSearchResultsPage = factory({
    extractor: root.ExtractorUtils,
    schema: root.ExportSchema,
  });
})(typeof globalThis !== "undefined" ? globalThis : this, function (deps) {
  const extractor = deps.extractor;
  const schema = deps.schema;
  const CARD_SELECTOR = '[id^="waterfall_item_"]';
  const VIDEO_ID_PATTERN = /^waterfall_item_(\d+)$/;
  const DURATION_PATTERN = /^\d{1,2}:\d{2}(?::\d{2})?$/;
  const COUNT_PATTERN = /^[\d,.]+(?:万|亿)?$/;
  const DATE_PATTERN = /^(?:刚刚|昨天|前天|\d+\s*(?:分钟|小时|天|周)前|\d{1,2}月\d{1,2}日|\d{4}年\d{1,2}月\d{1,2}日|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})$/;

  function extractDouyinSearchVideoId(cardId) {
    const match = String(cardId || "").match(VIDEO_ID_PATTERN);
    return match?.[1] || "";
  }

  function buildDouyinSearchVideoUrl(videoId) {
    return /^\d+$/.test(String(videoId || ""))
      ? `https://www.douyin.com/video/${videoId}`
      : null;
  }

  function parseDouyinSearchCardText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const durationIndex = lines.findIndex((line) => DURATION_PATTERN.test(line));
    if (durationIndex < 0 || !COUNT_PATTERN.test(lines[durationIndex + 1] || "")) {
      return null;
    }

    let dateIndex = -1;
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      if (DATE_PATTERN.test(lines[index].replace(/^[·•・\s]+/, ""))) {
        dateIndex = index;
        break;
      }
    }

    const authorIndex = dateIndex - 1;
    if (dateIndex < 0 || authorIndex <= durationIndex + 1 || !lines[authorIndex].startsWith("@")) {
      return null;
    }

    const title = lines.slice(durationIndex + 2, authorIndex).join("\n").trim();
    const authorName = lines[authorIndex].replace(/^@/, "").trim();
    if (!title || !authorName) {
      return null;
    }

    return {
      durationText: lines[durationIndex],
      likeCountText: lines[durationIndex + 1],
      title,
      authorName,
      publishDateText: lines[dateIndex].replace(/^[·•・\s]+/, ""),
    };
  }

  function normalizeDouyinSearchResultRecords(rawRecords) {
    const records = [];
    const seenIds = new Set();

    for (const rawRecord of rawRecords || []) {
      const videoId = /^\d+$/.test(String(rawRecord?.videoId || ""))
        ? String(rawRecord.videoId)
        : "";
      const title = String(rawRecord?.title || "").trim();
      const durationText = String(rawRecord?.durationText || "").trim();
      const contentUrl = buildDouyinSearchVideoUrl(videoId);
      if (!videoId || !title || !DURATION_PATTERN.test(durationText)
        || !contentUrl || seenIds.has(videoId)) {
        continue;
      }

      seenIds.add(videoId);
      const likeCountText = String(rawRecord?.likeCountText || "").trim();
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "douyin",
        pageType: "search-results",
        title,
        likeCountText,
        likeCountValue: extractor.parseViewCountText(likeCountText),
        authorName: String(rawRecord?.authorName || "").trim(),
        durationText,
        publishDateText: rawRecord?.publishDateText,
        contentUrl,
      }));
    }

    return records;
  }

  function collectDouyinSearchResultCandidates(doc) {
    return Array.from(doc.querySelectorAll(CARD_SELECTOR))
      .map((card) => {
        if (!card.querySelector(".search-result-card")) {
          return null;
        }

        const videoId = extractDouyinSearchVideoId(card.id);
        const parsed = parseDouyinSearchCardText(card.innerText || card.textContent || "");
        return videoId && parsed ? { videoId, ...parsed } : null;
      })
      .filter(Boolean);
  }

  function scrape(doc, context) {
    const records = normalizeDouyinSearchResultRecords(
      collectDouyinSearchResultCandidates(doc),
    );
    if (records.length === 0) {
      return schema.createErrorResponse(
        "当前抖音搜索页没有抓到可导出的视频结果。请先等待页面加载完成，并向下滚动让更多卡片出现。",
      );
    }

    return schema.createSuccessResponse({
      platform: context.platform,
      pageType: context.pageType,
      label: "",
      currentUrl: context.currentUrl,
      records,
    });
  }

  return {
    buildDouyinSearchVideoUrl,
    collectDouyinSearchResultCandidates,
    extractDouyinSearchVideoId,
    normalizeDouyinSearchResultRecords,
    parseDouyinSearchCardText,
    scrape,
  };
});
