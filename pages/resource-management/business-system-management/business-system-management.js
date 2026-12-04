/* ===== 传输网管系统同步模块（网管系统同步 / 同步记录 双 tab） ===== */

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

  /* ---------- 网管系统同步：数据与状态字典 ---------- */

  var SYNC_META = {
    success: { text: "同步成功", tag: "tag-success" },
    error:   { text: "同步失败", tag: "tag-error" },
    pending: { text: "未同步",   tag: "tag-neutral" }
  };

  /* 北向接口状态：up=可用（接口可达、正常提供北向数据），down=不可用（连接超时/离线/未接入） */
  var NB_META = {
    up:   { text: "可用",   tag: "tag-success" },
    down: { text: "不可用", tag: "tag-error" }
  };

  var NMS_DATA = window.ResourceManagementNms.map(function (row) { return { ...row }; });

  /* ---------- 同步记录：数据与状态字典 ---------- */

  var LOG_META = {
    success: { text: "成功", tag: "tag-success" },
    error:   { text: "失败", tag: "tag-error" }
  };

  var NMS_LOG = [
    { id: "SYNC-20260915-0001", sys: "华为 U2000 传输网管",   start: "2026-09-15 10:20:00", end: "2026-09-15 10:20:03", cost: "3s",    ne: 1286, result: "success", user: "张伟", note: "同步任务执行成功" },
    { id: "SYNC-20260915-0002", sys: "烽火 OTN 传输网管",     start: "2026-09-15 10:20:02", end: "2026-09-15 10:20:05", cost: "3s",    ne: 536,  result: "success", user: "李强", note: "同步任务执行成功" },
    { id: "SYNC-20260915-0003", sys: "上海贝尔 1350OMS 网管", start: "2026-09-15 03:00:00", end: "2026-09-15 03:02:18", cost: "2m18s", ne: 0,    result: "error",   user: "王芳", note: "网管连接超时，请检查 IP、端口与账号配置" },
    { id: "SYNC-20260915-0004", sys: "中兴 ZXONM 传输网管",   start: "2026-09-15 02:00:00", end: "2026-09-15 02:11:35", cost: "11m35s", ne: 942, result: "success", user: "张伟", note: "同步任务执行成功" },
    { id: "SYNC-20260914-0005", sys: "华为 U2000 传输网管",   start: "2026-09-14 18:30:00", end: "2026-09-14 18:30:04", cost: "4s",    ne: 1284, result: "success", user: "李强", note: "同步任务执行成功" },
    { id: "SYNC-20260914-0006", sys: "上海贝尔 1350OMS 网管", start: "2026-09-14 16:05:00", end: "2026-09-14 16:05:32", cost: "32s",   ne: 0,    result: "error",   user: "张伟", note: "网元鉴权失败，账号权限不足" },
    { id: "SYNC-20260914-0007", sys: "烽火 OTN 传输网管",     start: "2026-09-14 14:20:00", end: "2026-09-14 14:20:03", cost: "3s",    ne: 536,  result: "success", user: "王芳", note: "同步任务执行成功" },
    { id: "SYNC-20260914-0008", sys: "华为 U2000 备用网管",   start: "2026-09-14 09:00:00", end: "2026-09-14 09:00:21", cost: "21s",   ne: 0,    result: "error",   user: "李强", note: "网管处于离线状态，同步中止" },
    { id: "SYNC-20260913-0009", sys: "中兴 ZXONM 传输网管",   start: "2026-09-13 20:10:00", end: "2026-09-13 20:10:06", cost: "6s",    ne: 940,  result: "success", user: "张伟", note: "同步任务执行成功" },
    { id: "SYNC-20260913-0010", sys: "华为 U2000 传输网管",   start: "2026-09-13 03:00:00", end: "2026-09-13 03:09:48", cost: "9m48s", ne: 1280, result: "success", user: "李强", note: "同步任务执行成功" },
    { id: "SYNC-20260912-0011", sys: "烽火 OTN 传输网管",     start: "2026-09-12 03:00:00", end: "2026-09-12 03:03:12", cost: "3m12s", ne: 534,  result: "success", user: "王芳", note: "同步任务执行成功" },
    { id: "SYNC-20260912-0012", sys: "中兴 ZXONM 传输网管",   start: "2026-09-12 10:00:00", end: "2026-09-12 10:00:05", cost: "5s",    ne: 938,  result: "success", user: "张伟", note: "同步任务执行成功" }
  ];

  /* ---------- 分页状态 ---------- */

  var syncState = { page: 1, size: 20, list: NMS_DATA.slice() };
  var logState = { page: 1, size: 20, list: NMS_LOG.slice() };

  function pagerHtml(total, page, size) {
    return ui.pages(page, Math.max(1, Math.ceil(total / size)));
  }

  /* ---------- 面板一：渲染 ---------- */

  function renderSyncSummary() {
    var ok = 0, bad = 0, ne = 0;
    NMS_DATA.forEach(function (r) {
      if (r.status === "success") { ok++; ne += r.ne; }
      if (r.status === "error") bad++;
    });
    $("nms-m-total").textContent = String(NMS_DATA.length);
    $("nms-m-success").textContent = String(ok);
    $("nms-m-error").textContent = String(bad);
    $("nms-m-ne").textContent = String(ne);
  }

  function renderSyncTable() {
    var list = syncState.list;
    var size = syncState.size;
    var pages = Math.max(1, Math.ceil(list.length / size));
    if (syncState.page > pages) syncState.page = pages;
    var page = syncState.page;
    var rows = list.slice((page - 1) * size, page * size);

    var html = "";
    if (!rows.length) {
      html = '<tr><td colspan="13"><div class="nms-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
        "<span>暂无数据</span></div></td></tr>";
    } else {
      rows.forEach(function (r, i) {
        var meta = SYNC_META[r.status] || SYNC_META.pending;
        var idx = (page - 1) * size + i + 1;
        html += "<tr>" +
          '<td class="align-center"><input class="checkbox nms-row" type="checkbox" aria-label="选择 ' + esc(r.name) + '"></td>' +
          "<td>" + idx + "</td>" +
          '<td class="cell-strong">' + esc(r.name) + "</td>" +
          "<td>" + esc(r.vendor) + "</td>" +
          "<td>" + esc(r.ver) + "</td>" +
          '<td class="cell-mono">' + esc(r.ip) + "</td>" +
          '<td class="cell-mono">' + esc(r.port) + "</td>" +
          "<td>" + esc(r.proto) + "</td>" +
          '<td class="align-center"><span class="status-tag ' + (NB_META[r.nb] || NB_META.down).tag + '"><span class="status-dot"></span>' + (NB_META[r.nb] || NB_META.down).text + "</span></td>" +
          '<td class="align-center num">' + r.ne + "</td>" +
          '<td class="cell-mono">' + esc(r.last) + "</td>" +
          '<td><span class="status-tag ' + meta.tag + '"><span class="status-dot"></span>' + meta.text + "</span></td>" +
          '<td class="align-center"><span class="nms-actions">' +
          '<button class="icon-btn" type="button" data-act="sync" data-idx="' + idx + '" title="立即同步" aria-label="立即同步">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg></button>' +
          '<button class="icon-btn" type="button" data-act="detail" data-idx="' + idx + '" title="查看详情" aria-label="查看详情">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
          "</span></td></tr>";
      });
    }
    $("nms-tbody").innerHTML = html;
    $("nms-count").textContent = "总共 " + list.length + " 条数据";
    $("nms-pages").innerHTML = pagerHtml(list.length, page, size);
    $("nms-jump").value = String(page);
    syncCheckAllSync();
  }

  function syncCheckAllSync() {
    var all = document.querySelectorAll("#nms-tbody .nms-row");
    var checked = document.querySelectorAll("#nms-tbody .nms-row:checked");
    var head = $("nms-check-all");
    head.checked = all.length > 0 && checked.length === all.length;
    head.indeterminate = checked.length > 0 && checked.length < all.length;
  }

  /* ---------- 面板二：渲染 ---------- */

  function renderLogSummary() {
    var ok = 0, bad = 0, last = "—";
    NMS_LOG.forEach(function (r) {
      if (r.result === "success") ok++;
      if (r.result === "error") bad++;
    });
    NMS_LOG.forEach(function (r) {
      if (r.end > last || last === "—") last = r.end;
    });
    $("nms-r-total").textContent = String(NMS_LOG.length);
    $("nms-r-success").textContent = String(ok);
    $("nms-r-fail").textContent = String(bad);
    $("nms-r-last").textContent = last;
  }

  function renderLogTable() {
    var list = logState.list;
    var size = logState.size;
    var pages = Math.max(1, Math.ceil(list.length / size));
    if (logState.page > pages) logState.page = pages;
    var page = logState.page;
    var rows = list.slice((page - 1) * size, page * size);

    var html = "";
    if (!rows.length) {
      html = '<tr><td colspan="11"><div class="nms-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
        "<span>暂无数据</span></div></td></tr>";
    } else {
      rows.forEach(function (r, i) {
        var meta = LOG_META[r.result] || LOG_META.error;
        var idx = (page - 1) * size + i + 1;
        html += "<tr>" +
          '<td class="align-center"><input class="checkbox nms-log-row" type="checkbox" aria-label="选择 ' + esc(r.id) + '"></td>' +
          "<td>" + idx + "</td>" +
          '<td class="cell-mono">' + esc(r.id) + "</td>" +
          '<td class="cell-strong">' + esc(r.sys) + "</td>" +
          '<td class="cell-mono">' + esc(r.start) + "</td>" +
          '<td class="cell-mono">' + esc(r.end) + "</td>" +
          "<td>" + esc(r.cost) + "</td>" +
          '<td class="align-center num">' + r.ne + "</td>" +
          '<td><span class="status-tag ' + meta.tag + '"><span class="status-dot"></span>' + meta.text + "</span></td>" +
          "<td>" + esc(r.user) + "</td>" +
          '<td class="cell-empty">' + esc(r.note) + "</td>" +
          "</tr>";
      });
    }
    $("nms-log-tbody").innerHTML = html;
    $("nms-log-count").textContent = "总共 " + list.length + " 条数据";
    $("nms-log-pages").innerHTML = pagerHtml(list.length, page, size);
    $("nms-log-jump").value = String(page);
    $("nms-log-check-all").checked = false;
    $("nms-log-check-all").indeterminate = false;
  }

  function syncLogCheckAll() {
    var all = document.querySelectorAll("#nms-log-tbody .nms-log-row");
    var checked = document.querySelectorAll("#nms-log-tbody .nms-log-row:checked");
    var head = $("nms-log-check-all");
    head.checked = all.length > 0 && checked.length === all.length;
    head.indeterminate = checked.length > 0 && checked.length < all.length;
  }

  /* ---------- tab 切换 ---------- */

  function switchTab(name) {
    Array.prototype.forEach.call(document.querySelectorAll("#nms-tabbar .nms-tab"), function (b) {
      var on = b.getAttribute("data-nms-tab") === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("nms-panel-sync").hidden = name !== "sync";
    $("nms-panel-record").hidden = name !== "record";
  }

  $("nms-tabbar").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-nms-tab]") : null;
    if (btn) switchTab(btn.getAttribute("data-nms-tab"));
  });

  /* ---------- 筛选 ---------- */

  function applySyncFilter() {
    var name = $("nms-f-name").value.trim();
    var vendor = $("nms-f-vendor").value;
    var status = $("nms-f-status").value;
    syncState.list = NMS_DATA.filter(function (r) {
      if (name && r.name.indexOf(name) === -1) return false;
      if (vendor && r.vendor !== vendor) return false;
      if (status && r.status !== status) return false;
      return true;
    });
    syncState.page = 1;
    renderSyncTable();
    toast("查询完成，共 " + syncState.list.length + " 条记录", "success");
  }

  $("nms-toggle-filter").addEventListener("click", function () {
    var bar = $("nms-filter-bar");
    bar.hidden = !bar.hidden;
    this.setAttribute("aria-expanded", String(!bar.hidden));
  });

  $("nms-f-query").addEventListener("click", applySyncFilter);

  $("nms-f-reset").addEventListener("click", function () {
    $("nms-f-name").value = "";
    $("nms-f-vendor").value = "";
    $("nms-f-status").value = "";
    syncState.list = NMS_DATA.slice();
    syncState.page = 1;
    renderSyncTable();
    toast("筛选条件已重置", "success");
  });

  /* ---------- 面板一：操作 ---------- */

  $("nms-check-all").addEventListener("change", function () {
    var on = this.checked;
    Array.prototype.forEach.call(document.querySelectorAll("#nms-tbody .nms-row"), function (cb) { cb.checked = on; });
    syncCheckAllSync();
  });

  $("nms-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("nms-row")) syncCheckAllSync();
  });

  /* ---------- 网管系统详情弹窗（CORBA 北向网管属性） ---------- */

  function nmsDetailItem(label, value) {
    return '<div class="nms-detail-item"><span class="nms-detail-l">' + label +
      '</span><span class="nms-detail-v">' + value + "</span></div>";
  }

  function openNmsDetail(row, trigger) {
    var meta = SYNC_META[row.status] || SYNC_META.pending;
    $("nms-detail-body").innerHTML =
      '<div class="nms-detail-sec"><div class="nms-detail-sec-title">基本信息</div><div class="nms-detail-grid">' +
      nmsDetailItem("网管标识（EMS）", esc(row.emsId || "—")) +
      nmsDetailItem("网管名称", esc(row.name)) +
      nmsDetailItem("网管类型", esc(row.nmsType || "—")) +
      nmsDetailItem("网管版本", esc(row.ver)) +
      nmsDetailItem("网管厂商", esc(row.vendor)) +
      nmsDetailItem("友好名称", esc(row.friendly || "—")) +
      "</div></div>" +
      '<div class="nms-detail-sec"><div class="nms-detail-sec-title">附加信息</div><div class="nms-detail-grid">' +
      nmsDetailItem("网管位置", esc(row.location || "—")) +
      nmsDetailItem("网管地址", esc(row.ip + ":" + row.port)) +
      nmsDetailItem("网管管理网元数量", row.managedNe == null ? "—" : row.managedNe + " 个") +
      nmsDetailItem("网管可管网元数量", row.capNe == null ? "—" : row.capNe + " 个") +
      "</div></div>" +
      '<div class="nms-detail-sec"><div class="nms-detail-sec-title">同步信息</div><div class="nms-detail-grid">' +
      nmsDetailItem("北向协议", esc(row.proto)) +
      nmsDetailItem("北向接口状态", '<span class="status-tag ' + (NB_META[row.nb] || NB_META.down).tag + '"><span class="status-dot"></span>' + (NB_META[row.nb] || NB_META.down).text + "</span>") +
      nmsDetailItem("已同步网元数", row.ne + " 个") +
      nmsDetailItem("最近同步时间", esc(row.last)) +
      nmsDetailItem("同步状态", '<span class="status-tag ' + meta.tag + '"><span class="status-dot"></span>' + meta.text + "</span>") +
      nmsDetailItem("数据来源", esc(row.source || "—")) +
      "</div></div>";
    $("nms-detail-title").textContent = "网管系统详情 - " + row.name;
    ui.open($("nms-detail-modal"), { trigger: trigger });
  }

  $("nms-detail-close").addEventListener("click", function () {
    ui.close($("nms-detail-modal"));
  });
  $("nms-detail-modal").addEventListener("click", function (e) {
    if (e.target === this) ui.close(this);
  });

  $("nms-tbody").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-act]") : null;
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    var row = syncState.list[(parseInt(btn.getAttribute("data-idx"), 10) || 1) - 1];
    if (!row) return;
    if (act === "sync") {
      toast("同步任务下发暂不可用");
    } else {
      openNmsDetail(row, btn);
    }
  });

  function pickRows() {
    return Array.prototype.filter.call(
      document.querySelectorAll("#nms-tbody .nms-row"),
      function (cb) { return cb.checked; }
    );
  }

  $("nms-sync-selected").addEventListener("click", function () {
    var n = pickRows().length;
    if (!n) { toast("请先勾选需要同步的网管系统", "error"); return; }
    toast("同步任务下发暂不可用");
  });

  $("nms-stop").addEventListener("click", function () {
    var n = pickRows().length;
    if (!n) { toast("请先勾选需要停止的网管系统", "error"); return; }
    toast("停止同步任务暂不可用");
  });

  $("nms-remove").addEventListener("click", function () {
    var n = pickRows().length;
    if (!n) { toast("请先勾选需要删除的网管系统", "error"); return; }
    toast("删除网管系统暂不可用");
  });

  $("nms-refresh").addEventListener("click", function () {
    renderSyncSummary();
    renderSyncTable();
    toast("数据已刷新", "success");
  });

  /* ---------- 新增网管系统弹窗 ---------- */

  var NMS_ADD_DEFAULT_PORT = { CORBA: "31943", SNMP: "161", REST: "443", TL1: "31943", SSH: "22", FTP: "21" };

  function openNmsAdd() {
    $("nms-add-name").value = "";
    $("nms-add-ip").value = "";
    $("nms-add-port").value = NMS_ADD_DEFAULT_PORT.CORBA;
    $("nms-add-proto").value = "CORBA";
    ui.open($("nms-add-modal"), { focus: $("nms-add-name"), onClose: closeNmsAdd });
  }

  function closeNmsAdd() {
    ui.close($("nms-add-modal"));
  }

  function nmsAddVendorOf(name) {
    if (name.indexOf("华为") > -1) return "华为";
    if (name.indexOf("中兴") > -1) return "中兴";
    if (name.indexOf("烽火") > -1) return "烽火";
    if (name.indexOf("贝尔") > -1) return "上海贝尔";
    if (name.indexOf("诺基亚") > -1) return "诺基亚";
    return "—";
  }

  function submitNmsAdd() {
    var name = $("nms-add-name").value.trim();
    var ip = $("nms-add-ip").value.trim();
    var port = $("nms-add-port").value.trim();
    var proto = $("nms-add-proto").value;
    if (!name) { toast("请输入系统名称", "error"); return; }
    if (!ip) { toast("请输入管理 IP", "error"); return; }
    var segs = ip.split(".");
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) || segs.some(function (x) { return Number(x) > 255; })) {
      toast("管理 IP 格式不正确，请按四段点分格式填写", "error"); return;
    }
    if (!port) { toast("请输入端口", "error"); return; }
    if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
      toast("端口需为 1 ~ 65535 之间的整数", "error"); return;
    }
    ip = segs.map(Number).join(".");
    var dup = NMS_DATA.some(function (s) { return s.ip === ip && Number(s.port) === Number(port); });
    if (dup) { toast("该管理 IP 与端口已存在网管系统，请勿重复新增", "error"); return; }

    var n = NMS_DATA.length + 1;
    var row = {
      name: name,
      vendor: nmsAddVendorOf(name),
      ver: "—",
      ip: ip,
      port: String(Number(port)),
      proto: proto,
      ne: 0,
      last: "—",
      status: "pending",
      nb: "down",
      emsId: "EMS-ADD-" + (n < 10 ? "0" + n : n),
      nmsType: name.indexOf("备用") > -1 ? "备份网管" : "传输综合网管（SDH/OTN）",
      friendly: "省干 " + name,
      source: "手工录入"
    };
    NMS_DATA.push(row);
    /* 无筛选条件时同步刷新台账数据源；有筛选条件时保留筛选结果，仅重算汇总 */
    if (!$("nms-f-name").value.trim() && !$("nms-f-vendor").value && !$("nms-f-status").value) {
      syncState.list = NMS_DATA.slice();
    }
    renderSyncSummary();
    renderSyncTable();
    closeNmsAdd();
    toast("已新增网管系统「" + name + "」（" + ip + ":" + row.port + " / " + proto + "）", "success");
  }

  $("nms-add").addEventListener("click", openNmsAdd);
  $("nms-add-close").addEventListener("click", closeNmsAdd);
  $("nms-add-cancel").addEventListener("click", closeNmsAdd);
  $("nms-add-ok").addEventListener("click", submitNmsAdd);
  $("nms-add-modal").addEventListener("click", function (e) {
    if (e.target === this) closeNmsAdd();
  });
  /* 协议切换时预置常用端口（仅当端口为空或仍是其它协议的默认值） */
  $("nms-add-proto").addEventListener("change", function () {
    var p = $("nms-add-port");
    var cur = p.value.trim();
    var isDefault = !cur || Object.keys(NMS_ADD_DEFAULT_PORT).some(function (k) { return NMS_ADD_DEFAULT_PORT[k] === cur; });
    if (isDefault) p.value = NMS_ADD_DEFAULT_PORT[this.value] || "";
  });

  $("nms-sync-all").addEventListener("click", function () {
    toast("全部同步暂不可用");
  });

  $("nms-pages").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-page]") : null;
    if (!btn || btn.disabled) return;
    var v = btn.getAttribute("data-page");
    var pages = Math.max(1, Math.ceil(syncState.list.length / syncState.size));
    if (v === "prev") syncState.page = Math.max(1, syncState.page - 1);
    else if (v === "next") syncState.page = Math.min(pages, syncState.page + 1);
    renderSyncTable();
  });

  $("nms-page-size").addEventListener("change", function () {
    syncState.size = parseInt(this.value, 10) || 20;
    syncState.page = 1;
    renderSyncTable();
  });

  $("nms-jump").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var pages = Math.max(1, Math.ceil(syncState.list.length / syncState.size));
    var v = parseInt(this.value, 10);
    syncState.page = isNaN(v) ? 1 : Math.min(pages, Math.max(1, v));
    renderSyncTable();
  });

  /* ---------- 面板二：操作 ---------- */

  $("nms-log-check-all").addEventListener("change", function () {
    var on = this.checked;
    Array.prototype.forEach.call(document.querySelectorAll("#nms-log-tbody .nms-log-row"), function (cb) { cb.checked = on; });
    syncLogCheckAll();
  });

  $("nms-log-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("nms-log-row")) syncLogCheckAll();
  });

  $("nms-log-toggle-filter").addEventListener("click", function () {
    var bar = $("nms-log-filter-bar");
    bar.hidden = !bar.hidden;
    this.setAttribute("aria-expanded", String(!bar.hidden));
  });

  $("nms-lf-query").addEventListener("click", function () {
    var sys = $("nms-lf-sys").value.trim();
    var result = $("nms-lf-result").value;
    var start = $("nms-lf-start").value;
    var end = $("nms-lf-end").value;
    if (start && end && start > end) { toast("开始时间不能晚于结束时间", "error"); return; }
    logState.list = NMS_LOG.filter(function (r) {
      var time = r.start.replace(" ", "T").slice(0, 16);
      if ((start && time < start) || (end && time > end)) return false;
      if (sys && r.sys.indexOf(sys) === -1) return false;
      if (result && r.result !== result) return false;
      return true;
    });
    logState.page = 1;
    renderLogTable();
    toast("查询完成，共 " + logState.list.length + " 条记录", "success");
  });

  $("nms-lf-reset").addEventListener("click", function () {
    $("nms-lf-sys").value = "";
    $("nms-lf-result").value = "";
    $("nms-lf-start").value = "2026-09-01T00:00";
    $("nms-lf-end").value = "2026-09-15T23:59";
    logState.list = NMS_LOG.slice();
    logState.page = 1;
    renderLogTable();
    toast("筛选条件已重置", "success");
  });

  $("nms-log-refresh").addEventListener("click", function () {
    renderLogSummary();
    renderLogTable();
    toast("同步记录已刷新", "success");
  });

  $("nms-re-sync").addEventListener("click", function () {
    var n = document.querySelectorAll("#nms-log-tbody .nms-log-row:checked").length;
    if (!n) { toast("请先勾选需要重新同步的记录", "error"); return; }
    toast("重新同步暂不可用");
  });

  $("nms-export").addEventListener("click", function () {
    ui.downloadCsv("网管同步记录.csv", [
      ["任务编号", "网管系统名称", "开始时间", "结束时间", "耗时", "同步网元数", "同步结果", "操作人", "说明"],
      ...logState.list.map(function (row) { return [row.id, row.sys, row.start, row.end, row.cost, row.ne, LOG_META[row.result].text, row.user, row.note]; })
    ]);
  });

  $("nms-log-remove").addEventListener("click", function () {
    var n = document.querySelectorAll("#nms-log-tbody .nms-log-row:checked").length;
    if (!n) { toast("请先勾选需要删除的记录", "error"); return; }
    toast("删除同步记录暂不可用");
  });

  $("nms-log-pages").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-page]") : null;
    if (!btn || btn.disabled) return;
    var v = btn.getAttribute("data-page");
    var pages = Math.max(1, Math.ceil(logState.list.length / logState.size));
    if (v === "prev") logState.page = Math.max(1, logState.page - 1);
    else if (v === "next") logState.page = Math.min(pages, logState.page + 1);
    renderLogTable();
  });

  $("nms-log-page-size").addEventListener("change", function () {
    logState.size = parseInt(this.value, 10) || 20;
    logState.page = 1;
    renderLogTable();
  });

  $("nms-log-jump").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var pages = Math.max(1, Math.ceil(logState.list.length / logState.size));
    var v = parseInt(this.value, 10);
    logState.page = isNaN(v) ? 1 : Math.min(pages, Math.max(1, v));
    renderLogTable();
  });

  /* ---------- 初始化 ---------- */

  renderSyncSummary();
  renderSyncTable();
  renderLogSummary();
  renderLogTable();
  switchTab("sync");

})();
