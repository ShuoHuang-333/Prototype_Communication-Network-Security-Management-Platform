/* Network-management element overview. All cards use PortraitGatewayData's
 * asset-scoped snapshot; the seven-column table is an overview preview. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const pending = new Map(), bound = new WeakSet();
  const types = [
    ['设备告警', 'device'], ['通信告警', 'communication'], ['环境告警', 'environment'],
    ['处理出错告警', 'processing'], ['服务质量告警', 'quality']
  ];
  const severityClasses = { 紧急告警: 'critical', 主要告警: 'major', 次要告警: 'minor', 提示告警: 'notice', 未确定告警: 'unknown', 清除告警: 'cleared' };
  let serial = 0;
  function panel(title, body, className = '', extra = '') {
    return '<section class="asset-portrait-panel pao-panel ' + className + '"><header><h3>' + title + '</h3>' + extra + '</header>' + body + '</section>';
  }
  function dateKey(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
    if (!match) return '';
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return date.toISOString().slice(0, 10) === match[0] ? match[0] : '';
  }
  function addDays(date, days) { return new Date(Date.parse(date + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10); }
  function rangeOf(state) {
    if (state.period === 'custom') return { start: state.start, end: state.end };
    return state.anchor ? { start: addDays(state.anchor, state.period === 'month' ? -29 : -6), end: state.anchor } : { start: '', end: '' };
  }
  function segments(values, selected, attribute) {
    return '<div class="pgo-segments">' + values.map(([key, label]) => '<button type="button" ' + attribute + '="' + key + '" class="' + (key === selected ? 'is-active' : '') + '" aria-pressed="' + (key === selected) + '">' + label + '</button>').join('') + '</div>';
  }
  function dimension(d, i, id) {
    const value = typeof d[1] === 'number' && Number.isFinite(d[1]) ? d[1] + '分' : '未取得';
    return '<div class="pao-dimension pao-dimension--' + (i % 3) + '"><svg viewBox="0 0 100 62" aria-hidden="true"><defs><linearGradient id="' + id + '-dim-' + i + '" x2="0" y2="1"><stop stop-color="var(--pao-dimension-color)" stop-opacity=".38"/><stop offset="1" stop-color="var(--pao-dimension-color)" stop-opacity=".1"/></linearGradient></defs><path d="m13 36 37 19 37-19v5L50 60 13 41z" fill="var(--pao-dimension-color)" fill-opacity=".2"/><path d="m13 36 37-19 37 19-37 19z" fill="url(#' + id + '-dim-' + i + ')" stroke="var(--pao-dimension-color)"/><path d="m23 27 27 14 27-14v5L50 46 23 32z" fill="var(--pao-dimension-color)" fill-opacity=".3"/><path d="m23 27 27-14 27 14-27 14z" fill="url(#' + id + '-dim-' + i + ')" stroke="var(--pao-dimension-color)"/><text x="50" y="30" text-anchor="middle">' + esc(value) + '</text></svg><span>' + esc(d[0]) + '</span></div>';
  }
  function vulnerability(options, id) {
    const assessment = options.assessmentMarkup || options.routerAssessment;
    if (typeof assessment === 'string' && assessment) return '<div class="pao-assessment-override">' + assessment + '</div>';
    const rows = options.assessmentColumns.apply((options.rows || []).slice().sort((a,b)=>Number(a[4]==='合格')-Number(b[4]==='合格'))).map((row, index) => ({ row, index })).slice(0, 3);
    const baseline = options.baseline || { items: [], passed: 0, failed: 0, rate: null };
    const summary = '<div class="pao-baseline-summary"><div><strong>' + (baseline.rate == null ? '—' : esc(baseline.rate.toFixed(1)) + '%') + '</strong><span>基线项合规率</span></div><div><strong>' + baseline.items.length + '</strong><span>适用项</span></div><div><strong>' + baseline.passed + '</strong><span>合格项</span></div><div><strong>' + baseline.failed + '</strong><span>不合规项</span></div></div>';
    const table = '<div class="pao-assessment-scroll"><table class="pao-assessment-table"><colgroup><col style="width:24%"><col style="width:30%"><col style="width:46%"></colgroup>' + options.assessmentColumns.header() + '<tbody>' + (rows.map(({ row }) => '<tr class="' + (row[4] === '合格' ? 'is-pass' : 'is-review') + '">' + [row[0], row[1], row[3]].map(value => '<td><span class="pao-assessment-text" tabindex="0" title="' + esc(value || '未取得') + '">' + esc(value || '未取得') + '</span></td>').join('') + '</tr>').join('') || '<tr><td colspan="3" class="pao-assessment-empty">暂无基线核查记录</td></tr>') + '</tbody></table></div>';
    return panel('基线核查', summary + table, 'pao-vulnerability');
  }
  function alarmRows(alerts) {
    return alerts.map(alert => {
      const sourceSeverity = alert.sourceSeverity || alert.severity || '未取得';
      const type = alert.categoryLabel || alert.type || '未取得';
      const typeClass = types.find(([label]) => label === type)?.[1] || 'unknown';
      const reason = alert.reason || alert.title || '未取得';
      return '<tr><td><span class="pgo-severity pgo-severity--' + (severityClasses[sourceSeverity] || 'unknown') + '">' + esc(sourceSeverity) + '</span></td>' +
        '<td title="' + esc(alert.objectType || '未取得') + '"><span class="pgo-cell-clamp">' + esc(alert.objectType || '未取得') + '</span></td>' +
        '<td title="' + esc([alert.deviceName, alert.position].filter(Boolean).join(' · ')) + '"><span class="pgo-cell-clamp pgo-device-name">' + esc(alert.deviceName || '未取得') + '</span><span class="pgo-cell-sub pgo-cell-clamp">' + esc(alert.position || '未取得') + '</span></td>' +
        '<td title="' + esc(reason) + '"><span class="pgo-cell-clamp">' + esc(reason) + '</span><span class="pgo-cell-sub pgo-cell-code">' + esc(alert.code || '未取得') + '</span></td>' +
        '<td><span class="pgo-alarm-type pgo-alarm-type--' + typeClass + '"><i></i><span>' + esc(type) + '</span></span></td>' +
        '<td><time title="' + esc(alert.occurredAt || '未取得') + '">' + esc(alert.occurredAt || '未取得') + '</time></td>' +
        '<td><span class="pgo-cell-description" title="' + esc(alert.description || '未取得') + '">' + esc(alert.description || '未取得') + '</span></td></tr>';
    }).join('') || '<tr><td colspan="7" class="pgo-alert-empty">当前时间范围内没有关联告警</td></tr>';
  }
  function alertsMarkup(state) {
    const range = rangeOf(state);
    const alerts = state.alerts.filter(alert => {
      const date = dateKey(alert.occurredAt);
      return (!range.start && !range.end) || !!date && (!range.start || date >= range.start) && (!range.end || date <= range.end);
    }).slice().sort((a, b) => String(b.occurredAt || '').localeCompare(String(a.occurredAt || '')) || String(a.id || '').localeCompare(String(b.id || '')));
    const summary = '<aside class="pgo-alert-summary"><div class="pgo-alert-total"><strong>' + alerts.length + '</strong><span>告警总数</span></div><div class="pgo-alert-types">' + types.map(([label, key]) => {
      const count = alerts.filter(alert => (alert.categoryLabel || alert.type) === label).length;
      return '<div class="pgo-alarm-type--' + key + '"><div class="pgo-type-heading"><i></i><span>' + label + '</span><strong>' + count + '</strong></div><div class="pgo-type-track"><i style="width:' + (alerts.length ? count / alerts.length * 100 : 0) + '%"></i></div></div>';
    }).join('') + '</div></aside>';
    const displayed = state.columns.apply(alerts);
    const table = '<div class="pgo-alert-scroll" tabindex="0" aria-label="安全告警预览，可横向滚动"><table class="pgo-alert-table"><colgroup><col style="width:108px"><col style="width:142px"><col style="width:220px"><col style="width:160px"><col style="width:155px"><col style="width:190px"><col style="width:330px"></colgroup>' + state.columns.header() + '<tbody>' + alarmRows(displayed) + '</tbody></table></div>';
    return '<header class="pgo-alert-header"><h3>安全告警</h3>' + segments([['week', '近一周'], ['month', '近一月'], ['custom', '自定义']], state.period, 'data-pgo-period') + '</header>' +
      '<form class="pgo-custom-range" data-pgo-custom-form' + (state.showCustom ? '' : ' hidden') + '><label>开始日期<input type="date" name="start" value="' + esc(range.start) + '" required></label><span>至</span><label>结束日期<input type="date" name="end" value="' + esc(range.end) + '" required></label><button type="submit">应用</button><span data-pgo-date-error role="status"></span></form>' +
      '<div class="pgo-alert-body">' + summary + table + '</div>';
  }
  function performanceMarkup(state) {
    const performance = state.data.performance || {};
    const short = state.performancePeriod === '15m';
    const rules = '<div class="pgo-performance-rules"><div class="pgo-rules-title">统计规则</div>' + (performance.rules || []).map((rule, index) => '<div class="pgo-rule"><i>' + ['①', '②', '③'][index] + '</i><span>' + esc(rule.label) + ' <strong>' + esc(rule.aggregation) + '</strong></span><em>' + esc(rule.code) + '</em></div>').join('') + '</div>';
    const cards = '<div class="pgo-performance-cards">' + (performance.cards || []).map(card => '<div class="pgo-performance-card' + ((short ? card.warning15 : card.warning24) ? ' is-warning' : '') + '"><div class="pgo-performance-value"><strong>' + esc(short ? card.v15 : card.v24) + '</strong><span>' + esc(card.unit) + '</span></div><div class="pgo-performance-label">' + esc(card.label) + '</div><div class="pgo-performance-description">' + esc(card.description) + '</div></div>').join('') + '</div>';
    return '<header class="pgo-performance-header"><h3>设备性能指标</h3>' + segments([['15m', '15分钟'], ['24h', '24小时']], state.performancePeriod, 'data-pgo-performance-period') + '</header><div class="pgo-performance-body">' + rules + cards + '</div>';
  }
  function physical(data) {
    const summary = data.physical?.summary || data.connections?.summary || {};
    const values = [['在用光口', summary.usedOpticalPorts], ['备用光口', summary.standbyOpticalPorts], ['对端网元', summary.peerElements]];
    return panel('物理连接', '<div class="pgo-physical-cards">' + values.map(([label, value]) => '<div><strong>' + esc(value ?? '未取得') + '</strong><span>' + label + '</span></div>').join('') + '</div>', 'pgo-physical', '<span class="pgo-panel-extra">对端网元 ' + esc(summary.peerElements ?? '未取得') + '</span>');
  }
  function render(options = {}) {
    const data = options.data || window.PortraitGatewayData?.get(options.device) || {};
    const alerts = (data.alarms || []).slice(), id = 'pgo-' + (++serial);
    const state = { data, alerts, anchor: alerts.map(alert => dateKey(alert.occurredAt)).filter(Boolean).sort().at(-1) || '', period: 'week', start: '', end: '', showCustom: false, performancePeriod: options.performancePeriod === '15m' ? '15m' : '24h' };
    state.columns=window.TableColumnControls.create(['告警级别','告警对象类型','告警设备名称','告警原因','告警类型','告警产生时间','告警描述'].map((label,index)=>({label,filterKind:index===5?'date':[0,1,3,4].includes(index)?'enum':'text',sortable:[0,5].includes(index),sortValue:row=>index===0?({'紧急告警':4,'主要告警':3,'次要告警':2,'提示告警':1}[row.sourceSeverity]??null):row.occurredAt,value:row=>[row.sourceSeverity,row.objectType,row.deviceName,row.reason||row.title,row.categoryLabel,row.occurredAt,row.description][index]})));
    options.assessmentColumns=window.TableColumnControls.create(['核查维度','基线项','当前配置'].map((label,index)=>({label,filterKind:index===0?'enum':'text',value:row=>row[[0,1,3][index]]})));state.options=options;
    pending.set(id, state);
    return '<div class="pao-dashboard pgo-dashboard" data-pgo-view="' + id + '"><div class="pao-main">' + (options.spaceMarkup || panel('网络空间图', '', 'pao-space-empty')) + '<section class="asset-portrait-panel pao-panel pgo-alerts" data-pgo-alerts>' + alertsMarkup(state) + '</section></div><div class="pao-side">' + vulnerability(options, id) + '<section class="asset-portrait-panel pao-panel pgo-performance" data-pgo-performance>' + performanceMarkup(state) + '</section>' + physical(data) + '</div></div>';
  }
  function renderSidebar(data = {}) {
    const kpis = '<div class="pgo-sidebar-kpis">' + (data.overviewKpis || []).map(item => '<div title="' + esc(item.tip || '') + '"><div><strong>' + esc(item.num ?? '未取得') + '</strong><span>' + esc(item.unit) + '</span></div><span>' + esc(item.label) + '</span></div>').join('') + '</div>';
    const resources = '<section class="asset-portrait-panel pgo-sidebar-resources"><header><h3>资源概况</h3><span>北向对象计数</span></header><dl>' + (data.resources || []).map(item => '<div><dt>' + esc(item.name) + '</dt><i></i><dd><strong>' + esc(item.value ?? '未取得') + '</strong><span>' + esc(item.sub || '') + '</span></dd></div>').join('') + '</dl></section>';
    return '<div class="pgo-sidebar">' + kpis + resources + '</div>';
  }
  function bindColumns(view,state){state.columns.bind(view.querySelector('.pgo-alert-table'),()=>updateAlerts(view,state));state.options.assessmentColumns.bind(view.querySelector('.pao-assessment-table'),()=>{view.querySelector('.pao-vulnerability').outerHTML=vulnerability(state.options,view.dataset.pgoView);bindColumns(view,state);});}
  function updateAlerts(view, state) { const scroll=view.querySelector('.pgo-alert-scroll')?.scrollLeft||0;view.querySelector('[data-pgo-alerts]').innerHTML = alertsMarkup(state);view.querySelector('.pgo-alert-scroll').scrollLeft=scroll;bindColumns(view,state); }
  function updatePerformance(view, state, period) {
    if (!['15m', '24h'].includes(period)) return;
    state.performancePeriod = period;
    view.querySelector('[data-pgo-performance]').innerHTML = performanceMarkup(state);
  }
  function bind(container) {
    container.querySelectorAll('[data-pgo-view]').forEach(view => {
      if (bound.has(view)) return;
      const state = pending.get(view.dataset.pgoView); if (!state) return;
      pending.delete(view.dataset.pgoView); bound.add(view);bindColumns(view,state);
      view.addEventListener('click', event => {
        const period = event.target.closest('[data-pgo-period]');
        if (period) {
          if (period.dataset.pgoPeriod === 'custom') state.showCustom = !state.showCustom;
          else { state.period = period.dataset.pgoPeriod; state.showCustom = false; }
          updateAlerts(view, state);
          const target = state.showCustom ? view.querySelector('[data-pgo-custom-form] input') : view.querySelector('[data-pgo-period="' + state.period + '"]');
          target?.focus({ preventScroll: true }); return;
        }
        const performance = event.target.closest('[data-pgo-performance-period]');
        if (performance) {
          const value = performance.dataset.pgoPerformancePeriod;
          updatePerformance(view, state, value);
          view.querySelector('[data-pgo-performance-period="' + value + '"]')?.focus({ preventScroll: true });
          view.dispatchEvent(new CustomEvent('portrait-gateway-performance-period', { bubbles: true, detail: { period: value } }));
        }
      });
      view.addEventListener('submit', event => {
        if (!event.target.matches('[data-pgo-custom-form]')) return;
        event.preventDefault();
        const form = event.target, start = form.elements.start.value, end = form.elements.end.value;
        if (!dateKey(start) || !dateKey(end) || start > end) { form.querySelector('[data-pgo-date-error]').textContent = '请选择有效日期，结束日期不得早于开始日期。'; return; }
        state.period = 'custom'; state.start = start; state.end = end; state.showCustom = false;
        updateAlerts(view, state); view.querySelector('[data-pgo-period="custom"]')?.focus({ preventScroll: true });
      });
      view.addEventListener('keydown', event => {
        if (event.key === 'Escape' && state.showCustom) { event.preventDefault(); event.stopPropagation(); state.showCustom = false; updateAlerts(view, state); view.querySelector('[data-pgo-period="custom"]')?.focus({ preventScroll: true }); }
      });
    });
  }
  window.PortraitGatewayOverview = Object.freeze({ render, renderSidebar, bind });
}());
