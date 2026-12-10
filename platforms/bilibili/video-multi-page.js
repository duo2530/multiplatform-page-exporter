(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory({
      extractor: require("../../lib/extractor.js"),
      schema: require("../../core/schema.js"),
    });
    return;
  }

  root.BilibiliMultiPageVideoPage = factory({
    extractor: root.ExtractorUtils,
    schema: root.ExportSchema,
  });
})(typeof globalThis !== "undefined" ? globalThis : this, function (deps) {
  const debug = globalThis.ExtensionDebug;
  const extractor = deps.extractor;
  const schema = deps.schema;
  const BV_URL_PATTERN = /^\/video\/(BV[0-9A-Za-z]+)\/?$/i;

  function normalizeBilibiliVideoPageUrl(urlString) {
    try {
      const url = new URL(urlString, "https://www.bilibili.com");
      const match = url.pathname.match(BV_URL_PATTERN);
      if (!match || !match[1]) {
        return null;
      }

      return {
        bvid: match[1],
      };
    } catch (_error) {
      return null;
    }
  }

  function formatDuration(durationSeconds) {
    const totalSeconds = Number(durationSeconds);
    if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
      return "";
    }

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function buildPageUrl(bvid, pageNumber) {
    const url = new URL(`https://www.bilibili.com/video/${bvid}/`);
    url.searchParams.set("p", String(pageNumber));
    return url.toString();
  }

  function normalizeBilibiliMultiPageVideoRecords({ bvid, currentUrl, pages }) {
    const base = normalizeBilibiliVideoPageUrl(currentUrl) || { bvid };
    const resolvedBvid = bvid || base.bvid;
    const seenPages = new Set();
    const records = [];

    if (!resolvedBvid) {
      return records;
    }

    for (const page of pages || []) {
      const pageNumber = Number(page?.page);
      const title = typeof page?.part === "string" ? page.part.trim() : "";

      if (!Number.isFinite(pageNumber) || pageNumber <= 0 || !title || seenPages.has(pageNumber)) {
        continue;
      }

      seenPages.add(pageNumber);
      const contentUrl = buildPageUrl(resolvedBvid, pageNumber);
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "bilibili",
        pageType: "video-multi-page",
        title,
        contentUrl,
        authorUrl: "",
        viewCountText: "",
        viewCountValue: 0,
        durationText: formatDuration(page?.duration),
      }));
    }

    return records;
  }

  function scrape(doc, context) {
    const state = extractor.resolveBilibiliInitialState(doc, globalThis);
    const currentUrl = context?.currentUrl || globalThis.location?.href || "";
    const bvid = state?.bvid || normalizeBilibiliVideoPageUrl(currentUrl)?.bvid || "";
    const pages = state?.videoData?.pages;
    debug?.log?.("bilibili multi-page scrape state", {
      currentUrl,
      hasState: Boolean(state),
      bvid,
      pageCount: Array.isArray(pages) ? pages.length : 0,
      title: state?.videoData?.title || "",
    });

    const isMultiPage = Array.isArray(pages) && pages.length > 1;
    const season = state?.videoData?.ugc_season;
    const sections = Array.isArray(season?.sections) ? season.sections : [];
    if (!isMultiPage && sections.length === 0) {
      debug?.log?.("bilibili multi-page scrape rejected page", {
        currentUrl,
        reason: "pages missing or not multi-page",
      });
      return schema.createErrorResponse("当前 B 站播放页未检测到多 P 或合集数据，暂不支持导出。");
    }

    const records = isMultiPage ? normalizeBilibiliMultiPageVideoRecords({
      bvid,
      currentUrl,
      pages,
    }) : normalizeSeasonRecords(sections, context.pageType);
    debug?.log?.("bilibili multi-page normalized records", {
      currentUrl,
      recordCount: records.length,
      sampleTitles: records.slice(0, 3).map((record) => record.title),
    });

    if (records.length === 0) {
      debug?.log?.("bilibili multi-page scrape found zero records after normalization", {
        currentUrl,
      });
      return schema.createErrorResponse("当前 B 站播放页没有抓到可导出的分 P 或合集条目。");
    }

    return schema.createSuccessResponse({
      platform: context.platform,
      pageType: context.pageType,
      label: (isMultiPage ? state?.videoData?.title : season?.title) || "",
      currentUrl,
      records,
    });
  }

  function normalizeSeasonRecords(sections, pageType) {
    const seen = new Set();
    const records = [];

    for (const section of sections) {
      if (!Array.isArray(section?.episodes)) {
        continue;
      }
      for (const episode of section.episodes) {
        const bvid = episode?.bvid;
        const title = typeof episode?.title === "string" ? episode.title.trim() : "";
        if (typeof bvid !== "string" || !/^BV[0-9A-Za-z]+$/.test(bvid) || !title || seen.has(bvid)) {
          continue;
        }

        seen.add(bvid);
        records.push(schema.normalizeRecord({
          index: records.length + 1,
          platform: "bilibili",
          pageType,
          title,
          contentUrl: `https://www.bilibili.com/video/${bvid}/`,
          durationText: formatDuration(episode.arc?.duration),
        }));
      }
    }
    return records;
  }

  return {
    buildPageUrl,
    formatDuration,
    normalizeBilibiliMultiPageVideoRecords,
    normalizeBilibiliVideoPageUrl,
    scrape,
  };
});
