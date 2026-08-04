const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const boss = require("../platforms/boss/job-search-results.js");

test("fixture keeps Boss card selectors and hunter marker", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "boss-job-search-results.html"),
    "utf8",
  );
  assert.equal((html.match(/class="job-card-box"/g) || []).length, 3);
  assert.match(html, /class="job-name"/);
  assert.match(html, /class="job-salary"/);
  assert.match(html, /alt="猎头"/);
  assert.match(html, /class="more-job-btn"/);
});

test("decodeBossSalary maps verified private-use digits", () => {
  assert.equal(boss.decodeBossSalary("-K"), "40-60K");
  assert.equal(boss.decodeBossSalary("-K·薪"), "15-20K·13薪");
  assert.equal(boss.decodeBossSalary("-K"), "9-13K");
  assert.equal(boss.decodeBossSalary("-K"), "-13K");
});

test("splitBossJobTags separates education and keeps internship details", () => {
  assert.deepEqual(boss.splitBossJobTags(["3-5年", "本科"]), {
    experienceText: "3-5年",
    educationText: "本科",
  });
  assert.deepEqual(boss.splitBossJobTags(["5天/周", "12个月", "本科"]), {
    experienceText: "5天/周 / 12个月",
    educationText: "本科",
  });
});

test("normalizeBossUrl creates canonical job and company links", () => {
  assert.equal(
    boss.normalizeBossUrl("/job_detail/abc.html?securityId=x#top", "job"),
    "https://www.zhipin.com/job_detail/abc.html",
  );
  assert.equal(
    boss.normalizeBossUrl("/gongsi/company.html?from=top-card", "company"),
    "https://www.zhipin.com/gongsi/company.html",
  );
  assert.equal(boss.normalizeBossUrl("https://example.com/job_detail/abc.html", "job"), "");
  assert.equal(boss.normalizeBossUrl("https://www.zhipin.com/job_detail/", "job"), "");
});

const candidates = [
  {
    jobTitle: "Java开发工程师",
    rawSalaryText: "-K·薪",
    tags: ["3-5年", "本科"],
    companyName: "示例科技",
    locationText: "上海·浦东新区·曹路",
    jobHref: "/job_detail/normal.html",
    companyHref: "/gongsi/normal.html?from=top-card",
    isHeadhunter: false,
  },
  {
    jobTitle: "高级全栈工程师",
    rawSalaryText: "-K",
    tags: ["3-5年", "本科"],
    companyName: "某计算机软件公司",
    locationText: "上海",
    jobHref: "/job_detail/hunter.html",
    companyHref: "",
    isHeadhunter: true,
  },
  {
    jobTitle: "无链接职位",
    rawSalaryText: "",
    tags: [],
    companyName: "",
    locationText: "",
    jobHref: "",
    companyHref: "",
    isHeadhunter: false,
  },
];

test("normalizeBossJobCandidates excludes headhunters by default", () => {
  const result = boss.normalizeBossJobCandidates(candidates, {
    includeHeadhunters: false,
  });
  assert.equal(result.records.length, 1);
  assert.equal(result.filteredHeadhunterCount, 1);
  assert.equal(result.records[0].salaryText, "15-20K·13薪");
  assert.equal(result.records[0].jobUrl, "https://www.zhipin.com/job_detail/normal.html");
  assert.equal(result.records[0].companyUrl, "https://www.zhipin.com/gongsi/normal.html");
});

test("normalizeBossJobCandidates includes hunter when enabled", () => {
  const result = boss.normalizeBossJobCandidates(candidates, {
    includeHeadhunters: true,
  });
  assert.equal(result.records.length, 2);
  assert.equal(result.filteredHeadhunterCount, 0);
  assert.equal(result.records[1].companyUrl, "");
});

function textNode(textContent) {
  return { textContent };
}

function linkNode(textContent, href) {
  return {
    textContent,
    getAttribute(name) {
      return name === "href" ? href : null;
    },
  };
}

function createBossCardMock({
  jobTitle,
  jobHref,
  salary,
  tags,
  companyName,
  companyHref,
  location,
  isHeadhunter,
}) {
  const jobLink = linkNode(jobTitle, jobHref);
  const companyLink = companyHref ? linkNode(companyName, companyHref) : null;
  return {
    querySelector(selector) {
      const values = {
        "a.job-name[href]": jobLink,
        "a.boss-info[href]": companyLink,
        ".job-salary": textNode(salary),
        ".boss-name": textNode(companyName),
        ".company-location": textNode(location),
        'img.job-tag-icon[alt="猎头"]': isHeadhunter ? {} : null,
      };
      return values[selector] || null;
    },
    querySelectorAll(selector) {
      return selector === ".tag-list li" ? tags.map(textNode) : [];
    },
  };
}

test("collectBossJobCandidates reads only job cards and isolates broken cards", () => {
  const selectors = [];
  const normalCard = createBossCardMock({
    jobTitle: "Java开发工程师",
    jobHref: "/job_detail/normal.html",
    salary: "-K",
    tags: ["3-5年", "本科"],
    companyName: "示例科技",
    companyHref: "/gongsi/normal.html",
    location: "上海·浦东新区·曹路",
    isHeadhunter: false,
  });
  const brokenCard = {
    querySelector() {
      throw new Error("broken card");
    },
  };
  const doc = {
    querySelectorAll(selector) {
      selectors.push(selector);
      return selector === ".job-card-box" ? [normalCard, brokenCard] : [];
    },
  };

  const result = boss.collectBossJobCandidates(doc);
  assert.deepEqual(selectors, [".job-card-box"]);
  assert.equal(result.length, 1);
  assert.equal(result[0].jobTitle, "Java开发工程师");
  assert.equal(result[0].isHeadhunter, false);
});
