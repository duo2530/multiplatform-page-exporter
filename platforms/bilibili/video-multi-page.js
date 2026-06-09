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
        vdSource: url.searchParams.get("vd_source") || "",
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

  function buildPageUrl(bvid, pageNumber, vdSource) {
    const url = new URL(`https://www.bilibili.com/video/${bvid}/`);
    url.searchParams.set("p", String(pageNumber));
    if (vdSource) {
      url.searchParams.set("vd_source", vdSource);
    }
    return url.toString();
  }

  function normalizeBilibiliMultiPageVideoRecords({ bvid, currentUrl, pages }) {
    const base = normalizeBilibiliVideoPageUrl(currentUrl) || { bvid, vdSource: "" };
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
      const contentUrl = buildPageUrl(resolvedBvid, pageNumber, base.vdSource);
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

    if (!Array.isArray(pages) || pages.length <= 1) {
      debug?.log?.("bilibili multi-page scrape rejected page", {
        currentUrl,
        reason: "pages missing or not multi-page",
      });
      return schema.createErrorResponse("当前 B 站播放页不是多 P / 选集页面，暂不支持导出。");
    }

    const records = normalizeBilibiliMultiPageVideoRecords({
      bvid,
      currentUrl,
      pages,
    });
    debug?.log?.("bilibili multi-page normalized records", {
      currentUrl,
      recordCount: records.length,
      sampleTitles: records.slice(0, 3).map((record) => record.title),
    });

    if (records.length === 0) {
      debug?.log?.("bilibili multi-page scrape found zero records after normalization", {
        currentUrl,
      });
      return schema.createErrorResponse("当前 B 站多 P 播放页没有抓到可导出的选集数据。");
    }

    return schema.createSuccessResponse({
      platform: context.platform,
      pageType: context.pageType,
      label: state?.videoData?.title || "",
      currentUrl,
      records,
    });
  }

  return {
    buildPageUrl,
    formatDuration,
    normalizeBilibiliMultiPageVideoRecords,
    normalizeBilibiliVideoPageUrl,
    scrape,
  };
});
