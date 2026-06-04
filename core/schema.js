(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExportSchema = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;

  function normalizeRecord(record) {
    const platform = record?.platform || "";
    const pageType = record?.pageType || "";
    const title = record?.title || "";
    const contentUrl = record?.contentUrl || record?.url || "";
    const authorUrl = record?.authorUrl || record?.channelUrl || "";
    const viewCountText = record?.viewCountText || record?.viewCount || "";
    const viewCountValue = Number.isFinite(record?.viewCountValue) ? record.viewCountValue : 0;
    const durationText = record?.durationText || record?.duration || "";

    return {
      index: record?.index || 0,
      platform,
      pageType,
      title,
      contentUrl,
      authorUrl,
      viewCountText,
      viewCountValue,
      durationText,
      url: contentUrl,
      channelUrl: authorUrl,
      viewCount: viewCountText,
      duration: durationText,
    };
  }

  function createSuccessResponse({ platform, pageType, label, currentUrl, records }) {
    return {
      ok: true,
      platform,
      pageType,
      channelName: label || "",
      currentUrl,
      records,
      total: records.length,
    };
  }

  function createErrorResponse(error) {
    return {
      ok: false,
      error,
    };
  }

  function buildExportFilename({ platform, pageType, label }) {
    const cleanedLabel = typeof label === "string"
      ? label.replace(INVALID_FILENAME_CHARS, "").trim()
      : "";

    if (cleanedLabel) {
      return `${cleanedLabel}导出.csv`;
    }

    const platformPart = platform || "page";
    const pageTypePart = pageType || "results";
    return `${platformPart}-${pageTypePart}.csv`;
  }

  return {
    buildExportFilename,
    createErrorResponse,
    createSuccessResponse,
    normalizeRecord,
  };
});
