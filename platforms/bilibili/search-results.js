(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory({
      extractor: require("../../lib/extractor.js"),
      schema: require("../../core/schema.js"),
    });
    return;
  }

  root.BilibiliSearchResultsPage = factory({
    extractor: root.ExtractorUtils,
    schema: root.ExportSchema,
  });
})(typeof globalThis !== "undefined" ? globalThis : this, function (deps) {
  const extractor = deps.extractor;
  const schema = deps.schema;
  const BV_URL_PATTERN = /\/video\/(BV[0-9A-Za-z]+)/i;

  function normalizeBilibiliVideoUrl(urlString) {
    try {
      const url = new URL(urlString, "https://www.bilibili.com");
      const match = url.pathname.match(BV_URL_PATTERN);
      if (!match || !match[1]) {
        return null;
      }

      return `https://www.bilibili.com/video/${match[1]}`;
    } catch (_error) {
      return null;
    }
  }

  function collectBilibiliSearchResultCandidates(doc) {
    const cards = Array.from(doc.querySelectorAll(".bili-video-card"));

    return cards.map((card) => {
      const titleLink = card.querySelector(".bili-video-card__info--tit a")
        || Array.from(card.querySelectorAll("a")).find((link) => /\/video\//i.test(link.href || ""));
      const statTexts = Array.from(card.querySelectorAll(".bili-video-card__stats--item"))
        .map((node) => (node.textContent || "").trim())
        .filter(Boolean);
      const publishDateText = (card.querySelector(".bili-video-card__info--date")?.textContent || "")
        .replace(/^·\s*/, "")
        .trim();

      return {
        title: card.querySelector(".bili-video-card__info--tit")?.textContent?.trim() || "",
        contentUrl: titleLink?.href || "",
        viewCountText: statTexts[0] || "",
        durationText: card.querySelector(".bili-video-card__stats__duration")?.textContent?.trim() || "",
        publishDateText,
      };
    });
  }

  function normalizeBilibiliSearchResultRecords(rawRecords) {
    const records = [];
    const seenIds = new Set();

    for (const rawRecord of rawRecords || []) {
      const title = typeof rawRecord?.title === "string" ? rawRecord.title.trim() : "";
      const contentUrl = normalizeBilibiliVideoUrl(rawRecord?.contentUrl);
      const viewCountText = typeof rawRecord?.viewCountText === "string" ? rawRecord.viewCountText.trim() : "";
      const durationText = typeof rawRecord?.durationText === "string" ? rawRecord.durationText.trim() : "";

      if (!title || !contentUrl) {
        continue;
      }

      const match = contentUrl.match(BV_URL_PATTERN);
      const videoId = match?.[1] || "";
      if (!videoId || seenIds.has(videoId)) {
        continue;
      }

      seenIds.add(videoId);
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "bilibili",
        pageType: "search-results",
        title,
        contentUrl,
        authorUrl: "",
        viewCountText,
        viewCountValue: extractor.parseViewCountText(viewCountText),
        durationText,
        publishDateText: rawRecord?.publishDateText,
      }));
    }

    return records;
  }

  function scrape(doc, context) {
    const records = normalizeBilibiliSearchResultRecords(collectBilibiliSearchResultCandidates(doc));
    if (records.length === 0) {
      return schema.createErrorResponse("当前 B 站搜索页没有抓到可导出的普通视频结果。请先等待页面加载完成，并向下滚动让更多卡片出现。");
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
    collectBilibiliSearchResultCandidates,
    normalizeBilibiliSearchResultRecords,
    normalizeBilibiliVideoUrl,
    scrape,
  };
});
