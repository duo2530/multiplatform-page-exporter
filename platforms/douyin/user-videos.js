(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../../core/schema.js"));
    return;
  }

  root.DouyinUserVideosPage = factory(root.ExportSchema);
})(typeof globalThis !== "undefined" ? globalThis : this, function (schema) {
  const CONTENT_PATH_PATTERN = /^\/(video|note)\/(\d+)\/?$/;

  function normalizeDouyinContentUrl(urlString) {
    try {
      const url = new URL(urlString, "https://www.douyin.com");
      if (url.hostname !== "www.douyin.com") {
        return null;
      }

      const match = url.pathname.match(CONTENT_PATH_PATTERN);
      return match ? `https://www.douyin.com/${match[1]}/${match[2]}` : null;
    } catch (_error) {
      return null;
    }
  }

  function normalizeDouyinTitle(altText, authorName) {
    const title = typeof altText === "string" ? altText.trim() : "";
    const author = typeof authorName === "string" ? authorName.trim() : "";
    if (!title || !author) {
      return title;
    }

    for (const separator of ["：", ":"]) {
      const prefix = `${author}${separator}`;
      if (title.startsWith(prefix)) {
        return title.slice(prefix.length).trim();
      }
    }

    return title;
  }

  function collectDouyinUserVideoCandidates(doc) {
    const links = Array.from(
      doc.querySelectorAll('[data-e2e="user-post-list"] a[href]'),
    );

    return links
      .map((link) => ({
        altText: link.querySelector("img")?.getAttribute("alt") || "",
        contentUrl: link.getAttribute("href") || "",
      }))
      .filter((candidate) => Boolean(normalizeDouyinContentUrl(candidate.contentUrl)));
  }

  function normalizeDouyinUserVideoRecords(rawRecords, authorName) {
    const records = [];
    const seenIds = new Set();

    for (const rawRecord of rawRecords || []) {
      const contentUrl = normalizeDouyinContentUrl(rawRecord?.contentUrl);
      const title = normalizeDouyinTitle(rawRecord?.altText, authorName);
      const contentMatch = contentUrl
        ? new URL(contentUrl).pathname.match(CONTENT_PATH_PATTERN)
        : null;
      const contentKey = contentMatch ? `${contentMatch[1]}:${contentMatch[2]}` : "";

      if (!contentUrl || !title || !contentKey || seenIds.has(contentKey)) {
        continue;
      }

      seenIds.add(contentKey);
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "douyin",
        pageType: "user-videos",
        title,
        contentUrl,
      }));
    }

    return records;
  }

  function getDouyinAuthorName(doc) {
    const userInfo = doc.querySelector('[data-e2e="user-info"]');
    const userInfoText = userInfo?.innerText || userInfo?.textContent || "";
    return userInfoText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) || "";
  }

  function scrape(doc, context) {
    const authorName = getDouyinAuthorName(doc);
    const candidates = collectDouyinUserVideoCandidates(doc);
    const records = normalizeDouyinUserVideoRecords(candidates, authorName);
    if (records.length === 0) {
      return schema.createErrorResponse(
        "当前抖音用户主页没有抓到可导出的作品。请先等待页面加载完成，并向下滚动让更多作品出现。",
      );
    }

    return schema.createSuccessResponse({
      platform: context.platform,
      pageType: context.pageType,
      label: authorName,
      currentUrl: context.currentUrl,
      records,
    });
  }

  return {
    collectDouyinUserVideoCandidates,
    getDouyinAuthorName,
    normalizeDouyinContentUrl,
    normalizeDouyinTitle,
    normalizeDouyinUserVideoRecords,
    scrape,
  };
});
