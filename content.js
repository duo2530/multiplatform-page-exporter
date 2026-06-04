(function () {
  const extractor = globalThis.ExtractorUtils;
  if (!extractor) {
    return;
  }

  const SEARCH_RESULT_CARD_SELECTOR = "ytd-video-renderer";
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

  function getChannelName(doc) {
    const headerTitle = doc.querySelector(
      "ytd-channel-name #text, ytd-channel-name yt-formatted-string",
    )?.textContent;

    return extractor.resolveChannelName({
      currentUrl: globalThis.location.href,
      headerTitle,
      metaTitle: doc.querySelector('meta[property="og:title"]')?.content || "",
      documentTitle: doc.title || "",
    });
  }

  function getCurrentChannelUrl() {
    const canonicalUrl = document.querySelector('link[rel="canonical"]')?.href || "";
    const currentUrl = globalThis.location.href || "";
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

  function collectChannelVideoRecords(doc) {
    const cards = Array.from(doc.querySelectorAll(CHANNEL_VIDEO_CARD_SELECTOR));
    const viewCountByIndex = cards.map((card) => extractViewCountFromCard(card));
    const channelUrl = getCurrentChannelUrl();

    return extractor.normalizeVideoRecords(collectVideoCandidates(doc)).map((record, index) => ({
      index: record.index,
      title: record.title,
      url: record.url,
      channelUrl,
      viewCount: viewCountByIndex[index] || "",
      viewCountValue: extractor.parseViewCountText(viewCountByIndex[index] || ""),
    }));
  }

  function scrapeSearchResultsPage() {
    const records = extractor.normalizeSearchResultRecords(collectSearchResultCandidates(document));
    if (records.length === 0) {
      return {
        ok: false,
        error: "当前搜索结果页没有抓到可导出的结果。请先等待结果加载完成，并向下滚动让更多卡片出现。",
      };
    }

    return {
      ok: true,
      pageType: "search-results",
      channelName: "",
      currentUrl: globalThis.location.href,
      records,
      total: records.length,
    };
  }

  function scrapeCurrentPage() {
    if (extractor.isYouTubeSearchResultsPage(globalThis.location.href)) {
      return scrapeSearchResultsPage();
    }

    if (!extractor.isYouTubeVideosPage(globalThis.location.href)) {
      return {
        ok: false,
        error: "当前页面暂不支持。请打开 YouTube 搜索结果页，或频道的 /videos 页面后再试。",
      };
    }

    const records = collectChannelVideoRecords(document);
    if (records.length === 0) {
      return {
        ok: false,
        error: "当前页面没有抓到视频。请先确认已切到“最新”，并滚动到页面底部。",
      };
    }

    return {
      ok: true,
      pageType: "channel-videos",
      channelName: getChannelName(document),
      currentUrl: globalThis.location.href,
      records,
      total: records.length,
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "SCRAPE_YOUTUBE_VIDEOS") {
      return false;
    }

    sendResponse(scrapeCurrentPage());
    return false;
  });
})();
