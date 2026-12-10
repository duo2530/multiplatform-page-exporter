(function () {
  const clipboardUtils = globalThis.ClipboardUtils;
  const debug = globalThis.ExtensionDebug;
  const csvUtils = globalThis.CsvUtils;
  const exportSchema = globalThis.ExportSchema;
  const popupFlow = globalThis.PopupFlow;
  const templateUtils = globalThis.ExportTemplates;
  const projectionUtils = globalThis.ExportProjection;
  const popupState = globalThis.PopupState;

  const state = {
    channelName: "",
    platform: "",
    pageType: "",
    currentUrl: "",
    columns: [],
    rows: [],
    textContent: "",
    previewText: "",
  };

  debug?.ensureDefaultFlag?.(globalThis);

  const elements = {
    countText: document.getElementById("countText"),
    copyButton: document.getElementById("copyButton"),
    exportButton: document.getElementById("exportButton"),
    hintText: document.getElementById("hintText"),
    settingsButton: document.getElementById("settingsButton"),
    statusText: document.getElementById("statusText"),
    tableShell: document.getElementById("tableShell"),
    tableBody: document.getElementById("tableBody"),
    tableHeadRow: document.getElementById("tableHeadRow"),
    textPreviewContent: document.getElementById("textPreviewContent"),
    textPreviewSection: document.getElementById("textPreviewSection"),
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
    elements.tableHeadRow.innerHTML = "<th>暂无数据</th>";
    elements.tableBody.innerHTML = "";
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 1;
    cell.className = "empty-cell";
    cell.textContent = message;
    row.appendChild(cell);
    elements.tableBody.appendChild(row);
  }

  function createCellValue(columnKey, value) {
    const text = value == null ? "" : String(value);
    if ((columnKey === "contentUrl" || columnKey === "authorUrl") && text) {
      const link = document.createElement("a");
      link.href = text;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.className = "video-link";
      link.textContent = text;
      return link;
    }

    return document.createTextNode(text);
  }

  function renderTable(columns, rows) {
    elements.tableHeadRow.innerHTML = "";
    for (const column of columns) {
      const headCell = document.createElement("th");
      headCell.scope = "col";
      const heading = document.createElement("div");
      heading.className = "column-heading";
      const label = document.createElement("span");
      label.textContent = column.label;
      heading.appendChild(label);

      if (rows.length) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "column-copy-button";
        button.textContent = "复制";
        button.setAttribute("aria-label", `复制${column.label}列`);
        button.addEventListener("click", () => copyTableColumns(
          [column],
          `“${column.label}”列`,
          { includeHeader: false },
        ));
        heading.appendChild(button);
      }

      headCell.appendChild(heading);
      elements.tableHeadRow.appendChild(headCell);
    }

    elements.tableBody.innerHTML = "";
    for (const rowData of rows) {
      const row = document.createElement("tr");
      for (const column of columns) {
        const cell = document.createElement("td");
        cell.appendChild(createCellValue(column.key, rowData[column.key]));
        row.appendChild(cell);
      }
      elements.tableBody.appendChild(row);
    }
  }

  function resetToTableMode() {
    elements.copyButton.textContent = "复制表格";
    elements.exportButton.hidden = false;
    elements.textPreviewSection.hidden = true;
    elements.tableShell.hidden = false;
    state.textContent = "";
    state.previewText = "";
  }

  function renderTextPreview(previewText) {
    elements.textPreviewContent.textContent = previewText || "当前页没有可预览文本。";
    elements.textPreviewSection.hidden = false;
    elements.tableShell.hidden = true;
  }

  function getActiveTab() {
    return chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => tabs[0]);
  }

  async function requestCurrentPage(activeTab, message) {
    if (!activeTab?.id) {
      throw new Error("没有找到当前标签页。");
    }

    debug?.log?.("popup sending scrape request", {
      tabId: activeTab.id,
      url: activeTab.url || "",
      title: activeTab.title || "",
      scraperId: message.scraperId || "",
    });
    const response = await chrome.tabs.sendMessage(activeTab.id, message);

    if (!response) {
      throw new Error("插件没有收到页面响应。请确认扩展已重新加载，并检查当前 URL 是否命中模板规则。");
    }

    debug?.log?.("popup received scrape response", {
      ok: response?.ok,
      platform: response?.platform || "",
      pageType: response?.pageType || "",
      total: response?.total || 0,
      error: response?.error || "",
    });
    return response;
  }

  async function loadCurrentPageVideos() {
    resetToTableMode();
    elements.copyButton.disabled = true;
    elements.exportButton.disabled = true;
    setStatus("正在抓取当前页面...", false);
    setHint("正在根据模板 URL 规则匹配抓取类型。");
    setCount(0);
    renderEmpty("正在抓取...");

    try {
      const activeTab = await getActiveTab();
      if (!activeTab?.id) {
        throw new Error("没有找到当前标签页。");
      }
      const templates = await templateUtils.loadTemplates(chrome.storage.local);
      const prepared = popupFlow.prepareScrapeRequest(
        templates,
        activeTab.url || "",
      );
      if (!prepared.ok) {
        setStatus("没有匹配的抓取模板", true);
        setHint(prepared.error);
        renderEmpty(prepared.error);
        return;
      }

      const template = prepared.template;
      const scrapeResult = await requestCurrentPage(activeTab, prepared.message);
      const projected = template
        ? projectionUtils.projectRecordsForTemplate(scrapeResult.records || [], template)
        : { columns: [], rows: [] };
      const resolved = popupState.resolvePopupState({
        scrapeResult,
        template,
        projected,
      });
      debug?.log?.("popup resolved page state", {
        scrapeOk: scrapeResult?.ok,
        matchedTemplateId: template?.id || "",
        matchedTemplateName: template?.name || "",
        resolvedKind: resolved?.kind || "",
        projectedColumns: projected?.columns?.map((column) => column.key) || [],
        projectedRowCount: projected?.rows?.length || 0,
      });

      state.channelName = scrapeResult.channelName || "";
      state.platform = scrapeResult.platform || "";
      state.pageType = scrapeResult.pageType || "";
      state.currentUrl = scrapeResult.currentUrl || "";
      state.columns = resolved.columns || [];
      state.rows = resolved.rows || [];
      state.textContent = resolved.textContent || "";
      state.previewText = resolved.previewText || "";

      if (resolved.kind === "unsupported" || resolved.kind === "matched-empty") {
        elements.copyButton.disabled = true;
        elements.exportButton.disabled = true;
        if (scrapeResult?.mode === "text") {
          elements.copyButton.textContent = "复制文本";
          elements.exportButton.hidden = true;
          renderTextPreview("");
        }
        setStatus(
          resolved.kind === "matched-empty"
            ? "已匹配模板，但没有识别到内容"
            : "抓取器执行失败",
          true,
        );
        setHint(resolved.message);
        setCount(0);
        if (scrapeResult?.mode !== "text") {
          renderEmpty(resolved.message);
        }
        return;
      }

      if (resolved.kind === "ready-text") {
        elements.copyButton.textContent = "复制文本";
        elements.exportButton.hidden = true;
        elements.exportButton.disabled = true;
        elements.copyButton.disabled = !state.textContent;
        renderTextPreview(state.previewText);
        setStatus(resolved.message, false);
        setHint("当前仅展示前 50 字预览，点击复制会复制整页文本。");
        setCount(1);
        debug?.log?.("popup resolved weread text mode", {
          previewText: state.previewText,
          textLength: state.textContent.length,
        });
        return;
      }

      elements.copyButton.disabled = resolved.rows.length === 0;
      elements.exportButton.disabled = resolved.rows.length === 0;
      setStatus(resolved.message, false);
      setHint(template ? `${template.name} · ${scrapeResult.currentUrl || ""}` : "");
      setCount(scrapeResult.total || 0);
      renderTable(resolved.columns, resolved.rows);
    } catch (error) {
      debug?.log?.("popup loadCurrentPageVideos failed", {
        message: error?.message || String(error),
      });
      state.channelName = "";
      state.platform = "";
      state.pageType = "";
      state.currentUrl = "";
      state.columns = [];
      state.rows = [];
      state.textContent = "";
      state.previewText = "";
      elements.copyButton.disabled = true;
      elements.exportButton.disabled = true;
      setStatus("抓取失败", true);
      setHint(error.message || "抓取失败，请刷新当前页面后重试。");
      setCount(0);
      renderEmpty("抓取失败，请检查当前 URL 是否命中模板规则，并确认模板已选择正确的抓取类型。");
    }
  }

  function exportCurrentRecords() {
    if (!state.rows.length || !state.columns.length) {
      return;
    }

    const filename = exportSchema.buildExportFilename({
      platform: state.platform,
      pageType: state.pageType,
      label: state.channelName,
    });
    const content = csvUtils.buildCsvContent(state.rows, state.columns);
    csvUtils.downloadCsv(filename, content);
  }

  async function copyCurrentRecords() {
    if (state.textContent) {
      try {
        await navigator.clipboard.writeText(state.textContent);
        debug?.log?.("popup copied weread text", {
          previewText: state.previewText,
          textLength: state.textContent.length,
        });
        setStatus("已复制当前页文本", false);
        setHint("已复制整页文本。");
      } catch (error) {
        debug?.log?.("popup failed to copy weread text", {
          message: error?.message || String(error),
        });
        setStatus("复制失败", true);
        setHint(error.message || "复制失败，请重试。");
      }
      return;
    }

    if (!state.rows.length || !state.columns.length) {
      return;
    }

    await copyTableColumns(state.columns, "表格");
  }

  async function copyTableColumns(columns, label, options) {
    const tsv = csvUtils.buildTsvContent(state.rows, columns, options);
    const html = csvUtils.buildHtmlTable(state.rows, columns, options);

    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        const supportsMimeType = typeof ClipboardItem.supports === "function"
          ? (type) => ClipboardItem.supports(type)
          : () => false;
        await navigator.clipboard.write([
          new ClipboardItem(clipboardUtils.createClipboardItemData(tsv, html, supportsMimeType)),
        ]);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(tsv);
      } else {
        throw new Error("当前环境不支持剪贴板写入。");
      }

      setStatus(`已复制 ${state.rows.length} 条`, false);
      setHint(`已复制${label}，可直接粘贴到 Excel、飞书表格或 WPS。`);
    } catch (error) {
      setStatus("复制失败", true);
      setHint(error.message || "复制失败，请重试。");
    }
  }

  function openSettingsPage() {
    chrome.runtime.openOptionsPage();
  }

  elements.copyButton.addEventListener("click", copyCurrentRecords);
  elements.exportButton.addEventListener("click", exportCurrentRecords);
  elements.settingsButton.addEventListener("click", openSettingsPage);
  loadCurrentPageVideos();
})();
