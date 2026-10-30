/* Local interaction helpers; these pages do not administer a remote identity service. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="m15 5 4 4M5 16l-1 4 4-1L20 7a2.8 2.8 0 0 0-4-4zM12 4H4v16h16v-8"/>',
    refresh: '<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',
    reset: '<path d="M4 9a8 8 0 1 1 0 6M4 4v5h5M12 8v5l3 2"/>',
    filter: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
    enable: '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    disable: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    key: '<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-3-3 3-3m-6 0 3-3"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] || paths.filter)+'</svg>';
  let noticeTimer, activeModal, serial = 0;
  function notify(message) {
    let notice = document.querySelector('[data-sm-notice]');
    if (!notice) {
      notice = document.createElement('div'); notice.className = 'sm-notice';
      notice.dataset.smNotice = ''; notice.setAttribute('role', 'status');
      (document.getElementById('prototype-canvas') || document.body).appendChild(notice);
    }
    notice.textContent = message; notice.hidden = false;
    clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { notice.hidden = true; }, 4500);
  }
  function modal(options) {
    if (activeModal) activeModal.close();
    const layer = document.createElement('div'); layer.className = 'content-layer sm-layer'; layer.hidden = true;
    const titleId = 'sm-dialog-title-' + (++serial);
    layer.innerHTML = '<div class="content-layer__backdrop" data-sm-dismiss></div><section class="content-dialog sm-dialog" role="dialog" aria-modal="true" aria-labelledby="'+titleId+'"><header class="content-dialog__header"><h3 id="'+titleId+'">'+esc(options.title)+'</h3><button type="button" class="content-dialog__close" data-sm-dismiss aria-label="关闭'+esc(options.title)+'">×</button></header><form class="sm-dialog-form"><div class="content-dialog__body sm-dialog-body">'+options.html+'</div><footer class="sm-dialog-footer"><button type="button" class="button-secondary" data-sm-dismiss>'+(options.onSubmit?'取消':'关闭')+'</button>'+(options.onSubmit?'<button type="submit" class="'+(options.danger?'sm-button-danger':'button-primary')+'">'+esc(options.submitLabel || '保存')+'</button>':'')+'</footer></form></section>';
    if (options.width) layer.querySelector('.content-dialog').style.width = Number(options.width) + 'px';
    (document.querySelector('main') || document.getElementById('prototype-canvas')).appendChild(layer);
    const close = () => { window.PlatformContentLayers.close(layer); layer.remove(); if (activeModal?.layer === layer) activeModal = null; };
    const api = { layer, body: layer.querySelector('.sm-dialog-body'), close };
    layer.querySelectorAll('[data-sm-dismiss]').forEach(button => button.addEventListener('click', close));
    layer.querySelector('form').addEventListener('submit', event => { event.preventDefault(); if (options.onSubmit) options.onSubmit(event.currentTarget, api); });
    activeModal = api; window.PlatformContentLayers.open(layer, { trigger: options.trigger, onClose: close });
    return api;
  }
  function pager(nav, options) {
    const { total, size, onChange } = options, pages = Math.max(1, Math.ceil(total / size));
    const page = Math.max(1, Math.min(pages, options.page));
    nav.classList.add('content-pagination', 'sm-pagination');
    nav.innerHTML = '<span aria-live="polite">总共 '+total+' 条数据</span><button type="button" data-sm-prev aria-label="上一页"'+(page===1?' disabled':'')+'>‹</button><span aria-current="page">'+page+'</span><button type="button" data-sm-next aria-label="下一页"'+(page===pages?' disabled':'')+'>›</button><select aria-label="每页条数">'+[20,50,100].map(n=>'<option value="'+n+'"'+(size===n?' selected':'')+'>'+n+'条/页</option>').join('')+'</select><label>跳至 <input type="number" min="1" max="'+pages+'" value="'+page+'" aria-label="跳至页码"'+(!total?' disabled':'')+'> 页</label>';
    const move = value => { onChange(Math.max(1, Math.min(pages, Math.trunc(Number(value)) || 1)), size); };
    nav.querySelector('[data-sm-prev]').onclick = () => move(page - 1);
    nav.querySelector('[data-sm-next]').onclick = () => move(page + 1);
    nav.querySelector('select').onchange = event => onChange(1, Number(event.target.value));
    nav.querySelector('input').onchange = event => move(event.target.value);
    nav.querySelector('input').onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); move(event.target.value); } };
  }
  function fit() {
    const viewport = document.getElementById('prototype-viewport'), stage = document.getElementById('prototype-stage'), canvas = document.getElementById('prototype-canvas');
    if (!viewport || !stage || !canvas) return;
    const scale = Math.max(0.68, Math.min(document.documentElement.clientWidth / 1920, document.documentElement.clientHeight / 1080));
    canvas.style.transform = 'scale('+scale+')'; stage.style.width = 1920 * scale + 'px'; stage.style.height = 1080 * scale + 'px';
  }
  window.SystemManagementUI = Object.freeze({ esc, icon, notify, modal, pager, fit });
  window.addEventListener('resize', fit); fit();
}());
