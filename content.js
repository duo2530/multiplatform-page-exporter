(function () {
  const extractor = globalThis.ExtractorUtils;
  if (!extractor) {
    return;
  }

  const VIDEO_LINK_SELECTORS = [
    "ytd-rich-grid-renderer ytd-rich-item-renderer a#video-title-link",
    "ytd-rich-grid-renderer ytd-rich-item-renderer a.ytLockupMetadataViewModelTitle",
    "ytd-rich-grid-renderer ytd-rich-item-renderer a[href*='/watch?v=']",
  ].join(", ");

  function collectVideoCandidates(doc) {
    const links = Array.from(doc.querySelectorAll(VIDEO_LINK_SELECTORS));
    return links.map((link) => ({
      title: extractor.extractLinkTitle(link),
      url: link.href || link.getAttribute("href") || "",
    }));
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

  function scrapeCurrentPage() {
    if (!extractor.isYouTubeVideosPage(globalThis.location.href)) {
      return {
        ok: false,
        error: "当前页面不是 YouTube 的 /videos 页面，请先切到频道的视频页。",
      };
    }

    const records = extractor.normalizeVideoRecords(collectVideoCandidates(document));
    if (records.length === 0) {
      return {
        ok: false,
        error: "当前页面没有抓到视频。请先确认已切到“最新”，并滚动到页面底部。",
      };
    }

    return {
      ok: true,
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
