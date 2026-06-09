(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExtensionDebug = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const GLOBAL_FLAG = "__TOPIC_ASSISTANT_EXTENSION_DEBUG__";
  const PREFIX = "[topic-assistant-extension]";

  function getConfiguredDefault(rootObject) {
    const target = rootObject || globalThis;
    return Boolean(target?.ExtensionConfig?.debug?.enabled);
  }

  function isEnabled(rootObject) {
    const target = rootObject || globalThis;
    return Boolean(target?.[GLOBAL_FLAG]);
  }

  function ensureDefaultFlag(rootObject) {
    const target = rootObject || globalThis;
    if (!(GLOBAL_FLAG in target)) {
      target[GLOBAL_FLAG] = getConfiguredDefault(target);
    }
    return target[GLOBAL_FLAG];
  }

  function log(...args) {
    ensureDefaultFlag(globalThis);
    if (!isEnabled(globalThis)) {
      return;
    }

    console.log(PREFIX, ...args);
  }

  return {
    GLOBAL_FLAG,
    PREFIX,
    getConfiguredDefault,
    ensureDefaultFlag,
    isEnabled,
    log,
  };
});
