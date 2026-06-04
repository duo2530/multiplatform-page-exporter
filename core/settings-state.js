(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.SettingsState = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function moveItem(items, fromIndex, toIndex) {
    const list = Array.isArray(items) ? items.slice() : [];
    if (
      fromIndex < 0
      || toIndex < 0
      || fromIndex >= list.length
      || toIndex >= list.length
      || fromIndex === toIndex
    ) {
      return list;
    }

    const [item] = list.splice(fromIndex, 1);
    list.splice(toIndex, 0, item);
    return list;
  }

  function toggleColumn(columns, key, enabled) {
    return (columns || []).map((column) => (
      column.key === key
        ? { key: column.key, enabled: Boolean(enabled) }
        : { key: column.key, enabled: Boolean(column.enabled) }
    ));
  }

  return {
    moveItem,
    toggleColumn,
  };
});
