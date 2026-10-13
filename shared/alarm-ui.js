/* Common in-page alarm lists and workflows. All views use the same alarm ID. */
(function () {
  'use strict';
  const model = window.PlatformProvinceAlarms;
  const layers = window.PlatformContentLayers;
  const esc = value => String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  const initialized = new WeakSet();
  function detailLayer(title, html, trigger) {
    const dialog = trigger?.closest('[role="dialog"]');
    const parent = dialog?.closest('.content-layer, [data-asset-portrait-modal], [data-space-portrait-modal], [data-operation-modal]');
    const drawer = parent?.classList.contains('content-layer--drawer') || parent?.dataset.presentation === 'drawer';
    if (dialog && !drawer) return layers.openInline(title, html, trigger);
    const layer = layers.showDetail(title, html, trigger);
    if (layer.closest('[inert]')) {
      document.getElementById('prototype-canvas').appendChild(layer);
      layers.open(layer);
      layer.querySelector('button')?.focus({ preventScroll: true });
    }
    return layer;
  }
  function categoryOptions(value) { return '<option value="">全部类别</option>' + model.categories.map(item => '<option value="' + item.code + '"' + (value === item.code ? ' selected' : '') + '>' + item.label + '</option>').join(''); }
  function tag(value, kind) {
    const css = kind === 'severity' ? { 紧急: 'danger', 重要: 'warning', 一般: 'info', 告知: 'success' }[value] : { 未确认: 'warning', 处理中: 'info', 处置完成: 'success' }[value];
    return '<span class="status-tag status-tag--' + (css || 'info') + '">' + esc(value) + '</span>';
  }
  function icon(action) {
    const paths = { confirm: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m6 12 4 4 8-8"/>', dispose: '<path d="m9 4 6 6-4 4-6-6zM13 8l4-4 3 3-4 4M11 14l8 7M3 21h10"/>', detail: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="10.5" cy="10.5" r="4"/><path d="m14 14 4 4"/>' };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths[action] + '</svg>';
  }
  function rowActions(alert) {
    return '<div class="alarm-row-actions unified-alert-actions">' + ['confirm', 'dispose', 'detail'].map(action => {
      const label = { confirm: '告警确认', dispose: '告警处置', detail: '查看告警详情' }[action];
      const disabled = action === 'confirm' ? alert.status !== '未确认' : action === 'dispose' ? alert.status !== '处理中' : false;
      const alias = action === 'detail' ? 'open' : action;
      const portraitAlias = action === 'detail' ? 'query' : action;
      return '<button type="button" data-unified-alert-action="' + action + '" data-alert-id="' + esc(alert.id) + '" data-alarm-' + alias + '="' + esc(alert.id) + '" data-portrait-alert-' + portraitAlias + '="' + esc(alert.id) + '" title="' + (action === 'dispose' && alert.status === '未确认' ? '请先确认告警' : label) + '" aria-label="' + label + '"' + (disabled ? ' disabled' : '') + '>' + icon(action) + '</button>';
    }).join('') + '</div>';
  }
  function detailMarkup(alert) {
    const row = (label, value) => '<div><dt>' + label + '</dt><dd>' + esc(value == null || value === '' ? '未取得' : value) + '</dd></div>';
    return '<div class="unified-alarm-detail"><div class="alarm-drawer__badges"><span class="status-tag status-tag--info">' + esc(alert.categoryLabel) + '</span>' + tag(alert.severity, 'severity') + tag(alert.status) + '</div><div class="unified-alarm-detail-grid">' +
      '<section class="alarm-detail-section"><h4>告警信息</h4><dl>' + row('告警编号', alert.id) + row('告警类别', alert.categoryLabel) + row('来源功能', alert.sourceFunction) + row('规则编号', alert.ruleId) + row('所属区域', alert.siteLabel) + row('关联对象', alert.targetName) + row('对象类型', { asset: '资产', domain: '安全域', boundary: '安全边界', path: '访问路径' }[alert.targetKind]) + row('开始时间', alert.occurredAt) + row('最近发现', alert.lastOccurredAt) + row('发现次数', String(alert.occurrenceCount)) + row('来源记录', alert.source) + '</dl></section>' +
      '<section class="alarm-detail-section"><h4>判定证据</h4><p>' + esc(alert.description) + '</p><dl>' + row('监测指标', alert.metric) + row('判定条件', alert.threshold) + row('当前观测', alert.observed) + (alert.qualification ? row('适用性确认', alert.qualification) : '') + '</dl></section>' +
      '<section class="alarm-detail-section"><h4>处置建议</h4><p>' + esc(alert.suggestion) + '</p><h4>处置记录</h4><p>' + esc(alert.disposition || '暂无处置记录') + '</p></section></div><div class="alarm-action-footer">' + rowActions(alert) + '</div></div>';
  }
  function getAlert(value) { return typeof value === 'string' ? model.get(value) : value && model.get(value.id); }
  function openDetail(value, trigger, options) {
    let alert = getAlert(value); if (!alert) return;
    const existing = options?.layer;
    const layer = existing || detailLayer(alert.title, detailMarkup(alert), trigger);
    layer.dataset.unifiedAlarmDetail = alert.id;
    function render() {
      alert = model.get(layer.dataset.unifiedAlarmDetail); if (!alert) return;
      const body = existing ? layer.querySelector('[data-alarm-detail]') : layer.querySelector('.content-dialog__body');
      body.innerHTML = detailMarkup(alert);
      if (existing) { layer.querySelector('[data-alarm-detail-title]').textContent = alert.title; layer.querySelector('[data-alarm-detail-site]').textContent = alert.siteLabel; }
    }
    render();
    if (existing) layers.open(layer, { trigger, onClose: () => layers.close(layer), focus: layer.querySelector('[data-alarm-close="button"]') });
    const listener = () => { if (!layer.isConnected || layer.hidden) { window.removeEventListener('platform-alarms-changed', listener); return; } render(); };
    window.addEventListener('platform-alarms-changed', listener);
    return layer;
  }
  function focusAfter(trigger, ids) {
    if (trigger?.isConnected && !trigger.disabled && !trigger.closest('[hidden], [inert]')) { trigger.focus({ preventScroll: true }); return; }
    const button = Array.from(document.querySelectorAll('[data-unified-alert-action="detail"]')).find(node => ids.includes(node.dataset.alertId) && !node.closest('[hidden], [inert]'));
    (button || document.querySelector('[data-alarm-search]'))?.focus({ preventScroll: true });
  }
  function openConfirm(values, trigger) {
    const ids = (Array.isArray(values) ? values : [values]).map(value => getAlert(value)).filter(alert => alert?.status === '未确认').map(alert => alert.id);
    if (!ids.length) return;
    const title = ids.length === 1 ? model.get(ids[0]).title : '所选 ' + ids.length + ' 条告警';
    const modal = detailLayer('告警确认', '<p>确认“' + esc(title) + '”后，可进行告警处置。</p><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="button" class="button-primary" data-action-submit>确认告警</button></div>', trigger);
    modal.dataset.alarmAction = 'confirm';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    modal.querySelector('[data-action-submit]').addEventListener('click', () => {
      ids.forEach(id => { const alert = model.get(id); if (alert?.status === '未确认') model.updateStatus(alert, '处理中'); });
      layers.close(modal, false); modal.remove(); focusAfter(trigger, ids);
    });
    return modal;
  }
  function openDisposition(values, trigger) {
    const alerts = (Array.isArray(values) ? values : [values]).map(getAlert).filter(Boolean);
    if (!alerts.length || alerts.some(alert => alert.status !== '处理中')) return;
    const ids = alerts.map(alert => alert.id);
    const modal = detailLayer('告警处置', '<p>' + esc(alerts.length === 1 ? alerts[0].siteLabel + ' · ' + alerts[0].title : '所选 ' + alerts.length + ' 条告警') + '</p><form class="alarm-action-form"><label>处置状态<select name="status"><option value="处理中">继续处理</option><option value="处置完成">处置完成</option></select></label><label>处置说明<textarea name="note" rows="4" required placeholder="填写核查情况、处理措施或完成结果"></textarea><span class="alarm-action-error" role="alert" data-action-error></span></label><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="submit" class="button-primary">保存处置</button></div></form>', trigger);
    modal.dataset.alarmAction = 'dispose';
    const form = modal.querySelector('form'); form.elements.note.value = alerts.length === 1 ? alerts[0].disposition || '' : '';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    form.addEventListener('submit', event => {
      event.preventDefault(); const note = form.elements.note.value.trim();
      if (!note) { modal.querySelector('[data-action-error]').textContent = '请填写处置说明。'; form.elements.note.focus(); return; }
      if (ids.some(id => model.get(id)?.status !== '处理中')) return;
      ids.forEach(id => model.updateStatus(model.get(id), form.elements.status.value, note));
      layers.close(modal, false); modal.remove(); focusAfter(trigger, ids);
    });
    return modal;
  }
  function viewMarkup(query) {
    return '<section class="unified-alarm-view" data-unified-alarm-view data-site-id="' + esc(query.siteId || '') + '" data-asset-id="' + esc(query.assetId || '') + '" data-related-domain="' + esc(query.relatedDomain || '') + '" data-selected-id="' + esc(query.selectedId || '') + '"><div class="unified-alarm-summary" data-unified-summary></div><div class="unified-alarm-filters"><label>告警类别 <select data-unified-category>' + categoryOptions('') + '</select></label><label>告警名称 <input type="search" data-unified-search placeholder="搜索名称或编号"></label><button type="button" class="button-secondary" data-unified-reset>重置</button><button type="button" class="button-secondary" data-unified-confirm disabled>批量确认</button><button type="button" class="button-secondary" data-unified-dispose disabled>批量处置</button></div><div class="monitor-table-scroll unified-alarm-table-wrap"><table class="monitor-table unified-alarm-table" data-business-table="router-alerts"><thead><tr><th>选择</th><th>序号</th><th>告警类别</th><th>告警名称</th><th>关联对象</th><th>最近发现</th><th>处置状态</th><th>操作</th></tr></thead><tbody data-unified-rows></tbody></table></div><div class="unified-related-issues" data-unified-related></div></section>';
  }
  function initViews(container) {
    container.querySelectorAll('[data-unified-alarm-view]').forEach(root => {
      if (initialized.has(root)) return; initialized.add(root);
      const selected = new Set();
      const query = { siteId: root.dataset.siteId, assetId: root.dataset.assetId };
      const table = root.querySelector('table');
      const category = root.querySelector('[data-unified-category]'), search = root.querySelector('[data-unified-search]');
      const pager = layers.paginate(table);
      function update(reset) {
        const all = model.list(query), keyword = search.value.trim().toLowerCase();
        const visible = all.filter(alert => (!category.value || alert.categoryCode === category.value) && (!keyword || [alert.id, alert.title, alert.targetName].join(' ').toLowerCase().includes(keyword)));
        root.querySelector('[data-unified-summary]').innerHTML = ['告警总数', '未确认', '处理中', '处置完成'].map((label, index) => '<div><span>' + label + '</span><strong>' + (index ? all.filter(alert => alert.status === label).length : all.length) + '</strong></div>').join('');
        root.querySelector('[data-unified-rows]').innerHTML = visible.map((alert, index) => '<tr data-portrait-alert-row="' + esc(alert.id) + '" class="' + (alert.id === root.dataset.selectedId ? 'is-selected-alert' : '') + '"><td><input type="checkbox" data-unified-select="' + esc(alert.id) + '" aria-label="选择告警 ' + esc(alert.id) + '"' + (selected.has(alert.id) ? ' checked' : '') + '></td><td>' + (index + 1) + '</td><td>' + esc(alert.categoryLabel) + '</td><td><strong>' + esc(alert.title) + '</strong><br>' + tag(alert.severity, 'severity') + '</td><td>' + esc(alert.targetName) + '</td><td>' + esc(alert.lastOccurredAt) + '</td><td>' + tag(alert.status) + '</td><td>' + rowActions(alert) + '</td></tr>').join('') || '<tr><td colspan="8" class="monitor-empty">当前筛选条件下没有关联告警。</td></tr>';
        pager.update(reset);
        const picked = all.filter(alert => selected.has(alert.id));
        root.querySelector('[data-unified-confirm]').disabled = !picked.some(alert => alert.status === '未确认');
        root.querySelector('[data-unified-dispose]').disabled = !picked.length || picked.some(alert => alert.status !== '处理中');
        const related = query.assetId && root.dataset.relatedDomain ? model.relatedDomainIssues(query.siteId, root.dataset.relatedDomain).filter(alert => !alert.assetIds.includes(query.assetId)) : [];
        root.querySelector('[data-unified-related]').innerHTML = related.length ? '<h4>所属域架构问题 <small>按所属域关联，未计入资产直接关联告警数量</small></h4>' + related.map(alert => '<button type="button" data-unified-alert-action="detail" data-alert-id="' + esc(alert.id) + '"><strong>' + esc(alert.title) + '</strong><span>' + esc(alert.targetName) + '</span></button>').join('') : '';
      }
      root.addEventListener('change', event => {
        if (event.target.matches('[data-unified-category]')) update(true);
        if (event.target.matches('[data-unified-select]')) { event.target.checked ? selected.add(event.target.dataset.unifiedSelect) : selected.delete(event.target.dataset.unifiedSelect); update(false); }
      });
      search.addEventListener('input', () => update(true));
      root.querySelector('[data-unified-reset]').addEventListener('click', () => { category.value = ''; search.value = ''; selected.clear(); update(true); });
      root.querySelector('[data-unified-confirm]').addEventListener('click', event => openConfirm(Array.from(selected), event.currentTarget));
      root.querySelector('[data-unified-dispose]').addEventListener('click', event => openDisposition(Array.from(selected), event.currentTarget));
      const listener = () => { if (!root.isConnected) { window.removeEventListener('platform-alarms-changed', listener); return; } update(false); };
      window.addEventListener('platform-alarms-changed', listener); update(true);
    });
  }
  function openList(query, trigger) { const layer = detailLayer(query.assetId ? '资产关联告警' : '区域关联告警', viewMarkup(query), trigger); initViews(layer); return layer; }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-unified-alert-action]');
    if (!button || button.disabled) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const id = button.dataset.alertId;
    if (button.dataset.unifiedAlertAction === 'confirm') openConfirm(id, button);
    else if (button.dataset.unifiedAlertAction === 'dispose') openDisposition(id, button);
    else openDetail(id, button, document.body.dataset.pageId === 'security-overview.alarm-monitoring' && !button.closest('.content-layer') ? { layer: document.querySelector('[data-alarm-drawer]') } : undefined);
  });
  window.PlatformAlarmUI = Object.freeze({ categoryOptions, tag, rowActions, detailMarkup, openDetail, openConfirm, openDisposition, viewMarkup, initViews, openList });
}());
