(function () {
  "use strict";
  const { inventory, escapeHtml, familyFor } = window.SecurityMonitoringDemo;
  const core = window.PlatformBaselineChecks;
  const { getVulnerabilityCatalog } = core;
  const governanceStore = window.PlatformBaselineGovernance;
  const layers = window.PlatformContentLayers;
  let governance = governanceStore.read();
  let rulePage = 1, rulePageSize = 20, ruleTotalPages = 1;
  function allAssets() { return inventory.sites.flatMap(site => inventory.getSiteAssets(site)); }
  const vulnerabilityCve = item => item.cve || (/^CVE-\d{4}-\d+$/i.test(item.id || "") ? item.id : "");
  const vulnerabilityLevel = item => item.level || item.severity || "--";
  // Front-end catalog records, independently constructed for this interface.
  const vulnerabilityCatalogDetails = {
    "VUL-HOST-1": { cve: "CVE-2025-900001", level: "高危", cvss: 8.1, software: "服务器操作系统", description: "系统组件存在安全更新缺失，可能使设备暴露于已知攻击风险。", publishedAt: "2025-03-12 09:00:00", updatedAt: "2025-04-02 10:30:00" },
    "VUL-HOST-2": { cve: "CVE-2025-900002", level: "中危", cvss: 6.5, software: "远程管理组件", description: "远程管理组件版本存在安全风险，可能影响管理接口的访问控制。", publishedAt: "2025-04-18 10:00:00", updatedAt: "2025-05-06 14:20:00" },
    "VUL-NET-1": { cve: "CVE-2025-900003", level: "中危", cvss: 5.8, software: "设备管理服务", description: "设备管理服务组件存在版本风险，可能影响管理面的安全性。", publishedAt: "2025-05-10 08:30:00", updatedAt: "2025-06-02 11:00:00" },
    "VUL-NET-2": { cve: "CVE-2025-900004", level: "高危", cvss: 7.5, software: "网络设备固件", description: "设备固件缺少安全更新，可能受到针对管理服务的攻击。", publishedAt: "2025-06-15 09:20:00", updatedAt: "2025-07-01 16:10:00" },
    "VUL-SEC-1": { cve: "CVE-2025-900005", level: "中危", cvss: 6.2, software: "安全设备管理组件", description: "安全设备管理组件存在版本风险，可能影响管理接口的安全性。", publishedAt: "2025-07-08 13:00:00", updatedAt: "2025-07-23 09:40:00" },
    "VUL-SEC-2": { cve: "CVE-2025-900006", level: "低危", cvss: 3.7, software: "安全检测组件", description: "检测组件存在安全更新缺失，可能影响组件的稳定运行。", publishedAt: "2025-08-11 15:30:00", updatedAt: "2025-08-26 10:15:00" }
  };
  const vulnerabilityColumns = window.TableColumnControls.create([
    { label: "CVE编号", value: item => vulnerabilityCve(item) || "--", filterKind: "text" },
    { label: "漏洞名称", value: item => item.title || "--", filterKind: "text" },
    { label: "级别", value: vulnerabilityLevel, filterKind: "enum" },
    { label: "CVSS得分", key: "cvss", kind: "number", filterKind: false, sortable: true },
    { label: "软件名称", value: item => item.software || "--", filterKind: "text" },
    { label: "漏洞描述", value: item => item.description || "--", filterKind: "text" },
    { label: "解决办法", value: item => item.suggestion || "--", filterKind: "text" },
    { label: "漏洞公开时间", key: "publishedAt", filterKind: "date", sortable: true },
    { label: "漏洞更新时间", key: "updatedAt", filterKind: "date", sortable: true }
  ]);

  const familyLabels = {
    server: "网管服务器", terminal: "网管终端", firewall: "防火墙", encryption: "纵向加密装置",
    security: "安全防护 / 检测 / 审计设备", device: "其他设备", router: "路由器", switch: "交换机", gateway: "网关网元"
  };

  function familyAssetTypes(family) {
    return Array.from(new Set(allAssets().filter(asset => familyFor(asset) === family).map(asset => asset.type)));
  }

  function familyDisplay(family) {
    return familyAssetTypes(family).join(" / ") || familyLabels[family] || family;
  }

  function applicableTypes(rule, baselineOnly) {
    const assets = baselineOnly ? allAssets().filter(asset => core.supportFor(asset).supported) : allAssets();
    return Array.from(new Set(assets.filter(asset => (rule.applicableFamilies || []).includes(familyFor(asset))).map(asset => asset.type))).join("、") || "未设置";
  }

  function allFamilies() {
    return Array.from(new Set(allAssets().map(familyFor)));
  }

  function renderVulnerabilityLibrary() {
    const items = governance.vulnerability.items.map(item => Object.assign({}, vulnerabilityCatalogDetails[item.id] || {}, item));
    const rows = vulnerabilityColumns.apply(items);
    const table = document.querySelector("[data-vuln-library-table]");
    table.querySelector("thead").outerHTML = vulnerabilityColumns.header();
    vulnerabilityColumns.bind(table, renderVulnerabilityLibrary);
    const display = value => escapeHtml(value == null || value === "" ? "--" : String(value));
    document.querySelector("[data-vuln-library-rows]").innerHTML = rows.length ? rows.map(function (item) {
      return '<tr><td>' + display(vulnerabilityCve(item)) + '</td><td class="monitor-asset-name">' + display(item.title) + '</td><td>' + display(vulnerabilityLevel(item)) + '</td><td>' + display(item.cvss) + '</td><td>' + display(item.software) + '</td><td>' + display(item.description) + '</td><td>' + display(item.suggestion) + '</td><td>' + display(item.publishedAt) + '</td><td>' + display(item.updatedAt) + '</td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="9">当前筛选条件下没有漏洞记录。</td></tr>';
    layers.paginate(table, { label: "漏洞库分页" }).update(true);
  }

  function ruleRows() {
    const query = document.querySelector("[data-rule-search]").value.trim().toLowerCase();
    const family = document.querySelector("[data-rule-family]").value;
    const state = document.querySelector("[data-rule-state]").value;
    return governance.rules.filter(function (rule) {
      if (!allAssets().some(asset => core.supportFor(asset).supported && (rule.applicableFamilies || []).includes(familyFor(asset)))) return false;
      return (!query || (rule.id + " " + rule.name).toLowerCase().includes(query)) && (!family || (rule.applicableFamilies || []).includes(family)) && (!state || (state === "enabled" ? rule.enabled !== false : rule.enabled === false));
    }).sort(function (left, right) { return left.id.localeCompare(right.id, "zh-CN", { numeric: true }); });
  }

  function renderRuleLibrary() {
    const familySelect = document.querySelector("[data-rule-family]");
    if (familySelect.options.length <= 1) {
      familySelect.innerHTML += allFamilies().filter(family => allAssets().some(asset => familyFor(asset) === family && core.supportFor(asset).supported)).map(function (family) { return '<option value="' + escapeHtml(family) + '">' + escapeHtml(familyDisplay(family)) + '</option>'; }).join("");
    }
    const visible = ruleRows();
    ruleTotalPages = Math.max(1, Math.ceil(visible.length / rulePageSize));
    rulePage = Math.min(rulePage, ruleTotalPages);
    const offset = (rulePage - 1) * rulePageSize;
    const page = visible.slice(offset, offset + rulePageSize);
    document.querySelector("[data-rule-total]").textContent = "总共 " + visible.length + " 条数据";
    document.querySelector("[data-rule-page]").textContent = rulePage;
    document.querySelector("[data-rule-prev]").disabled = rulePage === 1;
    document.querySelector("[data-rule-next]").disabled = rulePage === ruleTotalPages;
    const jump = document.querySelector("[data-rule-jump]");
    jump.value = rulePage;
    jump.max = ruleTotalPages;
    jump.disabled = visible.length === 0;
    document.querySelector("[data-rule-rows]").innerHTML = page.length ? page.map(function (rule) {
      return '<tr data-rule-row="' + escapeHtml(rule.id) + '"><td>' + escapeHtml(rule.id) + '</td><td>' + escapeHtml(rule.group) + '</td><td class="monitor-asset-name">' + escapeHtml(rule.name) + '</td><td>' + escapeHtml(applicableTypes(rule, true)) + '</td><td>' + escapeHtml(rule.version || "1.0.0") + '</td><td>' + (rule.enabled === false ? '<span class="status-tag status-tag--warning">已停用</span>' : '<span class="status-tag status-tag--success">已启用</span>') + '</td><td class="baseline-rule-actions"><button type="button" class="monitor-link" data-rule-action="toggle" data-rule-id="' + escapeHtml(rule.id) + '">' + (rule.enabled === false ? "启用" : "停用") + '</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="7">当前筛选条件下没有规则。</td></tr>';
  }

  function updateVulnerabilityLibrary() {
    governance.vulnerability = governanceStore.updateVulnerabilityLibrary(getVulnerabilityCatalog());
    renderVulnerabilityLibrary();
    document.querySelector("[data-vuln-update-status]").textContent = "目录已更新至 " + governance.vulnerability.version + "；外部漏洞源同步暂不可用";
  }

    document.querySelector("[data-rule-search]").addEventListener("input", function () { rulePage = 1; renderRuleLibrary(); });
    document.querySelector("[data-rule-family]").addEventListener("change", function () { rulePage = 1; renderRuleLibrary(); });
    document.querySelector("[data-rule-state]").addEventListener("change", function () { rulePage = 1; renderRuleLibrary(); });
    document.querySelector("[data-rule-reset]").addEventListener("click", function () { document.querySelector("[data-rule-search]").value = ""; document.querySelector("[data-rule-family]").value = ""; document.querySelector("[data-rule-state]").value = ""; rulePage = 1; renderRuleLibrary(); });
    document.querySelector("[data-rule-prev]").addEventListener("click", function () { rulePage = Math.max(1, rulePage - 1); renderRuleLibrary(); });
    document.querySelector("[data-rule-next]").addEventListener("click", function () { rulePage = Math.min(ruleTotalPages, rulePage + 1); renderRuleLibrary(); });
    document.querySelector("[data-rule-page-size]").addEventListener("change", function (event) { rulePageSize = Number(event.currentTarget.value); rulePage = 1; renderRuleLibrary(); });
    document.querySelector("[data-rule-jump]").addEventListener("change", function (event) { rulePage = Math.max(1, Math.min(ruleTotalPages, Number(event.currentTarget.value) || 1)); renderRuleLibrary(); });
    document.querySelector("[data-rule-jump]").addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); rulePage = Math.max(1, Math.min(ruleTotalPages, Number(event.currentTarget.value) || 1)); renderRuleLibrary(); } });
    document.querySelector("[data-rule-rows]").addEventListener("click", function (event) {
      const button = event.target.closest("[data-rule-action]");
      if (!button) return;
      const id = button.dataset.ruleId;
      if (button.dataset.ruleAction !== "toggle") return;
      governance = governanceStore.read();
      const rule = governance.rules.find(item => item.id === id);
      if (!rule) return;
      rule.enabled = rule.enabled === false;
      governanceStore.write(governance);
      renderRuleLibrary();
      const replacement = Array.from(document.querySelectorAll('[data-rule-row]')).find(row => row.dataset.ruleRow === id)?.querySelector('[data-rule-action="toggle"]');
      if (replacement) replacement.focus({ preventScroll: true });
    });

    document.querySelector("[data-vuln-library-reset]").addEventListener("click", function () { vulnerabilityColumns.close(false); vulnerabilityColumns.reset(); renderVulnerabilityLibrary(); });
    document.querySelector("[data-vuln-library-update]").addEventListener("click", updateVulnerabilityLibrary);

  function switchPanel(view) {
    vulnerabilityColumns.close(false);
    document.querySelectorAll('[data-parameter-panel]').forEach(panel => { panel.hidden = panel.dataset.parameterPanel !== view; });
    document.querySelectorAll('[data-parameter-view]').forEach(button => {
      const selected = button.dataset.parameterView === view;
      button.classList.toggle('is-active', selected);
      if (selected) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    if (view === 'rules' || view === 'vulnerability-library') {
      governance = governanceStore.read();
      if (view === 'rules') renderRuleLibrary(); else renderVulnerabilityLibrary();
    }
  }
  document.querySelectorAll('[data-parameter-view]').forEach(button => button.addEventListener('click', () => switchPanel(button.dataset.parameterView)));
  window.addEventListener('storage', event => {
    if (event.key !== governanceStore.storageKey && event.key !== null) return;
    governance = governanceStore.read();
    renderRuleLibrary();
    renderVulnerabilityLibrary();
  });
  renderRuleLibrary();
  renderVulnerabilityLibrary();
}());
