(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.YouTubeChannelVideosPage = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const extractor = globalThis.ExtractorUtils;
  const schema = globalThis.ExportSchema;
  const CHANNEL_VIDEO_CARD_SELECTOR = "ytd-rich-grid-renderer ytd-rich-item-renderer";

  function collectVideoCandidates(doc) {
    const cards = Array.from(doc.querySelectorAll(CHANNEL_VIDEO_CARD_SELECTOR));
    return cards.map((card) => {
      const link = extractor.findPrimaryVideoLink(card);
      return {
        title: extractor.extractLinkTitle(link),
        url: link?.href || link?.getAttribute("href") || "",
      };
    });
  }

  function getMetadataItems(root) {
    return Array.from(root.querySelectorAll("#metadata-line span.inline-metadata-item"))
      .map((node) => (node.textContent || "").trim())
      .filter(Boolean);
  }

  function getChannelName(doc, currentUrl) {
    const headerTitle = doc.querySelector(
      "ytd-channel-name #text, ytd-channel-name yt-formatted-string",
    )?.textContent;

    return extractor.resolveChannelName({
      currentUrl,
      headerTitle,
      metaTitle: doc.querySelector('meta[property="og:title"]')?.content || "",
      documentTitle: doc.title || "",
    });
  }

  function getCurrentChannelUrl(doc, currentUrl) {
    const canonicalUrl = doc.querySelector('link[rel="canonical"]')?.href || "";
    return extractor.normalizeChannelUrl(canonicalUrl) || extractor.normalizeChannelUrl(currentUrl) || "";
  }

  function extractViewCountFromCard(card) {
    const metadataItems = getMetadataItems(card);
    if (metadataItems[0]) {
      return metadataItems[0];
    }

    const text = (card.innerText || "").replace(/\s+/g, " ");
    const match = text.match(/([0-9.,万亿千百]+次观看)/);
    return match?.[1] || "";
  }

  function normalizeYouTubeChannelVideoRecords(doc, currentUrl) {
    const cards = Array.from(doc.querySelectorAll(CHANNEL_VIDEO_CARD_SELECTOR));
    const viewCountByIndex = cards.map((card) => extractViewCountFromCard(card));
    const authorUrl = getCurrentChannelUrl(doc, currentUrl);

    return extractor.normalizeVideoRecords(collectVideoCandidates(doc)).map((record, index) => schema.normalizeRecord({
      index: record.index,
      platform: "youtube",
      pageType: "channel-videos",
      title: record.title,
      contentUrl: record.url,
      authorUrl,
      viewCountText: viewCountByIndex[index] || "",
      viewCountValue: extractor.parseViewCountText(viewCountByIndex[index] || ""),
      durationText: "",
    }));
  }

  function scrape(doc, context) {
    const records = normalizeYouTubeChannelVideoRecords(doc, context.currentUrl);
    if (records.length === 0) {
      return schema.createErrorResponse("当前页面没有抓到视频。请先确认已切到“最新”，并滚动到页面底部。");
    }

    return schema.createSuccessResponse({
      platform: context.platform,
      pageType: context.pageType,
      label: getChannelName(doc, context.currentUrl),
      currentUrl: context.currentUrl,
      records,
    });
  }

  return {
    normalizeYouTubeChannelVideoRecords,
    scrape,
  };
});
