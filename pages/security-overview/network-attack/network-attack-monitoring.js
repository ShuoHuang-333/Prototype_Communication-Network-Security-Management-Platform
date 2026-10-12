(function () {
  "use strict";
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml } = demo;
  const layers = window.PlatformContentLayers;
  let site = demo.getInitialSite();
  let events = [];
  let activeId = "";
  let activeTab = "topology";
  let activeSidebarTab = "timeline";
  let detailReturnFocus = null;

  function makeEvents(currentSite) {
    const assets = inventory.getSiteAssets(currentSite);
    function asset(id) { return assets.find(function (item) { return item.templateId === id; }) || assets[0]; }
    const boundary = currentSite.siteType === "control" ? asset("gateway-firewall") : asset("operations-firewall");
    const target1 = asset("terminal-01");
    const target2 = asset("gateway-switch-01");
    const target3 = currentSite.siteType === "control" ? asset("operations-audit") : asset("operations-inspection");
    return [
      { id: currentSite.id + "-attack-01", title: "管理口短时多次登录失败", severity: "重要", status: "未确认", time: "2026-09-27 08:42:16", source: "来源 A", target: target1, boundary: boundary, reason: "短时间连续登录失败；是否为攻击还需核对运维计划和设备日志。", evidence: "5 分钟内记录 12 次登录失败", advice: "核对运维计划、登录日志与来源授权范围；确认异常后按流程限制管理访问。" },
      { id: currentSite.id + "-attack-02", title: "网关管理端口探测行为", severity: "一般", status: "处理中", time: "2026-09-27 08:18:40", source: "来源 B", target: target2, boundary: boundary, reason: "多个管理端口出现连续连接尝试；需核对是否为授权测绘。", evidence: "10 分钟内访问 8 个管理端口", advice: "比对授权测绘任务及边界访问日志，再判断是否需要收敛访问策略。" },
      { id: currentSite.id + "-attack-03", title: "非常规时段管理访问", severity: "告知", status: "处置完成", time: "2026-09-27 07:36:05", source: "来源 C", target: target3, boundary: boundary, reason: "管理访问发生于非常规时间；处置记录为已核对授权。", evidence: "非计划时段出现 1 次管理访问", advice: "保留核对记录，并持续关注同来源后续访问。" }
    ];
  }

  function tag(value) {
    const css = value === "紧急" ? "status-tag--danger" : value === "重要" ? "status-tag--warning" : value === "一般" ? "status-tag--info" : value === "告知" ? "status-tag--success" : value === "处置完成" ? "status-tag--success" : value === "处理中" ? "status-tag--info" : "status-tag--warning";
    return '<span class="status-tag ' + css + '">' + escapeHtml(value) + '</span>';
  }

  function activeEvent() { return events.find(function (item) { return item.id === activeId; }) || null; }

  function renderKpis() {
    const pending = events.filter(function (item) { return item.status === "未确认"; }).length;
    const handling = events.filter(function (item) { return item.status === "处理中"; }).length;
    const done = events.filter(function (item) { return item.status === "处置完成"; }).length;
    document.querySelector("[data-attack-kpis]").innerHTML = [
      ["攻击事件", events.length + " 条", "当前区域", ""],
      ["未确认", pending + " 条", "待人工核对", "is-warning"],
      ["处理中", handling + " 条", "处置状态", "is-primary"],
      ["处置完成", done + " 条", "处置状态", ""]
    ].map(function (item) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + item[0] + '</span><strong class="monitor-kpi__value ' + item[3] + '">' + item[1] + '</strong></div><span class="monitor-kpi__hint">' + item[2] + '</span></article>'; }).join("");
  }

  function renderRows() {
    const search = document.querySelector("[data-attack-search]").value.trim().toLowerCase();
    const severity = document.querySelector("[data-attack-severity]").value;
    const status = document.querySelector("[data-attack-status]").value;
    const visible = events.filter(function (item) { return (!search || item.title.toLowerCase().includes(search)) && (!severity || item.severity === severity) && (!status || item.status === status); });
    document.querySelector("[data-attack-count]").textContent = "显示 " + visible.length + " / " + events.length + " 条";
    document.querySelector("[data-attack-rows]").innerHTML = visible.length ? visible.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td class="monitor-asset-name">' + escapeHtml(item.title) + '</td><td>' + escapeHtml(item.target.name) + '</td><td>' + tag(item.severity) + '</td><td>' + escapeHtml(item.time) + '</td><td>' + tag(item.status) + '</td><td><button type="button" class="monitor-link" data-attack-open="' + escapeHtml(item.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="7">当前筛选条件下没有事件。可重置筛选查看全部事件。</td></tr>';
    layers.paginate(document.querySelector('.attack-list-card table')).update(true);
  }

  function renderSummary(item) {
    document.querySelector("[data-attack-position]").textContent = item.target.site + " / " + item.title;
    document.querySelector("[data-attack-summary-status]").innerHTML = tag(item.severity);
    document.querySelector("[data-attack-summary]").innerHTML = '<dl class="monitor-dl"><dt>事件名称</dt><dd>' + escapeHtml(item.title) + '</dd><dt>最近发生</dt><dd>' + escapeHtml(item.time) + '</dd><dt>关联资产</dt><dd>' + escapeHtml(item.target.name) + '</dd><dt>处置状态</dt><dd>' + tag(item.status) + '</dd></dl>';
    document.querySelector("[data-attack-cause]").innerHTML = '<p><strong>原因待人工复核</strong></p><p>' + escapeHtml(item.reason) + '</p><small>告警内容：' + escapeHtml(item.evidence) + '</small>';
    document.querySelector("[data-attack-related]").innerHTML = '<div class="attack-related-asset"><strong>' + escapeHtml(item.boundary.name) + '</strong><span>边界节点</span></div><div class="attack-related-asset"><strong>' + escapeHtml(item.target.name) + '</strong><span>目标资产</span></div><div class="attack-related-asset"><strong>' + escapeHtml(item.source) + '</strong><span>行为来源</span></div>';
  }

  function renderProcess(item) {
    const stage = item.status === "未确认" ? 0 : item.status === "处理中" ? 1 : 2;
    const labels = ["未确认", "处理中", "处置完成"];
    const steps = labels.map(function (label, index) { return '<span class="attack-flow__step ' + (index < stage ? 'is-done' : (index === stage ? 'is-current' : '')) + '">' + label + '</span>'; }).join("");
    const action = stage === 2 ? '<span class="status-tag status-tag--success">流程已完成</span>' : '<button type="button" class="button-primary" data-attack-progress>' + (stage === 0 ? "确认事件" : "标记完成") + '</button>';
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
      host.innerHTML = '<div class="attack-analysis-list"><article><strong>行为证据</strong><p>' + escapeHtml(item.evidence) + '</p></article><article><strong>判定边界</strong><p>' + escapeHtml(item.reason) + '</p></article><article><strong>后续核验</strong><p>比对授权运维、边界访问日志、目标资产登录日志后，再给出真实攻击结论。</p></article></div>';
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
      const replacement = Array.from(document.querySelectorAll('[data-attack-open]')).find(button => button.dataset.attackOpen === activeId);
      (replacement || document.querySelector('[data-attack-search]')).focus({ preventScroll: true });
    }
    activeId = "";
    detailReturnFocus = null;
  }

  function loadSite() {
    demo.syncNavigationSite(site.id);
    events = makeEvents(site);
    closeDetail();
    activeId = "";
    renderKpis(); renderRows();
    document.querySelector("[data-attack-list]").hidden = false;
    document.querySelector("[data-attack-detail]").hidden = true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    const siteSelect = document.querySelector("[data-site-select]");
    demo.renderSiteOptions(siteSelect, site.id); loadSite();
    siteSelect.addEventListener("change", function () { site = inventory.sites.find(function (item) { return item.id === siteSelect.value; }) || inventory.sites[0]; loadSite(); });
    document.querySelector("[data-attack-search]").addEventListener("input", renderRows);
    document.querySelector("[data-attack-severity]").addEventListener("change", renderRows);
    document.querySelector("[data-attack-status]").addEventListener("change", renderRows);
    document.querySelector("[data-attack-reset]").addEventListener("click", function () { document.querySelector("[data-attack-search]").value = ""; document.querySelector("[data-attack-severity]").value = ""; document.querySelector("[data-attack-status]").value = ""; renderRows(); });
    document.querySelector("[data-attack-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-attack-open]"); if (!button) return; detailReturnFocus = button; activeId = button.dataset.attackOpen; activeTab = "topology"; activeSidebarTab = "timeline"; renderDetail(); });
    document.querySelectorAll('[data-attack-back]').forEach(button => button.addEventListener('click', closeDetail));
    document.querySelector("[data-attack-detail]").addEventListener("click", function (event) {
      const sidebarTab = event.target.closest("[data-attack-sidebar-tab]");
      if (sidebarTab) { activeSidebarTab = sidebarTab.dataset.attackSidebarTab; renderSidebar(activeEvent()); return; }
      const tab = event.target.closest("[data-attack-tab]");
      if (tab) { activeTab = tab.dataset.attackTab; renderAnalysis(activeEvent()); return; }
      if (event.target.closest("[data-attack-progress]")) { const item = activeEvent(); if (!item) return; item.status = item.status === "未确认" ? "处理中" : "处置完成"; renderKpis(); renderRows(); renderDetail(); }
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
