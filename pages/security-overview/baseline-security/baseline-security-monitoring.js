(function () {
  "use strict";
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml, seedFor, familyFor } = demo;
  const scanTasks = window.SecurityScanTasks;
  const layers = window.PlatformContentLayers;

  // The following are prototype check-item examples, not a published baseline library.
  const commonRules = [
    { id: "C01", group: "身份鉴别", name: "管理账号独立使用", expected: "管理账号应能对应到具体使用人或系统。", good: "已配置独立管理账号", bad: "发现共用管理账号" },
    { id: "C02", group: "访问控制", name: "管理访问范围限制", expected: "管理入口仅允许授权网段访问。", good: "已限制为授权网段", bad: "管理入口存在宽泛放行" },
    { id: "C03", group: "安全审计", name: "操作日志上送", expected: "设备操作日志应可留存并上送审计系统。", good: "日志上送策略已启用", bad: "日志上送策略未启用" },
    { id: "C04", group: "系统配置", name: "时间同步配置", expected: "设备应配置受控时间同步源。", good: "时间同步源已配置", bad: "未配置受控时间同步源" }
  ];
  const hostRules = [
    { id: "H01", group: "身份鉴别", name: "口令复杂度策略", expected: "启用与本单位策略一致的口令复杂度控制。", good: "复杂度策略已启用", bad: "复杂度策略未启用" },
    { id: "H02", group: "系统配置", name: "非必要服务关闭", expected: "停用非业务必需的网络服务。", good: "未发现非必要服务", bad: "发现非必要服务开放" },
    { id: "H03", group: "安全防护", name: "恶意代码防护状态", expected: "按资产适用性启用恶意代码防护。", good: "防护组件已启用", bad: "防护组件未启用" },
    { id: "H04", group: "安全审计", name: "登录失败审计", expected: "记录并上送管理登录失败事件。", good: "登录失败审计已启用", bad: "登录失败审计未启用" }
  ];
  const networkRules = [
    { id: "N01", group: "管理协议", name: "安全管理协议", expected: "使用受控的加密管理协议并关闭不必要的明文管理入口。", good: "安全管理入口已配置", bad: "存在明文管理入口" },
    { id: "N02", group: "管理协议", name: "SNMP 安全配置", expected: "按设备能力使用安全版本并限制访问源。", good: "安全版本及访问源已配置", bad: "SNMP 访问源限制不足" },
    { id: "N03", group: "访问控制", name: "管理面访问策略", expected: "管理面仅允许必要的源、目的和端口。", good: "管理面策略已收敛", bad: "管理面策略范围过宽" },
    { id: "N04", group: "配置保护", name: "配置备份", expected: "保留可追溯的设备配置备份。", good: "配置备份任务已配置", bad: "配置备份任务未配置" }
  ];
  const firewallRules = [
    { id: "F01", group: "访问控制", name: "边界策略最小化", expected: "边界策略应明确源、目的、服务和业务用途。", good: "策略范围已收敛", bad: "发现宽泛放行策略" },
    { id: "F02", group: "访问控制", name: "过期策略清理", expected: "停用或清理已失效的临时策略。", good: "未发现过期策略", bad: "发现过期临时策略" },
    { id: "F03", group: "安全审计", name: "策略命中日志", expected: "关键策略应记录命中与拒绝事件。", good: "关键策略日志已启用", bad: "关键策略日志未启用" },
    networkRules[3]
  ];
  const encryptionRules = [
    { id: "E01", group: "身份鉴别", name: "证书有效性", expected: "认证证书应在有效期内且与设备身份匹配。", good: "证书状态有效", bad: "证书状态需复核" },
    { id: "E02", group: "访问控制", name: "加密通道策略", expected: "通道策略应与授权对端和业务范围一致。", good: "通道策略一致", bad: "通道策略范围过宽" },
    { id: "E03", group: "管理协议", name: "管理接口限制", expected: "仅开放必要的受控管理接口。", good: "管理接口已受控", bad: "管理接口限制不足" },
    networkRules[3]
  ];
  const securityRules = [
    { id: "S01", group: "安全防护", name: "检测策略启用", expected: "按设备职责启用适用的检测或审计策略。", good: "适用策略已启用", bad: "适用策略未启用" },
    { id: "S02", group: "安全防护", name: "规则更新状态", expected: "检测规则或特征应处于受控更新状态。", good: "更新策略正常", bad: "更新策略异常" },
    networkRules[2], networkRules[3]
  ];

  const hostFindings = [
    { title: "操作系统安全更新缺失", suggestion: "核对设备版本和补丁计划，评估后安排更新。" },
    { title: "远程管理组件版本风险", suggestion: "核对组件版本及厂商公告，确认适用的修复措施。" }
  ];
  const networkFindings = [
    { title: "管理服务组件版本风险", suggestion: "核查设备管理服务版本并限制管理入口访问。" },
    { title: "设备固件安全更新缺失", suggestion: "核对设备型号、当前固件与厂商更新建议。" }
  ];
  const securityFindings = [
    { title: "安全设备管理组件版本风险", suggestion: "核对管理组件版本与厂商修复建议。" },
    { title: "检测组件安全更新缺失", suggestion: "检查检测组件及其更新状态。" }
  ];

  function rulesFor(asset) {
    const family = familyFor(asset);
    if (family === "server" || family === "terminal") return commonRules.concat(hostRules);
    if (family === "firewall") return commonRules.concat(firewallRules);
    if (family === "encryption") return commonRules.concat(encryptionRules);
    if (family === "security" || family === "device") return commonRules.concat(securityRules);
    return commonRules.concat(networkRules);
  }

  function checkAsset(asset, round) {
    const seed = seedFor(asset.id + ":baseline:" + round);
    const items = rulesFor(asset).map(function (rule, index) {
      const marker = (seed + index * 11) % 23;
      const status = marker === 0 ? "pending" : (marker < 5 ? "fail" : "pass");
      return Object.assign({}, rule, { status: status, observation: status === "pending" ? "暂无可判定的采集结果" : (status === "pass" ? rule.good : rule.bad) });
    });
    const passed = items.filter(function (item) { return item.status === "pass"; }).length;
    const failed = items.filter(function (item) { return item.status === "fail"; }).length;
    const pending = items.length - passed - failed;
    const rate = passed + failed ? Math.round(passed / (passed + failed) * 1000) / 10 : null;
    return { asset: asset, items: items, passed: passed, failed: failed, pending: pending, rate: rate, state: failed ? "fail" : (pending ? "pending" : "pass") };
  }

  function scanAsset(asset, round) {
    const family = familyFor(asset);
    const candidates = family === "server" || family === "terminal" ? hostFindings :
      (family === "firewall" || family === "security" || family === "device" ? securityFindings : networkFindings);
    const seed = seedFor(asset.id + ":vulnerability:" + round);
    const findings = candidates.filter(function (_, index) { return (seed + index * 5) % 9 < 3; });
    return { asset: asset, findings: findings, state: findings.length ? "found" : "clear" };
  }

  let site = demo.getInitialSite();
  let records = [];
  let active = null;
  let vulnerabilityRecords = [];
  let baselineRound = 0;
  let vulnerabilityRound = 0;
  let pendingScanType = "";
  let scanConfirmReturnTarget = null;
  let baselinePage = 1;
  let baselinePageSize = 20;
  let baselineTotalPages = 1;
  let baselineReturnFocus = null;

  function rateMarkup(record) {
    if (record.rate === null) return '<span class="monitor-state is-pending">待核查</span>';
    const color = record.rate < 70 ? "is-error" : (record.rate < 90 ? "is-warning" : "");
    return '<span class="monitor-progress"><span class="monitor-progress__track"><span class="monitor-progress__fill ' + color + '" style="width:' + record.rate + '%"></span></span><strong>' + record.rate.toFixed(1) + '%</strong></span>' + (record.pending ? '<small class="monitor-pending-note">另有 ' + record.pending + ' 项待核查</small>' : '');
  }

  function renderKpis() {
    const totalItems = records.reduce(function (sum, record) { return sum + record.items.length; }, 0);
    const checked = records.reduce(function (sum, record) { return sum + record.passed + record.failed; }, 0);
    const passed = records.reduce(function (sum, record) { return sum + record.passed; }, 0);
    const failedAssets = records.filter(function (record) { return record.failed > 0; }).length;
    const pending = records.reduce(function (sum, record) { return sum + record.pending; }, 0);
    const rate = checked ? (passed / checked * 100).toFixed(1) + "%" : "待核查";
    document.querySelector("[data-baseline-kpis]").innerHTML = [
      ["拓扑资产", records.length + " 台", "当前区域全部资产", ""],
      ["适用基线项", totalItems + " 项", "", ""],
      ["区域基线合规率", rate, "合格项 / 已核查项", "is-primary"],
      ["存在不合格资产", failedAssets + " 台", pending + " 项待核查", "is-warning"]
    ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value ' + item[3] + '">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
  }

  function renderTypes() {
    const select = document.querySelector("[data-baseline-type]");
    const current = select.value;
    const types = Array.from(new Set(records.map(function (record) { return record.asset.type; }))).sort();
    select.innerHTML = '<option value="">全部类型</option>' + types.map(function (type) { return '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + '</option>'; }).join("");
    if (types.includes(current)) select.value = current;
  }

  function renderRows() {
    const search = document.querySelector("[data-baseline-search]").value.trim().toLowerCase();
    const type = document.querySelector("[data-baseline-type]").value;
    const state = document.querySelector("[data-baseline-state]").value;
    const visible = records.filter(function (record) {
      return (!search || record.asset.name.toLowerCase().includes(search)) && (!type || record.asset.type === type) && (!state || record.state === state);
    });
    baselineTotalPages = Math.max(1, Math.ceil(visible.length / baselinePageSize));
    baselinePage = Math.min(baselinePage, baselineTotalPages);
    const offset = (baselinePage - 1) * baselinePageSize;
    const pageRecords = visible.slice(offset, offset + baselinePageSize);
    document.querySelector("[data-baseline-count]").textContent = "显示 " + visible.length + " / " + records.length + " 台";
    document.querySelector("[data-baseline-rows]").innerHTML = pageRecords.length ? pageRecords.map(function (record, index) {
      return '<tr><td>' + (offset + index + 1) + '</td><td>' + escapeHtml(record.asset.type) + '</td><td class="monitor-asset-name">' + escapeHtml(record.asset.name) + '</td><td>' + rateMarkup(record) + '</td><td><button class="monitor-link" type="button" data-baseline-open="' + escapeHtml(record.asset.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="5">当前筛选条件下没有资产。可重置筛选后查看全部拓扑资产。</td></tr>';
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
    closeBaselineDetail();
    document.querySelector("[data-baseline-list]").hidden = view !== "baseline";
    document.querySelector("[data-vulnerability-list]").hidden = view !== "vulnerability";
    document.querySelectorAll('[data-show-baseline-view]').forEach(button => button.setAttribute('aria-pressed', String(view !== 'vulnerability')));
    document.querySelectorAll('[data-show-vulnerability-view]').forEach(button => button.setAttribute('aria-pressed', String(view === 'vulnerability')));
  }

  function taskQuery(type) {
    return { type: type, scope: "site", siteId: site.id };
  }

  function renderBatchStatus() {
    const host = document.querySelector("[data-batch-status]");
    const count = inventory.getSiteAssets(site).length;
    const tasks = ["baseline", "vulnerability"].map(function (type) { return scanTasks.latest(taskQuery(type)); }).filter(Boolean);
    if (!tasks.length) {
      host.innerHTML = '<strong>批量任务范围</strong><span>' + escapeHtml(inventory.getSiteLabel(site)) + ' · 网络拓扑中全部 ' + count + ' 台资产</span>';
      return;
    }
    host.innerHTML = '<span class="monitor-task-status__scope">' + escapeHtml(inventory.getSiteLabel(site)) + '<small>区域扫描任务</small></span>' + tasks.map(function (task) {
      const state = scanTasks.progress(task);
      const label = task.type === "baseline" ? "基线核查" : "漏洞扫描";
      const unit = task.type === "baseline" ? "项" : "台";
      const result = task.type === "vulnerability" && state.done && vulnerabilityRound === task.id ? ' · 发现 ' + vulnerabilityRecords.reduce(function (sum, record) { return sum + record.findings.length; }, 0) + ' 项' : '';
      return '<div class="monitor-task-progress"><strong>' + label + (state.done ? "已完成" : "进行中") + '</strong><span>' + state.completedUnits + ' / ' + task.totalUnits + ' ' + unit + result + '</span><progress value="' + state.percent + '" max="100" aria-label="' + label + '进度"></progress><b>' + state.percent + '%</b></div>';
    }).join("");
  }

  function refreshTaskResults() {
    const baselineTask = scanTasks.latest(taskQuery("baseline"));
    if (baselineTask && scanTasks.progress(baselineTask).done && baselineRound !== baselineTask.id) {
      baselineRound = baselineTask.id;
      records = inventory.getSiteAssets(site).map(function (asset) { return checkAsset(asset, baselineRound); });
      renderKpis();
      renderRows();
      if (active) {
        active = records.find(function (record) { return record.asset.id === active.asset.id; }) || null;
        if (active && !document.querySelector("[data-baseline-detail]").hidden) renderDetail();
      }
    }
    const vulnerabilityTask = scanTasks.latest(taskQuery("vulnerability"));
    if (vulnerabilityTask && scanTasks.progress(vulnerabilityTask).done && vulnerabilityRound !== vulnerabilityTask.id) {
      vulnerabilityRound = vulnerabilityTask.id;
      vulnerabilityRecords = inventory.getSiteAssets(site).map(function (asset) { return scanAsset(asset, vulnerabilityRound); });
      renderVulnerabilityKpis();
      renderVulnerabilityRows();
    }
    renderBatchStatus();
  }

  function openScanConfirm(type, trigger) {
    const popover = document.querySelector("[data-scan-confirm]");
    pendingScanType = type;
    scanConfirmReturnTarget = trigger;
    const label = type === "baseline" ? "基线核查" : "漏洞扫描";
    document.querySelector("[data-scan-confirm-title]").textContent = label + "确认";
    document.querySelector("[data-scan-confirm-message]").textContent = "是否对 " + inventory.getSiteLabel(site) + " 资产进行全盘" + label + "？";
    popover.hidden = false;
    popover.querySelector("[data-scan-confirm-submit]").focus({ preventScroll: true });
  }

  function closeScanConfirm(restoreFocus) {
    const popover = document.querySelector("[data-scan-confirm]");
    if (popover.hidden) return;
    popover.hidden = true;
    pendingScanType = "";
    if (restoreFocus !== false && scanConfirmReturnTarget && scanConfirmReturnTarget.isConnected) scanConfirmReturnTarget.focus({ preventScroll: true });
    scanConfirmReturnTarget = null;
  }

  function startConfirmedScan() {
    const type = pendingScanType;
    if (!type) return;
    const assets = inventory.getSiteAssets(site);
    const baseline = type === "baseline";
    scanTasks.start({
      type: type, scope: "site", siteId: site.id, siteLabel: inventory.getSiteLabel(site),
      totalUnits: assets.length * (baseline ? scanTasks.BASELINE_ITEM_COUNT : 1),
      unitLabel: baseline ? "项" : "台"
    });
    closeScanConfirm();
    closeVulnerabilityDetail();
    if (!baseline) {
      vulnerabilityRecords = [];
      renderVulnerabilityKpis();
      renderVulnerabilityRows();
    }
    refreshTaskResults();
  }

  function renderVulnerabilityKpis() {
    const currentTask = scanTasks.latest(taskQuery("vulnerability"));
    if (!currentTask) {
      document.querySelector("[data-vulnerability-kpis]").innerHTML = [
        ["扫描状态", "未扫描", "点击上方“漏洞扫描”开始"],
        ["扫描范围", inventory.getSiteAssets(site).length + " 台", "当前区域全部资产"],
        ["已出结果", "0 台", "尚无扫描记录"],
        ["发现项", "待扫描", "完成后展示"]
      ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
      return;
    }
    if (currentTask && !scanTasks.progress(currentTask).done && !vulnerabilityRecords.length) {
      document.querySelector("[data-vulnerability-kpis]").innerHTML = [
        ["扫描状态", "进行中", "当前区域扫描任务", "is-primary"],
        ["扫描范围", inventory.getSiteAssets(site).length + " 台", "当前区域全部资产", ""],
        ["已出结果", "0 台", "完成后统一展示", ""],
        ["发现项", "待完成", "本次扫描结果", ""]
      ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value ' + item[3] + '">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
      return;
    }
    const affected = vulnerabilityRecords.filter(function (record) { return record.findings.length > 0; }).length;
    const findings = vulnerabilityRecords.reduce(function (sum, record) { return sum + record.findings.length; }, 0);
    document.querySelector("[data-vulnerability-kpis]").innerHTML = [
      ["已扫描资产", vulnerabilityRecords.length + " 台", "当前区域全部资产", "is-primary"],
      ["发现问题资产", affected + " 台", "需复核并处置", "is-warning"],
      ["发现项", findings + " 项", "按设备汇总", "is-error"],
      ["未发现问题资产", vulnerabilityRecords.length - affected + " 台", "本次扫描结果", ""]
    ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value ' + item[3] + '">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
  }

  function renderVulnerabilityRows() {
    const search = document.querySelector("[data-vulnerability-search]").value.trim().toLowerCase();
    const state = document.querySelector("[data-vulnerability-state]").value;
    const visible = vulnerabilityRecords.filter(function (record) {
      return (!search || record.asset.name.toLowerCase().includes(search)) && (!state || record.state === state);
    });
    document.querySelector("[data-vulnerability-count]").textContent = "显示 " + visible.length + " / " + vulnerabilityRecords.length + " 台";
    const scanning = scanTasks.latest(taskQuery("vulnerability"));
    const emptyMessage = !scanning ? "尚无扫描结果，请点击上方“漏洞扫描”开始。" : (scanning && !scanTasks.progress(scanning).done && !vulnerabilityRecords.length ? "漏洞扫描正在进行，完成后展示逐台结果。" : "当前筛选条件下没有资产。可重置筛选后查看全部结果。");
    document.querySelector("[data-vulnerability-rows]").innerHTML = visible.length ? visible.map(function (record, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(record.asset.type) + '</td><td class="monitor-asset-name">' + escapeHtml(record.asset.name) + '</td><td>' + record.findings.length + ' 项</td><td>' + (record.findings.length ? '<span class="status-tag status-tag--warning">发现问题</span>' : '<span class="status-tag status-tag--success">未发现问题</span>') + '</td><td><button class="monitor-link" type="button" data-vulnerability-open="' + escapeHtml(record.asset.id) + '">查看结果</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="6">' + emptyMessage + '</td></tr>';
    layers.paginate(document.querySelector('.vulnerability-table')).update(true);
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

  function resultTag(status) {
    const meta = { pass: ["合格", "status-tag--success"], fail: ["不合格", "status-tag--danger"], pending: ["待核查", "status-tag--warning"] }[status];
    return '<span class="status-tag ' + meta[1] + '">' + meta[0] + '</span>';
  }

  function renderDetail() {
    if (!active) return;
    const asset = active.asset;
    document.querySelector("[data-baseline-position]").textContent = asset.site + " / " + asset.name;
    document.querySelector("[data-baseline-identity]").innerHTML = '<dl class="monitor-dl"><dt>设备名称</dt><dd>' + escapeHtml(asset.name) + '</dd><dt>设备类型</dt><dd>' + escapeHtml(asset.type) + '</dd><dt>所属区域</dt><dd>' + escapeHtml(asset.site) + '</dd><dt>所属安全域</dt><dd>' + escapeHtml(({ service: "网管服务器域", operations: "网管终端域", gateway: "网关网元域" })[asset.domain] || "未定义") + '</dd><dt>数据来源</dt><dd>网络拓扑资产清单</dd></dl>';
    const rate = active.rate === null ? "待核查" : active.rate.toFixed(1) + "%";
    const color = active.rate !== null && active.rate < 70 ? "is-error" : (active.rate !== null && active.rate < 90 ? "is-warning" : "");
    document.querySelector("[data-baseline-summary]").innerHTML = '<div class="baseline-result__main"><div class="baseline-result__rate ' + color + '"><strong>' + rate + '</strong><small>基线合规率</small></div><div class="baseline-result__counts"><div><span>适用项</span><strong>' + active.items.length + '</strong></div><div><span>已核查</span><strong>' + (active.passed + active.failed) + '</strong></div><div><span>合格</span><strong>' + active.passed + '</strong></div><div><span>不合格 / 待核查</span><strong>' + active.failed + ' / ' + active.pending + '</strong></div></div></div>';
    const groups = Array.from(new Set(active.items.map(function (item) { return item.group; })));
    document.querySelector("[data-baseline-dimensions]").innerHTML = '<div class="baseline-history__dimensions">' + groups.map(function (group) { return '<span>' + escapeHtml(group) + '</span>'; }).join("") + '</div><div class="baseline-history__note">涉及当前设备适用的核查维度；逐项要求和结果见下表。</div>';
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
    }).join("") : '<tr><td class="monitor-empty" colspan="6">该筛选条件下没有基线项。</td></tr>';
    layers.paginate(document.querySelector('.monitor-table--baseline-items')).update(true);
  }

  function loadSite() {
    baselinePage = 1;
    demo.syncNavigationSite(site.id);
    closeScanConfirm(false);
    const baselineTask = scanTasks.latest(taskQuery("baseline"), true);
    const vulnerabilityTask = scanTasks.latest(taskQuery("vulnerability"), true);
    const currentVulnerabilityTask = scanTasks.latest(taskQuery("vulnerability"));
    baselineRound = baselineTask ? baselineTask.id : 0;
    vulnerabilityRound = vulnerabilityTask ? vulnerabilityTask.id : 0;
    vulnerabilityRecords = [];
    records = inventory.getSiteAssets(site).map(function (asset) { return checkAsset(asset, baselineRound); });
    if (vulnerabilityTask && (!currentVulnerabilityTask || scanTasks.progress(currentVulnerabilityTask).done)) vulnerabilityRecords = inventory.getSiteAssets(site).map(function (asset) { return scanAsset(asset, vulnerabilityRound); });
    document.querySelector("[data-baseline-search]").value = "";
    document.querySelector("[data-baseline-type]").value = "";
    document.querySelector("[data-baseline-state]").value = "";
    document.querySelector("[data-vulnerability-search]").value = "";
    document.querySelector("[data-vulnerability-state]").value = "";
    renderTypes();
    renderKpis();
    resetBaselinePage();
    renderVulnerabilityKpis();
    renderVulnerabilityRows();
    active = null;
    closeVulnerabilityDetail();
    renderBatchStatus();
    showView("baseline");
  }

  document.addEventListener("DOMContentLoaded", function () {
    const siteSelect = document.querySelector("[data-site-select]");
    demo.renderSiteOptions(siteSelect, site.id);
    loadSite();
    siteSelect.addEventListener("change", function () { site = inventory.sites.find(function (item) { return item.id === siteSelect.value; }) || inventory.sites[0]; loadSite(); });
    document.querySelector("[data-run-baseline]").addEventListener("click", function (event) { openScanConfirm("baseline", event.currentTarget); });
    document.querySelector("[data-run-vulnerability]").addEventListener("click", function (event) { openScanConfirm("vulnerability", event.currentTarget); });
    document.querySelector("[data-scan-confirm-cancel]").addEventListener("click", function () { closeScanConfirm(); });
    document.querySelector("[data-scan-confirm-submit]").addEventListener("click", startConfirmedScan);
    document.querySelectorAll('[data-show-baseline-view]').forEach(button => button.addEventListener('click', function () { closeVulnerabilityDetail(); active = null; showView('baseline'); }));
    document.querySelectorAll('[data-show-vulnerability-view]').forEach(button => button.addEventListener('click', function () { active = null; showView('vulnerability'); }));
    window.setInterval(refreshTaskResults, 500);
    document.querySelector("[data-baseline-search]").addEventListener("input", resetBaselinePage);
    document.querySelector("[data-baseline-type]").addEventListener("change", resetBaselinePage);
    document.querySelector("[data-baseline-state]").addEventListener("change", resetBaselinePage);
    document.querySelector("[data-baseline-prev]").addEventListener("click", function () { changeBaselinePage(baselinePage - 1); });
    document.querySelector("[data-baseline-next]").addEventListener("click", function () { changeBaselinePage(baselinePage + 1); });
    document.querySelector("[data-baseline-page-size]").addEventListener("change", function (event) { baselinePageSize = Number(event.currentTarget.value); resetBaselinePage(); });
    document.querySelector("[data-baseline-jump]").addEventListener("change", function (event) { changeBaselinePage(Number(event.currentTarget.value)); });
    document.querySelector("[data-baseline-jump]").addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); changeBaselinePage(Number(event.currentTarget.value)); } });
    document.querySelector("[data-baseline-item-filter]").addEventListener("change", renderItems);
    document.querySelector("[data-vulnerability-search]").addEventListener("input", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-state]").addEventListener("change", renderVulnerabilityRows);
    document.querySelector("[data-vulnerability-reset]").addEventListener("click", function () { document.querySelector("[data-vulnerability-search]").value = ""; document.querySelector("[data-vulnerability-state]").value = ""; renderVulnerabilityRows(); });
    document.querySelector("[data-vulnerability-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-vulnerability-open]"); if (button) openVulnerabilityDetail(button.dataset.vulnerabilityOpen, button); });
    document.querySelectorAll("[data-vulnerability-close]").forEach(function (button) { button.addEventListener("click", closeVulnerabilityDetail); });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (!document.querySelector("[data-scan-confirm]").hidden) closeScanConfirm();
      else if (!document.querySelector("[data-vulnerability-drawer]").hidden) closeVulnerabilityDetail();
    });
    document.querySelector("[data-baseline-reset]").addEventListener("click", function () { document.querySelector("[data-baseline-search]").value = ""; document.querySelector("[data-baseline-type]").value = ""; document.querySelector("[data-baseline-state]").value = ""; resetBaselinePage(); });
    document.querySelectorAll('[data-baseline-back]').forEach(button => button.addEventListener('click', closeBaselineDetail));
    document.querySelector("[data-baseline-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-baseline-open]"); if (!button) return; baselineReturnFocus = button; active = records.find(function (record) { return record.asset.id === button.dataset.baselineOpen; }) || null; document.querySelector("[data-baseline-item-filter]").value = ""; renderDetail(); });
  });
}());
