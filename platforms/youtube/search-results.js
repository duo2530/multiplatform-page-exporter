(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.YouTubeSearchResultsPage = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const extractor = globalThis.ExtractorUtils;
  const schema = globalThis.ExportSchema;
  const SEARCH_RESULT_CARD_SELECTOR = "ytd-video-renderer";

  function getMetadataItems(root) {
    return Array.from(root.querySelectorAll("#metadata-line span.inline-metadata-item"))
      .map((node) => (node.textContent || "").trim())
      .filter(Boolean);
  }

  function collectSearchResultCandidates(doc) {
    const cards = Array.from(doc.querySelectorAll(SEARCH_RESULT_CARD_SELECTOR));

    return cards.map((card) => {
      const titleLink = card.querySelector("#video-title, a#video-title-link, a.ytLockupMetadataViewModelTitle");
      const channelLink = card.querySelector("ytd-channel-name a, #channel-name a");
      const metadataItems = getMetadataItems(card);

      return {
        title: extractor.extractLinkTitle(titleLink),
        url: titleLink?.href || titleLink?.getAttribute("href") || "",
        channelUrl: channelLink?.href || channelLink?.getAttribute("href") || "",
        viewCount: metadataItems[0] || "",
      };
    });
  }

  function normalizeYouTubeSearchResultRecords(rawRecords) {
    return extractor.normalizeSearchResultRecords(rawRecords).map((record) => schema.normalizeRecord({
      index: record.index,
      platform: "youtube",
      pageType: "search-results",
      title: record.title,
      contentUrl: record.url,
      authorUrl: record.channelUrl,
      viewCountText: record.viewCount,
      viewCountValue: record.viewCountValue,
      durationText: "",
    }));
  }

  function scrape(doc, context) {
    const records = normalizeYouTubeSearchResultRecords(collectSearchResultCandidates(doc));
    if (records.length === 0) {
      return schema.createErrorResponse("当前搜索结果页没有抓到可导出的结果。请先等待结果加载完成，并向下滚动让更多卡片出现。");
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
    normalizeYouTubeSearchResultRecords,
    scrape,
  };
});
