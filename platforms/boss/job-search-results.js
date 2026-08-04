(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../../core/schema.js"));
    return;
  }
  root.BossJobSearchResultsPage = factory(root.ExportSchema);
})(typeof globalThis !== "undefined" ? globalThis : this, function (schema) {
  const EDUCATION_VALUES = new Set([
    "学历不限", "初中及以下", "中专/中技", "高中", "大专", "本科", "硕士", "博士",
  ]);

  function cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function decodeBossSalary(value) {
    return Array.from(String(value || ""), (character) => {
      const codePoint = character.codePointAt(0);
      return codePoint >= 0xE031 && codePoint <= 0xE03A
        ? String(codePoint - 0xE031)
        : character;
    }).join("");
  }

  function normalizeBossUrl(value, kind) {
    try {
      const url = new URL(value, "https://www.zhipin.com");
      const validPath = kind === "job"
        ? /^\/job_detail\/.+\.html$/i.test(url.pathname)
        : /^\/gongsi\/.+\.html$/i.test(url.pathname);
      if (url.protocol !== "https:" || url.hostname !== "www.zhipin.com" || !validPath) {
        return "";
      }
      url.search = "";
      url.hash = "";
      return url.href;
    } catch (_error) {
      return "";
    }
  }

  function splitBossJobTags(values) {
    const tags = (values || []).map(cleanText).filter(Boolean);
    const educationText = tags.find((value) => EDUCATION_VALUES.has(value)) || "";
    return {
      experienceText: tags.filter((value) => value !== educationText).join(" / "),
      educationText,
    };
  }

  function collectBossJobCandidates(doc) {
    const candidates = [];
    for (const card of Array.from(doc.querySelectorAll(".job-card-box"))) {
      try {
        const jobLink = card.querySelector("a.job-name[href]");
        const companyLink = card.querySelector("a.boss-info[href]");
        candidates.push({
          jobTitle: cleanText(jobLink?.textContent),
          rawSalaryText: cleanText(card.querySelector(".job-salary")?.textContent),
          tags: Array.from(card.querySelectorAll(".tag-list li"))
            .map((node) => cleanText(node.textContent)),
          companyName: cleanText(card.querySelector(".boss-name")?.textContent),
          locationText: cleanText(card.querySelector(".company-location")?.textContent),
          jobHref: jobLink?.getAttribute("href") || "",
          companyHref: companyLink?.getAttribute("href") || "",
          isHeadhunter: Boolean(card.querySelector('img.job-tag-icon[alt="猎头"]')),
        });
      } catch (_error) {
        // 单张结构异常的卡片不影响当前页其余卡片。
      }
    }
    return candidates;
  }

  function normalizeBossJobCandidates(candidates, options) {
    const includeHeadhunters = Boolean(options?.includeHeadhunters);
    const records = [];
    const seenJobUrls = new Set();
    let filteredHeadhunterCount = 0;

    for (const candidate of candidates || []) {
      if (candidate?.isHeadhunter && !includeHeadhunters) {
        filteredHeadhunterCount += 1;
        continue;
      }
      const jobTitle = cleanText(candidate?.jobTitle);
      const jobUrl = normalizeBossUrl(candidate?.jobHref, "job");
      if (!jobTitle || !jobUrl || seenJobUrls.has(jobUrl)) {
        continue;
      }
      seenJobUrls.add(jobUrl);
      const rawSalaryText = cleanText(candidate?.rawSalaryText);
      const tagFields = splitBossJobTags(candidate?.tags);
      records.push(schema.normalizeRecord({
        index: records.length + 1,
        platform: "boss",
        pageType: "job-search-results",
        jobTitle,
        rawSalaryText,
        salaryText: decodeBossSalary(rawSalaryText),
        experienceText: tagFields.experienceText,
        educationText: tagFields.educationText,
        companyName: cleanText(candidate?.companyName),
        locationText: cleanText(candidate?.locationText),
        jobUrl,
        companyUrl: normalizeBossUrl(candidate?.companyHref, "company"),
      }));
    }
    return { records, filteredHeadhunterCount };
  }

  function scrape(doc, context) {
    const candidates = collectBossJobCandidates(doc);
    if (candidates.length === 0) {
      return schema.createErrorResponse("当前页面没有已加载的职位卡片，请等待加载或滚动后重试。");
    }
    const normalized = normalizeBossJobCandidates(candidates, context?.options);
    if (normalized.records.length === 0 && normalized.filteredHeadhunterCount > 0) {
      return schema.createErrorResponse("当前已加载职位均为猎头职位，可在模板设置中开启包含猎头职位。");
    }
    if (normalized.records.length === 0) {
      return schema.createErrorResponse("当前职位卡片结构无法识别，页面结构可能已变化。");
    }
    return {
      ...schema.createSuccessResponse({
        platform: context.platform,
        pageType: context.pageType,
        label: "Boss 直聘职位",
        currentUrl: context.currentUrl,
        records: normalized.records,
      }),
      filteredHeadhunterCount: normalized.filteredHeadhunterCount,
    };
  }

  return {
    collectBossJobCandidates,
    decodeBossSalary,
    normalizeBossJobCandidates,
    normalizeBossUrl,
    scrape,
    splitBossJobTags,
  };
});
