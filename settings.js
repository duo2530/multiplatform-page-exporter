(function () {
  const columnsModule = globalThis.ExportColumns;
  const scraperCatalog = globalThis.ScraperCatalog;
  const templatesModule = globalThis.ExportTemplates;
  const settingsState = globalThis.SettingsState;

  const elements = {
    addPatternButton: document.getElementById("addPatternButton"),
    columnList: document.getElementById("columnList"),
    columnPreview: document.getElementById("columnPreview"),
    createTemplateButton: document.getElementById("createTemplateButton"),
    feedbackText: document.getElementById("feedbackText"),
    includeHeadhuntersCheckbox: document.getElementById("includeHeadhuntersCheckbox"),
    patternList: document.getElementById("patternList"),
    saveTemplateButton: document.getElementById("saveTemplateButton"),
    scraperTypeSelect: document.getElementById("scraperTypeSelect"),
    scraperOptionsSection: document.getElementById("scraperOptionsSection"),
    templateList: document.getElementById("templateList"),
    templateNameInput: document.getElementById("templateNameInput"),
  };

  const state = {
    selectedTemplateId: null,
    templates: [],
  };

  function setFeedback(text, isError) {
    elements.feedbackText.textContent = text || "";
    elements.feedbackText.classList.toggle("error", Boolean(isError));
  }

  function cloneValue(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createTemplateId() {
    return `template-${Date.now()}`;
  }

  function createEmptyTemplate() {
    return {
      id: createTemplateId(),
      name: "新模板",
      scraperId: "",
      options: {},
      urlPatterns: [""],
      columns: columnsModule.getDefaultColumnOrder().map((key) => ({
        key,
        enabled: key === "title",
      })),
    };
  }

  function getSelectedTemplateIndex() {
    return state.templates.findIndex((template) => template.id === state.selectedTemplateId);
  }

  function getSelectedTemplate() {
    const index = getSelectedTemplateIndex();
    return index >= 0 ? state.templates[index] : null;
  }

  function updateSelectedTemplate(updater) {
    const index = getSelectedTemplateIndex();
    if (index < 0) {
      return;
    }

    state.templates[index] = updater(cloneValue(state.templates[index]));
  }

  function renderTemplateList() {
    elements.templateList.innerHTML = "";

    state.templates.forEach((template, index) => {
      const card = document.createElement("div");
      card.className = "template-card";
      if (template.id === state.selectedTemplateId) {
        card.classList.add("active");
      }

      const title = document.createElement("div");
      title.className = "template-card-title";
      title.textContent = template.name || "未命名模板";

      const meta = document.createElement("div");
      meta.className = "template-card-meta";
      meta.textContent = (template.urlPatterns || []).filter(Boolean).join(" | ") || "未配置 URL 规则";

      const actions = document.createElement("div");
      actions.className = "template-card-actions";

      const selectButton = document.createElement("button");
      selectButton.className = "secondary-button";
      selectButton.type = "button";
      selectButton.textContent = "编辑";
      selectButton.addEventListener("click", () => {
        state.selectedTemplateId = template.id;
        render();
      });

      const upButton = document.createElement("button");
      upButton.className = "ghost-button";
      upButton.type = "button";
      upButton.textContent = "上移";
      upButton.disabled = index === 0;
      upButton.addEventListener("click", () => {
        state.templates = settingsState.moveItem(state.templates, index, index - 1);
        renderTemplateList();
      });

      const downButton = document.createElement("button");
      downButton.className = "ghost-button";
      downButton.type = "button";
      downButton.textContent = "下移";
      downButton.disabled = index === state.templates.length - 1;
      downButton.addEventListener("click", () => {
        state.templates = settingsState.moveItem(state.templates, index, index + 1);
        renderTemplateList();
      });

      actions.appendChild(selectButton);
      actions.appendChild(upButton);
      actions.appendChild(downButton);

      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(actions);
      elements.templateList.appendChild(card);
    });
  }

  function renderScraperOptions() {
    const currentValue = elements.scraperTypeSelect.value;
    elements.scraperTypeSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "请选择抓取类型";
    elements.scraperTypeSelect.appendChild(placeholder);

    for (const definition of scraperCatalog.SCRAPER_DEFINITIONS) {
      const option = document.createElement("option");
      option.value = definition.id;
      option.textContent = definition.label;
      elements.scraperTypeSelect.appendChild(option);
    }

    elements.scraperTypeSelect.value = currentValue;
  }

  function renderPatternList(template) {
    elements.patternList.innerHTML = "";

    (template.urlPatterns || []).forEach((pattern, index) => {
      const row = document.createElement("div");
      row.className = "pattern-row";

      const input = document.createElement("input");
      input.type = "text";
      input.value = pattern;
      input.placeholder = "*://www.youtube.com/results*";
      input.addEventListener("input", (event) => {
        updateSelectedTemplate((current) => {
          current.urlPatterns[index] = event.target.value;
          return current;
        });
        renderTemplateList();
      });

      const deleteButton = document.createElement("button");
      deleteButton.className = "ghost-button";
      deleteButton.type = "button";
      deleteButton.textContent = "删除";
      deleteButton.disabled = (template.urlPatterns || []).length <= 1;
      deleteButton.addEventListener("click", () => {
        updateSelectedTemplate((current) => {
          current.urlPatterns.splice(index, 1);
          if (!current.urlPatterns.length) {
            current.urlPatterns.push("");
          }
          return current;
        });
        render();
      });

      row.appendChild(input);
      row.appendChild(deleteButton);
      elements.patternList.appendChild(row);
    });
  }

  function renderColumnPreview(template) {
    elements.columnPreview.innerHTML = "";
    const enabledColumns = (template.columns || []).filter((column) => column.enabled);

    if (!enabledColumns.length) {
      const empty = document.createElement("div");
      empty.className = "template-card-meta";
      empty.textContent = "至少启用一列。";
      elements.columnPreview.appendChild(empty);
      return;
    }

    enabledColumns.forEach((column, index) => {
      const pill = document.createElement("div");
      pill.className = "preview-pill";
      const definition = columnsModule.getColumnDefinitionMap()[column.key];
      pill.textContent = `${index + 1}. ${definition ? definition.label : column.key}`;
      elements.columnPreview.appendChild(pill);
    });
  }

  function renderColumnList(template) {
    const definitionMap = columnsModule.getColumnDefinitionMap();
    elements.columnList.innerHTML = "";

    (template.columns || []).forEach((column, index) => {
      const row = document.createElement("div");
      row.className = "column-row";

      const order = document.createElement("div");
      order.className = "column-order";
      order.textContent = String(index + 1);

      const label = document.createElement("div");
      label.className = "column-label";
      label.textContent = definitionMap[column.key]?.label || column.key;

      const toggle = document.createElement("label");
      toggle.className = "column-toggle";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(column.enabled);
      checkbox.addEventListener("change", (event) => {
        updateSelectedTemplate((current) => {
          current.columns = settingsState.toggleColumn(
            current.columns,
            column.key,
            event.target.checked,
          );
          return current;
        });
        renderColumnList(getSelectedTemplate());
        renderColumnPreview(getSelectedTemplate());
      });
      const toggleText = document.createElement("span");
      toggleText.textContent = "保留";
      toggle.appendChild(checkbox);
      toggle.appendChild(toggleText);

      const upButton = document.createElement("button");
      upButton.className = "ghost-button";
      upButton.type = "button";
      upButton.textContent = "上移";
      upButton.disabled = index === 0;
      upButton.addEventListener("click", () => {
        updateSelectedTemplate((current) => {
          current.columns = settingsState.moveItem(current.columns, index, index - 1);
          return current;
        });
        renderColumnList(getSelectedTemplate());
        renderColumnPreview(getSelectedTemplate());
      });

      const downButton = document.createElement("button");
      downButton.className = "ghost-button";
      downButton.type = "button";
      downButton.textContent = "下移";
      downButton.disabled = index === (template.columns || []).length - 1;
      downButton.addEventListener("click", () => {
        updateSelectedTemplate((current) => {
          current.columns = settingsState.moveItem(current.columns, index, index + 1);
          return current;
        });
        renderColumnList(getSelectedTemplate());
        renderColumnPreview(getSelectedTemplate());
      });

      row.appendChild(order);
      row.appendChild(label);
      row.appendChild(toggle);
      row.appendChild(upButton);
      row.appendChild(downButton);
      elements.columnList.appendChild(row);
    });
  }

  function renderScraperOptionsForTemplate(template) {
    const isBoss = template?.scraperId === "boss-job-search-results";
    elements.scraperOptionsSection.hidden = !isBoss;
    elements.includeHeadhuntersCheckbox.checked = Boolean(
      template?.options?.includeHeadhunters,
    );
  }

  function renderEditor() {
    const template = getSelectedTemplate();
    renderScraperOptionsForTemplate(template);
    if (!template) {
      elements.templateNameInput.value = "";
      elements.scraperTypeSelect.value = "";
      elements.patternList.innerHTML = "";
      elements.columnList.innerHTML = "";
      elements.columnPreview.innerHTML = "";
      return;
    }

    elements.templateNameInput.value = template.name || "";
    elements.scraperTypeSelect.value = template.scraperId || "";
    renderPatternList(template);
    renderColumnList(template);
    renderColumnPreview(template);
  }

  function render() {
    renderTemplateList();
    renderEditor();
  }

  function validateTemplates(templates) {
    const selected = getSelectedTemplate();
    if (!selected) {
      throw new Error("当前没有可保存的模板。");
    }

    if (!String(selected.name || "").trim()) {
      throw new Error("模板名称不能为空。");
    }

    if (!(selected.urlPatterns || []).some((pattern) => String(pattern || "").trim())) {
      throw new Error("至少填写一条 URL 规则。");
    }

    return templates;
  }

  async function saveAllTemplates() {
    try {
      validateTemplates(state.templates);
      const saved = await templatesModule.saveTemplates(chrome.storage.local, state.templates);
      state.templates = saved;
      setFeedback("模板已保存。", false);
      render();
    } catch (error) {
      setFeedback(error.message || "保存失败。", true);
    }
  }

  async function initialize() {
    try {
      state.templates = await templatesModule.loadTemplates(chrome.storage.local);
      state.selectedTemplateId = state.templates[0]?.id || null;
      renderScraperOptions();
      render();
      setFeedback("模板优先级按左侧从上到下匹配。", false);
    } catch (error) {
      setFeedback(error.message || "模板加载失败。", true);
    }
  }

  elements.templateNameInput.addEventListener("input", (event) => {
    updateSelectedTemplate((current) => {
      current.name = event.target.value;
      return current;
    });
    renderTemplateList();
  });

  elements.scraperTypeSelect.addEventListener("change", (event) => {
    updateSelectedTemplate((current) => {
      current.scraperId = event.target.value;
      return current;
    });
    render();
  });

  elements.includeHeadhuntersCheckbox.addEventListener("change", (event) => {
    updateSelectedTemplate((current) => {
      current.options = current.options && typeof current.options === "object"
        ? current.options
        : {};
      current.options.includeHeadhunters = event.target.checked;
      return current;
    });
  });

  elements.addPatternButton.addEventListener("click", () => {
    updateSelectedTemplate((current) => {
      current.urlPatterns.push("");
      return current;
    });
    renderPatternList(getSelectedTemplate());
    renderTemplateList();
  });

  elements.createTemplateButton.addEventListener("click", () => {
    const template = createEmptyTemplate();
    state.templates.push(template);
    state.selectedTemplateId = template.id;
    render();
    setFeedback("已新增模板，请补充 URL 规则并保存。", false);
  });

  elements.saveTemplateButton.addEventListener("click", saveAllTemplates);

  initialize();
})();
