(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExportSchema = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;

  function padDatePart(value) {
    return String(value).padStart(2, "0");
  }

  function formatDate(date) {
    return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
  }

  function shiftDateByDays(baseDate, days) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + days);
    return date;
  }

  function normalizePublishDateText(value) {
    const raw = String(value || "")
      .trim()
      .replace(/^[·•・\s]+/, "");
    if (!raw) {
      return "";
    }

    let match = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (match) {
      const [, year, month, day] = match;
      return `${year}-${padDatePart(month)}-${padDatePart(day)}`;
    }

    match = raw.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
    if (match) {
      const [, year, month, day] = match;
      return `${year}-${padDatePart(month)}-${padDatePart(day)}`;
    }

    match = raw.match(/^(\d{1,2})[-/.](\d{1,2})$/);
    if (match) {
      const [, month, day] = match;
      const year = new Date().getFullYear();
      return `${year}-${padDatePart(month)}-${padDatePart(day)}`;
    }

    match = raw.match(/^(\d{1,2})月(\d{1,2})日$/);
    if (match) {
      const [, month, day] = match;
      const year = new Date().getFullYear();
      return `${year}-${padDatePart(month)}-${padDatePart(day)}`;
    }

    if (raw === "昨天") {
      return formatDate(shiftDateByDays(new Date(), -1));
    }

    if (raw === "前天") {
      return formatDate(shiftDateByDays(new Date(), -2));
    }

    match = raw.match(/^(\d+)\s*天前$/);
    if (match) {
      return formatDate(shiftDateByDays(new Date(), -Number(match[1])));
    }

    match = raw.match(/^(\d+)\s*周前$/);
    if (match) {
      return formatDate(shiftDateByDays(new Date(), -Number(match[1]) * 7));
    }

    if (/^\d+\s*(小时|分钟)前$/.test(raw) || raw === "刚刚") {
      return formatDate(new Date());
    }

    return "";
  }

  function normalizeRecord(record) {
    const platform = record?.platform || "";
    const pageType = record?.pageType || "";
    const title = record?.title || "";
    const contentType = ["视频", "图文"].includes(record?.contentType)
      ? record.contentType
      : "";
    const contentUrl = record?.contentUrl || record?.url || "";
    const authorUrl = record?.authorUrl || record?.channelUrl || "";
    const viewCountText = record?.viewCountText || record?.viewCount || "";
    const viewCountValue = Number.isFinite(record?.viewCountValue) ? record.viewCountValue : 0;
    const likeCountText = record?.likeCountText || "";
    const likeCountValue = Number.isFinite(record?.likeCountValue) ? record.likeCountValue : 0;
    const authorName = record?.authorName || "";
    const durationText = record?.durationText || record?.duration || "";
    const publishDateText = normalizePublishDateText(record?.publishDateText || "");
    const jobTitle = record?.jobTitle || "";
    const rawSalaryText = record?.rawSalaryText || "";
    const salaryText = record?.salaryText || "";
    const experienceText = record?.experienceText || "";
    const educationText = record?.educationText || "";
    const companyName = record?.companyName || "";
    const locationText = record?.locationText || "";
    const jobUrl = record?.jobUrl || "";
    const companyUrl = record?.companyUrl || "";

    return {
      index: record?.index || 0,
      platform,
      pageType,
      title,
      contentType,
      contentUrl,
      authorUrl,
      viewCountText,
      viewCountValue,
      likeCountText,
      likeCountValue,
      authorName,
      durationText,
      publishDateText,
      url: contentUrl,
      channelUrl: authorUrl,
      viewCount: viewCountText,
      duration: durationText,
      jobTitle,
      rawSalaryText,
      salaryText,
      experienceText,
      educationText,
      companyName,
      locationText,
      jobUrl,
      companyUrl,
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
    normalizePublishDateText,
    normalizeRecord,
  };
});
