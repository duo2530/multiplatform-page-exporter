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

    return {
      kind: "ready",
      message: `已抓取 ${scrapeResult.total} 条`,
      columns: projected?.columns || [],
      rows: projected?.rows || [],
    };
  }

  return {
    resolvePopupState,
  };
});
