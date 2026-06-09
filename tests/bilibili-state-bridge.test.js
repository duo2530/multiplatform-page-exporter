const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildBilibiliInitialStatePayload,
} = require("../page-bridge/bilibili-state.js");

test("buildBilibiliInitialStatePayload keeps only clonable fields needed by extension", () => {
  const payload = buildBilibiliInitialStatePayload({
    bvid: "BV1RPET6tEp2",
    videoData: {
      title: "零基础Vibe Coding教程",
      pages: [
        {
          page: 1,
          part: "01_Vibe Coding课程介绍",
          duration: 469,
          from: "vupload",
          fn: () => "not clonable",
        },
        {
          page: 2,
          part: "02_Vibe Coding介绍",
          duration: 615,
          extra: {
            nested: true,
          },
        },
      ],
      kernel: {
        fn: () => "ignore me",
      },
    },
  });

  assert.deepEqual(payload, {
    bvid: "BV1RPET6tEp2",
    videoData: {
      title: "零基础Vibe Coding教程",
      pages: [
        {
          page: 1,
          part: "01_Vibe Coding课程介绍",
          duration: 469,
        },
        {
          page: 2,
          part: "02_Vibe Coding介绍",
          duration: 615,
        },
      ],
    },
  });
});
