(function () {
  'use strict';
  const { inventory, escapeHtml } = window.SecurityMonitoringDemo;
  const model = window.PlatformProvinceAlarms;
  const ui = window.PlatformAlarmUI;
  let alarms = [], pageSize = 20, page = 1, lastSignature = '';
  function kpi(label, value, hint, color) { return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + label + '</span><strong class="monitor-kpi__value ' + color + '">' + value + '</strong></div><span class="monitor-kpi__hint">' + hint + '</span></article>'; }
  function renderKpis() {
    document.querySelector('[data-alarm-kpis]').innerHTML = kpi('全省告警', alarms.length + ' 条', '按统一告警编号统计', 'is-primary') + kpi('未确认', alarms.filter(alert => alert.status === '未确认').length + ' 条', '待核对', 'is-warning') + kpi('处理中', alarms.filter(alert => alert.status === '处理中').length + ' 条', '处置进行中', '') + kpi('紧急告警', alarms.filter(alert => alert.severityCode === 'urgent').length + ' 条', '需优先关注', 'is-error');
  }
  function renderRows() {
    alarms = model.list();
    const search = document.querySelector('[data-alarm-search]').value.trim().toLowerCase();
    const severity = document.querySelector('[data-alarm-severity]').value;
    const status = document.querySelector('[data-alarm-status]').value;
    const category = document.querySelector('[data-alarm-category]').value;
    const visible = alarms.filter(alert => (!search || [alert.title, alert.siteLabel, alert.targetName, alert.id].some(value => value.toLowerCase().includes(search))) && (!severity || alert.severity === severity) && (!status || alert.status === status) && (!category || alert.categoryCode === category));
    const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
    page = Math.max(1, Math.min(page, totalPages));
    const start = (page - 1) * pageSize, rows = visible.slice(start, start + pageSize);
    document.querySelector('[data-alarm-count]').textContent = visible.length ? '显示 ' + (start + 1) + '—' + (start + rows.length) + ' / ' + visible.length + ' 条' : '显示 0 / 0 条';
    document.querySelector('[data-alarm-rows]').innerHTML = rows.map((alert, index) => '<tr data-alarm-id="' + escapeHtml(alert.id) + '"><td>' + (start + index + 1) + '</td><td>' + escapeHtml(alert.siteLabel) + '</td><td>' + escapeHtml(alert.categoryLabel) + '</td><td class="monitor-asset-name">' + escapeHtml(alert.title) + '</td><td>' + escapeHtml(alert.targetName) + '</td><td>' + ui.tag(alert.severity, 'severity') + '</td><td>' + escapeHtml(alert.lastOccurredAt) + '</td><td>' + ui.tag(alert.status) + '</td><td>' + ui.rowActions(alert) + '</td></tr>').join('') || '<tr><td colspan="9" class="monitor-empty">当前筛选条件下没有告警。</td></tr>';
    document.querySelector('[data-alarm-pagination]').innerHTML = '<span>总共 ' + visible.length + ' 条数据</span><button type="button" data-alarm-page="prev" aria-label="上一页"' + (page <= 1 ? ' disabled' : '') + '>‹</button><span aria-current="page">' + page + '</span><button type="button" data-alarm-page="next" aria-label="下一页"' + (page >= totalPages ? ' disabled' : '') + '>›</button><select data-alarm-page-size aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (size === pageSize ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-alarm-jump aria-label="跳至页码" min="1" max="' + totalPages + '" value="' + page + '"> 页</label>';
  }
  function resetPageAndRender() { page = 1; renderRows(); document.querySelector('[data-alarm-scroll]').scrollTop = 0; }
  function refresh() {
    const current = model.list(), signature = current.map(alert => [alert.id, alert.status, alert.lastOccurredAt, alert.occurrenceCount].join(':')).join('|');
    if (signature === lastSignature) return;
    lastSignature = signature; alarms = current; renderKpis(); renderRows();
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('[data-alarm-category]').innerHTML = ui.categoryOptions('');
    refresh();
    ['search', 'severity', 'status', 'category'].forEach(key => document.querySelector('[data-alarm-' + key + ']').addEventListener(key === 'search' ? 'input' : 'change', resetPageAndRender));
    document.querySelector('[data-alarm-reset]').addEventListener('click', () => { ['search', 'severity', 'status', 'category'].forEach(key => { document.querySelector('[data-alarm-' + key + ']').value = ''; }); resetPageAndRender(); });
    const pagination = document.querySelector('[data-alarm-pagination]');
    pagination.addEventListener('click', event => {
      const button = event.target.closest('[data-alarm-page]'); if (!button || button.disabled) return;
      const action = button.dataset.alarmPage; page += action === 'prev' ? -1 : 1;
      renderRows(); document.querySelector('[data-alarm-scroll]').scrollTop = 0;
      document.querySelector('[data-alarm-page="' + action + '"]')?.focus({ preventScroll: true });
    });
    function changePagination(event) {
      const size = event.target.matches('[data-alarm-page-size]'), jump = event.target.matches('[data-alarm-jump]');
      if (!size && !jump) return;
      if (size) { pageSize = Number(event.target.value); page = 1; } else page = Math.max(1, Math.trunc(Number(event.target.value)) || 1);
      renderRows(); document.querySelector('[data-alarm-scroll]').scrollTop = 0;
      pagination.querySelector(size ? '[data-alarm-page-size]' : '[data-alarm-jump]').focus({ preventScroll: true });
    }
    pagination.addEventListener('change', changePagination);
    pagination.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.matches('[data-alarm-jump]')) { event.preventDefault(); changePagination(event); } });
    document.querySelectorAll('[data-alarm-close]').forEach(button => button.addEventListener('click', () => window.PlatformContentLayers.close(document.querySelector('[data-alarm-drawer]'))));
    window.addEventListener('platform-alarms-changed', refresh); window.addEventListener('focus', refresh);
    window.setInterval(refresh, 1000);
  });
}());
