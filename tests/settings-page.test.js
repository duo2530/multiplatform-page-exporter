const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("settings page exposes scraper type selector", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "..", "settings.html"),
    "utf8",
  );
  const source = fs.readFileSync(
    path.join(__dirname, "..", "settings.js"),
    "utf8",
  );

  assert.match(html, /id="scraperTypeSelect"/);
  assert.match(html, /抓取类型/);
  assert.match(source, /SCRAPER_DEFINITIONS/);
  assert.match(source, /scraperId/);
});
