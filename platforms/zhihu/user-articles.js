(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../../core/schema.js"));
    return;
  }

  root.ZhihuUserArticlesPage = factory(root.ExportSchema);
})(typeof globalThis !== "undefined" ? globalThis : this, function (schema) {
  const ARTICLE_TITLE_SELECTOR = "#Profile-posts .ArticleItem .ContentItem-title a[href]";

  function getArticleUrl(href, currentUrl) {
    try {
      const url = new URL(href, currentUrl);
      const match = url.pathname.match(/^\/p\/(\d+)\/?$/);
      if (url.origin === "https://zhuanlan.zhihu.com" && match) {
        return `https://zhuanlan.zhihu.com/p/${match[1]}`;
      }
    } catch (_error) {
      return "";
    }
    return "";
  }

  function scrape(doc, { platform, pageType, currentUrl }) {
    const { pathname } = new URL(currentUrl);
    if (!/^\/(?:people|org)\/[^/]+\/posts\/?$/.test(pathname)) {
      return schema.createErrorResponse("请打开知乎用户主页的「文章」标签后重试。");
    }

    const records = [];
    const seenUrls = new Set();
    for (const link of doc.querySelectorAll(ARTICLE_TITLE_SELECTOR)) {
      const title = link.textContent.trim();
      const contentUrl = getArticleUrl(link.getAttribute("href"), currentUrl);
      if (!title || !contentUrl || seenUrls.has(contentUrl)) {
        continue;
      }
      seenUrls.add(contentUrl);
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform,
        pageType,
        title,
        contentUrl,
      }));
    }

    if (records.length === 0) {
      return schema.createErrorResponse("当前知乎用户文章页没有可导出的文章，请等待文章列表加载后重试。");
    }

    return schema.createSuccessResponse({ platform, pageType, currentUrl, records });
  }

  return { scrape };
});
