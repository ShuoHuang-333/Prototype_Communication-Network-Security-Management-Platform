/* In-page business layers and table paging. No network navigation or collection. */
(function () {
  "use strict";
  const stack = [];
  const background = new Map();
  const pagers = new WeakMap();
  const inlineStates = new WeakMap();
  let serial = 0;
  const focusSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]';

  function focusables(root) {
    return Array.from(root.querySelectorAll(focusSelector)).filter(node => !node.closest('[hidden], [inert]'));
  }
  function syncBackground() {
    background.forEach((inert, node) => { node.inert = inert; });
    if (!stack.length) { background.clear(); return; }
    let branch = stack[stack.length - 1].node;
    const canvas = document.getElementById('prototype-canvas');
    while (branch && branch !== canvas) {
      const parent = branch.parentElement;
      if (!parent) break;
      Array.from(parent.children).forEach(node => {
        if (node === branch || node.tagName === 'SCRIPT') return;
        if (!background.has(node)) background.set(node, node.inert);
        node.inert = true;
      });
      branch = parent;
    }
  }
  function open(node, options) {
    options = options || {};
    const existing = stack.some(item => item.node === node);
    if (!existing) stack.push({ node, trigger: options.trigger || document.activeElement, onClose: options.onClose });
    node.hidden = false;
    syncBackground();
    if (existing) return;
    const target = options.focus || focusables(node)[0] || node.querySelector('[role="dialog"]');
    if (target) { if (!target.matches(focusSelector)) target.tabIndex = -1; target.focus({ preventScroll: true }); }
  }
  function close(node, restoreFocus) {
    if (node.hasAttribute('data-content-inline-pane')) { closeInline(node, restoreFocus); return; }
    Array.from(node.querySelectorAll('[data-content-inline-pane]')).reverse().forEach(pane => closeInline(pane, false));
    const index = stack.findIndex(item => item.node === node);
    if (index < 0) { node.hidden = true; return; }
    const entry = stack[index];
    stack.splice(index).forEach(item => { item.node.hidden = true; });
    syncBackground();
    if (restoreFocus !== false && entry.trigger && entry.trigger.isConnected && !entry.trigger.closest('[hidden], [inert]')) entry.trigger.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', event => {
    // Column filter editors handle Escape before closing their containing layer.
    if (event.key === 'Escape' && event.target.closest('[data-table-popover-open]')) return;
    const headerView = event.target.closest('[data-pb-view], [data-unified-alarm-view], [data-pv-view], [data-pao-view], [data-pae-view], [data-space-portrait-content]');
    if (event.key === 'Escape' && headerView?.querySelector('[data-pb-filter-form], [data-pb-filter-menu], [data-unified-filter-panel]:not([hidden]), [data-pv-filter-panel]:not([hidden]), [data-pao-custom-form]:not([hidden]), [data-pae-filter-panel]:not([hidden]), [data-space-assets-filter-panel]:not([hidden])')) return;
    const inline = document.activeElement.closest('[data-content-inline-pane]');
    if (inline && event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeInline(inline); return; }
    if (inline && event.key === 'Tab') {
      event.stopImmediatePropagation();
      const nodes = focusables(inline), first = nodes[0], last = nodes[nodes.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      return;
    }
    const entry = stack[stack.length - 1];
    if (!entry) return;
    // Existing business dialogs may open their own confirmation or child drawer.
    const focusedDialog = document.activeElement.closest('[role="dialog"], [role="alertdialog"]');
    const ownedDialog = entry.node.querySelector('[role="dialog"], [role="alertdialog"]');
    if (focusedDialog && focusedDialog !== ownedDialog) return;
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopImmediatePropagation();
      if (entry.onClose) entry.onClose(); else close(entry.node);
    } else if (event.key === 'Tab') {
      event.stopImmediatePropagation();
      const nodes = focusables(entry.node), first = nodes[0], last = nodes[nodes.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !nodes.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !nodes.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
    }
  }, true);

  function paginate(table, options) {
    options = options || {};
    let pager = pagers.get(table);
    if (pager) { pager.update(); return pager; }
    const nav = document.createElement('nav');
    nav.className = 'content-pagination';
    nav.setAttribute('aria-label', options.label || '表格分页');
    nav.innerHTML = '<span data-content-total aria-live="polite"></span><button type="button" data-content-prev aria-label="上一页">‹</button><span data-content-page aria-current="page"></span><button type="button" data-content-next aria-label="下一页">›</button><select data-content-size aria-label="每页条数"><option value="20" selected>20条/页</option><option value="50">50条/页</option><option value="100">100条/页</option></select><label>跳至 <input type="number" data-content-jump min="1" value="1" aria-label="跳至页码"> 页</label>';
    const container = options.container || (table.parentElement.matches('.monitor-table-scroll, .sa-table-wrap, .asset-model-table-wrap, .asset-portrait-table-wrap') ? table.parentElement : table);
    container.after(nav);
    let rows = [], empty = [], query = '', page = 1, size = 20, pages = 1;
    const field = key => nav.querySelector('[data-content-' + key + ']');
    function render() {
      const filtered = rows.filter(row => !query || row.textContent.toLowerCase().includes(query));
      pages = Math.max(1, Math.ceil(filtered.length / size)); page = Math.max(1, Math.min(page, pages));
      const visible = new Set(filtered.slice((page - 1) * size, page * size));
      rows.forEach(row => { row.hidden = !visible.has(row); });
      empty.forEach(row => { row.hidden = filtered.length > 0; });
      field('total').textContent = '总共 ' + filtered.length + ' 条数据'; field('page').textContent = page;
      field('prev').disabled = page === 1; field('next').disabled = page === pages;
      field('jump').value = page; field('jump').max = pages; field('jump').disabled = filtered.length === 0;
      options.onPageChange?.([...visible]);
      return filtered.length;
    }
    function move(value) {
      page = Math.trunc(Number(value)) || 1; render();
      if (container !== table) container.scrollTop = 0;
    }
    field('prev').addEventListener('click', () => move(page - 1));
    field('next').addEventListener('click', () => move(page + 1));
    field('size').addEventListener('change', () => { size = Number(field('size').value); move(1); });
    field('jump').addEventListener('change', () => move(field('jump').value));
    field('jump').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); move(field('jump').value); } });
    pager = {
      update(reset) {
        const all = Array.from(table.querySelectorAll('tbody > tr'));
        empty = all.filter(row => row.hasAttribute('data-content-empty') || row.children.length === 1 && Number(row.children[0].getAttribute('colspan')) > 1);
        rows = all.filter(row => !empty.includes(row));
        if (!empty.length && table.querySelector('tbody')) {
          const row = document.createElement('tr'); row.setAttribute('data-content-empty', '');
          const cell = document.createElement('td'); cell.colSpan = table.querySelectorAll('thead tr:last-child th').length || rows[0]?.children.length || 1;
          cell.textContent = '当前条件下没有记录'; cell.className = 'content-pagination-empty';
          row.appendChild(cell); table.querySelector('tbody').appendChild(row); empty.push(row);
        }
        if (reset) page = 1;
        return render();
      },
      search(value) { query = String(value).toLowerCase(); page = 1; return render(); }
    };
    pagers.set(table, pager); pager.update(); return pager;
  }
  function paginateTables(root) { return Array.from(root.querySelectorAll('table')).map(table => paginate(table)); }
  function openInline(title, html, trigger) {
    const dialog = trigger?.closest('[role="dialog"]');
    if (!dialog) return null;
    const pane = document.createElement('section');
    pane.className = 'content-inline-pane'; pane.setAttribute('data-content-inline-pane', '');
    pane.innerHTML = '<header class="content-dialog__header"><h3></h3><button type="button" class="button-secondary" data-content-inline-back>← 返回</button></header><div class="content-dialog__body"></div>';
    pane.querySelector('h3').textContent = title;
    pane.querySelector('h3').id = 'content-inline-title-' + (++serial);
    pane.querySelector('.content-dialog__body').innerHTML = html;
    const children = Array.from(dialog.children).map(node => ({ node, inert: node.inert, visibility: node.style.visibility, aria: node.getAttribute('aria-hidden') }));
    const state = { dialog, trigger, children, label: dialog.getAttribute('aria-labelledby'), position: dialog.style.position };
    children.forEach(item => { item.node.inert = true; item.node.style.visibility = 'hidden'; item.node.setAttribute('aria-hidden', 'true'); });
    if (window.getComputedStyle(dialog).position === 'static') dialog.style.position = 'relative';
    dialog.setAttribute('aria-labelledby', pane.querySelector('h3').id);
    dialog.appendChild(pane); inlineStates.set(pane, state);
    pane.querySelector('[data-content-inline-back]').addEventListener('click', () => closeInline(pane));
    pane.querySelector('[data-content-inline-back]').focus({ preventScroll: true });
    return pane;
  }
  function closeInline(pane, restoreFocus) {
    const state = inlineStates.get(pane);
    if (!state) { pane.remove(); return; }
    Array.from(pane.querySelectorAll('[data-content-inline-pane]')).reverse().forEach(child => closeInline(child, false));
    pane.remove(); inlineStates.delete(pane);
    state.children.forEach(item => { item.node.inert = item.inert; item.node.style.visibility = item.visibility; if (item.aria === null) item.node.removeAttribute('aria-hidden'); else item.node.setAttribute('aria-hidden', item.aria); });
    state.dialog.style.position = state.position;
    if (state.label === null) state.dialog.removeAttribute('aria-labelledby'); else state.dialog.setAttribute('aria-labelledby', state.label);
    if (restoreFocus !== false && state.trigger?.isConnected && !state.trigger.disabled && !state.trigger.closest('[hidden], [inert]')) state.trigger.focus({ preventScroll: true });
  }
  function showDetail(title, html, trigger) {
    const layer = document.createElement('div'); layer.className = 'content-layer'; layer.hidden = true;
    layer.innerHTML = '<div class="content-layer__backdrop" data-content-dismiss></div><section class="content-dialog" role="dialog" aria-modal="true"><header class="content-dialog__header"><h3></h3><button type="button" class="content-dialog__close" data-content-dismiss aria-label="关闭详情">×</button></header><div class="content-dialog__body"></div></section>';
    const heading = layer.querySelector('h3'); heading.id = 'content-detail-title-' + (++serial); heading.textContent = title;
    layer.querySelector('[role="dialog"]').setAttribute('aria-labelledby', heading.id);
    layer.querySelector('.content-dialog__body').innerHTML = html;
    (document.querySelector('main') || document.getElementById('prototype-canvas')).appendChild(layer);
    const dismiss = () => { close(layer); layer.remove(); };
    layer.querySelectorAll('[data-content-dismiss]').forEach(button => button.addEventListener('click', dismiss));
    paginateTables(layer); open(layer, { trigger, onClose: dismiss }); return layer;
  }
  window.PlatformContentLayers = Object.freeze({ open, close, openInline, closeInline, paginate, paginateTables, showDetail });
}());
