const test = require("node:test");
const assert = require("node:assert/strict");

const {
  collectDouyinUserVideoCandidates,
  getDouyinAuthorName,
  normalizeDouyinContentUrl,
  normalizeDouyinTitle,
  normalizeDouyinUserVideoRecords,
} = require("../platforms/douyin/user-videos.js");

const EMPTY_BOSS_JOB_FIELDS = {
  jobTitle: "",
  rawSalaryText: "",
  salaryText: "",
  experienceText: "",
  educationText: "",
  companyName: "",
  locationText: "",
  jobUrl: "",
  companyUrl: "",
};

function withEmptyBossJobFields(records) {
  return records.map((record) => ({ ...record, ...EMPTY_BOSS_JOB_FIELDS }));
}

test("getDouyinAuthorName reads the first visible user info line", () => {
  const doc = {
    querySelector(selector) {
      assert.equal(selector, '[data-e2e="user-info"]');
      return {
        innerText: "微速云科技小程序开发，各行业都可以做\n关注\n963",
        textContent: "微速云科技小程序开发，各行业都可以做关注963",
      };
    },
  };

  assert.equal(
    getDouyinAuthorName(doc),
    "微速云科技小程序开发，各行业都可以做",
  );
});

test("normalizeDouyinContentUrl builds canonical video and note links", () => {
  assert.equal(
    normalizeDouyinContentUrl("/video/7582140831805836602?previous_page=app_code_link"),
    "https://www.douyin.com/video/7582140831805836602",
  );
  assert.equal(
    normalizeDouyinContentUrl("//www.douyin.com/note/7584620671302749489?from=profile"),
    "https://www.douyin.com/note/7584620671302749489",
  );
  assert.equal(normalizeDouyinContentUrl("/video/not-an-id"), null);
});

test("normalizeDouyinTitle removes the exact author prefix and keeps full copy", () => {
  const fullCopy = "餐饮小程序|小程序怎么开?\n传统茶馆想突破营收瓶颈，完整方案如下。";

  assert.equal(
    normalizeDouyinTitle(`微速云科技：${fullCopy}`, "微速云科技"),
    fullCopy,
  );
  assert.equal(
    normalizeDouyinTitle("其他作者：原样保留", "微速云科技"),
    "其他作者：原样保留",
  );
});

test("normalizeDouyinUserVideoRecords keeps order and filters duplicates and invalid rows", () => {
  const records = normalizeDouyinUserVideoRecords([
    {
      altText: "微速云科技：第一条完整文案\n第二行",
      contentUrl: "/video/7582140831805836602",
    },
    {
      altText: "微速云科技：重复作品",
      contentUrl: "/video/7582140831805836602?from=tab",
    },
    {
      altText: "",
      contentUrl: "/video/7550228350112402745",
    },
    {
      altText: "微速云科技：非法链接",
      contentUrl: "/photo/7550228350112402745",
    },
    {
      altText: "微速云科技：第二条文案",
      contentUrl: "https://www.douyin.com/video/7543572396072111419?source=profile",
    },
    {
      altText: "微速云科技：第一条图文",
      contentUrl: "//www.douyin.com/note/7584620671302749489",
    },
    {
      altText: "微速云科技：与视频数字 ID 相同的图文",
      contentUrl: "/note/7582140831805836602",
    },
  ], "微速云科技");

  assert.deepEqual(records, withEmptyBossJobFields([
    {
      index: 1,
      platform: "douyin",
      pageType: "user-videos",
      title: "第一条完整文案\n第二行",
      contentType: "",
      contentUrl: "https://www.douyin.com/video/7582140831805836602",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "",
      publishDateText: "",
      url: "https://www.douyin.com/video/7582140831805836602",
      channelUrl: "",
      viewCount: "",
      duration: "",
    },
    {
      index: 2,
      platform: "douyin",
      pageType: "user-videos",
      title: "第二条文案",
      contentType: "",
      contentUrl: "https://www.douyin.com/video/7543572396072111419",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "",
      publishDateText: "",
      url: "https://www.douyin.com/video/7543572396072111419",
      channelUrl: "",
      viewCount: "",
      duration: "",
    },
    {
      index: 3,
      platform: "douyin",
      pageType: "user-videos",
      title: "第一条图文",
      contentType: "",
      contentUrl: "https://www.douyin.com/note/7584620671302749489",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "",
      publishDateText: "",
      url: "https://www.douyin.com/note/7584620671302749489",
      channelUrl: "",
      viewCount: "",
      duration: "",
    },
    {
      index: 4,
      platform: "douyin",
      pageType: "user-videos",
      title: "与视频数字 ID 相同的图文",
      contentType: "",
      contentUrl: "https://www.douyin.com/note/7582140831805836602",
      authorUrl: "",
      viewCountText: "",
      viewCountValue: 0,
      likeCountText: "",
      likeCountValue: 0,
      authorName: "",
      durationText: "",
      publishDateText: "",
      url: "https://www.douyin.com/note/7582140831805836602",
      channelUrl: "",
      viewCount: "",
      duration: "",
    },
  ]));
});

test("collectDouyinUserVideoCandidates reads video and note links in page order", () => {
  function createLink(href, altText) {
    return {
      getAttribute(name) {
        return name === "href" ? href : "";
      },
      querySelector(selector) {
        if (selector !== "img") {
          return null;
        }
        return {
          getAttribute(name) {
            return name === "alt" ? altText : "";
          },
        };
      },
    };
  }
  const links = [
    createLink("//www.douyin.com/note/7584620671302749489", "微速云科技：图文文案"),
    createLink("/video/7582140831805836602", "微速云科技：视频文案"),
    createLink("/user/not-a-work", "不是作品"),
  ];
  const doc = {
    querySelectorAll(selector) {
      assert.equal(
        selector,
        '[data-e2e="user-post-list"] a[href]',
      );
      return links;
    },
  };

  assert.deepEqual(collectDouyinUserVideoCandidates(doc), [
    {
      altText: "微速云科技：图文文案",
      contentUrl: "//www.douyin.com/note/7584620671302749489",
    },
    {
      altText: "微速云科技：视频文案",
      contentUrl: "/video/7582140831805836602",
    },
  ]);
});
