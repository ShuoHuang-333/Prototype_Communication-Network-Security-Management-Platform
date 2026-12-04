/* ===== 区域管理模块（左树右表） ===== */

(function () {
  "use strict";
  var ui = window.ResourceManagementUI;

  var $ = function (id) { return document.getElementById(id); };

  var toast = ui.notify;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------- 区域树数据 ---------- */

  /* 区域树由站点台账派生（见下方 buildTree），此处仅声明 */
  var TREE = [];

  var ICON_FOLDER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.2 3.9a2 2 0 0 0-1.7-.9H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
  var ICON_CARET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
  var ICON_GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg>';
  var ICON_BUILDING = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>';

  /* ---------- 区域列表数据：与左侧区域树四级完全对应 ----------
     国家电网（本级/分组）→ 国网上海市电力公司（本级/分组）→ 12 家组织（下级/分组）
     → 60 条站点（下级/终端，逐条复制站点管理台账）。
     分组节点电压等级/厂站类型留「—」；站点字段沿用站点管理页 ST_DATA 口径。 */

  var inventory = window.ResourceRegionInventory;
  var RG_COMPANY = inventory.company;
  var RG_UNITS = inventory.units;
  var RG_SITES = inventory.sites;
  var RG_DATA = inventory.rows;

  /* 区域树按层级派生：国家电网 → 国网上海市电力公司 → 12 家组织 → 站点，节点键带字段前缀用于过滤 */
  (function buildTree() {
    TREE.push({
      name: RG_COMPANY,
      key: "c:" + RG_COMPANY,
      open: true,
      children: RG_UNITS.map(function (org) {
        return {
          name: org,
          key: "o:" + org,
          children: RG_SITES.filter(function (s) { return s.org === org; }).map(function (s) {
            return { name: s.name, key: "n:" + s.name, children: [] };
          })
        };
      })
    });
  })();

  /* ---------- 状态 ---------- */

  var state = {
    page: 1,
    size: 20,
    treeNode: "",     // 树节点过滤关键字（空 = 全网）
    voltage: "",
    station: "",
    keyword: ""
  };

  function pagerHtml(total, page, size) {
    return ui.pages(page, Math.max(1, Math.ceil(total / size)));
  }

  /* ---------- 区域树渲染 ---------- */

  function nodeHtml(node, isRoot) {
    var hasKids = node.children && node.children.length > 0;
    var html = '<button class="rg-node' + (isRoot ? " active" : "") + (node.open ? " is-open" : "") + '" type="button"' +
      ' data-node="' + esc(isRoot ? "" : node.key) + '"' + (hasKids ? ' aria-expanded="' + !!node.open + '"' : "") + '>' +
      '<span class="rg-node-caret' + (hasKids ? "" : " is-leaf") + '">' + ICON_CARET + "</span>" +
      '<span class="rg-node-icon">' + (isRoot ? ICON_GLOBE : (hasKids ? ICON_FOLDER : ICON_BUILDING)) + "</span>" +
      '<span class="rg-node-label">' + esc(isRoot ? "国家电网" : node.name) + "</span></button>";
    if (hasKids) {
      html += '<div class="rg-children" data-parent="' + esc(node.key) + '"' + (node.open ? "" : " hidden") + ">";
      node.children.forEach(function (c) {
        var child = typeof c === "string" ? { name: c, children: [] } : c;
        html += nodeHtml(child, false);
      });
      html += "</div>";
    }
    return html;
  }

  function renderTree() {
    var html = nodeHtml({ name: "国家电网", children: TREE, open: true }, true);
    $("rg-tree").innerHTML = html;
  }

  function setNodeOpen(nodeBtn, open) {
    nodeBtn.classList.toggle("is-open", open);
    var kids = nodeBtn.nextElementSibling;

    if (kids?.classList.contains("rg-children")) {
      kids.hidden = !open;
      nodeBtn.setAttribute("aria-expanded", String(open));
    }
  }

  $("rg-tree").addEventListener("click", function (e) {
    var node = e.target.closest ? e.target.closest(".rg-node") : null;
    if (!node) return;
    var caret = e.target.closest ? e.target.closest(".rg-node-caret") : null;
    /* 点箭头（含根节点等 active 节点）：仅展开/收起，不改变选中、不过滤列表 */
    if (caret && !caret.classList.contains("is-leaf")) {
      setNodeOpen(node, !node.classList.contains("is-open"));
      return;
    }
    /* 点名称/图标：选中并过滤列表 */
    Array.prototype.forEach.call(document.querySelectorAll("#rg-tree .rg-node"), function (n) {
      n.classList.remove("active");
    });
    node.classList.add("active");
    state.treeNode = node.getAttribute("data-node") || "";
    state.page = 1;
    renderTable();
    var label = node.querySelector(".rg-node-label").textContent;
    toast(state.treeNode ? "已按「" + label + "」过滤区域列表" : "已展示国家电网区域", "success");
  });

  $("rg-tree-expand-all").addEventListener("click", function () {
    var opening = this.textContent === "全部展开";
    var root = document.querySelector("#rg-tree > .rg-node");
    Array.prototype.forEach.call(document.querySelectorAll("#rg-tree .rg-node"), function (n) {
      if (n.querySelector(".rg-node-caret.is-leaf")) return;   /* 叶节点无子树 */
      if (opening) setNodeOpen(n, true);
      else if (n !== root) setNodeOpen(n, false);              /* 全部收起保留国家电网根节点展开，树不会整棵消失 */
    });
    this.textContent = opening ? "全部收起" : "全部展开";
  });

  /* ---------- 列表渲染 ---------- */

  function filteredList() {
    return RG_DATA.filter(function (r) {
      if (state.treeNode) {
        var key = state.treeNode;
        if (key.indexOf("c:") === 0) {
          var company = key.slice(2);
          /* 公司节点：公司自身 + 下属组织 + 组织下站点 */
          if (r.name !== company && r.parent !== company && RG_UNITS.indexOf(r.parent) === -1) return false;
        } else if (key.indexOf("o:") === 0) {
          var org = key.slice(2);
          /* 组织节点：组织自身 + 该组织下站点 */
          if (r.name !== org && r.parent !== org) return false;
        } else if (key.indexOf("n:") === 0 && r.name !== key.slice(2)) {
          return false;
        }
      }
      if (state.voltage && r.voltage !== state.voltage) return false;
      if (state.station && r.station !== state.station) return false;
      if (state.keyword && (r.name.indexOf(state.keyword) === -1 && r.short.indexOf(state.keyword) === -1)) return false;
      return true;
    });
  }

  function renderTable() {
    var list = filteredList();
    var pages = Math.max(1, Math.ceil(list.length / state.size));
    if (state.page > pages) state.page = pages;
    var page = state.page;
    var rows = list.slice((page - 1) * state.size, page * state.size);

    var html = "";
    if (!rows.length) {
      html = '<tr><td colspan="11"><div class="rg-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
        "<span>暂无数据</span></div></td></tr>";
    } else {
      rows.forEach(function (r, i) {
        var idx = (page - 1) * state.size + i + 1;
        html += "<tr>" +
          '<td class="align-center"><input class="checkbox rg-row" type="checkbox" aria-label="选择 ' + esc(r.name) + '"></td>' +
          "<td>" + idx + "</td>" +
          '<td class="cell-strong">' + esc(r.name) + "</td>" +
          "<td>" + esc(r.short) + "</td>" +
          "<td>" + esc(r.parent) + "</td>" +
          "<td>" + esc(r.level) + "</td>" +
          "<td>" + esc(r.nodeType) + "</td>" +
          '<td class="num">' + esc(r.voltage) + "</td>" +
          "<td>" + esc(r.station) + "</td>" +
          "<td>" + esc(r.siteAttr) + "</td>" +
          '<td class="align-center"><span class="rg-actions">' +
          '<button class="icon-btn" type="button" data-act="edit" data-idx="' + idx + '" title="编辑" aria-label="编辑">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>' +
          '<button class="icon-btn is-danger" type="button" data-act="remove" data-idx="' + idx + '" title="删除" aria-label="删除">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
          "</span></td></tr>";
      });
    }
    $("rg-tbody").innerHTML = html;
    $("rg-count").textContent = "总共 " + list.length + " 条数据";
    $("rg-pages").innerHTML = pagerHtml(list.length, page, state.size);
    $("rg-jump").value = String(page);
    syncCheckAll();
  }

  function syncCheckAll() {
    var all = document.querySelectorAll("#rg-tbody .rg-row");
    var checked = document.querySelectorAll("#rg-tbody .rg-row:checked");
    var head = $("rg-check-all");
    head.checked = all.length > 0 && checked.length === all.length;
    head.indeterminate = checked.length > 0 && checked.length < all.length;
  }

  /* ---------- 工具栏事件 ---------- */

  $("rg-check-all").addEventListener("change", function () {
    var on = this.checked;
    Array.prototype.forEach.call(document.querySelectorAll("#rg-tbody .rg-row"), function (cb) { cb.checked = on; });
    syncCheckAll();
  });

  $("rg-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("rg-row")) syncCheckAll();
  });

  $("rg-tbody").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-act]") : null;
    if (!btn) return;
    var row = filteredList()[(parseInt(btn.getAttribute("data-idx"), 10) || 1) - 1];
    if (!row) return;
    if (btn.getAttribute("data-act") === "edit") {
      toast("编辑区域暂不可用");
    } else {
      toast("删除区域暂不可用");
    }
  });

  $("rg-search").addEventListener("click", function () {
    state.keyword = $("rg-f-key").value.trim();
    state.voltage = $("rg-f-voltage").value;
    state.station = $("rg-f-station").value;
    state.page = 1;
    renderTable();
    toast("查询完成，共 " + filteredList().length + " 条记录", "success");
  });

  $("rg-f-key").addEventListener("keydown", function (e) {
    if (e.key === "Enter") $("rg-search").click();
  });

  $("rg-f-voltage").addEventListener("change", function () {
    state.voltage = this.value;
    state.page = 1;
    renderTable();
  });

  $("rg-f-station").addEventListener("change", function () {
    state.station = this.value;
    state.page = 1;
    renderTable();
  });

  $("rg-refresh").addEventListener("click", function () {
    renderTable();
    toast("数据已刷新", "success");
  });

  function pickRows() {
    return Array.prototype.filter.call(
      document.querySelectorAll("#rg-tbody .rg-row"),
      function (cb) { return cb.checked; }
    );
  }

  $("rg-add").addEventListener("click", openModal);

  $("rg-remove").addEventListener("click", function () {
    var n = pickRows().length;
    if (!n) { toast("请先勾选需要删除的区域", "error"); return; }
    toast("删除区域暂不可用");
  });

  $("rg-import").addEventListener("click", function () {
    toast("导入区域暂不可用");
  });

  /* ---------- 新增区域弹窗 ---------- */

  function setNodeKindUi() {
    var kind = $("rg-m-type").value;
    var isGroup = kind === "分组节点";
    var voltage = $("rg-m-voltage");
    voltage.disabled = isGroup;
    if (isGroup) voltage.value = "";
    $("rg-m-voltage-required").style.display = isGroup ? "none" : "";
    Array.prototype.forEach.call(document.querySelectorAll("#rg-help-type .rg-help-item"), function (item) {
      item.classList.toggle("is-active", item.getAttribute("data-type") === kind);
    });
  }

  function setLevelHelp() {
    var level = $("rg-m-level").value;
    Array.prototype.forEach.call(document.querySelectorAll("#rg-help-level .rg-help-item"), function (item) {
      item.classList.toggle("is-active", item.getAttribute("data-level") === level);
    });
  }

  function openModal() {
    $("rg-m-name").value = "";
    $("rg-m-short").value = "";
    $("rg-m-level").value = "";
    $("rg-m-type").value = "终端节点";
    $("rg-m-relate").checked = false;
    $("rg-m-voltage").value = "";
    [$("rg-m-name"), $("rg-m-level"), $("rg-m-voltage")].forEach(function (el) {
      el.classList.remove("is-error");
    });
    setNodeKindUi();
    setLevelHelp();
    ui.open($("rg-modal"), { focus: $("rg-m-name"), onClose: closeModal });
  }

  function closeModal() {
    ui.close($("rg-modal"));
  }

  $("rg-modal-close").addEventListener("click", closeModal);
  $("rg-modal-cancel").addEventListener("click", closeModal);

  $("rg-m-type").addEventListener("change", setNodeKindUi);
  $("rg-m-level").addEventListener("change", setLevelHelp);

  $("rg-modal").addEventListener("click", function (e) {
    if (e.target === this) closeModal();
  });

  $("rg-modal-submit").addEventListener("click", function () {
    var name = $("rg-m-name");
    var level = $("rg-m-level");
    var voltage = $("rg-m-voltage");
    var bad = null;
    [name, level, voltage].forEach(function (el) { el.classList.remove("is-error"); });
    if (!name.value.trim()) bad = bad || name;
    if (!level.value) bad = bad || level;
    if (!voltage.disabled && !voltage.value) bad = bad || voltage;
    if (bad) {
      bad.classList.add("is-error");
      bad.focus();
      toast(bad === voltage ? "终端节点必须配置电压等级" : "请填写必填项", "error");
      return;
    }
    toast("新增区域提交暂不可用");
  });

  /* ---------- 分页事件 ---------- */

  $("rg-pages").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-page]") : null;
    if (!btn || btn.disabled) return;
    var v = btn.getAttribute("data-page");
    var pages = Math.max(1, Math.ceil(filteredList().length / state.size));
    if (v === "prev") state.page = Math.max(1, state.page - 1);
    else if (v === "next") state.page = Math.min(pages, state.page + 1);
    renderTable();
  });

  $("rg-page-size").addEventListener("change", function () {
    state.size = parseInt(this.value, 10) || 20;
    state.page = 1;
    renderTable();
  });

  $("rg-jump").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var pages = Math.max(1, Math.ceil(filteredList().length / state.size));
    var v = parseInt(this.value, 10);
    state.page = isNaN(v) ? 1 : Math.min(pages, Math.max(1, v));
    renderTable();
  });

  /* ---------- 初始化 ---------- */

  renderTree();
  renderTable();

})();
