/* Shared controls for the resource-management pages. */
(function () {
  'use strict';
  const layers = window.PlatformContentLayers;
  const notice = document.getElementById('resource-notice');
  const layerOptions = new WeakMap();
  let noticeTimer;

  function notify(message, type = 'info') {
    notice.textContent = message;
    notice.dataset.status = type;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 2800);
  }

  function pages(current, count) {
    return '<button class="page-btn" type="button" data-page="prev" aria-label="上一页"' + (current <= 1 ? ' disabled' : '') + '>‹</button>' +
      '<span class="page-btn active" aria-current="page">' + current + '</span>' +
      '<button class="page-btn" type="button" data-page="next" aria-label="下一页"' + (current >= count ? ' disabled' : '') + '>›</button>';
  }

  function open(layer, options = {}) {
    if (layer.matches('[role="dialog"]')) {
      const dialog = layer.firstElementChild;
      for (const attribute of ['role', 'aria-labelledby', 'aria-modal']) {
        if (!layer.hasAttribute(attribute)) continue;
        dialog.setAttribute(attribute, layer.getAttribute(attribute));
        layer.removeAttribute(attribute);
      }
    }
    const settings = { trigger: document.activeElement, ...options };
    layerOptions.set(layer, settings);
    layers.open(layer, settings);
    notice.inert = false;
  }

  function close(layer, restoreFocus) { layers.close(layer, restoreFocus); }

  function drill(parent, child) {
    const focus = document.activeElement;
    const restore = () => {
      close(child, false);
      open(parent, { ...layerOptions.get(parent), focus });
    };
    close(parent, false);
    open(child, { onClose: restore });
    return restore;
  }

  function downloadCsv(filename, rows) {
    const cell = value => {
      const text = String(value ?? '');
      const literal = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
      return '"' + literal.replaceAll('"', '""') + '"';
    };
    const csv = rows.map(row => row.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.ResourceManagementUI = Object.freeze({ notify, pages, open, close, drill, downloadCsv });
}());
