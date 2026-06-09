(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExtractorUtils = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const debug = globalThis.ExtensionDebug;
  const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;
  const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com"]);
  const WATCH_ID_PATTERN = /[?&]v=([^&#]+)/i;
  const DURATION_ONLY_PATTERN = /^\d{1,2}:\d{2}(?::\d{2})?$/;
  const BILIBILI_STATE_CACHE_KEY = "__TOPIC_ASSISTANT_PAGE_STATE_CACHE__";

  function extractBalancedJson(text, startIndex) {
    if (typeof text !== "string" || startIndex < 0 || startIndex >= text.length) {
      return "";
    }

    const openingChar = text[startIndex];
    const closingChar = openingChar === "{" ? "}" : openingChar === "[" ? "]" : "";
    if (!closingChar) {
      return "";
    }

    let depth = 0;
    let inString = false;
    let stringQuote = "";
    let escaped = false;

    for (let index = startIndex; index < text.length; index += 1) {
      const char = text[index];

      if (inString) {
        if (escaped) {
          escaped = false;
          continue;
        }

        if (char === "\\") {
          escaped = true;
          continue;
        }

        if (char === stringQuote) {
          inString = false;
          stringQuote = "";
        }

        continue;
      }

      if (char === "'" || char === "\"" || char === "`") {
        inString = true;
        stringQuote = char;
        continue;
      }

      if (char === openingChar) {
        depth += 1;
        continue;
      }

      if (char === closingChar) {
        depth -= 1;
        if (depth === 0) {
          return text.slice(startIndex, index + 1);
        }
      }
    }

    return "";
  }

  function parseWindowAssignedJson(scriptText, variableName) {
    const text = typeof scriptText === "string" ? scriptText : "";
    const escapedVariableName = String(variableName || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = text.match(new RegExp(`${escapedVariableName}\\s*=\\s*([\\[{])`));
    if (!match || typeof match.index !== "number") {
      return null;
    }

    const valueStart = match.index + match[0].length - 1;
    const jsonText = extractBalancedJson(text, valueStart);
    if (!jsonText) {
      return null;
    }

    try {
      return JSON.parse(jsonText);
    } catch (_error) {
      return null;
    }
  }

  function extractWindowAssignedJsonFromDocument(doc, variableName) {
    if (!doc || typeof doc.querySelectorAll !== "function") {
      return null;
    }

    const scripts = Array.from(doc.querySelectorAll("script"));
    debug?.log?.("extractor scanning document scripts", {
      variableName,
      scriptCount: scripts.length,
    });
    for (const script of scripts) {
      const parsed = parseWindowAssignedJson(script.textContent || "", variableName);
      if (parsed) {
        debug?.log?.("extractor parsed assigned json from script", {
          variableName,
          topLevelKeys: Object.keys(parsed).slice(0, 10),
        });
        return parsed;
      }
    }

    debug?.log?.("extractor could not find assigned json in scripts", {
      variableName,
    });
    return null;
  }

  function extractBilibiliInitialState(doc) {
    return extractWindowAssignedJsonFromDocument(doc, "__INITIAL_STATE__");
  }

  function resolveBilibiliInitialState(doc, rootObject) {
    const target = rootObject || globalThis;
    const cached = target?.[BILIBILI_STATE_CACHE_KEY]?.bilibiliInitialState || null;
    if (cached) {
      debug?.log?.("extractor resolved bilibili initial state from cache", {
        pageCount: cached?.videoData?.pages?.length || 0,
      });
      return cached;
    }

    const parsed = extractBilibiliInitialState(doc);
    debug?.log?.("extractor resolved bilibili initial state from document", {
      pageCount: parsed?.videoData?.pages?.length || 0,
    });
    return parsed;
  }

  function isYouTubeVideosPage(urlString) {
    try {
      const url = new URL(urlString);
      return YOUTUBE_HOSTS.has(url.hostname) && /\/videos(?:\/)?$/i.test(url.pathname);
    } catch (_error) {
      return false;
    }
  }

  function isYouTubeSearchResultsPage(urlString) {
    try {
      const url = new URL(urlString);
      return YOUTUBE_HOSTS.has(url.hostname) && /^\/results\/?$/i.test(url.pathname);
    } catch (_error) {
      return false;
    }
  }

  function normalizeVideoUrl(urlString) {
    try {
      const url = new URL(urlString, "https://www.youtube.com");
      const match = url.search.match(WATCH_ID_PATTERN);

      if (!match || !match[1]) {
        return null;
      }

      return `https://www.youtube.com/watch?v=${match[1]}`;
    } catch (_error) {
      return null;
    }
  }

  function normalizeChannelUrl(urlString) {
    try {
      const url = new URL(urlString, "https://www.youtube.com");
      if (!YOUTUBE_HOSTS.has(url.hostname)) {
        return null;
      }

      if (!/^\/(@|channel\/|c\/|user\/)/i.test(url.pathname)) {
        return null;
      }

      return `https://www.youtube.com${url.pathname}`;
    } catch (_error) {
      return null;
    }
  }

  function parseViewCountText(viewCountText) {
    const text = typeof viewCountText === "string" ? viewCountText.trim() : "";
    if (!text) {
      return 0;
    }

    const match = text.match(/([\d.,]+)\s*([万亿]?)/);
    if (!match) {
      return 0;
    }

    const numeric = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(numeric)) {
      return 0;
    }

    const unit = match[2] || "";
    if (unit === "亿") {
      return Math.round(numeric * 100000000);
    }
    if (unit === "万") {
      return Math.round(numeric * 10000);
    }

    return Math.round(numeric);
  }

  function normalizeVideoRecords(rawRecords) {
    const records = [];
    const seenIds = new Set();

    for (const rawRecord of rawRecords || []) {
      const title = typeof rawRecord?.title === "string" ? rawRecord.title.trim() : "";
      const normalizedUrl = normalizeVideoUrl(rawRecord?.url);

      if (!title || !normalizedUrl) {
        continue;
      }

      const videoId = normalizedUrl.split("v=")[1];
      if (!videoId || seenIds.has(videoId)) {
        continue;
      }

      seenIds.add(videoId);
      records.push({
        index: records.length + 1,
        title,
        url: normalizedUrl,
      });
    }

    return records;
  }

  function normalizeSearchResultRecords(rawRecords) {
    const records = [];
    const seenIds = new Set();

    for (const rawRecord of rawRecords || []) {
      const title = typeof rawRecord?.title === "string" ? rawRecord.title.trim() : "";
      const normalizedUrl = normalizeVideoUrl(rawRecord?.url);
      const normalizedChannelUrl = normalizeChannelUrl(rawRecord?.channelUrl);
      const viewCount = typeof rawRecord?.viewCount === "string" ? rawRecord.viewCount.trim() : "";

      if (!title || !normalizedUrl || !normalizedChannelUrl || !viewCount) {
        continue;
      }

      const videoId = normalizedUrl.split("v=")[1];
      if (!videoId || seenIds.has(videoId)) {
        continue;
      }

      seenIds.add(videoId);
      records.push({
        index: records.length + 1,
        title,
        viewCount,
        viewCountValue: parseViewCountText(viewCount),
        channelUrl: normalizedChannelUrl,
        url: normalizedUrl,
      });
    }

    return records;
  }

  function findPrimaryVideoLink(root) {
    if (!root || typeof root.querySelector !== "function") {
      return null;
    }

    return root.querySelector("#video-title-link, a#video-title-link, #video-title, a.ytLockupMetadataViewModelTitle")
      || root.querySelector("a[href*='/watch?v=']");
  }

  function extractLinkTitle(link) {
    const titleAttr = typeof link?.getAttribute === "function"
      ? (link.getAttribute("title") || "").trim()
      : "";
    if (titleAttr) {
      return titleAttr;
    }

    const textContent = typeof link?.textContent === "string" ? link.textContent.trim() : "";
    if (textContent && !DURATION_ONLY_PATTERN.test(textContent)) {
      return textContent;
    }

    const ariaLabel = typeof link?.getAttribute === "function"
      ? (link.getAttribute("aria-label") || "").trim()
      : "";
    return ariaLabel;
  }

  function extractChannelNameFromText(titleText) {
    const text = typeof titleText === "string" ? titleText.trim() : "";
    if (!text) {
      return "";
    }

    return text.replace(/\s*-\s*YouTube\s*$/i, "").trim();
  }

  function extractChannelHandleFromUrl(urlString) {
    try {
      const url = new URL(urlString);
      const match = url.pathname.match(/^\/@([^/]+)\/videos(?:\/)?$/i);
      return match?.[1] ? decodeURIComponent(match[1]).trim() : "";
    } catch (_error) {
      return "";
    }
  }

  function resolveChannelName({ currentUrl, headerTitle, metaTitle, documentTitle }) {
    const visibleName = extractChannelNameFromText(headerTitle);
    if (visibleName) {
      return visibleName;
    }

    const handleName = extractChannelHandleFromUrl(currentUrl);
    if (handleName) {
      return handleName;
    }

    const metaName = extractChannelNameFromText(metaTitle);
    if (metaName) {
      return metaName;
    }

    return extractChannelNameFromText(documentTitle);
  }

  function buildExportFilename(channelName) {
    const cleaned = typeof channelName === "string"
      ? channelName.replace(INVALID_FILENAME_CHARS, "").trim()
      : "";

    if (!cleaned) {
      return "youtube-videos.csv";
    }

    return `${cleaned}视频列表.csv`;
  }

  return {
    buildExportFilename,
    extractLinkTitle,
    findPrimaryVideoLink,
    parseViewCountText,
    resolveChannelName,
    extractChannelNameFromText,
    isYouTubeSearchResultsPage,
    isYouTubeVideosPage,
    normalizeChannelUrl,
    normalizeSearchResultRecords,
    normalizeVideoRecords,
    normalizeVideoUrl,
    extractBilibiliInitialState,
    BILIBILI_STATE_CACHE_KEY,
    extractWindowAssignedJsonFromDocument,
    parseWindowAssignedJson,
    resolveBilibiliInitialState,
  };
});
