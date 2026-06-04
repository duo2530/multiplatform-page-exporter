(function () {
  const extractor = globalThis.ExtractorUtils;
  const csvUtils = globalThis.CsvUtils;

  const state = {
    channelName: "",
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
    cell.colSpan = 4;
    cell.className = "empty-cell";
    cell.textContent = message;
    row.appendChild(cell);
    elements.tableBody.appendChild(row);
  }

  function renderTable(records) {
    elements.tableBody.innerHTML = "";

    for (const record of records) {
      const row = document.createElement("tr");

      const titleCell = document.createElement("td");
      titleCell.textContent = record.title;

      const viewCountCell = document.createElement("td");
      viewCountCell.textContent = record.viewCount || "";

      const channelUrlCell = document.createElement("td");
      if (record.channelUrl) {
        const channelLink = document.createElement("a");
        channelLink.href = record.channelUrl;
        channelLink.target = "_blank";
        channelLink.rel = "noreferrer";
        channelLink.className = "video-link";
        channelLink.textContent = record.channelUrl;
        channelUrlCell.appendChild(channelLink);
      }

      const urlCell = document.createElement("td");
      if (record.url) {
        const link = document.createElement("a");
        link.href = record.url;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.className = "video-link";
        link.textContent = record.url;
        urlCell.appendChild(link);
      }

      row.appendChild(titleCell);
      row.appendChild(viewCountCell);
      row.appendChild(channelUrlCell);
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
      throw new Error("插件没有收到页面响应。请确认当前标签页已打开 YouTube。");
    }

    return response;
  }

  async function loadCurrentPageVideos() {
    elements.exportButton.disabled = true;
    setStatus("正在抓取当前页面...", false);
    setHint("搜索结果页或频道 /videos 页都支持。请先让当前页面的目标卡片加载出来。");
    setCount(0);
    renderEmpty("正在抓取...");

    try {
      const result = await requestVideosFromPage();
      if (!result.ok) {
        state.channelName = "";
        state.pageType = "";
        state.records = [];
        setStatus("抓取失败", true);
        setHint(result.error);
        setCount(0);
        renderEmpty(result.error);
        return;
      }

      state.channelName = result.channelName || "";
      state.pageType = result.pageType || "";
      state.records = Array.isArray(result.records) ? result.records : [];
      elements.exportButton.disabled = state.records.length === 0;
      setStatus(`已抓取 ${result.total} 条`, false);
      setHint(result.currentUrl || "");
      setCount(result.total || 0);
      renderTable(state.records);
    } catch (error) {
      state.channelName = "";
      state.pageType = "";
      state.records = [];
      setStatus("抓取失败", true);
      setHint(error.message || "抓取失败，请刷新当前页面后重试。");
      setCount(0);
      renderEmpty("抓取失败，请确认当前页面是 YouTube 搜索结果页或频道 /videos 页面。");
    }
  }

  function exportCurrentRecords() {
    if (!state.records.length) {
      return;
    }

    const filename = extractor.buildExportFilename(state.channelName);
    const content = csvUtils.buildCsvContent(state.records);
    csvUtils.downloadCsv(filename, content);
  }

  elements.exportButton.addEventListener("click", exportCurrentRecords);
  loadCurrentPageVideos();
})();
