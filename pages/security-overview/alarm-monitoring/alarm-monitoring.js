(function () {
  "use strict";
  const { inventory, escapeHtml } = window.SecurityMonitoringDemo;
  const alarms = inventory.sites.flatMap(function (site, siteIndex) {
    const assets = new Map(inventory.getSiteAssets(site).map(function (asset) { return [asset.templateId, asset]; }));
    return window.PlatformProvinceAlarms.createForSite(site, siteIndex).map(function (alert) {
      return Object.assign({}, alert, { asset: assets.get(alert.assetTemplateId) || null });
    });
  }).sort(function (left, right) { return right.occurredAt.localeCompare(left.occurredAt); });
  const PAGE_SIZE = 20;
  let page = 1;
  let returnFocus = null;

  function severityTag(alert) {
    const css = { urgent: "status-tag--danger", important: "status-tag--warning", general: "status-tag--info", notice: "status-tag--success" }[alert.severityCode] || "status-tag--info";
    return '<span class="status-tag ' + css + '">' + escapeHtml(alert.severity) + '</span>';
  }

  function statusTag(status) {
    const css = status === "处置完成" ? "status-tag--success" : status === "处理中" ? "status-tag--info" : "status-tag--warning";
    return '<span class="status-tag ' + css + '">' + escapeHtml(status) + '</span>';
  }

  function kpi(label, value, hint, color) {
    return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + label + '</span><strong class="monitor-kpi__value ' + color + '">' + value + '</strong></div><span class="monitor-kpi__hint">' + hint + '</span></article>';
  }

  function renderKpis() {
    const unconfirmed = alarms.filter(function (alert) { return alert.status === "未确认"; }).length;
    const handling = alarms.filter(function (alert) { return alert.status === "处理中"; }).length;
    const urgent = alarms.filter(function (alert) { return alert.severityCode === "urgent"; }).length;
    document.querySelector("[data-alarm-kpis]").innerHTML = kpi("全省告警", alarms.length + " 条", "覆盖 " + inventory.sites.length + " 个区域", "is-primary") + kpi("未确认", unconfirmed + " 条", "待核对", "is-warning") + kpi("处理中", handling + " 条", "处置进行中", "") + kpi("紧急告警", urgent + " 条", "需优先关注", "is-error");
  }

  function renderRows() {
    const search = document.querySelector("[data-alarm-search]").value.trim().toLowerCase();
    const severity = document.querySelector("[data-alarm-severity]").value;
    const status = document.querySelector("[data-alarm-status]").value;
    const visible = alarms.filter(function (alert) {
      return (!search || [alert.title, alert.siteLabel, alert.asset ? alert.asset.name : ""].some(function (value) { return value.toLowerCase().includes(search); })) && (!severity || alert.severity === severity) && (!status || alert.status === status);
    });
    const totalPages = Math.ceil(visible.length / PAGE_SIZE);
    page = Math.min(page, Math.max(1, totalPages));
    const start = (page - 1) * PAGE_SIZE;
    const currentRows = visible.slice(start, start + PAGE_SIZE);
    document.querySelector("[data-alarm-count]").textContent = visible.length ? "显示 " + (start + 1) + "—" + (start + currentRows.length) + " / " + visible.length + " 条" : "显示 0 / 0 条";
    document.querySelector("[data-alarm-rows]").innerHTML = currentRows.length ? currentRows.map(function (alert, index) {
      return '<tr><td>' + (start + index + 1) + '</td><td>' + escapeHtml(alert.siteLabel) + '</td><td class="monitor-asset-name">' + escapeHtml(alert.title) + '</td><td>' + escapeHtml(alert.asset ? alert.asset.name : "未关联资产") + '</td><td>' + severityTag(alert) + '</td><td>' + escapeHtml(alert.occurredAt) + '</td><td>' + statusTag(alert.status) + '</td><td><button type="button" class="monitor-link" data-alarm-open="' + escapeHtml(alert.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td colspan="8" class="monitor-empty">当前筛选条件下没有告警。可重置筛选查看全省信息。</td></tr>';
    const numbers = Array.from({ length: totalPages }, function (_, index) {
      const number = index + 1;
      return '<button type="button" data-alarm-page="' + number + '"' + (number === page ? ' aria-current="page"' : '') + ' aria-label="第 ' + number + ' 页">' + number + '</button>';
    }).join("");
    document.querySelector("[data-alarm-pagination]").innerHTML = '<span>每页 ' + PAGE_SIZE + ' 条 · 共 ' + visible.length + ' 条</span><div class="alarm-pagination__buttons"><button type="button" data-alarm-page="prev"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>' + numbers + '<button type="button" data-alarm-page="next"' + (page >= totalPages ? ' disabled' : '') + '>下一页</button></div>';
  }

  function resetPageAndRender() {
    page = 1;
    renderRows();
    document.querySelector("[data-alarm-scroll]").scrollTop = 0;
  }

  function detailRow(label, value) { return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'; }

  function openDetail(id, trigger) {
    const alert = alarms.find(function (item) { return item.id === id; });
    if (!alert) return;
    returnFocus = trigger;
    document.querySelector("[data-alarm-detail-site]").textContent = alert.siteLabel;
    document.querySelector("[data-alarm-detail-title]").textContent = alert.title;
    document.querySelector("[data-alarm-detail]").innerHTML =
      '<div class="alarm-drawer__badges">' + severityTag(alert) + statusTag(alert.status) + '</div>' +
      '<section class="alarm-detail-section"><h4>告警信息</h4><dl>' +
        detailRow("告警编号", escapeHtml(alert.id)) +
        detailRow("发生时间", escapeHtml(alert.occurredAt)) +
        detailRow("所属区域", escapeHtml(alert.siteLabel)) +
        detailRow("关联资产", escapeHtml(alert.asset ? alert.asset.name : "未关联资产")) +
        detailRow("设备类型", escapeHtml(alert.asset ? alert.asset.type : "—")) +
        detailRow("告警来源", escapeHtml(alert.source)) +
      '</dl></section>' +
      '<section class="alarm-detail-section"><h4>告警内容</h4><p>' + escapeHtml(alert.description) + '</p><dl>' +
        detailRow("监测指标", escapeHtml(alert.metric)) +
        detailRow("判定条件", escapeHtml(alert.threshold)) +
        detailRow("当前观测", escapeHtml(alert.observed)) +
      '</dl></section>' +
      '<section class="alarm-detail-section"><h4>处置建议</h4><p>' + escapeHtml(alert.suggestion) + '</p></section>';
    document.querySelector("[data-alarm-drawer]").hidden = false;
    document.querySelector('[data-alarm-close="button"]').focus({ preventScroll: true });
  }

  function closeDetail() {
    document.querySelector("[data-alarm-drawer]").hidden = true;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderKpis(); renderRows();
    document.querySelector("[data-alarm-search]").addEventListener("input", resetPageAndRender);
    document.querySelector("[data-alarm-severity]").addEventListener("change", resetPageAndRender);
    document.querySelector("[data-alarm-status]").addEventListener("change", resetPageAndRender);
    document.querySelector("[data-alarm-reset]").addEventListener("click", function () { document.querySelector("[data-alarm-search]").value = ""; document.querySelector("[data-alarm-severity]").value = ""; document.querySelector("[data-alarm-status]").value = ""; resetPageAndRender(); });
    document.querySelector("[data-alarm-pagination]").addEventListener("click", function (event) {
      const button = event.target.closest("[data-alarm-page]");
      if (!button || button.disabled) return;
      const action = button.dataset.alarmPage;
      page = action === "prev" ? page - 1 : (action === "next" ? page + 1 : Number(action));
      renderRows();
      document.querySelector("[data-alarm-scroll]").scrollTop = 0;
      document.querySelector('[data-alarm-page="' + page + '"]').focus({ preventScroll: true });
    });
    document.querySelector("[data-alarm-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-alarm-open]"); if (button) openDetail(button.dataset.alarmOpen, button); });
    document.querySelectorAll("[data-alarm-close]").forEach(function (button) { button.addEventListener("click", closeDetail); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !document.querySelector("[data-alarm-drawer]").hidden) closeDetail(); });
  });
}());
