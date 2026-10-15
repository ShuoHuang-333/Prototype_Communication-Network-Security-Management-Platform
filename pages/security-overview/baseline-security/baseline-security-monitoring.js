(function () {
  "use strict";
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml, familyFor } = demo;
  const layers = window.PlatformContentLayers;
  const core = window.PlatformBaselineChecks;
  const { checkAsset, scanAsset, sortRecords, sortModes, resultLabels, getVulnerabilityCatalog } = core;
  const governanceStore = window.PlatformBaselineGovernance;
  const scanTasks = window.SecurityScanTasks;
  let governance = governanceStore.read();
  let records = [];
  let active = null;
  let vulnerabilityRecords = [];
  let currentView = "baseline";
  let rulePage = 1;
  let rulePageSize = 20;
  let ruleTotalPages = 1;
  let baselinePage = 1;
  let baselinePageSize = 20;
  let baselineTotalPages = 1;
  let baselineReturnFocus = null;

  const familyLabels = {
    server: "网管服务器", terminal: "网管终端", firewall: "防火墙", encryption: "纵向加密装置",
    security: "安全防护 / 检测 / 审计设备", device: "其他设备", router: "路由器", switch: "交换机", gateway: "网关网元"
  };

  function allAssets() {
    return inventory.sites.flatMap(function (site) { return inventory.getSiteAssets(site); });
  }

  function completedSiteTask(type, siteId) {
    return scanTasks.latest({ type: type, scope: "site", siteId: siteId }, true);
  }

  function rebuildBaselineRecords() {
    records = inventory.sites.flatMap(function (site) {
      const task = completedSiteTask("baseline", site.id);
      return inventory.getSiteAssets(site).map(function (asset) {
        return Object.assign(checkAsset(asset, task ? task.id : 0), { checkTask: task });
      });
    });
    renderTypes();
    renderOverview();
    resetBaselinePage();
  }

  function rebuildVulnerabilityRecords() {
    vulnerabilityRecords = inventory.sites.flatMap(function (site) {
      const task = completedSiteTask("vulnerability", site.id);
      return task ? inventory.getSiteAssets(site).map(function (asset) { return scanAsset(asset, task.id); }) : [];
    });
    renderVulnerabilityRows();
  }

  function rateMarkup(record) {
    if (record.rate === null) return '<span class="monitor-state is-pending">待核查</span>';
    const color = record.rate < 70 ? "is-error" : (record.rate < 90 ? "is-warning" : "");
    return '<span class="monitor-progress"><span class="monitor-progress__track"><span class="monitor-progress__fill ' + color + '" style="width:' + record.rate + '%"></span></span><strong>' + record.rate.toFixed(1) + '%</strong></span>' + (record.pending ? '<small class="monitor-pending-note">另有 ' + record.pending + ' 项待核查</small>' : '');
  }

  function aggregate(input) {
    return input.reduce(function (total, record) {
      total.passed += record.passed;
      total.failed += record.failed;
      total.pending += record.pending;
      total.items += record.items.length;
      if (record.state === "pass") total.passAssets += 1;
      else if (record.state === "fail") total.failAssets += 1;
      else total.pendingAssets += 1;
      return total;
    }, { passed: 0, failed: 0, pending: 0, items: 0, passAssets: 0, failAssets: 0, pendingAssets: 0 });
  }

  function percent(part, whole) {
    return whole > 0 ? part / whole * 100 : null;
  }

  function renderOverview() {
    const total = aggregate(records);
    const checked = total.passed + total.failed;
    const rate = percent(total.passed, checked);
    const coverage = percent(checked, total.items);
    const rateLabel = rate === null ? "待核查" : rate.toFixed(1) + "%";
    const donut = document.querySelector("[data-compliance-donut]");
    const compliantAngle = rate === null ? 0 : rate * 3.6;
    donut.style.background = checked > 0
      ? "conic-gradient(var(--color-success) 0deg " + compliantAngle + "deg, var(--color-error) " + compliantAngle + "deg 360deg)"
      : "conic-gradient(var(--color-divider) 0deg 360deg)";
    donut.innerHTML = '<span><strong>' + rateLabel + '</strong><small>按项合规率</small></span>';
    donut.setAttribute("aria-label", "全省基线按项合规率 " + rateLabel);
    document.querySelector("[data-overview-checked]").textContent = checked.toLocaleString("zh-CN") + " / " + total.items.toLocaleString("zh-CN") + " 项已核查";
    document.querySelector("[data-compliance-legend]").innerHTML = [
      ["is-pass", "合格", total.passed], ["is-fail", "不合格", total.failed], ["is-pending", "待核查", total.pending]
    ].map(function (item) { return '<div><span class="baseline-legend-dot ' + item[0] + '"></span><span>' + item[1] + '</span><strong>' + item[2].toLocaleString("zh-CN") + ' 项</strong></div>'; }).join("");
    document.querySelector("[data-coverage-label]").textContent = coverage === null ? "待核查" : coverage.toFixed(1) + "% · " + checked.toLocaleString("zh-CN") + " / " + total.items.toLocaleString("zh-CN");
    document.querySelector("[data-coverage-bar]").style.width = (coverage || 0) + "%";

    const assetCount = records.length;
    const distribution = [
      ["is-pass", "全部合格", total.passAssets], ["is-fail", "存在不合格", total.failAssets], ["is-pending", "待核查", total.pendingAssets]
    ];
    document.querySelector("[data-overview-asset-total]").textContent = assetCount.toLocaleString("zh-CN") + " 台资产";
    document.querySelector("[data-asset-stacked]").innerHTML = distribution.map(function (item) {
      const width = assetCount ? item[2] / assetCount * 100 : 0;
      return '<span class="baseline-asset-stacked__segment ' + item[0] + '" style="width:' + width + '%" title="' + item[1] + ' ' + item[2] + ' 台"></span>';
    }).join("");
    document.querySelector("[data-asset-legend]").innerHTML = distribution.map(function (item) {
      return '<div><span><i class="baseline-legend-dot ' + item[0] + '"></i>' + item[1] + '</span><strong>' + item[2].toLocaleString("zh-CN") + ' 台</strong></div>';
    }).join("");

    const bySite = inventory.sites.map(function (site) {
      const summary = aggregate(records.filter(record => record.asset.siteId === site.id));
      return { id: site.id, label: inventory.getSiteLabel(site), rate: percent(summary.passed, summary.passed + summary.failed), passed: summary.passed, failed: summary.failed, items: summary.items };
    }).sort(function (left, right) {
      if (left.rate === null || right.rate === null) return left.rate === right.rate ? left.label.localeCompare(right.label, "zh-CN") : left.rate === null ? 1 : -1;
      return left.rate - right.rate || left.label.localeCompare(right.label, "zh-CN");
    });
    document.querySelector("[data-node-chart]").innerHTML = bySite.map(function (node) {
      const label = node.rate === null ? "待核查" : node.rate.toFixed(1) + "%";
      const selected = document.querySelector("[data-baseline-site]").value === node.id;
      return '<button type="button" class="baseline-node-chart__row' + (selected ? ' is-active' : '') + '" data-node-filter="' + escapeHtml(node.id) + '" aria-pressed="' + String(selected) + '" aria-label="筛选 ' + escapeHtml(node.label) + '，合规率 ' + label + '"><span class="baseline-node-chart__name">' + escapeHtml(node.label) + '</span><span class="baseline-node-chart__track"><i style="width:' + (node.rate || 0) + '%"></i></span><strong>' + label + '</strong></button>';
    }).join("");
  }

  function renderTypes() {
    const select = document.querySelector("[data-baseline-type]");
    const current = select.value;
    const types = Array.from(new Set(records.map(function (record) { return record.asset.type; }))).sort();
    select.innerHTML = '<option value="">全部类型</option>' + types.map(function (type) { return '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + '</option>'; }).join("");
    if (types.includes(current)) select.value = current;
  }

  function renderSites() {
    const options = '<option value="">全部节点</option>' + inventory.sites.map(function (site) {
      return '<option value="' + escapeHtml(site.id) + '">' + escapeHtml(inventory.getSiteLabel(site)) + '</option>';
    }).join("");
    document.querySelector("[data-baseline-site]").innerHTML = options;
    document.querySelector("[data-vulnerability-site]").innerHTML = options;
  }

  function renderRows() {
    const search = document.querySelector("[data-baseline-search]").value.trim().toLowerCase();
    const type = document.querySelector("[data-baseline-type]").value;
    const state = document.querySelector("[data-baseline-state]").value;
    const siteId = document.querySelector("[data-baseline-site]").value;
    const selectedSort = document.querySelector('[data-baseline-sort]').value;
    const visible = sortRecords(records.filter(function (record) {
      return (!search || record.asset.name.toLowerCase().includes(search)) && (!siteId || record.asset.siteId === siteId) && (!type || record.asset.type === type) && (!state || record.state === state);
    }), selectedSort);
    baselineTotalPages = Math.max(1, Math.ceil(visible.length / baselinePageSize));
    baselinePage = Math.min(baselinePage, baselineTotalPages);
    const offset = (baselinePage - 1) * baselinePageSize;
    const pageRecords = visible.slice(offset, offset + baselinePageSize);
    document.querySelector("[data-baseline-count]").textContent = "显示 " + visible.length + " / " + records.length + " 台";
    document.querySelector("[data-baseline-rows]").innerHTML = pageRecords.length ? pageRecords.map(function (record, index) {
      return '<tr data-baseline-asset-id="' + escapeHtml(record.asset.id) + '" data-baseline-result="' + record.state + '"><td>' + (offset + index + 1) + '</td><td>' + escapeHtml(record.asset.site) + '</td><td>' + escapeHtml(record.asset.type) + '</td><td class="monitor-asset-name">' + escapeHtml(record.asset.name) + '</td><td>' + resultTag(record.state, resultLabels[record.state]) + '</td><td>' + record.failed + '</td><td>' + rateMarkup(record) + '</td><td><button class="monitor-link" type="button" data-baseline-open="' + escapeHtml(record.asset.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="8">当前筛选条件下没有资产。</td></tr>';
    document.querySelector("[data-baseline-total]").textContent = "总共 " + visible.length + " 条数据";
    document.querySelector("[data-baseline-page]").textContent = baselinePage;
    document.querySelector("[data-baseline-prev]").disabled = baselinePage === 1;
    document.querySelector("[data-baseline-next]").disabled = baselinePage === baselineTotalPages;
    const jump = document.querySelector("[data-baseline-jump]");
    jump.value = baselinePage;
    jump.max = baselineTotalPages;
    jump.disabled = visible.length === 0;
  }

  function changeBaselinePage(page) {
    baselinePage = Math.max(1, Math.min(baselineTotalPages, Math.trunc(page) || 1));
    renderRows();
    document.querySelector(".baseline-list-card .monitor-table-scroll").scrollTop = 0;
  }

  function resetBaselinePage() {
    changeBaselinePage(1);
  }

  function showView(view) {
    currentView = view;
    closeBaselineDetail();
    document.querySelectorAll("[data-baseline-panel]").forEach(function (panel) { panel.hidden = panel.dataset.baselinePanel !== view; });
    document.querySelectorAll("[data-baseline-view]").forEach(function (button) {
      const selected = button.dataset.baselineView === view;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
  }

  function renderVulnerabilityRows() {
    const search = document.querySelector("[data-vulnerability-search]").value.trim().toLowerCase();
    const state = document.querySelector("[data-vulnerability-state]").value;
    const siteId = document.querySelector("[data-vulnerability-site]").value;
    const visible = vulnerabilityRecords.filter(function (record) {
      return (!search || record.asset.name.toLowerCase().includes(search)) && (!siteId || record.asset.siteId === siteId) && (!state || record.state === state);
    });
    document.querySelector("[data-vulnerability-count]").textContent = "已完成扫描 " + visible.length + " / " + allAssets().length + " 台";
    document.querySelector("[data-vulnerability-rows]").innerHTML = visible.length ? visible.map(function (record, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(record.asset.site) + '</td><td>' + escapeHtml(record.asset.type) + '</td><td class="monitor-asset-name">' + escapeHtml(record.asset.name) + '</td><td>' + record.findings.length + ' 项</td><td>' + (record.findings.length ? '<span class="status-tag status-tag--warning">发现问题</span>' : '<span class="status-tag status-tag--success">未发现问题</span>') + '</td><td><button class="monitor-link" type="button" data-vulnerability-open="' + escapeHtml(record.asset.id) + '">查看结果</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="7">' + (vulnerabilityRecords.length ? "当前筛选条件下没有资产。" : "暂无已完成的漏洞扫描结果。") + '</td></tr>';
    layers.paginate(document.querySelector('.vulnerability-table'), { label: "漏洞扫描结果分页" }).update(true);
  }

  function familyAssetTypes(family) {
    return Array.from(new Set(allAssets().filter(asset => familyFor(asset) === family).map(asset => asset.type)));
  }

  function familyDisplay(family) {
    return familyAssetTypes(family).join(" / ") || familyLabels[family] || family;
  }

  function applicableTypes(rule) {
    return Array.from(new Set((rule.applicableFamilies || []).flatMap(familyAssetTypes))).join("、") || "未设置";
  }

  function allFamilies() {
    return Array.from(new Set(allAssets().map(familyFor)));
  }

  function syncScheduleControl(kind) {
    const select = document.querySelector('[data-schedule-select="' + kind + '"]');
    const input = document.querySelector('[data-schedule-custom="' + kind + '"]');
    const unit = document.querySelector('[data-schedule-custom-unit="' + kind + '"]');
    const custom = select.value === "custom";
    input.hidden = !custom;
    unit.hidden = !custom;
    const config = governance.schedules[kind] || { customDays: 7 };
    if (custom && !input.value) input.value = config.customDays || 7;
  }

  function loadScheduleForm() {
    ["baseline", "vulnerability"].forEach(function (kind) {
      const config = governance.schedules[kind] || { frequency: "7", customDays: 7 };
      const select = document.querySelector('[data-schedule-select="' + kind + '"]');
      select.value = ["3", "7", "15", "30", "custom"].includes(String(config.frequency)) ? String(config.frequency) : "7";
      document.querySelector('[data-schedule-custom="' + kind + '"]').value = config.customDays || 7;
      syncScheduleControl(kind);
    });
  }

  function saveSchedule(event) {
    event.preventDefault();
    const status = document.querySelector("[data-schedule-status]");
    status.classList.remove("is-error");
    const next = {};
    for (const kind of ["baseline", "vulnerability"]) {
      const frequency = document.querySelector('[data-schedule-select="' + kind + '"]').value;
      const customDays = Number(document.querySelector('[data-schedule-custom="' + kind + '"]').value);
      if (frequency === "custom" && (!Number.isInteger(customDays) || customDays < 1 || customDays > 365)) {
        status.textContent = "自定义周期需填写 1 至 365 天。";
        status.classList.add("is-error");
        document.querySelector('[data-schedule-custom="' + kind + '"]').focus();
        return;
      }
      next[kind] = { frequency: frequency, customDays: frequency === "custom" ? customDays : Number(frequency) };
    }
    governance.schedules = next;
    const saved = governanceStore.write(governance);
    status.textContent = saved ? "周期设置已保存" : "周期设置保存失败，请重试";
    status.classList.toggle("is-error", !saved);
  }

  function formatTime(value) {
    return value || "尚未更新";
  }

  function renderVulnerabilityLibrary() {
    const query = document.querySelector("[data-vuln-library-search]").value.trim().toLowerCase();
    const family = document.querySelector("[data-vuln-library-family]").value;
    const library = governance.vulnerability;
    document.querySelector("[data-vuln-library-version]").textContent = "版本 " + library.version;
    document.querySelector("[data-vuln-library-updated]").textContent = "更新于 " + formatTime(library.updatedAt);
    const familySelect = document.querySelector("[data-vuln-library-family]");
    if (familySelect.options.length <= 1) {
      familySelect.innerHTML += allFamilies().map(function (item) { return '<option value="' + escapeHtml(item) + '">' + escapeHtml(familyDisplay(item)) + '</option>'; }).join("");
    }
    const rows = library.items.filter(function (item) {
      return (!query || (item.id + " " + item.title).toLowerCase().includes(query)) && (!family || (item.applicableFamilies || []).includes(family));
    });
    document.querySelector("[data-vuln-library-rows]").innerHTML = rows.length ? rows.map(function (item) {
      return '<tr><td>' + escapeHtml(item.id) + '</td><td class="monitor-asset-name">' + escapeHtml(item.title) + '</td><td>' + escapeHtml(applicableTypes(item)) + '</td><td>' + escapeHtml(item.suggestion) + '</td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="4">当前筛选条件下没有漏洞规则。</td></tr>';
    layers.paginate(document.querySelector("[data-vuln-library-table]"), { label: "漏洞库分页" }).update(true);
  }

  function ruleRows() {
    const query = document.querySelector("[data-rule-search]").value.trim().toLowerCase();
    const family = document.querySelector("[data-rule-family]").value;
    const state = document.querySelector("[data-rule-state]").value;
    return governance.rules.filter(function (rule) {
      return (!query || (rule.id + " " + rule.name).toLowerCase().includes(query)) && (!family || (rule.applicableFamilies || []).includes(family)) && (!state || (state === "enabled" ? rule.enabled !== false : rule.enabled === false));
    }).sort(function (left, right) { return left.id.localeCompare(right.id, "zh-CN", { numeric: true }); });
  }

  function renderRuleLibrary() {
    const familySelect = document.querySelector("[data-rule-family]");
    if (familySelect.options.length <= 1) {
      familySelect.innerHTML += allFamilies().map(function (family) { return '<option value="' + escapeHtml(family) + '">' + escapeHtml(familyDisplay(family)) + '</option>'; }).join("");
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
      return '<tr data-rule-row="' + escapeHtml(rule.id) + '"><td>' + escapeHtml(rule.id) + '</td><td>' + escapeHtml(rule.group) + '</td><td class="monitor-asset-name">' + escapeHtml(rule.name) + '</td><td>' + escapeHtml(applicableTypes(rule)) + '</td><td>' + escapeHtml(rule.version || "1.0.0") + '</td><td>' + (rule.enabled === false ? '<span class="status-tag status-tag--warning">已停用</span>' : '<span class="status-tag status-tag--success">已启用</span>') + '</td><td class="baseline-rule-actions"><button type="button" class="monitor-link" data-rule-action="toggle" data-rule-id="' + escapeHtml(rule.id) + '">' + (rule.enabled === false ? "启用" : "停用") + '</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="7">当前筛选条件下没有规则。</td></tr>';
  }

  function updateVulnerabilityLibrary() {
    governance.vulnerability = governanceStore.updateVulnerabilityLibrary(getVulnerabilityCatalog());
    renderVulnerabilityLibrary();
    document.querySelector("[data-vuln-update-status]").textContent = "目录已更新至 " + governance.vulnerability.version + "；外部漏洞源同步暂不可用";
  }

  function openVulnerabilityDetail(id, trigger) {
    const record = vulnerabilityRecords.find(function (item) { return item.asset.id === id; });
    if (!record) return;
    document.querySelector("[data-vulnerability-detail-site]").textContent = record.asset.site;
    document.querySelector("[data-vulnerability-detail-title]").textContent = record.asset.name;
    const findings = record.findings.length ? record.findings.map(function (finding, index) {
      return '<article class="vulnerability-finding"><strong>' + (index + 1) + '. ' + escapeHtml(finding.title) + '</strong><p>' + escapeHtml(finding.suggestion) + '</p></article>';
    }).join("") : '<p class="vulnerability-empty">本次扫描未发现问题。</p>';
    document.querySelector("[data-vulnerability-detail]").innerHTML = '<div class="alarm-drawer__badges"><span class="status-tag status-tag--info">扫描完成</span><span class="status-tag ' + (record.findings.length ? 'status-tag--warning">发现 ' + record.findings.length + ' 项' : 'status-tag--success">未发现问题') + '</span></div><section class="alarm-detail-section"><h4>资产信息</h4><dl><div><dt>设备名称</dt><dd>' + escapeHtml(record.asset.name) + '</dd></div><div><dt>设备类型</dt><dd>' + escapeHtml(record.asset.type) + '</dd></div><div><dt>所属区域</dt><dd>' + escapeHtml(record.asset.site) + '</dd></div></dl></section><section class="alarm-detail-section"><h4>发现项</h4>' + findings + '</section>';
    layers.open(document.querySelector('[data-vulnerability-drawer]'), { trigger, onClose: closeVulnerabilityDetail, focus: document.querySelector('[data-vulnerability-close="button"]') });
  }

  function closeVulnerabilityDetail() {
    layers.close(document.querySelector('[data-vulnerability-drawer]'));
  }

  function resultTag(status, label) {
    const meta = { pass: ["合格", "status-tag--success"], fail: ["不合格", "status-tag--danger"], pending: ["待核查", "status-tag--warning"] }[status];
    return '<span class="status-tag ' + meta[1] + '">' + escapeHtml(label || meta[0]) + '</span>';
  }

  function checkCompletionTime(task) {
    if (!task || !Number.isFinite(task.startedAt) || !Number.isFinite(task.durationMs) || task.durationMs < 0) return "未记录";
    const date = new Date(task.startedAt + task.durationMs);
    if (!Number.isFinite(date.getTime())) return "未记录";
    return date.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).replaceAll("/", "-");
  }

  function renderDetailSummary() {
    const total = active.items.length;
    const checked = active.passed + active.failed;
    const rate = percent(active.passed, checked);
    const coverage = percent(checked, total);
    const rateLabel = rate === null ? (total ? "待核查" : "—") : rate.toFixed(1) + "%";
    const angle = rate === null ? 0 : rate * 3.6;
    const chart = checked ? "conic-gradient(var(--color-success) 0deg " + angle + "deg, var(--color-error) " + angle + "deg 360deg)" : "var(--color-divider)";
    const counters = [["", "全部适用", total, "is-all"], ["pass", "合格", active.passed, "is-pass"], ["fail", "不合格", active.failed, "is-fail"], ["pending", "待核查", active.pending, "is-pending"]];
    const metrics = counters.map(function (item) {
      return '<button type="button" class="baseline-detail-metric ' + item[3] + '" data-baseline-detail-filter="' + item[0] + '" aria-pressed="false" aria-label="查看' + item[1] + '基线项，共 ' + item[2] + ' 项"' + (item[2] ? '' : ' disabled') + '><span class="baseline-detail-metric__label">' + item[1] + '</span><span class="baseline-detail-metric__value"><strong>' + item[2] + '</strong><small>项</small></span></button>';
    }).join("");
    const versions = Array.from(new Set(active.items.map(item => item.version || "未记录"))).join("、") || "未记录";
    const batch = active.checkTask && active.checkTask.id ? String(active.checkTask.id) : "未记录";
    const coverageLabel = coverage === null ? "暂无适用项" : coverage.toFixed(1) + "%";
    document.querySelector("[data-baseline-detail-state]").innerHTML = resultTag(active.state, total ? resultLabels[active.state] : "未配置适用项");
    document.querySelector("[data-baseline-summary]").innerHTML =
      '<div class="baseline-result__main"><div class="baseline-result__compliance"><div class="baseline-result__donut" style="background:' + chart + '" role="img" aria-label="基线合规率 ' + rateLabel + '" title="合规率 = 合格项 ÷ 已核查项，待核查项不计入分母"><span><strong>' + rateLabel + '</strong><small>合格 ÷ 已核查</small></span></div></div><div class="baseline-result__overview"><div class="baseline-detail-metrics">' + metrics + '</div><div class="baseline-result__coverage"><div><span>已核查 <strong>' + checked + ' / ' + total + '</strong> 项</span><span>核查覆盖率 <strong>' + coverageLabel + '</strong></span></div><div class="baseline-result__coverage-track" role="img" aria-label="核查覆盖率 ' + coverageLabel + '"><span style="width:' + (coverage || 0) + '%"></span></div></div></div></div>' +
      '<dl class="baseline-result__meta"><div><dt>最近核查时间</dt><dd>' + escapeHtml(checkCompletionTime(active.checkTask)) + '</dd></div><div><dt>任务批次</dt><dd class="baseline-result__batch" title="' + escapeHtml(batch) + '">' + escapeHtml(batch) + '</dd></div><div><dt>适用规则版本</dt><dd title="' + escapeHtml(versions) + '">' + escapeHtml(versions) + '</dd></div></dl>';
  }

  function renderDetail() {
    if (!active) return;
    const asset = active.asset;
    const domain = ({ service: "网管服务器域", operations: "网管终端域", gateway: "网关网元域" })[asset.domain] || "未记录";
    document.querySelector("[data-baseline-position]").textContent = asset.site + " / " + domain;
    document.querySelector("[data-baseline-type-badge]").textContent = asset.type;
    document.querySelector("[data-baseline-identity]").innerHTML = '<h4 class="baseline-identity__name">' + escapeHtml(asset.name) + '</h4><dl class="monitor-dl"><dt>资产编号</dt><dd class="baseline-identity__id">' + escapeHtml(asset.id || "未记录") + '</dd><dt>所属节点</dt><dd>' + escapeHtml(asset.site) + '</dd><dt>所属安全域</dt><dd>' + escapeHtml(domain) + '</dd><dt>资产来源</dt><dd>网络拓扑资产清单</dd></dl>';
    renderDetailSummary();
    renderItems();
    layers.open(document.querySelector('[data-baseline-detail]'), { trigger: baselineReturnFocus, onClose: closeBaselineDetail, focus: document.querySelector('button[data-baseline-back]') });
  }

  function closeBaselineDetail() {
    const wasOpen = !document.querySelector('[data-baseline-detail]').hidden;
    layers.close(document.querySelector('[data-baseline-detail]'));
    if (wasOpen && baselineReturnFocus && !baselineReturnFocus.isConnected) {
      const replacement = Array.from(document.querySelectorAll('[data-baseline-open]')).find(button => active && button.dataset.baselineOpen === active.asset.id);
      (replacement || document.querySelector('[data-baseline-search]')).focus({ preventScroll: true });
    }
    baselineReturnFocus = null;
  }

  function renderItems() {
    if (!active) return;
    const state = document.querySelector("[data-baseline-item-filter]").value;
    const items = active.items.filter(function (item) { return !state || item.status === state; });
    document.querySelector("[data-baseline-items]").innerHTML = items.length ? items.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(item.group) + '</td><td class="monitor-asset-name">' + escapeHtml(item.name) + '</td><td>' + escapeHtml(item.expected) + '</td><td>' + escapeHtml(item.observation) + '</td><td>' + resultTag(item.status) + '</td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="6">' + (active.items.length ? "该筛选条件下没有基线项。" : "当前设备没有已启用的适用基线项。") + '</td></tr>';
    document.querySelector("[data-baseline-item-count]").textContent = "显示 " + items.length + " / " + active.items.length + " 项";
    document.querySelectorAll("[data-baseline-detail-filter]").forEach(function (button) { button.setAttribute("aria-pressed", String(button.dataset.baselineDetailFilter === state)); });
    const table = document.querySelector('.monitor-table--baseline-items');
    layers.paginate(table, { label: "基线核查项分页" }).update(true);
    table.parentElement.scrollTop = 0;
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelector('[data-baseline-sort]').innerHTML = sortModes.map(item => '<option value="' + item.id + '">' + item.label + '</option>').join('');
    document.querySelector('[data-baseline-sort]').value = 'failed-desc';
    renderSites();
    loadScheduleForm();
    rebuildBaselineRecords();
    rebuildVulnerabilityRecords();
    renderRuleLibrary();
    renderVulnerabilityLibrary();
    showView("baseline");
    document.querySelector("[data-schedule-form]").addEventListener("submit", saveSchedule);
    document.querySelectorAll("[data-schedule-select]").forEach(select => select.addEventListener("change", function () { syncScheduleControl(select.dataset.scheduleSelect); }));
    document.querySelectorAll("[data-baseline-view]").forEach(button => button.addEventListener("click", function () { closeVulnerabilityDetail(); showView(button.dataset.baselineView); }));
    document.querySelector(".baseline-view-tabs").addEventListener("keydown", function (event) {
      const tabs = Array.from(document.querySelectorAll("[data-baseline-view]"));
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;
      const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
    document.querySelector("[data-baseline-search]").addEventListener("input", resetBaselinePage);
    document.querySelector("[data-baseline-type]").addEventListener("change", resetBaselinePage);
    document.querySelector("[data-baseline-state]").addEventListener("change", resetBaselinePage);
    document.querySelector("[data-baseline-site]").addEventListener("change", function () { renderOverview(); resetBaselinePage(); });
    document.querySelector('[data-baseline-sort]').addEventListener('change', resetBaselinePage);
    document.querySelector("[data-baseline-prev]").addEventListener("click", function () { changeBaselinePage(baselinePage - 1); });
    document.querySelector("[data-baseline-next]").addEventListener("click", function () { changeBaselinePage(baselinePage + 1); });
    document.querySelector("[data-baseline-page-size]").addEventListener("change", function (event) { baselinePageSize = Number(event.currentTarget.value); resetBaselinePage(); });
    document.querySelector("[data-baseline-jump]").addEventListener("change", function (event) { changeBaselinePage(Number(event.currentTarget.value)); });
    document.querySelector("[data-baseline-jump]").addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); changeBaselinePage(Number(event.currentTarget.value)); } });
    document.querySelector("[data-baseline-item-filter]").addEventListener("change", renderItems);
    document.querySelector("[data-baseline-summary]").addEventListener("click", function (event) {
      const button = event.target.closest("[data-baseline-detail-filter]");
      if (!button || button.disabled) return;
      document.querySelector("[data-baseline-item-filter]").value = button.dataset.baselineDetailFilter;
      renderItems();
    });
    document.querySelector("[data-vulnerability-search]").addEventListener("input", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-state]").addEventListener("change", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-site]").addEventListener("change", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-reset]").addEventListener("click", function () { document.querySelector("[data-vulnerability-site]").value = ""; document.querySelector("[data-vulnerability-search]").value = ""; document.querySelector("[data-vulnerability-state]").value = ""; renderVulnerabilityRows(); });
    document.querySelector("[data-vulnerability-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-vulnerability-open]"); if (button) openVulnerabilityDetail(button.dataset.vulnerabilityOpen, button); });
    document.querySelectorAll("[data-vulnerability-close]").forEach(function (button) { button.addEventListener("click", closeVulnerabilityDetail); });
    document.querySelector("[data-baseline-reset]").addEventListener("click", function () { document.querySelector("[data-baseline-search]").value = ""; document.querySelector("[data-baseline-site]").value = ""; document.querySelector("[data-baseline-type]").value = ""; document.querySelector("[data-baseline-state]").value = ""; document.querySelector('[data-baseline-sort]').value = 'failed-desc'; renderOverview(); resetBaselinePage(); });
    document.querySelectorAll('[data-baseline-back]').forEach(button => button.addEventListener('click', closeBaselineDetail));
    document.querySelector("[data-baseline-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-baseline-open]"); if (!button) return; baselineReturnFocus = button; active = records.find(function (record) { return record.asset.id === button.dataset.baselineOpen; }) || null; document.querySelector("[data-baseline-item-filter]").value = ""; renderDetail(); });
    document.querySelector("[data-node-chart]").addEventListener("click", function (event) { const button = event.target.closest("[data-node-filter]"); if (!button) return; const id = button.dataset.nodeFilter; document.querySelector("[data-baseline-site]").value = id; showView("baseline"); renderOverview(); resetBaselinePage(); Array.from(document.querySelectorAll("[data-node-filter]")).find(item => item.dataset.nodeFilter === id)?.focus({ preventScroll: true }); });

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
      const rule = governance.rules.find(item => item.id === id);
      if (!rule) return;
      rule.enabled = rule.enabled === false;
      governanceStore.write(governance);
      renderRuleLibrary();
      rebuildBaselineRecords();
      const replacement = Array.from(document.querySelectorAll('[data-rule-row]')).find(row => row.dataset.ruleRow === id)?.querySelector('[data-rule-action="toggle"]');
      if (replacement) replacement.focus({ preventScroll: true });
    });

    document.querySelector("[data-vuln-library-search]").addEventListener("input", renderVulnerabilityLibrary);
    document.querySelector("[data-vuln-library-family]").addEventListener("change", renderVulnerabilityLibrary);
    document.querySelector("[data-vuln-library-reset]").addEventListener("click", function () { document.querySelector("[data-vuln-library-search]").value = ""; document.querySelector("[data-vuln-library-family]").value = ""; renderVulnerabilityLibrary(); });
    document.querySelector("[data-vuln-library-update]").addEventListener("click", updateVulnerabilityLibrary);
  });
}());
