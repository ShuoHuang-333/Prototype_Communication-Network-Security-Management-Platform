(function () {
  "use strict";
  // Province-wide monitoring has one address; normalize old node bookmarks in place.
  const pageUrl = new URL(window.location.href);
  if (pageUrl.searchParams.has("site")) {
    pageUrl.searchParams.delete("site");
    window.history.replaceState(window.history.state, "", pageUrl.href);
  }
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml, familyFor } = demo;
  const layers = window.PlatformContentLayers;
  const core = window.PlatformBaselineChecks;
  const { checkAsset, scanAsset, sortRecords, resultLabels, getVulnerabilityCatalog } = core;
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
  let baselineTaskReturn = null;
  let assetHistory = [];
  const baselineFilters = { site: [], type: [], state: [], search: "" };
  let baselineSort = "failed-desc";
  let baselineFilterField = "";
  let baselineFilterTrigger = null;
  let nodeSortDescending = false;
  const baselineFieldLabels = { site: "所属节点", type: "设备类型", state: "核查结果", search: "设备名称" };
  const detailColumns = window.TableColumnControls.create(core.getDetailColumnDefinitions());
  const executionLabels = { success: "核查成功", failed: "核查失败", running: "核查中" };
  const historyColumns = window.TableColumnControls.create([
    { label: "序号", controls: false },
    { label: "任务名称／编号", value: row => (row.task.name || "基线核查") + " " + row.task.id, filterKind: "text" },
    { label: "下发时间", value: row => formatCheckTime(row.task.dispatchedAt), filterKind: "date", sortable: true },
    { label: "执行状态", value: row => executionLabels[row.device.status], filterKind: "enum" },
    { label: "核查项数", value: row => row.record.taskResultEmpty ? null : row.record.items.length, kind: "number", filterKind: false, sortable: true },
    { label: "合格项数", value: row => row.record.taskResultEmpty ? null : row.record.passed, kind: "number", filterKind: false, sortable: true },
    { label: "不合格项数", value: row => row.record.taskResultEmpty ? null : row.record.failed, kind: "number", filterKind: false, sortable: true },
    { label: "合规率", value: row => percent(row.record.passed, row.record.passed + row.record.failed), kind: "number", filterKind: false, sortable: true },
    { label: "操作", controls: false }
  ], { defaultSort: { index: 2, direction: "desc" } });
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

  function allAssets() {
    return inventory.sites.flatMap(function (site) { return inventory.getSiteAssets(site); });
  }

  function completedSiteTask(type, siteId) {
    return scanTasks.latest({ type: type, scope: "site", siteId: siteId }, true);
  }

  function rebuildBaselineRecords() {
    records = inventory.sites.flatMap(function (site) {
      const task = completedSiteTask("baseline", site.id);
      return inventory.getSiteAssets(site).filter(asset => core.supportFor(asset).supported).map(function (asset) {
        return Object.assign(checkAsset(asset, task ? task.id : 0), { checkTask: task });
      });
    });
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
    if (record.rate === null) return '<span class="baseline-no-result">无适用项</span>';
    const color = record.rate < 70 ? "is-error" : (record.rate < 90 ? "is-warning" : "");
    return '<span class="monitor-progress"><span class="monitor-progress__track"><span class="monitor-progress__fill ' + color + '" style="width:' + record.rate + '%"></span></span><strong>' + record.rate.toFixed(1) + '%</strong></span>';
  }

  function aggregate(input) {
    return input.reduce(function (total, record) {
      total.passed += record.passed;
      total.failed += record.failed;
      total.items += record.items.length;
      if (record.state === "pass") total.passAssets += 1;
      else if (record.state === "fail") total.failAssets += 1;
      else total.notApplicableAssets += 1;
      return total;
    }, { passed: 0, failed: 0, items: 0, passAssets: 0, failAssets: 0, notApplicableAssets: 0 });
  }

  function percent(part, whole) {
    return whole > 0 ? part / whole * 100 : null;
  }

  function renderOverview() {
    const total = aggregate(records);
    const checked = total.passed + total.failed;
    const rate = percent(total.passed, checked);
    const rateLabel = rate === null ? "—" : rate.toFixed(1) + "%";
    document.querySelector("[data-compliance-rate-value]").textContent = rateLabel;
    document.querySelector("[data-compliance-rate]").setAttribute("aria-label", "全省基线按项合规率 " + rateLabel);
    document.querySelector("[data-compliance-legend]").innerHTML = [
      ["is-pass", "合规", total.passed], ["is-fail", "不合规", total.failed]
    ].map(function (item) {
      return '<div class="' + item[0] + '"><span><i class="baseline-legend-dot ' + item[0] + '"></i>' + item[1] + '</span><strong>' + item[2].toLocaleString("zh-CN") + ' <small>项</small></strong></div>';
    }).join("") + '<div class="is-assets"><span><i class="baseline-legend-dot is-assets"></i>核查资产</span><strong><span data-overview-checked>' + records.length.toLocaleString("zh-CN") + '</span> <small>台</small></strong></div>';

    const assetCount = records.length;
    const distribution = [
      ["is-pass", "合规", total.passAssets], ["is-fail", "不合规", total.failAssets]
    ];
    document.querySelector("[data-asset-stacked]").innerHTML = distribution.map(function (item) {
      const width = assetCount ? item[2] / assetCount * 100 : 0;
      return '<span class="baseline-asset-stacked__segment ' + item[0] + '" style="width:' + width + '%" title="' + item[1] + ' ' + item[2] + ' 台"></span>';
    }).join("");
    document.querySelector("[data-asset-legend]").innerHTML = distribution.map(function (item) {
      return '<div class="' + item[0] + '"><span><i class="baseline-legend-dot ' + item[0] + '"></i>' + item[1] + '</span><strong>' + item[2].toLocaleString("zh-CN") + ' <small>台</small></strong></div>';
    }).join("");
    document.querySelector("[data-asset-percentages]").innerHTML = distribution.map(function (item) { const share = percent(item[2], assetCount); return '<span>' + item[1] + ' ' + (share === null ? '—' : share.toFixed(1) + '%') + '</span>'; }).join("");
    document.querySelector("[data-asset-stacked]").setAttribute("aria-label", distribution.map(item => item[1] + " " + item[2] + " 台").join("，"));
    const notApplicable = document.querySelector("[data-asset-not-applicable]");
    notApplicable.hidden = total.notApplicableAssets === 0;
    notApplicable.textContent = "另有 " + total.notApplicableAssets + " 台资产无适用基线项";

    const bySite = inventory.sites.map(function (site) {
      const summary = aggregate(records.filter(record => record.asset.siteId === site.id));
      return { id: site.id, label: inventory.getSiteLabel(site), rate: percent(summary.passed, summary.passed + summary.failed), passed: summary.passed, failed: summary.failed, items: summary.items };
    }).sort(function (left, right) {
      if (left.rate === null || right.rate === null) return left.rate === right.rate ? left.label.localeCompare(right.label, "zh-CN") : left.rate === null ? 1 : -1;
      return (nodeSortDescending ? right.rate - left.rate : left.rate - right.rate) || left.label.localeCompare(right.label, "zh-CN");
    });
    document.querySelector("[data-overview-node-count]").textContent = bySite.length + " 个节点";
    document.querySelector("[data-node-sort-label]").textContent = nodeSortDescending ? "高→低" : "低→高";
    document.querySelector("[data-node-sort]").setAttribute("aria-pressed", String(nodeSortDescending));
    document.querySelector("[data-node-sort]").setAttribute("aria-label", "切换为区域合规率" + (nodeSortDescending ? "由低到高" : "由高到低"));
    document.querySelector("[data-node-chart]").innerHTML = bySite.map(function (node, index) {
      const label = node.rate === null ? "—" : node.rate.toFixed(1) + "%";
      const selected = baselineFilters.site.includes(node.id);
      return '<button type="button" class="baseline-node-chart__row' + (selected ? ' is-active' : '') + '" data-node-filter="' + escapeHtml(node.id) + '" aria-pressed="' + String(selected) + '" aria-label="筛选 ' + escapeHtml(node.label) + '，合规率 ' + label + '"><span class="baseline-node-chart__rank" aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span><span class="baseline-node-chart__name">' + escapeHtml(node.label) + '</span><span class="baseline-node-chart__track"><i style="width:' + (node.rate || 0) + '%"></i></span><strong>' + label + '</strong></button>';
    }).join("");
    renderObjectCounts();
    renderCommonIssues();
  }

  function renderObjectCounts() {
    const host = document.querySelector('[data-baseline-object-counts]');
    if (!host) return;
    const labels = {host:'主机', switch:'交换机', encryption:'纵向加密装置', firewall:'防火墙'};
    const icons = {
      host: '<rect x="3" y="3" width="18" height="6" rx="1.5"/><rect x="3" y="15" width="18" height="6" rx="1.5"/><path d="M7 6h.01M7 18h.01M11 6h6M11 18h6M7 9v6m10-6v6"/>',
      switch: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h2m3 0h2m3 0h2M6 14h2m3 0h2m3 0h2M6 19v2m12-2v2"/>',
      encryption: '<rect x="4" y="9" width="16" height="12" rx="1.5"/><path d="M8 9V6a4 4 0 0 1 8 0v3m-4 4v4m-2-2h4"/>',
      firewall: '<path d="M2 3h12v6H2zM2 15h6v6H2zm0-6h6v6H2zm6 0h7m-7 6h5M8 3v6m10-1 5 2v5c0 3-3 5-5 6-2-1-5-3-5-6v-5l5-2Z"/><path d="m16 14 2 2 3-4"/>'
    };
    host.innerHTML = '<span class="baseline-object-counts__label">核查对象</span>' + Object.entries(labels).map(([category,label]) => {
      const count = records.filter(record => core.supportFor(record.asset).category === category).length;
      const title = label + '，共 ' + count + ' 台';
      return '<button type="button" class="baseline-object-count" data-baseline-object-category="' + category + '" title="' + escapeHtml(title) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + icons[category] + '</svg><span>' + label + '</span><strong>' + count + '</strong><span>台</span></button>';
    }).join('') + '<span class="baseline-object-count__note">数据库服务器、路由器不支持核查</span>';
  }

  function renderCommonIssues() {
    const issues = new Map();
    records.forEach(function (record) {
      record.items.filter(item => item.status === "fail").forEach(function (item) {
        if (!issues.has(item.id)) issues.set(item.id, { id: item.id, name: item.name, assets: new Set() });
        const issue = issues.get(item.id);
        issue.assets.add(record.asset.id);
      });
    });
    const highest = Array.from(issues.values()).sort(function (left, right) {
      return right.assets.size - left.assets.size || left.id.localeCompare(right.id, "zh-CN", { numeric: true });
    }).slice(0, 3);
    document.querySelector("[data-common-issues]").innerHTML = highest.length ? highest.map(function (issue, index) {
      const share = percent(issue.assets.size, records.length) || 0;
      const explanation = '影响资产占比：' + issue.assets.size + ' ÷ 全省 ' + records.length + ' 台资产 = ' + share.toFixed(1) + '%';
      return '<li class="baseline-common-issues__item" data-common-issue-id="' + escapeHtml(issue.id) + '" style="--affected-share:' + share + '%" title="' + escapeHtml(explanation) + '" aria-label="' + escapeHtml(issue.name + '，' + explanation) + '"><span class="baseline-common-issues__rank">' + String(index + 1).padStart(2, "0") + '</span><div class="baseline-common-issues__label"><span>' + escapeHtml(issue.name) + '</span></div><strong>' + issue.assets.size + '<small> 台</small></strong><span class="baseline-common-issues__share">' + share.toFixed(1) + '%</span></li>';
    }).join("") : '<li class="baseline-common-issues__empty">' + (records.some(record => record.items.length) ? '未发现不合规基线项' : '暂无适用基线项') + '</li>';
  }

  function baselineOptions(field) {
    if (field === "site") return inventory.sites.map(site => ({ value: site.id, label: inventory.getSiteLabel(site) }));
    if (field === "state") return ["pass", "fail", "na"].filter(value => records.some(record => record.state === value)).map(value => ({ value: value, label: resultLabels[value] }));
    return Array.from(new Set(records.map(record => record.asset.type))).sort((left, right) => left.localeCompare(right, "zh-CN")).map(value => ({ value: value, label: value }));
  }

  function baselineHeaderIcon(kind) {
    const paths = {
      search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      filter: '<path d="M4 5h16l-6 7v6l-4 2v-8Z"/>',
      sort: '<path data-sort-up d="m7 9 5-5 5 5"/><path data-sort-down d="m7 15 5 5 5-5"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[kind] + '</svg>';
  }

  function renderBaselineHeaders() {
    const columns = [["序号"], ["所属节点", "site"], ["设备类型", "type"], ["设备名称", "search"], ["核查结果", "state"], ["不合规项", "", "failed"], ["基线合规率", "", "rate"], ["操作"]];
    document.querySelector("[data-baseline-headers]").innerHTML = columns.map(function (column) {
      let action = "";
      if (column[1]) action = '<button type="button" class="table-header-button" data-baseline-header-filter="' + column[1] + '" aria-label="' + (column[1] === "search" ? "搜索" : "筛选") + column[0] + '" title="' + (column[1] === "search" ? "搜索" : "筛选") + column[0] + '" aria-expanded="false" aria-controls="baseline-column-filter">' + baselineHeaderIcon(column[1] === "search" ? "search" : "filter") + '</button>';
      if (column[2]) action = '<button type="button" class="table-header-button" data-baseline-header-sort="' + column[2] + '">' + baselineHeaderIcon("sort") + '</button>';
      return '<th scope="col"' + (column[2] ? ' data-baseline-sort-column="' + column[2] + '" aria-sort="none"' : '') + '>' + (action ? '<div class="table-header-cell"><span>' + column[0] + '</span><div class="table-header-actions">' + action + '</div></div>' : column[0]) + '</th>';
    }).join("");
  }

  function syncBaselineHeaders() {
    const conditions = [];
    Object.keys(baselineFieldLabels).forEach(function (field) {
      const value = baselineFilters[field];
      const applied = Array.isArray(value) ? value.length > 0 : !!value;
      document.querySelector('[data-baseline-header-filter="' + field + '"]').classList.toggle("is-active", applied);
      if (!applied) return;
      const labels = field === "search" ? value : baselineOptions(field).filter(option => value.includes(option.value)).map(option => option.label).join("、");
      const caption = baselineFieldLabels[field] + "：" + labels;
      conditions.push('<button type="button" data-baseline-remove-filter="' + field + '" title="' + escapeHtml(caption) + '" aria-label="移除' + escapeHtml(caption) + '">' + escapeHtml(caption) + ' <span aria-hidden="true">×</span></button>');
    });
    const summary = document.querySelector("[data-baseline-conditions]");
    summary.hidden = conditions.length === 0;
    summary.innerHTML = conditions.join("");
    document.querySelectorAll("[data-baseline-header-sort]").forEach(function (button) {
      const field = button.dataset.baselineHeaderSort;
      const activeSort = baselineSort.startsWith(field + "-");
      const descending = baselineSort.endsWith("desc");
      const label = field === "failed" ? "不合规项" : "基线合规率";
      const nextDescending = activeSort ? !descending : field === "failed";
      button.classList.toggle("is-active", activeSort);
      button.setAttribute("aria-label", label + (activeSort ? "当前" + (descending ? "由高到低" : "由低到高") + "，" : "") + "点击按" + (nextDescending ? "由高到低" : "由低到高") + "排序");
      button.title = button.getAttribute("aria-label");
      button.closest("th").setAttribute("aria-sort", activeSort ? (descending ? "descending" : "ascending") : "none");
      button.querySelector("[data-sort-up]").classList.toggle("is-current", activeSort && !descending);
      button.querySelector("[data-sort-down]").classList.toggle("is-current", activeSort && descending);
    });
  }

  function closeBaselineFilter(restoreFocus) {
    const panel = document.querySelector("[data-baseline-filter-panel]");
    window.TableFilterPopover.close(panel);
    panel.hidden = true;
    document.querySelectorAll("[data-baseline-header-filter]").forEach(button => button.setAttribute("aria-expanded", "false"));
    if (restoreFocus && baselineFilterTrigger?.isConnected) baselineFilterTrigger.focus({ preventScroll: true });
  }

  function openBaselineFilter(button) {
    const field = button.dataset.baselineHeaderFilter;
    const panel = document.querySelector("[data-baseline-filter-panel]");
    if (!panel.hidden && baselineFilterField === field) { closeBaselineFilter(true); return; }
    closeBaselineFilter(false);
    baselineFilterField = field;
    baselineFilterTrigger = button;
    document.querySelector("[data-baseline-filter-title]").textContent = (field === "search" ? "搜索" : "筛选") + baselineFieldLabels[field];
    document.querySelector("[data-baseline-filter-fields]").innerHTML = field === "search"
      ? '<label class="baseline-filter-keyword">设备名称 <input type="search" data-baseline-filter-keyword placeholder="输入设备名称" value="' + escapeHtml(baselineFilters.search) + '"></label>'
      : '<label class="baseline-filter-keyword">搜索选项 <input type="search" data-baseline-option-search placeholder="输入关键词查找选项"></label><div class="table-header-filter-options baseline-filter-options">' + baselineOptions(field).map(option => '<label><input type="checkbox" data-baseline-option value="' + escapeHtml(option.value) + '"' + (baselineFilters[field].includes(option.value) ? ' checked' : '') + '><span>' + escapeHtml(option.label) + '</span></label>').join("") + '</div><p class="baseline-filter-no-options" data-baseline-no-options hidden>没有匹配选项</p>';
    panel.hidden = false;
    window.TableFilterPopover.open(panel, button, { width: 300, maxHeight: 340 });
    button.setAttribute("aria-expanded", "true");
    panel.querySelector('input[type="search"]').focus({ preventScroll: true });
  }

  function applyBaselineFilter(clear) {
    const field = baselineFilterField;
    const panel = document.querySelector("[data-baseline-filter-panel]");
    baselineFilters[field] = field === "search" ? (clear ? "" : panel.querySelector("[data-baseline-filter-keyword]").value.trim()) : (clear ? [] : Array.from(panel.querySelectorAll("[data-baseline-option]:checked"), option => option.value));
    renderOverview();
    resetBaselinePage();
    closeBaselineFilter(true);
  }

  function renderSites() {
    const options = '<option value="">全部节点</option>' + inventory.sites.map(function (site) {
      return '<option value="' + escapeHtml(site.id) + '">' + escapeHtml(inventory.getSiteLabel(site)) + '</option>';
    }).join("");
    document.querySelector("[data-vulnerability-site]").innerHTML = options;
  }

  function renderRows() {
    const search = baselineFilters.search.toLowerCase();
    const { type, state, site } = baselineFilters;
    const visible = sortRecords(records.filter(function (record) {
      return (!search || record.asset.name.toLowerCase().includes(search)) && (!site.length || site.includes(record.asset.siteId)) && (!type.length || type.includes(record.asset.type)) && (!state.length || state.includes(record.state));
    }), baselineSort);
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
    syncBaselineHeaders();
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
    closeBaselineFilter(false);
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

  function applicableTypes(rule, baselineOnly) {
    const assets = baselineOnly ? allAssets().filter(asset => core.supportFor(asset).supported) : allAssets();
    return Array.from(new Set(assets.filter(asset => (rule.applicableFamilies || []).includes(familyFor(asset))).map(asset => asset.type))).join("、") || "未设置";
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

  let pendingSchedule = null;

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
    status.textContent = "";
    pendingSchedule = next;
    document.querySelector("[data-schedule-confirm-baseline]").textContent = "基线核查：每 " + next.baseline.customDays + " 天";
    document.querySelector("[data-schedule-confirm-vulnerability]").textContent = "漏洞扫描：每 " + next.vulnerability.customDays + " 天";
    const dialog = document.querySelector("[data-schedule-confirm]");
    layers.open(dialog, { trigger: document.querySelector('[data-schedule-form] button[type="submit"]'), focus: dialog.querySelector('[data-schedule-confirm-save]'), onClose: closeScheduleConfirmation });
  }

  function closeScheduleConfirmation() {
    pendingSchedule = null;
    layers.close(document.querySelector("[data-schedule-confirm]"));
  }

  function confirmSchedule() {
    if (!pendingSchedule) return;
    const updated = Object.assign({}, governance, { schedules: pendingSchedule });
    const saved = governanceStore.write(updated);
    if (saved) governance = updated;
    closeScheduleConfirmation();
    const status = document.querySelector("[data-schedule-status]");
    status.textContent = saved ? "周期设置已保存" : "周期设置保存失败，请重试";
    status.classList.toggle("is-error", !saved);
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
    const meta = { pass: ["合格", "status-tag--success"], fail: ["不合格", "status-tag--danger"], na: ["无适用项", "status-tag--info"] }[status];
    return '<span class="status-tag ' + meta[1] + '">' + escapeHtml(label || meta[0]) + '</span>';
  }

  function formatCheckTime(value) {
    const date = new Date(value == null || value === "" ? NaN : value);
    if (!Number.isFinite(date.getTime())) return "未取得";
    return date.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).replaceAll("/", "-");
  }

  function renderDetailSummary() {
    const total = active.items.length;
    const checked = active.passed + active.failed;
    const rate = percent(active.passed, checked);
    const rateLabel = rate === null ? "—" : rate.toFixed(1) + "%";
    const angle = rate === null ? 0 : rate * 3.6;
    const chart = checked ? "conic-gradient(from 0deg, var(--baseline-emerald, var(--color-success)) 0deg " + angle + "deg, var(--color-error) " + angle + "deg 360deg)" : "var(--color-divider)";
    const counters = [["", "核查项数", total, "is-all"], ["pass", "合格", active.passed, "is-pass"], ["fail", "不合格", active.failed, "is-fail"]];
    const metrics = counters.map(function (item) {
      const value = active.taskResultEmpty ? "—" : item[2];
      return '<button type="button" class="baseline-detail-metric ' + item[3] + '" data-baseline-detail-filter="' + item[0] + '" aria-pressed="false" aria-label="' + item[1] + '基线项，共 ' + value + ' 项"' + (item[2] ? '' : ' disabled') + '><span class="baseline-detail-metric__label">' + item[1] + '</span><span class="baseline-detail-metric__value"><strong>' + value + '</strong><small>项</small></span></button>';
    }).join("");
    document.querySelector("[data-baseline-summary]").innerHTML =
      '<div class="baseline-result__main"><div class="baseline-result__compliance"><div class="baseline-result__donut" style="background:' + chart + '" role="img" aria-label="基线合规率 ' + rateLabel + '" title="合规率 = 合格项 ÷ 核查项数"><span><strong>' + rateLabel + '</strong><small>合格 ÷ 核查项数</small></span></div></div><div class="baseline-result__overview"><div class="baseline-detail-metrics">' + metrics + '</div></div></div>';
  }

  function resultForDevice(device) {
    const items = device.status === "success" && Array.isArray(device.result?.items) ? device.result.items : [];
    const passed = items.filter(item => item.status === "pass").length;
    const failed = items.filter(item => item.status === "fail").length;
    const emptyMessages = {
      success: "尚未取得本次任务的核查结果。",
      failed: "本次设备核查失败，暂无核查结果。",
      running: "本次设备正在核查中，暂无核查结果。"
    };
    return {
      asset: device.asset, items, passed, failed,
      state: items.length ? (failed ? "fail" : "pass") : "na",
      taskExecutionStatus: device.status,
      taskExecutionLabel: executionLabels[device.status],
      taskResultEmpty: !items.length,
      emptyMessage: emptyMessages[device.status]
    };
  }

  function openTaskResult(device, executionLabel, trigger, onReturn) {
    active = resultForDevice(device);
    baselineReturnFocus = trigger;
    baselineTaskReturn = onReturn;
    detailColumns.close(false);
    detailColumns.reset();
    renderDetail();
  }

  function renderDetail() {
    if (!active) return;
    const asset = active.asset;
    const domain = asset.domain ? window.PlatformSiteInventory.getDomainLabel(asset.domain) : "未取得";
    const back = document.querySelector('button[data-baseline-back]');
    back.className = baselineTaskReturn ? "button-secondary baseline-dialog-back" : "content-dialog__close";
    back.textContent = baselineTaskReturn ? "← 返回" : "×";
    back.setAttribute("aria-label", baselineTaskReturn ? "返回核查任务详情" : "关闭基线核查详情");
    document.querySelector("[data-baseline-position]").textContent = asset.site + " / " + domain;
    document.querySelector("[data-baseline-type-badge]").textContent = asset.type;
    const ip = asset.networkInfo?.managementIp || asset.ip || asset.ipAddress || "未取得";
    const model = asset.deviceInfo?.model || asset.model || asset.productName || "未取得";
    document.querySelector("[data-baseline-identity]").innerHTML = '<h4 class="baseline-identity__name">' + escapeHtml(asset.name) + '</h4><dl class="monitor-dl"><dt>资产IP</dt><dd>' + escapeHtml(ip) + '</dd><dt>型号</dt><dd>' + escapeHtml(model) + '</dd><dt>所属节点</dt><dd>' + escapeHtml(asset.site) + '</dd><dt>所属安全域</dt><dd>' + escapeHtml(domain) + '</dd></dl>';
    assetHistory = window.PlatformBaselineTaskUI.readTasks().flatMap(task =>
      task.deviceResults.filter(device => device.assetId === asset.id).map(device => ({ task, device, record: resultForDevice(device) }))
    ).map((row, index) => ({ ...row, id: String(index) }));
    historyColumns.reset();
    renderAssetHistory();
    selectDetailTab("results");
    renderDetailSummary();
    renderItems();
    layers.open(document.querySelector('[data-baseline-detail]'), { trigger: baselineReturnFocus, onClose: closeBaselineDetail, focus: document.querySelector('button[data-baseline-back]') });
  }

  function closeBaselineDetail() {
    detailColumns.close(false);
    historyColumns.close(false);
    const wasOpen = !document.querySelector('[data-baseline-detail]').hidden;
    const onReturn = baselineTaskReturn;
    baselineTaskReturn = null;
    layers.close(document.querySelector('[data-baseline-detail]'), !onReturn);
    if (wasOpen && onReturn) {
      baselineReturnFocus = null;
      onReturn();
      return;
    }
    if (wasOpen && baselineReturnFocus && !baselineReturnFocus.isConnected) {
      const replacement = Array.from(document.querySelectorAll('[data-baseline-open]')).find(button => active && button.dataset.baselineOpen === active.asset.id);
      (replacement || document.querySelector('[data-baseline-header-filter="search"]')).focus({ preventScroll: true });
    }
    baselineReturnFocus = null;
  }

  function baselineItemRows(items, emptyMessage) {
    return items.length ? items.map(function (item, index) {
      const values = core.detailCellValues(item);
      return '<tr><td>' + (index + 1) + '</td>' + values.map((value, column) => '<td>' + (column === 2 && ['pass', 'fail'].includes(item.status) ? resultTag(item.status) : escapeHtml(value)) + '</td>').join('') + '</tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="8">' + escapeHtml(emptyMessage) + '</td></tr>';
  }

  function renderItems() {
    if (!active) return;
    const items = detailColumns.apply(active.items);
    const table = document.querySelector('.monitor-table--baseline-items');
    table.querySelector('thead').innerHTML = detailColumns.header().replace(/^<thead>|<\/thead>$/g, '');
    document.querySelector("[data-baseline-items]").innerHTML = baselineItemRows(items,
      active.items.length ? "该筛选条件下没有基线项。" : (active.emptyMessage || "当前设备没有已启用的适用基线项。"));
    document.querySelector("[data-baseline-item-count]").textContent = "显示 " + items.length + " / " + active.items.length + " 项";
    const result = detailColumns.getFilter(3) || [];
    document.querySelectorAll("[data-baseline-detail-filter]").forEach(function (button) { const code = button.dataset.baselineDetailFilter; button.setAttribute("aria-pressed", String(code ? result.length === 1 && result[0] === (code === 'pass' ? '合格' : '不合格') : result.length === 0)); });
    const conditions = detailColumns.conditions(), host = document.querySelector('[data-baseline-detail-conditions]');
    host.hidden = !conditions.length;
    host.innerHTML = conditions.map(c=>'<button type="button" data-baseline-detail-remove="' + c.index + '" aria-label="清除' + escapeHtml(c.label) + '条件">' + escapeHtml(c.label + '：' + c.text) + ' <span aria-hidden="true">×</span></button>').join('');
    detailColumns.bind(table, renderItems);
    layers.paginate(table, { label: "基线核查项分页" }).update(true);
    table.parentElement.scrollTop = 0;
  }

  function selectDetailTab(view) {
    detailColumns.close(false);
    historyColumns.close(false);
    document.querySelectorAll("[data-baseline-detail-tab]").forEach(button => {
      const selected = button.dataset.baselineDetailTab === view;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    document.getElementById("baseline-detail-results-panel").hidden = view !== "results";
    document.getElementById("baseline-detail-history-panel").hidden = view !== "history";
  }

  function renderAssetHistory() {
    const table = document.querySelector(".baseline-history-table");
    const rows = historyColumns.apply(assetHistory);
    table.querySelector("thead").innerHTML = historyColumns.header().replace(/^<thead>|<\/thead>$/g, "");
    table.querySelector("tbody").innerHTML = rows.length ? rows.map((row, index) => {
      const record = row.record;
      const number = value => record.taskResultEmpty ? "—" : value;
      const rate = percent(record.passed, record.passed + record.failed);
      const statusClass = { success: "success", failed: "danger", running: "warning" }[row.device.status];
      return '<tr><td>' + (index + 1) + '</td><td><strong>' + escapeHtml(row.task.name || "基线核查") + '</strong><small>' + escapeHtml(row.task.id) + '</small></td>' +
        '<td>' + escapeHtml(formatCheckTime(row.task.dispatchedAt)) + '</td><td><span class="status-tag status-tag--' + statusClass + '">' + executionLabels[row.device.status] + '</span></td>' +
        '<td>' + number(record.items.length) + '</td><td>' + number(record.passed) + '</td><td>' + number(record.failed) + '</td><td>' + (rate === null ? "—" : rate.toFixed(1) + "%") + '</td>' +
        '<td><button type="button" class="monitor-link" data-baseline-history-result="' + row.id + '">查看结果</button></td></tr>';
    }).join("") : '<tr><td colspan="9" class="monitor-empty">' + (assetHistory.length ? "当前条件下没有历史核查记录" : "暂无历史核查记录") + '</td></tr>';
    historyColumns.bind(table, renderAssetHistory);
    layers.paginate(table, { label: "历史核查情况分页" }).update(true);
  }

  function openHistoryResult(row, trigger) {
    historyColumns.close(false);
    const record = row.record;
    const rate = percent(record.passed, record.passed + record.failed);
    const metrics = [
      ["执行状态", executionLabels[row.device.status]],
      ["核查项数", record.taskResultEmpty ? "—" : record.items.length],
      ["合格项数", record.taskResultEmpty ? "—" : record.passed],
      ["不合格项数", record.taskResultEmpty ? "—" : record.failed],
      ["合规率", rate === null ? "—" : rate.toFixed(1) + "%"]
    ];
    const pane = layers.openInline("历史核查详情", [
      '<div class="baseline-history-context"><strong>' + escapeHtml(active.asset.name) + '</strong>',
      '<span>' + escapeHtml((row.task.name || "基线核查") + " ／ " + row.task.id) + '</span>',
      '<span>下发时间 ' + escapeHtml(formatCheckTime(row.task.dispatchedAt)) + '</span></div>',
      '<dl class="baseline-history-metrics">' + metrics.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + escapeHtml(String(value)) + '</dd></div>').join("") + '</dl>',
      '<section class="panel-card baseline-history-items"><header class="monitor-card-head"><h3>核查结果</h3><button type="button" class="button-secondary" data-history-items-reset>重置</button></header>',
      '<div class="monitor-table-scroll"><table class="monitor-table monitor-table--baseline-items"><thead></thead><tbody></tbody></table></div></section>'
    ].join(""), trigger);
    pane.classList.add("baseline-history-result");
    const columns = window.TableColumnControls.create(core.getDetailColumnDefinitions());
    const table = pane.querySelector("table");
    function render() {
      table.querySelector("thead").innerHTML = columns.header().replace(/^<thead>|<\/thead>$/g, "");
      table.querySelector("tbody").innerHTML = baselineItemRows(columns.apply(record.items),
        record.items.length ? "该筛选条件下没有基线项。" : record.emptyMessage);
      columns.bind(table, render);
      layers.paginate(table, { label: "历史核查项分页" }).update(true);
      // Header rerenders can remove the focused filter or sort control.
      if (!pane.contains(document.activeElement)) {
        table.tabIndex = -1;
        table.focus({ preventScroll: true });
      }
    }
    pane.querySelector("[data-history-items-reset]").addEventListener("click", () => { columns.close(false); columns.reset(); render(); });
    pane.querySelector("[data-content-inline-back]").addEventListener("click", () => columns.close(false));
    render();
  }

  document.addEventListener("DOMContentLoaded", function () {
    const detailTabs = document.querySelector(".baseline-detail-tabs");
    detailTabs.addEventListener("click", event => {
      const button = event.target.closest("[data-baseline-detail-tab]");
      if (button) selectDetailTab(button.dataset.baselineDetailTab);
    });
    detailTabs.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const tabs = Array.from(detailTabs.querySelectorAll("[role=tab]"));
      const index = tabs.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      selectDetailTab(tabs[next].dataset.baselineDetailTab);
      tabs[next].focus({ preventScroll: true });
    });
    document.querySelector("[data-baseline-history-reset]").addEventListener("click", () => {
      historyColumns.close(false);
      historyColumns.reset();
      renderAssetHistory();
    });
    document.querySelector(".baseline-history-table").addEventListener("click", event => {
      const button = event.target.closest("[data-baseline-history-result]");
      if (!button) return;
      const row = assetHistory.find(item => item.id === button.dataset.baselineHistoryResult);
      if (row) openHistoryResult(row, button);
    });
    document.querySelector('[data-baseline-object-counts]')?.addEventListener('click', event => {
      const button = event.target.closest('[data-baseline-object-category]');
      if (!button) return;
      baselineFilters.type = [...new Set(records.filter(record => core.supportFor(record.asset).category === button.dataset.baselineObjectCategory).map(record => record.asset.type))];
      showView('baseline'); renderOverview(); resetBaselinePage();
    });
    renderBaselineHeaders();
    renderSites();
    loadScheduleForm();
    rebuildBaselineRecords();
    rebuildVulnerabilityRecords();
    renderRuleLibrary();
    renderVulnerabilityLibrary();
    showView("baseline");
    document.querySelector("[data-schedule-form]").addEventListener("submit", saveSchedule);
    document.querySelectorAll("[data-schedule-cancel]").forEach(node => node.addEventListener("click", closeScheduleConfirmation));
    document.querySelector("[data-schedule-confirm-save]").addEventListener("click", confirmSchedule);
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
    document.querySelector("[data-baseline-headers]").addEventListener("click", function (event) {
      const filter = event.target.closest("[data-baseline-header-filter]");
      if (filter) { openBaselineFilter(filter); return; }
      const sort = event.target.closest("[data-baseline-header-sort]");
      if (!sort) return;
      const field = sort.dataset.baselineHeaderSort;
      const descending = baselineSort.startsWith(field + "-") ? !baselineSort.endsWith("desc") : field === "failed";
      baselineSort = field + (descending ? "-desc" : "-asc");
      closeBaselineFilter(false);
      resetBaselinePage();
    });
    document.querySelector("[data-baseline-filter-panel]").addEventListener("submit", function (event) { event.preventDefault(); applyBaselineFilter(false); });
    document.querySelector("[data-baseline-filter-close]").addEventListener("click", function () { closeBaselineFilter(true); });
    document.querySelector("[data-baseline-filter-clear]").addEventListener("click", function () { applyBaselineFilter(true); });
    document.querySelector("[data-baseline-filter-panel]").addEventListener("input", function (event) {
      if (!event.target.matches("[data-baseline-option-search]")) return;
      const keyword = event.target.value.trim().toLowerCase();
      const labels = Array.from(document.querySelectorAll(".baseline-filter-options label"));
      labels.forEach(label => { label.hidden = !label.textContent.toLowerCase().includes(keyword); });
      document.querySelector("[data-baseline-no-options]").hidden = labels.some(label => !label.hidden);
    });
    document.addEventListener("pointerdown", function (event) {
      const panel = document.querySelector("[data-baseline-filter-panel]");
      if (!panel.hidden && !panel.contains(event.target) && !event.target.closest("[data-baseline-header-filter]")) closeBaselineFilter(false);
    }, true);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !document.querySelector("[data-baseline-filter-panel]").hidden) {
        event.preventDefault(); event.stopImmediatePropagation(); closeBaselineFilter(true);
      }
    }, true);
    document.querySelector("[data-baseline-conditions]").addEventListener("click", function (event) {
      const remove = event.target.closest("[data-baseline-remove-filter]");
      if (!remove) return;
      const field = remove.dataset.baselineRemoveFilter;
      baselineFilters[field] = field === "search" ? "" : [];
      closeBaselineFilter(false);
      renderOverview(); resetBaselinePage();
      document.querySelector('[data-baseline-header-filter="' + field + '"]').focus({ preventScroll: true });
    });
    document.querySelector("[data-baseline-prev]").addEventListener("click", function () { changeBaselinePage(baselinePage - 1); });
    document.querySelector("[data-baseline-next]").addEventListener("click", function () { changeBaselinePage(baselinePage + 1); });
    document.querySelector("[data-baseline-page-size]").addEventListener("change", function (event) { baselinePageSize = Number(event.currentTarget.value); resetBaselinePage(); });
    document.querySelector("[data-baseline-jump]").addEventListener("change", function (event) { changeBaselinePage(Number(event.currentTarget.value)); });
    document.querySelector("[data-baseline-jump]").addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); changeBaselinePage(Number(event.currentTarget.value)); } });
    document.querySelector('[data-baseline-items-reset]').addEventListener('click', function () { detailColumns.close(false); detailColumns.reset(); renderItems(); });
    document.querySelector('[data-baseline-detail-conditions]').addEventListener('click', function (event) {
      const button = event.target.closest('[data-baseline-detail-remove]'); if (!button) return;
      const index = Number(button.dataset.baselineDetailRemove); detailColumns.setFilter(index, undefined); detailColumns.close(false); renderItems();
      document.querySelector('.monitor-table--baseline-items [data-tcc-filter="' + index + '"]').focus({preventScroll:true});
    });
    document.querySelector("[data-baseline-summary]").addEventListener("click", function (event) {
      const button = event.target.closest("[data-baseline-detail-filter]");
      if (!button || button.disabled) return;
      const code = button.dataset.baselineDetailFilter;
      selectDetailTab("results");
      detailColumns.close(false); detailColumns.setFilter(3, code ? [code === 'pass' ? '合格' : '不合格'] : undefined);
      renderItems();
    });
    document.querySelector("[data-vulnerability-search]").addEventListener("input", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-state]").addEventListener("change", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-site]").addEventListener("change", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-reset]").addEventListener("click", function () { document.querySelector("[data-vulnerability-site]").value = ""; document.querySelector("[data-vulnerability-search]").value = ""; document.querySelector("[data-vulnerability-state]").value = ""; renderVulnerabilityRows(); });
    document.querySelector("[data-vulnerability-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-vulnerability-open]"); if (button) openVulnerabilityDetail(button.dataset.vulnerabilityOpen, button); });
    document.querySelectorAll("[data-vulnerability-close]").forEach(function (button) { button.addEventListener("click", closeVulnerabilityDetail); });
    document.querySelector("[data-baseline-reset]").addEventListener("click", function () { baselineFilters.site = []; baselineFilters.type = []; baselineFilters.state = []; baselineFilters.search = ""; baselineSort = "failed-desc"; closeBaselineFilter(false); renderOverview(); resetBaselinePage(); });
    document.querySelectorAll('[data-baseline-back]').forEach(button => button.addEventListener('click', closeBaselineDetail));
    document.querySelector("[data-baseline-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-baseline-open]"); if (!button) return; baselineReturnFocus = button; baselineTaskReturn = null; active = records.find(function (record) { return record.asset.id === button.dataset.baselineOpen; }) || null; detailColumns.close(false); detailColumns.reset(); renderDetail(); });
    document.querySelector("[data-node-chart]").addEventListener("click", function (event) { const button = event.target.closest("[data-node-filter]"); if (!button) return; const id = button.dataset.nodeFilter; baselineFilters.site = [id]; showView("baseline"); renderOverview(); resetBaselinePage(); Array.from(document.querySelectorAll("[data-node-filter]")).find(item => item.dataset.nodeFilter === id)?.focus({ preventScroll: true }); });
    document.querySelector("[data-node-sort]").addEventListener("click", function () { nodeSortDescending = !nodeSortDescending; renderOverview(); document.querySelector("[data-node-chart]").scrollTop = 0; });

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

    document.querySelector("[data-vuln-library-reset]").addEventListener("click", function () { vulnerabilityColumns.reset(); renderVulnerabilityLibrary(); });
    document.querySelector("[data-vuln-library-update]").addEventListener("click", updateVulnerabilityLibrary);
  });
  window.PlatformBaselineMonitoring = Object.freeze({ openTaskResult });
}());
