/* ============================================================
   电力通信网安全监测平台 —— 传输资源页面通用引擎
   （resource-engine.js）

   一、资源数据（确定性演示数据，全平台同源）
       站点(60) → 机房(97) → 机柜(387) → 传输设备(SDH 14 + OTN 10) → 板卡 → 端口
       光缆(24) → 光缆段/纤芯(72) → ODF配线架(26)
       物理连接(16)：设备端口 - 光纤成端 - 光缆段/纤芯
       端口由板卡派生（每块板卡的端口容量生成对应物理端口），
       物理连接的两端端口均取自端口台账，保证「板卡 → 端口 → 物理连接」链路闭合。

   二、通用列表页渲染（与资源管理其余二级功能保持同一范式）
       指标卡 / 筛选表单 / 工具栏 / 数据表 / 分页 / 详情弹窗 / 新增弹窗

   用法：
     ResourceEngine.mount({
       key: "device", title: "传输设备", data: ResourceEngine.data.devices,
       metrics: [ResourceEngine.metric(...)], filters: [...], columns: [...],
       titleOf: fn, detail: fn, chain: fn, form: [...]
     });
   ============================================================ */
(function () {
  "use strict";

  /* ==================== 基础工具 ==================== */

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg, type) {
    if (typeof window.__showToast === "function") window.__showToast(msg, type);
    else if (window.App && window.App.toast) window.App.toast(msg, type);
  }

  function optionHtml(o) {
    var v = typeof o === "string" ? o : o.value;
    var l = typeof o === "string" ? o : o.label;
    return '<option value="' + esc(v) + '">' + esc(l) + "</option>";
  }

  var ICON = {
    device: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1.5"/><path d="M9 3v3"/><path d="M15 3v3"/><path d="M9 18v3"/><path d="M15 18v3"/><path d="M3 9h3"/><path d="M3 15h3"/><path d="M18 9h3"/><path d="M18 15h3"/></svg>',
    cable: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg>',
    odf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16"/><path d="M4 15h16"/><path d="M8 6h.01"/><path d="M8 12h.01"/><path d="M8 18h.01"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M13.5 10.5a4.5 4.5 0 0 0-6.4 0l-2.1 2.1a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10.3 3.9-8.5 14.2a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 5 4.5 19.5"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12.5 9 4.5 9-4.5"/></svg>',
    db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13"/><path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h5a4 4 0 0 0 4-4V9"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'
  };

  /* ==================== 资源数据：站点 → 机房 → 机柜 ==================== */

  var SITES = [
    { name: "1000kV南京变电站", rooms: 3 },
    { name: "1000kV南京(东)变电站", rooms: 2 },
    { name: "1000kV晓庄变电站", rooms: 2 },
    { name: "1000kV泰州变电站", rooms: 1 },
    { name: "1000kV苏北变电站", rooms: 2 },
    { name: "500kV苏州变电站", rooms: 3 },
    { name: "500kV东吴变电站", rooms: 2 },
    { name: "500kV车坊变电站", rooms: 1 },
    { name: "500kV木渎变电站", rooms: 2 },
    { name: "500kV昆山变电站", rooms: 1 },
    { name: "±800kV苏州换流站", rooms: 3 },
    { name: "±800kV同里换流站", rooms: 2 },
    { name: "国调通信楼", rooms: 3 },
    { name: "华东分中心通信楼", rooms: 2 },
    { name: "南京城东通信站", rooms: 1 },
    { name: "泰州光纤中继站", rooms: 1 },
    { name: "梅山抽水蓄能电站", rooms: 2 }
  ];

  (function fillSites() {
    var CITIES = ["无锡", "常州", "南通", "徐州", "扬州", "盐城", "淮安", "连云港", "镇江", "宿迁", "杭州", "合肥"];
    var VOLTS = ["500kV", "220kV", "110kV"];
    for (var k = 0; SITES.length < 60; k++) {
      var city = CITIES[k % 12];
      var volt = VOLTS[Math.floor(k / 12) % 3];
      var isComm = k % 7 === 5;
      var name = isComm ? city + "通信站" : volt + city + "变电站";
      if (k >= 36) name += "-2";
      SITES.push({ name: name, rooms: 1 + (k % 2) });
    }
  })();

  var SITE_NAMES = SITES.map(function (s) { return s.name; });

  var ROOM_KINDS = ["通信机房", "电源机房", "监控机房"];
  var ROOMS = [];
  SITES.forEach(function (site) {
    for (var j = 0; j < site.rooms; j++) {
      ROOMS.push({ site: site.name, name: ROOM_KINDS[j % (site.rooms > 1 ? 2 : 1)] });
    }
  });

  var CAB_NAMES = ["传输1号柜", "传输2号柜", "ODF配线柜", "电源柜", "数据设备柜", "安防设备柜"];
  var CABINETS = [];
  ROOMS.forEach(function (room, rIdx) {
    var count = 3 + (rIdx % 3);
    for (var k = 0; k < count; k++) {
      CABINETS.push({ site: room.site, room: room.name, name: CAB_NAMES[(rIdx + k) % CAB_NAMES.length] });
    }
  });
  var TRANS_CABS = CABINETS.filter(function (c) { return c.name.indexOf("传输") === 0; });
  var ODF_CABS = CABINETS.filter(function (c) { return c.name.indexOf("ODF") === 0; });

  /* ==================== 传输设备（SDH / OTN）与板卡、端口 ==================== */

  var VENDORS = ["华为", "中兴", "烽火", "上海贝尔"];
  var SDH_MODELS = ["OptiX OSN 7500", "OptiX OSN 3500", "FonsWeaver 780A", "ZXMP S385", "1650 SMC"];
  var OTN_MODELS = ["OptiX OSN 9800", "ZXONE 8000", "1830 PSS-32", "FONST 6000"];
  var SDH_VERS = ["V200R018C00", "V200R019C00", "V2.5.1", "V3.12.20", "V1.8.0"];
  var OTN_VERS = ["V100R019C10", "V3.20.10R1", "V6.1.2", "V5.2.1"];

  /* 板卡库：[名称, 规格, 端口数]；首槽主控板、末槽电源板 */
  var BOARD_LIB = {
    SDH: [["主控板", "交叉时钟", 0], ["高阶交叉板", "VC-4", 0], ["光接口板", "STM-64", 4], ["光接口板", "STM-16", 8], ["以太网板", "GE", 6], ["电源板", "-48V", 0]],
    OTN: [["主控板", "交叉时钟", 0], ["OTU2线路板", "10G", 4], ["OTS光终端板", "10G", 4], ["光放大板", "EDFA", 2], ["光监控板", "OSC", 2], ["电源板", "-48V", 0]]
  };

  var BOARDS = [];

  /* 设备站点规划表：[站点名, 站内编号]；前几台对齐传输设备管理列表既有演示设备
     （500kV苏州变电站 SDH-02 / ±800kV同里换流站 SDH-03 / ±800kV苏州换流站 OTN-01 等），
     其余站点覆盖省级骨干 + 地市 + 通信站，保证列表、画像、物理连接叙事连贯。 */
  var SDH_SITE_PLAN = [
    ["1000kV南京变电站", 1], ["500kV苏州变电站", 2], ["500kV东吴变电站", 1], ["500kV车坊变电站", 1],
    ["1000kV泰州变电站", 1], ["500kV木渎变电站", 1], ["500kV昆山变电站", 1], ["±800kV同里换流站", 3],
    ["±800kV苏州换流站", 1], ["1000kV苏北变电站", 1], ["500kV常州变电站", 1], ["220kV盐城变电站", 1],
    ["500kV扬州变电站", 1], ["国调通信楼", 1], ["华东分中心通信楼", 1], ["南京城东通信站", 1],
    ["梅山抽水蓄能电站", 1], ["500kV南通变电站", 1], ["500kV徐州变电站", 1], ["泰州光纤中继站", 1]
  ];
  var OTN_SITE_PLAN = [
    ["1000kV南京变电站", 1], ["1000kV泰州变电站", 1], ["±800kV苏州换流站", 1], ["500kV昆山变电站", 1],
    ["500kV苏州变电站", 1], ["500kV东吴变电站", 1], ["±800kV同里换流站", 1], ["1000kV苏北变电站", 1],
    ["500kV木渎变电站", 1], ["500kV车坊变电站", 1], ["国调通信楼", 1], ["华东分中心通信楼", 1],
    ["南京城东通信站", 1], ["500kV杭州变电站", 1], ["500kV宿迁变电站", 1], ["梅山抽水蓄能电站", 1]
  ];

  function buildDevices(type, count, models, vers, ipBase, sitePlan) {
    var list = [];
    for (var i = 0; i < count; i++) {
      var sp = sitePlan[i % sitePlan.length];
      var site = sp[0];
      var cab = null;
      TRANS_CABS.forEach(function (c) { if (!cab && c.site === site) cab = c; });
      if (!cab) cab = TRANS_CABS[i % TRANS_CABS.length];
      var lib = BOARD_LIB[type];
      var slots = [12, 16, 20, 8][i % 4];
      var n = 4 + (i % 3);
      var ports = 0;
      var used = 0;
      var no = sp[1];
      var name = site + " " + type + "-" + (no < 10 ? "0" + no : no);
      for (var j = 0; j < n; j++) {
        var def = j === 0 ? lib[0] : (j === n - 1 ? lib[lib.length - 1] : lib[1 + ((i + j) % (lib.length - 2))]);
        var p = def[2];
        var spare = p > 0 && (i * 5 + j) % 9 === 4;
        var u = (p && !spare) ? 1 + ((i * 3 + j * 5) % p) : 0;
        ports += p;
        used += u;
        BOARDS.push({
          name: def[0] + "（" + def[1] + "）",
          kind: def[0],
          spec: def[1],
          vendor: VENDORS[i % VENDORS.length],
          device: name,
          dtype: type,
          site: site,
          room: cab.room,
          cabinet: cab.name,
          slot: j === n - 1 ? slots : j + 1,
          ports: p,
          used: u,
          idle: p - u,
          status: spare ? "备用" : "在用"
        });
      }
      list.push({
        name: name,
        type: type,
        site: site,
        room: cab.room,
        cabinet: cab.name,
        vendor: VENDORS[i % VENDORS.length],
        model: models[i % models.length],
        ip: ipBase + (10 + i),
        ver: vers[i % vers.length],
        slots: slots,
        cards: n,
        ports: ports,
        usedPorts: used,
        status: i % 9 === 4 ? "检修" : (i % 13 === 11 ? "退运" : "在用")
      });
    }
    return list;
  }

  var DEVICES_SDH = buildDevices("SDH", 20, SDH_MODELS, SDH_VERS, "10.180.31.", SDH_SITE_PLAN);
  var DEVICES_OTN = buildDevices("OTN", 16, OTN_MODELS, OTN_VERS, "10.180.32.", OTN_SITE_PLAN);
  /* 传输设备台账：SDH 与 OTN 合并统一管理，以「设备类型」字段区分 */
  var DEVICES = DEVICES_SDH.concat(DEVICES_OTN);

  /* 板卡告警标注：每台设备选 1~2 块带端口的业务板卡（跳过主控/电源与 0 端口板）
     标「告警」，保证每台设备都有板卡级告警；告警槽位随设备序号变化；
     每 3 台中的第 1 台再加 1 块（不同槽位）。 */
  (function markBoardAlarms() {
    var byDev = [];
    var idx = {};
    BOARDS.forEach(function (b) {
      if (b.ports > 0 && b.kind !== "主控板" && b.kind !== "电源板") {
        if (!idx[b.device]) { idx[b.device] = { list: [], seq: byDev.length }; byDev.push(idx[b.device]); }
        idx[b.device].list.push(b);
      }
    });
    byDev.forEach(function (g, di) {
      var main = di % g.list.length;
      g.list[main].status = "告警";
      if (di % 3 === 0 && g.list.length > 1) {
        var sub = (di + 1) % g.list.length;
        if (sub !== main) g.list[sub].status = "告警";
      }
    });
  })();

  /* CORBA 北向接口网元属性补充：交叉速率按设备类型取值，附加信息取少量确定性文案 */
  var NE_XCONNECT = {
    SDH: ["VC-4 / VC-3 / VC-12", "VC-4-64c / VC-4 / VC-12", "VC-4 / VC-12（TU-12）"],
    OTN: ["ODU2 / ODU0", "ODU4 / ODU2 / ODU0", "ODU2e / ODU1 / ODU0"]
  };
  var neSeq = {};
  DEVICES.forEach(function (dv, i) {
    neSeq[dv.type] = (neSeq[dv.type] || 0) + 1;
    var seq = neSeq[dv.type];
    dv.neId = "NE-" + dv.type + "-" + (seq < 10 ? "00" + seq : "0" + seq);
    dv.userLabel = dv.type + "网元-" + (seq < 10 ? "0" + seq : seq);
    dv.runState = i % 11 === 6 ? "断连" : "运行";
    dv.syncState = i % 13 === 7 ? "未同步" : (i % 9 === 4 ? "同步中" : "已同步");
    dv.xconnect = NE_XCONNECT[dv.type][i % 3];
    dv.maxCap = dv.type === "SDH" ? "640 Gbit/s" : "880 Gbit/s";
    dv.usedCap = Math.round(parseInt(dv.maxCap, 10) * (0.3 + (i % 5) * 0.12) ) + " Gbit/s";
    dv.extra = i % 5 === 0 ? "含 1+1 热备份主控" : (i % 5 === 3 ? "支持 ECC 路由自动倒换" : "—");
  });

  /* 网管系统台账：与「传输网管系统同步」页共用同一份网管清单（单一数据源），
     传输设备按厂商关联所属网管系统（主用网管，备用网管不挂设备）。 */
  var NMS_SYSTEMS = [
    { name: "华为 U2000 传输网管",     vendor: "华为",     ver: "V200R019C10", ip: "10.180.20.11", port: "31943", proto: "TL1",  ne: 1286, last: "2026-09-15 10:20:03", status: "success", nb: "up" },
    { name: "中兴 ZXONM 传输网管",     vendor: "中兴",     ver: "V3.20.10",    ip: "10.180.20.12", port: "8080",  proto: "SNMP", ne: 942,  last: "2026-09-15 02:11:35", status: "success", nb: "up" },
    { name: "烽火 OTN 传输网管",       vendor: "烽火",     ver: "V2.5.1",      ip: "10.180.20.13", port: "31943", proto: "TL1",  ne: 536,  last: "2026-09-15 10:20:05", status: "success", nb: "up" },
    { name: "上海贝尔 1350OMS 网管",   vendor: "上海贝尔", ver: "V6.1.2",      ip: "10.180.20.14", port: "443",   proto: "REST", ne: 0,    last: "2026-09-15 03:02:18", status: "error", nb: "down" },
    { name: "华为 U2000 备用网管",     vendor: "华为",     ver: "V200R018C00", ip: "10.180.20.21", port: "31943", proto: "TL1",  ne: 0,    last: "2026-09-14 18:40:12", status: "pending", nb: "down" },
    { name: "中兴 ZXONM 备用网管",     vendor: "中兴",     ver: "V3.20.10",    ip: "10.180.20.22", port: "8080",  proto: "SNMP", ne: 0,    last: "—",                   status: "pending", nb: "down" }
  ];
  /* 主用网管（非备用且不区分厂商重复）：设备关联候选 */
  var NMS_PRIMARY = NMS_SYSTEMS.filter(function (s) { return s.name.indexOf("备用") === -1; });
  var NMS_NAMES = NMS_PRIMARY.map(function (s) { return s.name; });

  /* CORBA 北向接口网管系统属性补充：网管标识/类型/友好名称 + 附加信息（位置、
     管理网元数量、可管网元数量；网管地址由既有 ip 字段承担，不另设）。 */
  var NMS_LOCATIONS = ["省通信调度中心网管机房", "省检修中心通信机房", "省通信调度中心网管机房", "省通信调度中心网管机房", "省检修中心通信机房", "省检修中心通信机房"];
  var NMS_ABBR = ["U2000", "ZXONM", "OTNM", "1350OMS", "U2000B", "ZXONMB"];
  NMS_SYSTEMS.forEach(function (s, i) {
    s.emsId = "EMS-" + NMS_ABBR[i % NMS_ABBR.length] + "-" + (i < 9 ? "0" + (i + 1) : i + 1);
    s.nmsType = s.name.indexOf("备用") > -1 ? "备份网管" : "传输综合网管（SDH/OTN）";
    s.friendly = "省干 " + s.vendor + s.nmsType.replace("传输综合网管", "传输") + (s.name.indexOf("备用") > -1 ? "备" : "");
    s.location = NMS_LOCATIONS[i % NMS_LOCATIONS.length];
    s.managedNe = s.ne + [214, 158, 96, 0, 0, 0][i % 6];
    s.capNe = s.managedNe + 500 + (i % 3) * 120;
  });

  DEVICES.forEach(function (d) {
    var sys = null;
    NMS_PRIMARY.forEach(function (s) { if (!sys && s.vendor === d.vendor) sys = s; });
    d.nms = sys ? sys.name : "—";
  });

  /* CORBA 北向接口机盘（板卡）属性补充：
     机盘标识 = 网元标识 + EquipmentHolder 槽位路径；服务状态与期待设备类型联动
     （型号不匹配时二者互证）；告警上报状态少量屏蔽；附加信息为 6 项结构化子属性。 */
  var CARD_EXPECT_MISMATCH = { SDH: "光接口板（STM-64）", OTN: "OTU2线路板（10G）" };
  var CARD_EXPECT_ALT = { SDH: "以太网板（GE）", OTN: "光监控板（OSC）" };
  BOARDS.forEach(function (b, i) {
    var dv = null;
    DEVICES.forEach(function (d) { if (d.name === b.device) dv = d; });
    b.ems = dv ? dv.nms : "—";
    b.meId = dv ? dv.neId : "—";
    b.cardId = b.meId + " /slot=" + b.slot;
    b.friendly = b.vendor + " " + b.kind + "-" + b.slot + "#";
    b.installedType = b.kind + "（" + b.spec + "）";
    b.serviceState = i % 17 === 6 ? "机盘型号不匹配" : "配置匹配正常";
    var mExp = CARD_EXPECT_MISMATCH[b.dtype];
    b.expectType = b.serviceState === "机盘型号不匹配"
      ? (mExp === b.installedType ? CARD_EXPECT_ALT[b.dtype] : mExp)
      : b.installedType;
    b.alarmReport = b.status === "告警" ? "上报中" : (i % 9 === 5 ? "已屏蔽" : "上报中");
    b.serial = "SN" + (216000000 + (i * 7919) % 899999);
    /* 机盘附加信息（CORBA 结构化子属性）：软件/硬件版本、端口类型与个数、保护状态与方式。
       注：「机盘提供端口个数」与端口台账同源（= b.ports），不另设字段，避免双口径。 */
    b.swVer = dv ? dv.ver : "—";
    b.hwVer = "V" + (1 + i % 3) + "." + (i % 10);
    b.portType = b.ports > 0 ? (b.spec === "GE" ? "RJ45 电口" : "LC 光口") : "—";
    b.hasProtect = (b.kind === "主控板" || b.kind === "电源板" || i % 6 === 2) ? "是" : "否";
    b.protectMode = b.hasProtect === "否" ? "—"
      : (b.kind === "电源板" ? "1+1 备份" : (b.kind === "主控板" ? "主备倒换" : (b.dtype === "SDH" ? "MSP 1+1" : "OLP 1+1")));
  });

  /* ==================== 光缆 → 光缆段 / 纤芯 ==================== */

  var CABLE_TYPES = ["OPGW", "ADSS", "管道", "直埋"];
  var CABLES = [];
  var SEGMENTS = [];

  for (var ci = 0; ci < 24; ci++) {
    var cName = "光缆-" + (101 + ci) + "#";
    var cable = {
      name: cName,
      type: CABLE_TYPES[ci % 4],
      from: SITE_NAMES[ci % SITE_NAMES.length],
      to: SITE_NAMES[(ci + 5) % SITE_NAMES.length],
      length: 8 + ((ci * 37) % 80),
      cores: [24, 32, 48, 96][ci % 4],
      segs: 2 + (ci % 3),
      status: ci % 9 === 4 ? "检修中" : (ci % 13 === 7 ? "退运" : "在用")
    };
    CABLES.push(cable);
    for (var sj = 0; sj < cable.segs; sj++) {
      var sUsed = Math.floor(cable.cores * (0.2 + ((ci + sj) % 5) * 0.15));
      SEGMENTS.push({
        name: cName + "-" + (sj + 1) + "段",
        cable: cName,
        from: sj === 0 ? cable.from : "接头盒 J-" + (ci * 10 + sj),
        to: sj === cable.segs - 1 ? cable.to : "接头盒 J-" + (ci * 10 + sj + 1),
        length: Math.round(cable.length / cable.segs * 10) / 10,
        cores: cable.cores,
        used: sUsed,
        idle: cable.cores - sUsed,
        status: cable.status === "退运" ? "退运" : ((ci + sj) % 11 === 5 ? "检修中" : "在用")
      });
    }
  }

  var CABLE_NAMES = CABLES.map(function (c) { return c.name; });
  var SEG_NAMES = SEGMENTS.map(function (s) { return s.name; });
  var SEG_BY_NAME = {};
  SEGMENTS.forEach(function (s) { SEG_BY_NAME[s.name] = s; });

  /* ==================== ODF 配线架 ==================== */

  var ODFS = [];
  ODF_CABS.slice(0, 26).forEach(function (cab, i) {
    var capacity = [96, 144][i % 2];
    var no = i % 4 + 1;
    ODFS.push({
      name: cab.site + " ODF-0" + no,
      site: cab.site,
      room: cab.room,
      cabinet: cab.name,
      capacity: capacity,
      used: 24 + ((i * 17) % (capacity - 40)),
      trays: 6 + (i % 7),
      status: i % 12 === 8 ? "备用" : (i % 15 === 11 ? "退运" : "在用")
    });
  });
  var ODF_NAMES = ODFS.map(function (o) { return o.name; });

  /* ==================== 端口（由板卡派生：每块板卡的端口容量生成对应物理端口） ==================== */

  /* 端口速率按板卡规格映射 */
  var PORT_RATE = {
    "STM-64": "STM-64 (10G)",
    "STM-16": "STM-16 (2.5G)",
    "GE": "GE (1G)",
    "10G": "OTU2 (10G)",
    "EDFA": "光放大 EDFA",
    "OSC": "光监控 OSC"
  };
  var PORT_RATES = ["STM-64 (10G)", "STM-16 (2.5G)", "GE (1G)", "OTU2 (10G)", "光放大 EDFA", "光监控 OSC"];

  var PORTS = [];
  BOARDS.forEach(function (b) {
    for (var i = 1; i <= b.ports; i++) {
      /* 端口按服务状态标定：仅 在用/空闲 两态（前 used 个为在用，其余空闲）；
         告警板卡上部分端口标告警（第 1 口 + 最后一个在用口，used=1 时仅 1 个） */
      var st = i <= b.used ? "在用" : "空闲";
      if (b.status === "告警" && b.used > 0 && (i === 1 || (i === b.used && b.used > 1))) st = "告警";
      PORTS.push({
        name: b.device + "-" + b.slot + "槽-" + i + "口",
        no: i,
        board: b.kind + "（" + b.spec + "）",
        boardKind: b.kind,
        boardSpec: b.spec,
        rate: PORT_RATE[b.spec] || b.spec,
        device: b.device,
        dtype: b.dtype,
        site: b.site,
        room: b.room,
        cabinet: b.cabinet,
        slot: b.slot,
        conn: "—",
        status: st
      });
    }
  });

  var PORT_BY_NAME = {};
  var PORTS_BY_DEVICE = {};
  PORTS.forEach(function (p) {
    PORT_BY_NAME[p.name] = p;
    (PORTS_BY_DEVICE[p.device] = PORTS_BY_DEVICE[p.device] || []).push(p);
  });

  /* CORBA 北向接口端口属性补充：标识沿用「网元 + 槽位 + 端口」路径命名；
     端口方向与端口服务状态一一互证（未定向/未配置交叉 = 空闲未占用）；
     附加信息含端口速率（同台账速率字段，不另设）与端口告警状态。 */
  var PORT_TPT_LABEL = { "TPT_PTP": "点对点终端点", "TPT_CTP": "连接终结点（交叉逻辑端口）" };
  var PORT_DIR_LABEL = {
    "D_NA": "方向未定，未配置业务",
    "D_BIDIRECTIONAL": "双向端口，同时收发",
    "D_SOURCE": "源端口，信号流出发送端",
    "D_SINK": "宿端口，信号流入接收端"
  };
  var PORT_SVC_LABEL = {
    "TPCS_NA": "无效 / 未初始化",
    "TPCS_SOURCE_CONNECTED": "SOURCE 方向已配置交叉连接",
    "TPCS_SINK_CONNECTED": "SINK 方向已配置交叉连接",
    "TPCS_BI_CONNECTED": "双向均已配置交叉连接",
    "TPCS_NOT_CONNECTED": "未配置交叉连接，空闲未占用"
  };
  var PORT_OWNERS = ["省通信调度中心", "省检修中心通信班", "地市通信运维班"];
  PORTS.forEach(function (p, i) {
    var b = null;
    BOARDS.forEach(function (x) { if (!b && x.device === p.device && x.slot === p.slot) b = x; });
    var active = p.status === "在用" || p.status === "告警";
    p.meId = b ? b.meId : "—";
    p.vendor = b ? b.vendor : "—";
    p.portId = p.meId + " /slot=" + p.slot + " /port=" + p.no;
    p.friendly = p.vendor + " " + p.slot + "槽-" + p.no + "口 " + p.boardSpec;
    p.ptpType = active && i % 19 === 8 ? "TPT_CTP" : "TPT_PTP";
    p.direction = !active ? (p.status === "空闲" && i % 3 === 0 ? "D_BIDIRECTIONAL" : "D_NA")
      : (i % 11 === 4 ? "D_SOURCE" : (i % 11 === 7 ? "D_SINK" : "D_BIDIRECTIONAL"));
    p.svcState = p.direction === "D_SOURCE" ? "TPCS_SOURCE_CONNECTED"
      : p.direction === "D_SINK" ? "TPCS_SINK_CONNECTED"
      : active && p.direction === "D_BIDIRECTIONAL" ? "TPCS_BI_CONNECTED"
      : "TPCS_NOT_CONNECTED";
    p.owner = PORT_OWNERS[(p.site.length + p.no) % PORT_OWNERS.length];
    var svc = active ? "已占用" : "未占用";
    p.inSvc = svc;
    p.outSvc = svc;
    /* 端口终结方式：在用光口线路终接、以太网口支路终接、光放/监控口专用终接，未占用不终接 */
    p.term = !active ? "未终接"
      : p.boardSpec === "GE" ? "支路终接"
      : p.boardSpec === "EDFA" ? "光放终接"
      : p.boardSpec === "OSC" ? "监控终接"
      : "线路终接";
    p.txParam = p.boardSpec === "GE" ? "全双工 / 自适应协商"
      : p.boardSpec === "EDFA" ? "增益 " + (16 + i % 6) + "dB / 泵浦正常"
      : p.boardSpec === "OSC" ? "1510nm 监控波长"
      : "波长 " + (i % 2 ? "1310nm" : "1550nm") + " / 发送功率 -" + (1 + i % 6) + "dBm / 灵敏度 -18dBm";
    p.protTpp = b && b.hasProtect === "是" && b.ports > 0 ? "保护组 PG-" + (1 + i % 7) + " 工作端口" : "—";
    p.boundary = i % 5 === 2 ? "是（管理域边界）" : "否";
    p.alarmState = p.status === "告警" ? "LOS（信号丢失）" : "无告警";
  });

  /* ==================== 物理连接（设备端口 - 光缆段/纤芯 - 设备端口） ==================== */

  /* 物理连接的端口池：从端口台账中取「在用且未被占用」的端口，保证连接关系与端口台账一致 */
  var FREE_PORTS_SDH = PORTS.filter(function (p) { return p.dtype === "SDH" && (p.status === "在用" || p.status === "告警"); });
  var FREE_PORTS_OTN = PORTS.filter(function (p) { return p.dtype === "OTN" && (p.status === "在用" || p.status === "告警"); });

  function claimPort(pool, seed) {
    for (var k = 0; k < pool.length; k++) {
      var p = pool[(seed + k) % pool.length];
      if (p.conn === "—") return p;
    }
    return null;
  }

  var LINKS = [];
  for (var li = 0; li < 30; li++) {
    var linkName = "光路-" + (201 + li);
    var pa = claimPort(FREE_PORTS_SDH, li * 9);
    var pz = (li % 2 === 0) ? claimPort(FREE_PORTS_OTN, li * 7) : claimPort(FREE_PORTS_SDH, li * 11 + 3);
    if (pz === pa) pz = claimPort(FREE_PORTS_SDH, li * 11 + 5);
    if (pa) pa.conn = linkName;
    if (pz) pz.conn = linkName;
    var odfA = ODFS[(li * 2) % ODFS.length];
    var odfZ = ODFS[(li * 2 + 1) % ODFS.length];
    var segL = SEGMENTS[(li * 5) % SEGMENTS.length];
    /* 一发一收：每条光路占用同一光缆段内两根不同的纤芯 */
    var coreA = 1 + ((li * 7) % segL.used);
    var coreZ = coreA;
    var step = 3;
    while (coreZ === coreA) {
      coreZ = 1 + ((li * 7 + step) % segL.used);
      step += 4;
    }
    LINKS.push({
      name: linkName,
      aPort: pa ? pa.name : "",
      aRate: pa ? pa.rate : "",
      aOdf: odfA.name + "-" + (1 + (li % 12)) + "芯成端",
      seg: segL.name,
      cable: segL.cable,
      core: coreA + "芯",
      zCore: coreZ + "芯",
      zOdf: odfZ.name + "-" + (1 + ((li + 3) % 12)) + "芯成端",
      zPort: pz ? pz.name : "",
      zRate: pz ? pz.rate : "",
      status: li % 7 === 3 ? "告警" : (li % 11 === 5 ? "检修中" : "在用")
    });
  }

  /* CORBA 北向接口拓扑连接属性补充：标识独立编号；起止端口标识取自端口台账
     （端口标识 = 网元/槽位/端口路径）；连接速率不另设字段，由两端端口速率承担。 */
  LINKS.forEach(function (r, i) {
    var pa = PORT_BY_NAME[r.aPort];
    var pz = PORT_BY_NAME[r.zPort];
    r.topoId = "TC-" + (9001 + i);
    r.startId = pa ? pa.portId : "—";
    r.endId = pz ? pz.portId : "—";
    r.direction = r.status === "告警" ? "单向（一芯中断）" : "双向（一发一收）";
    r.friendly = (pa ? pa.site : "—") + " ↔ " + (pz ? pz.site : "—") + " 光路";
    r.owner = PORT_OWNERS[(i + (pa ? pa.no : 0)) % PORT_OWNERS.length];
    r.topoExtra = "占用光缆纤芯 2 芯（" + r.core + " 发 / " + r.zCore + " 收）";
  });

  /* ==================== 交叉连接（网元内时隙级交叉）+ 端口时隙派生 ==================== */

  /* 时隙容量按板卡规格：SDH 线路口 VC-4 数、OTN 线路口 ODU0 数；GE / 光放 / 监控为非时隙端口 */
  var TS_CAP = { "STM-64": 64, "STM-16": 16, "10G": 8 };
  var TS_UNIT = { "STM-64": "VC-4", "STM-16": "VC-4", "10G": "ODU0" };

  /* 交叉连接：同一网元内相邻两个在用线路端口做时隙级交叉，一对端口可建多条（占用不同时隙） */
  var XCONNS = [];
  var xcSeq = 0;
  DEVICES.forEach(function (dv, di) {
    var line = (PORTS_BY_DEVICE[dv.name] || []).filter(function (p) {
      return (p.status === "在用" || p.status === "告警") && TS_CAP[p.boardSpec];
    });
    for (var k = 0; k + 1 < line.length; k += 2) {
      var pa = line[k];
      var pz = line[k + 1];
      if (!pa || !pz || pa.name === pz.name) continue;
      var n = 1 + ((di + k) % 3);
      for (var m = 0; m < n; m++) {
        var tsA = 1 + ((di * 7 + k * 3 + m * 11) % TS_CAP[pa.boardSpec]);
        var tsZ = 1 + ((di * 11 + k * 5 + m * 13) % TS_CAP[pz.boardSpec]);
        xcSeq++;
        XCONNS.push({
          id: "XC-" + (5000 + xcSeq),
          device: dv.name,
          dtype: dv.type,
          type: dv.type === "SDH" ? "VC-4 交叉" : "ODU0 交叉",
          srcPort: pa.name,
          srcTs: TS_UNIT[pa.boardSpec] + " #" + tsA,
          srcSlot: tsA,
          dstPort: pz.name,
          dstTs: TS_UNIT[pz.boardSpec] + " #" + tsZ,
          dstSlot: tsZ,
          direction: "双向（一发一收）",
          state: (di + k + m) % 8 === 5 ? "预留" : "在用"
        });
      }
    }
  });

  /* 端口时隙占用：由交叉连接派生（单一数据源），端口台账只挂统计与占用清单 */
  var PORT_TS = {};
  XCONNS.forEach(function (x) {
    (PORT_TS[x.srcPort] = PORT_TS[x.srcPort] || []).push({ ts: x.srcSlot, xc: x.id, peer: x.dstPort });
    (PORT_TS[x.dstPort] = PORT_TS[x.dstPort] || []).push({ ts: x.dstSlot, xc: x.id, peer: x.srcPort });
  });
  PORTS.forEach(function (p) {
    p.tsUnit = TS_UNIT[p.boardSpec] || "—";
    p.tsCap = TS_CAP[p.boardSpec] || 0;
    p.tsList = (PORT_TS[p.name] || []).sort(function (a, b) { return a.ts - b.ts; });
    p.tsUsed = p.tsList.length;
  });

  /* ==================== 子网 / 子网连接（传输业务层） ==================== */

  var SUBNET_TYPES = ["复用段环（MSP）", "通道保护环（SNCP）", "OLP 1+1 线路保护", "链形（无保护）"];
  var SUBNET_RATES = ["STM-64 (10G)", "STM-16 (2.5G)", "OTU2 (10G)"];
  var SUBNET_OWNERS = PORT_OWNERS;
  /* 子网成员从「具备时隙占用」的网元中选取，保证子网连接 A/Z 端可落到端口时隙 */
  var TS_DEVICES = DEVICES.filter(function (dv) {
    return (PORTS_BY_DEVICE[dv.name] || []).some(function (p) { return p.tsCap > 0 && p.tsUsed > 0; });
  });
  var SUBNETS = [];
  for (var si = 0; si < 8; si++) {
    var members = [];
    var mj = 0;
    while (members.length < 3 + (si % 3) && TS_DEVICES.length) {
      var md = TS_DEVICES[(si * 3 + mj * 5) % TS_DEVICES.length];
      if (members.indexOf(md.name) === -1) members.push(md.name);
      mj++;
      if (mj > TS_DEVICES.length * 2) break;
    }
    var mSites = members.map(function (n) {
      var d = null;
      DEVICES.forEach(function (x) { if (x.name === n) d = x; });
      return d ? d.site : "";
    });
    var st = SUBNET_TYPES[si % SUBNET_TYPES.length];
    SUBNETS.push({
      id: "SN-" + (si < 9 ? "0" + (si + 1) : si + 1),
      name: mSites[0] + "—" + mSites[mSites.length - 1] + " " + st.replace(/（.*）/, ""),
      type: st,
      rate: SUBNET_RATES[si % SUBNET_RATES.length],
      members: members,
      memberCount: members.length,
      sites: mSites.filter(function (v, i, a) { return a.indexOf(v) === i; }),
      owner: SUBNET_OWNERS[si % SUBNET_OWNERS.length],
      status: si % 5 === 4 ? "规划中" : "在用",
      extra: st.indexOf("保护") > -1 || st.indexOf("MSP") > -1 || st.indexOf("OLP") > -1
        ? "倒换协议运行正常，保护倒换次数 0" : "建议纳入保护规划"
    });
  }
  var SUBNET_NAMES = SUBNETS.map(function (s) { return s.name; });

  /* 子网连接（业务电路）：每条业务挂在某个子网上，A/Z 端落到网元端口的具体时隙 */
  var BIZ_KINDS = ["调度电话", "保护信息", "安稳控制", "视频监控", "MIS 数据", "自动化业务"];
  var BIZ_RATES = ["VC-12 (2M)", "VC-3 (45M)", "VC-4 (150M)", "GE (1G)", "STM-1 (155M)"];
  function bizEndOf(devName, seed) {
    var cand = (PORTS_BY_DEVICE[devName] || []).filter(function (p) { return p.tsUsed > 0; });
    if (!cand.length) return null;
    var p = cand[seed % cand.length];
    var occ = p.tsList[seed % p.tsList.length];
    return {
      port: p.name,
      portId: p.portId,
      site: p.site,
      ts: p.tsUnit + " #" + occ.ts + "（" + occ.xc + "）"
    };
  }
  var SUBNET_LINKS = [];
  SUBNETS.forEach(function (sn, si2) {
    if (sn.members.length < 2) return;
    var n = 2 + (si2 % 4);
    for (var bj = 0; bj < n; bj++) {
      var ea = bizEndOf(sn.members[0], si2 * 3 + bj);
      var ez = bizEndOf(sn.members[sn.members.length - 1], si2 * 5 + bj + 2);
      if (!ea || !ez || ea.port === ez.port) continue;
      var rate = BIZ_RATES[(si2 * 2 + bj) % BIZ_RATES.length];
      SUBNET_LINKS.push({
        id: "SC-" + (3001 + SUBNET_LINKS.length),
        name: ea.site + "—" + ez.site + " " + BIZ_KINDS[(si2 * 3 + bj) % BIZ_KINDS.length] + "业务",
        subnet: sn.name,
        subnetType: sn.type,
        rate: rate,
        aEnd: ea.port + " · " + ea.ts,
        aPortId: ea.portId,
        zEnd: ez.port + " · " + ez.ts,
        zPortId: ez.portId,
        route: sn.members.slice(),
        owner: SUBNET_OWNERS[(si2 + bj) % SUBNET_OWNERS.length],
        status: (si2 * 4 + bj) % 9 === 6 ? "开通中" : ((si2 * 4 + bj) % 13 === 11 ? "停闭" : "在用"),
        extra: "承载于 " + sn.type + "，端到端时延 " + (2 + (si2 + bj) % 8) + "ms"
      });
    }
  });

  /* ==================== 展示工具 ==================== */

  var TAG_CLS = {
    "在用": "tag-success", "在运": "tag-success", "运行中": "tag-success", "正常": "tag-success",
    "运行": "tag-success", "已同步": "tag-success",
    "告警": "tag-error", "退运": "tag-neutral", "空闲": "tag-neutral",
    "断连": "tag-error", "未同步": "tag-error",
    "检修": "tag-warning", "检修中": "tag-warning", "同步中": "tag-warning",
    "配置匹配正常": "tag-success", "机盘型号不匹配": "tag-error",
    "上报中": "tag-success", "已屏蔽": "tag-warning",
    "有告警": "tag-error", "无告警": "tag-success",
    "备用": "tag-info"
  };

  function tag(text) {
    var cls = TAG_CLS[text] || "tag-neutral";
    return '<span class="status-tag ' + cls + '"><span class="status-dot"></span>' + esc(text) + "</span>";
  }

  function countBy(field, value) {
    return function (list) {
      return list.filter(function (r) { return r[field] === value; }).length;
    };
  }

  function sumBy(field) {
    return function (list) {
      return list.reduce(function (a, r) { return a + (r[field] || 0); }, 0);
    };
  }

  function uniqueBy(field) {
    return function (list) {
      var seen = {};
      list.forEach(function (r) { seen[r[field]] = 1; });
      return Object.keys(seen).length;
    };
  }

  function ratioOf(usedField, totalField) {
    return function (list) {
      var u = 0, t = 0;
      list.forEach(function (r) { u += r[usedField] || 0; t += r[totalField] || 0; });
      return t ? Math.round(u / t * 100) + "%" : "0%";
    };
  }

  function avgBy(field) {
    return function (list) {
      if (!list.length) return "0.0";
      var s = list.reduce(function (a, r) { return a + (r[field] || 0); }, 0);
      return (Math.round(s / list.length * 10) / 10).toFixed(1);
    };
  }

  function col(label, field, w, cls) {
    return { label: label, w: w, cls: cls || "", html: function (r) { return esc(r[field]); } };
  }

  function numCol(label, field, w, suffix) {
    return { label: label, w: w, cls: "num", html: function (r) { return r[field] + (suffix || ""); } };
  }

  function statusCol(label, field, w) {
    return { label: label, w: w, html: function (r) { return tag(r[field]); } };
  }

  function metric(id, label, tone, icon, calc) {
    return { id: id, label: label, tone: tone, icon: icon, calc: calc };
  }

  /* ==================== 通用渲染 ==================== */

  function metricHtml(key, m) {
    return '<div class="metric-card"><div class="metric-icon ' + m.tone + '">' + ICON[m.icon] + "</div>" +
      '<div><div class="metric-value" id="' + key + "-m-" + m.id + '">0</div>' +
      '<div class="metric-label">' + m.label + "</div></div></div>";
  }

  function selectsHtml(cfg, list, idOf) {
    return list.map(function (f, i) {
      return '<div class="form-item"><label class="form-label" for="' + idOf(i) + '">' + esc(f.label) + "</label>" +
        '<select class="form-control" id="' + idOf(i) + '"><option value="">全部</option>' +
        (f.options || []).map(optionHtml).join("") + "</select></div>";
    }).join("");
  }

  function filterHtml(key, cfg) {
    return cfg.filters.map(function (f, i) {
      var id = key + "-f-" + i;
      if (f.type === "select") return selectsHtml(cfg, [f], function () { return id; });
      return '<div class="form-item"><label class="form-label" for="' + id + '">' + esc(f.label) + "</label>" +
        '<input class="form-control" type="text" id="' + id + '" placeholder="' + esc(f.placeholder || "") + '"></div>';
    }).join("");
  }

  function rootHtml(key, cfg) {
    return '<div class="metric-grid" style="grid-template-columns: repeat(' + cfg.metrics.length + ', 1fr);">' +
      cfg.metrics.map(function (m) { return metricHtml(key, m); }).join("") + "</div>" +

      '<form class="filter-bar" id="' + key + '-filter-bar" autocomplete="off">' + filterHtml(key, cfg) +
      '<div class="filter-actions">' +
      '<button class="btn btn-primary" type="submit">' + ICON.search + "查询</button>" +
      '<button class="btn btn-secondary" type="button" id="' + key + '-reset">重置</button>' +
      "</div></form>" +

      '<div class="card rsc-table-card">' +
      '<div class="toolbar"><div class="toolbar-group">' +
      '<button class="btn btn-primary" type="button" id="' + key + '-add">' + ICON.plus + "添加</button>" +
      '<button class="btn btn-secondary" type="button" id="' + key + '-remove">删除</button>' +
      '<button class="btn btn-secondary" type="button" id="' + key + '-import">导入</button>' +
      "</div>" +
      '<div class="toolbar-group">' +
      '<button class="btn btn-secondary" type="button" id="' + key + '-refresh">' + ICON.refresh + "刷新</button>" +
      '<button class="btn btn-secondary" type="button" id="' + key + '-export">' + ICON.down + "导出</button>" +
      "</div></div>" +
      '<div class="table-wrapper"><table class="data-table" id="' + key + '-table"><thead><tr>' +
      '<th class="align-center" style="width:44px"><input class="checkbox" type="checkbox" id="' + key + '-check-all" title="全选" aria-label="全选"></th>' +
      '<th style="width:56px">序号</th>' +
      cfg.columns.map(function (c) { return "<th" + (c.w ? ' style="width:' + c.w + 'px"' : "") + ">" + esc(c.label) + "</th>"; }).join("") +
      '<th style="width:' + (cfg.rowActions ? 200 : 150) + 'px" class="align-center">操作</th></tr></thead>' +
      '<tbody id="' + key + '-tbody"></tbody></table></div>' +
      '<div class="pagination"><div class="pagination-left">' +
      '<span class="pagination-count" id="' + key + '-count">共 0 条数据</span>' +
      '<div class="pagination-pages" id="' + key + '-pages"></div></div>' +
      '<div class="pagination-right"><select class="form-control" id="' + key + '-page-size" title="每页条数">' +
      '<option value="10">10条/页</option><option value="20" selected>20条/页</option><option value="50">50条/页</option>' +
      '</select><span>跳至</span><input class="form-control num" type="text" id="' + key + '-jump" value="1" title="跳转页码"><span>页</span>' +
      "</div></div></div>";
  }

  function detailModalHtml(key) {
    return '<div class="modal-overlay rsc-modal-detail" id="' + key + '-detail-modal" hidden role="dialog" aria-modal="true" aria-labelledby="' + key + '-detail-title">' +
      '<div class="modal-card"><div class="card-header">' +
      '<span class="card-title" id="' + key + '-detail-title">详情</span>' +
      '<button class="close-btn" type="button" id="' + key + '-detail-close" title="关闭" aria-label="关闭">×</button></div>' +
      '<div class="card-body"><div class="rsc-detail-grid" id="' + key + '-detail-body"></div><div id="' + key + '-detail-chain"></div></div>' +
      '<div class="card-footer"><button class="btn btn-secondary" type="button" id="' + key + '-detail-close2">关闭</button></div>' +
      "</div></div>";
  }

  function formModalHtml(key) {
    return '<div class="modal-overlay rsc-modal-form" id="' + key + '-form-modal" hidden role="dialog" aria-modal="true" aria-labelledby="' + key + '-form-title">' +
      '<div class="modal-card"><div class="card-header">' +
      '<span class="card-title" id="' + key + '-form-title">新增</span>' +
      '<button class="close-btn" type="button" id="' + key + '-form-close" title="关闭" aria-label="关闭">×</button></div>' +
      '<div class="card-body"><div class="rsc-form-grid" id="' + key + '-form-body"></div></div>' +
      '<div class="card-footer"><button class="btn btn-primary" type="button" id="' + key + '-form-submit">提交</button></div>' +
      "</div></div>";
  }

  /* 行级操作动作弹窗（cfg.rowActions 时生成，如 物理连接「关联光缆」） */
  function actionModalHtml(key) {
    return '<div class="modal-overlay rsc-modal-form" id="' + key + '-action-modal" hidden role="dialog" aria-modal="true" aria-labelledby="' + key + '-action-title">' +
      '<div class="modal-card"><div class="card-header">' +
      '<span class="card-title" id="' + key + '-action-title">操作</span>' +
      '<button class="close-btn" type="button" id="' + key + '-action-close" title="关闭" aria-label="关闭">×</button></div>' +
      '<div class="card-body"><div id="' + key + '-action-current"></div><div class="rsc-form-grid" id="' + key + '-action-body"></div></div>' +
      '<div class="card-footer"><button class="btn btn-primary" type="button" id="' + key + '-action-submit">提交</button></div>' +
      "</div></div>";
  }

  function placeModal(overlay) {
    var vp = document.querySelector(".prototype-viewport");
    var canvas = document.querySelector(".prototype-canvas");
    if (!vp || !canvas) return;
    /* 内部滚动容器若停留在下方，弹窗（锚定画布顶部）会落在视口外 —— 打开时先复位到顶 */
    if (vp.scrollTop) vp.scrollTop = 0;
    var vr = vp.getBoundingClientRect();
    var cr = canvas.getBoundingClientRect();
    var scale = cr.width / 1920 || 1;
    var offset = Math.max(0, (vr.top - cr.top) / scale);
    overlay.style.alignItems = "flex-start";
    overlay.style.paddingTop = Math.min(offset + 24, 136) + "px";
  }

  function chainHtml(title, nodes) {
    var out = '<div class="rsc-chain"><div class="rsc-chain-title">' + esc(title) + "</div>";
    nodes.forEach(function (n, i) {
      if (i) out += '<span class="rsc-chain-arrow">→</span>';
      out += '<div class="rsc-chain-node"><span class="rsc-node-label">' + esc(n.label) + '</span>' +
        '<span class="rsc-node-value">' + esc(n.value) + "</span></div>";
    });
    return out + "</div>";
  }

  /* 详情弹窗渲染公共实现（完整列表页与 detailOnly 复用同一套字段口径） */
  function openDetailOn(cfg, row, dm) {
    if (!dm) return;
    $(cfg.key + "-detail-title").textContent = cfg.title + "详情 - " + cfg.titleOf(row);
    $(cfg.key + "-detail-body").innerHTML = cfg.detail(row).map(function (it) {
      return '<div class="rsc-detail-item' + (it[2] && it[2].full ? " is-full" : "") +
        '"><span class="rsc-detail-label">' + it[0] + '</span>' +
        '<span class="rsc-detail-value">' + it[1] + "</span></div>";
    }).join("");
    $(cfg.key + "-detail-chain").innerHTML = cfg.chainRender
      ? cfg.chainRender(row)
      : (cfg.chain
        ? chainHtml(cfg.chainTitle || (cfg.title + "资源链路"), cfg.chain(row))
        : "");
    if (cfg.chainAfter) cfg.chainAfter(row);
    placeModal(dm);
    dm.hidden = false;
  }

  function pagerHtml(total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    var out = '<button class="page-btn" type="button" data-page="prev"' + (page <= 1 ? " disabled" : "") + ">‹</button>";
    for (var i = 1; i <= pages; i++) {
      out += '<button class="page-btn' + (i === page ? " active" : "") + '" type="button" data-page="' + i + '">' + i + "</button>";
    }
    out += '<button class="page-btn" type="button" data-page="next"' + (page >= pages ? " disabled" : "") + ">›</button>";
    return out;
  }

  /* ==================== 挂载一个资源列表页 ==================== */

  var PAGES = {};

  function mount(cfg) {
    /* detailOnly：仅挂载详情弹窗（供已移除列表页、但仍需被跨页下钻复用的资源详情，
       如网元管理详情 → 端口详情），不渲染列表/指标/筛选区。 */
    if (cfg.detailOnly) {
      var canvas0 = document.querySelector(".prototype-canvas");
      if (canvas0 && !$(cfg.key + "-detail-modal")) {
        var holder0 = document.createElement("div");
        holder0.innerHTML = detailModalHtml(cfg.key);
        while (holder0.firstChild) canvas0.appendChild(holder0.firstChild);
      }
      var dm0 = $(cfg.key + "-detail-modal");
      if (cfg.wideDetail && dm0) dm0.classList.add("is-wide");
      if (dm0) {
        dm0.addEventListener("click", function (e) { if (e.target === this) dm0.hidden = true; });
        var c1 = $(cfg.key + "-detail-close");
        var c2 = $(cfg.key + "-detail-close2");
        if (c1) c1.addEventListener("click", function () { dm0.hidden = true; });
        if (c2) c2.addEventListener("click", function () { dm0.hidden = true; });
      }
      var api0 = {
        key: cfg.key,
        config: cfg,
        openDetail: function (row) { openDetailOn(cfg, row, dm0); }
      };
      PAGES[cfg.key] = api0;
      window.__rscPages = PAGES;
      return api0;
    }

    var key = cfg.key;
    var root = $(cfg.rootId || (key + "-root"));
    if (!root) throw new Error("未找到页面容器 #" + (cfg.rootId || key + "-root"));

    root.innerHTML = rootHtml(key, cfg);

    var canvas = document.querySelector(".prototype-canvas");
    if (canvas) {
      var holder = document.createElement("div");
      holder.innerHTML = detailModalHtml(key) + formModalHtml(key) + (cfg.rowActions ? actionModalHtml(key) : "");
      while (holder.firstChild) canvas.appendChild(holder.firstChild);
    }
    if (cfg.wideDetail) {
      var dm = $(key + "-detail-modal");
      if (dm) dm.classList.add("is-wide");
    }
    var chainEl = $(key + "-detail-chain");
    if (chainEl && cfg.chainClick) {
      chainEl.addEventListener("click", function (e) { cfg.chainClick(e); });
    }

    var state = { page: 1, size: 20, values: cfg.filters.map(function () { return ""; }) };

    function filtered() {
      return cfg.data.filter(function (r) {
        for (var i = 0; i < cfg.filters.length; i++) {
          var v = state.values[i];
          if (!v) continue;
          var hit = cfg.filters[i].fields.some(function (fd) {
            return String(r[fd] == null ? "" : r[fd]).indexOf(v) > -1;
          });
          if (!hit) return false;
        }
        return true;
      });
    }

    function updateMetrics() {
      cfg.metrics.forEach(function (m) {
        var el = $(key + "-m-" + m.id);
        if (el) el.textContent = m.calc(cfg.data);
      });
    }

    function syncCheckAll() {
      var all = document.querySelectorAll("#" + key + "-tbody ." + key + "-row");
      var checked = document.querySelectorAll("#" + key + "-tbody ." + key + "-row:checked");
      var head = $(key + "-check-all");
      head.checked = all.length > 0 && checked.length === all.length;
      head.indeterminate = checked.length > 0 && checked.length < all.length;
    }

    function pickRows() {
      return Array.prototype.filter.call(
        document.querySelectorAll("#" + key + "-tbody ." + key + "-row"),
        function (cb) { return cb.checked; }
      );
    }

    function render() {
      var list = filtered();
      var pages = Math.max(1, Math.ceil(list.length / state.size));
      if (state.page > pages) state.page = pages;
      var page = state.page;
      var rows = list.slice((page - 1) * state.size, page * state.size);
      var span = cfg.columns.length + 3;
      var html = "";

      if (!rows.length) {
        html = '<tr><td colspan="' + span + '"><div class="empty-block" style="padding:48px 0;text-align:center;color:var(--color-on-surface-secondary)">暂无数据</div></td></tr>';
      } else {
        rows.forEach(function (r, i) {
          var idx = (page - 1) * state.size + i + 1;
          html += "<tr>" +
            '<td class="align-center"><input class="checkbox ' + key + '-row" type="checkbox" aria-label="选择"></td>' +
            "<td>" + idx + "</td>" +
            cfg.columns.map(function (c) {
              return "<td" + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + c.html(r) + "</td>";
            }).join("") +
            '<td class="align-center"><span class="rsc-actions">' +
            '<a class="rsc-link" href="javascript:void(0)" data-act="view" data-idx="' + idx + '">查看</a>' +
            (cfg.rowActions || []).map(function (a) {
              return '<a class="rsc-link" href="javascript:void(0)" data-act="' + a.act + '" data-idx="' + idx + '">' + esc(a.label) + "</a>";
            }).join("") +
            '<a class="rsc-link" href="javascript:void(0)" data-act="edit" data-idx="' + idx + '">修改</a>' +
            '<a class="rsc-link is-danger" href="javascript:void(0)" data-act="remove" data-idx="' + idx + '">删除</a>' +
            "</span></td></tr>";
        });
      }

      $(key + "-tbody").innerHTML = html;
      $(key + "-count").textContent = "共 " + list.length + " 条数据";
      $(key + "-pages").innerHTML = pagerHtml(list.length, page, state.size);
      $(key + "-jump").value = String(page);
      syncCheckAll();
    }

    /* ---------- 弹窗 ---------- */

    function openDetail(row) { openDetailOn(cfg, row, $(key + "-detail-modal")); }

    function fieldHtml(f, i, prefix) {
      var p = prefix || "form";
      var id = key + "-" + p + "-f-" + i;
      var label = '<label class="form-label" for="' + id + '">' + esc(f.label) +
        (f.required ? '<i class="required-mark">*</i>' : "") + "</label>";
      var ctrl;
      if (f.type === "select") {
        ctrl = '<select class="form-control" id="' + id + '"' + (f.disabled ? " disabled" : "") + ">" +
          '<option value="">请选择' + esc(f.label) + "</option>" +
          (f.options || []).map(optionHtml).join("") + "</select>";
      } else {
        ctrl = '<input class="form-control' + (f.num ? " num" : "") + '" type="text" id="' + id +
          '" placeholder="' + esc(f.placeholder || "") + '">';
      }
      return '<div class="form-item' + (f.span2 ? " rsc-form-span2" : "") + '">' + label + ctrl +
        (f.help ? '<div class="rsc-form-help">' + esc(f.help) + "</div>" : "") + "</div>";
    }

    function fieldIndexByName(name) {
      for (var i = 0; i < cfg.form.length; i++) {
        if (cfg.form[i].name === name) return i;
      }
      return -1;
    }

    /* 级联下拉：父字段变化时重建子字段选项（如 光缆段 → 纤芯） */
    function syncDependent(i, prefix) {
      var p = prefix || "form";
      var f = cfg.form[i];
      if (!f.dependsOn) return;
      var pi = fieldIndexByName(f.dependsOn);
      if (pi < 0) return;
      var parentEl = $(key + "-" + p + "-f-" + pi);
      var childEl = $(key + "-" + p + "-f-" + i);
      var opts = parentEl.value && f.optionsOf ? f.optionsOf(parentEl.value) : [];
      childEl.innerHTML = '<option value="">' +
        (opts.length ? "请选择" + esc(f.label) : "请先选择" + esc(cfg.form[pi].label)) + "</option>" +
        opts.map(optionHtml).join("");
      childEl.disabled = !opts.length;
    }

    function openForm() {
      $(key + "-form-title").textContent = "新增" + cfg.title;
      $(key + "-form-body").innerHTML = cfg.form.map(function (f, i) { return fieldHtml(f, i); }).join("");
      cfg.form.forEach(function (f, i) {
        if (!f.dependsOn) return;
        var pi = fieldIndexByName(f.dependsOn);
        $(key + "-form-f-" + pi).addEventListener("change", function () { syncDependent(i); });
        syncDependent(i);
      });
      placeModal($(key + "-form-modal"));
      $(key + "-form-modal").hidden = false;
    }

    function closeDetail() { $(key + "-detail-modal").hidden = true; }
    function closeForm() { $(key + "-form-modal").hidden = true; }

    /* ---------- 行级操作动作弹窗（cfg.rowActions，如「关联光缆」） ---------- */
    var actionRow = null;
    var actionDef = null;

    function closeAction() { $(key + "-action-modal").hidden = true; actionRow = null; actionDef = null; }

    function idxByNameIn(list, name) {
      for (var i = 0; i < list.length; i++) { if (list[i].name === name) return i; }
      return -1;
    }

    function rebuildActSelect(i, def, parentValue) {
      var f = def.form[i];
      var pi = idxByNameIn(def.form, f.dependsOn);
      var opts = parentValue && f.optionsOf ? f.optionsOf(parentValue) : [];
      var el = $(key + "-act-f-" + i);
      el.innerHTML = '<option value="">' +
        (opts.length ? "请选择" + esc(f.label) : "请先选择" + esc(def.form[pi].label)) + "</option>" +
        opts.map(optionHtml).join("");
      el.disabled = !opts.length;
      return el;
    }

    function openAction(row, def) {
      actionRow = row;
      actionDef = def;
      $(key + "-action-title").textContent = def.label + " - " + cfg.titleOf(row);
      var curEl = $(key + "-action-current");
      if (curEl) curEl.innerHTML = def.current ? '<div class="rsc-act-current">' + def.current(row) + "</div>" : "";
      $(key + "-action-body").innerHTML = def.form.map(function (f, i) { return fieldHtml(f, i, "act"); }).join("");
      /* 预填当前值：先填非级联字段，再按父值展开级联选项并填子字段 */
      def.form.forEach(function (f, i) {
        if (f.dependsOn || !f.name) return;
        var v = row[f.name];
        if (v != null && v !== "") $(key + "-act-f-" + i).value = String(v);
      });
      def.form.forEach(function (f, i) {
        if (!f.dependsOn) return;
        var pi = idxByNameIn(def.form, f.dependsOn);
        if (pi < 0) return;
        var el = rebuildActSelect(i, def, $(key + "-act-f-" + pi).value);
        var v = row[f.name];
        if (v != null && v !== "") el.value = String(v);
      });
      /* 级联 change 联动 */
      def.form.forEach(function (f, i) {
        if (!f.dependsOn) return;
        var pi = idxByNameIn(def.form, f.dependsOn);
        if (pi < 0) return;
        $(key + "-act-f-" + pi).addEventListener("change", function () {
          rebuildActSelect(i, def, $(key + "-act-f-" + pi).value);
        });
      });
      placeModal($(key + "-action-modal"));
      $(key + "-action-modal").hidden = false;
    }

    $(key + "-detail-close").addEventListener("click", closeDetail);
    $(key + "-detail-close2").addEventListener("click", closeDetail);
    $(key + "-detail-modal").addEventListener("click", function (e) { if (e.target === this) closeDetail(); });
    $(key + "-form-close").addEventListener("click", closeForm);
    $(key + "-form-modal").addEventListener("click", function (e) { if (e.target === this) closeForm(); });

    if (cfg.rowActions) {
      $(key + "-action-close").addEventListener("click", closeAction);
      $(key + "-action-modal").addEventListener("click", function (e) { if (e.target === this) closeAction(); });
      $(key + "-action-submit").addEventListener("click", function () {
        if (!actionDef || !actionRow) return;
        var values = {};
        var bad = null;
        actionDef.form.forEach(function (f, i) {
          var el = $(key + "-act-f-" + i);
          el.classList.remove("is-error");
          if (f.name) values[f.name] = String(el.value || "").trim();
          if (f.required && !String(el.value || "").trim()) bad = bad || el;
        });
        if (bad) {
          bad.classList.add("is-error");
          bad.focus();
          toast("请填写必填项", "error");
          return;
        }
        var err = actionDef.validate ? actionDef.validate(actionRow, values) : "";
        if (err) { toast(err, "error"); return; }
        var msg = actionDef.apply(actionRow, values);
        closeAction();
        updateMetrics();
        render();
        toast(msg || actionDef.label + "已提交", "success");
      });
    }

    $(key + "-form-submit").addEventListener("click", function () {
      var bad = null;
      cfg.form.forEach(function (f, i) {
        var el = $(key + "-form-f-" + i);
        el.classList.remove("is-error");
        if (f.required && !String(el.value || "").trim()) bad = bad || el;
      });
      if (bad) {
        bad.classList.add("is-error");
        bad.focus();
        toast("请填写必填项", "error");
        return;
      }
      closeForm();
      toast(cfg.title + "已提交，等待系统确认", "success");
    });

    /* ---------- 交互绑定 ---------- */

    $(key + "-filter-bar").addEventListener("submit", function (e) {
      e.preventDefault();
      state.values = cfg.filters.map(function (f, i) { return $(key + "-f-" + i).value.trim(); });
      state.page = 1;
      render();
      toast("查询完成，共 " + filtered().length + " 条记录", "success");
    });

    $(key + "-reset").addEventListener("click", function () {
      cfg.filters.forEach(function (f, i) { $(key + "-f-" + i).value = ""; });
      state.values = cfg.filters.map(function () { return ""; });
      state.page = 1;
      render();
      toast("筛选条件已重置", "success");
    });

    $(key + "-refresh").addEventListener("click", function () {
      updateMetrics();
      render();
      toast("数据已刷新", "success");
    });

    $(key + "-add").addEventListener("click", openForm);

    $(key + "-remove").addEventListener("click", function () {
      var n = pickRows().length;
      if (!n) { toast("请先勾选需要删除的记录", "error"); return; }
      toast("已删除 " + n + " 条" + cfg.title + "记录（演示）", "success");
    });

    $(key + "-import").addEventListener("click", function () {
      toast("请选择待导入的 " + cfg.title + " Excel 文件（演示）", "success");
    });

    $(key + "-export").addEventListener("click", function () {
      toast(cfg.title + "导出中，共 " + filtered().length + " 条", "success");
    });

    $(key + "-check-all").addEventListener("change", function () {
      var on = this.checked;
      Array.prototype.forEach.call(document.querySelectorAll("#" + key + "-tbody ." + key + "-row"), function (cb) { cb.checked = on; });
      syncCheckAll();
    });

    $(key + "-tbody").addEventListener("change", function (e) {
      if (e.target.classList && e.target.classList.contains(key + "-row")) syncCheckAll();
    });

    $(key + "-tbody").addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest(".rsc-link[data-act]") : null;
      if (!link) return;
      var row = filtered()[(parseInt(link.getAttribute("data-idx"), 10) || 1) - 1];
      if (!row) return;
      var act = link.getAttribute("data-act");
      var actDef = null;
      (cfg.rowActions || []).forEach(function (a) { if (a.act === act) actDef = a; });
      if (actDef) { openAction(row, actDef); return; }
      if (act === "view") openDetail(row);
      else if (act === "edit") toast("修改" + cfg.title + "：" + cfg.titleOf(row) + "（演示）", "success");
      else toast("已删除" + cfg.title + "：" + cfg.titleOf(row) + "（演示）", "success");
    });

    $(key + "-pages").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-page]") : null;
      if (!btn || btn.disabled) return;
      var v = btn.getAttribute("data-page");
      var pages = Math.max(1, Math.ceil(filtered().length / state.size));
      if (v === "prev") state.page = Math.max(1, state.page - 1);
      else if (v === "next") state.page = Math.min(pages, state.page + 1);
      else state.page = parseInt(v, 10);
      render();
    });

    $(key + "-page-size").addEventListener("change", function () {
      state.size = parseInt(this.value, 10) || 20;
      state.page = 1;
      render();
    });

    $(key + "-jump").addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var pages = Math.max(1, Math.ceil(filtered().length / state.size));
      var v = parseInt(this.value, 10);
      state.page = isNaN(v) ? 1 : Math.min(pages, Math.max(1, v));
      render();
    });

    updateMetrics();
    render();

    var api = {
      key: key,
      config: cfg,
      state: state,
      filtered: filtered,
      render: render,
      updateMetrics: updateMetrics,
      openForm: openForm,
      openDetail: openDetail,
      syncDependent: syncDependent
    };
    PAGES[key] = api;
    window.__rscPages = PAGES;
    return api;
  }

  /* ==================== 对外暴露 ==================== */

  window.ResourceEngine = {
    /* 数据 */
    data: {
      sites: SITES,
      siteNames: SITE_NAMES,
      rooms: ROOMS,
      cabinets: CABINETS,
      cabNames: CAB_NAMES,
      vendors: VENDORS,
      nmsSystems: NMS_SYSTEMS,
      nmsNames: NMS_NAMES,
      sdhModels: SDH_MODELS,
      otnModels: OTN_MODELS,
      deviceModels: SDH_MODELS.concat(OTN_MODELS),
      devices: DEVICES,
      devicesSdh: DEVICES_SDH,
      devicesOtn: DEVICES_OTN,
      boards: BOARDS,
      boardKinds: BOARD_LIB.SDH.concat(BOARD_LIB.OTN).map(function (b) { return b[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }),
      ports: PORTS,
      portByName: PORT_BY_NAME,
      portsByDevice: PORTS_BY_DEVICE,
      portRates: PORT_RATES,
      cableTypes: CABLE_TYPES,
      cables: CABLES,
      cableNames: CABLE_NAMES,
      segments: SEGMENTS,
      segmentNames: SEG_NAMES,
      segmentByName: SEG_BY_NAME,
      odfs: ODFS,
      odfNames: ODF_NAMES,
      links: LINKS,
      xconns: XCONNS,
      subnets: SUBNETS,
      subnetNames: SUBNET_NAMES,
      subnetLinks: SUBNET_LINKS
    },
    /* 工具 */
    esc: esc,
    tag: tag,
    toast: toast,
    icon: ICON,
    countBy: countBy,
    sumBy: sumBy,
    uniqueBy: uniqueBy,
    ratioOf: ratioOf,
    avgBy: avgBy,
    col: col,
    numCol: numCol,
    statusCol: statusCol,
    metric: metric,
    chainHtml: chainHtml,
    /* 挂载 */
    mount: mount,
    pages: PAGES
  };

  /* ==================== 各资源页面的配置（页面脚本直接取用） ==================== */

  var R = window.ResourceEngine;
  var D = R.data;
  var metric = R.metric;
  var col = R.col;
  var numCol = R.numCol;
  var statusCol = R.statusCol;
  var countBy = R.countBy;
  var sumBy = R.sumBy;
  var uniqueBy = R.uniqueBy;
  var ratioOf = R.ratioOf;
  var avgBy = R.avgBy;
  var tag = R.tag;
  var esc = R.esc;

  /* ---- 网元管理（原「传输设备管理」，SDH / OTN 合并，设备类型字段区分）：站点 → 机房 → 机柜 → 设备 → 板卡 ---- */
  /* 设备详情：网元内交叉连接清单（数据源 XCONNS，与时隙派生同源） */
  function xcBlockHtml(r) {
    var xcs = XCONNS.filter(function (x) { return x.device === r.name; });
    var html = '<div class="rsc-xc-block"><div class="rsc-xc-title">交叉连接（网元内时隙级交叉）' +
      '<span class="rsc-xc-count">共 ' + xcs.length + " 条</span></div>";
    if (!xcs.length) {
      html += '<div class="rsc-xc-empty">该网元暂无交叉连接记录</div>';
    } else {
      html += '<table class="rsc-xc-table"><thead><tr>' +
        ["标识", "类型", "源端口", "源时隙", "宿端口", "宿时隙", "方向", "状态"].map(function (h) { return "<th>" + h + "</th>"; }).join("") +
        "</tr></thead><tbody>";
      xcs.forEach(function (x) {
        html += "<tr><td>" + esc(x.id) + "</td><td>" + esc(x.type) + "</td>" +
          "<td>" + esc(x.srcPort) + "</td><td>" + esc(x.srcTs) + "</td>" +
          "<td>" + esc(x.dstPort) + "</td><td>" + esc(x.dstTs) + "</td>" +
          "<td>" + esc(x.direction) + "</td><td>" + tag(x.state) + "</td></tr>";
      });
      html += "</tbody></table>";
    }
    return html + "</div>";
  }

  /* 端口详情：时隙占用矩阵（占用格由交叉连接派生，title 可见所属交叉连接） */
  function tsGridHtml(p) {
    if (!p.tsCap) {
      return esc("非时隙端口（" + p.boardSpec + "），无 TDM 时隙结构");
    }
    var occ = {};
    p.tsList.forEach(function (t) { occ[t.ts] = t; });
    var html = '<div class="rsc-ts-wrap"><div class="rsc-ts-head">占用 <span class="rsc-ts-strong">' + p.tsUsed +
      " / " + p.tsCap + "</span> 个 " + esc(p.tsUnit) + " 时隙</div>" +
      '<div class="rsc-ts-grid">';
    for (var i = 1; i <= p.tsCap; i++) {
      var t = occ[i];
      html += '<span class="rsc-ts-cell' + (t ? " is-used" : "") + '" title="' +
        (t ? esc(p.tsUnit + " #" + i + " · " + t.xc + " ↔ " + t.peer) : esc(p.tsUnit + " #" + i + " · 空闲")) + '">' + i + "</span>";
    }
    html += "</div>";
    if (p.tsUsed) {
      html += '<div class="rsc-ts-list">已占用：' + p.tsList.map(function (t) {
        return esc(p.tsUnit + " #" + t.ts + "（" + t.xc + " ↔ " + t.peer + "）");
      }).join("；") + "</div>";
    }
    return html + "</div>";
  }

  /* 机框（shelf）可接受设备类型：按设备类型给全部可插板型（含电源板） */
  var SHELF_ACCEPT = {
    SDH: "主控板、高阶交叉板、光接口板（STM-64/STM-16）、以太网板（GE）、电源板",
    OTN: "主控板、OTU2线路板、OTS光终端板、光放大板、光监控板、电源板"
  };

  /* 设备详情·板卡端口视图中点击端口：复用端口详情弹窗
     （同一份 PORTS 数据、同一套 detail() 字段口径，不另建一套端口详情）。
     端口详情弹窗由网元管理页以 detailOnly 方式挂载（端口列表页已随平台裁剪移除），
     弹窗比设备弹窗早挂载到画布，需提到画布末尾以免被设备详情遮住。 */
  function openPortDetailByName(name) {
    var p = D.portByName[name];
    var page = PAGES.port;
    if (!p || !page || !page.openDetail) {
      toast("端口「" + name + "」详情加载失败，请稍后重试");
      return;
    }
    page.openDetail(p);
    var dm = document.getElementById("port-detail-modal");
    var canvas = document.querySelector(".prototype-canvas");
    if (dm && canvas && dm.parentNode === canvas) canvas.appendChild(dm);
  }

  /* 空槽位（EMPTY 机槽）属性面板：复用板卡面板容器，交互口径与已装槽位一致 */
  function renderEmptySlotPanel(panel, token, devName, slot) {
    var dev = null;
    D.devices.forEach(function (x) { if (x.name === devName) dev = x; });
    if (!dev) return;
    var bySlot = {};
    D.boards.forEach(function (b) { if (b.device === devName) bySlot[b.slot] = b; });
    var prevB = bySlot[slot - 1];
    var nextB = bySlot[slot + 1];
    function fact(l, v) {
      return '<div class="rsc-slot-fact"><span class="rsc-slot-fact-l">' + l +
        '</span><span class="rsc-slot-fact-v">' + esc(v) + "</span></div>";
    }
    var html = '<div class="rsc-board-view">' +
      '<div class="rsc-board-view-head"><span class="rsc-board-view-title">SLOT ' + slot +
      " · 空槽位（EMPTY）· 机槽属性</span>" +
      '<span class="rsc-board-view-sub">' + esc(dev.vendor + " " + dev.model) + "</span></div>" +
      '<div class="rsc-slot-facts">' +
      fact("机槽标识（EquipmentHolder）", dev.neId + " /slot=" + slot) +
      fact("机槽类型", "EMPTY（空机槽）") +
      fact("机槽服务状态", "EMPTY（未安装设备）") +
      fact("机槽告警上报状态", "上报中") +
      fact("父容器机框标识", dev.neId + " /shelf=1") +
      fact("可接受设备类型", SHELF_ACCEPT[dev.type]) +
      fact("相邻槽位", (prevB ? "SLOT " + (slot - 1) + " 已装 " + prevB.kind : "SLOT " + (slot - 1) + " 空闲或机框边界") +
        "；" + (nextB ? "SLOT " + (slot + 1) + " 已装 " + nextB.kind : "SLOT " + (slot + 1) + " 空闲或机框边界")) +
      "</div></div>";
    panel.setAttribute("data-token", token);
    panel.innerHTML = html;
  }

  function deviceConfig() {
    return {
      key: "device",
      rootId: "device-root",
      title: "传输设备",
      data: D.devices,
      metrics: [
        metric("total", "设备总数", "icon-primary", "device", function (d) { return d.length; }),
        metric("sdh", "SDH设备", "icon-info", "device", countBy("type", "SDH")),
        metric("otn", "OTN设备", "icon-info", "device", countBy("type", "OTN")),
        metric("running", "在运", "icon-success", "check", countBy("status", "在用")),
        metric("repair", "检修", "icon-warning", "warn", countBy("status", "检修")),
        metric("retired", "退运", "icon-info", "layers", countBy("status", "退运")),
        metric("sites", "覆盖站点", "icon-primary", "odf", uniqueBy("site"))
      ],
      filters: [
        { label: "设备名称", fields: ["name"], type: "text", placeholder: "请输入设备名称关键字" },
        { label: "设备类型", fields: ["type"], type: "select", options: ["SDH", "OTN"] },
        { label: "网管系统", fields: ["nms"], type: "select", options: D.nmsNames },
        { label: "所属站点", fields: ["site"], type: "select", options: D.siteNames },
        { label: "厂商", fields: ["vendor"], type: "select", options: D.vendors },
        { label: "投运状态", fields: ["status"], type: "select", options: ["在用", "检修", "退运"] },
        { label: "网元运行状态", fields: ["runState"], type: "select", options: ["运行", "断连"] },
        { label: "同步状态", fields: ["syncState"], type: "select", options: ["已同步", "同步中", "未同步"] }
      ],
      columns: [
        { label: "设备名称", w: 200, cls: "cell-strong", html: function (r) { return esc(r.name); } },
        col("网元标识", "neId", 130, "num"),
        { label: "设备类型", w: 90, html: function (r) { return esc(r.type); } },
        col("所属站点", "site", 180),
        col("所属机房", "room", 110),
        col("所属机柜", "cabinet", 110),
        col("厂商", "vendor", 90),
        col("设备型号", "model", 150),
        col("网管系统", "nms", 170),
        col("管理IP", "ip", 130, "num"),
        numCol("槽位", "slots", 70),
        numCol("板卡数", "cards", 80),
        numCol("端口数", "ports", 80),
        statusCol("同步状态", "syncState", 90),
        statusCol("投运状态", "status", 100)
      ],
      titleOf: function (r) { return r.name; },
      detail: function (r) {
        var shelfAlarm = parseInt(r.neId.replace(/\D/g, ""), 10) % 5 === 2 ? "已屏蔽" : "上报中";
        var devBoards = D.boards.filter(function (b) { return b.device === r.name; });
        var devWarn = devBoards.filter(function (b) { return b.status === "告警"; }).length;
        return [
          ["网元标识", esc(r.neId)],
          ["设备名称", esc(r.name)],
          ["设备类型", esc(r.type)],
          ["友好名称", esc(r.userLabel)],
          ["所属站点", esc(r.site)],
          ["所属机房", esc(r.room)],
          ["所属机柜", esc(r.cabinet)],
          ["厂商", esc(r.vendor)],
          ["设备型号", esc(r.model)],
          ["管理IP", esc(r.ip)],
          ["网管系统", esc(r.nms)],
          ["软件版本", esc(r.ver)],
          ["网元运行状态", tag(r.runState)],
          ["同步状态", tag(r.syncState)],
          ["支持的交叉速率", esc(r.xconnect)],
          ["网元最大传输容量", esc(r.maxCap)],
          ["网元已配置传输容量", esc(r.usedCap)],
          ["网元告警状态", tag(devWarn ? "有告警" : "无告警")],
          ["附加信息", esc(r.extra)],
          ["机框标识（EquipmentHolder）", esc(r.neId + " /shelf=1")],
          ["机框类型", "shelf（机框/子框）"],
          ["机框服务状态", tag("配置匹配正常")],
          ["机框友好名称", esc(r.vendor + " " + r.model + " 主机框")],
          ["机框子架号", "1（单子架）"],
          ["机框可接受设备类型", esc(SHELF_ACCEPT[r.type])],
          ["机框告警上报状态", tag(shelfAlarm)],
          ["槽位数", String(r.slots)],
          ["已插板卡", String(r.cards)],
          ["端口数 / 在用", r.ports + " / " + r.usedPorts],
          ["投运状态", tag(r.status)],
          ["数据来源", "传输网管系统同步"]
        ];
      },
      wideDetail: true,
      /* 详情下方：设备资产图（按机框槽位模拟真实面板，替代链式资源链路） */
      chainRender: function (r) {
        var boards = D.boards.filter(function (b) { return b.device === r.name; });
        var bySlot = {};
        boards.forEach(function (b) { if (!bySlot[b.slot]) bySlot[b.slot] = b; });
        var types = {}, warn = 0;
        boards.forEach(function (b) {
          types[b.kind] = 1;
          if (b.status === "告警") warn++;
        });
        var html = '<div class="rsc-asset"><div class="rsc-asset-title">设备资产图</div>' +
          '<div class="chassis-head"><div class="chassis-summary">槽位占用 <span class="sum-strong">' + boards.length + "/" + r.slots + "</span>" +
          " · 板卡类型 <span class=\"sum-strong\">" + Object.keys(types).length + "</span> 种" +
          " · 告警板卡 <span class=\"sum-strong\">" + warn + "</span> 张" +
          " · 空槽位 <span class=\"sum-strong\">" + (r.slots - boards.length) + "</span> 个</div>" +
          '<div class="chassis-legend"><span class="lg lg-ok"><i class="lg-dot"></i>板卡面板</span>' +
          '<span class="lg lg-warn"><i class="lg-dot"></i>告警板卡</span>' +
          '<span class="lg lg-empty"><i class="lg-dot"></i>空槽位假面板</span></div></div>' +
          '<div class="equip equip-real">' +
          '<span class="equip-ear" aria-hidden="true"><i></i><i></i></span>' +
          '<div class="equip-body">' +
          '<div class="equip-rail"><span class="rail-brand">' + esc(r.vendor + " " + r.model + " · 机框视图") + "</span>" +
          '<span class="rail-meta"><span>槽位 SLOT 1 – SLOT ' + r.slots + '</span><span class="equip-vent" aria-hidden="true"></span></span></div>' +
          '<div class="equip-frame"><span class="equip-grill" aria-hidden="true"></span><div class="equip-slots">';
        for (var i = 1; i <= r.slots; i++) {
          var b = bySlot[i];
          if (b) {
            var isWarn = b.status === "告警";
            html += '<div class="chassis-slot is-card is-clickable' + (isWarn ? " is-warn" : "") +
              '" data-slot="' + i + '" data-device="' + esc(r.name) +
              '" title="SLOT ' + i + " " + esc(b.kind) + " · " + esc(b.spec) + (b.ports ? " · " + b.ports + " 端口" : "") + '（点击查看端口使用情况）">' +
              '<div class="slot-face"><span class="slot-leds"><i class="led' + (isWarn ? " is-alarm" : " is-run") + '"></i></span>' +
              '<span class="slot-label">' + esc(b.kind) + "</span>" +
              '<span class="slot-type">' + esc(b.spec || "—") + "</span>" +
              '<span class="slot-handle"><i></i><i></i></span></div>' +
              '<span class="slot-no">' + i + "</span></div>";
          } else {
            html += '<div class="chassis-slot is-empty is-clickable" data-slot="' + i + '" data-device="' + esc(r.name) +
              '" title="SLOT ' + i + ' 空槽位 · EMPTY（点击查看机槽属性）">' +
              '<div class="slot-face"><span class="slot-screws"><i></i><i></i></span>' +
              '<span class="slot-label">空槽位</span><span class="slot-type">假面板</span></div>' +
              '<span class="slot-no">' + i + "</span></div>";
          }
        }
        return html + "</div><span class=\"equip-grill\" aria-hidden=\"true\"></span></div></div>" +
          '<span class="equip-ear" aria-hidden="true"><i></i><i></i></span></div>' +
          '<div class="rsc-board-panel" id="device-board-panel"><div class="rsc-board-hint">点击机框中的板卡或空槽位：板卡查看端口使用情况，空槽位查看机槽属性；点击端口查看端口详情</div></div>' +
          xcBlockHtml(r) +
          "</div>";
      },
      /* 槽位点击：板卡 → 真实板卡端口明细；空槽位 → 机槽（EMPTY）属性 */
      chainClick: function (e) {
        var tgt = e.target;
        /* 板卡面板里的端口 → 端口详情（与「端口管理」同口径） */
        var portEl = tgt && tgt.closest ? tgt.closest(".rsc-port[data-port]") : null;
        if (portEl) return openPortDetailByName(portEl.getAttribute("data-port"));
        var el = tgt && tgt.closest ? tgt.closest(".chassis-slot.is-clickable[data-slot]") : null;
        var panel = document.getElementById("device-board-panel");
        if (!panel || !el) return;
        var devName = el.getAttribute("data-device");
        var slot = Number(el.getAttribute("data-slot"));
        var token = devName + ":" + slot;
        /* 再次点击同一板卡收起 */
        if (panel.getAttribute("data-token") === token) {
          panel.removeAttribute("data-token");
          panel.innerHTML = '<div class="rsc-board-hint">点击机框中的板卡，可按真实板卡面板查看端口总数与使用情况；点击面板中的端口查看端口详情</div>';
          return;
        }
        var board = null;
        D.boards.forEach(function (b) { if (b.device === devName && b.slot === slot) board = b; });
        if (!board && el.classList.contains("is-empty")) return renderEmptySlotPanel(panel, token, devName, slot);
        if (!board) return;
        var ports = D.ports.filter(function (p) { return p.device === devName && p.slot === slot; });
        var cnt = { "在用": 0, "空闲": 0, "告警": 0 };
        var conns = 0;
        ports.forEach(function (p) { cnt[p.status]++; if (p.conn !== "—") conns++; });
        var total = ports.length;
        var used = cnt["在用"] + cnt["告警"];
        var util = total ? Math.round(used / total * 100) : 0;
        var rate = total ? ports[0].rate : (PORT_RATE[board.spec] || board.spec);
        var ST_CLS = { "在用": "used", "空闲": "idle", "告警": "alarm" };
        var html = '<div class="rsc-board-view">' +
          '<div class="rsc-board-view-head"><span class="rsc-board-view-title">' +
          esc(board.kind + "（" + board.spec + "）") + ' · SLOT ' + slot + ' · 端口使用情况</span>' +
          '<span class="rsc-board-view-sub">端口速率 ' + esc(rate) + "</span></div>" +
          '<div class="chassis-head"><div class="chassis-summary">端口总数 <span class="sum-strong">' + total + "</span>" +
          " · 在用 <span class=\"sum-strong\">" + cnt["在用"] + "</span>" +
          " · 空闲 <span class=\"sum-strong\">" + cnt["空闲"] + "</span>" +
          " · 告警 <span class=\"sum-strong\">" + cnt["告警"] + "</span>" +
          " · 利用率 <span class=\"sum-strong\">" + util + "%</span>" +
          " · 已建物理连接 <span class=\"sum-strong\">" + conns + "</span> 个</div>" +
          '<div class="chassis-legend"><span class="lg lg-port-used"><i class="lg-dot"></i>在用</span>' +
          '<span class="lg lg-port-alarm"><i class="lg-dot"></i>告警</span>' +
          '<span class="lg lg-port-idle"><i class="lg-dot"></i>空闲</span></div></div>' +
          '<div class="rsc-board-face">' +
          '<span class="rsc-board-eject" aria-hidden="true"><i></i></span>' +
          '<div class="rsc-board-main">' +
          '<div class="rsc-board-strip"><span class="rsc-board-mark">' + esc(board.vendor) + " · " + esc(board.kind) + "（" + esc(board.spec) + "）</span>" +
          '<span class="rsc-board-barcode" aria-hidden="true"></span></div>' +
          '<div class="rsc-board-ports">';
        ports.forEach(function (p) {
          html += '<div class="rsc-port is-clickable is-' + (ST_CLS[p.status] || "idle") +
            '" data-port="' + esc(p.name) + '" title="' + esc(p.name) + " · " + esc(p.rate) + " · " + esc(p.status) +
            (p.conn !== "—" ? " · 物理连接 " + esc(p.conn) : "") + '（点击查看端口详情）">' +
            '<span class="rsc-port-latch" aria-hidden="true"></span>' +
            '<span class="rsc-port-cage"><i></i><i></i></span>' +
            '<span class="rsc-port-meta"><span class="rsc-port-led"></span>' +
            '<span class="rsc-port-no">' + p.no + "口</span></span></div>";
        });
        html += "</div></div><span class=\"rsc-board-eject\" aria-hidden=\"true\"><i></i></span></div>" +
          '<div class="rsc-board-subhint">点击面板中的任一端口，查看该端口详情</div></div>';
        panel.setAttribute("data-token", token);
        panel.innerHTML = html;
      },
      form: [
        { label: "设备名称", required: true, placeholder: "如：SDH-01 / OTN-01" },
        { label: "设备类型", type: "select", required: true, options: ["SDH", "OTN"] },
        { label: "所属站点", type: "select", required: true, options: D.siteNames },
        { label: "所属机柜", type: "select", options: D.cabNames },
        { label: "厂商", type: "select", options: D.vendors },
        { label: "设备型号", type: "select", options: D.deviceModels },
        { label: "管理IP", num: true, placeholder: "如：10.180.31.11" }
      ]
    };
  }

  /* ---- 板卡管理（板卡自身属性与端口容量；端口明细在「端口管理」） ---- */
  var boardConfig = {
    key: "board",
    rootId: "board-root",
    title: "板卡",
    data: D.boards,
    metrics: [
      metric("total", "板卡总数", "icon-primary", "card", function (d) { return d.length; }),
      metric("sdh", "SDH板卡", "icon-info", "device", countBy("dtype", "SDH")),
      metric("otn", "OTN板卡", "icon-info", "device", countBy("dtype", "OTN")),
      metric("used", "在用板卡", "icon-success", "check", countBy("status", "在用")),
      metric("spare", "备用板卡", "icon-info", "layers", countBy("status", "备用")),
      metric("warn", "告警板卡", "icon-warning", "warn", countBy("status", "告警")),
      metric("devices", "覆盖设备", "icon-primary", "odf", uniqueBy("device"))
    ],
    filters: [
      { label: "板卡/设备", fields: ["kind", "spec", "device", "name"], type: "text", placeholder: "板卡、规格或设备关键字" },
      { label: "所属站点", fields: ["site"], type: "select", options: D.siteNames },
      { label: "设备类型", fields: ["dtype"], type: "select", options: ["SDH", "OTN"] },
      { label: "板卡类型", fields: ["kind"], type: "select", options: D.boardKinds },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "备用", "告警"] }
    ],
    columns: [
      { label: "板卡名称", w: 150, cls: "cell-strong", html: function (r) { return esc(r.kind); } },
      col("规格型号", "spec", 120),
      col("板卡厂商", "vendor", 90),
      col("所属设备", "device", 190),
      col("设备类型", "dtype", 90),
      col("所属站点", "site", 170),
      col("所属机房", "room", 110),
      col("所属机柜", "cabinet", 110),
      numCol("槽位", "slot", 70),
      numCol("端口数", "ports", 80),
      statusCol("状态", "status", 100),
      statusCol("机盘服务状态", "serviceState", 130),
      col("机盘序列号", "serial", 130)
    ],
    titleOf: function (r) { return r.device + " " + r.name; },
    detail: function (r) {
      return [
        ["板卡名称", esc(r.kind)],
        ["规格型号", esc(r.spec)],
        ["板卡厂商", esc(r.vendor)],
        ["所属设备", esc(r.device)],
        ["设备类型", esc(r.dtype)],
        ["所属站点", esc(r.site)],
        ["所属机房", esc(r.room)],
        ["所属机柜", esc(r.cabinet)],
        ["槽位号", String(r.slot)],
        ["端口容量", r.ports ? r.ports + " 个" : "无端口（非业务板卡）"],
        ["端口占用", r.ports ? "在用 " + r.used + " / 空闲 " + r.idle : "—"],
        ["状态", tag(r.status)],
        ["机盘服务状态", tag(r.serviceState)],
        ["板卡标识", esc(r.cardId)],
        ["网管标识（EMS）", esc(r.ems)],
        ["网元标识（ManagedElement）", esc(r.meId)],
        ["机盘友好名称", esc(r.friendly)],
        ["已安装设备类型", esc(r.installedType)],
        ["期待的设备类型", esc(r.expectType)],
        ["机盘告警上报状态", esc(r.alarmReport)],
        ["机盘序列号", esc(r.serial)],
        ["机盘软件版本", esc(r.swVer)],
        ["机盘硬件版本", esc(r.hwVer)],
        ["机盘提供端口类型", esc(r.portType)],
        ["是否有保护", esc(r.hasProtect)],
        ["保护方式", esc(r.protectMode)],
        ["数据来源", "传输设备网管同步"]
      ];
    },
    chain: function (r) {
      return [
        { label: "所属站点", value: r.site },
        { label: "所属机房", value: r.room },
        { label: "所属机柜", value: r.cabinet },
        { label: r.dtype + "设备", value: r.device },
        { label: "板卡（" + r.slot + "槽）", value: r.kind + " " + r.spec }
      ];
    },
    form: [
      { label: "板卡名称", required: true, placeholder: "如：光接口板（STM-16）" },
      { label: "所属设备", type: "select", required: true, options: D.devices.map(function (d) { return d.name; }) },
      { label: "槽位号", num: true, placeholder: "如：5" },
      { label: "端口数", num: true, placeholder: "如：8" },
      { label: "板卡厂商", type: "select", options: D.vendors }
    ]
  };

  /* ---- 端口管理（板卡派生的物理端口，连接关系与物理连接台账打通） ---- */
  var portConfig = {
    key: "port",
    rootId: "port-root",
    title: "端口",
    data: D.ports,
    metrics: [
      metric("total", "端口总数", "icon-primary", "cable", function (d) { return d.length; }),
      metric("used", "在用端口", "icon-success", "check", countBy("status", "在用")),
      metric("idle", "空闲端口", "icon-info", "layers", countBy("status", "空闲")),
      metric("spare", "备用端口", "icon-info", "device", countBy("status", "备用")),
      metric("warn", "告警端口", "icon-warning", "warn", countBy("status", "告警")),
      metric("linked", "已建物理连接", "icon-info", "link", function (d) {
        return d.filter(function (r) { return r.conn !== "—"; }).length;
      }),
      metric("ratio", "端口利用率", "icon-primary", "gauge", function (d) {
        var u = d.filter(function (r) { return r.status === "在用" || r.status === "告警"; }).length;
        return d.length ? Math.round(u / d.length * 100) + "%" : "0%";
      })
    ],
    filters: [
      { label: "端口/设备", fields: ["name", "device", "board"], type: "text", placeholder: "端口、设备或板卡关键字" },
      { label: "所属站点", fields: ["site"], type: "select", options: D.siteNames },
      { label: "设备类型", fields: ["dtype"], type: "select", options: ["SDH", "OTN"] },
      { label: "端口速率", fields: ["rate"], type: "select", options: D.portRates },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "空闲", "备用", "告警"] }
    ],
    columns: [
      { label: "端口名称", w: 230, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("所属板卡", "board", 170),
      col("端口速率", "rate", 130),
      col("端口方向", "direction", 165),
      col("端口服务状态", "svcState", 200),
      col("所属设备", "device", 190),
      col("设备类型", "dtype", 90),
      col("所属站点", "site", 170),
      col("所属机柜", "cabinet", 110),
      numCol("槽位", "slot", 70),
      { label: "物理连接", w: 110, html: function (r) { return esc(r.conn); } },
      statusCol("状态", "status", 100)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["端口名称", esc(r.name)],
        ["端口序号", "第 " + r.no + " 口"],
        ["端口速率", esc(r.rate)],
        ["端口状态", tag(r.status)],
        ["端口标识", esc(r.portId)],
        ["端口类型", esc(r.ptpType) + "（" + PORT_TPT_LABEL[r.ptpType] + "）"],
        ["端口方向", esc(r.direction) + "（" + PORT_DIR_LABEL[r.direction] + "）"],
        ["端口服务状态", esc(r.svcState) + "（" + PORT_SVC_LABEL[r.svcState] + "）"],
        ["端口友好名称", esc(r.friendly)],
        ["所有者", esc(r.owner)],
        ["入端口业务指示符", esc(r.inSvc)],
        ["出端口业务指示符", esc(r.outSvc)],
        ["端口终结方式", esc(r.term)],
        ["时隙占用", tsGridHtml(r), { full: true }],
        ["传输参数列表", esc(r.txParam)],
        ["保护相关终端点标识", esc(r.protTpp)],
        ["是否边界点", esc(r.boundary)],
        ["端口告警状态", esc(r.alarmState)],
        ["所属板卡", esc(r.board)],
        ["板卡类型", esc(r.boardKind)],
        ["板卡规格", esc(r.boardSpec)],
        ["所属设备", esc(r.device)],
        ["设备类型", esc(r.dtype)],
        ["槽位号", String(r.slot)],
        ["所属站点", esc(r.site)],
        ["所属机房", esc(r.room)],
        ["所属机柜", esc(r.cabinet)],
        ["物理连接", r.conn === "—" ? "—（未登记连接关系）" : esc(r.conn)],
        ["数据来源", "端口占用：传输设备网管同步；连接关系：物理连接台账"]
      ];
    },
    chain: function (r) {
      return [
        { label: "所属站点", value: r.site },
        { label: "所属机房", value: r.room },
        { label: "所属机柜", value: r.cabinet },
        { label: r.dtype + "设备", value: r.device },
        { label: "板卡（" + r.slot + "槽）", value: r.board },
        { label: "端口", value: "第 " + r.no + " 口 · " + r.rate }
      ];
    },
    form: [
      { label: "端口名称", required: true, placeholder: "如：SDH-09-5槽-1口" },
      { label: "所属设备", type: "select", required: true, options: D.devices.map(function (d) { return d.name; }) },
      { label: "槽位号", num: true, placeholder: "如：5" },
      { label: "端口速率", type: "select", options: D.portRates },
      { label: "端口用途", type: "select", options: ["线路端口", "支路端口", "业务端口", "管理端口"] }
    ]
  };

  /* ---- 光缆管理 ---- */
  var cableConfig = {
    key: "cable",
    rootId: "cable-root",
    title: "光缆",
    data: D.cables,
    metrics: [
      metric("total", "光缆总数", "icon-primary", "cable", function (d) { return d.length; }),
      metric("opgw", "OPGW光缆", "icon-info", "cable", countBy("type", "OPGW")),
      metric("adss", "ADSS光缆", "icon-info", "cable", countBy("type", "ADSS")),
      metric("pipe", "管道光缆", "icon-info", "cable", countBy("type", "管道")),
      metric("buried", "直埋光缆", "icon-info", "cable", countBy("type", "直埋")),
      metric("cores", "总芯数", "icon-info", "layers", sumBy("cores")),
      metric("retired", "退运光缆", "icon-warning", "warn", countBy("status", "退运"))
    ],
    filters: [
      { label: "光缆名称", fields: ["name"], type: "text", placeholder: "请输入光缆名称关键字" },
      { label: "光缆类型", fields: ["type"], type: "select", options: D.cableTypes },
      { label: "起点站点", fields: ["from"], type: "select", options: D.siteNames },
      { label: "投运状态", fields: ["status"], type: "select", options: ["在用", "检修中", "退运"] }
    ],
    columns: [
      { label: "光缆名称", w: 170, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("光缆类型", "type", 100),
      col("起点站点", "from", 190),
      col("终点站点", "to", 190),
      numCol("长度(km)", "length", 100),
      numCol("芯数", "cores", 90),
      numCol("光缆段数", "segs", 100),
      statusCol("投运状态", "status", 100)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      var segs = D.segments.filter(function (s) { return s.cable === r.name; });
      return [
        ["光缆名称", esc(r.name)],
        ["光缆类型", esc(r.type)],
        ["起点站点", esc(r.from)],
        ["终点站点", esc(r.to)],
        ["光缆长度", r.length + " km"],
        ["芯数", String(r.cores)],
        ["光缆段数", String(r.segs)],
        ["途经接头盒", String(Math.max(0, r.segs - 1))],
        ["光缆段", segs.map(function (s) { return s.name; }).join("、")],
        ["投运状态", tag(r.status)],
        ["数据来源", "手工录入"]
      ];
    },
    chain: function (r) {
      return D.segments.filter(function (s) { return s.cable === r.name; }).map(function (s) {
        return { label: s.name, value: s.from + " → " + s.to + " · " + s.length + " km · " + s.cores + " 芯" };
      });
    },
    form: [
      { label: "光缆名称", required: true, placeholder: "如：光缆-125#" },
      { label: "光缆类型", type: "select", required: true, options: D.cableTypes },
      { label: "起点站点", type: "select", options: D.siteNames },
      { label: "终点站点", type: "select", options: D.siteNames },
      { label: "芯数", num: true, placeholder: "如：48" }
    ]
  };

  /* ---- 光缆段/纤芯 ---- */
  var segConfig = {
    key: "seg",
    rootId: "seg-root",
    title: "光缆段",
    data: D.segments,
    metrics: [
      metric("total", "光缆段总数", "icon-primary", "cable", function (d) { return d.length; }),
      metric("cores", "纤芯总数", "icon-info", "layers", sumBy("cores")),
      metric("used", "已用纤芯", "icon-success", "check", sumBy("used")),
      metric("idle", "空闲纤芯", "icon-info", "card", sumBy("idle")),
      metric("ratio", "纤芯利用率", "icon-primary", "gauge", ratioOf("used", "cores")),
      metric("repair", "检修段数", "icon-warning", "warn", countBy("status", "检修中"))
    ],
    filters: [
      { label: "光缆段名称", fields: ["name"], type: "text", placeholder: "请输入光缆段名称关键字" },
      { label: "所属光缆", fields: ["cable"], type: "select", options: D.cableNames },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "检修中", "退运"] }
    ],
    columns: [
      { label: "光缆段名称", w: 180, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("所属光缆", "cable", 140),
      col("起点", "from", 190),
      col("终点", "to", 190),
      numCol("段长(km)", "length", 100),
      numCol("纤芯数", "cores", 90),
      numCol("已用纤芯", "used", 90),
      numCol("空闲纤芯", "idle", 90),
      statusCol("状态", "status", 100)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["光缆段名称", esc(r.name)],
        ["所属光缆", esc(r.cable)],
        ["起点", esc(r.from)],
        ["终点", esc(r.to)],
        ["段长", r.length + " km"],
        ["纤芯数", String(r.cores)],
        ["已用纤芯", String(r.used)],
        ["空闲纤芯", String(r.idle)],
        ["纤芯利用率", Math.round(r.used / r.cores * 100) + "%"],
        ["纤芯占用", "1 - " + r.used + " 芯已用，" + (r.used + 1) + " - " + r.cores + " 芯空闲"],
        ["状态", tag(r.status)],
        ["数据来源", "手工录入"]
      ];
    },
    chain: function (r) {
      return [
        { label: "所属光缆", value: r.cable },
        { label: "起点", value: r.from },
        { label: "光缆段", value: r.name + "（" + r.length + " km）" },
        { label: "纤芯", value: r.cores + " 芯 · 已用 " + r.used + " · 空闲 " + r.idle },
        { label: "终点", value: r.to }
      ];
    },
    form: [
      { label: "光缆段名称", required: true, placeholder: "如：光缆-125#-1段" },
      { label: "所属光缆", type: "select", required: true, options: D.cableNames },
      { label: "起点", placeholder: "如：500kV苏州变电站" },
      { label: "终点", placeholder: "如：接头盒 J-11" },
      { label: "纤芯数", num: true, placeholder: "如：48" }
    ]
  };

  /* ---- ODF 配线架 ---- */
  var odfConfig = {
    key: "odf",
    rootId: "odf-root",
    title: "ODF配线架",
    data: D.odfs,
    metrics: [
      metric("total", "ODF总数", "icon-primary", "odf", function (d) { return d.length; }),
      metric("sites", "覆盖站点", "icon-info", "device", uniqueBy("site")),
      metric("capacity", "总容量(芯)", "icon-info", "layers", sumBy("capacity")),
      metric("used", "已用端口", "icon-success", "check", sumBy("used")),
      metric("ratio", "端口利用率", "icon-primary", "gauge", ratioOf("used", "capacity")),
      metric("spare", "备用ODF", "icon-warning", "warn", countBy("status", "备用"))
    ],
    filters: [
      { label: "ODF名称", fields: ["name"], type: "text", placeholder: "请输入ODF名称关键字" },
      { label: "所属站点", fields: ["site"], type: "select", options: D.siteNames },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "备用", "退运"] }
    ],
    columns: [
      { label: "ODF名称", w: 200, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("所属站点", "site", 190),
      col("所属机房", "room", 110),
      col("所属机柜", "cabinet", 120),
      numCol("容量(芯)", "capacity", 90),
      numCol("已用端口", "used", 90),
      numCol("熔接盘数", "trays", 90),
      statusCol("状态", "status", 100)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["ODF名称", esc(r.name)],
        ["所属站点", esc(r.site)],
        ["所属机房", esc(r.room)],
        ["所属机柜", esc(r.cabinet)],
        ["容量", r.capacity + " 芯"],
        ["已用端口", String(r.used)],
        ["空闲端口", String(r.capacity - r.used)],
        ["熔接盘数", String(r.trays)],
        ["端口利用率", Math.round(r.used / r.capacity * 100) + "%"],
        ["状态", tag(r.status)],
        ["数据来源", "手工录入"]
      ];
    },
    chain: function (r) {
      return [
        { label: "所属站点", value: r.site },
        { label: "所属机房", value: r.room },
        { label: "所属机柜", value: r.cabinet },
        { label: "ODF配线架", value: r.name + " · " + r.capacity + " 芯" },
        { label: "熔接盘", value: r.trays + " 盘 · 已用 " + r.used + " 端口" }
      ];
    },
    form: [
      { label: "ODF名称", required: true, placeholder: "如：500kV苏州变电站 ODF-01" },
      { label: "所属站点", type: "select", required: true, options: D.siteNames },
      { label: "所属机柜", type: "select", options: D.cabNames },
      { label: "容量(芯)", num: true, placeholder: "如：96" }
    ]
  };

  /* 端口下拉选项：按所选设备从端口台账联动展开（如 5槽-1口 · STM-16 (2.5G)（在用）） */
  function portOptions(devName) {
    return (D.portsByDevice[devName] || []).map(function (p) {
      return { value: p.name, label: p.slot + "槽-" + p.no + "口 · " + p.rate + "（" + p.status + "）" };
    });
  }

  /* ---- 物理连接（端口 - 光纤成端 - 光缆段/纤芯 - 光纤成端 - 端口） ---- */

  /* 纤芯选项：仅可选所属光缆段内的纤芯，括号内为纤芯占用状态（新增表单与关联光缆共用） */
  function coreOptionsOf(segName) {
    var s = D.segmentByName[segName];
    if (!s) return [];
    var out = [];
    for (var i = 1; i <= s.cores; i++) {
      out.push({ value: i + "芯", label: i + "芯" + (i <= s.used ? "（已用）" : "（空闲）") });
    }
    return out;
  }

  var linkConfig = {
    key: "link",
    rootId: "link-root",
    wideDetail: true,
    title: "物理连接",
    data: D.links,
    metrics: [
      metric("total", "物理连接总数", "icon-primary", "link", function (d) { return d.length; }),
      metric("running", "在用", "icon-success", "check", countBy("status", "在用")),
      metric("alarm", "告警", "icon-warning", "warn", countBy("status", "告警")),
      metric("repair", "检修中", "icon-warning", "warn", countBy("status", "检修中")),
      metric("ports", "占用端口", "icon-info", "cable", function (d) { return d.length * 2; }),
      metric("cores", "占用纤芯", "icon-info", "route", function (d) { return d.length * 2; }),
      metric("cables", "涉及光缆段", "icon-info", "layers", uniqueBy("seg"))
    ],
    filters: [
      { label: "电路名称", fields: ["name"], type: "text", placeholder: "请输入电路名称关键字" },
      { label: "A端设备端口", fields: ["aPort", "zPort"], type: "text", placeholder: "设备端口关键字" },
      { label: "光缆段", fields: ["seg"], type: "select", options: D.segmentNames },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "告警", "检修中"] }
    ],
    columns: [
      { label: "电路名称", w: 110, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("拓扑连接标识", "topoId", 110),
      col("拓扑连接方向", "direction", 160),
      col("A端设备端口", "aPort", 200),
      col("A端成端", "aOdf", 180),
      col("光缆段", "seg", 170),
      col("A端纤芯", "core", 90),
      col("Z端纤芯", "zCore", 90),
      col("Z端成端", "zOdf", 180),
      col("Z端设备端口", "zPort", 200),
      statusCol("状态", "status", 100)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["电路名称", esc(r.name)],
        ["拓扑连接标识", esc(r.topoId)],
        ["拓扑连接方向", esc(r.direction)],
        ["拓扑连接友好名称", esc(r.friendly)],
        ["所有者", esc(r.owner)],
        ["起始端口标识", esc(r.startId)],
        ["终止端口标识", esc(r.endId)],
        /* 拓扑连接速率：两端端口速率同源派生，一致取该速率，不一致并列展示 */
        ["拓扑连接速率", r.aRate === r.zRate ? esc(r.aRate) : esc(r.aRate + " / " + r.zRate)],
        ["拓扑连接附加信息", esc(r.topoExtra)],
        ["A端设备端口", esc(r.aPort)],
        ["A端端口速率", esc(r.aRate)],
        ["A端ODF成端", esc(r.aOdf)],
        ["所属光缆", esc(r.cable)],
        ["光缆段", esc(r.seg)],
        ["A端纤芯", esc(r.core)],
        ["Z端纤芯", esc(r.zCore)],
        ["Z端ODF成端", esc(r.zOdf)],
        ["Z端设备端口", esc(r.zPort)],
        ["Z端端口速率", esc(r.zRate)],
        ["状态", tag(r.status)],
        ["连接方式", "物理连接：端口 - 光缆段纤芯 - 端口（一发一收，双纤芯）"]
      ];
    },
    /* 全链路路径：模拟真实场景拓扑 —— 两端设备面板（板卡+端口）+ 中间光缆（占用双纤芯）+ 连线 */
    chainRender: function (r) {
      var pa = D.portByName[r.aPort];
      var pz = D.portByName[r.zPort];
      var seg = D.segmentByName[r.seg];
      function devOf(name) {
        var hit = null;
        D.devices.forEach(function (dv) { if (dv.name === name) hit = dv; });
        return hit;
      }
      var devA = pa ? devOf(pa.device) : null;
      var devZ = pz ? devOf(pz.device) : null;
      function devPanel(dev, hitPort, side) {
        if (!dev) return '<div class="rsc-topo-dev"><div class="rsc-topo-dev-head"><span class="rsc-topo-dev-name">—</span></div></div>';
        var boards = D.boards.filter(function (b) { return b.device === dev.name; })
          .sort(function (x, y) { return x.slot - y.slot; });
        var rows = boards.map(function (b) {
          var ports = (D.portsByDevice[dev.name] || []).filter(function (p) { return p.slot === b.slot; });
          var cells;
          if (!ports.length) {
            cells = '<span class="rsc-topo-noport">无端口</span>';
          } else {
            cells = ports.map(function (p) {
              var info = esc(p.name) + " · " + esc(p.rate) + " · " + esc(p.status);
              if (p.name !== hitPort) {
                return '<i class="rsc-topo-port" data-port="' + esc(p.name) + '" title="' + info + '">' + p.no + "</i>";
              }
              /* 占用端口拆分为 发（TX）/ 收（RX）两个小孔 */
              return '<span class="rsc-topo-port is-hit is-' + side + '" data-port="' + esc(p.name) +
                '" title="' + info + '（一发一收）">' +
                '<i class="rsc-topo-hole is-tx is-' + side + '" title="' + esc(p.name) + " · 发（TX）· " + esc(p.rate) + '">发</i>' +
                '<i class="rsc-topo-hole is-rx is-' + side + '" title="' + esc(p.name) + " · 收（RX）· " + esc(p.rate) + '">收</i></span>';
            }).join("");
          }
          return '<div class="rsc-topo-board"><span class="rsc-topo-slot">' + b.slot + "槽</span>" +
            '<span class="rsc-topo-bname" title="' + esc(b.kind + "（" + b.spec + "）") + '">' + esc(b.kind) + "</span>" +
            '<span class="rsc-topo-ports">' + cells + "</span></div>";
        }).join("");
        return '<div class="rsc-topo-dev" data-side="' + side + '"><div class="rsc-topo-dev-head">' +
          '<span class="rsc-topo-dev-name">' + esc(dev.name) + "</span>" +
          '<span class="rsc-topo-dev-sub">' + esc(dev.site + " · " + dev.room) + "</span></div>" +
          '<div class="rsc-topo-dev-body">' + rows + "</div></div>";
      }
      var coreA = parseInt(r.core, 10);
      var coreZ = parseInt(r.zCore, 10);
      var coreRows = "";
      if (seg) {
        for (var g = 1; g <= seg.cores; g += 12) {
          var gEnd = Math.min(g + 11, seg.cores);
          var cells = "";
          for (var c = g; c <= gEnd; c++) {
            var hitA = c === coreA, hitZ = c === coreZ;
            cells += '<i class="rsc-topo-core' + (hitA ? " is-hit is-a" : hitZ ? " is-hit is-z" : "") +
              '" data-core="' + c + '" title="' + c + "芯" + (hitA || hitZ ? " · 本电路占用" : "") + '">' + c + "</i>";
          }
          coreRows += '<div class="rsc-core-row"><span class="core-glabel">' + g + "-" + gEnd +
            '</span><span class="core-cells">' + cells + "</span></div>";
        }
      }
      return '<div class="rsc-topo" id="link-topo">' +
        '<div class="rsc-topo-head"><span class="rsc-topo-title">全链路路径（A端设备端口 — 光缆段双纤芯 — Z端设备端口）</span>' +
        '<span class="rsc-topo-legend"><span class="lg"><i class="lg-chip is-hit"></i>本电路占用端口/纤芯</span>' +
        '<span class="lg"><i class="lg-hole is-tx is-a"></i>发（TX）</span>' +
        '<span class="lg"><i class="lg-hole is-rx is-a"></i>收（RX）</span>' +
        '<span class="lg"><i class="lg-chip"></i>其余端口/纤芯</span>' +
        '<span class="lg"><i class="lg-wire is-fwd"></i>去程 A发→Z收</span>' +
        '<span class="lg"><i class="lg-wire is-ret"></i>回程 Z发→A收</span></span></div>' +
        '<div class="rsc-topo-stage">' +
        devPanel(devA, r.aPort, "a") +
        '<div class="rsc-topo-cable"><div class="rsc-topo-cable-head"><span class="rsc-topo-cable-name">' + esc(r.seg) + "</span>" +
        '<span class="rsc-topo-cable-sub">' + esc(r.cable + (seg ? " · " + seg.cores + "芯 · 已用 " + seg.used : "")) + "</span></div>" +
        '<div class="rsc-topo-cores">' + coreRows + "</div></div>" +
        devPanel(devZ, r.zPort, "z") +
        '<svg class="rsc-topo-svg" aria-hidden="true"></svg>' +
        "</div></div>";
    },
    /* 布局完成后绘制 绿色连线：A端端口 → A端纤芯，Z端纤芯 → Z端端口 */
    chainAfter: function () {
      setTimeout(function () {
        var root = document.getElementById("link-topo");
        if (!root) return;
        var stage = root.querySelector(".rsc-topo-stage");
        var svg = root.querySelector(".rsc-topo-svg");
        if (!stage || !svg) return;
        var base = stage.getBoundingClientRect();
        var scale = base.width && stage.offsetWidth ? base.width / stage.offsetWidth : 1;
        var W = stage.offsetWidth, H = stage.offsetHeight;
        svg.setAttribute("width", W);
        svg.setAttribute("height", H);
        svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        /* 箭头 marker：去程绿 / 回程蓝 */
        var NS = "http://www.w3.org/2000/svg";
        var defs = document.createElementNS(NS, "defs");
        [["topo-arr-fwd", "#21A567"], ["topo-arr-ret", "#1677FF"]].forEach(function (m) {
          var mk = document.createElementNS(NS, "marker");
          mk.setAttribute("id", m[0]);
          mk.setAttribute("viewBox", "0 0 10 10");
          mk.setAttribute("refX", "8");
          mk.setAttribute("refY", "5");
          mk.setAttribute("markerWidth", "5");
          mk.setAttribute("markerHeight", "5");
          mk.setAttribute("orient", "auto");
          var arr = document.createElementNS(NS, "path");
          arr.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
          arr.setAttribute("fill", m[1]);
          mk.appendChild(arr);
          defs.appendChild(mk);
        });
        svg.appendChild(defs);
        function rel(el) {
          var b = el.getBoundingClientRect();
          return {
            l: (b.left - base.left) / scale,
            r: (b.right - base.left) / scale,
            cy: (b.top - base.top) / scale + b.height / (2 * scale)
          };
        }
        function draw(fromEl, toEl, cls) {
          if (!fromEl || !toEl) return;
          var f = rel(fromEl), t = rel(toEl);
          var x1, x2;
          if (f.r <= t.l) { x1 = f.r; x2 = t.l; }
          else if (f.l >= t.r) { x1 = f.l; x2 = t.r; }
          else { x1 = (f.l + f.r) / 2; x2 = (t.l + t.r) / 2; }
          var y1 = f.cy, y2 = t.cy;
          var dir = x2 >= x1 ? 1 : -1;
          var dx = Math.max(24, Math.abs(x2 - x1) / 2);
          var path = document.createElementNS(NS, "path");
          path.setAttribute("d", "M " + x1 + " " + y1 + " C " + (x1 + dx * dir) + " " + y1 + ", " + (x2 - dx * dir) + " " + y2 + ", " + x2 + " " + y2);
          path.setAttribute("class", "rsc-topo-line " + cls);
          path.setAttribute("marker-end", "url(#" + (cls === "is-fwd" ? "topo-arr-fwd" : "topo-arr-ret") + ")");
          svg.appendChild(path);
        }
        /* 收发回路：去程（绿）A发 → A端纤芯 → Z收；回程（蓝）Z发 → Z端纤芯 → A收 */
        draw(root.querySelector(".rsc-topo-hole.is-tx.is-a"), root.querySelector(".rsc-topo-core.is-hit.is-a"), "is-fwd");
        draw(root.querySelector(".rsc-topo-core.is-hit.is-a"), root.querySelector(".rsc-topo-hole.is-rx.is-z"), "is-fwd");
        draw(root.querySelector(".rsc-topo-hole.is-tx.is-z"), root.querySelector(".rsc-topo-core.is-hit.is-z"), "is-ret");
        draw(root.querySelector(".rsc-topo-core.is-hit.is-z"), root.querySelector(".rsc-topo-hole.is-rx.is-a"), "is-ret");
      }, 60);
    },
    form: [
      { label: "电路名称", required: true, placeholder: "如：光路-217" },
      { label: "A端设备", name: "aDev", type: "select", required: true,
        options: D.devices.map(function (d) { return d.name; }) },
      { label: "A端设备端口", name: "aPort", type: "select", required: true, dependsOn: "aDev",
        help: "端口取自端口台账，括号内为端口速率与占用状态",
        optionsOf: function (devName) { return portOptions(devName); } },
      { label: "Z端设备", name: "zDev", type: "select", required: true,
        options: D.devices.map(function (d) { return d.name; }) },
      { label: "Z端设备端口", name: "zPort", type: "select", required: true, dependsOn: "zDev",
        help: "端口取自端口台账，括号内为端口速率与占用状态",
        optionsOf: function (devName) { return portOptions(devName); } },
      { label: "A端ODF成端", placeholder: "如：500kV苏州变电站 ODF-01-5芯成端" },
      { label: "光缆段", name: "seg", type: "select", required: true, options: D.segmentNames,
        help: "选择承载该电路的光缆段，纤芯选项随光缆段联动" },
      { label: "A端纤芯", name: "core", type: "select", required: true, dependsOn: "seg",
        help: "一发一收：A端收发占用光缆段内一根纤芯",
        optionsOf: function (segName) { return coreOptionsOf(segName); } },
      { label: "Z端纤芯", name: "zCore", type: "select", required: true, dependsOn: "seg",
        help: "Z端回传占用另一根纤芯，需与A端纤芯不同",
        optionsOf: function (segName) { return coreOptionsOf(segName); } },
      { label: "Z端ODF成端", placeholder: "如：500kV东吴变电站 ODF-02-7芯成端" }
    ],
    /* 行级操作：操作列「关联光缆」→ 打开动作弹窗，重新选择光缆段与 A/Z 端两根纤芯 */
    rowActions: [
      {
        act: "cable",
        label: "关联光缆",
        current: function (row) {
          return "当前关联：光缆段 " + esc(row.seg) + " · A端纤芯 " + esc(row.core) + " · Z端纤芯 " + esc(row.zCore);
        },
        form: [
          { label: "光缆段", name: "seg", type: "select", required: true, options: D.segmentNames,
            help: "重新选择承载该电路的光缆段，纤芯选项随光缆段联动" },
          { label: "A端纤芯", name: "core", type: "select", required: true, dependsOn: "seg",
            help: "一发一收：A端收发占用光缆段内一根纤芯",
            optionsOf: function (segName) { return coreOptionsOf(segName); } },
          { label: "Z端纤芯", name: "zCore", type: "select", required: true, dependsOn: "seg",
            help: "Z端回传占用另一根纤芯，需与A端纤芯不同",
            optionsOf: function (segName) { return coreOptionsOf(segName); } }
        ],
        validate: function (row, v) {
          if (v.core === v.zCore) return "A端与Z端纤芯不能相同，请选择两根不同的纤芯";
          return "";
        },
        apply: function (row, v) {
          var s = D.segmentByName[v.seg];
          row.seg = v.seg;
          row.cable = s ? s.cable : row.cable;
          row.core = v.core;
          row.zCore = v.zCore;
          return row.name + " 已关联光缆「" + v.seg + "」（A端纤芯 " + v.core + " / Z端纤芯 " + v.zCore + "）";
        }
      }
    ]
  };

  /* ---- 子网台账（传输业务管理页 · 上半区） ---- */
  var subnetConfig = {
    key: "subnet",
    rootId: "subnet-root",
    title: "子网",
    data: SUBNETS,
    metrics: [
      metric("total", "子网总数", "icon-primary", "device", function (d) { return d.length; }),
      metric("msp", "复用段环", "icon-info", "layers", countBy("type", "复用段环（MSP）")),
      metric("sncp", "通道保护环", "icon-info", "link", countBy("type", "通道保护环（SNCP）")),
      metric("olp", "OLP 保护", "icon-info", "link", countBy("type", "OLP 1+1 线路保护")),
      metric("chain", "无保护链形", "icon-warning", "warn", countBy("type", "链形（无保护）")),
      metric("running", "在用", "icon-success", "check", countBy("status", "在用")),
      metric("plan", "规划中", "icon-warning", "warn", countBy("status", "规划中"))
    ],
    filters: [
      { label: "子网名称", fields: ["name"], type: "text", placeholder: "请输入子网名称关键字" },
      { label: "子网类型", fields: ["type"], type: "select", options: SUBNET_TYPES },
      { label: "成员网元", fields: ["members"], type: "text", placeholder: "请输入网元名称" },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "规划中"] }
    ],
    columns: [
      { label: "子网名称", w: 260, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("子网标识", "id", 90, "num"),
      col("子网类型", "type", 180),
      col("线路速率", "rate", 130),
      numCol("成员网元", "memberCount", 90),
      { label: "覆盖站点", w: 220, html: function (r) { return esc(r.sites.join("、")); } },
      col("所有者", "owner", 150),
      statusCol("状态", "status", 90)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["子网标识", esc(r.id)],
        ["子网名称", esc(r.name)],
        ["子网类型", esc(r.type)],
        ["线路速率", esc(r.rate)],
        ["成员网元", esc(r.members.join("、"))],
        ["覆盖站点", esc(r.sites.join("、"))],
        ["所有者", esc(r.owner)],
        ["状态", tag(r.status)],
        ["附加信息", esc(r.extra)],
        ["数据来源", "CORBA 北向子网信息，经传输网管系统同步"]
      ];
    },
    form: [
      { label: "子网名称", required: true, placeholder: "如：沈阳—铁岭 复用段环" },
      { label: "子网类型", type: "select", required: true, options: SUBNET_TYPES },
      { label: "线路速率", type: "select", options: SUBNET_RATES },
      { label: "成员网元", placeholder: "多个网元以、分隔" },
      { label: "所有者", type: "select", options: SUBNET_OWNERS }
    ]
  };

  /* ---- 子网连接 / 业务电路（传输业务管理页 · 下半区） ---- */
  var serviceConfig = {
    key: "service",
    rootId: "service-root",
    title: "传输业务",
    wideDetail: true,
    data: SUBNET_LINKS,
    metrics: [
      metric("total", "业务总数", "icon-primary", "link", function (d) { return d.length; }),
      metric("running", "在用", "icon-success", "check", countBy("status", "在用")),
      metric("opening", "开通中", "icon-warning", "warn", countBy("status", "开通中")),
      metric("closed", "停闭", "icon-info", "layers", countBy("status", "停闭")),
      metric("subnets", "承载子网", "icon-info", "device", uniqueBy("subnet")),
      metric("2M", "2M 业务", "icon-primary", "cable", countBy("rate", "VC-12 (2M)"))
    ],
    filters: [
      { label: "业务名称", fields: ["name", "id"], type: "text", placeholder: "业务名称或标识关键字" },
      { label: "所属子网", fields: ["subnet"], type: "select", options: SUBNET_NAMES },
      { label: "业务速率", fields: ["rate"], type: "select", options: BIZ_RATES },
      { label: "状态", fields: ["status"], type: "select", options: ["在用", "开通中", "停闭"] }
    ],
    columns: [
      { label: "业务名称", w: 280, cls: "cell-strong", html: function (r) { return esc(r.name); } },
      col("业务标识", "id", 90, "num"),
      col("所属子网", "subnet", 240),
      col("A端（端口 · 时隙）", "aEnd", 260),
      col("Z端（端口 · 时隙）", "zEnd", 260),
      col("业务速率", "rate", 120),
      col("所有者", "owner", 140),
      statusCol("状态", "status", 90)
    ],
    titleOf: function (r) { return r.name; },
    detail: function (r) {
      return [
        ["业务标识", esc(r.id)],
        ["业务名称", esc(r.name)],
        ["所属子网", esc(r.subnet)],
        ["子网类型", esc(r.subnetType)],
        ["业务速率", esc(r.rate)],
        ["连接方向", "双向（一发一收）"],
        ["A端端口", esc(r.aEnd)],
        ["A端端口标识", esc(r.aPortId)],
        ["Z端端口", esc(r.zEnd)],
        ["Z端端口标识", esc(r.zPortId)],
        ["所有者", esc(r.owner)],
        ["状态", tag(r.status)],
        ["附加信息", esc(r.extra)],
        ["数据来源", "CORBA 北向子网连接信息，经传输网管系统同步"]
      ];
    },
    /* 子网连接路由：沿途网元按子网成员顺序串联，两端落到端口时隙 */
    chainRender: function (r) {
      var nodes = r.route.map(function (name, i) {
        var head = i === 0 ? "A端 " : (i === r.route.length - 1 ? "Z端 " : "");
        return { label: head + name, value: i === 0 ? r.aEnd : (i === r.route.length - 1 ? r.zEnd : "转接网元") };
      });
      return chainHtml("子网连接路由（A端 → Z端，沿途网元）", nodes);
    },
    form: [
      { label: "业务名称", required: true, placeholder: "如：省调—沈阳变 保护信息业务" },
      { label: "所属子网", type: "select", required: true, options: SUBNET_NAMES },
      { label: "A端网元", type: "select", required: true, options: D.devices.map(function (d) { return d.name; }) },
      { label: "Z端网元", type: "select", required: true, options: D.devices.map(function (d) { return d.name; }) },
      { label: "业务速率", type: "select", options: BIZ_RATES }
    ]
  };

  R.configs = {
    device: function () { return deviceConfig(); },
    board: function () { return boardConfig; },
    port: function () { return portConfig; },
    cable: function () { return cableConfig; },
    seg: function () { return segConfig; },
    odf: function () { return odfConfig; },
    link: function () { return linkConfig; },
    subnet: function () { return subnetConfig; },
    service: function () { return serviceConfig; }
  };
})();
