(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ClipboardUtils = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function createClipboardItemData(tsv, html, supportsMimeType) {
    const data = {
      "text/plain": new Blob([tsv], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" }),
    };

    if (typeof supportsMimeType === "function" && supportsMimeType("text/tab-separated-values")) {
      data["text/tab-separated-values"] = new Blob([tsv], {
        type: "text/tab-separated-values",
      });
    }

    return data;
  }

  return {
    createClipboardItemData,
  };
});
