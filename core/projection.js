(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./columns.js"));
    return;
  }

  root.ExportProjection = factory(root.ExportColumns);
})(typeof globalThis !== "undefined" ? globalThis : this, function (columnsModule) {
  const definitionMap = columnsModule.getColumnDefinitionMap();

  function projectRecordsForTemplate(records, template) {
    const columns = (template?.columns || [])
      .filter((column) => column.enabled && definitionMap[column.key])
      .map((column) => definitionMap[column.key]);

    const rows = (records || []).map((record) => {
      const row = {};
      for (const column of columns) {
        row[column.key] = record?.[column.key] ?? "";
      }
      return row;
    });

    return { columns, rows };
  }

  return {
    projectRecordsForTemplate,
  };
});
