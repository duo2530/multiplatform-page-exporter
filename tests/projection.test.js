const test = require("node:test");
const assert = require("node:assert/strict");

const {
  COLUMN_DEFINITIONS,
  getColumnDefinitionMap,
  getDefaultColumnOrder,
} = require("../core/columns.js");
const {
  projectRecordsForTemplate,
} = require("../core/projection.js");

test("columns exports fixed unified field pool", () => {
  assert.deepEqual(
    COLUMN_DEFINITIONS.map((column) => column.key),
    [
      "title",
      "contentType",
      "viewCountText",
      "viewCountValue",
      "likeCountText",
      "likeCountValue",
      "authorName",
      "authorUrl",
      "durationText",
      "publishDateText",
      "contentUrl",
      "platform",
      "pageType",
      "jobTitle",
      "salaryText",
      "experienceText",
      "educationText",
      "companyName",
      "locationText",
      "jobUrl",
      "companyUrl",
    ],
  );
});

test("columns exposes label map and default order", () => {
  const map = getColumnDefinitionMap();
  assert.equal(map.title.label, "标题");
  assert.equal(map.contentType.label, "作品类型");
  assert.equal(map.likeCountText.label, "点赞量");
  assert.equal(map.likeCountValue.label, "点赞量数值");
  assert.equal(map.authorName.label, "发布者昵称");
  assert.equal(map.publishDateText.label, "发布日期");
  assert.equal(map.jobTitle.label, "职位");
  assert.equal(map.salaryText.label, "薪资");
  assert.equal(map.experienceText.label, "经验");
  assert.equal(map.educationText.label, "学历");
  assert.equal(map.companyName.label, "公司");
  assert.equal(map.locationText.label, "地点");
  assert.equal(map.jobUrl.label, "职位链接");
  assert.equal(map.companyUrl.label, "公司链接");
  assert.deepEqual(getDefaultColumnOrder(), [
    "title",
    "contentType",
    "viewCountText",
    "viewCountValue",
    "likeCountText",
    "likeCountValue",
    "authorName",
    "authorUrl",
    "durationText",
    "publishDateText",
    "contentUrl",
    "platform",
    "pageType",
    "jobTitle",
    "salaryText",
    "experienceText",
    "educationText",
    "companyName",
    "locationText",
    "jobUrl",
    "companyUrl",
  ]);
});

test("projectRecordsForTemplate keeps enabled columns in template order", () => {
  const result = projectRecordsForTemplate(
    [
      {
        title: "Alpha",
        viewCountText: "9.9万次观看",
        viewCountValue: 99000,
        contentUrl: "https://www.youtube.com/watch?v=aaa111",
      },
    ],
    {
      columns: [
        { key: "contentUrl", enabled: true },
        { key: "title", enabled: true },
        { key: "viewCountValue", enabled: false },
        { key: "viewCountText", enabled: true },
      ],
    },
  );

  assert.deepEqual(
    result.columns.map((column) => column.key),
    ["contentUrl", "title", "viewCountText"],
  );
  assert.deepEqual(result.rows[0], {
    contentUrl: "https://www.youtube.com/watch?v=aaa111",
    title: "Alpha",
    viewCountText: "9.9万次观看",
  });
});
