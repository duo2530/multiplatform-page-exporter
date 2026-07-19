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
  const CONTENT_ID_PATTERN = /^waterfall_item_(\d+)$/;
  const DURATION_PATTERN = /^\d{1,2}:\d{2}(?::\d{2})?$/;
  const COUNT_PATTERN = /^[\d,.]+(?:万|亿)?$/;
  const DATE_PATTERN = /^(?:刚刚|昨天|前天|\d+\s*(?:分钟|小时|天|周)前|\d{1,2}月\d{1,2}日|\d{4}年\d{1,2}月\d{1,2}日|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})$/;

  function extractDouyinSearchContentId(cardId) {
    const match = String(cardId || "").match(CONTENT_ID_PATTERN);
    return match?.[1] || "";
  }

  function extractDouyinSearchVideoId(cardId) {
    return extractDouyinSearchContentId(cardId);
  }

  function buildDouyinSearchContentUrl(contentId, contentType) {
    if (!/^\d+$/.test(String(contentId || ""))) {
      return null;
    }

    const pathType = contentType === "图文"
      ? "note"
      : contentType === "视频"
        ? "video"
        : "";
    return pathType
      ? `https://www.douyin.com/${pathType}/${contentId}`
      : null;
  }

  function buildDouyinSearchVideoUrl(videoId) {
    return buildDouyinSearchContentUrl(videoId, "视频");
  }

  function findDateIndex(lines) {
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      if (DATE_PATTERN.test(lines[index].replace(/^[·•・\s]+/, ""))) {
        return index;
      }
    }
    return -1;
  }

  function findAuthorIndex(lines, dateIndex, typeIndex) {
    const endIndex = dateIndex >= 0 ? dateIndex : lines.length;
    for (let index = endIndex - 1; index > typeIndex; index -= 1) {
      if (lines[index].startsWith("@")) {
        return index;
      }
    }
    return -1;
  }

  function parseDouyinSearchCardText(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const typeIndex = lines.findIndex(
      (line) => DURATION_PATTERN.test(line) || line === "图文",
    );
    if (typeIndex < 0) {
      return null;
    }

    const contentType = lines[typeIndex] === "图文" ? "图文" : "视频";
    const durationText = contentType === "视频" ? lines[typeIndex] : "";
    const likeIndex = COUNT_PATTERN.test(lines[typeIndex + 1] || "")
      ? typeIndex + 1
      : -1;
    const likeCountText = likeIndex >= 0 ? lines[likeIndex] : "";
    const titleStart = likeIndex >= 0 ? likeIndex + 1 : typeIndex + 1;
    const dateIndex = findDateIndex(lines);
    const authorIndex = findAuthorIndex(lines, dateIndex, typeIndex);
    const titleEnd = authorIndex >= 0
      ? authorIndex
      : dateIndex >= 0
        ? dateIndex
        : lines.length;
    const title = lines.slice(titleStart, titleEnd).join("\n").trim();
    if (!title) {
      return null;
    }

    return {
      contentType,
      durationText,
      likeCountText,
      title,
      authorName: authorIndex >= 0
        ? lines[authorIndex].replace(/^@/, "").trim()
        : "",
      publishDateText: dateIndex >= 0
        ? lines[dateIndex].replace(/^[·•・\s]+/, "")
        : "",
    };
  }

  function normalizeDouyinSearchResultRecords(rawRecords) {
    const records = [];
    const seenKeys = new Set();

    for (const rawRecord of rawRecords || []) {
      const contentId = /^\d+$/.test(
        String(rawRecord?.contentId || rawRecord?.videoId || ""),
      )
        ? String(rawRecord.contentId || rawRecord.videoId)
        : "";
      const contentType = ["视频", "图文"].includes(rawRecord?.contentType)
        ? rawRecord.contentType
        : rawRecord?.videoId
          ? "视频"
          : "";
      const title = String(rawRecord?.title || "").trim();
      const durationText = String(rawRecord?.durationText || "").trim();
      const contentUrl = buildDouyinSearchContentUrl(contentId, contentType);
      const contentKey = `${contentType}:${contentId}`;
      if (!contentId || !contentType || !title || !contentUrl || seenKeys.has(contentKey)) {
        continue;
      }

      seenKeys.add(contentKey);
      const likeCountText = String(rawRecord?.likeCountText || "").trim();
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "douyin",
        pageType: "search-results",
        title,
        contentType,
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

        const contentId = extractDouyinSearchContentId(card.id);
        const parsed = parseDouyinSearchCardText(
          card.innerText || card.textContent || "",
        );
        return contentId && parsed ? { contentId, ...parsed } : null;
      })
      .filter(Boolean);
  }

  function scrape(doc, context) {
    const records = normalizeDouyinSearchResultRecords(
      collectDouyinSearchResultCandidates(doc),
    );
    if (records.length === 0) {
      return schema.createErrorResponse(
        "当前抖音搜索页没有抓到可导出的作品。请先等待页面加载完成，并向下滚动让更多卡片出现。",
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
    buildDouyinSearchContentUrl,
    buildDouyinSearchVideoUrl,
    collectDouyinSearchResultCandidates,
    extractDouyinSearchContentId,
    extractDouyinSearchVideoId,
    normalizeDouyinSearchResultRecords,
    parseDouyinSearchCardText,
    scrape,
  };
});
