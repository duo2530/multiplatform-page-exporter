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

  function getRowValues(record, columns) {
    return (columns || []).map((column) => record?.[column.key] ?? "");
  }

  function buildCsvContent(records, columns) {
    const header = (columns || []).map((column) => escapeCsvCell(column.label)).join(",");
    const lines = [header];

    for (const record of records || []) {
      lines.push(getRowValues(record, columns).map((value) => escapeCsvCell(value)).join(","));
    }

    return lines.join("\n");
  }

  function normalizeTsvCell(value) {
    return String(value == null ? "" : value).replace(/\t/g, " ").replace(/\r?\n/g, " ");
  }

  function buildTsvContent(records, columns, { includeHeader = true } = {}) {
    const lines = [];
    if (includeHeader) {
      lines.push((columns || []).map((column) => normalizeTsvCell(column.label)).join("\t"));
    }

    for (const record of records || []) {
      lines.push(
        getRowValues(record, columns).map((value) => normalizeTsvCell(value)).join("\t"),
      );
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

  function buildHtmlTable(records, columns, { includeHeader = true } = {}) {
    const headerHtml = includeHeader ? (columns || [])
      .map((column) => `<th>${escapeHtml(column.label)}</th>`)
      .join("") : "";
    const bodyHtml = (records || []).map((record) => {
      const cells = getRowValues(record, columns)
        .map((value) => `<td>${escapeHtml(value)}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    }).join("");

    const headHtml = includeHeader ? `<thead><tr>${headerHtml}</tr></thead>` : "";
    return `<table>${headHtml}<tbody>${bodyHtml}</tbody></table>`;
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
