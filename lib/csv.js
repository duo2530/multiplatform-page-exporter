(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.CsvUtils = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function escapeCsvCell(value) {
    const text = value == null ? "" : String(value);
    if (!/[",\n]/.test(text)) {
      return text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  function buildCsvContent(records) {
    const lines = ["平台,页面类型,标题,播放量,播放量数值,发布者链接,时长,内容链接"];

    for (const record of records || []) {
      const platform = record?.platform ?? "";
      const pageType = record?.pageType ?? "";
      const title = record?.title ?? "";
      const viewCountText = record?.viewCountText ?? record?.viewCount ?? "";
      const viewCountValue = record?.viewCountValue ?? 0;
      const authorUrl = record?.authorUrl ?? record?.channelUrl ?? "";
      const durationText = record?.durationText ?? record?.duration ?? "";
      const contentUrl = record?.contentUrl ?? record?.url ?? "";

      lines.push(
        [
          escapeCsvCell(platform),
          escapeCsvCell(pageType),
          escapeCsvCell(title),
          escapeCsvCell(viewCountText),
          escapeCsvCell(viewCountValue),
          escapeCsvCell(authorUrl),
          escapeCsvCell(durationText),
          escapeCsvCell(contentUrl),
        ].join(","),
      );
    }

    return lines.join("\n");
  }

  function downloadCsv(filename, content) {
    const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  }

  return {
    buildCsvContent,
    downloadCsv,
    escapeCsvCell,
  };
});
