const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = require("../manifest.json");

test("manifest exposes options page and storage permission", () => {
  assert.ok(manifest.permissions.includes("storage"));
  assert.equal(manifest.options_page, "settings.html");
});

test("manifest exposes wechat read matches and bridge resource", () => {
  assert.ok(manifest.host_permissions.includes("https://weread.qq.com/*"));
  assert.ok(
    manifest.content_scripts.some((entry) => entry.matches.includes("https://weread.qq.com/*")),
  );
  assert.ok(
    manifest.web_accessible_resources.some((entry) =>
      (entry.resources || []).includes("page-bridge/weread-canvas.js")),
  );
});

test("manifest exposes bilibili search matches", () => {
  assert.ok(manifest.host_permissions.includes("https://search.bilibili.com/*"));
  assert.ok(
    manifest.content_scripts.some((entry) => entry.matches.includes("https://search.bilibili.com/*")),
  );
  assert.ok(
    manifest.content_scripts.some((entry) => entry.js.includes("platforms/bilibili/search-results.js")),
  );
});

test("manifest exposes douyin user and search page scripts", () => {
  assert.ok(manifest.host_permissions.includes("https://www.douyin.com/*"));
  const contentScript = manifest.content_scripts.find((entry) =>
    entry.matches.includes("https://www.douyin.com/*"));

  assert.ok(contentScript);
  assert.ok(contentScript.js.includes("platforms/douyin/detectors.js"));
  assert.ok(contentScript.js.includes("platforms/douyin/user-videos.js"));
  assert.ok(contentScript.js.includes("platforms/douyin/search-results.js"));
  assert.ok(
    contentScript.js.indexOf("platforms/douyin/detectors.js")
      < contentScript.js.indexOf("platforms/douyin/user-videos.js"),
  );
  assert.ok(
    contentScript.js.indexOf("platforms/douyin/user-videos.js")
      < contentScript.js.indexOf("platforms/douyin/search-results.js"),
  );
  assert.ok(
    contentScript.js.indexOf("platforms/douyin/search-results.js")
      < contentScript.js.indexOf("core/router.js"),
  );
});

test("manifest exposes Boss job search page script", () => {
  assert.equal(manifest.version, "1.6.0");
  assert.ok(manifest.host_permissions.includes("https://www.zhipin.com/*"));
  const entry = manifest.content_scripts.find((item) =>
    item.matches.includes("https://www.zhipin.com/*"));
  assert.ok(entry);
  assert.ok(entry.js.includes("platforms/boss/job-search-results.js"));
  assert.ok(
    entry.js.indexOf("platforms/boss/job-search-results.js")
      < entry.js.indexOf("core/router.js"),
  );
});

test("manifest injects the Zhihu article scraper on personal and organization profiles", () => {
  for (const match of ["https://www.zhihu.com/people/*", "https://www.zhihu.com/org/*"]) {
    assert.ok(manifest.host_permissions.includes(match));
    const entry = manifest.content_scripts.find((item) => item.matches.includes(match));
    assert.ok(entry);
    const scraperIndex = entry.js.indexOf("platforms/zhihu/user-articles.js");
    assert.ok(scraperIndex >= 0 && scraperIndex < entry.js.indexOf("core/router.js"));
  }
});

test("popup support hint explains template driven matching", () => {
  const popupSource = fs.readFileSync(
    path.join(__dirname, "..", "popup.js"),
    "utf8",
  );

  assert.match(popupSource, /模板 URL 规则/);
  assert.match(popupSource, /抓取类型/);
});

test("scraper catalog loads before template and router consumers", () => {
  const popupHtml = fs.readFileSync(
    path.join(__dirname, "..", "popup.html"),
    "utf8",
  );
  const settingsHtml = fs.readFileSync(
    path.join(__dirname, "..", "settings.html"),
    "utf8",
  );
  const contentScript = manifest.content_scripts[0].js;

  assert.match(popupHtml, /src="core\/scrapers\.js"/);
  assert.match(settingsHtml, /src="core\/scrapers\.js"/);
  assert.ok(contentScript.includes("core/scrapers.js"));
  assert.ok(
    popupHtml.indexOf('src="core/scrapers.js"')
      < popupHtml.indexOf('src="core/templates.js"'),
  );
  assert.ok(
    settingsHtml.indexOf('src="core/scrapers.js"')
      < settingsHtml.indexOf('src="core/templates.js"'),
  );
  assert.ok(
    contentScript.indexOf("core/scrapers.js")
      < contentScript.indexOf("core/router.js"),
  );
});

test("popup flow loads after templates and before popup entry", () => {
  const popupHtml = fs.readFileSync(
    path.join(__dirname, "..", "popup.html"),
    "utf8",
  );
  assert.match(popupHtml, /src="core\/popup-flow\.js"/);
  assert.ok(
    popupHtml.indexOf('src="core/templates.js"')
      < popupHtml.indexOf('src="core/popup-flow.js"'),
  );
  assert.ok(
    popupHtml.indexOf('src="core/popup-flow.js"')
      < popupHtml.indexOf('src="popup.js"'),
  );
});
