(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.PopupState = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function resolvePopupState({ scrapeResult, template, projected }) {
    if (scrapeResult?.ok && scrapeResult?.mode === "text") {
      return {
        kind: "ready-text",
        message: "已识别当前页文本，可点击复制",
        previewText: scrapeResult?.previewText || "",
        textContent: scrapeResult?.textContent || "",
      };
    }

    if (!scrapeResult?.ok && template) {
      return {
        kind: "matched-empty",
        message: `已匹配“${template.name || "未命名模板"}”模板，但当前页面没有识别到可导出的内容。请等待页面加载完成或向下滚动后重试。`,
      };
    }

    if (!scrapeResult?.ok) {
      return {
        kind: "unsupported",
        message: scrapeResult?.error || "当前页面暂不支持抓取",
      };
    }

    if (!template) {
      return {
        kind: "no-template",
        message: "当前页面没有匹配的导出模板",
      };
    }

    const filteredHeadhunterCount = Number.isInteger(scrapeResult?.filteredHeadhunterCount)
      ? scrapeResult.filteredHeadhunterCount
      : 0;
    const readyMessage = filteredHeadhunterCount > 0
      ? `已抓取 ${scrapeResult.total} 条，已排除 ${filteredHeadhunterCount} 条猎头职位`
      : `已抓取 ${scrapeResult.total} 条`;

    return {
      kind: "ready",
      message: readyMessage,
      columns: projected?.columns || [],
      rows: projected?.rows || [],
    };
  }

  return {
    resolvePopupState,
  };
});
