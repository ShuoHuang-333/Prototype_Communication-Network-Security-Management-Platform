import { marked } from './vendor/marked-18.2.1/marked.esm.js';
import DOMPurify from './vendor/dompurify-3.4.18/purify.es.mjs';

const projectRoot = new URL('../', import.meta.url);
const minDrawerWidth = 430;
const maxDrawerWidth = 1040;

function getSpecUrl(pageId, view) {
  const spec = window.PlatformNavigation.getPageContext(pageId)?.item?.spec;
  if (!spec) return null;
  const path = spec.views && Object.hasOwn(spec.views, view) ? spec.views[view] : spec.document;
  return new URL(path, projectRoot);
}

function resolveResource(value, documentUrl) {
  try {
    const url = new URL(value, documentUrl);
    return ['http:', 'https:'].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function parseDocument(markdown, documentUrl) {
  // Keep document HTML separate from interactive prototype markup.
  const fragment = DOMPurify.sanitize(marked.parse(markdown, { gfm: true }), {
    RETURN_DOM_FRAGMENT: true,
    ALLOWED_TAGS: [
      'a', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'hr', 'img', 'li', 'ol', 'p', 'pre', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul'
    ],
    ALLOWED_ATTR: ['align', 'alt', 'colspan', 'href', 'rowspan', 'src', 'start', 'title'],
    ADD_ATTR: (attribute, tag) => tag === 'img' && attribute === 'width',
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false
  });

  const revision = Date.now();
  fragment.querySelectorAll('img[src]').forEach(image => {
    const url = resolveResource(image.getAttribute('src'), documentUrl);
    if (!url) {
      image.removeAttribute('src');
      return;
    }
    // The refresh button also picks up edits to local images at the same path.
    if (url.origin === documentUrl.origin) url.searchParams.set('spec-revision', revision);
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = url.href;
  });

  fragment.querySelectorAll('a[href]').forEach(link => {
    const url = resolveResource(link.getAttribute('href'), documentUrl);
    if (!url) {
      link.removeAttribute('href');
      return;
    }
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });

  fragment.querySelectorAll('table').forEach(table => {
    const frame = document.createElement('div');
    frame.className = 'page-spec__table-scroll';
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', '需求表格');
    table.replaceWith(frame);
    frame.append(table);
  });
  return fragment;
}

function createReader(isDrawer) {
  const panel = document.createElement(isDrawer ? 'aside' : 'main');
  panel.id = 'page-spec-reader';
  panel.className = isDrawer ? 'page-spec page-spec--drawer' : 'page-spec page-spec--window';
  panel.setAttribute('aria-labelledby', 'page-spec-title');
  panel.innerHTML = `
    <header class="page-spec__header">
      <h2 id="page-spec-title">需求说明</h2>
      <div class="page-spec__actions">
        <button type="button" data-spec-refresh>刷新内容</button>
        ${isDrawer ? `<button type="button" data-spec-popout>在新窗口打开</button>
          <button type="button" class="page-spec__close" aria-label="收起需求说明" data-spec-close>×</button>` : ''}
      </div>
    </header>
    <div class="page-spec__scroll" id="page-spec-content" role="region" aria-label="需求说明正文" tabindex="0">
      <p class="page-spec__status" role="status" hidden></p>
      <details class="page-spec__outline" hidden>
        <summary>目录</summary>
        <nav aria-label="需求说明目录"></nav>
      </details>
      <article class="page-spec__article"></article>
    </div>
    ${isDrawer ? `<div class="page-spec__resize" role="separator" aria-label="调整需求说明宽度"
      aria-orientation="vertical" aria-controls="page-spec-content" tabindex="0"></div>` : ''}`;

  const scroll = panel.querySelector('.page-spec__scroll');
  const status = panel.querySelector('.page-spec__status');
  const outline = panel.querySelector('.page-spec__outline');
  const chapters = outline.querySelector('nav');
  const article = panel.querySelector('article');
  const refresh = panel.querySelector('[data-spec-refresh]');
  let activeUrl;
  let request;

  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function renderOutline() {
    const headings = [...article.querySelectorAll('h2, h3, h4')];
    const links = headings.map(heading => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = heading.textContent;
      button.className = heading.tagName === 'H2' ? 'page-spec__chapter' : 'page-spec__subchapter';
      button.addEventListener('click', () => {
        const bounds = scroll.getBoundingClientRect();
        const scale = bounds.height / scroll.offsetHeight || 1;
        scroll.scrollTop += (heading.getBoundingClientRect().top - bounds.top) / scale - 12;
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      });
      return button;
    });
    chapters.replaceChildren(...links);
    outline.hidden = !links.length;
  }

  async function load(url, reload = false) {
    const sameDocument = activeUrl?.href === url?.href;
    if (activeUrl !== undefined && sameDocument && !reload) return;
    const scrollTop = sameDocument ? scroll.scrollTop : 0;
    activeUrl = url;
    request?.abort();
    refresh.disabled = true;
    article.replaceChildren();
    chapters.replaceChildren();
    outline.hidden = true;
    outline.open = Boolean(sameDocument && outline.open);
    if (!url) {
      scroll.removeAttribute('aria-busy');
      showStatus('当前页面暂无需求说明。');
      return;
    }

    const controller = new AbortController();
    request = controller;
    scroll.setAttribute('aria-busy', 'true');
    showStatus('正在读取需求说明…');
    try {
      const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const markdown = await response.text();
      if (controller.signal.aborted) return;
      article.replaceChildren(parseDocument(markdown, url));
      renderOutline();
      showStatus(markdown.trim() ? '' : '需求说明暂无内容。');
      scroll.scrollTop = scrollTop;
    } catch {
      if (!controller.signal.aborted) showStatus('未能读取需求说明。请确认文件可访问后刷新内容。');
    } finally {
      if (request === controller) {
        request = null;
        scroll.removeAttribute('aria-busy');
        refresh.disabled = !activeUrl;
      }
    }
  }

  refresh.addEventListener('click', () => load(activeUrl, true));
  return { panel, load, showStatus };
}

function loadDrawerStyles() {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('styles/page-spec.css?v=1', projectRoot).href;
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => {
      link.remove();
      reject(new Error('需求说明样式加载失败'));
    }, { once: true });
    document.head.append(link);
  });
}

