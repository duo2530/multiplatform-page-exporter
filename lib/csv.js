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

  function getRowValues(record) {
    return [
      record?.platform ?? "",
      record?.pageType ?? "",
      record?.title ?? "",
      record?.viewCountText ?? record?.viewCount ?? "",
      record?.viewCountValue ?? 0,
      record?.authorUrl ?? record?.channelUrl ?? "",
      record?.durationText ?? record?.duration ?? "",
      record?.contentUrl ?? record?.url ?? "",
    ];
  }

  function buildCsvContent(records) {
    const lines = ["平台,页面类型,标题,播放量,播放量数值,发布者链接,时长,内容链接"];

    for (const record of records || []) {
      lines.push(
        getRowValues(record).map((value) => escapeCsvCell(value)).join(","),
      );
    }

    return lines.join("\n");
  }

  function normalizeTsvCell(value) {
    return String(value == null ? "" : value).replace(/\t/g, " ").replace(/\r?\n/g, " ");
  }

  function buildTsvContent(records) {
    const lines = ["平台\t页面类型\t标题\t播放量\t播放量数值\t发布者链接\t时长\t内容链接"];

    for (const record of records || []) {
      lines.push(getRowValues(record).map((value) => normalizeTsvCell(value)).join("\t"));
    }

    return lines.join("\n");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildHtmlTable(records) {
    const headers = ["平台", "页面类型", "标题", "播放量", "播放量数值", "发布者链接", "时长", "内容链接"];
    const headerHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
    const bodyHtml = (records || []).map((record) => {
      const cells = getRowValues(record).map((value) => `<td>${escapeHtml(value)}</td>`).join("");
      return `<tr>${cells}</tr>`;
    }).join("");

    return `<table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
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
    buildHtmlTable,
    buildTsvContent,
    downloadCsv,
    escapeCsvCell,
  };
});
