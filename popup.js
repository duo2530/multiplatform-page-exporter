(function () {
  const csvUtils = globalThis.CsvUtils;
  const exportSchema = globalThis.ExportSchema;

  const state = {
    channelName: "",
    platform: "",
    pageType: "",
    records: [],
  };

  const elements = {
    countText: document.getElementById("countText"),
    exportButton: document.getElementById("exportButton"),
    hintText: document.getElementById("hintText"),
    statusText: document.getElementById("statusText"),
    tableBody: document.getElementById("tableBody"),
  };

  function setStatus(text, isError) {
    elements.statusText.textContent = text;
    elements.hintText.classList.toggle("error", Boolean(isError));
  }

  function setHint(text) {
    elements.hintText.textContent = text || "";
  }

  function setCount(total) {
    elements.countText.textContent = `${total} 条`;
  }

  function renderEmpty(message) {
    elements.tableBody.innerHTML = "";
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.className = "empty-cell";
    cell.textContent = message;
    row.appendChild(cell);
    elements.tableBody.appendChild(row);
  }

  function renderTable(records) {
    elements.tableBody.innerHTML = "";

    for (const record of records) {
      const row = document.createElement("tr");

      const platformCell = document.createElement("td");
      platformCell.textContent = record.platform || "";

      const pageTypeCell = document.createElement("td");
      pageTypeCell.textContent = record.pageType || "";

      const titleCell = document.createElement("td");
      titleCell.textContent = record.title;

      const viewCountCell = document.createElement("td");
      viewCountCell.textContent = record.viewCountText || record.viewCount || "";

      const viewCountValueCell = document.createElement("td");
      viewCountValueCell.textContent = String(record.viewCountValue ?? 0);

      const channelUrlCell = document.createElement("td");
      const authorUrl = record.authorUrl || record.channelUrl || "";
      if (authorUrl) {
        const channelLink = document.createElement("a");
        channelLink.href = authorUrl;
        channelLink.target = "_blank";
        channelLink.rel = "noreferrer";
        channelLink.className = "video-link";
        channelLink.textContent = authorUrl;
        channelUrlCell.appendChild(channelLink);
      }

      const durationCell = document.createElement("td");
      durationCell.textContent = record.durationText || record.duration || "";

      const urlCell = document.createElement("td");
      const contentUrl = record.contentUrl || record.url || "";
      if (contentUrl) {
        const link = document.createElement("a");
        link.href = contentUrl;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.className = "video-link";
        link.textContent = contentUrl;
        urlCell.appendChild(link);
      }

      row.appendChild(platformCell);
      row.appendChild(pageTypeCell);
      row.appendChild(titleCell);
      row.appendChild(viewCountCell);
      row.appendChild(viewCountValueCell);
      row.appendChild(channelUrlCell);
      row.appendChild(durationCell);
      row.appendChild(urlCell);
      elements.tableBody.appendChild(row);
    }
  }

  function getActiveTab() {
    return chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => tabs[0]);
  }

  async function requestVideosFromPage() {
    const activeTab = await getActiveTab();
    if (!activeTab?.id) {
      throw new Error("没有找到当前标签页。");
    }

    const response = await chrome.tabs.sendMessage(activeTab.id, {
      type: "SCRAPE_YOUTUBE_VIDEOS",
    });

    if (!response) {
      throw new Error("插件没有收到页面响应。请确认当前标签页已打开受支持的平台页面。");
    }

    return response;
  }

  async function loadCurrentPageVideos() {
    elements.exportButton.disabled = true;
    setStatus("正在抓取当前页面...", false);
    setHint("当前支持 YouTube 搜索结果页、YouTube 频道 /videos 页，以及 B 站 UP 主页投稿视频页。");
    setCount(0);
    renderEmpty("正在抓取...");

    try {
      const result = await requestVideosFromPage();
      if (!result.ok) {
        state.channelName = "";
        state.platform = "";
        state.pageType = "";
        state.records = [];
        setStatus("抓取失败", true);
        setHint(result.error);
        setCount(0);
        renderEmpty(result.error);
        return;
      }

      state.channelName = result.channelName || "";
      state.platform = result.platform || "";
      state.pageType = result.pageType || "";
      state.records = Array.isArray(result.records) ? result.records : [];
      elements.exportButton.disabled = state.records.length === 0;
      setStatus(`已抓取 ${result.total} 条`, false);
      setHint(result.currentUrl || "");
      setCount(result.total || 0);
      renderTable(state.records);
    } catch (error) {
      state.channelName = "";
      state.platform = "";
      state.pageType = "";
      state.records = [];
      setStatus("抓取失败", true);
      setHint(error.message || "抓取失败，请刷新当前页面后重试。");
      setCount(0);
      renderEmpty("抓取失败，请确认当前页面是受支持的平台页面。");
    }
  }

  function exportCurrentRecords() {
    if (!state.records.length) {
      return;
    }

    const filename = exportSchema.buildExportFilename({
      platform: state.platform,
      pageType: state.pageType,
      label: state.channelName,
    });
    const content = csvUtils.buildCsvContent(state.records);
    csvUtils.downloadCsv(filename, content);
  }

  elements.exportButton.addEventListener("click", exportCurrentRecords);
  loadCurrentPageVideos();
})();