export async function mountDrawer(trigger, pageId) {
  await loadDrawerStyles();
  const main = document.querySelector('.prototype-canvas main');
  const viewport = main.closest('.prototype-viewport');
  const workspaces = [...main.querySelectorAll('[data-spec-workspace]')];
  const { panel, load, showStatus } = createReader(true);
  const resize = panel.querySelector('.page-spec__resize');
  const close = panel.querySelector('[data-spec-close]');
  const currentDocument = () => getSpecUrl(pageId, document.body.dataset.specView);
  let preferredWidth = 610;
  let width = preferredWidth;
  let availableWidth = maxDrawerWidth;
  let minimumWidth = minDrawerWidth;
  let scale = 1;
  let drag;
  let popup;

  panel.hidden = true;
  main.append(panel);
  trigger.setAttribute('aria-controls', panel.id);

  function setWidth() {
    width = Math.max(minimumWidth, Math.min(availableWidth, preferredWidth));
    panel.style.width = width + 'px';
    resize.setAttribute('aria-valuemin', String(Math.round(minimumWidth)));
    resize.setAttribute('aria-valuemax', String(Math.round(availableWidth)));
    resize.setAttribute('aria-valuenow', String(Math.round(width)));
  }

  function positionDrawer() {
    if (panel.hidden) return;
    const containingBlock = panel.offsetParent || main;
    const area = containingBlock.getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    scale = area.width / containingBlock.offsetWidth || 1;
    const workspace = workspaces.find(element => !element.closest('[hidden]')) || main;
    const bounds = workspace.getBoundingClientRect();
    const rightInset = Number(workspace.dataset.specRightInset || 0);
    const bottomInset = Number(workspace.dataset.specBottomInset || 0);
    const right = Math.min(bounds.left + (workspace.clientWidth - rightInset) * scale, frame.left + viewport.clientWidth);
    const bottom = Math.min(bounds.top + (workspace.clientHeight - bottomInset) * scale, frame.top + viewport.clientHeight);
    // Leave the page controls reachable while reserving reading room in shorter windows.
    const preferredTop = workspace === main
      ? Math.min(trigger.getBoundingClientRect().bottom + 8 * scale, bottom - 360 * scale)
      : bounds.top;
    const top = Math.max(bounds.top, preferredTop, frame.top);
    const visibleWidth = (right - Math.max(bounds.left, frame.left)) / scale;
    availableWidth = Math.max(0, Math.min(maxDrawerWidth, visibleWidth * 0.66));
    minimumWidth = Math.min(minDrawerWidth, availableWidth);
    panel.style.top = (top - area.top) / scale + 'px';
    panel.style.right = (area.right - right) / scale + 'px';
    panel.style.height = Math.max(0, (bottom - top) / scale) + 'px';
    setWidth();
  }

  function toggle() {
    const open = panel.hidden;
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      positionDrawer();
      load(currentDocument(), true);
      close.focus({ preventScroll: true });
    } else {
      trigger.focus({ preventScroll: true });
    }
  }

  resize.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, width };
    resize.setPointerCapture(event.pointerId);
  });
  resize.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    preferredWidth = drag.width + (drag.x - event.clientX) / scale;
    setWidth();
    preferredWidth = width;
  });
  resize.addEventListener('lostpointercapture', () => { drag = null; });
  resize.addEventListener('keydown', event => {
    const widths = { ArrowLeft: width + 32, ArrowRight: width - 32, Home: minimumWidth, End: availableWidth };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    preferredWidth = widths[event.key];
    setWidth();
    preferredWidth = width;
  });

  close.addEventListener('click', toggle);
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    toggle();
  });
  panel.querySelector('[data-spec-popout]').addEventListener('click', () => {
    if (popup && !popup.closed) {
      popup.focus();
      return;
    }
    const url = new URL('shared/page-spec-viewer.html', projectRoot);
    url.searchParams.set('page', pageId);
    if (document.body.dataset.specView) url.searchParams.set('view', document.body.dataset.specView);
    popup = window.open(url.href, '_blank', 'popup,width=800,height=900');
    if (!popup) showStatus('浏览器拦截了新窗口。请允许弹出窗口后重试。');
  });

  const bounds = new ResizeObserver(positionDrawer);
  bounds.observe(viewport);
  bounds.observe(main);
  workspaces.forEach(workspace => bounds.observe(workspace));
  viewport.addEventListener('scroll', positionDrawer, { passive: true });
  window.addEventListener('resize', () => window.requestAnimationFrame(positionDrawer));
  new MutationObserver(() => {
    if (panel.hidden) return;
    positionDrawer();
    load(currentDocument());
  }).observe(document.body, { attributes: true, attributeFilter: ['data-spec-view'] });
  return { toggle };
}

function mountViewer() {
  const { panel, load } = createReader(false);
  document.body.append(panel);
  const query = new URLSearchParams(window.location.search);
  let pageId = query.get('page');
  let view = query.get('view');

  function followOpener() {
    try {
      const context = window.opener?.document.body?.dataset;
      if (context?.pageId) {
        pageId = context.pageId;
        view = context.specView;
      }
    } catch {
      // Keep the last document if the prototype window moves to a different origin.
    }
    load(getSpecUrl(pageId, view));
  }

  followOpener();
  // Read the active document again after the opener replaces its HTML on navigation.
  if (window.opener) {
    const timer = window.setInterval(() => {
      if (!window.opener || window.opener.closed) {
        window.clearInterval(timer);
        return;
      }
      followOpener();
    }, 400);
  }
}

if (document.body.hasAttribute('data-page-spec-window')) mountViewer();
