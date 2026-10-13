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

  function actionIcon(kind) {
    const paths = {
      confirm: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m6 12 4 4 8-8"/>',
      dispose: '<path d="m9 4 6 6-4 4-6-6zM13 8l4-4 3 3-4 4M11 14l8 7M3 21h10"/>',
      detail: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="10.5" cy="10.5" r="4"/><path d="m14 14 4 4"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths[kind] + '</svg>';
  }

  function rowActions(alert) {
    return '<div class="alarm-row-actions">' +
      '<button type="button" data-alarm-confirm="' + escapeHtml(alert.id) + '" title="' + (alert.status === '未确认' ? '告警确认' : '告警已确认') + '" aria-label="告警确认"' + (alert.status !== '未确认' ? ' disabled' : '') + '>' + actionIcon('confirm') + '</button>' +
      '<button type="button" data-alarm-dispose="' + escapeHtml(alert.id) + '" title="' + (alert.status === '未确认' ? '请先确认告警' : alert.status === '处置完成' ? '告警已处置完成' : '告警处置') + '" aria-label="告警处置"' + (alert.status !== '处理中' ? ' disabled' : '') + '>' + actionIcon('dispose') + '</button>' +
      '<button type="button" data-alarm-open="' + escapeHtml(alert.id) + '" title="查看告警详情" aria-label="查看告警详情">' + actionIcon('detail') + '</button></div>';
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
    alarms.forEach(window.PlatformProvinceAlarms.syncAction);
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
      return '<tr data-alarm-id="' + escapeHtml(alert.id) + '"><td>' + (start + index + 1) + '</td><td>' + escapeHtml(alert.siteLabel) + '</td><td class="monitor-asset-name">' + escapeHtml(alert.title) + '</td><td>' + escapeHtml(alert.asset ? alert.asset.name : "未关联资产") + '</td><td>' + severityTag(alert) + '</td><td>' + escapeHtml(alert.occurredAt) + '</td><td>' + statusTag(alert.status) + '</td><td>' + rowActions(alert) + '</td></tr>';
    }).join("") : '<tr><td colspan="8" class="monitor-empty">当前筛选条件下没有告警。可重置筛选查看全省信息。</td></tr>';
    document.querySelector("[data-alarm-pagination]").innerHTML = '<span>总共 ' + visible.length + ' 条数据</span><button type="button" data-alarm-page="prev" aria-label="上一页"' + (page <= 1 ? ' disabled' : '') + '>‹</button><span aria-current="page">' + page + '</span><button type="button" data-alarm-page="next" aria-label="下一页"' + (page >= totalPages ? ' disabled' : '') + '>›</button><select data-alarm-page-size aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (size === pageSize ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-alarm-jump aria-label="跳至页码" min="1" max="' + totalPages + '" value="' + page + '"> 页</label>';
  }

  function resetPageAndRender() {
    page = 1;
    renderRows();
    document.querySelector("[data-alarm-scroll]").scrollTop = 0;
  }

  function detailRow(label, value) { return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'; }

  function commitAction(alert, status, note, modal) {
    if (!window.PlatformProvinceAlarms.updateStatus(alert, status, note)) return;
    layers.close(modal, false);
    modal.remove();
    renderKpis();
    renderRows();
    const replacement = Array.from(document.querySelectorAll('[data-alarm-open]')).find(button => button.dataset.alarmOpen === alert.id);
    (replacement || document.querySelector('[data-alarm-search]')).focus({ preventScroll: true });
  }

  function openConfirmation(id, trigger) {
    const alert = alarms.find(item => item.id === id);
    if (!alert || alert.status !== '未确认') return;
    const modal = layers.showDetail('告警确认', '<p>确认“' + escapeHtml(alert.title) + '”后，可进行告警处置。</p><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="button" class="button-primary" data-action-submit>确认告警</button></div>', trigger);
    modal.dataset.alarmAction = 'confirm';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    modal.querySelector('[data-action-submit]').addEventListener('click', () => { if (alert.status === '未确认') commitAction(alert, '处理中', '', modal); });
  }

  function openDisposition(id, trigger) {
    const alert = alarms.find(item => item.id === id);
    if (!alert || alert.status !== '处理中') return;
    const modal = layers.showDetail('告警处置', '<p>' + escapeHtml(alert.siteLabel + ' · ' + alert.title) + '</p><form class="alarm-action-form"><label>处置状态<select name="status"><option value="处理中">继续处理</option><option value="处置完成">处置完成</option></select></label><label>处置说明<textarea name="note" rows="4" required placeholder="填写核查情况、处理措施或完成结果"></textarea><span class="alarm-action-error" role="alert" data-action-error></span></label><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="submit" class="button-primary">保存处置</button></div></form>', trigger);
    modal.dataset.alarmAction = 'dispose';
    const form = modal.querySelector('form');
    form.elements.note.value = alert.disposition || '';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const note = form.elements.note.value.trim();
      if (!note) { modal.querySelector('[data-action-error]').textContent = '请填写处置说明。'; form.elements.note.focus(); return; }
      if (alert.status !== '处理中') return;
      commitAction(alert, form.elements.status.value, note, modal);
    });
  }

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
      '<section class="alarm-detail-section"><h4>处置建议</h4><p>' + escapeHtml(alert.suggestion) + '</p>' + (alert.disposition ? '<h4>处置记录</h4><p>' + escapeHtml(alert.disposition) + '</p>' : '') + '</section>';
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
    document.querySelector("[data-alarm-rows]").addEventListener("click", function (event) {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.hasAttribute('data-alarm-confirm')) openConfirmation(button.dataset.alarmConfirm, button);
      else if (button.hasAttribute('data-alarm-dispose')) openDisposition(button.dataset.alarmDispose, button);
      else if (button.hasAttribute('data-alarm-open')) openDetail(button.dataset.alarmOpen, button);
    });
    document.querySelectorAll("[data-alarm-close]").forEach(function (button) { button.addEventListener("click", closeDetail); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !document.querySelector("[data-alarm-drawer]").hidden) closeDetail(); });
    window.addEventListener('storage', () => { alarms.forEach(window.PlatformProvinceAlarms.syncAction); renderKpis(); renderRows(); });
  });
}());
