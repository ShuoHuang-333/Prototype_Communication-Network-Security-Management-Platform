/* Common in-page alarm lists and workflows. All views use the same alarm ID. */
(function () {
  'use strict';
  const model = window.PlatformProvinceAlarms;
  const layers = window.PlatformContentLayers;
  const esc = value => String(value ?? '—').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  const initialized = new WeakSet();
  // A portrait can supply its own scoped records without adding them to province totals.
  const scopedSources = new Map();
  function updateStatus(alert, status, note) { return (scopedSources.get(alert?.id) || model).updateStatus(alert, status, note); }
  function updateReason(alert, code, note) { return (scopedSources.get(alert?.id) || model).updateReason(alert, code, note); }
  const alarmColumns = [
    ['', 44], ['序号', 60], ['开始时间', 210], ['最新时间', 210],
    ['告警名称', 200], ['告警类型', 180], ['描述', 300], ['告警等级', 170],
    ['发起资产', 170], ['受影响资产', 170], ['上报设备', 170], ['采集设备', 170],
    ['区域', 160], ['安全区', 170], ['处置状态', 170], ['操作', 150]
  ];
  const headerFields = [
    { key: 'occurredAt', label: '开始时间', column: 2, kind: 'date' },
    { key: 'lastOccurredAt', label: '最新时间', column: 3, kind: 'date' },
    { key: 'title', label: '告警名称', column: 4, kind: 'enum' },
    { key: 'categoryLabel', label: '告警类型', column: 5, kind: 'enum' },
    { key: 'description', label: '描述', column: 6, kind: 'text' },
    { key: 'severity', label: '告警等级', column: 7, kind: 'enum' },
    { key: 'initiatingAsset', label: '发起资产', column: 8, kind: 'text' },
    { key: 'affectedAsset', label: '受影响资产', column: 9, kind: 'text' },
    {key:'reportingDevice',label:'上报设备',column:10,kind:'enum'},
    {key:'collectingDevice',label:'采集设备',column:11,kind:'enum'},
    {key:'siteLabel',label:'区域',column:12,kind:'enum'},
    {key:'securityZone',label:'安全区',column:13,kind:'enum'},
    {key:'status',label:'处置状态',column:14,kind:'enum'}
  ];
  let viewSerial = 0;
  function controlIcon(kind) {
    const paths = {
      date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m4 0h2M7 18h2"/>',
      sort: '<path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/>',
      enum: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
      text: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      refresh: '<path d="M20 7v5h-5M4 17v-5h5M5.4 7a8 8 0 0 1 13.2-2L20 7M4 17l1.4 2A8 8 0 0 0 18.6 17"/>',
      reset: '<path d="M4 10a8 8 0 1 1 1.7 8M4 4v6h6M12 8v5l3 2"/>',
      filter: '<path d="M3 5h18M6 12h12M9 19h6"/><circle cx="8" cy="5" r="2"/><circle cx="16" cy="12" r="2"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths[kind] + '</svg>';
  }
  function timestamp(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(String(value || '').trim());
    if (!match) return null;
    const parts = match.slice(1).map(part => Number(part || 0));
    const [year, month, date, hour, minute, second] = parts;
    const result = Date.UTC(year, month - 1, date, hour, minute, second), parsed = new Date(result);
    return month >= 1 && month <= 12 && date >= 1 && hour <= 23 && minute <= 59 && second <= 59 && parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === date ? result : null;
  }
  const fieldText = value => value == null || value === '' ? '未取得' : String(value);
  function fieldValue(alert, key, resolveAsset, searchable) {
    if (['reportingDevice','collectingDevice'].includes(key)) return assetValue(alert[key],resolveAsset);
    if (key !== 'initiatingAsset' && key !== 'affectedAsset') return fieldText(alert[key]);
    const value = key === 'initiatingAsset' ? alert.initiatingAsset || alert.sourceAsset : alert.affectedAsset || alert.asset;
    if (!searchable || typeof value !== 'object' || !value) return assetValue(value, resolveAsset);
    const asset = resolveAsset?.(value.id) || value;
    return [assetValue(value, resolveAsset), asset.id, asset.name, asset.managementIp, asset.ip, asset.networkInfo?.managementIp].filter(Boolean).join(' ');
  }
  function assetValue(value, resolveAsset) {
    if (!value) return '未取得';
    if (typeof value === 'string') return value;
    const asset = resolveAsset?.(value.id) || value;
    return asset.networkInfo?.managementIp || asset.managementIp || asset.ip || asset.name || '未取得';
  }
  function alarmCells(alert, resolveAsset) {
    // Asset roles are independent. A related boundary is not evidence of which
    // device reported or collected an alarm; a security domain is not a zone.
    const values = [alert.occurredAt, alert.lastOccurredAt, alert.title, alert.categoryLabel,
      alert.description, null,
      assetValue(alert.initiatingAsset || alert.sourceAsset, resolveAsset),
      assetValue(alert.affectedAsset || alert.asset, resolveAsset),
      assetValue(alert.reportingDevice, resolveAsset), assetValue(alert.collectingDevice, resolveAsset),
      alert.siteLabel, alert.securityZone];
    return values.map((value, index) => '<td>' + (index === 5 ? tag(alert.severity, 'severity') : esc(value == null || value === '' ? '未取得' : value)) + '</td>').join('') +
      '<td>' + tag(alert.status) + '</td><td>' + rowActions(alert) + '</td>';
  }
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
    const css = kind === 'severity' ? { 紧急: 'danger', 重要: 'warning', 一般: 'info', 告知: 'success', 紧急告警:'danger', 主要告警:'warning', 次要告警:'purple', 提示告警:'info', 未确定告警:'neutral', 清除告警:'success' }[value] : { 未确认: 'warning', 处置中: 'info', 处置完成: 'success' }[value];
    return '<span class="status-tag status-tag--' + (css || 'info') + '">' + esc(value) + '</span>';
  }
  function icon(action) {
    const paths = { confirm: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m6 12 4 4 8-8"/>', dispose: '<path d="m9 4 6 6-4 4-6-6zM13 8l4-4 3 3-4 4M11 14l8 7M3 21h10"/>', detail: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="10.5" cy="10.5" r="4"/><path d="m14 14 4 4"/>' };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths[action] + '</svg>';
  }
  function rowActions(alert) {
    return '<div class="alarm-row-actions unified-alert-actions">' + ['confirm', 'dispose', 'detail'].map(action => {
      const label = { confirm: '告警确认', dispose: '告警处置', detail: '查看告警详情' }[action];
      const disabled = action === 'confirm' ? alert.status !== '未确认' : action === 'dispose' ? alert.status !== '处置中' : false;
      const alias = action === 'detail' ? 'open' : action;
      const portraitAlias = action === 'detail' ? 'query' : action;
      return '<button type="button" data-unified-alert-action="' + action + '" data-alert-id="' + esc(alert.id) + '" data-alarm-' + alias + '="' + esc(alert.id) + '" data-portrait-alert-' + portraitAlias + '="' + esc(alert.id) + '" title="' + (action === 'dispose' && alert.status === '未确认' ? '请先确认告警' : label) + '" aria-label="' + label + '"' + (disabled ? ' disabled' : '') + '>' + icon(action) + '</button>';
    }).join('') + '</div>';
  }
  const reasonEditors = new WeakSet();
  function reasonMarkup(alert) {
    return '<form class="alarm-reason-form" data-alarm-reason-form><label><span class="alarm-field-label">告警原因</span><select name="reasonCode" aria-label="告警原因">' + model.reasonDictionary.map(item => '<option value="' + item.code + '"' + (item.code === model.normalizeReason(alert.reasonCode) ? ' selected' : '') + '>' + item.code + ' · ' + esc(item.name) + '</option>').join('') + '</select></label><details class="alarm-reason-note"' + (alert.reasonNote ? ' open' : '') + '><summary>' + detailIcon('note') + '备注</summary><label>原因备注<textarea name="reasonNote" rows="3" maxlength="1000" placeholder="填写原因的补充说明">' + esc(alert.reasonNote || '') + '</textarea></label></details><div class="alarm-reason-footer"><span data-alarm-reason-feedback role="status"></span><button type="submit" class="button-secondary">保存原因</button></div></form>';
  }
  function bindReasonEditor(root, resolveAlert) {
    if (reasonEditors.has(root)) return; reasonEditors.add(root);
    root.addEventListener('submit', event => {
      const form = event.target.closest('[data-alarm-reason-form]'); if (!form) return;
      event.preventDefault();
      const code = form.elements.reasonCode.value, note = form.elements.reasonNote.value;
      const saved = updateReason(resolveAlert(), code, note);
      const feedback = root.querySelector('[data-alarm-reason-feedback]');
      if (feedback) feedback.textContent = saved ? '已保存' : '请选择字典内的告警原因。';
      root.querySelector('[name="reasonCode"]')?.focus({ preventScroll: true });
    });
  }
  const detailRow = (label, value) => '<div><dt>' + label + '</dt><dd>' + esc(fieldText(value)) + '</dd></div>';
  function relatedAssets(alert) {
    const found = new Map();
    function add(asset, role) {
      if (!asset) return;
      const value = typeof asset === 'string' ? { name: asset } : asset;
      const key = value.id || value.name;
      if (!key) return;
      if (!found.has(key)) found.set(key, { asset: value, roles: [] });
      if (!found.get(key).roles.includes(role)) found.get(key).roles.push(role);
    }
    add(alert.initiatingAsset || alert.sourceAsset, '发起资产');
    add(alert.affectedAsset || alert.asset, '受影响资产');
    add(alert.attackEvent?.boundary, '边界观测点');
    const site = window.PlatformSiteInventory?.sites.find(item => item.id === alert.siteId);
    const assets = site ? window.PlatformSiteInventory.getSiteAssets(site) : [];
    (alert.assetIds || []).forEach(id => { if (!found.has(id)) add(assets.find(asset => asset.id === id), '关联资产'); });
    return Array.from(found.values());
  }
  function timelineMarkup(alert) {
    const entries = [];
    const add = (at, title, note) => { if (timestamp(at) != null) entries.push({ at, title, note }); };
    add(alert.occurredAt, '告警开始', alert.sourceFunction);
    if (alert.lastOccurredAt !== alert.occurredAt) add(alert.lastOccurredAt, '最新发生', alert.observed);
    const history = alert.actionHistory || [];
    if (!history.some(item => item.type === 'confirm')) add(alert.confirmedAt, '确认告警', '处置中');
    if (!history.some(item => item.type === 'dispose')) add(alert.disposedAt, '处置完成', alert.disposition);
    if (!history.some(item => item.type === 'reason')) add(alert.reasonUpdatedAt, '调整告警原因', alert.reasonLabel);
    history.forEach(item => add(item.at, { confirm: '确认告警', dispose: item.status === '处置完成' ? '处置完成' : '保存处置', reason: '调整告警原因' }[item.type] || '告警操作', item.type === 'reason' ? model.reasonDictionary.find(reason => reason.code === item.reasonCode)?.name + (item.note ? '；' + item.note : '') : item.note || item.status));
    // Timestamp parsing is only used for order; ISO operation times retain their zone.
    const timeValue = value => /(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? Date.parse(value) : Date.parse(value.replace(' ', 'T') + '+08:00');
    const display = value => /(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? new Date(value).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }) : value;
    entries.sort((left, right) => timeValue(left.at) - timeValue(right.at));
    return entries.length ? '<ol class="alarm-event-timeline">' + entries.map(item => '<li><time>' + esc(display(item.at)) + '</time><strong>' + esc(item.title) + '</strong>' + (item.note ? '<p>' + esc(item.note) + '</p>' : '') + '</li>').join('') + '</ol>' : '<div class="alarm-detail-empty">暂无事件时序</div>';
  }
  function processMarkup(alert, editing) {
    const stage = ['未确认', '处置中', '处置完成'].indexOf(alert.status);
    return '<div class="alarm-process-steps" aria-label="当前处置状态：' + esc(alert.status) + '">' + ['未确认', '处置中', '处置完成'].map((label, index) => '<div class="' + (index === stage ? 'is-current' : index < stage ? 'is-done' : '') + '"' + (index === stage ? ' aria-current="step"' : '') + '><i aria-hidden="true">' + (index < stage ? '✓' : index + 1) + '</i><span>' + label + '</span></div>').join('') + '</div><div class="alarm-process-action">' + (stage === 0 ? '<button type="button" class="button-primary" data-alarm-detail-confirm>确认告警</button>' : stage === 1 ? '<button type="button" class="button-primary" data-alarm-detail-dispose' + (editing ? ' hidden' : '') + '>告警处置</button>' : '<span class="status-tag status-tag--success">流程已完成</span>') + '</div><form class="alarm-action-form alarm-inline-disposition" data-alarm-detail-form' + (editing && stage === 1 ? '' : ' hidden') + '><label>处置状态<select name="status"><option value="处置中">继续处置</option><option value="处置完成">处置完成</option></select></label><label>处置说明<textarea name="note" rows="3" required placeholder="填写核查情况、处理措施或完成结果">' + esc(alert.disposition || '') + '</textarea></label><span class="alarm-action-error" data-action-error role="alert"></span><div class="alarm-action-footer"><button type="button" class="button-secondary" data-alarm-detail-cancel>取消</button><button type="submit" class="button-primary">保存处置</button></div></form>';
  }
  function detailIcon(kind) {
    const paths = {
      location: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      reason: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h3"/>',
      assets: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01M15 6.5h3M15 17.5h3"/>',
      flow: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9"/>',
      target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8m-4 0h4v4"/>',
      reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>',
      expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6"/>',
      collapse: '<path d="M3 9h6V3m6 0v6h6M9 21v-6H3m12 6v-6h6M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6"/>',
      note: '<path d="m15 4 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14z"/>',
      behavior: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="17" r="4"/><path d="m21 20 2 2"/>',
      advice: '<path d="m9 4 6 6-4 4-6-6zM13 8l4-4 3 3-4 4M11 14l8 7M3 21h10"/>'
    };
    return '<svg class="alarm-detail-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (paths[kind] || paths.target) + '</svg>';
  }
  function emptyAnalysisMarkup(title) {
    return '<div class="alarm-analysis-empty" role="status"><svg class="alarm-empty-illustration" viewBox="0 0 120 100" aria-hidden="true" focusable="false"><ellipse class="alarm-empty-shadow" cx="60" cy="86" rx="43" ry="7"/><circle class="alarm-empty-halo" cx="60" cy="46" r="37"/><path class="alarm-empty-paper" d="M42 17h28l10 10v38H42z"/><path class="alarm-empty-fold" d="M70 17v10h10M49 37h23M49 45h23M49 53h15"/><path class="alarm-empty-box" d="m25 56 35 8 35-8-6 29H31z"/><path class="alarm-empty-flap" d="m25 56 11-10 24 8 24-8 11 10-35 9z"/><path class="alarm-empty-box-line" d="M60 65v20M44 75l9 2"/><path class="alarm-empty-spark" d="m19 30 4 4m-7 6h6m76-11-4 4m9 9h-6"/></svg><strong>' + title + '</strong></div>';
  }
  function assetAnalysisMarkup() {
    // No alarm-to-behavior analysis has been supplied. Dashes denote unknown
    // counts and never derive suspicious behavior or rule totals from alarms.
    return '<div class="alarm-analysis-summary" data-alarm-analysis-summary>' + detailIcon('target') + '<p>从空间行为中，发现 <strong>—</strong> 类 <strong>—</strong> 条可疑行为，通过 <strong>—</strong> 项告警规则关联聚合，生成当前安全事件。</p></div><div class="alarm-analysis-workspace"><div class="alarm-analysis-categories"><h4 data-alarm-suspicious-count>' + detailIcon('target') + '可疑行为 <span>（—）</span></h4><h4 data-alarm-event-count>' + detailIcon('target') + '安全事件 <span>（—）</span></h4></div>' + emptyAnalysisMarkup('无告警分析数据') + '</div>';
  }
  function detailMarkup(alert, state = {}) {
    const assets = relatedAssets(alert), tab = state.tab || 'assets', sidebar = state.sidebar || 'timeline';
    const prefix = 'alarm-detail-' + (state.id ||= ++viewSerial) + '-';
    const assetItems = assets.map(({ asset, roles }) => {
      const ip = asset.networkInfo?.managementIp || asset.managementIp || asset.ip;
      return '<article class="alarm-related-asset"><span class="alarm-asset-symbol">' + detailIcon('assets') + '</span><div><strong>' + esc(asset.name || asset.id) + '</strong><span class="alarm-related-role">' + esc(roles.join('、')) + '</span><small>' + esc(ip ? 'IP：' + ip : asset.type ? '资产类型：' + asset.type : '资产标识：' + fieldText(asset.id)) + '</small></div></article>';
    }).join('');
    const mainTabs = [['assets', '资产分析'], ['behaviors', '告警行为']].map(([key, label]) => '<button type="button" role="tab" id="' + prefix + key + '-tab" aria-controls="' + prefix + key + '" data-alarm-detail-tab="' + key + '" aria-selected="' + (key === tab) + '" tabindex="' + (key === tab ? '0' : '-1') + '">' + label + '</button>').join('');
    const sidebarTabs = [['timeline', '事件时序'], ['advice', '处置建议和手段']].map(([key, label]) => '<button type="button" role="tab" id="' + prefix + key + '-tab" aria-controls="' + prefix + key + '" data-alarm-detail-sidebar="' + key + '" aria-selected="' + (key === sidebar) + '" tabindex="' + (key === sidebar ? '0' : '-1') + '">' + label + '</button>').join('');
    const expandedLabel = state.expanded ? '还原分析区域' : '展开分析区域';
    return '<div class="unified-alarm-detail' + (state.expanded ? ' is-analysis-expanded' : '') + '" data-alarm-detail-view><div class="alarm-detail-topline"><div class="alarm-detail-location">' + detailIcon('location') + '<span>' + esc(alert.siteLabel) + '</span><span class="alarm-detail-source">' + esc(fieldText(alert.sourceFunction)) + '</span></div><span class="alarm-detail-reference">告警编号 <strong>' + esc(alert.id) + '</strong></span><div class="alarm-push-control"><span>推送开关</span><button type="button" role="switch" aria-checked="false" aria-label="告警推送暂不可用" disabled><i></i></button><small>暂不可用</small></div></div><div class="alarm-detail-overview">' +
      '<section class="alarm-detail-section alarm-summary-section"><div class="alarm-drawer__badges"><span class="status-tag status-tag--info">' + esc(alert.categoryLabel) + '</span>' + tag(alert.severity, 'severity') + tag(alert.status) + '</div><h4>' + esc(alert.title) + '</h4><p>' + esc(fieldText(alert.description)) + '</p><dl>' + detailRow('开始时间', alert.occurredAt) + detailRow('最新时间', alert.lastOccurredAt) + '</dl></section>' +
      '<section class="alarm-detail-section alarm-reason-section"><h4>' + detailIcon('reason') + '告警原因</h4>' + reasonMarkup(alert) + '</section><section class="alarm-detail-section alarm-related-section"><h4>' + detailIcon('assets') + '相关资产 <small>' + assets.length + '</small></h4><div class="alarm-related-assets">' + (assetItems || '<div class="alarm-detail-empty">暂无相关资产</div>') + '</div></section><section class="alarm-detail-section alarm-process-section"><h4>' + detailIcon('flow') + '处置流程</h4>' + processMarkup(alert, state.editing) + '</section></div>' +
      '<div class="alarm-detail-analysis"><section class="alarm-analysis-main"><header class="alarm-analysis-header"><div class="alarm-detail-tabs" role="tablist" aria-label="告警分析">' + mainTabs + '</div><div class="alarm-analysis-tools"><button type="button" data-alarm-analysis-reset aria-label="还原分析视图" title="还原分析视图">' + detailIcon('reset') + '</button><button type="button" data-alarm-analysis-expand aria-label="' + expandedLabel + '" title="' + expandedLabel + '" aria-pressed="' + Boolean(state.expanded) + '">' + detailIcon(state.expanded ? 'collapse' : 'expand') + '</button></div></header><div role="tabpanel" id="' + prefix + 'assets" aria-labelledby="' + prefix + 'assets-tab" data-alarm-analysis-assets' + (tab === 'assets' ? '' : ' hidden') + '>' + assetAnalysisMarkup() + '</div><div role="tabpanel" id="' + prefix + 'behaviors" aria-labelledby="' + prefix + 'behaviors-tab" data-alarm-analysis-behaviors' + (tab === 'behaviors' ? '' : ' hidden') + '>' + emptyAnalysisMarkup('暂无关联行为记录') + '</div></section>' +
      '<aside class="alarm-analysis-sidebar"><header class="alarm-analysis-header"><div class="alarm-detail-tabs" role="tablist" aria-label="处置辅助信息">' + sidebarTabs + '</div></header><section role="tabpanel" id="' + prefix + 'timeline" aria-labelledby="' + prefix + 'timeline-tab" data-alarm-detail-timeline' + (sidebar === 'timeline' ? '' : ' hidden') + '>' + timelineMarkup(alert) + '</section><section role="tabpanel" id="' + prefix + 'advice" aria-labelledby="' + prefix + 'advice-tab" data-alarm-detail-advice' + (sidebar === 'advice' ? '' : ' hidden') + '><h4>' + detailIcon('advice') + '处置建议</h4><p>' + esc(fieldText(alert.suggestion)) + '</p><h4>' + detailIcon('note') + '处置记录</h4><p>' + esc(alert.disposition || '暂无处置记录') + '</p></section></aside></div></div>';
  }
  function getAlert(value) {
    const id = typeof value === 'string' ? value : value?.id;
    return id ? (scopedSources.get(id)?.get(id) || model.get(id)) : null;
  }
  function openDetail(value, trigger, options) {
    let alert = getAlert(value); if (!alert) return;
    const existing = options?.layer;
    const state = { tab: 'assets', sidebar: 'timeline', editing: false, expanded: false };
    const layer = existing || detailLayer('告警详情', detailMarkup(alert, state), trigger);
    const inline = layer.hasAttribute('data-content-inline-pane');
    layer.classList.add(inline ? 'alarm-detail-inline' : 'alarm-detail-layer');
    layer.dataset.unifiedAlarmDetail = alert.id;
    const body = existing ? layer.querySelector('[data-alarm-detail]') : layer.querySelector('.content-dialog__body');
    function render() {
      alert = getAlert(layer.dataset.unifiedAlarmDetail); if (!alert) return;
      const reasonForm = state.rendered ? body.querySelector('[data-alarm-reason-form]') : null;
      const selectedCode = reasonForm && Array.from(reasonForm.elements.reasonCode.options).find(option => option.hasAttribute('selected'))?.value;
      const reasonDraft = !state.savingReason && reasonForm ? { code: reasonForm.elements.reasonCode.value, note: reasonForm.elements.reasonNote.value, open: reasonForm.querySelector('details').open, dirty: reasonForm.elements.reasonCode.value !== selectedCode || reasonForm.elements.reasonNote.value !== reasonForm.elements.reasonNote.defaultValue } : null;
      const dispositionForm = body.querySelector('[data-alarm-detail-form]');
      const dispositionDraft = state.editing && dispositionForm ? { status: dispositionForm.elements.status.value, note: dispositionForm.elements.note.value } : null;
      if (alert.status !== '处置中') state.editing = false;
      body.innerHTML = detailMarkup(alert, state);
      body.querySelector('[name="reasonCode"]').value = model.normalizeReason(alert.reasonCode);
      state.rendered = true;
      if (reasonDraft) {
        const form = body.querySelector('[data-alarm-reason-form]');
        if (reasonDraft.dirty) { form.elements.reasonCode.value = reasonDraft.code; form.elements.reasonNote.value = reasonDraft.note; }
        form.querySelector('details').open = reasonDraft.open;
      }
      if (dispositionDraft && state.editing) {
        const form = body.querySelector('[data-alarm-detail-form]'); form.elements.status.value = dispositionDraft.status; form.elements.note.value = dispositionDraft.note;
      }
      if (existing) { layer.querySelector('[data-alarm-detail-title]').textContent = '告警详情'; layer.querySelector('[data-alarm-detail-site]').textContent = alert.siteLabel; }
    }
    render();
    function setExpanded(expanded) {
      state.expanded = expanded;
      body.querySelector('[data-alarm-detail-view]').classList.toggle('is-analysis-expanded', expanded);
      const button = body.querySelector('[data-alarm-analysis-expand]');
      const label = expanded ? '还原分析区域' : '展开分析区域';
      button.setAttribute('aria-pressed', String(expanded)); button.setAttribute('aria-label', label); button.title = label;
      button.innerHTML = detailIcon(expanded ? 'collapse' : 'expand');
      body.scrollTop = 0;
    }
    // The reusable province layer can be opened repeatedly; bind to its fresh body child.
    const controller = new AbortController(), signal = controller.signal;
    layer._alarmDetailController?.abort(); layer._alarmDetailController = controller;
    const reasonSubmit = event => {
      const form = event.target.closest('[data-alarm-reason-form]'); if (!form) return;
      event.preventDefault();
      state.savingReason = true;
      const saved = updateReason(alert, form.elements.reasonCode.value, form.elements.reasonNote.value);
      state.savingReason = false;
      body.querySelector('[data-alarm-reason-feedback]').textContent = saved ? '已保存' : '请选择字典内的告警原因。';
      body.querySelector('[name="reasonCode"]').focus({ preventScroll: true });
    };
    body.addEventListener('submit', event => {
      if (event.target.matches('[data-alarm-reason-form]')) { reasonSubmit(event); return; }
      if (!event.target.matches('[data-alarm-detail-form]')) return;
      event.preventDefault();
      const form = event.target, note = form.elements.note.value.trim();
      if (!note) { form.querySelector('[data-action-error]').textContent = '请填写处置说明。'; form.elements.note.focus(); return; }
      state.editing = false;
      if (updateStatus(alert, form.elements.status.value, note)) body.querySelector('[data-alarm-detail-dispose], [data-alarm-detail-tab]')?.focus({ preventScroll: true });
      else { state.editing = true; form.querySelector('[data-action-error]').textContent = '当前状态暂不可处置，请刷新后重试。'; }
    }, { signal });
    body.addEventListener('click', event => {
      if (event.target.closest('[data-alarm-analysis-expand]')) { setExpanded(!state.expanded); return; }
      if (event.target.closest('[data-alarm-analysis-reset]')) {
        setExpanded(false); body.querySelectorAll('[role="tabpanel"]').forEach(panel => { panel.scrollTop = 0; panel.scrollLeft = 0; }); return;
      }
      const tab = event.target.closest('[data-alarm-detail-tab], [data-alarm-detail-sidebar]');
      if (tab) {
        const main = tab.hasAttribute('data-alarm-detail-tab'), key = main ? 'tab' : 'sidebar';
        state[key] = main ? tab.dataset.alarmDetailTab : tab.dataset.alarmDetailSidebar;
        const selector = main ? '[data-alarm-detail-tab]' : '[data-alarm-detail-sidebar]';
        body.querySelectorAll(selector).forEach(button => { const selected = button === tab; button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; });
        if (main) { body.querySelector('[data-alarm-analysis-assets]').hidden = state.tab !== 'assets'; body.querySelector('[data-alarm-analysis-behaviors]').hidden = state.tab !== 'behaviors'; }
        else { body.querySelector('[data-alarm-detail-timeline]').hidden = state.sidebar !== 'timeline'; body.querySelector('[data-alarm-detail-advice]').hidden = state.sidebar !== 'advice'; }
        return;
      }
      if (event.target.closest('[data-alarm-detail-confirm]')) { updateStatus(alert, '处置中'); body.querySelector('[data-alarm-detail-dispose]')?.focus({ preventScroll: true }); }
      if (event.target.closest('[data-alarm-detail-dispose]')) { state.editing = true; body.querySelector('[data-alarm-detail-form]').hidden = false; event.target.closest('button').hidden = true; body.querySelector('[data-alarm-detail-form] textarea').focus({ preventScroll: true }); }
      if (event.target.closest('[data-alarm-detail-cancel]')) { state.editing = false; body.querySelector('[data-alarm-detail-form]').hidden = true; const button = body.querySelector('[data-alarm-detail-dispose]'); button.hidden = false; button.focus({ preventScroll: true }); }
    }, { signal });
    window.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !state.expanded || !layer.contains(event.target)) return;
      event.preventDefault(); event.stopImmediatePropagation(); setExpanded(false);
      body.querySelector('[data-alarm-analysis-expand]').focus({ preventScroll: true });
    }, { capture: true, signal });
    body.addEventListener('keydown', event => {
      const tab = event.target.closest('[role="tab"]'); if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault(); const tabs = Array.from(tab.parentElement.querySelectorAll('[role="tab"]'));
      const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[index].click(); tabs[index].focus({ preventScroll: true });
    }, { signal });
    if (existing) layers.open(layer, { trigger, onClose: () => layers.close(layer), focus: layer.querySelector('[data-alarm-close="button"]') });
    const listener = event => { if (!layer.isConnected || layer.hidden) { controller.abort(); return; } if (!event.detail?.id || event.detail.id === layer.dataset.unifiedAlarmDetail) render(); };
    window.addEventListener('platform-alarms-changed', listener, { signal });
    return layer;
  }
  function focusAfter(trigger, ids) {
    if (trigger?.isConnected && !trigger.disabled && !trigger.closest('[hidden], [inert]')) { trigger.focus({ preventScroll: true }); return; }
    const button = Array.from(document.querySelectorAll('[data-unified-alert-action="detail"]')).find(node => ids.includes(node.dataset.alertId) && !node.closest('[hidden], [inert]'));
    (button || document.querySelector('[data-alarm-filter], [data-alarm-search]'))?.focus({ preventScroll: true });
  }
  function openConfirm(values, trigger) {
    const ids = (Array.isArray(values) ? values : [values]).map(value => getAlert(value)).filter(alert => alert?.status === '未确认').map(alert => alert.id);
    if (!ids.length) return;
    const title = ids.length === 1 ? getAlert(ids[0]).title : '所选 ' + ids.length + ' 条告警';
    const modal = detailLayer('告警确认', '<p>确认“' + esc(title) + '”后，可进行告警处置。</p><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="button" class="button-primary" data-action-submit>确认告警</button></div>', trigger);
    modal.dataset.alarmAction = 'confirm';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    modal.querySelector('[data-action-submit]').addEventListener('click', () => {
      ids.forEach(id => { const alert = getAlert(id); if (alert?.status === '未确认') updateStatus(alert, '处置中'); });
      layers.close(modal, false); modal.remove(); focusAfter(trigger, ids);
    });
    return modal;
  }
  function openDisposition(values, trigger) {
    const alerts = (Array.isArray(values) ? values : [values]).map(getAlert).filter(Boolean);
    if (!alerts.length || alerts.some(alert => alert.status !== '处置中')) return;
    const ids = alerts.map(alert => alert.id);
    const modal = detailLayer('告警处置', '<p>' + esc(alerts.length === 1 ? alerts[0].siteLabel + ' · ' + alerts[0].title : '所选 ' + alerts.length + ' 条告警') + '</p><form class="alarm-action-form"><label>处置状态<select name="status"><option value="处置中">继续处理</option><option value="处置完成">处置完成</option></select></label><label>处置说明<textarea name="note" rows="4" required placeholder="填写核查情况、处理措施或完成结果"></textarea><span class="alarm-action-error" role="alert" data-action-error></span></label><div class="alarm-action-footer"><button type="button" class="button-secondary" data-action-cancel>取消</button><button type="submit" class="button-primary">保存处置</button></div></form>', trigger);
    modal.dataset.alarmAction = 'dispose';
    const form = modal.querySelector('form'); form.elements.note.value = alerts.length === 1 ? alerts[0].disposition || '' : '';
    modal.querySelector('[data-action-cancel]').addEventListener('click', () => { layers.close(modal); modal.remove(); });
    form.addEventListener('submit', event => {
      event.preventDefault(); const note = form.elements.note.value.trim();
      if (!note) { modal.querySelector('[data-action-error]').textContent = '请填写处置说明。'; form.elements.note.focus(); return; }
      if (ids.some(id => getAlert(id)?.status !== '处置中')) return;
      ids.forEach(id => updateStatus(getAlert(id), form.elements.status.value, note));
      layers.close(modal, false); modal.remove(); focusAfter(trigger, ids);
    });
    return modal;
  }
  function colgroupMarkup() {
    return '<colgroup>' + alarmColumns.map(column => '<col style="width:' + column[1] + 'px">').join('') + '</colgroup>';
  }
  function createTableColumns() {
    const severityRank = { 紧急: 4, 重要: 3, 一般: 2, 告知: 1 };
    return window.TableColumnControls.create(alarmColumns.map(([label], index) => {
      const field = headerFields.find(item => item.column === index);
      if (!field) return { label, controls: false };
      return {
        label,
        filterKind: field.kind,
        value: alert => fieldValue(alert, field.key),
        searchValue: alert => fieldValue(alert, field.key, undefined, true),
        sortable: field.kind === 'date' || field.key === 'severity',
        sortValue: alert => field.key === 'severity' ? severityRank[alert.severity] ?? null : alert[field.key]
      };
    }), { defaultSort: { index: 3, direction: 'desc' } });
  }
  function controlledHeaderMarkup(columns, selectionMarkup) {
    return columns.header().replace('<th scope="col"></th>', '<th scope="col">' + selectionMarkup + '</th>');
  }
  function headerMarkup(selectionMarkup = '<input type="checkbox" data-unified-select-page aria-label="选择当前页告警">', options = {}) {
    // Standalone consumers can keep static headers until they bind their own controls.
    return '<thead><tr>' + alarmColumns.map((column, index) => {
      const field = options.interactive && headerFields.find(item => item.column === index);
      if (!field) return '<th scope="col">' + (index === 0 ? selectionMarkup : esc(column[0])) + '</th>';
      const controls = '<button type="button" class="table-header-button" data-unified-header-filter="' + field.key + '" aria-label="' + (field.kind === 'text' ? '搜索' : '筛选') + field.label + '" title="' + (field.kind === 'text' ? '搜索' : '筛选') + field.label + '" aria-expanded="false"' + (options.panelId ? ' aria-controls="' + esc(options.panelId) + '"' : '') + '>' + controlIcon(field.kind) + '</button>' + (['occurredAt','lastOccurredAt','severity'].includes(field.key) ? '<button type="button" class="table-header-button" data-unified-header-sort="' + field.key + '" aria-label="按' + field.label + '倒序" title="按' + field.label + '倒序">' + controlIcon('sort') + '</button>' : '');
      return '<th scope="col" data-unified-column="' + field.key + '"' + (['occurredAt','lastOccurredAt','severity'].includes(field.key)?' aria-sort="none"':'') + '><div class="table-header-cell"><span>' + esc(column[0]) + '</span><div class="table-header-actions">' + controls + '</div></div></th>';
    }).join('') + '</tr></thead>';
  }
  function viewMarkup(query = {}) {
    const panelId = 'unified-alarm-filter-' + (++viewSerial);
    const tools = [['refresh', '刷新', '刷新告警列表'], ['reset', '重置', '重置告警列表'], ['filter', '筛选', '展开告警筛选']].map(([action, label, title]) => '<button type="button" class="button-secondary unified-alarm-tool" data-unified-' + action + ' aria-label="' + title + '" title="' + title + '"' + (action === 'filter' ? ' aria-expanded="false" aria-controls="' + panelId + '"' : '') + '>' + controlIcon(action) + '<span>' + label + '</span></button>').join('');
    return '<section class="unified-alarm-view" data-unified-alarm-view data-site-id="' + esc(query.siteId || '') + '" data-asset-id="' + esc(query.assetId || '') + '" data-related-domain="' + esc(query.relatedDomain || '') + '" data-selected-id="' + esc(query.selectedId || '') + '"><div class="unified-alarm-summary" data-unified-summary></div><div class="unified-alarm-filters unified-alarm-toolbar"><div class="unified-alarm-toolbar__bulk"><button type="button" class="button-secondary" data-unified-confirm disabled>批量确认</button><button type="button" class="button-secondary" data-unified-dispose disabled>批量处置</button><span data-unified-selection-count aria-live="polite"></span></div><div class="unified-alarm-toolbar__actions">' + tools + '</div><div hidden aria-hidden="true"><label>告警类型 <select data-unified-category tabindex="-1">' + categoryOptions('') + '</select></label><label>告警名称 <input type="search" data-unified-search tabindex="-1" placeholder="搜索名称或编号"></label></div></div><div class="unified-alarm-conditions unified-alarm-active-conditions" data-unified-conditions aria-live="polite"></div><section id="' + panelId + '" class="table-header-filter-panel unified-alarm-header-panel" data-unified-filter-panel aria-label="告警筛选条件" hidden><form data-unified-filter-form><header class="table-header-filter-title"><h4>筛选条件</h4><button type="button" class="button-secondary" data-unified-filter-close aria-label="收起告警筛选">收起</button></header><label class="unified-alarm-filter-field">筛选字段 <select data-unified-filter-field aria-label="选择告警筛选字段">' + headerFields.map(field => '<option value="' + field.key + '">' + field.label + '</option>').join('') + '</select></label><div data-unified-filter-inputs></div><footer class="table-header-filter-actions"><span class="unified-alarm-filter-error" data-unified-filter-error role="status"></span><button type="button" class="button-secondary" data-unified-filter-clear>清除此列</button><button type="submit" class="button-primary">应用</button></footer></form></section><div class="monitor-table-scroll unified-alarm-table-wrap"><table class="monitor-table unified-alarm-table unified-alarm-table--detailed" data-business-table="router-alerts">' + colgroupMarkup() + headerMarkup(undefined, { interactive: true, panelId }) + '<tbody data-unified-rows></tbody></table></div><div class="unified-related-issues" data-unified-related></div></section>';
  }
  function initViews(container, options = {}) {
    container.querySelectorAll('[data-unified-alarm-view]').forEach(root => {
      if (initialized.has(root)) return; initialized.add(root);
      const selected = new Set();
      const state = { filters: {}, sort: { key: 'lastOccurredAt', direction: 'desc' }, panelField: '', panelTrigger: null };
      const query = { siteId: root.dataset.siteId, assetId: root.dataset.assetId };
      const source = options.alarmSource || model;
      function listRecords() {
        const records = source.list(query);
        if (source !== model) records.forEach(alert => scopedSources.set(alert.id, source));
        return records;
      }
      const table = root.querySelector('table');
      const pageSelection = root.querySelector('[data-unified-select-page]');
      const category = root.querySelector('[data-unified-category]'), search = root.querySelector('[data-unified-search]');
      const panel = root.querySelector('[data-unified-filter-panel]');
      const pager = layers.paginate(table);
      function syncHeaderControls() {
        root.querySelectorAll('[data-unified-header-filter]').forEach(button => {
          const key = button.dataset.unifiedHeaderFilter, active = Object.hasOwn(state.filters, key);
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-expanded', String(!panel.hidden && state.panelField === key));
        });
        root.querySelectorAll('[data-unified-header-sort]').forEach(button => {
          const key = button.dataset.unifiedHeaderSort, active = state.sort.key === key;
          const label = headerFields.find(field => field.key === key).label;
          button.classList.toggle('is-active', active);
          button.dataset.sortDirection = active ? state.sort.direction : '';
          const title = '按' + label + (active && state.sort.direction === 'desc' ? '升序' : '倒序');
          button.setAttribute('aria-label', title); button.title = title;
          button.closest('th').setAttribute('aria-sort', active ? state.sort.direction === 'desc' ? 'descending' : 'ascending' : 'none');
        });
        const filterButton = root.querySelector('[data-unified-filter]');
        filterButton.setAttribute('aria-expanded', String(!panel.hidden));
        filterButton.classList.toggle('is-active', Object.keys(state.filters).length > 0 || !!search.value.trim());
      }
      function closePanel(restoreFocus = true) {
        window.TableFilterPopover?.close(panel);
        panel.hidden = true; syncHeaderControls();
        if (restoreFocus && state.panelTrigger?.isConnected) state.panelTrigger.focus({ preventScroll: true });
      }
      function renderPanel() {
        const field = headerFields.find(item => item.key === state.panelField) || headerFields[0];
        state.panelField = field.key;
        const value = state.filters[field.key];
        root.querySelector('[data-unified-filter-field]').value = field.key;
        let inputs;
        if (field.kind === 'date') {
          inputs = '<div class="unified-alarm-date-range table-header-filter-fields"><label>开始日期 <input type="date" name="from" value="' + esc(value?.from || '') + '"></label><span>至</span><label>结束日期 <input type="date" name="to" value="' + esc(value?.to || '') + '"></label></div>';
        } else if (field.kind === 'text') {
          inputs = '<label class="unified-alarm-keyword">' + field.label + '关键词 <input type="search" name="keyword" value="' + esc(value || '') + '" placeholder="请输入关键词"></label>';
        } else {
          const choices = Array.from(new Set(listRecords().map(alert => fieldValue(alert, field.key, options.resolveAsset)))).sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
          inputs = '<label class="unified-alarm-option-search">搜索选项 <input type="search" data-unified-option-search placeholder="搜索' + field.label + '"></label><div class="unified-alarm-option-actions"><button type="button" data-unified-draft-all>全选</button><button type="button" data-unified-draft-none>清空</button></div><fieldset class="unified-alarm-filter-options table-header-filter-options"><legend>' + field.label + '（可多选）</legend>' + (choices.map(choice => '<label data-unified-option><input type="checkbox" name="choices" value="' + esc(choice) + '"' + (value?.includes(choice) ? ' checked' : '') + '><span>' + esc(choice) + '</span></label>').join('') || '<p>当前范围没有可选值</p>') + '</fieldset>';
        }
        root.querySelector('[data-unified-filter-inputs]').innerHTML = inputs;
        root.querySelector('[data-unified-filter-error]').textContent = '';
        syncHeaderControls();
        if (window.TableFilterPopover?.isOpen(panel)) window.TableFilterPopover.position(panel, state.panelTrigger);
      }
      function openPanel(key, trigger) {
        if (!panel.hidden && key && state.panelField === key) { closePanel(); return; }
        state.panelField = key || state.panelField || headerFields[0].key;
        state.panelTrigger = trigger; panel.hidden = false; renderPanel();
        window.TableFilterPopover?.open(panel, trigger, { width:300, maxHeight:340 });
        panel.querySelector('[data-unified-filter-inputs] input')?.focus({ preventScroll: true });
      }
      function clearFilter(key) {
        if (key === 'keyword') search.value = '';
        else delete state.filters[key];
        if (key === 'categoryLabel') category.value = '';
        selected.clear(); update(true);
      }
      function syncLegacyCategory() {
        const chosen = state.filters.categoryLabel;
        category.value = chosen?.length === 1 ? model.categories.find(item => item.label === chosen[0])?.code || '' : '';
      }
      function syncPageSelection() {
        if (!pageSelection) return;
        const rows = Array.from(table.querySelectorAll('tbody tr')).filter(row => !row.hidden);
        const checkboxes = rows.map(row => row.querySelector('[data-unified-select]')).filter(Boolean);
        const count = checkboxes.filter(checkbox => checkbox.checked).length;
        pageSelection.checked = !!checkboxes.length && count === checkboxes.length;
        pageSelection.indeterminate = count > 0 && count < checkboxes.length;
        pageSelection.disabled = !checkboxes.length;
      }
      function update(reset) {
        const all = listRecords(), keyword = search.value.trim().toLowerCase();
        const allIds = new Set(all.map(alert => alert.id));
        for (const id of selected) if (!allIds.has(id)) selected.delete(id);
        const visible = all.filter(alert => (!keyword || [alert.id, alert.title, alert.targetName].join(' ').toLowerCase().includes(keyword)) && headerFields.every(field => {
          const filter = state.filters[field.key];
          if (filter == null) return true;
          const value = fieldValue(alert, field.key, options.resolveAsset, true);
          if (field.kind === 'text') return value.toLowerCase().includes(filter.toLowerCase());
          if (field.kind === 'enum') return filter.includes(value);
          if (timestamp(alert[field.key]) == null) return false;
          const date = String(alert[field.key]).slice(0, 10);
          return (!filter.from || date >= filter.from) && (!filter.to || date <= filter.to);
        })).sort((left, right) => {
          const field=headerFields.find(item=>item.key===state.sort.key);
          const isDate=field.kind==='date';
          const ranks={紧急:4,重要:3,一般:2,告知:1,紧急告警:4,主要告警:3,次要告警:2,提示告警:1};
          const a=isDate?timestamp(left[state.sort.key]):state.sort.key==='severity'?(ranks[left.severity]??null):fieldValue(left,state.sort.key,options.resolveAsset,true), b=isDate?timestamp(right[state.sort.key]):state.sort.key==='severity'?(ranks[right.severity]??null):fieldValue(right,state.sort.key,options.resolveAsset,true);
          const missingA=a==null||['未取得','—','——'].includes(a),missingB=b==null||['未取得','—','——'].includes(b);
          if(missingA!==missingB)return missingA?1:-1;
          const order = a != null && b != null ? isDate||state.sort.key==='severity' ? a-b : String(a).localeCompare(String(b),'zh-CN',{numeric:true}) : 0;
          return order ? state.sort.direction === 'asc' ? order : -order : String(left.id).localeCompare(String(right.id), 'zh-CN', { numeric: true });
        });
        root.querySelector('[data-unified-summary]').innerHTML = ['告警总数', '未确认', '处置中', '处置完成'].map((label, index) => '<div><span>' + label + '</span><strong>' + (index ? all.filter(alert => alert.status === label).length : all.length) + '</strong></div>').join('');
        root.querySelector('[data-unified-rows]').innerHTML = visible.map((alert, index) => {
          const selection = '<td><input type="checkbox" data-unified-select="' + esc(alert.id) + '" aria-label="选择告警 ' + esc(alert.id) + '"' + (selected.has(alert.id) ? ' checked' : '') + '></td><td>' + (index + 1) + '</td>';
          const cells = alarmCells(alert, options.resolveAsset);
          return '<tr data-portrait-alert-row="' + esc(alert.id) + '" class="' + (alert.id === root.dataset.selectedId ? 'is-selected-alert' : '') + '">' + selection + cells + '</tr>';
        }).join('') || '<tr><td colspan="' + alarmColumns.length + '" class="monitor-empty">当前筛选条件下没有关联告警。</td></tr>';
        pager.update(reset);
        syncPageSelection();
        syncLegacyCategory(); syncHeaderControls();
        const filterChips = headerFields.filter(field => Object.hasOwn(state.filters, field.key)).map(field => {
          const value = state.filters[field.key], label = field.kind === 'date' ? (value.from || '不限') + ' — ' + (value.to || '不限') : Array.isArray(value) ? value.join('、') : value;
          return '<button type="button" class="unified-alarm-condition" data-unified-clear-filter="' + field.key + '" aria-label="移除' + field.label + '筛选" title="' + esc(field.label + '：' + label) + '"><span>' + esc(field.label + '：' + label) + '</span><span aria-hidden="true">×</span></button>';
        });
        if (keyword) filterChips.push('<button type="button" class="unified-alarm-condition" data-unified-clear-filter="keyword" aria-label="移除关键词筛选"><span>关键词：' + esc(search.value.trim()) + '</span><span aria-hidden="true">×</span></button>');
        const sortLabel = headerFields.find(field => field.key === state.sort.key).label + (state.sort.direction === 'desc' ? '倒序' : '升序');
        root.querySelector('[data-unified-conditions]').innerHTML = '<span class="unified-alarm-result-count">筛选结果 <strong>' + visible.length + '</strong> 条</span><span class="unified-alarm-sort-note">' + sortLabel + '</span>' + filterChips.join('');
        const picked = all.filter(alert => selected.has(alert.id));
        root.querySelector('[data-unified-selection-count]').textContent = picked.length ? '已选 ' + picked.length + ' 条' : '';
        root.querySelector('[data-unified-confirm]').disabled = !picked.some(alert => alert.status === '未确认');
        root.querySelector('[data-unified-dispose]').disabled = !picked.length || picked.some(alert => alert.status !== '处置中');
        const related = query.assetId && root.dataset.relatedDomain ? model.relatedDomainIssues(query.siteId, root.dataset.relatedDomain).filter(alert => !alert.assetIds.includes(query.assetId)) : [];
        root.querySelector('[data-unified-related]').innerHTML = related.length ? '<h4>所属域架构问题 <small>按所属域关联，未计入资产直接关联告警数量</small></h4>' + related.map(alert => '<button type="button" data-unified-alert-action="detail" data-alert-id="' + esc(alert.id) + '"><strong>' + esc(alert.title) + '</strong><span>' + esc(alert.targetName) + '</span></button>').join('') : '';
      }
      root.addEventListener('click', event => {
        const filter = event.target.closest('[data-unified-header-filter]');
        if (filter) { openPanel(filter.dataset.unifiedHeaderFilter, filter); return; }
        const sort = event.target.closest('[data-unified-header-sort]');
        if (sort) {
          const key = sort.dataset.unifiedHeaderSort;
          state.sort = { key, direction: state.sort.key === key && state.sort.direction === 'desc' ? 'asc' : 'desc' };
          selected.clear(); update(true); return;
        }
        const remove = event.target.closest('[data-unified-clear-filter]');
        if (remove) {
          const key = remove.dataset.unifiedClearFilter;
          clearFilter(key);
          (root.querySelector('[data-unified-header-filter="' + key + '"]') || root.querySelector('[data-unified-filter]')).focus({ preventScroll: true });
          return;
        }
        if (event.target.closest('[data-unified-filter]')) {
          if (panel.hidden) openPanel('', event.target.closest('[data-unified-filter]')); else closePanel();
          return;
        }
        if (event.target.closest('[data-unified-filter-close]')) { closePanel(); return; }
        if (event.target.closest('[data-unified-filter-clear]')) { clearFilter(state.panelField); renderPanel(); return; }
        if (event.target.closest('[data-unified-draft-all], [data-unified-draft-none]')) {
          const checked = !!event.target.closest('[data-unified-draft-all]');
          panel.querySelectorAll('[name="choices"]').forEach(input => { if (!input.closest('[hidden]')) input.checked = checked; });
          return;
        }
        if (event.target.closest('[data-content-prev], [data-content-next]')) syncPageSelection();
      });
      root.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); event.stopPropagation(); closePanel(); return; }
        if (event.key === 'Enter' && event.target.matches('[data-content-jump]')) syncPageSelection();
      });
      root.addEventListener('change', event => {
        if (event.target.matches('[data-unified-select-page]')) {
          table.querySelectorAll('tbody tr:not([hidden]) [data-unified-select]').forEach(checkbox => {
            event.target.checked ? selected.add(checkbox.dataset.unifiedSelect) : selected.delete(checkbox.dataset.unifiedSelect);
          });
          update(false);
        }
        if (event.target.matches('[data-content-size], [data-content-jump]')) syncPageSelection();
        if (event.target.matches('[data-unified-filter-field]')) { state.panelField = event.target.value; renderPanel(); }
        if (event.target.matches('[data-unified-category]')) {
          const value = model.categories.find(item => item.code === category.value)?.label;
          if (value) state.filters.categoryLabel = [value]; else delete state.filters.categoryLabel;
          selected.clear(); update(true);
        }
        if (event.target.matches('[data-unified-select]')) { event.target.checked ? selected.add(event.target.dataset.unifiedSelect) : selected.delete(event.target.dataset.unifiedSelect); update(false); }
      });
      root.addEventListener('input', event => {
        if (event.target.matches('[data-unified-option-search]')) {
          const keyword = event.target.value.trim().toLowerCase();
          panel.querySelectorAll('[data-unified-option]').forEach(label => { label.hidden = !!keyword && !label.textContent.toLowerCase().includes(keyword); });
        }
      });
      function dismissDropdown(event) {
        if (!root.isConnected) { document.removeEventListener('pointerdown', dismissDropdown); return; }
        if (panel.hidden || panel.contains(event.target) || state.panelTrigger?.contains(event.target)) return;
        closePanel(false);
      }
      document.addEventListener('pointerdown', dismissDropdown);
      root.querySelector('[data-unified-filter-form]').addEventListener('submit', event => {
        event.preventDefault();
        const field = headerFields.find(item => item.key === state.panelField), form = event.currentTarget;
        let value;
        if (field.kind === 'date') {
          const from = form.elements.from.value, to = form.elements.to.value;
          if (from && timestamp(from) == null || to && timestamp(to) == null || from && to && from > to) {
            root.querySelector('[data-unified-filter-error]').textContent = '请选择有效日期，结束日期不得早于开始日期。';
            return;
          }
          value = from || to ? { from, to } : null;
        } else if (field.kind === 'text') value = form.elements.keyword.value.trim() || null;
        else {
          value = Array.from(form.querySelectorAll('[name="choices"]:checked'), input => input.value);
          if (!value.length) value = null;
        }
        if (value == null) delete state.filters[field.key]; else state.filters[field.key] = value;
        selected.clear(); update(true); closePanel();
      });
      search.addEventListener('input', () => { selected.clear(); update(true); });
      root.querySelector('[data-unified-refresh]').addEventListener('click', () => update(false));
      root.querySelector('[data-unified-reset]').addEventListener('click', () => {
        category.value = ''; search.value = ''; state.filters = {}; state.sort = { key: 'lastOccurredAt', direction: 'desc' };
        selected.clear(); closePanel(false); update(true);
      });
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
  window.PlatformAlarmUI = Object.freeze({ columnCount: alarmColumns.length, colgroupMarkup, headerMarkup, createTableColumns, controlledHeaderMarkup, alarmCells, categoryOptions, tag, rowActions, reasonMarkup, bindReasonEditor, detailMarkup, openDetail, openConfirm, openDisposition, viewMarkup, initViews, openList });
}());
