(function () {
  "use strict";
  const { inventory, escapeHtml } = window.SecurityMonitoringDemo;
  const layers = window.PlatformContentLayers;
  const alarms = inventory.sites.flatMap(function (site, siteIndex) {
    const assets = new Map(inventory.getSiteAssets(site).map(function (asset) { return [asset.templateId, asset]; }));
    return window.PlatformProvinceAlarms.createForSite(site, siteIndex).map(function (alert) {
      return Object.assign({}, alert, { asset: assets.get(alert.assetTemplateId) || null });
    });
  }).sort(function (left, right) { return right.occurredAt.localeCompare(left.occurredAt); });
  let pageSize = 20;
  let page = 1;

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
    const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
    page = Math.min(page, Math.max(1, totalPages));
    const start = (page - 1) * pageSize;
    const currentRows = visible.slice(start, start + pageSize);
    document.querySelector("[data-alarm-count]").textContent = visible.length ? "显示 " + (start + 1) + "—" + (start + currentRows.length) + " / " + visible.length + " 条" : "显示 0 / 0 条";
    document.querySelector("[data-alarm-rows]").innerHTML = currentRows.length ? currentRows.map(function (alert, index) {
      return '<tr><td>' + (start + index + 1) + '</td><td>' + escapeHtml(alert.siteLabel) + '</td><td class="monitor-asset-name">' + escapeHtml(alert.title) + '</td><td>' + escapeHtml(alert.asset ? alert.asset.name : "未关联资产") + '</td><td>' + severityTag(alert) + '</td><td>' + escapeHtml(alert.occurredAt) + '</td><td>' + statusTag(alert.status) + '</td><td><button type="button" class="monitor-link" data-alarm-open="' + escapeHtml(alert.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td colspan="8" class="monitor-empty">当前筛选条件下没有告警。可重置筛选查看全省信息。</td></tr>';
    document.querySelector("[data-alarm-pagination]").innerHTML = '<span>总共 ' + visible.length + ' 条数据</span><button type="button" data-alarm-page="prev" aria-label="上一页"' + (page <= 1 ? ' disabled' : '') + '>‹</button><span aria-current="page">' + page + '</span><button type="button" data-alarm-page="next" aria-label="下一页"' + (page >= totalPages ? ' disabled' : '') + '>›</button><select data-alarm-page-size aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (size === pageSize ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-alarm-jump aria-label="跳至页码" min="1" max="' + totalPages + '" value="' + page + '"> 页</label>';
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
    layers.open(document.querySelector('[data-alarm-drawer]'), { trigger, onClose: closeDetail, focus: document.querySelector('[data-alarm-close="button"]') });
  }

  function closeDetail() {
    layers.close(document.querySelector('[data-alarm-drawer]'));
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
      const replacement = document.querySelector('[data-alarm-page="' + action + '"]');
      if (replacement) replacement.focus({ preventScroll: true });
    });
    const pagination = document.querySelector('[data-alarm-pagination]');
    function changePagination(event) {
      if (event.target.matches('[data-alarm-page-size]')) { pageSize = Number(event.target.value); page = 1; }
      else if (event.target.matches('[data-alarm-jump]')) page = Math.max(1, Math.trunc(Number(event.target.value)) || 1);
      else return;
      const selector = event.target.matches('[data-alarm-page-size]') ? '[data-alarm-page-size]' : '[data-alarm-jump]';
      renderRows(); document.querySelector('[data-alarm-scroll]').scrollTop = 0; pagination.querySelector(selector).focus({ preventScroll: true });
    }
    pagination.addEventListener('change', changePagination);
    pagination.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.matches('[data-alarm-jump]')) { event.preventDefault(); changePagination(event); } });
    document.querySelector("[data-alarm-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-alarm-open]"); if (button) openDetail(button.dataset.alarmOpen, button); });
    document.querySelectorAll("[data-alarm-close]").forEach(function (button) { button.addEventListener("click", closeDetail); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !document.querySelector("[data-alarm-drawer]").hidden) closeDetail(); });
  });
}());
