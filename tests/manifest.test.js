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

test("popup support hint includes douyin user and search pages", () => {
  const popupSource = fs.readFileSync(
    path.join(__dirname, "..", "popup.js"),
    "utf8",
  );

  assert.match(popupSource, /抖音用户主页/);
  assert.match(popupSource, /抖音搜索结果页/);
});
