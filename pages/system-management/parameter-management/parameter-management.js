/* Screenshot-derived initial records; browser-local editing only. No collection or server writes. */
(function () {
  'use strict';
  const ui = window.SystemManagementUI, esc = ui.esc;
  const storageKey = 'platform-system-gateway-groups-v1';
  const initialRows = [
    { id: 'gateway-5', code: '5', name: 'qqqqq', securityZone: 'Ⅰ区', plane: '骨干网一平面' },
    { id: 'gateway-4', code: '4', name: 'xxxxxx', securityZone: 'Ⅰ区', plane: '骨干网一平面' },
    { id: 'gateway-3', code: '3', name: '', securityZone: '', plane: '' },
    { id: 'gateway-2', code: '2', name: '', securityZone: '', plane: '' },
    { id: 'gateway-1', code: '1', name: 'wsada', securityZone: 'Ⅰ区', plane: '骨干网一平面' }
  ];
  const zones = ['Ⅰ区'];
  const planes = ['骨干网一平面'];
  const columns = window.TableColumnControls.create([
    { label: '操作', controls: false },
    { label: '网关机组编码', key: 'code', filterKind: 'text', sortable: true, kind: 'number' },
    { label: '网关机组名称', key: 'name', filterKind: 'text', sortable: true },
    { label: '安全区', key: 'securityZone', filterKind: 'enum', sortable: true, kind: 'number', sortValue: row => ({ 'Ⅰ区': 1, 'Ⅱ区': 2, 'Ⅲ区': 3, 'Ⅳ区': 4, 'I区': 1, 'II区': 2, 'III区': 3, 'IV区': 4 }[row.securityZone] ?? null) },
    { label: '平面', key: 'plane', filterKind: 'enum', sortable: true, kind: 'number', sortValue: row => ({ '骨干网一平面': 1, '骨干网二平面': 2 }[row.plane] ?? null) }
  ]);
  const table = document.querySelector('[data-parameter-table]');
  const paging = document.querySelector('[data-parameter-pagination]');
  const filterButton = document.querySelector('[data-parameter-filter]');
  let rows = readRows(), page = 1, size = 20, filterMenu = null;

  function readRows() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && saved.version === 1 && Array.isArray(saved.rows) && saved.rows.every(row => row && ['id', 'code', 'name', 'securityZone', 'plane'].every(key => typeof row[key] === 'string') && /^[1-9]\d{0,11}$/.test(row.code)) && new Set(saved.rows.map(row => row.id)).size === saved.rows.length && new Set(saved.rows.map(row => row.code)).size === saved.rows.length) return saved.rows;
    } catch (_) { /* Unavailable storage falls back to the in-memory records. */ }
    return initialRows.map(row => ({ ...row }));
  }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 1, rows })); return true; }
    catch (_) { ui.notify('更改已应用，当前浏览器无法保留此更改。'); return false; }
  }
  function cell(value) { return value ? esc(value) : '<span class="parameter-missing">—</span>'; }
  function restoreRowFocus(id) {
    const button = id && Array.from(table.querySelectorAll('[data-parameter-edit]')).find(node => node.dataset.parameterEdit === id);
    (button || document.querySelector('[data-parameter-add]')).focus({ preventScroll: true });
  }
  function render() {
    const filtered = columns.apply(rows);
    page = Math.max(1, Math.min(page, Math.ceil(filtered.length / size) || 1));
    const current = filtered.slice((page - 1) * size, page * size);
    table.innerHTML = columns.header() + '<tbody>' + (current.length ? current.map(row => '<tr data-parameter-row="' + esc(row.id) + '"><td><button type="button" class="sm-icon-button" data-parameter-edit="' + esc(row.id) + '" aria-label="编辑网关机组 ' + esc(row.code) + '" title="编辑">' + ui.icon('edit') + '</button><button type="button" class="sm-icon-button" data-danger data-parameter-delete="' + esc(row.id) + '" aria-label="删除网关机组 ' + esc(row.code) + '" title="删除">' + ui.icon('trash') + '</button></td><td>' + esc(row.code) + '</td><td>' + cell(row.name) + '</td><td>' + cell(row.securityZone) + '</td><td>' + cell(row.plane) + '</td></tr>').join('') : '<tr><td colspan="5" class="sm-empty">当前条件下没有网关机组</td></tr>') + '</tbody>';
    columns.bind(table, () => { page = 1; render(); });
    ui.pager(paging, { total: filtered.length, page, size, onChange(nextPage, nextSize) { page = nextPage; size = nextSize; render(); document.querySelector('[data-parameter-scroll]').scrollTop = 0; } });
  }
  function selectOptions(options, selected) {
    const available = selected && !options.includes(selected) ? [selected, ...options] : options;
    return '<option value="">请选择</option>' + available.map(value => '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(value) + '</option>').join('');
  }
  function edit(row, trigger) {
    closeFilterMenu(false); columns.close(false);
    const isNew = !row;
    const value = row || { code: '', name: '', securityZone: '', plane: '' };
    ui.modal({
      title: isNew ? '新增网关机组' : '编辑网关机组', trigger, width: 760, submitLabel: '保存',
      html: '<div class="sm-form"><label class="sm-field"><span>网关机组编码 <b class="parameter-required" aria-hidden="true">*</b></span><input type="text" name="code" value="' + esc(value.code) + '" required maxlength="12" inputmode="numeric" autocomplete="off" aria-describedby="parameter-code-hint"><small id="parameter-code-hint">请输入不重复的正整数编码</small></label><label class="sm-field"><span>网关机组名称 <b class="parameter-required" aria-hidden="true">*</b></span><input type="text" name="name" value="' + esc(value.name) + '" required maxlength="100" autocomplete="off"></label><label class="sm-field"><span>安全区</span><select name="securityZone">' + selectOptions(zones, value.securityZone) + '</select></label><label class="sm-field"><span>平面</span><select name="plane">' + selectOptions(planes, value.plane) + '</select></label><p class="parameter-form-note">标记 * 的字段为必填项。</p><p class="sm-form-error" data-parameter-form-error role="alert"></p></div>',
      onSubmit(form, api) {
        const code = form.elements.code.value.trim(), name = form.elements.name.value.trim();
        const error = form.querySelector('[data-parameter-form-error]');
        if (!/^[1-9]\d{0,11}$/.test(code)) { error.textContent = '网关机组编码须为 1～12 位正整数。'; form.elements.code.focus(); return; }
        if (rows.some(item => item.id !== row?.id && BigInt(item.code || '0') === BigInt(code))) { error.textContent = '该网关机组编码已存在，请输入其他编码。'; form.elements.code.focus(); return; }
        if (!name) { error.textContent = '请输入网关机组名称。'; form.elements.name.focus(); return; }
        const next = { id: row?.id || 'gateway-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), code, name, securityZone: form.elements.securityZone.value, plane: form.elements.plane.value };
        if (isNew) rows.unshift(next); else rows = rows.map(item => item.id === row.id ? next : item);
        const saved = persist(); api.close(); render(); restoreRowFocus(next.id); if (saved) ui.notify(isNew ? '网关机组已新增。' : '网关机组已保存。');
      }
    });
  }
  function remove(row, trigger) {
    closeFilterMenu(false); columns.close(false);
    ui.modal({ title: '删除网关机组', trigger, width: 560, danger: true, submitLabel: '删除', html: '<p class="parameter-confirm">确定删除网关机组“' + esc(row.name || row.code) + '”（编码：' + esc(row.code) + '）吗？</p>', onSubmit(form, api) {
      rows = rows.filter(item => item.id !== row.id); const saved = persist(); api.close(); render(); restoreRowFocus(); if (saved) ui.notify('网关机组已删除。');
    } });
  }
  function closeFilterMenu(restore = true) {
    if (!filterMenu) return;
    window.TableFilterPopover.close(filterMenu); filterMenu.remove(); filterMenu = null;
    filterButton.setAttribute('aria-expanded', 'false');
    if (restore) filterButton.focus({ preventScroll: true });
  }
  function toggleFilterMenu() {
    if (filterMenu) { closeFilterMenu(); return; }
    columns.close(false);
    filterMenu = document.createElement('div'); filterMenu.className = 'parameter-filter-menu'; filterMenu.id = 'parameter-filter-menu';
    filterMenu.setAttribute('aria-label', '选择参数筛选字段');
    filterMenu.innerHTML = '<header><strong>选择筛选字段</strong><button type="button" data-parameter-filter-close aria-label="关闭筛选菜单">关闭</button></header>' + [['1', '网关机组编码'], ['2', '网关机组名称'], ['3', '安全区'], ['4', '平面']].map(([index, label]) => '<button type="button" data-parameter-filter-column="' + index + '">' + esc(label) + '</button>').join('');
    document.querySelector('main').appendChild(filterMenu); filterButton.setAttribute('aria-expanded', 'true');
    filterMenu.addEventListener('click', event => {
      const choice = event.target.closest('[data-parameter-filter-column]');
      if (event.target.closest('[data-parameter-filter-close]')) closeFilterMenu();
      if (choice) { const index = choice.dataset.parameterFilterColumn; closeFilterMenu(false); table.querySelector('[data-tcc-filter="' + index + '"]').click(); }
    });
    filterMenu.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeFilterMenu(); } });
    window.TableFilterPopover.open(filterMenu, filterButton, { width: 280, maxHeight: 340 });
    filterMenu.querySelector('button').focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', event => { if (filterMenu && !filterMenu.contains(event.target) && !filterButton.contains(event.target)) closeFilterMenu(false); }, true);
  table.addEventListener('click', event => {
    const target = event.target.closest('[data-parameter-edit], [data-parameter-delete]'); if (!target) return;
    const row = rows.find(item => item.id === (target.dataset.parameterEdit || target.dataset.parameterDelete)); if (!row) return;
    if (target.hasAttribute('data-parameter-edit')) edit(row, target); else remove(row, target);
  });
  document.querySelectorAll('[data-parameter-icon]').forEach(node => { node.innerHTML = ui.icon(node.dataset.parameterIcon); });
  document.querySelector('[data-parameter-add]').addEventListener('click', event => edit(null, event.currentTarget));
  document.querySelector('[data-parameter-refresh]').addEventListener('click', () => { closeFilterMenu(false); columns.close(false); rows = readRows(); render(); ui.notify('列表已刷新。'); });
  document.querySelector('[data-parameter-reset]').addEventListener('click', () => { closeFilterMenu(false); columns.close(false); columns.reset(); page = 1; render(); });
  document.querySelector('[data-parameter-current]').addEventListener('click', () => { closeFilterMenu(false); table.focus({ preventScroll: true }); });
  document.querySelectorAll('[data-parameter-unavailable]').forEach(button => button.addEventListener('click', () => ui.notify(button.textContent.trim() + '暂不可用。')));
  filterButton.addEventListener('click', toggleFilterMenu);
  render();
}());
