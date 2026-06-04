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
    const lines = ["标题,播放量,播放量数值,发布者链接,视频链接"];

    for (const record of records || []) {
      lines.push(
        [
          escapeCsvCell(record?.title ?? ""),
          escapeCsvCell(record?.viewCount ?? ""),
          escapeCsvCell(record?.viewCountValue ?? 0),
          escapeCsvCell(record?.channelUrl ?? ""),
          escapeCsvCell(record?.url ?? ""),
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
