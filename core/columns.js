(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExportColumns = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const COLUMN_DEFINITIONS = [
    { key: "title", label: "标题" },
    { key: "contentType", label: "作品类型" },
    { key: "viewCountText", label: "播放量" },
    { key: "viewCountValue", label: "播放量数值" },
    { key: "likeCountText", label: "点赞量" },
    { key: "likeCountValue", label: "点赞量数值" },
    { key: "authorName", label: "发布者昵称" },
    { key: "authorUrl", label: "发布者链接" },
    { key: "durationText", label: "时长" },
    { key: "publishDateText", label: "发布日期" },
    { key: "contentUrl", label: "内容链接" },
    { key: "platform", label: "平台" },
    { key: "pageType", label: "页面类型" },
  ];

  function getColumnDefinitionMap() {
    return Object.fromEntries(
      COLUMN_DEFINITIONS.map((column) => [column.key, column]),
    );
  }

  function getDefaultColumnOrder() {
    return COLUMN_DEFINITIONS.map((column) => column.key);
  }

  return {
    COLUMN_DEFINITIONS,
    getColumnDefinitionMap,
    getDefaultColumnOrder,
  };
});
