(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./templates.js"));
    return;
  }

  root.PopupFlow = factory(root.ExportTemplates);
})(typeof globalThis !== "undefined" ? globalThis : this, function (templatesModule) {
  function prepareScrapeRequest(templates, currentUrl) {
    const template = templatesModule.matchTemplateByUrl(templates, currentUrl);
    if (!template) {
      return {
        ok: false,
        error: "当前 URL 没有匹配的抓取模板，请前往设置页面添加 URL 规则。",
      };
    }

    if (!template.scraperId) {
      return {
        ok: false,
        template,
        error: `模板“${template.name || "未命名模板"}”尚未选择抓取类型。`,
      };
    }

    return {
      ok: true,
      template,
      message: {
        type: "SCRAPE_CURRENT_PAGE",
        scraperId: template.scraperId,
        templateName: template.name || "未命名模板",
        options: template.options && typeof template.options === "object"
          ? JSON.parse(JSON.stringify(template.options))
          : {},
      },
    };
  }

  return {
    prepareScrapeRequest,
  };
});
