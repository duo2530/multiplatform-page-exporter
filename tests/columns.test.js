const test = require("node:test");
const assert = require("node:assert/strict");

const columnsModule = require("../core/columns.js");

test("columns exposes Boss job fields in stable order", () => {
  const bossColumns = columnsModule.COLUMN_DEFINITIONS.filter((column) =>
    [
      "jobTitle",
      "salaryText",
      "experienceText",
      "educationText",
      "companyName",
      "locationText",
      "jobUrl",
      "companyUrl",
    ].includes(column.key));

  assert.deepEqual(bossColumns, [
    { key: "jobTitle", label: "职位" },
    { key: "salaryText", label: "薪资" },
    { key: "experienceText", label: "经验" },
    { key: "educationText", label: "学历" },
    { key: "companyName", label: "公司" },
    { key: "locationText", label: "地点" },
    { key: "jobUrl", label: "职位链接" },
    { key: "companyUrl", label: "公司链接" },
  ]);
});
