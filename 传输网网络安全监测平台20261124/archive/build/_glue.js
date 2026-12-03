/* ============================================================
   单文件版：头部渲染 + tab 导航 + hash 路由 + 画布缩放
   依赖：window.NAVIGATION_CONFIG（已内联）
   ============================================================ */

(function () {
  "use strict";

  var CFG = window.NAVIGATION_CONFIG || { primaryMenus: [] };
  var PLATFORM = CFG.platformName || "电力通信网安全监测平台";
  var CANVAS_W = 1920;
  var CANVAS_H = 1080;
  var SCALE_MIN = 0.68;

  var MENUS = CFG.primaryMenus || [];

  /* ---------- 图标 ---------- */

  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) +
      '" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>";
  }

  var ICONS = {
    home: svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'),
    radar: svg('<path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/>'),
    chart: svg('<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
    shield: svg('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'),
    zap: svg('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'),
    archive: svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 22V11"/><path d="m9 14 3-3 3 3"/>'),
    gear: svg('<path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
    box: svg('<path d="M21 8.5 12 13 3 8.5"/><path d="m3 8.5 9-4.5 9 4.5V16l-9 4.5L3 16z"/><path d="M12 13v7.5"/>'),
    bell: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
    user: svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>')
  };

  var MENU_ICONS = {
    "panorama-monitoring": ICONS.radar,
    "situation-analysis": ICONS.chart,
    "security-management": ICONS.shield,
    "security-disposal": ICONS.zap,
    "resource-management": ICONS.archive,
    "system-management": ICONS.gear
  };

  /* ---------- 页面索引 ---------- */

  var PAGE_INDEX = {};
  var CHILD_TOTAL = 0;

  MENUS.forEach(function (pm) {
    (pm.children || []).forEach(function (c) {
      PAGE_INDEX[c.id] = { id: c.id, name: c.name, primary: pm.id, primaryName: pm.name };
      CHILD_TOTAL++;
    });
  });
  PAGE_INDEX["home"] = { id: "home", name: "平台功能总览", primary: null, primaryName: "" };
  PAGE_INDEX["asset-add"] = { id: "asset-add", name: "资产添加", primary: "resource-management", primaryName: "资源管理" };

  /* ---------- DOM 构建 ---------- */

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  var viewsRoot = null;
  var views = {};

  function buildHomeView() {
    var sec = el("section", "app-view");
    sec.setAttribute("data-page-id", "home");
    sec.id = "view-home";

    var cards = MENUS.map(function (pm) {
      var links = (pm.children || []).map(function (c) {
        return '<a class="home-link" href="#/' + c.id + '" data-page-id="' + c.id + '">' + c.name + "</a>";
      }).join("");
      return '<div class="home-card">' +
        '<div class="home-card-head">' +
        '<span class="home-card-icon">' + (MENU_ICONS[pm.id] || ICONS.box) + "</span>" +
        '<span class="home-card-title">' + pm.name + "</span>" +
        '<span class="home-card-count">' + (pm.children || []).length + " 项</span>" +
        "</div>" +
        '<div class="home-links">' + links + "</div>" +
        "</div>";
    }).join("");

    sec.innerHTML = '<div class="page-body">' +
      '<div class="page-title-row">' +
      '<h1 class="page-title">平台功能总览</h1>' +
      '<span class="page-title-note">共 ' + MENUS.length + " 个一级功能 · " + CHILD_TOTAL + " 个二级功能，全部在本页面内切换</span>" +
      "</div>" +
      '<div class="home-grid">' + cards + "</div>" +
      "</div>";
    return sec;
  }

  function buildPlaceholderView(id, name) {
    var sec = el("section", "app-view");
    sec.setAttribute("data-page-id", id);
    sec.id = "view-" + id;
    sec.innerHTML = '<div class="page-body">' +
      '<div class="page-title-row"><h1 class="page-title">' + name + "</h1></div>" +
      '<div class="dev-placeholder">' +
      '<div class="ph-icon">' + ICONS.box + "</div>" +
      '<div class="ph-title">' + name + "</div>" +
      '<div class="ph-desc">该功能页面尚未细化开发。点击顶部一级菜单或上方 tab，可在本页面内切换到其他功能。</div>' +
      "</div></div>";
    return sec;
  }

  function buildViews() {
    viewsRoot = document.getElementById("app-views");
    Array.prototype.forEach.call(viewsRoot.querySelectorAll(".app-view"), function (sec) {
      views[sec.getAttribute("data-page-id")] = sec;
    });

    MENUS.forEach(function (pm) {
      (pm.children || []).forEach(function (c) {
        if (views[c.id]) return;
        var sec = buildPlaceholderView(c.id, c.name);
        views[c.id] = sec;
        viewsRoot.appendChild(sec);
      });
    });

    views["home"] = buildHomeView();
    viewsRoot.appendChild(views["home"]);
  }

  /* ---------- 头部 ---------- */

  function renderHeader() {
    var mount = document.getElementById("shared-header");
    if (!mount) return;
    mount.innerHTML = '<header class="shared-header">' +
      '<div class="header-top">' +
      '<span class="header-spacer"></span>' +
      '<div class="platform-title">' + PLATFORM + "</div>" +
      '<div class="header-actions">' +
      '<button class="header-icon-btn" type="button" id="btn-bell" title="告警通知" aria-label="告警通知">' +
      ICONS.bell + '<span class="icon-badge" title="2 条未读告警">2</span></button>' +
      '<div class="header-user" title="辽宁管理中心"><span class="user-avatar">' + ICONS.user + "</span><span>辽宁管理中心</span></div>" +
      "</div></div>" +
      '<nav class="primary-nav" id="primary-nav"></nav>' +
      "</header>";

    var bell = document.getElementById("btn-bell");
    if (bell) {
      bell.addEventListener("click", function () {
        window.App.toast("当前有 2 条未读告警（演示数据）", "success");
      });
    }
  }

  function renderPrimaryNav(primaryId) {
    var nav = document.getElementById("primary-nav");
    if (!nav) return;
    nav.innerHTML = MENUS.map(function (pm) {
      var first = (pm.children || [])[0];
      var target = first ? first.id : "home";
      return '<a class="primary-nav-item' + (pm.id === primaryId ? " active" : "") +
        '" href="#/' + target + '" data-page-id="' + target + '">' +
        (MENU_ICONS[pm.id] || "") + "<span>" + pm.name + "</span></a>";
    }).join("");
  }

  function renderSubNav(activeId, primaryId) {
    var mount = document.getElementById("sub-nav");
    if (!mount) return;

    var bar = el("nav", "tab-bar");
    bar.appendChild(el("a", "tab-item tab-home" + (activeId === "home" ? " active" : ""),
      '<span class="tab-icon">' + ICONS.home + "</span><span>首页</span>"));

    if (primaryId) {
      var group = null;
      MENUS.forEach(function (pm) { if (pm.id === primaryId) group = pm; });
      if (group) {
        (group.children || []).forEach(function (c) {
          bar.appendChild(el("a", "tab-item" + (c.id === activeId ? " active" : ""),
            "<span>" + c.name + "</span>"));
          bar.lastChild.href = "#/" + c.id;
          bar.lastChild.setAttribute("data-page-id", c.id);
        });
      }
    }

    if (activeId === "asset-add") {
      var extra = el("a", "tab-item active", "<span>资产添加</span>");
      extra.href = "#/asset-add";
      extra.setAttribute("data-page-id", "asset-add");
      bar.appendChild(extra);
    }

    // 首页 tab 的跳转
    bar.firstChild.href = "#/home";
    bar.firstChild.setAttribute("data-page-id", "home");

    mount.innerHTML = "";
    mount.appendChild(bar);
  }

  /* ---------- 画布缩放 ----------
     等比例缩放（letterbox）：scale = max(SCALE_MIN, min(视口宽/1920, 视口高/1080))，
     取宽高比例中较小者，保证 1920×1080 画布永不变形；
     视口非 16:9 时在另一方向留白，小于 SCALE_MIN 触底后由 viewport 内部滚动。 */

  function fit() {
    var viewport = document.querySelector(".prototype-viewport");
    var stage = document.querySelector(".prototype-stage");
    var canvas = document.querySelector(".prototype-canvas");
    if (!viewport || !stage || !canvas) return;

    var scale = Math.max(SCALE_MIN, Math.min(viewport.clientWidth / CANVAS_W, viewport.clientHeight / CANVAS_H));
    canvas.style.transform = "scale(" + scale + ")";
    stage.style.width = CANVAS_W * scale + "px";
    stage.style.height = Math.max(CANVAS_H, canvas.offsetHeight) * scale + "px";
  }

  /* ---------- 需求规范按钮（二级页标题行最右侧，与左侧页面标题同行） ---------- */

  var ICON_DOC = svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>');

  var docBtnEl = null;

  function renderDocButton(activeId, activeName, view) {
    if (!docBtnEl) {
      docBtnEl = el("button", "doc-spec-btn", ICON_DOC + "<span>需求规范</span>");
      docBtnEl.type = "button";
      docBtnEl.id = "btn-doc-spec";
      docBtnEl.addEventListener("click", function () {
        openDocSpec(docBtnEl.getAttribute("data-page"), docBtnEl.getAttribute("data-name"));
      });
    }
    // 首页非二级功能，不展示
    if (activeId === "home") { docBtnEl.hidden = true; return; }
    // 挂到当前二级页标题行（page-title-row，flex 布局）最右侧：
    // appendChild 作为最后一个子元素 + margin-left:auto，原右侧按钮自动被挤到其左侧
    var row = view && view.querySelector(".page-title-row");
    if (row && docBtnEl.parentElement !== row) row.appendChild(docBtnEl);
    docBtnEl.hidden = false;
    docBtnEl.setAttribute("data-page", activeId);
    docBtnEl.setAttribute("data-name", activeName);
    docBtnEl.title = "查看「" + activeName + "」需求规范（文字 / 表格 / 配图）";
  }

  /* ---------- 需求规范弹窗（Markdown 渲染：文字 / 表格 / 图片） ---------- */

  function escHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // 行内语法：加粗 / 斜体 / 行内代码 / 链接（先转义再加工）
  function mdInline(s) {
    return s
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (all, txt, href) {
        return /^https?:/i.test(href) ? '<a href="' + href + '" target="_blank" rel="noopener">' + txt + "</a>" : txt;
      });
  }

  // 精简 Markdown 渲染器：标题 / 段落 / 列表 / 表格 / 围栏代码 / 引用 / 分隔线 / 图片
  function mdToHtml(src) {
    var lines = src.replace(/\r\n/g, "\n").split("\n");
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      // 围栏代码块
      if (/^```/.test(line)) {
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push("<pre><code>" + escHtml(buf.join("\n")) + "</code></pre>");
        continue;
      }

      // 标题
      var hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        var lv = hm[1].length;
        out.push("<h" + lv + ">" + mdInline(escHtml(hm[2])) + "</h" + lv + ">");
        i++;
        continue;
      }

      // 分隔线
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { out.push("<hr>"); i++; continue; }

      // 表格（表头行 + 分隔行）
      if (/\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1]) && /-/.test(lines[i + 1])) {
        var headCells = splitRow(line);
        var rows = [];
        i += 2;
        while (i < lines.length && /\|/.test(lines[i]) && lines[i].trim()) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        var t = '<table><thead><tr>' + headCells.map(function (c) { return "<th>" + mdInline(escHtml(c)) + "</th>"; }).join("") + "</tr></thead><tbody>";
        rows.forEach(function (r) {
          t += "<tr>" + headCells.map(function (_, ci) { return "<td>" + mdInline(escHtml(r[ci] || "")) + "</td>"; }).join("") + "</tr>";
        });
        out.push(t + "</tbody></table>");
        continue;
      }

      // 图片（独立行）
      var im = line.match(/^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$/);
      if (im) {
        out.push('<figure class="doc-md-figure"><img src="' + im[2] + '" alt="' + escHtml(im[1]) + '" loading="lazy">' +
          (im[1] ? "<figcaption>" + escHtml(im[1]) + "</figcaption>" : "") + "</figure>");
        i++;
        continue;
      }

      // 引用块
      if (/^>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push("<blockquote>" + q.map(function (s) { return "<p>" + mdInline(escHtml(s)) + "</p>"; }).join("") + "</blockquote>");
        continue;
      }

      // 列表（无序 / 有序，支持一层嵌套缩进）
      if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
        var ordered = /^\s*\d+\.\s+/.test(line);
        var items = [];
        while (i < lines.length && (/^\s*([-*]|\d+\.)\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
          if (/^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
            items.push([mdInline(escHtml(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, "")))]);
          } else {
            items[items.length - 1].push(mdInline(escHtml(lines[i].trim())));
          }
          i++;
        }
        var tag = ordered ? "ol" : "ul";
        out.push("<" + tag + ">" + items.map(function (it) { return "<li>" + it.join("<br>") + "</li>"; }).join("") + "</" + tag + ">");
        continue;
      }

      // 空行
      if (!line.trim()) { i++; continue; }

      // 段落（连续非空非结构行）
      var para = [];
      while (i < lines.length && lines[i].trim() &&
        !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i]) &&
        !/^\s*(-{3,}|\*{3,})\s*$/.test(lines[i]) &&
        !/^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      out.push("<p>" + mdInline(escHtml(para.join(" "))) + "</p>");
    }
    return out.join("\n");
  }

  function splitRow(rowLine) {
    var s = rowLine.trim().replace(/^\|/, "").replace(/\|$/, "");
    return s.split("|").map(function (c) { return c.trim(); });
  }

  var docModalEl = null;

  function ensureDocModal() {
    if (docModalEl) return docModalEl;
    var canvas = document.querySelector(".prototype-canvas");
    var overlay = el("div", "doc-modal-overlay");
    overlay.id = "doc-modal";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="doc-modal" role="dialog" aria-modal="true">' +
      '<div class="doc-modal-head">' +
      '<span class="doc-modal-title"></span>' +
      '<span class="doc-modal-meta"></span>' +
      '<button class="doc-modal-close" type="button" title="关闭（Esc）">×</button>' +
      "</div>" +
      '<div class="doc-modal-body doc-md"></div>' +
      "</div>";
    canvas.appendChild(overlay);

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeDocSpec();
    });
    overlay.querySelector(".doc-modal-close").addEventListener("click", closeDocSpec);
    docModalEl = overlay;
    return overlay;
  }

  function openDocSpec(pageId, pageName) {
    var specs = (window.__DOC_SPECS || {})[pageId];
    var overlay = ensureDocModal();
    var body = overlay.querySelector(".doc-modal-body");
    var title = overlay.querySelector(".doc-modal-title");
    var meta = overlay.querySelector(".doc-modal-meta");
    title.textContent = "需求规范 · " + pageName;

    if (!specs || !specs.length) {
      meta.textContent = "";
      body.innerHTML =
        '<div class="doc-md-empty">' +
        '<div class="doc-md-empty-title">暂无需求规范文档</div>' +
        '<div class="doc-md-empty-desc">请在项目 doc/' + pageName + '/ 目录下放置 Markdown 文档后重新构建。<br>规范：doc/&lt;二级功能菜单名&gt;/*.md，配图放同目录 图片 子文件夹并以相对路径引用。</div>' +
        "</div>";
    } else {
      meta.textContent = specs.length > 1 ? specs.length + " 份文档" : specs[0].name;
      body.innerHTML = specs.map(function (sp, idx) {
        var html = mdToHtml(sp.md);
        var head = specs.length > 1
          ? '<div class="doc-md-file">' + (idx + 1) + ". " + escHtml(sp.name) + "</div>"
          : "";
        return head + html;
      }).join('<hr class="doc-md-sep">');
      body.scrollTop = 0;
    }
    overlay.hidden = false;
  }

  function closeDocSpec() {
    if (docModalEl) docModalEl.hidden = true;
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && docModalEl && !docModalEl.hidden) closeDocSpec();
  });

  /* ---------- 路由 ---------- */

  var lastRendered = null;

  function showView(id) {
    var meta = PAGE_INDEX[id] || PAGE_INDEX["home"];
    var view = views[id] || views["home"];

    Object.keys(views).forEach(function (k) { views[k].classList.remove("active"); });
    view.classList.add("active");
    lastRendered = meta.id;

    renderPrimaryNav(meta.primary);
    renderSubNav(meta.id, meta.primary);
    renderDocButton(meta.id, meta.name, view);
    document.title = meta.name + " - " + PLATFORM;

    var viewport = document.querySelector(".prototype-viewport");
    if (viewport) viewport.scrollTop = 0;

    requestAnimationFrame(fit);
  }

  // 立即渲染，不等 hashchange（浏览器对 hash 变更的事件派发时机不一致）
  function navigate(id) {
    if (!views[id]) id = "home";
    if (location.hash !== "#/" + id) {
      location.hash = "#/" + id;   // 保留 hash 便于刷新与前进后退
    }
    if (lastRendered !== id) showView(id);
  }

  function onRoute() {
    var id = (location.hash || "").replace(/^#\/?/, "") || "home";
    if (!views[id]) id = "home";
    if (lastRendered !== id) showView(id);
  }

  window.App = {
    showView: navigate,
    refit: fit,
    toast: function (msg, type) {
      if (typeof window.__showToast === "function") window.__showToast(msg, type);
    }
  };

  /* ---------- 事件 ---------- */

  document.addEventListener("click", function (e) {
    // 表单控件自身的行为（勾选、下拉、输入）不允许被页面跳转代理拦截
    var t = e.target;
    if (t.closest && t.closest("input, select, textarea, option, label")) return;
    // 「取消 / 关闭」等返回按钮（资产添加 -> 资产列表）
    var back = t.closest ? t.closest("[data-go-back]") : null;
    if (back) {
      e.preventDefault();
      navigate(back.getAttribute("data-go-back"));
      return;
    }
    // 一级菜单 / tab / 首页卡片等页内跳转
    // 仅响应真正的链接元素；section.app-view 容器虽带 data-page-id（用于视图注册），但不作为跳转目标
    var trigger = t.closest ? t.closest("a[data-page-id], button[data-page-id]") : null;
    if (trigger) {
      e.preventDefault();
      navigate(trigger.getAttribute("data-page-id"));
    }
  });

  window.addEventListener("hashchange", onRoute);
  window.addEventListener("resize", fit);

  buildViews();
  renderHeader();

  if (window.ResizeObserver) {
    new ResizeObserver(function () { fit(); }).observe(document.querySelector(".prototype-canvas"));
  }

  onRoute();
  window.addEventListener("load", fit);
})();
