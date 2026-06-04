const test = require("node:test");
const assert = require("node:assert/strict");

const {
  moveItem,
  toggleColumn,
} = require("../core/settings-state.js");

test("moveItem reorders template columns by drag intent", () => {
  assert.deepEqual(
    moveItem(["title", "viewCountText", "contentUrl"], 2, 0),
    ["contentUrl", "title", "viewCountText"],
  );
});

test("toggleColumn updates enabled flag only for requested key", () => {
  const columns = [
    { key: "title", enabled: true },
    { key: "contentUrl", enabled: false },
  ];

  assert.deepEqual(toggleColumn(columns, "contentUrl", true), [
    { key: "title", enabled: true },
    { key: "contentUrl", enabled: true },
  ]);
});
