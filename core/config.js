(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.ExtensionConfig = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  return {
    debug: {
      enabled: true,
    },
  };
});
