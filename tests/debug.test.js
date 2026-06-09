const test = require("node:test");
const assert = require("node:assert/strict");

const {
  GLOBAL_FLAG,
  ensureDefaultFlag,
  getConfiguredDefault,
  isEnabled,
} = require("../core/debug.js");

test("getConfiguredDefault reads debug.enabled from extension config", () => {
  const root = {
    ExtensionConfig: {
      debug: {
        enabled: true,
      },
    },
  };

  assert.equal(getConfiguredDefault(root), true);
  assert.equal(getConfiguredDefault({}), false);
});

test("ensureDefaultFlag initializes debug flag from config", () => {
  const root = {
    ExtensionConfig: {
      debug: {
        enabled: true,
      },
    },
  };
  ensureDefaultFlag(root);

  assert.equal(root[GLOBAL_FLAG], true);
  assert.equal(isEnabled(root), true);
});

test("isEnabled reflects explicit global flag value", () => {
  const root = {
    [GLOBAL_FLAG]: true,
  };

  assert.equal(isEnabled(root), true);
});
