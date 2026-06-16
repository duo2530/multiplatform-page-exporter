const test = require("node:test");
const assert = require("node:assert/strict");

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
