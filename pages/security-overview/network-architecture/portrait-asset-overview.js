/* Asset overview composition. Every summary stays within the supplied asset's
 * records; dimension values are scores, never inferred risk counts. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const pending = new Map(), bound = new WeakSet();
  let serial = 0;
  function panel(title, body, css) { return '<section class="asset-portrait-panel pao-panel ' + css + '"><header><h3>' + title + '</h3></header>' + body + '</section>'; }
  function dateKey(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
    if (!match) return '';
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return date.toISOString().slice(0, 10) === match[0] ? match[0] : '';
  }
  function timeOf(alert) {
    for (const value of [alert.lastOccurredAt, alert.occurredAt]) {
      if (!dateKey(value)) continue;
      const stamp = Date.parse(String(value).replace(' ', 'T'));
      if (Number.isFinite(stamp)) return { value: String(value), stamp, date: dateKey(value) };
    }
    return { value: '未取得', stamp: null, date: '' };
  }
  function addDays(date, days) { return new Date(Date.parse(date + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10); }
  function rangeOf(state) {
    if (state.period === 'custom') return { start: state.start, end: state.end };
    return state.anchor ? { start: addDays(state.anchor, state.period === 'month' ? -29 : -6), end: state.anchor } : { start: '', end: '' };
  }
  function miniPlatform(dimension, index, id) {
    const value = typeof dimension[1] === 'number' && Number.isFinite(dimension[1]) ? dimension[1] + '分' : '未取得';
    return '<div class="pao-dimension pao-dimension--' + (index % 3) + '"><svg viewBox="0 0 100 62" aria-hidden="true"><defs><linearGradient id="' + id + '-dim-' + index + '" x2="0" y2="1"><stop stop-color="var(--pao-dimension-color)" stop-opacity=".38"/><stop offset="1" stop-color="var(--pao-dimension-color)" stop-opacity=".1"/></linearGradient></defs><path d="m13 36 37 19 37-19v5L50 60 13 41z" fill="var(--pao-dimension-color)" fill-opacity=".2" stroke="var(--pao-dimension-color)" stroke-opacity=".5"/><path d="m13 36 37-19 37 19-37 19z" fill="url(#' + id + '-dim-' + index + ')" stroke="var(--pao-dimension-color)" stroke-opacity=".65"/><path d="m23 27 27 14 27-14v5L50 46 23 32z" fill="var(--pao-dimension-color)" fill-opacity=".3"/><path d="m23 27 27-14 27 14-27 14z" fill="url(#' + id + '-dim-' + index + ')" stroke="var(--pao-dimension-color)"/><text x="50" y="30" text-anchor="middle">' + esc(value) + '</text></svg><span>' + esc(dimension[0]) + '</span></div>';
  }
  function vulnerability(options, id) {
    const rows = (options.rows || []).map((row, index) => ({ row, index })).sort((a, b) => Number(a.row[4] === '合格') - Number(b.row[4] === '合格') || a.index - b.index).slice(0, 3);
    const baseline = options.baseline || { items: [], passed: 0, failed: 0, rate: null };
    const summary = '<div class="pao-baseline-summary"><div><strong>' + (baseline.rate == null ? '—' : esc(baseline.rate.toFixed(1)) + '%') + '</strong><span>基线项合规率</span></div><div><strong>' + baseline.items.length + '</strong><span>适用项</span></div><div><strong>' + baseline.passed + '</strong><span>合格项</span></div><div><strong>' + baseline.failed + '</strong><span>不合规项</span></div></div>';
    const table = '<div class="pao-assessment-scroll"><table class="pao-assessment-table"><colgroup><col style="width:24%"><col style="width:30%"><col style="width:46%"></colgroup><thead><tr><th>核查维度</th><th>基线项</th><th>当前配置</th></tr></thead><tbody>' + (rows.map(({ row }) => '<tr class="' + (row[4] === '合格' ? 'is-pass' : 'is-review') + '">' + [row[0], row[1], row[3]].map(value => '<td><span class="pao-assessment-text" tabindex="0" title="' + esc(value || '未取得') + '">' + esc(value || '未取得') + '</span></td>').join('') + '</tr>').join('') || '<tr><td colspan="3" class="pao-assessment-empty">暂无基线核查记录</td></tr>') + '</tbody></table></div>';
    return panel('基线核查', summary + table, 'pao-vulnerability');
  }
  function cube(id) {
    return '<svg class="pao-exposure-cube" viewBox="0 0 180 160" role="img" aria-label="资产暴露面指标"><defs><linearGradient id="' + id + '-cube" x2="0" y2="1"><stop stop-color="var(--pao-cube-bright)"/><stop offset="1" stop-color="var(--color-primary)"/></linearGradient></defs><ellipse cx="90" cy="141" rx="64" ry="15" fill="var(--color-primary)" fill-opacity=".035"/><path d="M42 132v7c0 8 22 14 48 14s48-6 48-14v-7" fill="var(--color-primary)" fill-opacity=".06" stroke="var(--color-primary)" stroke-opacity=".14"/><ellipse cx="90" cy="132" rx="48" ry="12" fill="var(--color-primary)" fill-opacity=".06" stroke="var(--color-primary)" stroke-opacity=".22"/><ellipse cx="90" cy="128" rx="34" ry="8" fill="none" stroke="var(--pao-cube-bright)" stroke-opacity=".6"/><path d="m90 16 43 25v49l-43 25-43-25V41z" fill="url(#' + id + '-cube)" fill-opacity=".72"/><path d="m90 16 43 25-43 25-43-25z" fill="var(--pao-cube-bright)" fill-opacity=".56"/><path d="m90 66 43-25v49l-43 25z" fill="var(--color-primary)" fill-opacity=".3"/><g fill="none" stroke="var(--pao-cube-line)" stroke-width="1.3"><path d="m90 16 43 25v49l-43 25-43-25V41zM47 41l43 25 43-25M90 66v49M61 33l43 25M76 24l43 25M61 49l43-25M76 58l43-25M47 57l43 25 43-25M47 74l43 25 43-25M61 49v49M76 58v49M104 58v49M119 49v49"/></g></svg>';
  }
  function exposure(options, id) {
    const values = options.exposure || {};
    const items = [['开放端口', values.ports, 'ports'], ['网络访问可达', values.reachable, 'reachable'], ['外设接入', values.peripherals, 'peripherals'], ['应用协议', values.protocols, 'protocols']];
    const paths = { ports: '<path d="m12 3 8 5v9l-8 5-8-5V8zM4 8l8 5 8-5M12 13v9"/>', reachable: '<rect x="4" y="4" width="16" height="13" rx="1"/><path d="M8 21h8m-4-4v4M8 8v5m4-5v5m4-5v5"/>', peripherals: '<path d="M12 3v16m-5-8H4v5h8m5-9h3v6h-8M9 6l3-3 3 3M9 19h6"/>', protocols: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><path d="M10 6h7v8M6 10v7h8"/>' };
    return panel('暴露面', '<div class="pao-exposure-scene">' + cube(id) + items.map(([label, value, key]) => '<div class="pao-exposure-metric pao-exposure-metric--' + key + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + paths[key] + '</svg><span>' + label + '</span><strong>' + esc(value == null || value === '' ? '未取得' : value) + '</strong></div>').join('') + '</div>', 'pao-exposure');
  }
  function alertMarkup(state) {
    const range = rangeOf(state);
    const alerts = state.alerts.filter(alert => { const date = timeOf(alert).date; return (!range.start && !range.end) || !!date && (!range.start || date >= range.start) && (!range.end || date <= range.end); }).slice().sort((a, b) => {
      const left = timeOf(a).stamp, right = timeOf(b).stamp;
      return left == null && right != null ? 1 : right == null && left != null ? -1 : (right || 0) - (left || 0) || String(a.id).localeCompare(String(b.id));
    });
    const total = '<div class="pao-alert-summary"><div class="pao-alert-total"><span>告警总数</span><strong>' + alerts.length + '</strong></div><div class="pao-alert-statuses">' + ['未确认', '处置中', '处置完成'].map(status => '<div><span>' + status + '</span><strong>' + alerts.filter(alert => (alert.status === '处理中' ? '处置中' : alert.status) === status).length + '</strong></div>').join('') + '</div></div>';
    const severityClass = { 紧急: 'urgent', 重要: 'major', 一般: 'normal', 告知: 'notice' };
    const latest = '<div class="pao-latest-alerts"><div class="pao-latest-heading"><span>最新告警</span><button type="button" data-asset-portrait-tab="alerts">查看全部 ›</button></div><ul>' + (alerts.slice(0, 5).map(alert => '<li><span class="pao-alarm-level pao-alarm-level--' + (severityClass[alert.severity] || 'unknown') + '">' + esc(alert.severity || '未取得') + '</span><span class="pao-alarm-name" title="' + esc(alert.title || '未取得') + '">' + esc(alert.title || '未取得') + '</span><time>' + esc(timeOf(alert).value) + '</time></li>').join('') || '<li class="pao-no-alerts">当前时间范围内没有关联告警</li>') + '</ul></div>';
    const rangeText = range.start && range.end ? range.start.replaceAll('-', '/') + '—' + range.end.replaceAll('-', '/') : '暂无时间记录';
    return '<header class="pao-alert-header"><h3>安全告警</h3><div class="pao-alert-range"><time>' + rangeText + '</time><div>' + [['week', '近一周'], ['month', '近一月'], ['custom', '自定义']].map(([period, label]) => '<button type="button" data-pao-period="' + period + '" class="' + (state.period === period ? 'is-active' : '') + '" aria-pressed="' + (state.period === period) + '"' + (period === 'custom' ? ' aria-expanded="false"' : '') + '>' + label + '</button>').join('') + '</div></div></header><div class="pao-alert-body">' + total + latest + '</div><form class="table-header-filter-panel pao-date-panel" data-pao-custom-form hidden><header class="table-header-filter-title"><h4>告警日期范围</h4><button type="button" data-pao-custom-close>取消</button></header><label>开始日期 <input type="date" name="start" value="' + esc(range.start) + '"></label><label>结束日期 <input type="date" name="end" value="' + esc(range.end) + '"></label><div class="table-header-filter-actions"><span role="status" data-pao-date-error></span><button type="submit">应用</button></div></form>';
  }
  function render(options = {}) {
    const id = 'pao-' + (++serial), alerts = (options.alerts || []).slice();
    const anchor = alerts.map(alert => timeOf(alert).date).filter(Boolean).sort().at(-1) || '';
    const state = { alerts, anchor, period: 'week', start: '', end: '', trigger: null };
    pending.set(id, state);
    const assessment = options.assessmentMarkup || options.routerAssessment;
    const vulnerabilityMarkup = typeof assessment === 'string' && assessment ? '<div class="pao-assessment-override">' + assessment + '</div>' : vulnerability(options, id);
    return '<div class="pao-dashboard" data-pao-view="' + id + '"><div class="pao-main">' + (options.spaceMarkup || panel('网络空间图', '', 'pao-space-empty')) + '<section class="asset-portrait-panel pao-panel pao-alerts" data-pao-alerts>' + alertMarkup(state) + '</section></div><div class="pao-side">' + vulnerabilityMarkup + exposure(options, id) + panel('资产管控', '<div class="pao-control-body"></div>', 'pao-control') + '</div></div>';
  }
  function closeCustom(view, state, restoreFocus = true) {
    const form = view.querySelector('[data-pao-custom-form]');
    window.TableFilterPopover?.close(form); form.hidden = true;
    const trigger = view.querySelector('[data-pao-period="custom"]'); trigger?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger?.focus({ preventScroll: true });
  }
  function updateAlerts(view, state) {
    const form = view.querySelector('[data-pao-custom-form]');
    if (form) window.TableFilterPopover?.close(form);
    view.querySelector('[data-pao-alerts]').innerHTML = alertMarkup(state);
  }
  function bind(container) {
    container.querySelectorAll('[data-pao-view]').forEach(view => {
      if (bound.has(view)) return;
      const state = pending.get(view.dataset.paoView); if (!state) return;
      pending.delete(view.dataset.paoView); bound.add(view);
      view.addEventListener('click', event => {
        const period = event.target.closest('[data-pao-period]');
        if (period) {
          if (period.dataset.paoPeriod !== 'custom') { state.period = period.dataset.paoPeriod; updateAlerts(view, state); view.querySelector('[data-pao-period="' + state.period + '"]').focus({ preventScroll: true }); return; }
          const form = view.querySelector('[data-pao-custom-form]');
          if (!form.hidden) { closeCustom(view, state); return; }
          form.hidden = false; period.setAttribute('aria-expanded', 'true'); state.trigger = period;
          window.TableFilterPopover?.open(form, period, { width: 300, maxHeight: 340 }); form.elements.start.focus({ preventScroll: true }); return;
        }
        if (event.target.closest('[data-pao-custom-close]')) closeCustom(view, state);
      });
      view.addEventListener('submit', event => {
        if (!event.target.matches('[data-pao-custom-form]')) return;
        event.preventDefault();
        const form = event.target, start = form.elements.start.value, end = form.elements.end.value;
        if (!dateKey(start) || !dateKey(end) || start > end) { form.querySelector('[data-pao-date-error]').textContent = '请选择有效日期，结束日期不得早于开始日期。'; return; }
        state.period = 'custom'; state.start = start; state.end = end; updateAlerts(view, state); view.querySelector('[data-pao-period="custom"]').focus({ preventScroll: true });
      });
      view.addEventListener('keydown', event => {
        const form = view.querySelector('[data-pao-custom-form]');
        if (event.key === 'Escape' && !form.hidden) { event.preventDefault(); event.stopPropagation(); closeCustom(view, state); }
      });
      const outside = event => {
        if (!view.isConnected) { view.ownerDocument.removeEventListener('pointerdown', outside, true); return; }
        const form = view.querySelector('[data-pao-custom-form]');
        if (!form.hidden && !form.contains(event.target) && event.target.closest('[data-pao-period="custom"]') !== view.querySelector('[data-pao-period="custom"]')) closeCustom(view, state, false);
      };
      view.ownerDocument.addEventListener('pointerdown', outside, true);
    });
  }
  window.PortraitAssetOverview = Object.freeze({ render, bind });
}());
