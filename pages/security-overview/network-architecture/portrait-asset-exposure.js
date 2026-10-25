/* Asset exposure reads only the records explicitly supplied by its caller.
 * Network adjacency, a subnet, or an upstream device never establishes reachability. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const pending = new Map(), bound = new WeakSet();
  let serial = 0;
  const icons = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    filter: '<path d="M3 4h18l-7 8v7l-4 2V12z"/>',
    refresh: '<path d="M20 5v6h-6M20 11a8 8 0 1 0-1 7"/>',
    reset: '<path d="M4 7v6h6M4 13a8 8 0 1 1 2 5"/>',
    ports: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 9h10v5H7zM8 14v4m4-4v4m4-4v4"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
  const columns = {
    ports: [{ key: 'port', label: '端口号', kind: 'text' }, { key: 'service', label: '服务名称', kind: 'text' }, { key: 'risk', label: '脆弱性评估', kind: 'enum' }],
    peripherals: [{ key: 'interfaceType', label: '接口类型', kind: 'enum' }, { key: 'interfaceName', label: '接口名称', kind: 'text' }, { key: 'deviceName', label: '接入设备名', kind: 'text' }, { key: 'deviceType', label: '接入设备类型', kind: 'enum' }, { key: 'status', label: '接入状态', kind: 'enum' }]
  };
  function known(value) { return value == null || value === '' ? '未取得' : String(value); }
  function riskText(value) { return ['高', '中', '低'].includes(value) ? value + '风险' : known(value); }
  function normalize(options = {}) {
    const ports = Array.isArray(options.ports) ? options.ports.map(port => Array.isArray(port) ? { port: known(port[0]), service: known(port[1]), risk: riskText(port[2]) } : { port: known(port.port), service: known(port.service), risk: riskText(port.risk) }) : null;
    const peripherals = Array.isArray(options.peripherals) ? options.peripherals.map(item => Object.fromEntries(columns.peripherals.map(column => [column.key, known(item[column.key])]))) : null;
    const reachability = {};
    ['internal', 'external'].forEach(key => {
      const list = options.reachability?.[key];
      reachability[key] = Array.isArray(list) ? list.map(item => ({ ip: known(item.ip), name: known(item.name), type: known(item.type) })) : null;
    });
    return { ports, peripherals, reachability };
  }
  function tableState(rows) { return { rows, page: 1, size: 20, filters: {} }; }
  function filterRows(table, key) {
    return (table.rows || []).filter(row => columns[key].every(column => {
      const value = table.filters[column.key];
      return column.kind === 'enum' ? !value?.length || value.includes(row[column.key]) : !value || row[column.key].toLocaleLowerCase().includes(value.toLocaleLowerCase());
    }));
  }
  function fieldActive(table, key) { const value = table.filters[key]; return Array.isArray(value) ? value.length > 0 : !!value; }
  function header(table, key) {
    return '<thead><tr><th class="pae-sequence">序号</th>' + columns[key].map(column => '<th><div class="table-header-cell"><span>' + column.label + '</span><div class="table-header-actions"><button type="button" class="table-header-button' + (fieldActive(table, column.key) ? ' is-active' : '') + '" data-pae-filter-open="' + key + ':' + column.key + '" aria-expanded="false" aria-label="' + (column.kind === 'enum' ? '筛选' : '搜索') + column.label + '" title="' + (column.kind === 'enum' ? '筛选' : '搜索') + column.label + '">' + svg(column.kind === 'enum' ? 'filter' : 'search') + '</button></div></div></th>').join('') + '</tr></thead>';
  }
  function pager(table, key, count) {
    const pages = Math.max(1, Math.ceil(count / table.size));
    return '<footer class="pae-pagination" aria-label="' + (key === 'ports' ? '端口明细' : '外设接入') + '分页"><span>总共 ' + count + ' 条数据</span><button type="button" data-pae-page="' + key + ':' + (table.page - 1) + '" aria-label="上一页"' + (table.page <= 1 ? ' disabled' : '') + '>‹</button><span class="pae-current-page" aria-current="page">' + table.page + '</span><button type="button" data-pae-page="' + key + ':' + (table.page + 1) + '" aria-label="下一页"' + (table.page >= pages ? ' disabled' : '') + '>›</button><select data-pae-size="' + key + '" aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (table.size === size ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-pae-jump="' + key + '" value="' + table.page + '" min="1" max="' + pages + '" aria-label="跳至页码"></label><span>页</span></footer>';
  }
  function tableMarkup(state, key) {
    const table = state[key], rows = filterRows(table, key), pages = Math.max(1, Math.ceil(rows.length / table.size));
    table.page = Math.max(1, Math.min(pages, table.page));
    const start = (table.page - 1) * table.size;
    const active = columns[key].filter(column => fieldActive(table, column.key));
    const conditions = active.length ? '<div class="pae-conditions">' + active.map(column => '<button type="button" data-pae-clear-condition="' + key + ':' + column.key + '">' + column.label + '：' + esc(Array.isArray(table.filters[column.key]) ? table.filters[column.key].join('、') : table.filters[column.key]) + ' ×</button>').join('') + '</div>' : '';
    const empty = active.length ? '没有符合筛选条件的记录' : table.rows === null ? (key === 'ports' ? '未取得开放端口记录' : '未取得外设接入记录') : (key === 'ports' ? '暂无开放端口记录' : '暂无外设接入记录');
    const body = rows.slice(start, start + table.size).map((row, index) => '<tr><td>' + (start + index + 1) + '</td>' + columns[key].map(column => '<td>' + (column.key === 'risk' ? '<span class="pae-risk ' + (/^高|严重/.test(row.risk) ? 'is-high' : /^中/.test(row.risk) ? 'is-medium' : /^低|无风险/.test(row.risk) ? 'is-low' : 'is-unknown') + '">' + esc(row.risk) + '</span>' : '<span class="pae-cell-text" title="' + esc(row[column.key]) + '">' + esc(row[column.key]) + '</span>') + '</td>').join('') + '</tr>').join('') || '<tr class="pae-empty-row"><td colspan="' + (columns[key].length + 1) + '"><div class="pae-table-empty">' + empty + '</div></td></tr>';
    return '<div class="pae-toolbar"><span>' + (key === 'ports' ? '端口明细' : '接入明细') + '</span><div><button type="button" data-pae-refresh="' + key + '">' + svg('refresh') + '刷新</button><button type="button" data-pae-reset="' + key + '">' + svg('reset') + '重置</button></div></div>' + conditions + '<div class="pae-table-scroll"><table class="pae-table" aria-label="' + (key === 'ports' ? '端口明细' : '外设接入') + '">' + header(table, key) + '<tbody>' + body + '</tbody></table></div>' + pager(table, key, rows.length);
  }
  function portSummary(ports) {
    const items = [['开放端口总数', ports?.length ?? '未取得', 'all'], ['高危端口总数', ports ? ports.filter(port => /^高|严重/.test(port.risk)).length : '未取得', 'high'], ['中低危端口总数', ports ? ports.filter(port => /^中|低/.test(port.risk)).length : '未取得', 'medium'], ['其他端口总数', ports ? ports.filter(port => !/^高|严重|中|低/.test(port.risk)).length : '未取得', 'other']];
    return '<div class="pae-port-summary">' + items.map(([label, value, tone]) => '<div class="pae-port-metric pae-port-metric--' + tone + '"><i>' + svg('ports') + '</i><div><strong>' + value + '</strong><span>' + label + '</span></div></div>').join('') + '</div>';
  }
  function emptyReachability(unknown) {
    return '<div class="pae-reach-empty"><svg viewBox="0 0 100 85" aria-hidden="true"><ellipse cx="50" cy="73" rx="34" ry="7"/><path d="m22 30 28-12 28 12v34L50 77 22 64z"/><path d="m22 30 28 13 28-13M50 43v34M22 30l-9 13 28 14 9-14 9 14 28-14-9-13"/><path d="M37 14V8m26 6V8M17 22l-5-4m71 4 5-4"/></svg><span>' + (unknown ? '未取得网络可达记录' : '暂无数据') + '</span></div>';
  }
  function reachabilityMarkup(reachability) {
    return ['internal', 'external'].map(key => {
      const list = reachability[key];
      return '<section class="pae-reach-group" data-pae-reachability="' + key + '"><header><h4>' + (key === 'internal' ? '区域内网络可达' : '区域外网络可达') + '</h4><strong>' + (list ? list.length : '未取得') + '</strong><i aria-hidden="true">' + svg('list') + '</i></header><div class="pae-reach-list" tabindex="0" aria-label="' + (key === 'internal' ? '区域内' : '区域外') + '可达资产">' + (list?.length ? list.map(item => '<article class="pae-reach-asset"><dl><div><dt>IP</dt><dd>' + esc(item.ip) + '</dd></div><div><dt>资产名称</dt><dd>' + esc(item.name) + '</dd></div><div><dt>类型</dt><dd>' + esc(item.type) + '</dd></div></dl></article>').join('') : emptyReachability(list === null)) + '</div></section>';
    }).join('');
  }
  function render(options) {
    const data = normalize(options), id = 'pae-' + (++serial), state = { ports: tableState(data.ports), peripherals: tableState(data.peripherals), active: '', trigger: null };
    pending.set(id, state);
    return '<div class="pae-view" data-pae-view="' + id + '"><section class="asset-portrait-panel pae-panel pae-ports"><header><h3>开放端口</h3></header>' + portSummary(data.ports) + '<div class="pae-table-host" data-pae-table="ports">' + tableMarkup(state, 'ports') + '</div></section><section class="asset-portrait-panel pae-panel pae-peripherals"><header><h3>外设接入</h3></header><div class="pae-table-host" data-pae-table="peripherals">' + tableMarkup(state, 'peripherals') + '</div></section><section class="asset-portrait-panel pae-panel pae-reachability"><header><h3>网络可达</h3></header><div class="pae-reach-groups">' + reachabilityMarkup(data.reachability) + '</div></section></div>';
  }
  function closeFilter(view, state, focus = true) {
    const panel = view.querySelector('[data-pae-filter-panel]');
    if (panel) { window.TableFilterPopover?.close(panel); panel.remove(); }
    const trigger = state.trigger;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    state.active = ''; state.trigger = null;
    if (focus && trigger?.isConnected) trigger.focus({ preventScroll: true });
  }
  function repaint(view, state, key) {
    closeFilter(view, state, false);
    const host = view.querySelector('[data-pae-table="' + key + '"]'), scroll = host.querySelector('.pae-table-scroll')?.scrollLeft || 0;
    host.innerHTML = tableMarkup(state, key);
    host.querySelector('.pae-table-scroll').scrollLeft = scroll;
  }
  function showFilter(view, state, trigger) {
    const name = trigger.dataset.paeFilterOpen;
    if (state.active === name) { closeFilter(view, state); return; }
    closeFilter(view, state, false);
    const [key, field] = name.split(':'), column = columns[key].find(item => item.key === field), value = state[key].filters[field];
    let controls;
    if (column.kind === 'enum') {
      const values = Array.from(new Set((state[key].rows || []).map(row => row[field])));
      controls = '<div class="table-header-filter-fields"><label>查找选项 <input type="search" data-pae-option-search autocomplete="off"></label></div><div class="table-header-filter-options">' + (values.map(item => '<label data-pae-option><input type="checkbox" data-pae-option-value value="' + esc(item) + '"' + (value?.includes(item) ? ' checked' : '') + '><span>' + esc(item) + '</span></label>').join('') || '<span>当前范围无可选值</span>') + '</div>';
    } else controls = '<div class="table-header-filter-fields"><label>' + column.label + '包含 <input type="search" data-pae-filter-text value="' + esc(value || '') + '" placeholder="请输入关键词" autocomplete="off"></label></div>';
    view.insertAdjacentHTML('beforeend', '<form class="table-header-filter-panel pae-filter-panel" data-pae-filter-panel="' + name + '" popover="manual" data-popover-width="280" aria-label="' + column.label + (column.kind === 'enum' ? '筛选' : '搜索') + '"><header class="table-header-filter-title"><strong>' + column.label + '</strong><button type="button" data-pae-filter-close aria-label="关闭筛选">×</button></header>' + controls + '<div class="table-header-filter-actions"><button type="button" data-pae-filter-clear>清除</button><button type="submit">应用</button></div></form>');
    state.active = name; state.trigger = trigger; trigger.setAttribute('aria-expanded', 'true');
    const panel = view.querySelector('[data-pae-filter-panel]');
    window.TableFilterPopover?.open(panel, trigger, { width: 280, maxHeight: 330 });
    panel.querySelector('input, button')?.focus({ preventScroll: true });
  }
  function bind(container) {
    const views = container.matches?.('[data-pae-view]') ? [container] : Array.from(container.querySelectorAll('[data-pae-view]'));
    views.forEach(view => {
      if (bound.has(view)) return;
      const state = pending.get(view.dataset.paeView); if (!state) return;
      pending.delete(view.dataset.paeView); bound.add(view);
      view.addEventListener('click', event => {
        const button = event.target.closest('button'); if (!button || !view.contains(button)) return;
        if (button.hasAttribute('data-pae-filter-open')) showFilter(view, state, button);
        else if (button.hasAttribute('data-pae-filter-close')) closeFilter(view, state);
        else if (button.hasAttribute('data-pae-filter-clear') || button.hasAttribute('data-pae-clear-condition')) {
          const name = button.dataset.paeClearCondition || state.active, [key, field] = name.split(':');
          delete state[key].filters[field]; state[key].page = 1; repaint(view, state, key);
          view.querySelector('[data-pae-filter-open="' + name + '"]')?.focus({ preventScroll: true });
        } else if (button.hasAttribute('data-pae-reset')) {
          const key = button.dataset.paeReset; state[key].filters = {}; state[key].page = 1; repaint(view, state, key);
          view.querySelector('[data-pae-reset="' + key + '"]')?.focus({ preventScroll: true });
        } else if (button.hasAttribute('data-pae-refresh')) {
          const key = button.dataset.paeRefresh; repaint(view, state, key);
          view.querySelector('[data-pae-refresh="' + key + '"]')?.focus({ preventScroll: true });
        } else if (button.hasAttribute('data-pae-page')) {
          const [key, page] = button.dataset.paePage.split(':'); state[key].page = Number(page); repaint(view, state, key);
        }
      });
      view.addEventListener('change', event => {
        const target = event.target;
        if (target.hasAttribute('data-pae-size')) {
          const key = target.dataset.paeSize; state[key].size = [20, 50, 100].includes(Number(target.value)) ? Number(target.value) : 20; state[key].page = 1; repaint(view, state, key);
        } else if (target.hasAttribute('data-pae-jump')) {
          const key = target.dataset.paeJump; state[key].page = Math.trunc(Number(target.value)) || 1; repaint(view, state, key);
        }
      });
      view.addEventListener('input', event => {
        if (!event.target.hasAttribute('data-pae-option-search')) return;
        const query = event.target.value.trim().toLocaleLowerCase();
        view.querySelectorAll('[data-pae-option]').forEach(option => { option.hidden = !option.textContent.toLocaleLowerCase().includes(query); option.style.display = option.hidden ? 'none' : ''; });
      });
      view.addEventListener('submit', event => {
        const panel = event.target.closest('[data-pae-filter-panel]'); if (!panel) return;
        event.preventDefault();
        const name = panel.dataset.paeFilterPanel, [key, field] = name.split(':'), column = columns[key].find(item => item.key === field);
        state[key].filters[field] = column.kind === 'enum' ? Array.from(panel.querySelectorAll('[data-pae-option-value]:checked')).map(input => input.value) : panel.querySelector('[data-pae-filter-text]').value.trim();
        state[key].page = 1; repaint(view, state, key);
        view.querySelector('[data-pae-filter-open="' + name + '"]')?.focus({ preventScroll: true });
      });
      view.addEventListener('keydown', event => {
        if (event.key === 'Escape' && state.active) { event.preventDefault(); event.stopImmediatePropagation(); closeFilter(view, state); }
        if (event.key === 'Enter' && event.target.hasAttribute('data-pae-jump')) { event.preventDefault(); event.target.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      const outside = event => {
        if (!view.isConnected) { document.removeEventListener('pointerdown', outside); return; }
        if (!state.active || event.target.closest('[data-pae-filter-panel]') || event.target.closest('[data-pae-filter-open]')) return;
        closeFilter(view, state, false);
      };
      document.addEventListener('pointerdown', outside);
    });
  }
  window.PortraitAssetExposure = Object.freeze({ render, bind, normalize });
})();
