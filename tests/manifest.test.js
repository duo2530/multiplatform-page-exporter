const test = require("node:test");
const assert = require("node:assert/strict");

const manifest = require("../manifest.json");

test("manifest exposes options page and storage permission", () => {
  assert.ok(manifest.permissions.includes("storage"));
  assert.equal(manifest.options_page, "settings.html");
});
