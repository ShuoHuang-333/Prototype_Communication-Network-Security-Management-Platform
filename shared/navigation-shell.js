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
 * 3. 当前二级页面所属一级菜单的高亮状态。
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
  function resolvePageUrl(relativePath) {
    return new URL(relativePath, projectRootUrl).href;
  }
  
  function renderDropdownItem(item) {
    const label = escapeHtml(item.label);
  
    if (item.ready) {
      const currentClass = item.pageId === currentPageId ? " is-current" : "";
      return (
        '<a class="primary-dropdown__item' +
        currentClass +
        '" href="' +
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
    const dropdownItems = group.children.map(renderDropdownItem).join("");
  
    return (
      '<div class="primary-menu-item" data-primary-menu="' +
      escapeHtml(group.id) +
      '">' +
      '<button class="primary-menu-button' +
      activeClass +
      '" type="button" data-primary-toggle="' +
      escapeHtml(group.id) +
      '" aria-expanded="false" aria-haspopup="true">' +
      '<span class="primary-menu-icon" aria-hidden="true">' +
      escapeHtml(group.icon) +
      "</span>" +
      "<span>" +
      escapeHtml(group.label) +
      "</span>" +
      "</button>" +
      '<div class="primary-dropdown" role="menu" aria-label="' +
      escapeHtml(group.label) +
      '的二级功能">' +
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
      '<a class="app-header__brand" href="' +
      resolvePageUrl("index.html") +
      '" aria-label="返回平台首页">' +
      '<span class="brand-mark" aria-hidden="true"></span>' +
      '<span class="brand-copy"><strong>国家电网</strong><small>STATE GRID</small></span>' +
      "</a>" +
      '<h1 class="platform-title"><a href="' +
      resolvePageUrl("index.html") +
      '" aria-label="返回平台首页">电力通信网网络安全监测平台</a></h1>' +
      '<div class="primary-menu" aria-label="一级功能菜单">' +
      navigation.map(renderPrimaryGroup).join("") +
      "</div>" +
      '<div class="app-header__utilities" aria-label="平台辅助操作">' +
      '<button class="header-utility-button header-utility-button--time" type="button" ' +
      'data-header-time>' +
      "<span data-header-clock></span><span class=\"utility-caret\" aria-hidden=\"true\">▾</span>" +
      "</button>" +
      '<span class="notification-control">' +
      '<button class="header-utility-button header-utility-button--compact" type="button" aria-label="消息通知" ' +
      'data-demo-message="消息通知暂不可用。">♧</button>' +
      '<span class="notification-badge" aria-label="12 条未读通知">12</span>' +
      "</span>" +
      '<button class="header-utility-button header-utility-button--user" type="button" ' +
      'data-demo-message="用户菜单暂不可用。">' +
      "<span>张值班</span><span class=\"utility-caret\" aria-hidden=\"true\">▾</span>" +
      "</button>" +
      "</div>";
  }

  function formatCurrentTime() {
    const now = new Date();
    const twoDigits = function (value) { return String(value).padStart(2, "0"); };
    return now.getFullYear() + "-" + twoDigits(now.getMonth() + 1) + "-" + twoDigits(now.getDate()) +
      " " + twoDigits(now.getHours()) + ":" + twoDigits(now.getMinutes()) + ":" + twoDigits(now.getSeconds());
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
  updateHeaderClock();
  window.setInterval(updateHeaderClock, 1000);
  bindNavigationEvents();
}());
