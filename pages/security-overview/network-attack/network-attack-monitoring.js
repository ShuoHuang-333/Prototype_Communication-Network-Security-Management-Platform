(function () {
  "use strict";
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml } = demo;
  const layers = window.PlatformContentLayers;
  const alarmUI = window.PlatformAlarmUI;
  const columns = alarmUI.createTableColumns();
  const table = document.querySelector("[data-attack-table]");
  const selected = new Set();
  let rows;
  let pager;
  let site = demo.getInitialSite();
  let alarms = [];
  let activeId = "";
  let activeTab = "topology";
  let activeSidebarTab = "timeline";
  let detailReturnFocus = null;

  function listAlarms() {
    return window.PlatformProvinceAlarms.list({ siteId: site.id, categoryCode: "network_attack" });
  }

  function tag(value) {
    const css = value === "紧急" ? "status-tag--danger" : value === "重要" ? "status-tag--warning" : value === "一般" ? "status-tag--info" : value === "告知" ? "status-tag--success" : value === "处置完成" ? "status-tag--success" : value === "处置中" ? "status-tag--info" : "status-tag--warning";
    return '<span class="status-tag ' + css + '">' + escapeHtml(value) + '</span>';
  }

  function activeEvent() {
    const alarm = alarms.find(item => item.id === activeId);
    return alarm?.attackEvent ? { ...alarm, ...alarm.attackEvent, status: alarm.status } : null;
  }

  function renderKpis() {
    const pending = alarms.filter(function (item) { return item.status === "未确认"; }).length;
    const handling = alarms.filter(function (item) { return item.status === "处置中"; }).length;
    const done = alarms.filter(function (item) { return item.status === "处置完成"; }).length;
    document.querySelector("[data-attack-kpis]").innerHTML = [
      ["攻击事件", alarms.length + " 条", "当前区域", ""],
      ["未确认", pending + " 条", "待人工核对", "is-warning"],
      ["处置中", handling + " 条", "处置状态", "is-primary"],
      ["处置完成", done + " 条", "处置状态", ""]
    ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value ' + item[3] + '">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
  }

  function currentPageChecks() {
    return Array.from(rows.querySelectorAll("tr:not([hidden]) [data-attack-select]"));
  }

  function syncSelection() {
    const checks = currentPageChecks();
    const checked = checks.filter(input => input.checked).length;
    const selectPage = table.querySelector("[data-attack-select-page]");
    selectPage.checked = checks.length > 0 && checked === checks.length;
    selectPage.indeterminate = checked > 0 && checked < checks.length;
    selectPage.disabled = !checks.length;
    const picked = alarms.filter(alarm => selected.has(alarm.id));
    document.querySelector("[data-attack-selection-count]").textContent = picked.length ? "已选择 " + picked.length + " 条告警" : "";
    document.querySelector("[data-attack-batch-confirm]").disabled = !picked.some(alarm => alarm.status === "未确认");
    document.querySelector("[data-attack-batch-dispose]").disabled = !picked.length || picked.some(alarm => alarm.status !== "处置中");
  }

  function columnHeader() {
    return alarmUI.controlledHeaderMarkup(columns, '<input type="checkbox" data-attack-select-page aria-label="选择当前页告警">');
  }

  function renderRows(resetPage = false) {
    const visible = columns.apply(alarms);
    const ids = new Set(visible.map(alarm => alarm.id));
    for (const id of selected) if (!ids.has(id)) selected.delete(id);
    rows.innerHTML = visible.map((alarm, index) => {
      const id = escapeHtml(alarm.id);
      const checked = selected.has(alarm.id);
      return '<tr' + (checked ? ' class="is-selected-alert"' : '') + '><td><input type="checkbox" data-attack-select="' + id + '" aria-label="选择告警 ' + id + '"' + (checked ? ' checked' : '') + '></td><td>' + (index + 1) + '</td>' + alarmUI.alarmCells(alarm) + '</tr>';
    }).join("") || '<tr data-content-empty><td class="monitor-empty" colspan="' + alarmUI.columnCount + '">当前条件下没有网络攻击告警。</td></tr>';
    pager.update(resetPage);
    syncSelection();
  }

  function resetList() {
    selected.clear();
    const header = document.createElement("template");
    header.innerHTML = columnHeader();
    table.querySelector("thead").replaceWith(header.content.firstElementChild);
    renderRows(true);
    table.parentElement.scrollTop = 0;
  }

  function renderSummary(item) {
    document.querySelector("[data-attack-position]").textContent = item.target.site + " / " + item.title;
    document.querySelector("[data-attack-summary-status]").innerHTML = tag(item.severity);
    document.querySelector("[data-attack-summary]").innerHTML = '<dl class="monitor-dl"><dt>事件名称</dt><dd>' + escapeHtml(item.title) + '</dd><dt>最近发生</dt><dd>' + escapeHtml(item.time) + '</dd><dt>关联资产</dt><dd>' + escapeHtml(item.target.name) + '</dd><dt>处置状态</dt><dd>' + tag(item.status) + '</dd></dl>';
    document.querySelector("[data-attack-cause]").innerHTML = alarmUI.reasonMarkup(item);
    document.querySelector("[data-attack-related]").innerHTML = '<div class="attack-related-asset"><strong>' + escapeHtml(item.boundary.name) + '</strong><span>边界节点</span></div><div class="attack-related-asset"><strong>' + escapeHtml(item.target.name) + '</strong><span>目标资产</span></div><div class="attack-related-asset"><strong>' + escapeHtml(item.source) + '</strong><span>行为来源</span></div>';
  }

  function renderProcess(item) {
    const stage = item.status === "未确认" ? 0 : item.status === "处置中" ? 1 : 2;
    const labels = ["未确认", "处置中", "处置完成"];
    const steps = labels.map(function (label, index) { return '<span class="attack-flow__step ' + (index < stage ? 'is-done' : (index === stage ? 'is-current' : '')) + '">' + label + '</span>'; }).join("");
    const action = stage === 2 ? '<span class="status-tag status-tag--success">流程已完成</span>' : '<button type="button" class="button-primary" data-attack-progress>' + (stage === 0 ? "确认告警" : "告警处置") + '</button>';
    document.querySelector("[data-attack-process]").innerHTML = '<div class="attack-flow">' + steps + '</div><div class="attack-process-action">' + action + '</div>';
  }

  function renderSidebar(item) {
    document.querySelectorAll("[data-attack-sidebar-tab]").forEach(function (button) {
      const selected = button.dataset.attackSidebarTab === activeSidebarTab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    const host = document.querySelector("[data-attack-sidebar-panel]");
    host.setAttribute("aria-labelledby", activeSidebarTab === "timeline" ? "attack-sidebar-timeline" : "attack-sidebar-advice");
    if (activeSidebarTab === "advice") {
      host.innerHTML = '<div class="attack-advice"><p>' + escapeHtml(item.advice) + '</p></div>';
      return;
    }
    const t = item.time.slice(0, 16);
    host.innerHTML = '<ol class="attack-timeline"><li><time>' + escapeHtml(t) + '</time>记录异常行为</li><li><time>' + escapeHtml(t) + '</time>关联边界节点与目标资产</li><li><time>当前状态</time>' + escapeHtml(item.status) + '</li></ol>';
  }

  function renderAnalysis(item) {
    document.querySelectorAll("[data-attack-tab]").forEach(function (button) { button.setAttribute("aria-selected", String(button.dataset.attackTab === activeTab)); });
    const host = document.querySelector("[data-attack-analysis]");
    if (activeTab === "topology") {
      host.innerHTML = '<div class="attack-graph" role="img" aria-label="事件关联路径：' + escapeHtml(item.source) + '，经' + escapeHtml(item.boundary.name) + '，指向' + escapeHtml(item.target.name) + '"><div class="attack-graph__node is-source"><strong>' + escapeHtml(item.source) + '</strong><span>行为来源</span></div><span class="attack-graph__arrow" aria-hidden="true"></span><div class="attack-graph__node"><strong>' + escapeHtml(item.boundary.name) + '</strong><span>边界观测点</span></div><span class="attack-graph__arrow" aria-hidden="true"></span><div class="attack-graph__node is-target"><strong>' + escapeHtml(item.target.name) + '</strong><span>关联目标资产</span></div></div><p class="attack-graph__note">关联路径用于辅助分析，链路和流量方向应结合日志核验。</p>';
    } else if (activeTab === "assets") {
      host.innerHTML = '<div class="attack-analysis-list"><article><strong>目标资产：' + escapeHtml(item.target.name) + '</strong><p>设备类型：' + escapeHtml(item.target.type) + '；所属区域：' + escapeHtml(item.target.site) + '。</p></article><article><strong>边界观测点：' + escapeHtml(item.boundary.name) + '</strong><p>用于关联行为来源与目标资产；具体观测接口和证据请结合日志复核。</p></article></div>';
    } else {
      host.innerHTML = '<div class="attack-analysis-list"><article><strong>行为证据</strong><p>' + escapeHtml(item.evidence) + '</p></article><article><strong>判定边界</strong><p>' + escapeHtml(item.analysisNote) + '</p></article><article><strong>后续核验</strong><p>比对授权运维、边界访问日志、目标资产登录日志后，再给出真实攻击结论。</p></article></div>';
    }
  }

  function renderDetail() {
    const item = activeEvent();
    if (!item) return;
    renderSummary(item); renderProcess(item); renderSidebar(item); renderAnalysis(item);
    layers.open(document.querySelector('[data-attack-detail]'), { trigger: detailReturnFocus, onClose: closeDetail, focus: document.querySelector('button[data-attack-back]') });
  }

  function closeDetail() {
    layers.close(document.querySelector('[data-attack-detail]'));
    if (detailReturnFocus && !detailReturnFocus.isConnected) {
      const replacement = Array.from(rows.querySelectorAll('tr:not([hidden]) [data-alarm-open]')).find(button => button.dataset.alarmOpen === activeId);
      (replacement || document.querySelector('[data-site-select]')).focus({ preventScroll: true });
    }
    activeId = "";
    detailReturnFocus = null;
  }

  function loadSite() {
    demo.syncNavigationSite(site.id);
    closeDetail();
    columns.close(false);
    columns.reset();
    alarms = listAlarms();
    renderKpis();
    resetList();
  }

  document.addEventListener("DOMContentLoaded", function () {
    table.innerHTML = alarmUI.colgroupMarkup() + columnHeader() + '<tbody data-attack-rows></tbody>';
    rows = table.querySelector("[data-attack-rows]");
    pager = layers.paginate(table, { label: "网络攻击告警分页" });
    columns.bind(table, resetList);
    alarmUI.bindReasonEditor(document.querySelector('[data-attack-cause]'), activeEvent);
    const siteSelect = document.querySelector("[data-site-select]");
    window.addEventListener('platform-alarms-changed', () => {
      alarms = listAlarms();
      renderKpis();
      renderRows();
      if (!activeId) return;
      const item = activeEvent();
      if (!item) { closeDetail(); return; }
      renderSummary(item); renderProcess(item); renderSidebar(item);
    });
    demo.renderSiteOptions(siteSelect, site.id); loadSite();
    siteSelect.addEventListener("change", function () { site = inventory.sites.find(function (item) { return item.id === siteSelect.value; }) || inventory.sites[0]; loadSite(); });
    const pagination = document.querySelector('.attack-list-card .content-pagination');
    pagination.addEventListener("click", event => {
      if (event.target.closest("[data-content-prev], [data-content-next]")) syncSelection();
    });
    pagination.addEventListener("change", syncSelection);
    pagination.addEventListener("keydown", event => {
      if (event.key === "Enter" && event.target.matches("[data-content-jump]")) syncSelection();
    });
    table.addEventListener("change", event => {
      const input = event.target;
      if (!input.matches("[data-attack-select-page], [data-attack-select]")) return;
      const checks = input.matches("[data-attack-select-page]") ? currentPageChecks() : [input];
      checks.forEach(checkbox => {
        checkbox.checked = input.checked;
        if (checkbox.checked) selected.add(checkbox.dataset.attackSelect);
        else selected.delete(checkbox.dataset.attackSelect);
        checkbox.closest("tr").classList.toggle("is-selected-alert", checkbox.checked);
      });
      syncSelection();
    });
    document.querySelector("[data-attack-batch-confirm]").addEventListener("click", event => alarmUI.openConfirm([...selected], event.currentTarget));
    document.querySelector("[data-attack-batch-dispose]").addEventListener("click", event => alarmUI.openDisposition([...selected], event.currentTarget));
    rows.addEventListener("click", event => {
      const button = event.target.closest("[data-alarm-open]");
      if (!button || !alarms.some(alarm => alarm.id === button.dataset.alarmOpen && alarm.attackEvent)) return;
      event.stopPropagation();
      detailReturnFocus = button;
      activeId = button.dataset.alarmOpen;
      activeTab = "topology";
      activeSidebarTab = "timeline";
      renderDetail();
    });
    document.querySelectorAll('[data-attack-back]').forEach(button => button.addEventListener('click', closeDetail));
    document.querySelector("[data-attack-detail]").addEventListener("click", function (event) {
      const sidebarTab = event.target.closest("[data-attack-sidebar-tab]");
      if (sidebarTab) { activeSidebarTab = sidebarTab.dataset.attackSidebarTab; renderSidebar(activeEvent()); return; }
      const tab = event.target.closest("[data-attack-tab]");
      if (tab) { activeTab = tab.dataset.attackTab; renderAnalysis(activeEvent()); return; }
      if (event.target.closest("[data-attack-progress]")) { const item = activeEvent(); if (!item) return; const trigger = event.target.closest("[data-attack-progress]"); if (item.status === "未确认") alarmUI.openConfirm(item.id, trigger); else alarmUI.openDisposition(item.id, trigger); }
    });
    document.querySelector("[data-attack-detail]").addEventListener("keydown", function (event) {
      const tab = event.target.closest("[data-attack-sidebar-tab]");
      if (!tab || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      activeSidebarTab = tab.dataset.attackSidebarTab === "timeline" ? "advice" : "timeline";
      renderSidebar(activeEvent());
      document.querySelector('[data-attack-sidebar-tab="' + activeSidebarTab + '"]').focus();
    });
  });
}());
