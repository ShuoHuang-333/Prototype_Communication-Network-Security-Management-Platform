(function () {
  'use strict';
  const { inventory, escapeHtml } = window.SecurityMonitoringDemo;
  const coverage = inventory.region === "shanghai" ? "全市" : "全省";
  const model = window.PlatformProvinceAlarms;
  const ui = window.PlatformAlarmUI;
  const columnLabels=['','序号','开始时间','最新时间','告警名称','告警类型','描述','告警等级','发起资产','受影响资产','上报设备','采集设备','区域','安全区','处置状态','操作'];
  const columnKeys=['','','occurredAt','lastOccurredAt','title','categoryLabel','description','severity','initiatingAsset','affectedAsset','reportingDevice','collectingDevice','siteLabel','securityZone','status',''];
  const columns=window.TableColumnControls.create(columnLabels.map((label,index)=>({label,controls:index>1&&index<15,filterKind:[2,3].includes(index)?'date':[4,5,7,10,11,12,13,14].includes(index)?'enum':'text',searchValue:row=>{const v=row[columnKeys[index]]||(index===8?row.sourceAsset:index===9?row.asset:null);return v&&typeof v==='object'?[v.name,v.id,v.ip,v.managementIp,v.networkInfo?.managementIp].filter(Boolean).join(' '):v;},sortable:[2,3,7].includes(index),sortValue:row=>index===7?({紧急:4,重要:3,一般:2,告知:1}[row.severity]??null):row[columnKeys[index]],value:row=>{
    const v=row[columnKeys[index]] || (index===8?row.sourceAsset:index===9?row.asset:null);
    return typeof v==='object'&&v ? v.networkInfo?.managementIp||v.managementIp||v.ip||v.name||'未取得' : v??'未取得';
  }})), { defaultSort:{index:3,direction:'desc'} });
  function columnHeader(){return columns.header().replace('<th scope="col"></th>','<th scope="col"><input type="checkbox" data-alarm-select-page aria-label="选择当前页告警"></th>');}
  const chartColumns = { region:12, severity:7, status:14, category:5 };
  const statusSeries = [
    { label: '未确认', color: 'var(--color-chart-orange)' },
    { label: '处置中', color: 'var(--color-chart-blue)' },
    { label: '处置完成', color: 'var(--color-chart-green)' }
  ];
  const severitySeries = [
    { label: '紧急', color: 'var(--color-chart-red)' },
    { label: '重要', color: 'var(--color-chart-orange)' },
    { label: '一般', color: 'var(--color-chart-blue)' },
    { label: '告知', color: 'var(--color-chart-green)' }
  ];
  const categoryColors = {
    architecture: 'var(--color-chart-blue)', baseline: 'var(--color-chart-purple)',
    operation: 'var(--color-chart-green)', maintenance: 'var(--color-chart-orange)', network_attack: 'var(--color-chart-red)'
  };
  let alarms = [], pageSize = 20, page = 1, lastSignature = null, unavailable = false;
  const selected = new Set();
  const percentage = count => (alarms.length ? count / alarms.length * 100 : 0).toFixed(1) + '%';
  function filterButton(key, value, count, content, className, style) {
    const label = key === 'category' ? model.categoryLabel(value) : key === 'region' ? alarms.find(alert => alert.siteId === value)?.siteLabel || value : value;
    const description = label + '，' + count + ' 条，占' + coverage + ' ' + percentage(count);
    return '<button type="button" class="alarm-chart-button ' + className + '" data-alarm-chart-filter="' + key + '" data-alarm-chart-value="' + escapeHtml(value) + '" data-count="' + count + '" aria-label="' + escapeHtml('按' + label + '筛选告警列表，' + count + ' 条，占' + coverage + ' ' + percentage(count)) + '" title="' + escapeHtml(description + '；点击筛选列表，再次点击取消') + '" aria-controls="alarm-results" aria-pressed="false"' + (style ? ' style="' + style + '"' : '') + '>' + content + '</button>';
  }
  document.querySelector("main").setAttribute("aria-label", coverage + "告警监视");
  document.querySelector("[data-alarm-overview]").setAttribute("aria-label", coverage + "告警分布，点击图表筛选列表");
  document.querySelector("[data-alarm-detail-coverage]").textContent = coverage + "告警 / ";
  const overviewIcons = {
    '告警统计': '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 6M12 12H3"/>',
    '级别分布': '<path d="M4 20V13h4v7M10 20V4h4v16M16 20V9h4v11M2 20h20"/>',
    '类型占比': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    '区域分布TOP5': '<path d="M4 3v18h18M8 6h9M8 11h13M8 16h6"/>'
  };
  function card(title, hint, body, foot) {
    const icon = '<svg class="alarm-summary-icon" viewBox="0 0 24 24" aria-hidden="true">' + overviewIcons[title] + '</svg>';
    return '<article class="alarm-summary-card' + (foot ? '' : ' alarm-summary-card--no-foot') + '"><header class="alarm-summary-head"><h3>' + icon + title + '</h3>' + (hint ? '<span>' + hint + '</span>' : '') + '</header>' + body + (foot ? '<footer class="alarm-summary-foot">' + foot + '</footer>' : '') + '</article>';
  }
  function chartValue(key,value) {
    return key === 'category' ? model.categoryLabel(value) : key === 'region' ? alarms.find(alert=>alert.siteId===value)?.siteLabel || value : value;
  }
  function syncChartFilters() {
    document.querySelectorAll('[data-alarm-chart-filter]').forEach(button => {
      const key=button.dataset.alarmChartFilter, chosen=columns.getFilter(chartColumns[key]);
      const active=Array.isArray(chosen) && chosen.includes(chartValue(key,button.dataset.alarmChartValue));
      button.setAttribute('aria-pressed', String(active));
      button.disabled = Number(button.dataset.count) === 0 && !active;
    });
  }
  function renderConditions() {
    const conditions=columns.conditions(), host=document.querySelector('[data-alarm-conditions]');
    host.hidden=!conditions.length;
    host.innerHTML=conditions.map(condition=>'<button type="button" data-alarm-clear-column="'+condition.index+'" aria-label="移除'+escapeHtml(condition.label)+'条件" title="'+escapeHtml(condition.label+'：'+condition.text)+'">'+escapeHtml(condition.label+'：'+condition.text)+' <span aria-hidden="true">×</span></button>').join('');
    document.querySelector('[data-alarm-filter]').classList.toggle('is-active',!!conditions.length);
  }
  function renderOverview() {
    const overview = document.querySelector('[data-alarm-overview]');
    const focused = overview.contains(document.activeElement) ? document.activeElement : null;
    const focusedKey = focused?.dataset.alarmChartFilter, focusedValue = focused?.dataset.alarmChartValue;
    const total = alarms.length;
    const statuses = statusSeries.map(item => ({ ...item, count: alarms.filter(alert => alert.status === item.label).length }));
    const levels = severitySeries.map(item => ({ ...item, count: alarms.filter(alert => alert.severity === item.label).length }));
    const categories = model.categories.map(item => ({ ...item, color: categoryColors[item.code], count: alarms.filter(alert => alert.categoryCode === item.code).length }));
    const regions = new Map();
    alarms.forEach(alert => {
      if (!regions.has(alert.siteId)) regions.set(alert.siteId, { id: alert.siteId, label: alert.siteLabel, count: 0, urgent: 0 });
      const region = regions.get(alert.siteId); region.count++; if (alert.severity === '紧急') region.urgent++;
    });
    const ranking = Array.from(regions.values()).sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, 'zh-CN')).slice(0, 5);
    const maxLevel = Math.max(1, ...levels.map(item => item.count));
    const maxRegion = Math.max(1, ...ranking.map(item => item.count));
    const completed = statuses.find(item => item.label === '处置完成').count;
    let offset = 0;
    const segments = statuses.map(item => {
      const length = total ? item.count / total * 100 : 0;
      const segment = length ? '<circle cx="72" cy="72" r="58" fill="none" stroke="' + item.color + '" stroke-width="10" pathLength="100" stroke-dasharray="' + length + ' ' + (100 - length) + '" stroke-dashoffset="' + -offset + '" transform="rotate(-90 72 72)"></circle>' : '';
      offset += length; return segment;
    }).join('');
    const statusBody = '<div class="alarm-status-body"><div class="alarm-status-donut"><svg viewBox="0 0 144 144" role="img" aria-label="' + escapeHtml(statuses.map(item => item.label + ' ' + item.count + ' 条').join('，')) + '"><circle cx="72" cy="72" r="58" fill="none" stroke="var(--color-divider)" stroke-width="10"></circle>' + segments + '</svg><div class="alarm-status-total"><strong data-alarm-total>' + total + '</strong><span>' + (total ? '告警总数 / 条' : '暂无告警') + '</span></div></div><div class="alarm-status-legend">' + statuses.map(item => filterButton('status', item.label, item.count, '<span><i class="alarm-chart-dot" aria-hidden="true"></i>' + item.label + '</span><strong>' + item.count + '</strong><small>' + percentage(item.count) + '</small>', 'alarm-status-row', '--chart-color:' + item.color)).join('') + '</div></div>';
    const levelBody = '<div class="alarm-level-chart" aria-label="告警级别数量，柱高按最大级别数量比较">' + levels.map(item => filterButton('severity', item.label, item.count, '<span class="alarm-level-track"><span class="alarm-level-bar" style="--bar-height:' + (item.count / maxLevel * 100) + '%"><strong>' + item.count + '</strong></span></span><span class="alarm-level-label">' + item.label + '<small>' + percentage(item.count) + '</small></span>', 'alarm-level-column', '--chart-color:' + item.color)).join('') + '</div>';
    const categoryBody = '<div class="alarm-bars">' + categories.map(item => filterButton('category', item.code, item.count, '<span>' + escapeHtml(item.label) + '</span><span class="alarm-bar-track" aria-hidden="true"><i class="alarm-bar-fill" style="--bar-width:' + percentage(item.count) + '"></i></span><strong>' + item.count + '</strong><small>' + percentage(item.count) + '</small>', 'alarm-bar-row', '--chart-color:' + item.color)).join('') + '</div>';
    const regionBody = ranking.length ? '<div class="alarm-bars">' + ranking.map((item, index) => filterButton('region', item.id, item.count, '<span>' + (index + 1) + '</span><span class="alarm-region-label">' + escapeHtml(item.label) + '</span><span class="alarm-bar-track" aria-hidden="true"><span class="alarm-region-fill" style="--bar-width:' + (item.count / maxRegion * 100) + '%;--urgent-width:' + (item.urgent / item.count * 100) + '%"><i class="is-urgent"></i><i class="is-other"></i></span></span><strong>' + item.count + '</strong><small>紧急 ' + item.urgent + '</small>', 'alarm-region-row')).join('') + '</div>' : '<div class="alarm-chart-empty">暂无区域告警</div>';
    overview.innerHTML = card('告警统计', '', statusBody, '<span>未完成 <b>' + (total - completed) + '</b> 条</span><span>完成率 <b>' + percentage(completed) + '</b></span>') +
      card('级别分布', '单位：条', levelBody, '<span>紧急未确认 <b>' + alarms.filter(alert => alert.severity === '紧急' && alert.status === '未确认').length + '</b> 条</span><span>紧急处置中 <b>' + alarms.filter(alert => alert.severity === '紧急' && alert.status === '处置中').length + '</b> 条</span>') +
      card('类型占比', '单位：条', categoryBody) +
      card('区域分布TOP5', '<span class="alarm-region-key"><i aria-hidden="true"></i>紧急<i aria-hidden="true"></i>其他</span>', regionBody);
    overview.setAttribute('aria-busy', 'false');
    const latest = alarms.reduce((time, alert) => alert.lastOccurredAt && alert.lastOccurredAt !== '未取得' && alert.lastOccurredAt > time ? alert.lastOccurredAt : time, '');
    document.querySelector('[data-alarm-latest]').textContent = '最近发现 ' + (latest || '未取得');
    syncChartFilters();
    if (focusedKey) {
      const replacement = Array.from(overview.querySelectorAll('[data-alarm-chart-filter]')).find(button => button.dataset.alarmChartFilter === focusedKey && button.dataset.alarmChartValue === focusedValue && !button.disabled);
      (replacement || document.querySelector('[data-alarm-filter]')).focus({ preventScroll: true });
    }
  }
  function syncSelection() {
    const checks = Array.from(document.querySelectorAll('[data-alarm-select]'));
    const selectedOnPage = checks.filter(checkbox => selected.has(checkbox.dataset.alarmSelect)).length;
    const selectPage = document.querySelector('[data-alarm-select-page]');
    selectPage.checked = !!checks.length && selectedOnPage === checks.length;
    selectPage.indeterminate = selectedOnPage > 0 && selectedOnPage < checks.length;
    selectPage.disabled = !checks.length;
    checks.forEach(checkbox => {
      checkbox.checked = selected.has(checkbox.dataset.alarmSelect);
      checkbox.closest('tr').classList.toggle('is-selected-alarm', checkbox.checked);
    });
    const picked = alarms.filter(alert => selected.has(alert.id));
    document.querySelector('[data-alarm-selected-count]').textContent = '已选择 ' + picked.length + ' 条告警';
    document.querySelector('[data-alarm-batch-confirm]').disabled = !picked.some(alert => alert.status === '未确认');
    document.querySelector('[data-alarm-batch-dispose]').disabled = !picked.length || picked.some(alert => alert.status !== '处置中');
  }
  function renderPagination(total, disabled = false) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const pagination = document.querySelector('[data-alarm-pagination]');
    pagination.hidden = false;
    pagination.innerHTML = '<span>总共 ' + total + ' 条数据</span><button type="button" data-alarm-page="prev" aria-label="上一页"' + (disabled || page <= 1 ? ' disabled' : '') + '>‹</button><span aria-current="page">' + page + '</span><button type="button" data-alarm-page="next" aria-label="下一页"' + (disabled || page >= totalPages ? ' disabled' : '') + '>›</button><select data-alarm-page-size aria-label="每页条数"' + (disabled ? ' disabled' : '') + '>' + [20, 50, 100].map(size => '<option value="' + size + '"' + (size === pageSize ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-alarm-jump aria-label="跳至页码" min="1" max="' + totalPages + '" value="' + page + '"' + (!total || disabled ? ' disabled' : '') + '> 页</label>';
  }
  function renderRows() {
    const columnTable=document.querySelector('[data-alarm-table]');
    if(columnTable?.querySelector('thead')) columnTable.querySelector('thead').outerHTML=columnHeader();
    columns.bind(columnTable,resetPageAndRender);
    columns.bindToolbar(document.querySelector('[data-alarm-filter]'),columnTable,resetPageAndRender);
    renderConditions();
    if (unavailable) { refresh(); return; }
    const visible = columns.apply(alarms);
    const visibleIds=new Set(visible.map(alert=>alert.id));
    selected.forEach(id=>{if(!visibleIds.has(id))selected.delete(id);});
    const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
    page = Math.max(1, Math.min(page, totalPages));
    const start = (page - 1) * pageSize, rows = visible.slice(start, start + pageSize);
    document.querySelector('[data-alarm-rows]').innerHTML = rows.map((alert, index) => '<tr data-alarm-id="' + escapeHtml(alert.id) + '"><td><input type="checkbox" data-alarm-select="' + escapeHtml(alert.id) + '" aria-label="选择告警 ' + escapeHtml(alert.id) + '"></td><td>' + (start + index + 1) + '</td>' + ui.alarmCells(alert) + '</tr>').join('') || '<tr data-content-empty><td colspan="' + ui.columnCount + '" class="monitor-empty">当前筛选条件下没有告警。</td></tr>';
    renderPagination(visible.length);
    syncSelection();
    syncChartFilters();
  }
  function resetPageAndRender() { selected.clear(); page = 1; renderRows(); document.querySelector('[data-alarm-scroll]').scrollTop = 0; }
  function refresh(force = false) {
    try {
      const current = model.list();
      const signature = JSON.stringify(current.map(alert => [alert.id, ui.alarmCells(alert), alert.categoryCode, alert.siteId, alert.targetName, alert.occurrenceCount]));
      if (force !== true && signature === lastSignature) return;
      alarms = current; unavailable = false;
      const available = new Set(alarms.map(alert => alert.id));
      selected.forEach(id => { if (!available.has(id)) selected.delete(id); });
      renderOverview(); renderRows();
      document.querySelector('[data-alarm-pagination]').hidden = false;
      lastSignature = signature;
    } catch (error) {
      lastSignature = null; alarms = [];
      if (unavailable) return;
      unavailable = true;
      console.error('告警汇总失败', error);
      const overview = document.querySelector('[data-alarm-overview]');
      overview.setAttribute('aria-busy', 'false');
      overview.innerHTML = '<div class="alarm-overview-state" role="status"><span>告警汇总暂不可用</span><button type="button" class="button-secondary" data-alarm-retry>重试</button></div>';
      document.querySelector('[data-alarm-rows]').innerHTML = '<tr data-content-empty><td colspan="' + ui.columnCount + '" class="monitor-empty">告警数据暂不可用，请重试。</td></tr>';
      selected.clear(); page = 1;
      renderPagination(0, true); syncSelection();
      document.querySelector('[data-alarm-latest]').textContent = '最近发现 未取得';
    }
  }
  function openRequestedAlarm(id, trigger) {
    if (!id) return;
    refresh();
    const alert = model.get(id);
    if (!alert) {
      window.PlatformContentLayers.showDetail('告警提示', '<p>该告警暂不可用，请在告警列表中查询。</p>', trigger);
      return;
    }
    // Locate the exact record, including records beyond the first page.
    columns.close(false); columns.reset(); selected.clear();
    const index = columns.apply(alarms).findIndex(item => item.id === id);
    page = Math.max(1, Math.floor(index / pageSize) + 1);
    renderRows();
    const row = Array.from(document.querySelectorAll('[data-alarm-rows] [data-alarm-id]')).find(item => item.dataset.alarmId === id);
    const detailButton = row?.querySelector('[data-unified-alert-action="detail"]');
    if (row) document.querySelector('[data-alarm-scroll]').scrollTop = row.offsetTop - row.parentElement.offsetTop;
    ui.openDetail(alert, detailButton || trigger, { layer: document.querySelector('[data-alarm-drawer]') });
    const url = new URL(window.location.href);
    url.searchParams.delete('alarmId');
    window.history.replaceState(null, '', url.href);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const table = document.querySelector('[data-alarm-table]');
    table.innerHTML = ui.colgroupMarkup() + columnHeader() + '<tbody id="alarm-results" data-alarm-rows></tbody>';
    refresh();
    document.querySelector('[data-alarm-reset]').addEventListener('click', () => { columns.close(false); columns.reset(); resetPageAndRender(); });
    document.querySelector('[data-alarm-refresh]').addEventListener('click',()=>{columns.close(false);refresh(true);});
    document.querySelector('[data-alarm-conditions]').addEventListener('click',event=>{const button=event.target.closest('[data-alarm-clear-column]');if(button){columns.setFilter(Number(button.dataset.alarmClearColumn),null);resetPageAndRender();document.querySelector('[data-alarm-filter]').focus({preventScroll:true});}});
    table.addEventListener('change', event => {
      if (event.target.matches('[data-alarm-select-page]')) {
        document.querySelectorAll('[data-alarm-select]').forEach(checkbox => {
          event.target.checked ? selected.add(checkbox.dataset.alarmSelect) : selected.delete(checkbox.dataset.alarmSelect);
        });
      } else if (event.target.matches('[data-alarm-select]')) {
        event.target.checked ? selected.add(event.target.dataset.alarmSelect) : selected.delete(event.target.dataset.alarmSelect);
      } else return;
      syncSelection();
    });
    document.querySelector('[data-alarm-batch-confirm]').addEventListener('click', event => ui.openConfirm(Array.from(selected), event.currentTarget));
    document.querySelector('[data-alarm-batch-dispose]').addEventListener('click', event => ui.openDisposition(Array.from(selected), event.currentTarget));
    document.querySelector('[data-alarm-overview]').addEventListener('click', event => {
      if (event.target.closest('[data-alarm-retry]')) { refresh(); return; }
      const button = event.target.closest('[data-alarm-chart-filter]'); if (!button || button.disabled) return;
      const key=button.dataset.alarmChartFilter,index=chartColumns[key],value=chartValue(key,button.dataset.alarmChartValue),chosen=columns.getFilter(index);
      columns.close(false);
      columns.setFilter(index,Array.isArray(chosen)&&chosen.length===1&&chosen[0]===value?null:[value]);
      resetPageAndRender();
    });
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
    window.addEventListener('platform-open-alarm', event => openRequestedAlarm(event.detail?.id, event.detail?.trigger));
    openRequestedAlarm(new URLSearchParams(window.location.search).get('alarmId'));
    window.setInterval(refresh, 1000);
  });
}());
