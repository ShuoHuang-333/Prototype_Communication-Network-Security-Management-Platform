/*
 * 公共导航渲染脚本
 * ------------------------------------------------------------
 * 首页和每个未来二级 HTML 页面只需要保留：
 *   <header id="app-header"></header>
 *   <script defer src="相对路径/shared/navigation.config.js"></script>
 *   <script defer src="相对路径/shared/navigation-shell.js"></script>
 *
 * 本文件会根据 body 上的 data-page-id 自动生成：
 * 1. 深青色顶部一级菜单；
 * 2. 点击一级菜单后显示的二级功能下拉框；
 * 3. 当前二级页面所属一级菜单的高亮状态；
 * 4. 按功能去重的会话标签和紧急未完成告警提示。
 *
 * 不使用 import / export 的原因：用户可以直接双击打开 HTML（file://）。
 * 传统 defer 脚本能在此场景加载本地公共文件，避免顶部菜单栏因模块安全限制而为空。
 */

(function () {
  const platformNavigation = window.PlatformNavigation;

  if (!platformNavigation) {
    console.error("公共导航配置未加载，无法生成顶部菜单栏。");
    return;
  }

  const navigation = platformNavigation.navigation;
  const getPageContext = platformNavigation.getPageContext;
  const currentPageId = document.body.dataset.pageId || "home";
  const currentContext = getPageContext(currentPageId);
  const pageParams = new URLSearchParams(window.location.search);
  const specMode = pageParams.get('spec');
  const legacyRegion = pageParams.get('region') === 'fujian';
  const hasSpecMode = specMode === '0' || specMode === '1';
  const specEnabled = specMode === '1' && currentContext?.item?.spec;

  /*
   * 当前脚本永远位于项目根目录下的 shared/ 文件夹中。
   * 因此从它的真实地址退回一层，便可稳定得到项目根目录；这在 file:// 和 http://
   * 两种打开方式下都成立，不需要每个页面自行计算 ../../../。
   */
  const currentScriptUrl = document.currentScript && document.currentScript.src;
  const projectRootUrl = currentScriptUrl
    ? new URL("../", currentScriptUrl)
    : new URL("./", window.location.href);

  /*
   * 菜单文字来自本项目的固定配置。这里仍然做基础转义，
   * 是为了养成“不要把未经处理的文字直接塞进 HTML”的好习惯。
   */
  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
  
  /*
   * 将配置中的页面路径转换成完整链接。
   * 这样无论当前 HTML 位于 pages 的哪一层，都不需要手写 ../../../。
   */
  function resolveProjectUrl(relativePath) {
    return new URL(relativePath, projectRootUrl).href;
  }

  function withSpecMode(url) {
    if (hasSpecMode && !url.searchParams.has('spec')) url.searchParams.set('spec', specMode);
    if (legacyRegion && !url.searchParams.has('region')) url.searchParams.set('region', 'fujian');
    return url.href;
  }

  function resolvePageUrl(relativePath) {
    return withSpecMode(new URL(relativePath, projectRootUrl));
  }

  function inheritSpecModeOnPageLinks() {
    if (!hasSpecMode && !legacyRegion) return;
    const rootPath = projectRootUrl.pathname;
    document.querySelectorAll('a[href]:not([download])').forEach(link => {
      if (link.origin !== projectRootUrl.origin) return;
      const path = link.pathname;
      const isHome = path === rootPath || path === rootPath + 'index.html';
      const isPage = path.startsWith(rootPath + 'pages/') && path.endsWith('.html');
      if (!isHome && !isPage) return;
      const href = withSpecMode(new URL(link.href));
      if (href !== link.href) link.href = href;
    });
  }
  
  const workspacePages = navigation.flatMap(group => {
    if (!group.children.length && group.href && group.pageId) return [group];
    return group.children.filter(item => item.ready && item.showInNavigation !== false);
  });
  const pagesById = new Map(workspacePages.map(item => [item.pageId, item]));
  const previousPageIds = new Map(workspacePages.filter(item => item.previousPageId).map(item => [item.previousPageId, item.pageId]));
  const tabsStorageKey = 'platform-open-functions-v1:' + projectRootUrl.pathname;
  let openPages = [];
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(tabsStorageKey) || '[]');
    if (Array.isArray(saved)) openPages = [...new Set(saved.map(id => previousPageIds.get(id) || id))].filter(id => pagesById.has(id));
  } catch (_) { /* Navigation remains available when storage is denied. */ }
  if (pagesById.has(currentPageId) && !openPages.includes(currentPageId)) openPages.push(currentPageId);

  function saveOpenPages() {
    try { window.sessionStorage.setItem(tabsStorageKey, JSON.stringify(openPages)); } catch (_) { /* Keep current-page tabs. */ }
  }

  function icon(name) {
    const paths = {
      'security-overview': '<path d="M12 2.5 21 6v6c0 5-5.2 8-9 9.5C8.2 20 3 17 3 12V6z"/><path d="M6 13h3l2-5 3 8 2-4h2"/>',
      'situation-analysis': '<path d="M4 3v17h17"/><path d="m7 14 4-5 4 3 5-7"/><path d="M16 5h4v4"/><circle cx="7" cy="14" r="1"/><circle cx="11" cy="9" r="1"/>',
      'security-management': '<path d="M6 4h12a1 1 0 0 1 1 1v16H5V5a1 1 0 0 1 1-1Z"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 12 2 2 5-5M8 18h8"/>',
      'attack-blocking': '<path d="M12 2.5 21 6v6c0 5-5.2 8-9 9.5C8.2 20 3 17 3 12V6z"/><path d="m13 6-5 7h4l-1 5 6-8h-4z"/>',
      'resource-management': '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/><path d="M12 13v8"/>',
      'system-management': '<path d="m9 3-1 3-3 1-2 4 2 3 1 3 4 3 3-1 3-1 3-4-1-3-1-3-4-2z"/><circle cx="12" cy="11.5" r="3.5"/>',
      bell: '<path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4zM10 20h4M12 2v2"/>',
      document: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
      chevron: '<path d="m9 5 7 7-7 7"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.bell) + '</svg>';
  }

  function renderDropdownItem(item) {
    const label = escapeHtml(item.label);
  
    if (item.ready) {
      const currentClass = item.pageId === currentPageId ? " is-current" : "";
      return (
        '<a class="primary-dropdown__item' +
        currentClass +
        '" data-function-page="' + escapeHtml(item.pageId) + '" href="' +
        resolvePageUrl(item.href) +
        '"' +
        (item.pageId === currentPageId ? ' aria-current="page"' : "") +
        ">" +
        "<span>" +
        label +
        "</span>" +
        (item.pageId === currentPageId ? '<span class="dropdown-item__status">当前页面</span>' : "") +
        "</a>"
      );
    }
  
    /*
     * 页面目录已经创建但 HTML 尚未生成时，不使用无效链接。
     * 用户点击会得到清晰提示，后续只要把 ready 改为 true 即可启用跳转。
     */
    return (
      '<button class="primary-dropdown__item primary-dropdown__item--future" type="button" ' +
      'data-future-page="' +
      label +
      '">' +
      "<span>" +
      label +
      "</span>" +
      '<span class="dropdown-item__status">暂不可用</span>' +
      "</button>"
    );
  }
  
  function renderPrimaryGroup(group) {
    const activeClass = currentContext && group.id === currentContext.group.id ? " is-active" : "";
    const id = escapeHtml(group.id);
    const label = escapeHtml(group.label);
    const dropdownItems = group.children.filter(item => item.showInNavigation !== false).map(renderDropdownItem).join("");
    const caption = '<span class="primary-menu-icon" aria-hidden="true">' + icon(group.id) + '</span><span>' + label + '</span>';
    if (!group.children.length && group.href) {
      const current = activeClass ? ' aria-current="page"' : '';
      return '<div class="primary-menu-item" data-primary-menu="' + id + '">' +
        '<a class="primary-menu-button' + activeClass + '"' + current + ' href="' +
        escapeHtml(resolvePageUrl(group.href)) + '">' + caption + '</a></div>';
    }
    const toggle = ' type="button" data-primary-toggle="' + id + '" aria-expanded="false" aria-haspopup="true"';
    const primary = group.primaryHref
      ? '<a class="primary-menu-button' + activeClass + '" href="' + escapeHtml(resolveProjectUrl(group.primaryHref)) + '">' + caption + '</a>' +
        '<button class="primary-menu-button primary-menu-button--compact"' + toggle + ' aria-label="' + label + '的二级功能">' + icon('chevron') + '</button>'
      : '<button class="primary-menu-button' + activeClass + '"' + toggle + '>' + caption + '</button>';

    return (
      '<div class="primary-menu-item' + (group.primaryHref ? ' primary-menu-item--direct' : '') + '" data-primary-menu="' + id + '">' +
      primary +
      '<div class="primary-dropdown" aria-label="' + label + '的二级功能">' +
      '<span class="primary-dropdown__title">选择二级功能</span>' +
      dropdownItems +
      "</div>" +
      "</div>"
    );
  }
  
  function renderHeader() {
    const header = document.querySelector("#app-header");
    if (!header) {
      return;
    }
  
    header.classList.add("app-header");
    header.innerHTML =
      '<div class="app-header__primary">' +
      '<a class="app-header__brand" href="' +
      resolvePageUrl("index.html") +
      '" aria-label="返回平台首页">' +
      '<span class="brand-mark" aria-hidden="true"></span>' +
      '<span class="brand-copy"><strong>国家电网</strong><small>STATE GRID</small></span>' +
      "</a>" +
      '<nav class="primary-menu primary-menu--left" aria-label="一级功能菜单（左侧）">' +
      navigation.slice(0, -1).map(renderPrimaryGroup).join('') + '</nav>' +
      '<nav class="primary-menu primary-menu--right" aria-label="一级功能菜单（右侧）">' +
      navigation.slice(-1).map(renderPrimaryGroup).join('') + '</nav>' +
      '<div class="app-header__utilities" aria-label="平台辅助操作">' +
      '<button class="header-utility-button header-utility-button--compact" type="button" aria-label="消息通知" ' +
      'data-header-notifications>' + icon('bell') + '</button>' +
      '<button class="header-utility-button header-utility-button--user" type="button" ' +
      'data-demo-message="用户菜单暂不可用。">' +
      icon('user') + '<span>张值班</span><span class="utility-caret" aria-hidden="true">▾</span>' +
      "</button>" +
      '</div></div>' +
      '<h1 class="platform-title"><svg class="platform-title__frame" viewBox="0 0 560 78" preserveAspectRatio="none" aria-hidden="true"><path class="title-frame__outer" d="M25 1H535L559 39 535 77H25L1 39Z"/><path class="title-frame__inner" d="M30 6H530L549 39 530 72H30L11 39Z"/><path class="title-frame__accent" d="M76 1H484M76 77H484"/></svg><a href="' +
      resolvePageUrl("index.html") +
      '" aria-label="返回平台首页">电力通信网网络安全监测平台</a></h1>' +
      '<div class="header-workspace-bar">' +
      '<nav class="function-tabs" aria-label="已打开的二级功能"><button class="function-tabs__scroll function-tabs__scroll--prev" data-tabs-scroll="-1" type="button" aria-label="向左滚动功能标签">' + icon('chevron') + '</button><div class="function-tabs__list" data-function-tabs></div><button class="function-tabs__scroll" data-tabs-scroll="1" type="button" aria-label="向右滚动功能标签">' + icon('chevron') + '</button></nav>' +
      '<div class="header-alarm" data-header-alarm-region><a class="header-alarm__link" data-header-alarm href="' + resolvePageUrl('pages/security-overview/alarm-monitoring/alarm-monitoring.html') + '">' + icon('bell') + '<span class="header-alarm__viewport"><span data-header-alarm-text>正在读取告警…</span></span></a></div>' +
      '<time class="header-clock" data-header-clock datetime="2026-10-22T08:16:46">2026-10-22 08:16:46</time></div>';
  }

  function updateTabsOverflow() {
    const list = document.querySelector('[data-function-tabs]');
    if (!list) return;
    const overflow = list.scrollWidth > list.clientWidth + 1;
    document.querySelectorAll('[data-tabs-scroll]').forEach(button => {
      button.hidden = !overflow;
      button.disabled = button.dataset.tabsScroll === '-1' ? list.scrollLeft <= 1 : list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
    });
  }

  function renderTabs() {
    const list = document.querySelector('[data-function-tabs]');
    if (!list) return;
    list.innerHTML = openPages.map(id => {
      const item = pagesById.get(id), active = id === currentPageId;
      return '<span class="function-tab' + (active ? ' is-active' : '') + '"><a href="' + resolvePageUrl(item.href) + '" data-function-page="' + escapeHtml(id) + '"' + (active ? ' aria-current="page"' : '') + '>' + escapeHtml(item.label) + '</a><button type="button" data-close-function="' + escapeHtml(id) + '" aria-label="关闭' + escapeHtml(item.label) + '">' + icon('close') + '</button></span>';
    }).join('') || '<span class="function-tabs__empty">请选择二级功能</span>';
    saveOpenPages();
    const active = list.querySelector('[aria-current="page"]');
    if (active) list.scrollLeft = Math.max(0, active.offsetLeft + active.offsetWidth - list.clientWidth + 32);
    updateTabsOverflow();
  }

  // Load only missing model dependencies after each page's own defer scripts finish.
  async function ensureAlarmModel() {
    const dependencies = [
      ['PlatformSiteInventory', 'shared/site-inventory-demo.js?v=20261130-shanghai'],
      ['SecurityScanTasks', 'shared/security-scan-tasks.js'],
      ['SecurityMonitoringDemo', 'pages/security-overview/monitoring-demo.js'],
      ['PlatformBaselineChecks', 'shared/baseline-checks.js?v=20261025-baseline-1'],
      ['PlatformAttackEvents', 'shared/attack-events.js?v=20261130-shanghai'],
      ['PlatformProvinceAlarms', 'shared/province-alerts-demo.js?v=20261130-shanghai']
    ];
    if (!window.PlatformSiteInventory) {
      dependencies.unshift(['ShanghaiArchitectureInventory', 'shared/shanghai-site-inventory.js?v=20261130-shanghai']);
    }
    for (const [globalName, path] of dependencies) {
      if (window[globalName]) continue;
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = resolveProjectUrl(path); script.onload = resolve; script.onerror = reject;
        document.head.appendChild(script);
      });
    }
  }

  const alarmHoldMs = 30000;
  const alarmEnterMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;
  let alarmIndex = 0, alarmRecords = [], alarmsPaused = false, alarmTimer;
  function scheduleNextAlarm(delay = alarmHoldMs + alarmEnterMs) {
    window.clearTimeout(alarmTimer);
    alarmTimer = window.setTimeout(() => {
      if (document.hidden || alarmsPaused) { scheduleNextAlarm(1000); return; }
      refreshHeaderAlarm(true);
    }, delay);
  }
  function refreshHeaderAlarm(advance) {
    const link = document.querySelector('[data-header-alarm]');
    if (!link) return;
    try {
      const currentId = link.dataset.headerAlarmId;
      alarmRecords = window.PlatformProvinceAlarms.list().filter(alert => alert.severity === '紧急' && alert.status !== '处置完成').sort((a, b) => b.lastOccurredAt.localeCompare(a.lastOccurredAt) || a.id.localeCompare(b.id));
      const retained = alarmRecords.findIndex(alert => alert.id === currentId);
      alarmIndex = retained < 0 ? 0 : (retained + (advance ? 1 : 0)) % alarmRecords.length;
      const alert = alarmRecords[alarmIndex];
      link.classList.toggle('is-empty', !alert);
      const target = new URL(resolvePageUrl('pages/security-overview/alarm-monitoring/alarm-monitoring.html'));
      if (alert) target.searchParams.set('alarmId', alert.id);
      link.href = target.href;
      link.dataset.headerAlarmId = alert?.id || '';
      const text = alert ? '【紧急告警】' + alert.siteLabel + ' · ' + alert.title : '暂无未完成的紧急告警';
      document.querySelector('[data-header-alarm-text]').textContent = text;
      link.title = alert ? text + ' · ' + alert.targetName + '（点击查看详情）' : '打开告警监视';
      if (alert && (advance || currentId !== alert.id)) {
        link.classList.remove('is-entering');
        void link.offsetWidth;
        link.classList.add('is-entering');
        scheduleNextAlarm();
      } else if (!alert) {
        link.classList.remove('is-entering');
        window.clearTimeout(alarmTimer);
      }
    } catch (_) {
      document.querySelector('[data-header-alarm-text]').textContent = '告警信息暂不可用';
      link.classList.add('is-empty');
      link.dataset.headerAlarmId = '';
      link.href = resolvePageUrl('pages/security-overview/alarm-monitoring/alarm-monitoring.html');
      window.clearTimeout(alarmTimer);
    }
  }

  async function initializeHeaderAlarms() {
    try { await ensureAlarmModel(); } catch (_) { /* Show unavailable state through the shared refresh path. */ }
    refreshHeaderAlarm(false);
    const region = document.querySelector('[data-header-alarm-region]');
    if (!region) return;
    alarmsPaused = region.matches(':hover') || region.contains(document.activeElement);
    region.addEventListener('mouseenter', () => { alarmsPaused = true; });
    region.addEventListener('mouseleave', () => { alarmsPaused = region.contains(document.activeElement); });
    region.addEventListener('focusin', () => { alarmsPaused = true; });
    region.addEventListener('focusout', event => { alarmsPaused = region.matches(':hover') || region.contains(event.relatedTarget); });
    window.addEventListener('platform-alarms-changed', () => refreshHeaderAlarm(false));
    window.addEventListener('focus', () => refreshHeaderAlarm(false));
    window.setInterval(() => { if (!document.hidden) refreshHeaderAlarm(false); }, 5000);
  }

  function formatCurrentTime() {
    return "2026-10-22 08:16:46";
  }

  function updateHeaderClock() {
    const clock = document.querySelector("[data-header-clock]");
    if (clock) clock.textContent = formatCurrentTime();
  }
  
  /*
   * 页面右下角的轻量提示。
   * 它用于当前原型中“已经是按钮、但尚未确定真实业务跳转”的区域，
   * 避免演示时产生“点击无反应”或“跳到不存在的页面”的困惑。
   */
  let toastTimer;
  
  function showToast(message) {
    let toast = document.querySelector("#prototype-toast");
  
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "prototype-toast";
      toast.className = "prototype-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
  
    toast.innerHTML =
      '<span class="prototype-toast__icon" aria-hidden="true">i</span>' +
      "<span>" +
      escapeHtml(message) +
      "</span>";
    toast.classList.add("is-visible");
  
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3600);
  }
  
  function closeAllPrimaryDropdowns(exceptMenu) {
    document.querySelectorAll("[data-primary-menu]").forEach(function (menu) {
      if (menu !== exceptMenu) {
        menu.classList.remove("is-open");
        const button = menu.querySelector("[data-primary-toggle]");
        if (button) {
          button.setAttribute("aria-expanded", "false");
        }
      }
    });
  }

  function bindPageSpec() {
    if (!specEnabled) return;
    const anchors = [...document.querySelectorAll('[data-page-spec-anchor]')];
    if (!anchors.length) return;

    const trigger = document.createElement('button');
    trigger.id = 'page-spec-entry';
    trigger.type = 'button';
    trigger.className = 'page-spec-trigger';
    trigger.dataset.pageSpecTrigger = '';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = icon('document') + '<span>需求说明</span>';

    function placeTrigger() {
      const anchor = anchors.find(node => !node.closest('[hidden]'));
      if (!anchor) return;
      if (anchor.dataset.pageSpecAnchor === 'after') {
        if (anchor.nextElementSibling !== trigger) anchor.after(trigger);
      } else if (anchor.previousElementSibling !== trigger) {
        anchor.before(trigger);
      }
    }

    placeTrigger();
    new MutationObserver(placeTrigger).observe(document.body, {
      attributes: true,
      attributeFilter: ['data-spec-view']
    });

    let drawer;
    trigger.addEventListener('click', async () => {
      if (drawer) {
        drawer.toggle();
        return;
      }
      if (window.location.protocol === 'file:') {
        showToast('请通过本地 HTTP 启动方式查看需求说明。');
        return;
      }

      trigger.disabled = true;
      try {
        const reader = await import(resolveProjectUrl('shared/page-spec.js?v=9'));
        drawer = await reader.mountDrawer(trigger, currentPageId);
        if (!trigger.closest('[hidden], [inert]')) drawer.toggle();
      } catch (error) {
        console.error('需求说明无法打开。', error);
        showToast('需求说明暂不可用，请刷新后重试。');
      } finally {
        trigger.disabled = false;
      }
    });
  }
  
  /*
   * 一级菜单的交互规则：
   * - 点击某一个一级菜单：展开该菜单下的二级功能；
   * - 再次点击：收起；
   * - 点击页面空白处或按 Esc：收起；
   * - 点击待生成二级功能：只提示，不跳转到不存在的页面。
   */
  function bindNavigationEvents() {
    const header = document.querySelector("#app-header");
  
    if (header) {
      header.addEventListener("click", function (event) {
        const closeTab = event.target.closest('[data-close-function]');
        if (closeTab) {
          const id = closeTab.dataset.closeFunction, index = openPages.indexOf(id);
          openPages = openPages.filter(pageId => pageId !== id); saveOpenPages();
          if (id === currentPageId) {
            const next = pagesById.get(openPages[Math.min(index, openPages.length - 1)]);
            window.location.assign(resolvePageUrl(next?.href || 'index.html'));
          } else {
            renderTabs();
            const fallback = header.querySelector('[data-function-tabs] [aria-current="page"]') || header.querySelector('[data-primary-toggle]');
            fallback?.focus({ preventScroll: true });
          }
          return;
        }
        const scroll = event.target.closest('[data-tabs-scroll]');
        if (scroll) { header.querySelector('[data-function-tabs]').scrollBy({ left: Number(scroll.dataset.tabsScroll) * 300, behavior: 'smooth' }); return; }
        const functionPage = event.target.closest('[data-function-page]');
        if (functionPage) {
          const id = functionPage.dataset.functionPage;
          if (!openPages.includes(id)) { openPages.push(id); saveOpenPages(); }
          if (id === currentPageId && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); closeAllPrimaryDropdowns(); }
        }
        const alarmLink = event.target.closest('[data-header-alarm]');
        const notifications = event.target.closest('[data-header-notifications]');
        if (notifications) { window.location.assign(header.querySelector('[data-header-alarm]').href); return; }
        if (alarmLink && currentPageId === 'security-overview.alarm-monitoring' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          if (alarmLink.dataset.headerAlarmId) window.dispatchEvent(new CustomEvent('platform-open-alarm', { detail: { id: alarmLink.dataset.headerAlarmId, trigger: alarmLink } }));
          return;
        }
        const toggle = event.target.closest("[data-primary-toggle]");
        if (toggle) {
          const menu = toggle.closest("[data-primary-menu]");
          const willOpen = !menu.classList.contains("is-open");
          closeAllPrimaryDropdowns(menu);
          menu.classList.toggle("is-open", willOpen);
          toggle.setAttribute("aria-expanded", String(willOpen));
          return;
        }
  
        const futurePage = event.target.closest("[data-future-page]");
        if (futurePage) {
          showToast("“" + futurePage.dataset.futurePage + "”暂不可用。");
          closeAllPrimaryDropdowns();
        }
      });
    }
  
    document.addEventListener("click", function (event) {
      const futurePage = event.target.closest("[data-future-page]");
      if (futurePage && !futurePage.closest("#app-header")) {
        showToast("“" + futurePage.dataset.futurePage + "”暂不可用。");
      }
  
      const demoAction = event.target.closest("[data-demo-message]");
      if (demoAction) {
        showToast(demoAction.dataset.demoMessage);
      }

      if (event.target.closest("[data-header-time]")) {
        showToast("当前时间：" + formatCurrentTime());
      }
  
      if (!event.target.closest("#app-header")) {
        closeAllPrimaryDropdowns();
      }
    });
  
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeAllPrimaryDropdowns();
      }
    });
  }
  
  renderHeader();
  renderTabs();
  inheritSpecModeOnPageLinks();
  updateHeaderClock();
  bindNavigationEvents();
  bindPageSpec();
  document.querySelector('[data-function-tabs]')?.addEventListener('scroll', updateTabsOverflow);
  window.addEventListener('resize', updateTabsOverflow);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeHeaderAlarms, { once: true });
  else initializeHeaderAlarms();
}());
