/* 资源管理的传输设备画像数据，仅供本功能使用。 */
(function () {
  "use strict";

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

  var NMS_SYSTEMS = window.ResourceManagementNms;
  var NMS_PRIMARY = NMS_SYSTEMS.filter(function (system) { return !system.name.includes("备用"); });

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

  window.ResourceTransmissionInventory = Object.freeze({
    devices: DEVICES,
    boards: BOARDS,
    boardKinds: [...new Set(BOARD_LIB.SDH.concat(BOARD_LIB.OTN).map(function (board) { return board[0]; }))],
    portByName: PORT_BY_NAME,
    portsByDevice: PORTS_BY_DEVICE,
    links: LINKS,
    xconns: XCONNS,
    subnets: SUBNETS,
    subnetLinks: SUBNET_LINKS,
    segmentByName: SEG_BY_NAME,
    nmsSystems: NMS_SYSTEMS
  });
}());
