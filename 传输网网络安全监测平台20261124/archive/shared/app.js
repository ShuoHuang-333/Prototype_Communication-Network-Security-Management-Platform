/* ============================================================
   电力通信光缆智能管理系统 - 公共脚本
   职责：
   1. 渲染公共顶部导航（系统标题、国网品牌、一级菜单）
   2. 渲染 tab 页式二级导航（依据 PAGE_CONFIG.primaryId）
   3. 执行统一画布缩放：scale = max(0.68, min(可用宽/1920, 可用高/1080))
   页面使用方式：
   <script>
   window.PAGE_CONFIG = {
     pageId: "asset-management",          // 当前二级功能 id
     primaryId: "resource-management",   // 当前一级功能 id
     rootPrefix: "../../"                // 页面到项目根的相对前缀
   };
   </script>
   ============================================================ */

(function () {
  "use strict";

  var CANVAS_W = 1920;
  var CANVAS_H = 1080;
  var SCALE_MIN = 0.68;

  /* ---------- 图标 ---------- */

  var ICONS = {
    // 国网风格球形电网 Logo（示意）
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="4"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/><path d="M12 3v18"/></svg>',

    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 22V11"/><path d="m9 14 3-3 3 3"/></svg>',
    bug: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 10.5 3 12.5c0 1.7 1.1 3.2 2.7 3.8"/><path d="M17.47 9c1.93-.2 3.47 1.5 3.47 3.5 0 1.7-1.1 3.2-2.7 3.8"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',

    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',

    radar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>'
  };

  var MENU_ICONS = {
    home: ICONS.home,
    "panorama-monitoring": ICONS.radar,
    "situation-analysis": ICONS.chart,
    "security-management": ICONS.shield,
    "security-disposal": ICONS.zap,
    "resource-management": ICONS.archive,
    "system-management": ICONS.gear
  };

  /* ---------- 工具 ---------- */

  function el(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function resolve(href, prefix) {
    if (!href || href === "#") return "#";
    return (prefix || "") + href;
  }

  /* ---------- 公共顶部导航 ---------- */

  function renderHeader() {
    var mount = document.getElementById("shared-header");
    if (!mount || !window.NAVIGATION_CONFIG) return;

    var cfg = window.PAGE_CONFIG || {};
    var prefix = cfg.rootPrefix || "";
    var nav = window.NAVIGATION_CONFIG;

    var header = el("header", "shared-header");

    // 顶部行：品牌 + 系统标题 + 右侧操作
    var topRow = el("div", "header-top");

    // 左侧品牌区（国网公司名称）已按需求移除，保留同宽占位以维持标题居中
    topRow.appendChild(el("span", "header-spacer", ""));

    topRow.appendChild(el("div", "platform-title", nav.platformName || ""));

    var actions = el("div", "header-actions");

    var bellBtn = el("button", "header-icon-btn", ICONS.bell);
    bellBtn.type = "button";
    bellBtn.title = "告警通知";
    bellBtn.setAttribute("aria-label", "告警通知");
    var badge = el("span", "icon-badge", "2");
    badge.title = "2 条未读告警";
    bellBtn.appendChild(badge);
    actions.appendChild(bellBtn);

    var user = el("div", "header-user");
    user.appendChild(el("span", "user-avatar", ICONS.user));
    user.appendChild(el("span", null, "辽宁管理中心"));
    user.title = "辽宁管理中心";
    actions.appendChild(user);

    topRow.appendChild(actions);
    header.appendChild(topRow);

    // 一级菜单行
    var navWrap = el("nav", "primary-nav");
    (nav.primaryMenus || []).forEach(function (menu) {
      var link = el("a", "primary-nav-item");
      link.href = resolve(menu.href, prefix);
      link.innerHTML = (MENU_ICONS[menu.id] || "") + "<span>" + menu.name + "</span>";
      if (menu.id === cfg.primaryId) link.classList.add("active");
      navWrap.appendChild(link);
    });
    header.appendChild(navWrap);

    mount.appendChild(header);
  }

  /* ---------- tab 页式二级导航 ---------- */

  function renderSubNav() {
    var mount = document.getElementById("sub-nav");
    if (!mount || !window.NAVIGATION_CONFIG) return;

    var cfg = window.PAGE_CONFIG || {};
    var prefix = cfg.rootPrefix || "";
    var current = null;

    (window.NAVIGATION_CONFIG.primaryMenus || []).forEach(function (menu) {
      if (menu.id === cfg.primaryId) current = menu;
    });

    var tabBar = el("nav", "tab-bar");

    // 首页 tab（所有页面常驻）
    var homeTab = el("a", "tab-item tab-home");
    homeTab.href = resolve("index.html", prefix);
    homeTab.innerHTML = '<span class="tab-icon">' + ICONS.home + '</span><span>首页</span><span class="tab-close" title="关闭">' + ICONS.close + "</span>";
    tabBar.appendChild(homeTab);

    // 未命中任何一级（如首页）时，仅保留首页 tab 并置为激活
    if (!current) {
      homeTab.classList.add("active");
      mount.appendChild(tabBar);
      return;
    }

    if (current.children && current.children.length) {
      current.children.forEach(function (child) {
        var tab = el("a", "tab-item");
        tab.href = resolve(child.href, prefix);
        tab.innerHTML = "<span>" + child.name + "</span><span class=\"tab-close\" title=\"关闭\">" + ICONS.close + "</span>";
        // 激活判定：当前页即该二级功能；或当前页声明了 parentId（如 资产添加 -> 资产管理）
        var isActive = child.id === cfg.pageId || (cfg.parentId && child.id === cfg.parentId);
        if (isActive) tab.classList.add("active");
        tabBar.appendChild(tab);
      });
    }

    // 关闭按钮仅做视觉反馈，不跳转
    tabBar.addEventListener("click", function (e) {
      var close = e.target.closest(".tab-close");
      if (close) {
        e.preventDefault();
        e.stopPropagation();
      }
    });

    mount.appendChild(tabBar);
  }

  /* ---------- 画布缩放 ---------- */

  function initScaling() {
    var viewport = document.querySelector(".prototype-viewport");
    var stage = document.querySelector(".prototype-stage");
    var canvas = document.querySelector(".prototype-canvas");
    if (!viewport || !stage || !canvas) return;

    function layout() {
      var vw = viewport.clientWidth;
      var vh = viewport.clientHeight;
      var scale = Math.max(SCALE_MIN, Math.min(vw / CANVAS_W, vh / CANVAS_H));

      canvas.style.transform = "scale(" + scale + ")";
      stage.style.width = CANVAS_W * scale + "px";

      var contentH = Math.max(CANVAS_H, canvas.offsetHeight);
      stage.style.height = contentH * scale + "px";
    }

    window.addEventListener("resize", layout);
    if (window.ResizeObserver) {
      new ResizeObserver(layout).observe(canvas);
    }
    // 图片/字体加载后可能改变内容高度
    window.addEventListener("load", layout);
    layout();
  }

  /* ---------- 启动 ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    renderHeader();
    renderSubNav();
    initScaling();
  });
})();
