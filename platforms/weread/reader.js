(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.WeReadReaderPage = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function normalizeChars(pageChars) {
    return (pageChars || []).filter((item) => (
      item
      && typeof item.t === "string"
      && item.t.trim()
      && Number.isFinite(Number(item.x))
      && Number.isFinite(Number(item.y))
    )).map((item) => ({
      t: item.t,
      x: Number(item.x),
      y: Number(item.y),
    }));
  }

  function groupCharsByLine(pageChars) {
    const lines = new Map();

    for (const item of normalizeChars(pageChars)) {
      const lineKey = Math.round(item.y / 3) * 3;
      if (!lines.has(lineKey)) {
        lines.set(lineKey, []);
      }
      lines.get(lineKey).push(item);
    }

    return Array.from(lines.entries()).sort((left, right) => left[0] - right[0]);
  }

  function buildWeReadPageText(pageChars) {
    const lines = groupCharsByLine(pageChars)
      .map(([, items]) => items
        .slice()
        .sort((left, right) => left.x - right.x)
        .map((item) => item.t)
        .join("")
        .trim())
      .filter(Boolean);

    return lines.join("\n");
  }

  function buildPreviewText(text) {
    return String(text || "").slice(0, 50);
  }

  function scrape(_doc, context) {
    const textContent = buildWeReadPageText(context?.pageChars || []);
    if (!textContent) {
      return {
        ok: false,
        platform: context?.platform || "weread",
        pageType: context?.pageType || "reader",
        mode: "text",
        currentUrl: context?.currentUrl || "",
        error: "当前页还没有捕获到新的绘制文字。请先翻页、切换章节，或触发一次新的页面绘制后再重试。",
      };
    }

    return {
      ok: true,
      platform: context?.platform || "weread",
      pageType: context?.pageType || "reader",
      mode: "text",
      currentUrl: context?.currentUrl || "",
      previewText: buildPreviewText(textContent),
      textContent,
    };
  }

  return {
    buildPreviewText,
    buildWeReadPageText,
    groupCharsByLine,
    normalizeChars,
    scrape,
  };
});
