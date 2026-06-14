const test = require("node:test");
const assert = require("node:assert/strict");

const bridge = require("../page-bridge/weread-canvas.js");

test("normalizeWeReadCanvasPayload keeps only clonable char fields", () => {
  const payload = bridge.normalizeWeReadCanvasPayload([
    { t: "你", x: 10.4, y: 20.6, ignored: true },
    { t: "好", x: 21, y: 20, ctx: {} },
  ]);

  assert.deepEqual(payload, [
    { t: "你", x: 10.4, y: 20.6 },
    { t: "好", x: 21, y: 20 },
  ]);
});

test("ensureWeReadCanvasHook marks installed flag once", () => {
  const target = {};
  bridge.ensureWeReadCanvasHook(target, {
    CanvasRenderingContext2D: { prototype: { fillText() {} } },
  });
  bridge.ensureWeReadCanvasHook(target, {
    CanvasRenderingContext2D: { prototype: { fillText() {} } },
  });

  assert.equal(target.__TOPIC_ASSISTANT_WEREAD_HOOK_INSTALLED__, true);
});

test("ensureWeReadCanvasHook keeps chars when rendering continues on the same url", () => {
  const target = {};
  const fills = [];
  const context2d = {
    prototype: {
      fillText(text, x, y) {
        fills.push({ text, x, y });
      },
    },
  };
  const location = {
    href: "https://weread.qq.com/web/reader/chapter-1",
  };

  bridge.ensureWeReadCanvasHook(target, {
    CanvasRenderingContext2D: context2d,
    location,
  });

  context2d.prototype.fillText("第一章", 10, 10);
  context2d.prototype.fillText("内容", 20, 10);

  location.href = "https://weread.qq.com/web/reader/chapter-1";
  context2d.prototype.fillText("第二页", 10, 30);

  assert.deepEqual(bridge.readWeReadPageChars(target), [
    { t: "第一章", x: 10, y: 10 },
    { t: "内容", x: 20, y: 10 },
    { t: "第二页", x: 10, y: 30 },
  ]);
});

test("ensureWeReadCanvasHook clears chars when rendering switches to a different url", () => {
  const target = {};
  const context2d = {
    prototype: {
      fillText() {},
    },
  };
  const location = {
    href: "https://weread.qq.com/web/reader/chapter-1",
  };

  bridge.ensureWeReadCanvasHook(target, {
    CanvasRenderingContext2D: context2d,
    location,
  });

  context2d.prototype.fillText("第一章", 10, 10);
  context2d.prototype.fillText("内容", 20, 10);

  location.href = "https://weread.qq.com/web/reader/chapter-2";
  context2d.prototype.fillText("第二章", 10, 10);
  context2d.prototype.fillText("新内容", 20, 10);

  assert.deepEqual(bridge.readWeReadPageChars(target), [
    { t: "第二章", x: 10, y: 10 },
    { t: "新内容", x: 20, y: 10 },
  ]);
});
