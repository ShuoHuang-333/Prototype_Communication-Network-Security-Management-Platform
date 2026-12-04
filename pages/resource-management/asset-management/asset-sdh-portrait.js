/* 资产管理中的 SDH 设备画像。 */

(function () {
"use strict";
var currentDevice, rack, assessment;

function mountSdhPortrait() {
/* ============================================================
   机架机盘与端口数据（概览·资源空间图 与 资产模型·设备资产图 共用同一份数据）
   口径：机架1 共 28 机槽（子框1 槽1–14 / 子框2 槽1–14 —— 每个子框内的槽位号独立编号，
        与北向 EquipmentHolder 路径 /rack=1/shelf=n/slot=m 的两级结构一致），21 张机盘 · 7 空槽；
   板卡端口容量按板卡规格给出 —— 一个机盘实际配置的外置端口个数（PTP）：
     SCC 主控板 2（Qx 管理口主/备）、OL64 线路板 4、OL16 线路板 4、SL1O 光接口板 8、
     SL1Q 电接口板 4、EPE1 以太网板 8、STG 时钟板 2；XCS 交叉板、PWR 电源板无外置端口；
   端口合计 102 个 PTP —— 在用 17（光口 8 + 以太口 6 + 网管口 2 + 时钟口 1）、空闲 85；按端口服务状态（serviceState）标定，仅分在用 / 空闲两态；
   时隙按 VC-4 粒度：8 条在用光口由 64 条交叉连接（getAllCCs）派生占用 128 个 VC-4。
   ============================================================ */
rack = (function () {
  "use strict";
  /* ===== 共享：端口北向属性 / 端口容量 / 板卡工厂 / 时隙与交叉连接派生 =====
     SDH 与 OTN 机型共用同一套派生逻辑；演示网元（辽阳220kV变-SDH-01）与
     传输设备台账行（currentDevice）走各自 build 分支，返回同构对象。 */
  var PS = {
    SCC:  { kind: "网管口", rate: "Qx 管理口（10/100M）",      type: "PTP_TYPE_ETHERNET", term: "管理终接", tx: "全双工 / 自适应协商", tsCap: 0 },
    OL64: { kind: "光口",   rate: "STM-64 (10G)",              type: "PTP_TYPE_SDH",      term: "线路终接", tx: "波长 1550nm",         tsCap: 64 },
    OL16: { kind: "光口",   rate: "STM-16 (2.5G)",             type: "PTP_TYPE_SDH",      term: "线路终接", tx: "波长 1550nm",         tsCap: 16 },
    SL1O: { kind: "光口",   rate: "STM-1 (155M)",              type: "PTP_TYPE_SDH",      term: "线路终接", tx: "波长 1310nm",         tsCap: 1 },
    SL1Q: { kind: "电口",   rate: "STM-1 (155M) 电接口",       type: "PTP_TYPE_SDH",      term: "线路终接", tx: "75Ω 同轴电缆",        tsCap: 1 },
    EPE1: { kind: "以太口", rate: "GE (1G)",                   type: "PTP_TYPE_ETHERNET", term: "支路终接", tx: "全双工 / 自适应协商", tsCap: 0 },
    STG:  { kind: "时钟口", rate: "2.048MHz / 2Mbit 时钟接口", type: "PTP_TYPE_CLOCK",    term: "时钟终接", tx: "2048kHz 同步时钟",    tsCap: 0 },
    OTU2: { kind: "光口",   rate: "OTU2 (10G)",                type: "PTP_TYPE_OTN",      term: "线路终接", tx: "波长 1550nm",         tsCap: 8 },
    OTS:  { kind: "光口",   rate: "OTU2 (10G)",                type: "PTP_TYPE_OTN",      term: "线路终接", tx: "波长 1550nm",         tsCap: 8 },
    EDFA: { kind: "光口",   rate: "光放大 EDFA",               type: "PTP_TYPE_OTN",      term: "光放终接", tx: "增益 18dB / 泵浦正常", tsCap: 0 },
    OSC:  { kind: "光口",   rate: "光监控 OSC",                type: "PTP_TYPE_OTN",      term: "监控终接", tx: "1510nm 监控波长",     tsCap: 0 },
    /* ZXMP S385 真实单板端口属性 */
    NCP:   { kind: "网管口", rate: "Qx 管理口（10/100M）",      type: "PTP_TYPE_ETHERNET", term: "管理终接", tx: "全双工 / 自适应协商", tsCap: 0 },
    CSA:   { kind: "时钟口", rate: "交叉时钟合一（1+1 保护）",  type: "PTP_TYPE_CLOCK",    term: "交叉时钟终接", tx: "2048kHz 同步时钟", tsCap: 0 },
    CSB:   { kind: "时钟口", rate: "交叉时钟合一（1+1 保护）",  type: "PTP_TYPE_CLOCK",    term: "交叉时钟终接", tx: "2048kHz 同步时钟", tsCap: 0 },
    OW:    { kind: "公务口", rate: "公务电话（E1）",            type: "PTP_TYPE_SDH",      term: "公务终接", tx: "75Ω 同轴电缆",      tsCap: 0 },
    EPE1C: { kind: "电口",   rate: "E1 (2.048M)",               type: "PTP_TYPE_SDH",      term: "支路终接", tx: "75Ω/120Ω 自适应",  tsCap: 1 },
    TGE2B: { kind: "以太口", rate: "GE (1G)",                   type: "PTP_TYPE_ETHERNET", term: "支路终接", tx: "全双工 / 自适应协商", tsCap: 0 },
    OL4:   { kind: "光口",   rate: "STM-4 (622M)",              type: "PTP_TYPE_SDH",      term: "线路终接", tx: "波长 1310nm",       tsCap: 4 },
    OL1:   { kind: "光口",   rate: "STM-1 (155M)",              type: "PTP_TYPE_SDH",      term: "线路终接", tx: "波长 1310nm",       tsCap: 1 }
  };
  var CAP = { SCC: 2, XCS: 0, OL64: 4, OL16: 4, SL1O: 8, SL1Q: 4, EPE1: 8, STG: 2, PWR: 0, OTU2: 4, OTS: 4, EDFA: 2, OSC: 2,
    NCP: 2, CSA: 0, CSB: 0, OW: 1, EPE1C: 8, TGE2B: 4, OL4: 4, OL1: 2 };

  /* 生成一张机盘：cap 个端口按 [在用口号] 定状态，其余为空闲（端口只有 在用/空闲 两态）；
     o.m = { 口号: { alarms, peer, peerPort, tx, boundary } } 给出该端口的连接与光功率；
     o.cap 覆盖默认端口容量（OTN 板卡容量取引擎台账，与 CAP 表可能不同） */
  function card(n, spec, used, o) {
    o = o || {};
    var ps = PS[n], cap = o.cap != null ? o.cap : CAP[n], m = o.m || {}, ports = [];
    for (var i = 1; i <= cap; i++) {
      var st = used.indexOf(i) >= 0 ? "在用" : "空闲";
      var mm = m[i] || {};
      ports.push({
        no: i, kind: ps.kind, rate: ps.rate, status: st,
        alarms: mm.alarms || [], peer: mm.peer || null, peerPort: mm.peerPort || null,
        eng: mm.eng || null, zBoard: mm.zBoard || null,
        tsCap: ps.tsCap, tsUsed: 0, tsList: [], vc12Used: 0,
        type: ps.type, term: (st === "空闲" ? "未终接" : ps.term),
        tx: mm.tx || (st === "空闲" ? "—（未配置交叉连接，端口空闲）" : ps.tx),
        boundary: !!mm.boundary
      });
    }
    return { n: n, spec: spec, real: o.real || n, ports: ports, dref: o.dref || "", ver: o.ver || "V4.02.20", alarms: o.alarms || [] };
  }

  function portName(b, slot, p) { return b.n + "-" + slot + "-" + p.no; }

  /* 端口索引：端口名（板卡-槽位-口号，槽位为子框内独立编号）→ 端口对象；
     另建「子框/槽位/口号」三元组索引 —— 该三元组才是北向 PTP 的唯一标识 */
  function indexPorts(shelves) {
    var BYNAME = {}, BYKEY = {};
    shelves.forEach(function (sh) {
      sh.boards.forEach(function (b, i) {
        if (!b) return;
        b.ports.forEach(function (p) {
          p.slot = i + 1;
          p.shelf = sh.no;
          p.name = portName(b, p.slot, p);
          BYNAME[p.name] = p;
          BYKEY[sh.no + "/" + p.slot + "/" + p.no] = p;
        });
      });
    });
    return { byName: BYNAME, byKey: BYKEY };
  }

  /* 交叉连接派生：XC_EDGES = [本端端口名, 对端端口名, VC-4 条数]；
     各端口按容量把将占用的时隙号均匀铺开（离散、可复算），再按交叉连接顺序逐个分配；
     每个 VC-4 内再给出 2M（VC-12）时隙占用（容量 63） */
  function allocXc(shelves, XC_EDGES, BYNAME) {
    var degree = {}, order = {}, cursor = {};
    XC_EDGES.forEach(function (e) {
      degree[e[0]] = (degree[e[0]] || 0) + e[2];
      degree[e[1]] = (degree[e[1]] || 0) + e[2];
    });
    Object.keys(degree).forEach(function (nm) {
      var cap = BYNAME[nm].tsCap, d = degree[nm], seen = {}, arr = [];
      for (var k = 0; k < d; k++) {
        var v = Math.round(k * (cap - 1) / (d > 1 ? d - 1 : 1)) + 1;
        while (seen[v]) v = (v % cap) + 1;
        seen[v] = 1; arr.push(v);
      }
      order[nm] = arr; cursor[nm] = 0;
    });
    function vc12Of(ts, no, nm) {
      var k = 12 + ((ts * 7 + no * 3 + nm.length * 5) % 13), seen = {}, arr = [];
      for (var i = 0; i < k; i++) {
        var v = Math.round(i * 62 / (k - 1)) + 1;
        while (seen[v]) v = (v % 63) + 1;
        seen[v] = 1; arr.push(v);
      }
      return arr;
    }
    var XCS = [];
    XC_EDGES.forEach(function (e) {
      for (var k = 0; k < e[2]; k++) {
        XCS.push({ id: "XC-" + (5001 + XCS.length), type: "VC-4 交叉", dir: "双向（一发一收）", state: "在用",
          aPort: e[0], aTs: order[e[0]][cursor[e[0]]++], zPort: e[1], zTs: order[e[1]][cursor[e[1]]++] });
      }
    });
    XCS.forEach(function (x) {
      [[x.aPort, x.aTs, x.zPort, x.zTs], [x.zPort, x.zTs, x.aPort, x.aTs]].forEach(function (side) {
        var p = BYNAME[side[0]]; if (!p) return;
        p.tsList.push({ ts: side[1], xc: x.id, peer: side[2], peerTs: side[3], vc12: vc12Of(side[1], p.no, side[0]) });
      });
    });
    Object.keys(BYNAME).forEach(function (nm) {
      var p = BYNAME[nm];
      p.tsList.sort(function (a, b) { return a.ts - b.ts; });
      p.tsUsed = p.tsList.length;
      p.vc12Used = p.tsList.reduce(function (s, t) { return s + t.vc12.length; }, 0);
    });
    return XCS;
  }

  /* 汇总口径：端口 / 在用 / 空闲 / 链路 / 时隙 / 交叉连接 */
  function calcStat(shelves, XCS) {
    var t = { ports: 0, used: 0, spare: 0, idle: 0, links: 0, optCap: 0, tsUsed: 0, vc12Used: 0,
      xc: XCS.length, byKind: {}, kindUsed: {} };
    shelves.forEach(function (sh) { sh.boards.forEach(function (b) {
      if (!b) return;
      b.ports.forEach(function (p) {
        t.ports++;
        if (p.status === "在用") t.used++; else t.idle++;
        t.byKind[p.kind] = (t.byKind[p.kind] || 0) + 1;
        if (p.status === "在用") t.kindUsed[p.kind] = (t.kindUsed[p.kind] || 0) + 1;
        if (p.peer) t.links++;
        t.tsUsed += p.tsUsed;
        t.vc12Used += p.vc12Used;
        if (p.status === "在用" && p.tsCap) t.optCap += p.tsCap;
      });
    }); });
    t.kindText = Object.keys(t.byKind).map(function (k) { return k + " " + t.byKind[k]; }).join(" · ");
    t.kindUsedText = Object.keys(t.kindUsed).map(function (k) { return k + " " + t.kindUsed[k]; }).join(" + ");
    return t;
  }

  function hasAlarm(b) {
    return !!b && (b.ports || []).some(function (p) {
      return (p.alarms || []).some(function (a) { return a.wf !== "处理完成"; });
    });
  }
  function boardTs(b) {
    var cap = 0, used = 0;
    (b.ports || []).forEach(function (p) { cap += p.tsCap; used += p.tsUsed; });
    return { cap: cap, used: used };
  }
  var curStat = null;
  function tsTotalText() { return curStat.tsUsed + " / " + curStat.optCap; }

  /* ============================================================
     分支一：演示网元 辽阳220kV变-SDH-01（ZXMP S385 · SDH）—— 画像页默认
     板卡构成：SCC 主控板 2（Qx 管理口主/备）、OL64 线路板 4、OL16 线路板 4、
     SL1O 光接口板 8、SL1Q 电接口板 4、EPE1 以太网板 8、STG 时钟板 2；
     端口合计 102 个 PTP —— 在用 17（光口 8 + 以太口 6 + 网管口 2 + 时钟口 1）、空闲 85；
     时隙按 VC-4 粒度：8 条在用光口由 64 条交叉连接（getAllCCs）派生占用 128 个 VC-4。
     ============================================================ */
  function buildDemo() {
    /* 端口告警实例（演示网元专用） */
    var LOS = { id: "AL-260924-0117", name: "接收光信号丢失", code: "R_LOS", lv: "紧急告警", type: "通信告警", wf: "未确认",
      st: "2026-09-24 09:41:12", lt: "", desc: "OL16-3（西城甲线东向）接收光信号丢失，判断为光纤中断，业务全阻" };
    var OPR = { id: "AL-260924-0118", name: "接收光功率越限", code: "OPR_LOW", lv: "主要告警", type: "服务质量告警", wf: "未确认",
      st: "2026-09-24 09:41:10", lt: "", desc: "接收光功率 -29.4dBm，低于门限 -28dBm，误码性能将劣化" };
    var EXC = { id: "AL-260923-0402", name: "B2 误码过量", code: "EXC_B2", lv: "次要告警", type: "通信告警", wf: "处置中",
      st: "2026-09-23 21:18:47", lt: "", desc: "B2 字节误码过量，24h 累计 SES 12 秒，业务尚未中断" };
    var SIG = { id: "AL-260903-0088", name: "信号劣化", code: "SIG_DEGRAD", lv: "次要告警", type: "服务质量告警", wf: "处理完成",
      st: "2026-09-03 08:17:45", lt: "2026-09-03 20:46:18", desc: "OL16-5（十里河变方向）信号劣化，误码率接近门限，建议检查光路" };
    var LOF = { id: "AL-260827-0007", name: "帧丢失", code: "LOF", lv: "主要告警", type: "通信告警", wf: "处理完成",
      st: "2026-08-27 19:03:12", lt: "2026-08-27 23:12:44", desc: "OL64-8（马长岭变方向）帧丢失，环网保护已倒换，业务未中断" };
    var SWD = { id: "AL-260921-0031", name: "软件下载失败", code: "SWDL_FAIL", lv: "未确定告警", type: "处理出错告警", wf: "处理完成",
      st: "2026-09-21 16:22:08", lt: "2026-09-21 17:05:40", desc: "EPE1-11 软件包下载失败，失败原因未确定，需人工复检" };

    /* 子框1（主机框）槽1–14 */
    var S1 = [
      card("SCC", "网元控制板", [1], { dref: "主控板（配置 Qx 主 / 备管理口各 1 个）", m: { 1: { tx: "Qx 主用网管口 · 10/100M 自适应" } } }),
      card("XCS", "高阶交叉板（VC-4）", [], { dref: "交叉连接板无外置端口" }),
      card("OL16", "STM-16 光线路板", [1, 2], { m: {
        1: { alarms: [LOS, OPR], peer: "辽阳西城变-SDH-01", peerPort: "OL16-3-1", tx: "发送 -3.1dBm / 接收 -29.4dBm（低于门限 -28dBm）" },
        2: { peer: "辽阳西城变-SDH-01", peerPort: "OL16-3-2", tx: "发送 -3.0dBm / 接收 -12.4dBm" } } }),
      card("SL1O", "STM-1 光接口板", [], { dref: "8 个 STM-1 光口均已安装，未配置支路业务（端口空闲）" }),
      card("OL16", "STM-16 光线路板", [1], { m: {
        1: { alarms: [SIG], peer: "辽阳十里河变-SDH-01", peerPort: "OL16-5-1", tx: "发送 -3.2dBm / 接收 -26.8dBm（接近门限）" } } }),
      card("OL16", "STM-16 光线路板", [1, 2], { m: {
        1: { peer: "辽阳十里河变-SDH-01", peerPort: "OL16-6-1", tx: "发送 -3.0dBm / 接收 -13.1dBm" },
        2: { alarms: [EXC], peer: "辽阳小屯变-SDH-01", peerPort: "OL16-6-2", tx: "发送 -2.9dBm / 接收 -14.7dBm" } } }),
      card("EPE1", "以太网接口板（GE）", [1], { m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      card("OL64", "STM-64 光线路板", [1, 2], { m: {
        1: { alarms: [LOF], peer: "辽阳马长岭变-SDH-01", peerPort: "OL64-8-1", tx: "发送 -1.8dBm / 接收 -11.2dBm" },
        2: { peer: "辽阳灯塔变-SDH-01", peerPort: "OL64-8-2", tx: "发送 -1.9dBm / 接收 -10.8dBm" } } }),
      card("SL1Q", "STM-1 电接口板", [], { dref: "4 个 STM-1 电口均已安装，未配置支路业务（端口空闲）" }),
      card("SL1O", "STM-1 光接口板", [], { dref: "8 个 STM-1 光口均已安装，未配置支路业务（端口空闲）" }),
      card("EPE1", "以太网接口板（GE）", [1], { alarms: [SWD], m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      card("SCC", "网元控制板", [1], { dref: "主控板（配置 Qx 主 / 备管理口各 1 个）", m: { 1: { tx: "Qx 主用网管口 · 10/100M 自适应" } } }),
      null,
      card("PWR", "电源板", [], { dref: "电源板无外置端口" })
    ];
    /* 子框2（扩展子框）槽1–14（子框内独立编号，北向路径为 shelf=2/slot=1–14） */
    var S2 = [
      card("PWR", "电源板", [], { dref: "电源板无外置端口" }),
      card("OL64", "STM-64 光线路板", [1], { m: { 1: { peer: "辽阳唐马寨变-SDH-01", peerPort: "OL64-2-1", tx: "发送 -1.7dBm / 接收 -11.5dBm" } } }),
      card("EPE1", "以太网接口板（GE）", [1], { m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      card("EPE1", "以太网接口板（GE）", [1], { m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      card("SL1O", "STM-1 光接口板", [], { dref: "8 个 STM-1 光口均已安装，未配置支路业务（端口空闲）" }),
      card("EPE1", "以太网接口板（GE）", [1], { m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      card("STG", "时钟板", [1], { m: { 1: { tx: "2048kHz 同步时钟 · 跟踪外部 BITS" } } }),
      card("EPE1", "以太网接口板（GE）", [1], { m: { 1: { tx: "全双工 / 自适应协商 · 已接入业务" } } }),
      null, null, null, null, null, null
    ];

    /* 机架信息（北向 EquipmentHolder 顶层机架）：设备资产图左侧机架视图的数据源 */
    var RACK = { no: 1, dn: "/rack=1", name: "机架1", site: "辽阳220kV变电站", room: "通信机房",
      pos: "01排 · 03列", spec: "2200×600×300mm", u: 42 };
    /* 机型模板：设备资产图右侧按机框所属机型加载不同机框模型（写实银色机框，对齐 ZXMP S385 实物）——
       S385-M 主机框：双挂耳 + 高顶部蜂窝通风网孔（风扇插框风道）；
       S385-E 扩展子框：导轨安装无挂耳 + 较矮通风网孔 */
    var MODELS = {
      "S385-M": { label: "ZXMP S385 主机框", code: "S385-M", ears: true, mesh: 30, meshKind: "fan",
        meshNote: "顶部风扇插框（FAN）蜂窝通风区（实机比例）" },
      "S385-E": { label: "ZXMP S385 扩展子框", code: "S385-E", ears: false, mesh: 18, meshKind: "vent",
        meshNote: "扩展子框通风窄条（风道经主机框风扇排出）" }
    };

    var shelves = [
      /* uStart/uHeight：机框在机架内的安装位置（U 位，自底向上），北向 EquipmentHolder 派生 */
      { name: "子框1（主机框）", no: 1, slotCount: S1.length, boards: S1, model: "S385-M", uStart: 4, uHeight: 8 },
      { name: "子框2（扩展子框）", no: 2, slotCount: S2.length, boards: S2, model: "S385-E", uStart: 16, uHeight: 8 }
    ];

    var IDX = indexPorts(shelves);
    var BYNAME = IDX.byName, BYKEY = IDX.byKey;

    /* 交叉连接（getAllCCs）：网元内 VC-4 时隙级交叉（两端各占 1 个 VC-4 时隙），
       既是 64 条交叉连接的唯一来源，也是端口时隙占用的唯一来源 */
    var XC_EDGES = [
      ["OL64-8-1", "OL16-3-1", 10],
      ["OL64-8-1", "OL16-3-2", 9],
      ["OL64-8-1", "OL16-5-1", 8],
      ["OL64-8-1", "OL16-6-2", 11],
      ["OL64-8-1", "OL64-2-1", 5],
      ["OL64-8-2", "OL16-6-1", 10],
      ["OL64-8-2", "OL64-2-1", 11]
    ];
    var XCS = allocXc(shelves, XC_EDGES, BYNAME);
    var STAT = calcStat(shelves, XCS);

    /* 概览与「安全告警」标签页共用告警清单（9 条演示记录，字段为两处消费字段并集） */
    var almList = [
      { sev: "crit", lc: "crit", level: "紧急告警", objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽3 · 端口1", affect: "机架1 · 子架1 · 槽3 · 端口1",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/PTP=/rack=1/shelf=1/slot=3/port=1",
        reason: "接收光信号丢失", name: "接收光信号丢失", code: "R_LOS", type: "通信告警", time: "2026-09-24 09:41:12", st: "2026-09-24 09:41:12", lt: "", desc: "OL16-3（西城甲线东向）接收光信号丢失，判断为光纤中断，业务全阻", wf: "un" },
      { sev: "major", lc: "major", level: "主要告警", objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽3 · 端口1", affect: "机架1 · 子架1 · 槽3 · 端口1",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/PTP=/rack=1/shelf=1/slot=3/port=1",
        reason: "接收光功率越限", name: "接收光功率越限", code: "OPR_LOW", type: "服务质量告警", time: "2026-09-24 09:41:10", st: "2026-09-24 09:41:10", lt: "", desc: "接收光功率 -29.4dBm，低于门限 -28dBm，误码性能将劣化", wf: "un" },
      { sev: "minor", lc: "minor", level: "次要告警", objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽6 · 端口2", affect: "机架1 · 子架1 · 槽6 · 端口2",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/PTP=/rack=1/shelf=1/slot=6/port=2",
        reason: "B2 误码过量", name: "B2 误码过量", code: "EXC_B2", type: "通信告警", time: "2026-09-23 21:18:47", st: "2026-09-23 21:18:47", lt: "", desc: "B2 字节误码过量，24h 累计 SES 12 秒，业务尚未中断", wf: "doing" },
      { sev: "warn", lc: "warn", level: "提示告警", objType: "机盘(Equipment)", ot: "机盘(Equipment)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 风扇单元", affect: "机架1 · 子架1 · 风扇单元",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/EquipmentHolder=…/shelf=1/Equipment",
        reason: "风扇单元故障", name: "风扇单元故障", code: "FAN_FAIL", type: "环境告警", time: "2026-09-22 14:05:33", st: "2026-09-22 14:05:33", lt: "2026-09-22 18:30:12", desc: "子框1 风扇单元转速异常，机房环境温度 32℃，散热能力下降", wf: "done" },
      { sev: "ind", lc: "ind", level: "未确定告警", objType: "机盘(Equipment)", ot: "机盘(Equipment)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽11 · 机盘", affect: "机架1 · 子架1 · 槽11 · 机盘",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/EquipmentHolder=…/slot=11/Equipment",
        reason: "软件下载失败", name: "软件下载失败", code: "SWDL_FAIL", type: "处理出错告警", time: "2026-09-21 16:22:08", st: "2026-09-21 16:22:08", lt: "2026-09-21 17:05:40", desc: "EPE1-11 软件包下载失败，失败原因未确定，需人工复检", wf: "done" },
      { sev: "clr", lc: "clr", level: "清除告警", objType: "电源盘(Equipment)", ot: "机盘(Equipment)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 电源单元B", affect: "机架1 · 子架1 · 电源单元B",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/EquipmentHolder=…/shelf=1/电源单元B",
        reason: "电源模块异常", name: "电源模块异常", code: "PWR_ABN", type: "设备告警", time: "2026-09-20 11:26:55", st: "2026-09-20 11:26:55", lt: "2026-09-20 15:10:00", desc: "电源模块 B 冗余告警，已于 2026-09-20 15:10 更换模块后清除", wf: "done" },
      { sev: "warn", lc: "warn", level: "提示告警", objType: "机盘(Equipment)", ot: "机盘(Equipment)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 温度传感器", affect: "机架1 · 子架1 · 温度传感器",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/EquipmentHolder=…/shelf=1/Equipment",
        reason: "环境温度过高", name: "环境温度过高", code: "ENV_TEMP", type: "环境告警", time: "2026-09-10 15:42:31", st: "2026-09-10 15:42:31", lt: "2026-09-10 15:54:00", desc: "机箱内温度 58℃ 超过高门限 55℃，持续 12 分钟后自行恢复", wf: "done" },
      { sev: "minor", lc: "minor", level: "次要告警", objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽5 · 端口1", affect: "机架1 · 子架1 · 槽5 · 端口1",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/PTP=/rack=1/shelf=1/slot=5/port=1",
        reason: "信号劣化", name: "信号劣化", code: "SIG_DEGRAD", type: "服务质量告警", time: "2026-09-03 08:17:45", st: "2026-09-03 08:17:45", lt: "2026-09-03 20:46:18", desc: "OL16-5（十里河变方向）信号劣化，误码率接近门限，建议检查光路", wf: "done" },
      { sev: "major", lc: "major", level: "主要告警", objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: "辽阳220kV变-SDH-01", pos: "机架1 · 子架1 · 槽8 · 端口1", affect: "机架1 · 子架1 · 槽8 · 端口1",
        path: "/EMS=LN-NM-01/ManagedElement=NE-YY-220-01/PTP=/rack=1/shelf=1/slot=8/port=1",
        reason: "帧丢失", name: "帧丢失", code: "LOF", type: "通信告警", time: "2026-08-27 19:03:12", st: "2026-08-27 19:03:12", lt: "2026-08-27 23:12:44", desc: "OL64-8（马长岭变方向）帧丢失，环网保护已倒换，业务未中断", wf: "done" }
    ];

    /* 网元身份与北向命名（各模块统一取用，避免演示字符串散落） */
    var meta = {
      dev: "辽阳220kV变-SDH-01", neId: "NE-YY-220-01", ems: "LN-NM-01",
      vendor: "中兴", model: "ZXMP S385", neType: "SDH",
      subnet: "辽阳东南环（TOPO_SPRING 环网）",
      site: "辽阳220kV变 · 通信机房",
      accTypes: "主控板、高阶交叉板、光接口板（STM-64 / STM-16）、以太网板（GE）、时钟板、电源板",
      emsLabel: "EMS|辽宁传输网网管", emsSub: "中兴 NetNumen U31 · V4.20.20",
      snLabel: "子网|辽阳东南环", snSub: "TOPO_SPRING · STM-64",
      neLabel: "网元|辽阳220kV变-SDH-01", neSub: "ZXMP S385 · SDH"
    };
    /* 子网配置 / 子网连接计数（演示网元固定口径） */
    var subInfo = { cfg: 1, links: 32 };

    return { shelves: shelves, rack: RACK, models: MODELS, hasAlarm: hasAlarm, portName: portName, byName: BYNAME, byKey: BYKEY, xcs: XCS,
      stat: STAT, boardTs: boardTs, tsTotalText: tsTotalText, almList: almList, meta: meta, subInfo: subInfo, pm: null };
  }

  /* ============================================================
     分支二：按传输设备台账行生成（传输设备管理「查看」资产画像按行出数）
     板卡 / 端口 / 物理连接 / 交叉连接 / 子网 / 告警均派生自 resource-engine 台账，
     确定性可复算（同一设备两次生成结果一致）。
     ============================================================ */
  function buildDev(dev) {
    var E = window.ResourceTransmissionInventory;
    function hash(s) { var h = 7, i; for (i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) % 9973; return h; }
    var sd = hash(dev.name);
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    /* 确定性时间：2026-09-10 08:00 起偏移，落在告警时间窗内 */
    function tstr(offMin) {
      var d = new Date(new Date(2026, 8, 10, 8, 0, 0).getTime() + offMin * 60000);
      return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()) + ":" + p2(d.getSeconds());
    }

    /* 板卡（kind/spec/dtype）→ AP 机型码 */
    function codeOf(kind, spec, dtype) {
      /* ZXMP S385 真实单板码（优先于通用中文板类映射） */
      if (kind === "NCP") return "NCP";
      if (kind === "CSA" || kind === "CSB") return kind;
      if (kind === "OW") return "OW";
      if (kind === "EPE1C" || spec === "E1") return "EPE1C";
      if (kind === "TGE2B") return "TGE2B";
      if (kind === "OL64" || kind === "OL16" || kind === "OL4" || kind === "OL1") return kind;
      if (kind === "主控板") return "SCC";
      if (kind === "高阶交叉板") return "XCS";
      if (kind === "时钟板") return "STG";
      if (kind === "电源板") return "PWR";
      if (dtype === "OTN") {
        if (kind === "OTU2线路板") return "OTU2";
        if (kind === "OTS光终端板") return "OTS";
        if (kind === "光放大板") return "EDFA";
        if (kind === "光监控板") return "OSC";
        return "OTU2";
      }
      /* 各品牌实机盘名 → AP 通用端口码：板卡铭牌保留真实名，端口逻辑名保持环拓扑口径一致 */
      if (spec === "交叉时钟") return "XCS";
      if (spec === "主控") return "SCC";
      if (spec === "时钟") return "STG";
      if (spec === "电源") return "PWR";
      if (spec === "网管") return "NCP";
      if (spec === "公务") return "OW";
      if (spec === "STM-64") return "OL64";
      if (spec === "STM-16") return "OL16";
      if (spec === "STM-4") return "OL4";
      if (spec === "GE") return "EPE1";
      return "SL1O";
    }
    var SPEC_LABEL = dev.type === "SDH"
      ? { SCC: "网元控制板", XCS: "高阶交叉板（VC-4）", OL64: "STM-64 光线路板", OL16: "STM-16 光线路板", EPE1: "以太网接口板（GE）", SL1O: "STM-1 光接口板", SL1Q: "STM-1 电接口板", STG: "时钟板", PWR: "电源板",
          NCP: "网元控制板（NCP）", CSA: "交叉时钟合一板（CSA）", CSB: "交叉时钟合一板（CSB）", OW: "公务板（OW）",
          EPE1C: "E1处理板（EPE1C）", TGE2B: "千兆以太网处理板（TGE2B）", OL4: "STM-4 光接口板（OL4）", OL1: "STM-1 光接口板（OL1）" }
      : { SCC: "网元控制板", XCS: "交叉连接板", OTU2: "OTU2 线路板（10G）", OTS: "OTS 光终端板（10G）", EDFA: "光放大板（EDFA）", OSC: "光监控板（OSC）", PWR: "电源板" };

    var bxs = E.boards.filter(function (b) { return b.device === dev.name; }).sort(function (a, b2) { return a.slot - b2.slot; });
    /* 引擎台账未收录的设备：以画像入参 frame（设备资产图板卡清单 {s,n,t,w}）合成台账行。
       确定性演示口径：槽4（STM-64）/槽7（STM-16）板卡告警（端口1 R_LOS），
       其余端口按 usedNo 部分在用；交叉连接由下方 synth XC 边派生（时隙部分占用） */
    if (!bxs.length && dev.frame && dev.frame.length) {
      var FRAME_PORTS = { "主控板": 0, "高阶交叉板": 0, "时钟板": 0, "电源板": 0,
        "光接口板": 4, "以太网板": 4, "OTU2线路板": 4, "OTS光终端板": 4, "光放大板": 2, "光监控板": 1,
        /* ZXMP S385 真实板卡端口数 */
        "OL64": 4, "OL16": 4, "OL4": 4, "OL1": 2, "EPE1C": 8, "TGE2B": 4,
        "CSA": 0, "CSB": 0, "OW": 1, "NCP": 2,
        /* 华为 OSN 3500 / 烽火 780D / 阿朗 1660 实机单板 */
        "SLD64": 4, "SL16": 4, "SL4": 4, "SLO1": 2, "PEG8": 4, "PEX1": 4, "SXCSB": 0, "GSCC": 2,
        "S64": 4, "S16": 4, "S4": 4, "O155": 2, "GE8": 4, "E1-63": 2, "XCU": 0, "CLK": 0, "NMU": 2,
        "A2S1": 2, "P4S1N": 2, "A21E1": 2, "ISA-GE": 4, "ISA-ES": 4,
        "SERVICE": 1, "CONGI-A": 2, "CONGI-B": 2, "MATRIX-A": 0, "MATRIX-B": 0, "EQUICO": 2 };
      bxs = dev.frame.map(function (c) {
        var alarm = (c.s === 4 && c.t === "STM-64") || (c.s === 7 && c.t === "STM-16");
        var usedNo = c.s === 4 ? [2] : c.s === 5 ? [1] : c.s === 6 ? [1] : c.s === 7 ? [2] : [];
        var uCnt = usedNo.length + (alarm ? 1 : 0);
        return { name: c.n + "（" + c.t + "）", kind: c.n, spec: c.t, vendor: dev.vendor, device: dev.name,
          dtype: dev.type, site: dev.site, room: dev.room, cabinet: "—", slot: c.s,
          ports: FRAME_PORTS[c.n] || 0, used: uCnt, idle: (FRAME_PORTS[c.n] || 0) - uCnt,
          status: alarm ? "告警" : "在用", fw: alarm, usedNo: usedNo, synth: true };
      });
    }
    var eports = E.portsByDevice[dev.name] || [];
    function engLinkOf(epName) {
      var L = null;
      E.links.forEach(function (x) { if (!L && (x.aPort === epName || x.zPort === epName)) L = x; });
      return L;
    }

    /* 告警实例工厂（每端口独立实例，确定性时间） */
    function mkLOS(pnm) {
      return { id: "AL-2609" + p2(10 + sd % 14) + "-" + p2(100 + sd % 89), name: "接收光信号丢失", code: "R_LOS", lv: "紧急告警", type: "通信告警", wf: "未确认",
        st: tstr(640 + (sd + pnm.length) % 900), lt: "", desc: pnm + " 接收光信号丢失，判断为光纤中断，业务全阻" };
    }
    function mkOPR(pnm) {
      return { id: "AL-2609" + p2(10 + sd % 14) + "-" + p2(101 + sd % 89), name: "接收光功率越限", code: "OPR_LOW", lv: "主要告警", type: "服务质量告警", wf: "未确认",
        st: tstr(639 + (sd + pnm.length) % 900), lt: "", desc: pnm + " 接收光功率低于门限 -28dBm，误码性能将劣化" };
    }

    /* 端口构建：按引擎板卡逐槽生成 AP 机盘 */
    var slotMap = {};
    bxs.forEach(function (b) { slotMap[b.slot] = b; });
    var boards = [];
    for (var s = 1; s <= dev.slots; s++) {
      var b = slotMap[s];
      if (!b) { boards.push(null); continue; }
      var code = codeOf(b.kind, b.spec, b.dtype);
      var used = [], mm = {};
      if (b.fw) { mm[1] = { alarms: [mkLOS(code + "-" + b.slot + "-1")] }; used.push(1); }  /* 设备资产图告警板卡 → 端口级 R_LOS */
      /* 合成网元确定性在用端口（无引擎端口台账）：usedNo 逐个置为在用，tx 走机型默认文案 */
      (b.usedNo || []).forEach(function (no) {
        if (used.indexOf(no) < 0) { used.push(no); if (!mm[no]) mm[no] = {}; }
      });
      /* 资产拓扑（AM_SDH_TOPO）：资产管理 SDH 资产间的环形/跨环物理连接（key = 槽位-口号），
         命中端口并入在用集合并挂 peer/peerPort/对端板卡，画像「物理连接」按此派生拓扑连接 */
      if (dev.linkMap && b.usedNo) {
        Object.keys(dev.linkMap).forEach(function (k) {
          var ks = k.split("-");
          if (+ks[0] !== b.slot) return;
          var e = dev.linkMap[k], no = +ks[1];
          if (used.indexOf(no) < 0) used.push(no);
          mm[no] = Object.assign({}, mm[no], {
            peer: e.peer, peerPort: e.peerPort, zBoard: e.zBoard || null,
            tx: "发送 -" + (2 + (sd + no) % 5) + "." + (sd + no) % 9 + "dBm / 接收 -" + (10 + (sd + no * 3) % 18) + "." + (sd * 3 + no) % 9 + "dBm"
          });
        });
      }
      eports.filter(function (p) { return p.slot === b.slot; })
        .sort(function (x, y) { return x.no - y.no; })
        .forEach(function (ep) {
          var apnm = code + "-" + b.slot + "-" + ep.no;
          if (ep.status === "告警") {
            used.push(ep.no);
            mm[ep.no] = { alarms: [mkLOS(apnm), mkOPR(apnm)] };
          } else if (ep.conn !== "—") {
            var L = engLinkOf(ep.name);
            if (L) {
              var zpn = L.aPort === ep.name ? L.zPort : L.aPort;
              var zp = E.portByName[zpn];
              if (zp) {
                used.push(ep.no);     /* 有拓扑连接的端口 = 在用光口（与引擎端口台账口径一致） */
                mm[ep.no] = { peer: zp.device, peerPort: codeOf(zp.boardKind, zp.boardSpec, zp.dtype) + "-" + zp.slot + "-" + zp.no,
                  tx: "发送 -" + (1 + (ep.no * 2 + sd) % 6) + "dBm / 接收 -" + (10 + (ep.no * 3 + sd) % 18) + "dBm",
                  eng: L, zBoard: zp.boardKind + "（" + zp.boardSpec + "）" };
              }
            }
          }
        });
      /* 主控板引擎台账 0 端口，画像口径统一 2 个 Qx 管理口 */
      var cap = (code === "SCC" || code === "NCP") ? 2 : b.ports;
      var c = card(code, SPEC_LABEL[code] || b.kind, used, { cap: cap, m: mm, ver: dev.ver, dref: "", real: b.kind });
      boards.push(c);
    }

    /* 机架 / 机型模板（单机框，U 位自底向上）：按机型加载各自真实机箱模板
       S385-M / OSN3500-M / FW780D-M / AL1660-M，挂耳、通风网孔与厂商铭牌各不相同 */
    var MODEL_NAME = dev.model || "";
    var isS385 = /S385/.test(MODEL_NAME);
    var isOSN3500 = /OSN 3500/i.test(MODEL_NAME);
    var isFW780D = /780D/i.test(MODEL_NAME);
    var isAL1660 = /1660/.test(MODEL_NAME);
    var uHeight = isS385 ? 16 : isOSN3500 ? 14 : isFW780D ? 10 : isAL1660 ? 11
      : Math.max(8, Math.ceil(dev.slots * 0.6) + 4);
    var RACK = { no: 1, dn: "/rack=1", name: "机架1", site: dev.site, room: dev.room,
      pos: "01排 · " + p2(1 + sd % 8) + "列", spec: "2200×600×300mm", u: 42 };
    /* 外观主题按品牌/型号区分真实设备机框：
       zte=银白拉丝、huawei=深灰黑双层子架、fiberhome=黑色东西向分区、alcatel=炭灰接入/控制分区。
       zoneText 为机框分区标识带；meshKind/mesh 按真实设备顶部结构生成——
       fan=风扇插框蜂窝（中兴 S385 有）、louver=窄风扇/走线条（华为）、
       terminal=端子区格子（烽火 780D 顶部是端子板区而非通风网孔）、vent=窄通风条（阿朗）。 */
    var MODELS = {}, modelKey, shelfName;
    if (isS385) {
      modelKey = "S385-M"; shelfName = "ZXMP S385 主机框";
      MODELS[modelKey] = { label: "ZXMP S385 主机框（19 槽处理/控制区）", code: "S385-M",
        ears: true, mesh: 30, meshKind: "fan", theme: "zte", zoneText: "上排出线板区 61–72 · QXI / SCI / OW",
        meshNote: "顶部风扇插框（FAN）蜂窝通风区（实机比例）+ 上排出线板区 slot 61–72（QXI/SCI/OW 板位）" };
    } else if (isOSN3500) {
      modelKey = "OSN3500-M"; shelfName = "OptiX OSN 3500 处理板子架";
      MODELS[modelKey] = { label: "OptiX OSN 3500 处理板子架（18 槽）", code: "OSN3500-M",
        ears: true, mesh: 22, meshKind: "louver", theme: "huawei", zoneText: "上层接口板区 IF 19–36 · 下层处理板区 1–18",
        meshNote: "顶部风扇/走线窄条（无蜂窝网孔）；双层子架上层接口板区 slot 19–36、风扇 38–40；本图渲染下层处理板区 18 槽" };
    } else if (isFW780D) {
      modelKey = "FW780D-M"; shelfName = "FonsWeaver 780D 子架";
      MODELS[modelKey] = { label: "FonsWeaver 780D 子架（20 槽 / 5U）", code: "FW780D-M",
        ears: true, mesh: 46, meshKind: "terminal", theme: "fiberhome", zoneText: "单盘区：西向 W 01–10 · 中央交叉盘 · 东向 E 11–20",
        meshNote: "上部端子区：公务/网管/时钟/155M 端子板（非通风网孔）；单盘区 20 槽 = 15 业务槽 + 交叉/时钟/网管/电源冗余槽" };
    } else if (isAL1660) {
      modelKey = "AL1660-M"; shelfName = "1660 SM 子架";
      MODELS[modelKey] = { label: "Alcatel-Lucent 1660 SM 子架（16 槽）", code: "AL1660-M",
        ears: true, mesh: 16, meshKind: "vent", theme: "alcatel", zoneText: "上部接入槽 · 下部业务控制槽 · MATRIX / CONGI",
        meshNote: "顶部走线/通风窄条；子架分上部接入槽与下部业务控制槽（MATRIX 交叉盘 / CONGI 电源盘 / SERVICE 公务盘 / EQUICO 设备控制盘）" };
    } else {
      modelKey = "GEN-M"; shelfName = "主机框";
      MODELS[modelKey] = { label: dev.model + " 主机框",
        code: (dev.model.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8) || "GEN-M"),
        ears: true, mesh: 26, meshKind: "fan", theme: "zte", zoneText: "",
        meshNote: "顶部风扇插框（FAN）蜂窝通风网孔" };
    }
    var shelves = [
      { name: shelfName, no: 1, slotCount: dev.slots, boards: boards,
        model: modelKey, uStart: 4, uHeight: uHeight }
    ];

    var IDX = indexPorts(shelves);
    var BYNAME = IDX.byName, BYKEY = IDX.byKey;

    /* 交叉连接：引擎 XCONNS（网元内时隙级交叉）映射为 AP 端口对 */
    var edgeMap = {};
    E.xconns.forEach(function (x) {
      if (x.device !== dev.name) return;
      var pa = E.portByName[x.srcPort], pz = E.portByName[x.dstPort];
      if (!pa || !pz || !BYNAME[apPortNameOf(pa)] || !BYNAME[apPortNameOf(pz)]) return;
      var k = apPortNameOf(pa) + ">" + apPortNameOf(pz);
      edgeMap[k] = (edgeMap[k] || 0) + 1;
    });
    function apPortNameOf(ep) { return codeOf(ep.boardKind, ep.boardSpec, ep.dtype) + "-" + ep.slot + "-" + ep.no; }
    var XC_EDGES = Object.keys(edgeMap).map(function (k) { var pp = k.split(">"); return [pp[0], pp[1], edgeMap[k]]; });
    /* 引擎无交叉连接台账的合成网元：按该机型实际板卡生成网元内 VC-4 交叉（时隙部分占用）——
       两块 STM-64 线路板间交叉 + STM-64 ↔ STM-16 交叉（无 STM-16 板的 6 槽机型自动省略对应边） */
    if (!XC_EDGES.length && bxs.some(function (b) { return b && b.synth; })) {
      var n64 = [], n16 = [];
      shelves.forEach(function (sh) { sh.boards.forEach(function (b, i) {
        if (!b || !b.ports || !b.ports.length) return;
        if (b.n === "OL64") n64.push({ b: b, slot: i + 1 });
        if (b.n === "OL16") n16.push({ b: b, slot: i + 1 });
      }); });
      function pn(x, no) { return x.b.n + "-" + x.slot + "-" + no; }
      XC_EDGES = [];
      if (n64.length >= 2 && n16.length >= 1) {
        XC_EDGES.push([pn(n64[0], 1), pn(n16[0], 2), 8], [pn(n64[0], 1), pn(n64[1], 1), 6], [pn(n64[0], 2), pn(n16[0], 2), 4]);
      } else if (n64.length >= 2) {
        XC_EDGES.push([pn(n64[0], 1), pn(n64[1], 1), 8], [pn(n64[0], 2), pn(n64[1], 1), 6]);
      } else if (n64.length >= 1 && n16.length >= 1) {
        XC_EDGES.push([pn(n64[0], 1), pn(n16[0], 2), 8]);
      }
    }
    var XCS = XC_EDGES.length ? allocXc(shelves, XC_EDGES, BYNAME) : [];
    var STAT = calcStat(shelves, XCS);

    /* 网元身份 / 网管 / 子网（引擎台账派生） */
    var nms = null;
    E.nmsSystems.forEach(function (s2) { if (!nms && s2.vendor === dev.vendor && s2.name.indexOf("备用") === -1) nms = s2; });
    var sn = null, snLinks = 0;
    E.subnets.forEach(function (s3) { if (!sn && s3.members.indexOf(dev.name) > -1) sn = s3; });
    if (sn) E.subnetLinks.forEach(function (sl) { if (sl.subnet === sn.name && sl.status === "在用") snLinks++; });
    var meta = {
      dev: dev.name, neId: dev.neId, ems: nms ? nms.emsId : "NMS",
      vendor: dev.vendor, model: dev.model, neType: dev.type,
      subnet: sn ? sn.name + "（" + sn.type + "）" : "—（未接入传输子网）",
      site: dev.site + " · " + dev.room,
      accTypes: E.boardKinds.join("、"),
      emsLabel: "EMS|" + (nms ? nms.name : "传输网管系统"),
      emsSub: nms ? dev.vendor + " 网管 · " + nms.ver : "传输网管系统",
      snLabel: "子网|" + (sn ? sn.name : "未接入子网"),
      snSub: sn ? sn.type + " · " + sn.rate : "—",
      neLabel: "网元|" + dev.name,
      neSub: dev.vendor + " " + dev.model + " · " + dev.type
    };

    /* 告警清单：端口告警（引擎告警板卡派生）+ 确定性设备级告警 */
    var WF_MAP = { "未确认": "un", "处置中": "doing", "处理完成": "done" };
    var SEV_MAP = { "紧急告警": ["crit", "crit"], "主要告警": ["major", "major"], "次要告警": ["minor", "minor"], "提示告警": ["warn", "warn"], "未确定告警": ["ind", "ind"], "清除告警": ["clr", "clr"] };
    var almList = [];
    boards.forEach(function (b, i) {
      if (!b) return;
      b.ports.forEach(function (p) {
        (p.alarms || []).forEach(function (a) {
          var sm = SEV_MAP[a.lv] || ["ind", "ind"];
          var pos = "机架1 · 主机框 · 槽" + p.slot + " · 端口" + p.no;
          almList.push({ sev: sm[0], lc: sm[1], level: a.lv, objType: "物理终端点(PTP)", ot: "物理终端点(PTP)", dev: dev.name,
            pos: pos, affect: pos,
            path: "/EMS=" + meta.ems + "/ManagedElement=" + dev.neId + "/PTP=/rack=1/shelf=1/slot=" + p.slot + "/port=" + p.no,
            reason: a.name, name: a.name, code: a.code, type: a.type, time: a.st, st: a.st, lt: a.lt, desc: a.desc, wf: WF_MAP[a.wf] || "un" });
        });
      });
    });
    function pushDevAlm(sev, level, ot, pos, reason, code, type, off, dur, desc, wf) {
      var sm = SEV_MAP[level] || ["ind", "ind"];
      almList.push({ sev: sev, lc: sm[1], level: level, objType: ot, ot: ot, dev: dev.name, pos: pos, affect: pos,
        path: "/EMS=" + meta.ems + "/ManagedElement=" + dev.neId + "/EquipmentHolder=/rack=1/shelf=1/Equipment",
        reason: reason, name: reason, code: code, type: type, time: tstr(off), st: tstr(off), lt: dur ? tstr(off + dur) : "", desc: desc, wf: wf });
    }
    pushDevAlm("warn", "提示告警", "机盘(Equipment)", "机架1 · 主机框 · 风扇单元", "风扇单元故障", "FAN_FAIL", "环境告警", 120 + sd % 600, 260, "风扇单元转速异常，机房环境温度偏高，散热能力下降", "done");
    pushDevAlm("ind", "未确定告警", "机盘(Equipment)", "机架1 · 主机框 · 槽" + (1 + sd % dev.slots) + " · 机盘", "软件下载失败", "SWDL_FAIL", "处理出错告警", 340 + sd % 700, 44, "机盘软件包下载失败，失败原因未确定，需人工复检", "done");
    pushDevAlm("clr", "清除告警", "机盘(Equipment)", "机架1 · 主机框 · 电源单元A", "电源模块异常", "PWR_ABN", "设备告警", 500 + sd % 800, 220, "电源模块 A 冗余告警，更换模块后清除", "done");
    pushDevAlm("warn", "提示告警", "机盘(Equipment)", "机架1 · 主机框 · 温度传感器", "环境温度过高", "ENV_TEMP", "环境告警", 800 + sd % 900, 12, "机箱内温度超过高门限，短时后自行恢复", "done");

    /* 性能监测数据（确定性派生，供概览指标卡与性能分析标签页共用） */
    var pm = {};
    boards.forEach(function (b) {
      if (!b) return;
      b.ports.forEach(function (p) {
        if (p.kind !== "光口" || p.status !== "在用" || !p.peer) return;
        var seed2 = sd + p.slot * 7 + p.no * 13;
        var es15 = seed2 % 5 === 0 ? 1 + seed2 % 4 : 0;
        var es24 = es15 * (4 + seed2 % 3);
        var cv15 = 1 + seed2 % 40, cv24 = 20 + seed2 % 900;
        var res = es24 > 6 ? "fail" : (seed2 % 7 === 0 ? "warn" : "pass");
        function lay(u15, u24, r2) {
          return { cv: [cv15, cv24], es: [u15, u24], ses: [u15 ? 1 + u15 % 3 : 0, u24 ? 1 + u24 % 5 : 0], uas: [0, 0],
            bbe: [Math.max(0, cv15 - u15 - 1), Math.max(0, cv24 - u24 - 2)], res: r2 };
        }
        pm[p.name] = { L1: lay(es15, es24, res), L2: lay(es15 ? 0 : 1, es24 ? es24 - 2 : 2, res === "fail" ? "warn" : "pass") };
      });
    });

    var subInfo = { cfg: sn ? 1 : 0, links: snLinks };
    return { shelves: shelves, rack: RACK, models: MODELS, hasAlarm: hasAlarm, portName: portName, byName: BYNAME, byKey: BYKEY, xcs: XCS,
      stat: STAT, boardTs: boardTs, tsTotalText: tsTotalText, almList: almList, meta: meta, subInfo: subInfo, pm: pm };
  }

  var OUT = currentDevice ? buildDev(currentDevice) : buildDemo();
  curStat = OUT.stat;
  return OUT;
})();

/* ============================================================
   脆弱性六维评估模型（唯一口径）
   概览「脆弱性评估」卡 与 「脆弱性分析」标签页 共用本模块，避免两套口径漂移：
   各维度得分 = 100 − 北向数据核减扣分；综合评分 = 各维按权重加权（20/10/15/20/15/20）
   ============================================================ */
assessment = (function () {
  "use strict";
  var R = rack;
  var DEVROW = currentDevice;
  var META = R.meta;

    /* 未闭环告警统计（NT_TCA：处理状态 ≠ 处理完成） */
    var unclosed = [];
    R.shelves.forEach(function (sh) {
      sh.boards.forEach(function (b, i) {
        if (!b) return;
        var slot = i + 1;
        (b.alarms || []).forEach(function (a) { if (a.wf !== "处理完成") unclosed.push({ a: a, obj: "机盘 " + b.n + "（槽位 " + slot + "）" }); });
        b.ports.forEach(function (p) {
          (p.alarms || []).forEach(function (a) { if (a.wf !== "处理完成") unclosed.push({ a: a, obj: R.portName(b, slot, p) }); });
        });
      });
    });
    var lvCnt = {};
    unclosed.forEach(function (u) { lvCnt[u.a.lv] = (lvCnt[u.a.lv] || 0) + 1; });
    var lvStr = ["紧急告警", "主要告警", "次要告警", "提示告警", "未确定告警"].filter(function (l) { return lvCnt[l]; })
      .map(function (l) { return l.replace("告警", "") + " " + lvCnt[l]; }).join(" · ");
    var unclosedList = unclosed.map(function (u) { return u.a.code + " " + u.a.name + "（" + u.obj + "，" + u.a.wf + "）"; }).join("、");

    function hash(s) { var h = 7, i; for (i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) % 9973; return h; }
    var sd = hash(DEVROW ? DEVROW.name : "");

    var DIMS, ROWS, SHORT;
    if (!DEVROW) {
      DIMS = [
        { key: "sys", name: "系统配置", w: 20, cut: 10,
          ev: "配置核查通过：网元注册与配置同步（getAllManagedElements）、机架/子框/机槽/机盘结构自洽（EquipmentHolder/Equipment）、64 条交叉连接与端口时隙/拓扑连接一致（getAllCCs/getAllTopologicalLinks）。扣 10 分：网元软件版本 V4.02.20 低于网管配套基线，建议升级" },
        { key: "ctl", name: "自主可控", w: 10, cut: 0,
          ev: "设备（中兴 ZXMP S385）与网管（NetNumen U31）均为国产化产品，满足自主可控要求，不扣分" },
        { key: "pwd", name: "口令强度", w: 15, cut: 12,
          ev: "6 个维护账号口令复杂度 / 长度策略核查通过，发现 0 条弱口令。扣 12 分：1 个维护账号超过 90 天未更换口令（getAllEMSInfo 网管用户口径）" },
        { key: "vul", name: "漏洞风险", w: 20, cut: 15,
          ev: "漏洞基线扫描（2026-09-24 10:32:45）：发现 1 项中风险漏洞 —— Qx 网管接口采用 SNMPv2c 团体字认证，存在嗅探风险，建议升级 SNMPv3；高危漏洞 0 项。扣 15 分" },
        { key: "prt", name: "安全防护", w: 15, cut: 18,
          ev: "辽阳东南环（TOPO_SPRING）SNCP 环网保护已配置且倒换可用（历史 LOF 告警 2026-08-27 倒换成功，业务未中断）。扣 18 分：西城甲线主用光路无 1+1 热备份，单光缆故障依赖环网倒换" },
        { key: "run", name: "运行情况", w: 20, cut: 14 * unclosed.length,
          ev: "设备当前处于在线状态（在线率 99.98%）。未闭环告警 " + unclosed.length + " 条（" + lvStr + "）：" + unclosedList + "。扣分 = 14 分 × 未闭环告警条数" }
      ];
      ROWS = [
        { dim: "系统配置", risk: "系统配置不合规", req: "必检项", res: "pass", cat: "chk",
          ana: "发现 0 项不合项配置：网元注册 / 配置同步正常，机架-子框-机槽-机盘结构自洽，64 条交叉连接与端口时隙、8 条拓扑连接一致" },
        { dim: "系统配置", risk: "策略配置不合规", req: "必检项", res: "pass", cat: "chk",
          ana: "发现 0 项不合项策略：Qx 网管接入策略、NTP 时钟同步、日志上送策略核查合规" },
        { dim: "漏洞风险", risk: "存在安全漏洞", req: "必检项", res: "pass", cat: "scan",
          ana: "发现 1 项中风险漏洞（高危 0 项）：Qx 网管接口 SNMPv2c 团体字认证，存在团体字嗅探风险，建议升级 SNMPv3 并定期更换团体字" },
        { dim: "口令强度", risk: "存在弱口令", req: "必检项", res: "pass", cat: "chk",
          ana: "发现 0 条弱口令配置；1 个维护账号超过 90 天未更换口令，建议纳入周期改密策略" },
        { dim: "自主可控", risk: "非国产化设备", req: "非必检项", res: "pass", cat: "chk",
          ana: "国产化设备：中兴 ZXMP S385 传输设备 · 中兴 NetNumen U31 网管系统，满足自主可控要求" },
        { dim: "安全防护", risk: "保护倒换失效", req: "必检项", res: "pass", cat: "chk",
          ana: "SNCP 环网保护已配置且倒换可用（历史倒换成功）；主用光路未配置 1+1 热备份，单光缆故障依赖环网倒换承接业务" },
        { dim: "运行情况", risk: "设备离线", req: "必检项", res: unclosed.length ? "warn" : "pass", cat: "chk",
          ana: "设备当前处于在线状态（在线率 99.98%）；存在未闭环告警 " + unclosed.length + " 条（" + lvStr + "），其中 R_LOS 为西城甲线东向光缆中断，已由环网承接，需抢修消障" }
      ];
      SHORT = {
        sys: "网元软件版本低于网管配套基线",
        ctl: "国产化设备与网管，满足自主可控要求",
        pwd: "1 个维护账号超 90 天未更换口令",
        vul: "Qx 网管接口为 SNMPv2c 团体字认证",
        prt: "主用光路未配置 1+1 热备份",
        run: "存在 " + unclosed.length + " 条未闭环告警"
      };
    } else {
      var xcN = R.stat.xc, topoN = R.stat.links;
      var cutSys = [0, 5, 10][sd % 3];
      var cutPwd = sd % 2 === 0 ? 12 : 0;
      var cutVul = sd % 3 === 0 ? 15 : 0;
      var cutPrt = [0, 9, 18][sd % 3];
      var verTxt = DEVROW.ver;
      DIMS = [
        { key: "sys", name: "系统配置", w: 20, cut: cutSys,
          ev: "配置核查通过：网元注册与配置同步（getAllManagedElements）、机架/机框/机槽/机盘结构自洽（EquipmentHolder/Equipment）、" + xcN + " 条交叉连接与端口时隙/拓扑连接一致（getAllCCs/getAllTopologicalLinks）。" + (cutSys ? "扣 " + cutSys + " 分：网元软件版本 " + verTxt + " 低于网管配套基线，建议升级" : "网元软件版本 " + verTxt + " 与网管配套基线一致，不扣分") },
        { key: "ctl", name: "自主可控", w: 10, cut: 0,
          ev: "设备（" + META.vendor + " " + META.model + "）与网管（" + (META.emsLabel || "").replace("EMS|", "") + "）均为国产化产品，满足自主可控要求，不扣分" },
        { key: "pwd", name: "口令强度", w: 15, cut: cutPwd,
          ev: "维护账号口令复杂度 / 长度策略核查通过，发现 0 条弱口令。" + (cutPwd ? "扣 " + cutPwd + " 分：1 个维护账号超过 90 天未更换口令（getAllEMSInfo 网管用户口径）" : "全部账号均在 90 天内完成口令更换，不扣分") },
        { key: "vul", name: "漏洞风险", w: 20, cut: cutVul,
          ev: "漏洞基线扫描（2026-09-24 10:32:45）：" + (cutVul ? "发现 1 项中风险漏洞 —— Qx 网管接口采用 SNMPv2c 团体字认证，存在嗅探风险，建议升级 SNMPv3；高危漏洞 0 项。扣 " + cutVul + " 分" : "高危 / 中风险漏洞均为 0 项，不扣分") },
        { key: "prt", name: "安全防护", w: 15, cut: cutPrt,
          ev: (cutPrt ? "扣 " + cutPrt + " 分：主用光路未配置 1+1 热备份，单光缆故障依赖环网/线路保护倒换" : "主用光路保护配置完整，倒换策略核查可用，不扣分") + "（所属子网：" + META.subnet + "）" },
        { key: "run", name: "运行情况", w: 20, cut: Math.min(70, 14 * unclosed.length),
          ev: "设备当前处于" + (DEVROW.runState === "运行" ? "在线" : DEVROW.runState) + "状态。未闭环告警 " + unclosed.length + " 条（" + lvStr + "）：" + (unclosedList || "无") + "。扣分 = 14 分 × 未闭环告警条数" }
      ];
      ROWS = [
        { dim: "系统配置", risk: "系统配置不合规", req: "必检项", res: "pass", cat: "chk",
          ana: "发现 0 项不合项配置：网元注册 / 配置同步正常，机架-机框-机槽-机盘结构自洽，" + xcN + " 条交叉连接与端口时隙、" + topoN + " 条拓扑连接一致" },
        { dim: "系统配置", risk: "策略配置不合规", req: "必检项", res: "pass", cat: "chk",
          ana: "发现 0 项不合项策略：Qx 网管接入策略、NTP 时钟同步、日志上送策略核查合规" },
        { dim: "漏洞风险", risk: "存在安全漏洞", req: "必检项", res: cutVul ? "warn" : "pass", cat: "scan",
          ana: cutVul ? "发现 1 项中风险漏洞（高危 0 项）：Qx 网管接口 SNMPv2c 团体字认证，存在团体字嗅探风险，建议升级 SNMPv3 并定期更换团体字" : "漏洞基线扫描通过：高危 / 中风险漏洞均为 0 项" },
        { dim: "口令强度", risk: "存在弱口令", req: "必检项", res: "pass", cat: "chk",
          ana: cutPwd ? "发现 0 条弱口令配置；1 个维护账号超过 90 天未更换口令，建议纳入周期改密策略" : "发现 0 条弱口令配置；全部账号均在 90 天内完成口令更换" },
        { dim: "自主可控", risk: "非国产化设备", req: "非必检项", res: "pass", cat: "chk",
          ana: "国产化设备：" + META.vendor + " " + META.model + " 传输设备 · " + (META.emsLabel || "").replace("EMS|", "") + "，满足自主可控要求" },
        { dim: "安全防护", risk: "保护倒换失效", req: "必检项", res: cutPrt >= 18 ? "warn" : "pass", cat: "chk",
          ana: cutPrt ? "主用光路未配置 1+1 热备份，单光缆故障依赖环网/线路保护倒换承接业务（所属子网：" + META.subnet + "）" : "主用光路保护配置完整，倒换策略核查可用（所属子网：" + META.subnet + "）" },
        { dim: "运行情况", risk: "设备离线", req: "必检项", res: unclosed.length ? "warn" : "pass", cat: "chk",
          ana: "设备当前处于" + (DEVROW.runState === "运行" ? "在线" : DEVROW.runState) + "状态；存在未闭环告警 " + unclosed.length + " 条（" + (lvStr || "无") + "），需按处置流程闭环" }
      ];
      SHORT = {
        sys: cutSys ? "网元软件版本低于网管配套基线" : "网元软件版本与网管基线一致",
        ctl: "国产化设备与网管，满足自主可控要求",
        pwd: cutPwd ? "1 个维护账号超 90 天未更换口令" : "口令周期更换策略执行到位",
        vul: cutVul ? "Qx 网管接口为 SNMPv2c 团体字认证" : "漏洞基线扫描通过",
        prt: cutPrt ? "主用光路未配置 1+1 热备份" : "主用光路保护配置完整",
        run: "存在 " + unclosed.length + " 条未闭环告警"
      };
    }
    DIMS.forEach(function (d) { d.score = 100 - d.cut; });
    var OV = Math.round(DIMS.reduce(function (s, d) { return s + d.score * d.w; }, 0) / 100);
    var BANDS = [
      { min: 90, txt: "资产安全性高" },
      { min: 80, txt: "资产安全性较高" },
      { min: 70, txt: "资产安全性中等" },
      { min: 60, txt: "资产安全性较低" },
      { min: 0, txt: "资产安全性低，需整改" }
    ];
    var verdictTxt = (BANDS.filter(function (b) { return OV >= b.min; })[0] || BANDS[BANDS.length - 1]).txt;
    var RES_TXT = { pass: "合格", warn: "预警", fail: "不合格" };

  DIMS.forEach(function (d) { d.short = SHORT[d.key] || "—"; });

  return {
    dims: DIMS, rows: ROWS, resTxt: RES_TXT, score: OV, verdict: verdictTxt,
    unclosed: unclosed, lvStr: lvStr, unclosedList: unclosedList
  };
})();


/* ============================================================
   资产画像（SDH 网元）页内模块
   数据来源：SDH 网管北向接口 Q/GDW 10872.6—2020（演示快照）
   说明：对象清单、告警、性能、暴露面在此集中定义一次，
        由渲染函数生成各面板 DOM —— 概览与「安全告警」标签页共用同一份告警数据。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- ① 资产基本信息（左栏卡片）—— 按行生成（currentDevice），演示网元为默认 ---------- */
  var DEVROW = currentDevice || null;
  var AP_META = rack.meta;
  var ASSET = DEVROW ? {
    ip: DEVROW.ip,
    name: DEVROW.name + "（" + DEVROW.model + "）",
    type: DEVROW.type + "传输网元",
    ver: DEVROW.ver,
    vendor: DEVROW.vendor + (DEVROW.vendor.length === 2 ? "通讯" : ""),
    location: DEVROW.site + DEVROW.room,
    subnet: AP_META.subnet.replace(/（.*）/, "")
  } : {
    ip: "172.20.16.21",
    name: "辽阳220kV变-SDH-01（ZXMP S385）",
    type: "SDH传输网元",
    ver: "V4.02.20",
    vendor: "中兴通讯",
    location: "辽阳220kV变电站通信机房",
    subnet: "辽阳东南环（SPRING）"
  };

  var KV = [
    ["资产IP", ASSET.ip],
    ["设备名称", ASSET.name],
    ["资产类型", ASSET.type],
    ["网元版本", ASSET.ver],
    ["网元厂商", ASSET.vendor],
    ["网元位置", ASSET.location],
    ["所属子网", ASSET.subnet]
  ];

  var BADGES = DEVROW ? [
    { label: DEVROW.runState === "运行" ? "在线" : "断连", cls: DEVROW.runState === "运行" ? "tag-success" : "tag-error" },
    { label: DEVROW.status, cls: DEVROW.status === "在用" ? "tag-neutral" : "tag-warning" }
  ] : [
    { label: "在线", cls: "tag-success" },
    { label: "在运", cls: "tag-neutral" }
  ];

  var KPI = DEVROW ? (function () {
    var usedG = parseInt(DEVROW.usedCap, 10) || 0, maxG = parseInt(DEVROW.maxCap, 10) || 1;
    var load = Math.round(usedG / maxG * 1000) / 10;
    var online = DEVROW.runState === "运行";
    return [
      { num: online ? "99.9" : "0", unit: "%", label: "设备在线率", tip: "在线率 = 状态通知（NT_STATE_CHANGE）在统计区间内的可用时长占比" },
      { num: online ? String(4300 + (DEVROW.name.length * 37) % 1500) : "0", unit: "min", label: "在线时长", tip: "在线时长 = 本统计区间内 communicationState = CS_AVAILABLE 的累计分钟数" },
      { num: String(load), unit: "%", label: "负载率", tip: "负载率 = 网元已配置传输容量 " + usedG + " Gbit/s ÷ 网元最大传输容量 " + maxG + " Gbit/s（数据来源：网元附加信息 additionalInfo）" }
    ];
  })() : [
    { num: "99.98", unit: "%", label: "设备在线率", tip: "在线率 = 状态通知（NT_STATE_CHANGE）在统计区间内的可用时长占比" },
    { num: "5823", unit: "min", label: "在线时长", tip: "在线时长 = 本统计区间内 communicationState = CS_AVAILABLE 的累计分钟数" },
    { num: "47.6", unit: "%", label: "负载率", tip: "负载率 = 网元已配置传输容量 28.6 Gbit/s ÷ 网元最大传输容量 60 Gbit/s（数据来源：网元附加信息 additionalInfo）" }
  ];

  /* ---------- ② 资源概况（北向对象计数，全部取自 AP_RACK / 引擎子网台账，与资产模型等页同口径） ---------- */
  var AP_R2 = rack;
  var totSlots = 0, filledBoards = 0;
  AP_R2.shelves.forEach(function (sh) { totSlots += sh.slotCount; sh.boards.forEach(function (b) { if (b) filledBoards++; }); });
  var SUBINFO = AP_R2.subInfo || { cfg: 1, links: 32 };
  var RES = [
    { name: "机架（rack）", value: "1" },
    { name: "机框 / 子框（shelf）", value: String(AP_R2.shelves.length) },
    { name: "机槽 / 子槽（slot）", value: String(totSlots) },
    { name: "机盘（在位 / 空槽）", value: String(filledBoards), sub: "/" + (totSlots - filledBoards) },
    { name: "端口（在用 / 总数）", value: String(AP_R2.stat.used), sub: "/" + AP_R2.stat.ports },
    { name: "时隙（VC-4，已占用）", value: String(AP_R2.stat.tsUsed), sub: "/" + AP_R2.stat.optCap },
    { name: "交叉连接（激活）", value: String(AP_R2.stat.xc) },
    { name: "拓扑连接", value: String(AP_R2.stat.links) },
    { name: "子网配置", value: String(SUBINFO.cfg) },
    { name: "子网连接", value: String(SUBINFO.links) }
  ];

  /* ---------- ③ 告警级别 / 类型字典 ---------- */
  var SEV = {
    crit: { label: "紧急告警", cls: "sev-crit" },
    major: { label: "主要告警", cls: "sev-major" },
    minor: { label: "次要告警", cls: "sev-minor" },
    warn: { label: "提示告警", cls: "sev-warn" },
    ind: { label: "未确定告警", cls: "sev-ind" },
    clr: { label: "清除告警", cls: "sev-clr" }
  };

  /* 告警类型 5 类：色 + 文字（图表色板） */
  var ATYPE = {
    comm: { label: "通信告警", color: "#1F9D85" },
    qos: { label: "服务质量告警", color: "#D64545" },
    env: { label: "环境告警", color: "#D98B1C" },
    proc: { label: "处理出错告警", color: "#8064A2" },
    dev: { label: "设备告警", color: "#3B82C4" }
  };
  /* 中文告警类型 → ATYPE 代码（almList.type 为北向中文口径，演示 / 按行生成通用） */
  var ATC = { "通信告警": "comm", "服务质量告警": "qos", "环境告警": "env", "处理出错告警": "proc", "设备告警": "dev" };

  /* ---------- ④ 告警记录（概览与「安全告警」页共用 AP_RACK.almList 同一份） ---------- */
  var ALARMS = rack.almList;

  /* ---------- ⑤ 脆弱性评估 ----------
     数据统一取自 assessment（六维模型唯一口径，与「脆弱性分析」标签页同源），
     本模块只负责概览形态的渲染：六边形雷达 + 六维得分 chip + 扣分项明细 ---------- */

  /* ---------- ⑥ 设备性能指标（网元级汇总）—— 按行派生（R.pm），演示网元为默认 ---------- */
  var PERF = DEVROW ? (function () {
    var pm = rack.pm || {}, vals = [], rows2 = [];
    Object.keys(pm).forEach(function (k) { vals.push({ name: k, v1: pm[k].L1, v2: pm[k].L2 }); });
    vals.forEach(function (v) {
      rows2.push({ p: v.name, lay: "L1", v: v.v1 });
      rows2.push({ p: v.name, lay: "L2", v: v.v2 });
    });
    if (!rows2.length) rows2.push({ p: "—", lay: "L1", v: { es: [0, 0], res: "pass", uas: [0, 0] } });
    var cnt15 = rows2.filter(function (r) { return r.v.es[0] > 0; }).length;
    var cnt24 = rows2.filter(function (r) { return r.v.res === "fail"; }).length;
    var worst = rows2.reduce(function (a, b) { return b.v.es[1] > a.v.es[1] ? b : a; }, rows2[0]);
    var rxList = [];
    rack.shelves.forEach(function (sh) { sh.boards.forEach(function (b) { if (!b) return; b.ports.forEach(function (p) {
      if (p.kind !== "光口" || p.status !== "在用" || !p.peer) return;
      var m = /接收 (-?\d+(?:\.\d+)?)dBm/.exec(p.tx || "");
      if (m) rxList.push({ rx: +m[1], thr: p.tsCap >= 16 ? -24.5 : -28 });
    }); }); });
    var rxMin = rxList.reduce(function (a, b) { return b.rx < a.rx ? b : a; }, rxList[0] || { rx: -20, thr: -28 });
    return { cards: [
      { v15: String(cnt15), v24: String(cnt24), unit: "/ " + rows2.length, t: "越限监测点", s: "NT_TCA 未清除事件",
        w15: cnt15 ? 1 : 0, w24: cnt24 ? 1 : 0,
        tip: "越限监测点 = 存在未清除 NT_TCA 性能越限事件的监测点数 / 全设备监测点总数 " + rows2.length + "。NT_TCA 由网管主动上报，平台只做去重计数" },
      { v15: String(worst.v.es[0]), v24: String(worst.v.es[1]), unit: "", t: "ES 误块秒（最差）", s: "来源 <b>" + worst.p + " · " + worst.lay + "</b>",
        w15: worst.v.es[0] ? 1 : 0, w24: worst.v.es[1] ? 1 : 0,
        tip: "ES 误块秒 = 全设备所有监测点中的最大值（取最差监测点，非求和）。计数类参数跨端口相加无物理意义，取最差才能反映设备最坏状态" },
      { v15: "0", v24: "0", unit: "秒", t: "UAS 不可用秒（合计）", s: "各监测点求和", w15: 0, w24: 0,
        tip: "UAS 不可用秒 = 全设备所有监测点求和。不可用时长是可加量，求和即为全设备业务受影响总时长" },
      { v15: rxMin.rx.toFixed(1), v24: rxMin.rx.toFixed(1), unit: "dBm", t: "接收光功率（最低）",
        s: "余量 <b>" + (rxMin.rx - rxMin.thr).toFixed(1) + " dB</b> · 越限 " + rxList.filter(function (x) { return x.rx < x.thr; }).length + "/" + rxList.length + " 口",
        w15: 1, w24: 1,
        tip: "最低接收光功率 = 全设备所有在用光口 Rx 光功率的最低值（实时快照，与采集粒度无关）" }
    ] };
  })() : { cards: [
      {
        v15: "1", v24: "2", unit: "/ 132", t: "越限监测点", s: "NT_TCA 未清除事件",
        w15: 1, w24: 1,
        tip: "越限监测点 = 存在未清除 NT_TCA 性能越限事件的监测点数 / 全设备监测点总数 132。NT_TCA 由网管主动上报，平台只做去重计数"
      },
      {
        v15: "3", v24: "12", unit: "", t: "ES 误块秒（最差）", s: "来源 <b>OL16-3 · RST</b>",
        w15: 0, w24: 1,
        tip: "ES 误块秒 = 全设备所有监测点中的最大值（取最差监测点，非求和）。计数类参数跨端口相加无物理意义，取最差才能反映设备最坏状态"
      },
      {
        v15: "0", v24: "0", unit: "秒", t: "UAS 不可用秒（合计）", s: "各监测点求和",
        w15: 0, w24: 0,
        tip: "UAS 不可用秒 = 全设备所有监测点求和。不可用时长是可加量，求和即为全设备业务受影响总时长"
      },
      {
        v15: "-29.4", v24: "-29.4", unit: "dBm", t: "接收光功率（最低）", s: "余量 <b>-1.4 dB</b> · 越限 1/8 口",
        w15: 1, w24: 1,
        tip: "最低接收光功率 = 全设备所有在用光口 Rx 光功率的最低值（实时快照，与采集粒度无关）。门限 -28 ~ -8 dBm，余量 -1.4 dB"
      }
    ] };

  /* ---------- ⑦ 暴露面（网元间）—— 按行派生，演示网元为默认 ---------- */
  var FACE = DEVROW ? (function () {
    var usedOpt = 0, idleOpt = 0, peersSet = {}, rateCnt = {};
    rack.shelves.forEach(function (sh) { sh.boards.forEach(function (b) { if (!b) return; b.ports.forEach(function (p) {
      if (p.kind !== "光口") return;
      if (p.status === "在用" && p.peer) { usedOpt++; peersSet[p.peer] = 1; rateCnt[p.rate.split(" ")[0]] = (rateCnt[p.rate.split(" ")[0]] || 0) + 1; }
      else if (p.status === "空闲") idleOpt++;
    }); }); });
    var peerN = Object.keys(peersSet).length;
    var rateStr = Object.keys(rateCnt).map(function (k) { return k + " ×" + rateCnt[k]; }).join(" · ");
    var linkN = usedOpt;
    return {
      sum: [
        { n: String(usedOpt), t: "在用光口", tip: "PTP connectionState ≠ TPCS_NOT_CONNECTED 的光口，" + usedOpt + " 个全部为拓扑连接的本端锚点" },
        { n: String(idleOpt), t: "空闲光口", tip: "物理在位、纤芯未接（connectionState = TPCS_NOT_CONNECTED）的空闲光口，存在私接风险" },
        { n: String(peerN), t: "对端网元", tip: "拓扑连接 zEnd 对端网元 nativeEMSName 去重计数（" + linkN + " 条链路 → " + peerN + " 个对端）" }
      ],
      rows: [
        { duo: true,
          left: { ic: "▣", t: "在用光口", n: String(usedOpt), s: rateStr, tip: "光口按物理端口（PTP）计数：在用 " + usedOpt + " = connectionState ≠ TPCS_NOT_CONNECTED，全部为拓扑连接的本端锚点" },
          right: { ic: "◇", t: "空闲光口", n: String(idleOpt), s: "未连接 · 私接风险", tip: "物理在位、纤芯未接（connectionState = TPCS_NOT_CONNECTED）的空闲光口；存在被私自搭接的潜在风险，不计入在用数" } },
        { ic: "◎", t: "对端网元", n: String(peerN), sub: linkN + " 链路对端去重",
          tip: "拓扑连接 zEnd 对端网元 nativeEMSName 去重计数——暴露的真实目标数量；" + linkN + " 条链路汇聚到 " + peerN + " 个对端" }
      ]
    };
  })() : {
    /* 概览右栏：一行摘要（明细见「暴露面」标签页） */
    sum: [
      { n: "8", t: "在用光口", tip: "PTP connectionState ≠ TPCS_NOT_CONNECTED 的光口，8 个全部为拓扑连接的本端锚点" },
      { n: "1", t: "空闲光口", tip: "物理在位、纤芯未接（connectionState = TPCS_NOT_CONNECTED）的空闲光口，存在私接风险" },
      { n: "6", t: "对端网元", tip: "拓扑连接 zEnd 对端网元 nativeEMSName 去重计数（8 条链路 → 6 个对端）" }
    ],
    rows: [
      {
        duo: true,
        left: { ic: "▣", t: "在用光口", n: "8", s: "STM-64 ×3 · STM-16 ×5", tip: "光口按物理端口（PTP）计数：在用 8 = connectionState ≠ TPCS_NOT_CONNECTED，全部为拓扑连接的本端锚点" },
        right: { ic: "◇", t: "空闲光口", n: "1", s: "未连接 · 私接风险", tip: "物理在位、纤芯未接（connectionState = TPCS_NOT_CONNECTED）的空闲光口；存在被私自搭接的潜在风险，不计入在用数" }
      },
      {
        ic: "◎", t: "对端网元", n: "6", sub: "8 链路对端去重",
        tip: "拓扑连接 zEnd 对端网元 nativeEMSName 去重计数——暴露的真实目标数量；8 条链路汇聚到 6 个对端"
      }
    ]
  };

  /* ---------- ⑧ 北向对象模型：已改为「资产模型」标签页的索引树 + 分区详情（见页尾模块），此处不再使用 14 行汇总表 ---------- */

  /* ---------- ⑨ 北向数据来源条（全部计数取自 AP_RACK / 引擎台账） ---------- */
  var SRC = [
    ["网管", "1"], ["网元", "1"], ["机架", "1"], ["机框/子框", String(AP_R2.shelves.length)], ["机槽/子槽", String(totSlots)],
    ["机盘", String(filledBoards)], ["端口", AP_R2.stat.used + "/" + AP_R2.stat.ports], ["时隙", String(AP_R2.stat.tsUsed)],
    ["交叉连接", String(AP_R2.stat.xc)], ["拓扑连接", String(AP_R2.stat.links)],
    ["子网配置", String(SUBINFO.cfg)], ["子网连接", String(SUBINFO.links)],
    ["告警数据", String(rack.almList.filter(function (a) { return a.wf === "done"; }).length)], ["性能数据", "15min/24h"]
  ];

  /* ---------- ⑩ 机框槽位（资源空间图数据，与资产模型·设备资产图共用 AP_RACK 同一份数据）
       槽位号为子框内独立编号：子框1 槽1–14、子框2 槽1–14 ---------- */
  var SHELVES = rack.shelves.map(function (sh) {
    var n = sh.boards.length, filled = sh.boards.filter(Boolean).length;
    return {
      no: sh.no, name: sh.name, slotCount: n,
      tag: "机架1 · " + sh.name + "｜槽1–" + n + "：" + filled + "盘 / " + (n - filled) + "空槽",
      boards: sh.boards.map(function (b) {
        return b ? { n: b.n, alarm: rack.hasAlarm(b) } : { n: null };
      })
    };
  });

  /* ============================================================
     渲染
     ============================================================ */

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderAsset() {
    if (!$("ap-kv")) return; /* SDH 合成台账行：概览已完全替换，无此节点 */
    $("ap-kv").innerHTML = KV.map(function (r) {
      return '<div class="ap-kv-row"><span class="k">' + r[0] + ':</span><span class="v">' + esc(r[1]) + "</span></div>";
    }).join("");

    $("ap-badges").innerHTML = BADGES.map(function (b) {
      return '<span class="status-tag ' + b.cls + '"><i class="status-dot"></i>' + b.label + "</span>";
    }).join("");

    $("ap-kpi").innerHTML = KPI.map(function (k) {
      return '<div class="cell" title="' + esc(k.tip) + '"><div class="num">' + k.num +
        "<b>" + k.unit + "</b></div><div class=\"lbl\">" + k.label + "</div></div>";
    }).join("");
  }

  function renderRes() {
    var resEl = $("ap-res");
    if (!resEl) return; /* SDH 合成台账行：概览已换装，无此节点 */
    resEl.innerHTML = RES.map(function (r) {
      return '<div class="ap-res-row"><span class="nm">' + esc(r.name) + '</span><span class="dash"></span>' +
        '<span class="vl">' + esc(r.value) + (r.sub ? "<em>" + esc(r.sub) + "</em>" : "") + "</span></div>";
    }).join("");
  }

  /* 告警行：概览与「安全告警」页共用同一渲染 */
  function alarmRowsHtml() {
    return ALARMS.map(function (a) {
      var sev = SEV[a.sev], at = ATYPE[ATC[a.type]] || { label: a.type || "—", color: "#5C6B6B" };
      return '<tr data-time="' + a.time + '" data-type="' + at.label + '">' +
        '<td><span class="sev ' + sev.cls + '">' + sev.label + "</span></td>" +
        "<td>" + esc(a.objType) + "</td>" +
        '<td title="' + esc(a.dev + " ／ " + a.pos + " ／ " + a.path) + '">' +
        '<div class="dev-name">' + esc(a.dev) + '</div><div class="dev-sub">' + esc(a.pos) + "</div></td>" +
        '<td title="北向原因码 probableCause = ' + esc(a.code) + '">' +
        '<div class="rc">' + esc(a.reason) + '</div><div class="rc-sub">' + esc(a.code) + "</div></td>" +
        '<td class="atype"><span class="dot" style="background:' + at.color + ';"></span>' + at.label + "</td>" +
        '<td class="mono">' + esc(a.time) + "</td>" +
        '<td class="wrap">' + esc(a.desc) + "</td></tr>";
    }).join("") + '<tr class="alm-empty" style="display: none;"><td colspan="7">该时间窗内无告警记录</td></tr>';
  }

  function renderAlarms() {
    var tb = $("ap-alm-tbody-ov");
    if (!tb) return; /* SDH 合成台账行：概览已换装，无此节点 */
    tb.innerHTML = alarmRowsHtml();
    /* 「安全告警」标签页由页尾独立模块渲染（全功能表，与概览同一份 AP_RACK 告警数据） */
  }

  /* 告警类型统计块（概览左栏） */
  function renderAlarmStat() {
    var tsEl = $("ap-ts");
    if (!tsEl) return; /* SDH 合成台账行：概览已换装，无此节点 */
    tsEl.innerHTML = ["dev", "comm", "env", "proc", "qos"].map(function (k) {
      return '<div class="ap-ts-row" data-type="' + ATYPE[k].label + '">' +
        '<div class="ts-top"><span class="dot" style="background:' + ATYPE[k].color + ';"></span>' +
        '<span class="nm">' + ATYPE[k].label + '</span><span class="vl">0</span></div>' +
        '<div class="ts-bar"><i style="width: 0%; background:' + ATYPE[k].color + ';"></i></div></div>';
    }).join("");
  }

  /* 概览：六维雷达（小尺寸，轴标签取维度名前 2 字，完整名称见右侧得分 chip） */
  var VUL_CX = 52, VUL_CY = 40, VUL_R = 22;
  function vulRadar(dims, ov) {
    function pt(i, r) {
      var a = i * 60 * Math.PI / 180;
      return [(VUL_CX + r * Math.sin(a)).toFixed(1), (VUL_CY - r * Math.cos(a)).toFixed(1)];
    }
    function clr(s) { return s >= 90 ? "#138A72" : s >= 80 ? "#1F9D85" : s >= 60 ? "#D98B1C" : "#D64545"; }
    var out = "";
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      var p = []; for (var i = 0; i < 6; i++) p.push(pt(i, VUL_R * k).join(","));
      out += '<polygon points="' + p.join(" ") + '" fill="none" stroke="#DCE5E4" stroke-width="1"/>';
    });
    for (var i = 0; i < 6; i++) {
      var q = pt(i, VUL_R);
      out += '<line x1="' + VUL_CX + '" y1="' + VUL_CY + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#E8EEEE" stroke-width="1"/>';
    }
    var vp = dims.map(function (d, i) { return pt(i, VUL_R * d.score / 100).join(","); }).join(" ");
    var dots = dims.map(function (d, i) {
      var p = pt(i, VUL_R * d.score / 100);
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#FFFFFF" stroke="' + clr(d.score) + '" stroke-width="1.3"/>'
        + "<title>评估维度 " + esc(d.name) + "：" + d.score + " 分 / 权重 " + d.w + "%</title>";
    }).join("");
    var LBL = [
      { x: VUL_CX, y: VUL_CY - VUL_R - 7, an: "middle" },
      { x: VUL_CX + VUL_R * 0.87 + 5, y: VUL_CY - VUL_R * 0.5 - 2, an: "start" },
      { x: VUL_CX + VUL_R * 0.87 + 5, y: VUL_CY + VUL_R * 0.5 + 8, an: "start" },
      { x: VUL_CX, y: VUL_CY + VUL_R + 12, an: "middle" },
      { x: VUL_CX - VUL_R * 0.87 - 5, y: VUL_CY + VUL_R * 0.5 + 8, an: "end" },
      { x: VUL_CX - VUL_R * 0.87 - 5, y: VUL_CY - VUL_R * 0.5 - 2, an: "end" }
    ];
    var labels = dims.map(function (d, i) {
      var L = LBL[i];
      return '<text x="' + L.x + '" y="' + L.y + '" text-anchor="' + L.an + '" font-size="9" fill="#5C6B6B">' + esc(d.name.slice(0, 2))
        + "<title>评估维度 " + esc(d.name) + "：" + d.score + " 分 / 权重 " + d.w + "%　" + esc(d.ev) + "</title></text>";
    }).join("");
    return '<g class="radar-poly"><polygon points="' + vp + '" fill="rgba(19,138,114,.14)" stroke="#138A72" stroke-width="1.5"/>' + dots + "</g>"
      + labels
      + '<circle cx="' + VUL_CX + '" cy="' + VUL_CY + '" r="9" fill="#FFFFFF" opacity=".85"/>'
      + '<text x="' + VUL_CX + '" y="' + (VUL_CY + 4.5) + '" text-anchor="middle" font-size="13" font-weight="600"'
      + ' font-family="Consolas,monospace" fill="#1F2D2D">' + ov + "</text>";
  }

  function renderVuln() {
    if (!$("ap-ov-score")) return; /* SDH 合成台账行：概览已换装，无此节点 */
    var V = assessment;
    if (!V) return;
    var dims = V.dims;
    function lv(s) { return s >= 80 ? "good" : s >= 60 ? "warn" : "hot"; }
    $("ap-ov-score").textContent = "六维模型 · 综合 " + V.score + " / 100 · " + V.verdict;
    $("ap-vuln-ring").innerHTML = vulRadar(dims, V.score);
    $("ap-chips").innerHTML = dims.map(function (d) {
      return '<div class="chip ap-chip" title="' + esc(d.name) + " " + d.score + " 分 / 权重 " + d.w + "%　" + esc(d.ev) + '">'
        + '<div class="n ' + lv(d.score) + '">' + d.score + '</div><div class="t">' + esc(d.name) + "</div></div>";
    }).join("");
    $("ap-vuln-tbody").innerHTML = dims.map(function (d) {
      var cls = d.cut === 0 ? "" : (d.cut >= 15 ? "lv-hot" : "lv-warn");
      return '<tr title="' + esc(d.name) + "：" + esc(d.ev) + '">'
        + "<td>" + esc(d.name) + "</td>"
        + '<td class="' + cls + '">' + (d.cut ? "−" + d.cut : "0") + "</td>"
        + "<td>" + esc(d.short) + "</td></tr>";
    }).join("");
  }

  /* 概览右栏：暴露面摘要（明细见「暴露面」标签页） */
  function renderFaceSum() {
    var fsEl = $("ap-face-sum");
    if (!fsEl) return; /* SDH 合成台账行：概览已换装，无此节点 */
    fsEl.innerHTML = FACE.sum.map(function (c) {
      return '<div class="cell" title="' + esc(c.tip) + '"><div class="n">' + esc(c.n) +
        '</div><div class="t">' + esc(c.t) + "</div></div>";
    }).join("");
  }

  function renderPerf() {
    var pcEl = $("ap-pcards");
    if (!pcEl) return; /* SDH 合成台账行：概览已换装，无此节点 */
    pcEl.innerHTML = PERF.cards.map(function (c) {
      return '<div class="ap-pcard' + (c.w24 ? " warn" : "") + '" data-w15="' + c.w15 + '" data-w24="' + c.w24 +
        '" title="' + esc(c.tip) + '">' +
        '<div class="n"><span class="ap-v15">' + c.v15 + '</span><span class="ap-v24">' + c.v24 + "</span>" +
        (c.unit ? "<em>" + c.unit + "</em>" : "") + "</div>" +
        '<div class="t">' + c.t + "</div>" +
        '<div class="s">' + c.s + "</div></div>";
    }).join("");
  }

  function renderSrc() {
    var sc = $("ap-src-chips");
    if (!sc) return; /* SDH 合成台账行：概览已完全替换，无此节点 */
    sc.innerHTML = SRC.map(function (c) {
      return '<span class="ap-src-chip">' + esc(c[0]) + "<b>" + esc(c[1]) + "</b></span>";
    }).join("");
  }

  /* ---------- 资源空间图（SVG：网管-子网-网元层级 + 双子架正视） ---------- */
  function drawShelf() {
    var svg = $("ap-shelf");
    if (!svg) return;
    var s = "";

    function box(x, y, w, h, label, sub, color, tip) {
      var r = "<g>";
      if (tip) r += "<title>" + esc(tip) + "</title>";
      r += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="#FFFFFF" stroke="' + color + '" stroke-width="1.2"/>';
      var pi = label.indexOf("|");
      if (pi > -1) {
        r += '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 - 2) + '" text-anchor="middle">' +
          '<tspan font-size="9.5" fill="#5C6B6B">' + esc(label.slice(0, pi)) + "</tspan>" +
          '<tspan font-size="11.5" font-weight="600" fill="#1F2D2D" dx="4">' + esc(label.slice(pi + 1)) + "</tspan></text>";
      } else {
        r += '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 - 2) + '" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1F2D2D">' + esc(label) + "</text>";
      }
      if (sub) r += '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 13) + '" text-anchor="middle" font-size="9" fill="#5C6B6B">' + esc(sub) + "</text>";
      r += "</g>";
      return r;
    }

    /* 顶部：网管 → 子网 → 网元（主行 = 北向对象 nativeEMSName；标签取自 AP_RACK.meta，按行生成） */
    var DM = rack.meta;
    s += box(60, 6, 150, 34, DM.emsLabel, DM.emsSub, "#DCE5E4",
      "网管名称：EMS nativeEMSName；网管厂商 / 产品名 / 版本取自 getAllEMSInfo");
    s += box(305, 6, 150, 34, DM.snLabel, DM.snSub, "#DCE5E4",
      "子网名称：Subnetwork nativeEMSName；子网类型 subnetworkType / 速率 supportedRates 取自 getAllTopLevelSubnetworks");
    s += box(550, 6, 170, 34, DM.neLabel, DM.neSub, "#DCE5E4",
      "网元名称：ManagedElement nativeEMSName；产品名 productName 与网元类型取自附加信息 additionalInfo");
    s += '<line x1="210" y1="23" x2="305" y2="23" stroke="#A7B3B2" stroke-width="1.2" stroke-dasharray="5 3"/>';
    s += '<line x1="455" y1="23" x2="550" y2="23" stroke="#A7B3B2" stroke-width="1.2" stroke-dasharray="5 3"/>';
    s += '<text x="257" y="18" text-anchor="middle" font-size="9.5" fill="#5C6B6B">北向接口 IIOP</text>';

    function shelfAt(y0, tag, boards) {
      var x0 = 40, w = 680, h = 86;
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="4" fill="#FBFDFD" stroke="#DCE5E4" stroke-width="1.4"/>';
      s += '<text x="' + (x0 + 8) + '" y="' + (y0 + 16) + '" font-size="11" font-weight="600" fill="#4C5B5B">' + esc(tag) + "</text>";
      var n = boards.length, pad = 10, bw = (w - pad * 2 - (n - 1) * 5) / n;
      boards.forEach(function (b, i) {
        var bx = x0 + pad + i * (bw + 5), by = y0 + 24, bh = h - 36;
        var empty = (!b || b.n == null);
        if (empty) {
          s += '<rect class="ap-slot-empty" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh +
            '" rx="2" fill="#F2F6F6" stroke="#DCE5E4" stroke-width="1" stroke-dasharray="3 2"/>';
          s += '<text x="' + (bx + bw / 2) + '" y="' + (by + bh / 2 + 3) + '" text-anchor="middle" font-size="9" fill="#A7B3B2">空槽位</text>';
        } else if (b.alarm) {
          s += '<rect class="ap-slot-alarm" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh +
            '" rx="2" fill="#FBEDED" stroke="#D64545" stroke-width="1.4"><animate attributeName="opacity" values="1;.6;1" dur="1.8s" repeatCount="indefinite"/></rect>';
          s += '<circle cx="' + (bx + bw / 2) + '" cy="' + (by + 7) + '" r="2.2" fill="#D64545"><animate attributeName="opacity" values="1;.25;1" dur="1.2s" repeatCount="indefinite"/></circle>';
          s += '<text x="' + (bx + bw / 2) + '" y="' + (by + bh / 2 + 7) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#C23A3A">' + esc(b.n) + "</text>";
        } else {
          s += '<rect class="ap-slot-card" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh +
            '" rx="2" fill="#EAF2FF" stroke="#C4DBFF" stroke-width="1.1"/>';
          s += '<circle cx="' + (bx + bw / 2) + '" cy="' + (by + 7) + '" r="2" fill="#138A72"/>';
          s += '<text x="' + (bx + bw / 2) + '" y="' + (by + bh / 2 + 7) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#2D3D3D">' + esc(b.n) + "</text>";
        }
        s += '<text x="' + (bx + bw / 2) + '" y="' + (y0 + h - 5) + '" text-anchor="middle" font-size="8.5" fill="#8C9B9A">' + (i + 1) + "</text>";
      });
    }

    /* 机框数随设备变化：演示网元双子架，台账设备单机框（自上而下排布） */
    var y0s = SHELVES.length === 1 ? [56] : [56, 164];
    y0s.forEach(function (y0, k) { shelfAt(y0, SHELVES[k].tag, SHELVES[k].boards); });

    svg.innerHTML = s;
  }

  /* ---------- 告警时间窗（概览与安全告警页共用逻辑） ---------- */
  /* 快照基准时间：演示网元沿用固定演示时间轴；按行生成时对齐台账派生告警时间轴（2026-09-10 起偏移） */
  var ALM_NOW = new Date(currentDevice ? "2026-09-12T12:00:00" : "2026-09-24T12:00:00");

  function applyWindow(root, start, end) {
    var total = 0, byType = {}, empty = true;
    root.querySelectorAll("tbody tr[data-time]").forEach(function (tr) {
      var d = new Date(tr.getAttribute("data-time").replace(" ", "T"));
      var show = d >= start && d <= end;
      tr.style.display = show ? "" : "none";
      if (!show) return;
      total++;
      empty = false;
      var tp = tr.getAttribute("data-type");
      byType[tp] = (byType[tp] || 0) + 1;
    });
    var em = root.querySelector("tr.alm-empty");
    if (em) em.style.display = empty ? "" : "none";

    var stat = root.querySelector(".ap-alm-left");
    if (!stat) return;
    stat.querySelector(".ap-alm-total .n").textContent = String(total);
    stat.querySelectorAll(".ap-ts-row").forEach(function (r) {
      var c = byType[r.getAttribute("data-type")] || 0;
      r.querySelector(".vl").textContent = String(c);
      r.querySelector(".ts-bar i").style.width = total ? Math.round(c / total * 100) + "%" : "0%";
    });
  }

  function initAlarmWindows() {
    document.querySelectorAll(".ap-alm-panel").forEach(function (panel) {
      var seg = panel.querySelector(".ap-alm-seg");
      var range = panel.querySelector(".ap-range");
      if (!seg) return;

      function customApply() {
        var ins = range.querySelectorAll("input");
        var a = new Date(ins[0].value + "T00:00:00"), b = new Date(ins[1].value + "T23:59:59");
        if (isNaN(a.getTime()) || isNaN(b.getTime())) return;
        applyWindow(panel, a, b);
      }

      function setW(w) {
        if (w === "7d") applyWindow(panel, new Date(ALM_NOW.getTime() - 7 * 864e5), ALM_NOW);
        else if (w === "30d") applyWindow(panel, new Date(ALM_NOW.getTime() - 30 * 864e5), ALM_NOW);
        else customApply();
      }

      seg.addEventListener("click", function (e) {
        var t = e.target.closest("button[data-w]");
        if (!t) return;
        seg.querySelectorAll("button").forEach(function (b) { b.classList.remove("active"); });
        t.classList.add("active");
        if (range) range.classList.toggle("show", t.getAttribute("data-w") === "custom");
        setW(t.getAttribute("data-w"));
      });

      if (range) {
        range.querySelectorAll("input").forEach(function (inp) {
          inp.addEventListener("change", function () {
            var on = seg.querySelector("button.active");
            if (on && on.getAttribute("data-w") === "custom") customApply();
          });
        });
      }

      setW("7d");   /* 初始视图：近一周 */
    });
  }

  /* ---------- 页内 tab ---------- */
  function initTabs() {
    var bar = $("ap-tabbar");
    if (!bar) return;
    bar.addEventListener("click", function (e) {
      var t = e.target.closest(".ap-tab");
      if (!t) return;
      bar.querySelectorAll(".ap-tab").forEach(function (b) {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      t.classList.add("active");
      t.setAttribute("aria-selected", "true");
      document.querySelectorAll(".ap-panel").forEach(function (p) {
        p.classList.remove("active");
        p.hidden = true;
      });
      /* 「脆弱性评估」（原基线核查）复用「脆弱性分析」面板：同一界面、同一数据 */
      var key = t.getAttribute("data-ap-tab");
      var panel = $("ap-panel-" + (key === "baseline" ? "vul" : key));
      if (panel) {
        panel.classList.add("active");
        panel.hidden = false;
      }
    });
  }

  /* ---------- 性能采集粒度切换 ---------- */
  function initPerf() {
    var seg = $("ap-perf-seg"), panel = $("ap-perf");
    if (!seg || !panel) return;
    seg.addEventListener("click", function (e) {
      var t = e.target.closest("button[data-g]");
      if (!t) return;
      seg.querySelectorAll("button").forEach(function (b) { b.classList.remove("active"); });
      t.classList.add("active");
      var g = t.getAttribute("data-g");
      panel.classList.toggle("mode15", g === "15m");
      panel.querySelectorAll(".ap-pcard").forEach(function (c) {
        var k = g === "15m" ? "data-w15" : "data-w24";
        c.classList.toggle("warn", c.getAttribute(k) === "1");
      });
    });
  }

  /* ============================================================
     SDH 传输设备概览完全替换（仅合成台账行生效，引擎演示网元保留原概览）
     整个面板替换为「网络安全监测装置 / 服务器」画像概览同款三栏结构：
     左：资产信息（运行情况滑杆）+ 资产行为 | 中：网络空间图 + 告警统计 | 右：脆弱性评估 + 暴露面 + 资产管控
     数据全部按当前资产行派生：告警取 AP_RACK.almList、脆弱性取 AP_VULN、
     网络空间图取 dev.linkMap 真实拓扑对端、其余按资产名种子确定性生成
     ============================================================ */
  function apOvSdhSwap() {
    var dev = currentDevice;
    if (!dev || !dev.frame || !dev.frame.length) return;
    var ov = $("ap-panel-ov");
    if (!ov) return;
    var R = rack, V = assessment;
    if (!R || !R.almList) return;

    /* 资产种子（确定性派生） */
    function hseed(str) { var x = 0, i; for (i = 0; i < str.length; i++) { x = (x * 131 + str.charCodeAt(i)) >>> 0; } return x; }
    var sd = hseed(dev.name || dev.neId || "SDH");
    function pct(min, span, k) { return (min + (sd + k * 37) % span + (sd + k * 91) % 100 / 100).toFixed(2); }

    var nm = String(dev.name || "SDH传输设备");
    var mm = nm.match(/_([^_]+)_SDH传输设备_(\d+)$/);
    function devLabel(n2) {
      var m2 = String(n2).match(/_([^_]+)_(?:SDH传输设备|中兴S385设备|华为OptiX OSN 3500设备|烽火780D设备|阿朗1660设备)_(\d+)$/);
      return "…" + ((m2 ? m2[1] : "").replace(/^(±?800kV|500kV|220kV)/, "") || "站点") + "_SDH_" + (m2 ? m2[2] : "??");
    }
    var center = devLabel(nm);

    /* 端口与告警真实台账 */
    var totalP = 0, usedP = 0;
    (R.shelves || []).forEach(function (sh) { (sh.boards || []).forEach(function (bx) { if (!bx) return; totalP += bx.ports || 0; usedP += bx.used || 0; }); });
    var alms = (R.almList || []).slice().sort(function (x, y) { return String(y.time).localeCompare(String(x.time)); });
    function almCnt(key) { return alms.filter(function (a) { return key(a); }).length; }
    var cntLv = function (lv) { return almCnt(function (a) { return a.level === lv; }); };
    var cntWf = function (wf) { return almCnt(function (a) { return a.wf === wf; }); };
    var nCrit = cntLv("紧急告警"), nMajor = cntLv("主要告警");
    var nUn = cntWf("un"), nDoing = cntWf("doing"), nDone = cntWf("done");

    /* --- 左栏①：资产信息（装置概览同款设备卡 + 运行情况滑杆） --- */
    var slider = function (label, v) {
      return '<div class="dvp-slider"><span class="name">' + label + '</span>'
        + '<span class="track"><i style="width:' + v + '%"></i><b style="left:' + v + '%"></b></span>'
        + '<span class="val">' + v + "%</span></div>";
    };
    var infoCard = '<div class="srv-card"><div class="dvp-devcard">'
      + '<div class="icon"><div class="cube">🖳</div><div class="st"><i></i>在线</div></div>'
      + '<div class="kv">'
      + '<div class="srv-kv"><span class="k">资产IP:</span><span class="v">' + esc(dev.ip || "—") + "</span></div>"
      + '<div class="srv-kv"><span class="k">设备名称:</span><span class="v" title="' + esc(nm) + '">' + esc(nm) + "</span></div>"
      + '<div class="srv-kv"><span class="k">资产类型:</span><span class="v">SDH传输设备</span></div>'
      + '<div class="srv-kv"><span class="k">品牌型号:</span><span class="v">' + esc(dev.vendor + " " + dev.model) + "</span></div>"
      + '<div class="srv-kv"><span class="k">系统版本:</span><span class="v">' + esc(dev.ver || "—") + "</span></div>"
      + "</div></div>"
      + '<div style="margin-top:14px">'
      + slider("CPU运行情况", pct(8, 40, 1)) + slider("内存运行情况", pct(10, 55, 2)) + slider("磁盘运行情况", pct(12, 45, 3))
      + "</div></div>";

    var actCard = '<div class="srv-card"><div class="srv-card-title">资产行为</div><div class="srv-alm-empty">暂无行为记录</div></div>';

    /* --- 中栏①：网络空间图（中心 = 当前设备，周边 = AM_SDH_TOPO 真实对端） --- */
    var peers = [];
    if (dev.linkMap) {
      Object.keys(dev.linkMap).forEach(function (k) {
        var e = dev.linkMap[k];
        if (e.peer && peers.indexOf(e.peer) < 0) peers.push(e.peer);
      });
    }
    var peerPos = [[220, 30], [506, 40], [48, 180], [210, 208], [440, 244]];
    var topoNode = function (x, y, label1, hl) {
      var w = Math.max(100, label1.length * 6.4 + 36);
      if (x + w > 616) x = 616 - w; /* 长标签回退，避免超出画布 */
      return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="30" rx="4" fill="rgba(0,105,92,0.10)" stroke="' + (hl ? "#D98B1C" : "var(--color-primary)") + '" stroke-width="' + (hl ? 1.5 : 1) + '"/>'
        + '<circle cx="' + (x + 15) + '" cy="' + (y + 15) + '" r="6" fill="' + (hl ? "var(--color-warning)" : "var(--color-success)") + '"/>'
        + '<text x="' + (x + 26) + '" y="' + (y + 19) + '" font-size="10" fill="var(--color-on-surface)">' + esc(label1) + "</text></g>";
    };
    var topoSvg = '<svg class="dvp-chart" viewBox="0 0 620 300" style="flex:1;min-height:260px" role="img" aria-label="网络空间图">'
      + '<g stroke="var(--color-primary)" stroke-width="1.2" fill="none" opacity="0.75">'
      + peers.slice(0, peerPos.length).map(function (pe, i) {
        var P = peerPos[i];
        var lx = P[0] + Math.max(100, devLabel(pe).length * 6.4 + 36) / 2;
        if (lx > 570) lx = 570;
        return '<line x1="310" y1="150" x2="' + lx + '" y2="' + (P[1] + 15) + '"/>';
      }).join("")
      + "</g>"
      + '<circle cx="310" cy="150" r="18" fill="none" stroke="#D98B1C" stroke-width="1.5"/>'
      + peers.slice(0, peerPos.length).map(function (pe, i) {
        var P = peerPos[i];
        return topoNode(P[0], P[1], devLabel(pe), false);
      }).join("")
      + topoNode(280, 132, center, true)
      + "</svg>";
    var topoCard = '<div class="srv-card" style="flex:1;display:flex;flex-direction:column"><div class="srv-card-title">网络空间图</div>' + topoSvg + "</div>";

    /* --- 中栏②：告警统计（AP_RACK.almList 真实告警台账派生） --- */
    function trunc(str, n) { str = String(str); return str.length > n ? str.slice(0, n) + "…" : str; }
    var almCard = '<div class="srv-card"><div class="srv-alm-head"><div class="srv-card-title" style="margin-bottom:0">告警统计</div>'
      + '<div class="srv-seg"><button type="button" class="active">近一周</button><button type="button">近一月</button><button type="button">自定义</button></div></div>'
      + '<div style="display:flex;gap:14px;align-items:stretch">'
      + '<div style="flex:1.1;min-width:0">'
      + '<div class="dvp-total" style="margin-bottom:8px"><div class="big"><div class="n">' + alms.length + '</div><div class="l">告警总数</div></div>'
      + '<div class="lv"><span class="r1">紧急 ' + nCrit + '</span><span class="r2">主要 ' + nMajor + "</span></div></div>"
      + '<div class="srv-alm-status" style="margin-bottom:0">'
      + '<div class="box"><div class="n">' + nUn + '</div><div class="l">未确认</div></div>'
      + '<div class="box"><div class="n">' + nDoing + '</div><div class="l">处置中</div></div>'
      + '<div class="box"><div class="n">' + nDone + '</div><div class="l">处置完成</div></div>'
      + "</div></div>"
      + '<div class="dvp-alm-list" style="flex:1.4">'
      + alms.slice(0, 5).map(function (a) {
        return '<div class="row"><span class="ic">!</span><span class="tag">区</span><span class="tx">' + esc(trunc(a.desc, 22)) + '</span><span class="tm">' + esc(a.time) + "</span></div>";
      }).join("")
      + "</div></div></div>";

    /* --- 右栏①：脆弱性评估（AP_VULN 六维模型，与「脆弱性分析」标签页同口径） --- */
    var score = V ? V.score : 80;
    var vulCard = '<div class="srv-card"><div class="srv-card-title">脆弱性评估</div>'
      + '<div class="srv-gauge-wrap">'
      + '<div class="srv-gauge">'
      + '<svg width="128" height="80" viewBox="0 0 128 80" aria-hidden="true">'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#E05B4C" stroke-width="9" stroke-linecap="round" stroke-dasharray="71.2 999"/>'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#F0923B" stroke-width="9" stroke-dasharray="71.2 999" stroke-dashoffset="-71.2"/>'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#3B82C4" stroke-width="9" stroke-dasharray="71.2 999" stroke-dashoffset="-142.4"/>'
      + '<line x1="64" y1="48" x2="97" y2="69" stroke="var(--color-on-surface)" stroke-width="2" stroke-linecap="round"/>'
      + "</svg>"
      + '<div class="g-score">' + score + "分</div>"
      + "</div>"
      + '<div class="srv-gauge-note"><strong>安全评分</strong><br>'
      + (score >= 85 ? "资产安全状态良好，请继续保持" : "资产存在安全风险，请及时进行优化") + "</div>"
      + "</div>"
      + '<div class="srv-badges">'
      + (V ? V.dims : []).map(function (d) {
        return '<div class="bd"><div class="dm"><span>' + d.score + '</span></div><div class="nm">' + esc(d.name) + '</div><div class="wt">' + d.w + "%权重</div></div>";
      }).join("")
      + "</div></div>";

    /* --- 右栏②：暴露面（端口台账 + 告警真实派生） --- */
    var faceCard = '<div class="srv-card"><div class="srv-card-title">暴露面</div>'
      + '<div class="dvp-face"><div class="grid">'
      + '<div class="item"><span class="ic">⇥</span>外设接口<span class="n">' + (sd % 5) + "</span></div>"
      + '<div class="cube">◆<div class="t">高危暴露面 ' + nCrit + "</div></div>"
      + '<div class="item"><span class="ic">▤</span>服务端口<span class="n">' + usedP + "</span></div>"
      + '<div class="item"><span class="ic">☷</span>远程登录用户<span class="n">' + (2 + sd % 6) + "</span></div>"
      + '<div class="item"><span class="ic">◈</span>网络层<span class="n">' + (1 + sd % 3) + "</span></div>"
      + "</div></div></div>";

    /* --- 右栏③：资产管控（接入应用按资产厂商 / 网管派生） --- */
    var emsName = (R.meta && R.meta.ems) ? R.meta.ems : "传输网管系统";
    var ctlCard = '<div class="srv-card"><div class="srv-card-title">资产管控</div>'
      + '<div class="dvp-ctl-grid">'
      + '<div class="card"><div class="t">应用: 网元管理</div><div class="d">厂商: ' + esc(dev.vendor || "—") + '</div><div class="link">' + esc(emsName) + "</div></div>"
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + "</div></div>";

    /* 整面板完全替换为装置/服务器概览同款三栏（保留北向接口数据来源脚注） */
    var footer = ov.querySelector(".ap-src");
    ov.innerHTML = '<div class="srv-grid">'
      + '<div class="srv-col">' + infoCard + actCard + "</div>"
      + '<div class="srv-col">' + topoCard + almCard + "</div>"
      + '<div class="srv-col">' + vulCard + faceCard + ctlCard + "</div>"
      + "</div>";
    if (footer) ov.appendChild(footer);
  }

  /* ---------- 初始化 ---------- */
  apOvSdhSwap(); /* SDH 合成台账行：概览换装后再跑填充（被替换节点由各自函数守卫跳过） */
  renderAsset();
  renderRes();
  renderAlarmStat();
  renderAlarms();
  renderVuln();
  renderPerf();
  renderFaceSum();
  renderSrc();
  drawShelf();
  initTabs();
  initPerf();
  initAlarmWindows();

})();


/* ============================================================
   非概览标签页模块（资产模型 / 安全告警 / 脆弱性分析 / 暴露面 / 性能分析）
   数据来源：rack（与概览资源空间图同一份数据，口径不漂移）
   ============================================================ */
(function () {
  "use strict";
  var R = rack;
  function esc(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /* 告警级别样式类（复用本页 .sev.sev-* 体系） */
  function sevCls(lv) {
    return { "紧急告警": "crit", "主要告警": "major", "次要告警": "minor", "提示告警": "warn", "未确定告警": "ind", "清除告警": "clr" }[lv] || "ind";
  }
  /* 告警类型 5 类配色（图表色板） */
  var TP_CLR = { "通信告警": "#1F9D85", "服务质量告警": "#D64545", "环境告警": "#D98B1C", "处理出错告警": "#8064A2", "设备告警": "#3B82C4" };

  /* ---------- ⓪ 北向对象计数回填：所有页面数字统一取自 AP_RACK.stat ---------- */
  (function () {
    var S = R.stat;
    var M = {
      "portsShort": S.ports + "个端口",
      "tsLeft": S.tsUsed + "个",
      "xcShort": S.xc + "条",
      "xcTxt": S.xc + "条（活跃 · 派生 " + S.tsUsed + " 个 VC-4 时隙占用）",
      "tsTxt": "已占用 " + S.tsUsed + " 个 VC-4（在用光口容量 " + S.optCap + "）",
      "portsTxt2": S.ports + "个（在用 " + S.used + " · 空闲 " + S.idle + "）"
    };
    document.querySelectorAll("[data-rk]").forEach(function (el) {
      var v = M[el.getAttribute("data-rk")];
      if (v != null) el.textContent = v;
    });
  })();

  /* ---------- ⓪b 静态身份字段按行回填（data-af；演示网元保持静态文案，不回填） ---------- */
  (function () {
    if (!currentDevice) return;
    var DEVROW2 = currentDevice, R2 = rack, META2 = R2.meta;
    var E2 = window.ResourceTransmissionInventory;
    var slots2 = 0, filled2 = 0, pwr2 = 0, peersSet2 = {};
    R2.shelves.forEach(function (sh) {
      slots2 += sh.slotCount;
      sh.boards.forEach(function (b) {
        if (!b) return;
        filled2++;
        if (b.n === "PWR") pwr2++;
        b.ports.forEach(function (p) { if (p.peer) peersSet2[p.peer] = 1; });
      });
    });
    var sn2 = null, snLinks2 = 0;
    E2.subnets.forEach(function (s3) { if (!sn2 && s3.members.indexOf(DEVROW2.name) > -1) sn2 = s3; });
    if (sn2) E2.subnetLinks.forEach(function (sl) { if (sl.subnet === sn2.name && sl.status === "在用") snLinks2++; });
    var nms2 = null;
    E2.nmsSystems.forEach(function (s4) { if (!nms2 && s4.vendor === DEVROW2.vendor && s4.name.indexOf("备用") === -1) nms2 = s4; });
    var rates2 = {};
    R2.shelves.forEach(function (sh) { sh.boards.forEach(function (b) { if (!b) return; b.ports.forEach(function (p) {
      if (p.status === "在用" && p.tsCap) rates2[p.rate.split(" ")[0]] = 1;
    }); }); });
    var rateList2 = Object.keys(rates2).join("/") || "—";
    var snType2 = sn2 ? sn2.type.replace(/（.*）/, "") : "";
    var snShort2 = sn2 ? sn2.name.split("—")[0] : "—";
    var pmPorts2 = Object.keys(R2.pm || {}).length;
    var online2 = DEVROW2.runState === "运行";
    var M2 = {
      ip: DEVROW2.ip,
      devName: DEVROW2.name,
      model: DEVROW2.model,
      neType: DEVROW2.type + "传输网元",
      ver: DEVROW2.ver,
      vendorName: DEVROW2.vendor + (DEVROW2.vendor.length === 2 ? "通讯" : ""),
      location: DEVROW2.site + DEVROW2.room,
      subnetShort: snShort2,
      subnetAbbr: sn2 ? "(" + snType2 + ")" : "",
      online: online2 ? "在线" : "断连",
      runStateTxt: online2 ? "正常运行" : DEVROW2.runState,
      runStatus: DEVROW2.status,
      amShort: DEVROW2.amShortName || DEVROW2.name,
      amVendor: DEVROW2.amBrand || (DEVROW2.vendor + (DEVROW2.vendor.length === 2 ? "通讯" : "")),
      amOp: DEVROW2.amOp || DEVROW2.status || "在运",
      amCritical: DEVROW2.amCritical ? (DEVROW2.amCritical === "是" ? "关基" : "非关基") : "关基",
      amNetType: DEVROW2.amNetType || (DEVROW2.type + "传输网（" + rateList2 + "）"),
      amOrg: DEVROW2.amOrg || DEVROW2.site.replace(/(变电站|换流站)$/, "") + "供电公司",
      amRegion: DEVROW2.amRegion || DEVROW2.site,
      amSource: DEVROW2.amSource || "未知来源0",
      fullName: DEVROW2.amShortName
        ? (DEVROW2.amRegion || DEVROW2.site) + "_" + (DEVROW2.amOrg || DEVROW2.site) + "_" + (DEVROW2.type === "SDH" ? "SDH传输设备" : DEVROW2.type) + "_" + DEVROW2.amShortName
        : snShort2 + "_" + DEVROW2.site + "_网元_" + DEVROW2.name,
      comm: online2 ? "CS_AVAILABLE（可用）" : "CS_UNAVAILABLE（不可用）",
      netType: DEVROW2.type + "传输网（" + rateList2 + "）",
      region: DEVROW2.site,
      respOrg: DEVROW2.site.replace(/(变电站|换流站)$/, "") + "供电公司",
      subnetTxt: sn2 ? sn2.name + "（" + snType2 + "）" : "—（未接入传输子网）",
      subnetShort2: snShort2,
      subnetTxt2: sn2 ? sn2.name + "（" + snType2 + " · " + sn2.rate + "）" : "—（未接入传输子网）",
      emsTxt: (nms2 ? nms2.name : "传输网管系统") + "（" + DEVROW2.vendor + " 网管 · " + (nms2 ? nms2.ver : "—") + "）",
      emsVerShort: nms2 ? nms2.ver : "—",
      hwRack: "1个机架",
      hwShelf: R2.shelves.length + "个子架",
      hwSlot: slots2 + "个机槽",
      hwBoard: filled2 + "块机盘",
      hwPwr: pwr2 + "个电源",
      hwFan: "2个风扇单元",
      topoN: R2.stat.links + "条",
      topoTxt: R2.stat.links + "条（" + rateList2 + "）",
      subLinkTxt: snLinks2 + "条" + (sn2 ? "（" + snType2 + "）" : ""),
      pmN: (pmPorts2 * 2 + Math.max(0, R2.stat.ports - pmPorts2)) + "个",
      reachFoot: "生产控制大区—Ⅱ区 · " + snShort2 + "内 " + Object.keys(peersSet2).length + " 个对端网元"
    };
    document.querySelectorAll("[data-af]").forEach(function (el) {
      var v = M2[el.getAttribute("data-af")];
      if (v != null) el.textContent = v;
    });
    /* 状态圆点随行状态着色：在线/断连、投运状态四态 */
    var OP_DOT = { "在运": "#138A72", "检修": "#D98B1C", "预接入": "#1677FF", "退运": "#5C6B6B", "在用": "#138A72" };
    document.querySelectorAll("[data-onlinedot]").forEach(function (el) { el.style.background = online2 ? "#138A72" : "#D64545"; });
    document.querySelectorAll("[data-opdot]").forEach(function (el) { el.style.background = OP_DOT[M2.amOp] || "#138A72"; });
    /* 资产模型 dvp 版式：省略显示的值 hover 提示完整内容（回填后取实际文本） */
    document.querySelectorAll("#ap-panel-model .mtree .kv .v, #ap-panel-model .dvp-sec .grid .kv .v").forEach(function (el) {
      if (!el.querySelector(".lk")) el.title = el.textContent;
    });
  })();

  /* ============================================================
     ① 资产模型：左树锚点导航 + 设备资产图（点击机框板卡 → 端口面板 → 端口详情弹窗）
     ============================================================ */
  (function () {
    document.querySelectorAll("#ap-panel-model [data-go]").forEach(function (el) {
      el.addEventListener("click", function () {
        var t = document.getElementById(el.getAttribute("data-go"));
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  })();

  (function () {
    var host = document.getElementById("ap-da-asset");
    if (!host) return;
    var SHELVES = R.shelves;
    var RACK = R.rack;
    var MODELS = R.models;
    /* 厂商铭牌（设备资产图银色机框铭牌条 / 设备头），按画像网元厂商动态取用 */
    var VENDOR_LOGOS = { "中兴": ["ZTE", "中兴"], "华为": ["HUAWEI", "华为"], "烽火": ["FiberHome", "烽火"],
      "阿朗": ["ALCATEL-LUCENT", "阿朗"], "诺基亚贝尔": ["NOKIA Bell", "诺基亚贝尔"], "上海贝尔": ["NOKIA Bell", "上海贝尔"] };
    var VLOGO = VENDOR_LOGOS[R.meta.vendor] || [R.meta.vendor, R.meta.vendor];
    var RS = R.stat;
    var AMETA = R.meta;
    var cur = { shelf: -1, slot: -1 };
    var HINT = "点击机框中的板卡或空槽位：板卡查看端口使用情况、空槽位查看机槽属性；在板卡面板中点击任一端口可查看端口详情";

    function localIdx(sh, slot) { return slot - 1; }
    function boardAt(shelfIdx, slot) {
      var sh = SHELVES[shelfIdx]; if (!sh) return { sh: null, b: null, i: -1 };
      var i = localIdx(sh, slot); return { sh: sh, b: sh.boards[i] || null, i: i };
    }
    function alarmsOf(p) { return (p.alarms || []).filter(function (a) { return a.wf !== "处理完成"; }); }
    function factsHtml(rows) {
      return '<div class="rsc-slot-facts">' + rows.map(function (r) {
        return '<div class="rsc-slot-fact"><span class="rsc-slot-fact-l">' + r[0] + '</span><span class="rsc-slot-fact-v">' + r[1] + "</span></div>";
      }).join("") + "</div>";
    }

    /* ---- 设备资产图（机框槽位，点击可展开板卡/机槽） ---- */
    var tot = 0, warn = 0, empty = 0, kinds = {};
    SHELVES.forEach(function (sh) { sh.boards.forEach(function (b) {
      if (b) { tot++; kinds[b.n] = 1; if (R.hasAlarm(b)) warn++; } else empty++;
    }); });

    function slotHtml(shelfIdx, sh, i) {
      var slot = i + 1, b = sh.boards[i];
      if (!b) {
        return '<div class="chassis-slot is-empty is-clickable" data-shelf="' + shelfIdx + '" data-slot="' + slot + '"'
          + ' title="SLOT ' + slot + ' 空槽位 · EMPTY（点击查看机槽属性）">'
          + '<div class="slot-face"><span class="slot-screws"><i></i><i></i></span>'
          + '<span class="slot-label">空槽位</span><span class="slot-type">假面板</span></div>'
          + '<span class="slot-no">' + slot + "</span></div>";
      }
      var isWarn = R.hasAlarm(b);
      var pc = b.ports.length;
      var real = b.real || b.n;
      return '<div class="chassis-slot is-card is-clickable' + (isWarn ? " is-warn" : "") + '" data-shelf="' + shelfIdx + '" data-slot="' + slot + '"'
        + ' title="SLOT ' + slot + " " + real + "（" + b.spec + "）· " + (pc ? pc + " 个端口" : "无外置端口") + (isWarn ? " · 告警板卡" : "")
        + "（点击查看" + (pc ? "端口使用情况" : "板卡属性") + '）">'
        + '<div class="slot-face"><span class="slot-leds"><i class="led' + (isWarn ? " is-alarm" : " is-run") + '"></i></span>'
        + '<span class="slot-label">' + real + "</span>"
        + '<span class="slot-type">' + (b.spec.length > 6 ? b.spec.slice(0, 6) : b.spec) + "</span>"
        + '<span class="slot-handle"><i></i><i></i></span></div>'
        + '<span class="slot-no">' + slot + "</span></div>";
    }
    /* 顶部区按真实设备形态生成：fan=风扇蜂窝（中兴）、louver=窄风扇条（华为）、
       terminal=端子区格子（烽火 780D，非通风网孔）、vent=窄通风条（阿朗）；未定义按 fan 兜底 */
    function meshHtml(M) {
      var kind = M.meshKind || "fan";
      var inner = "";
      if (kind === "terminal") {
        inner = ["公务端子板", "网管端子板", "时钟端子板", "155M 端子板"].map(function (c) {
          return '<span class="ap-term-cell">' + c + "</span>";
        }).join("");
      }
      return '<div class="ap-mesh is-' + kind + '" style="height:' + M.mesh + 'px" title="' + M.meshNote + '">'
        + inner + "</div>";
    }
    function chassis(shelfIdx, sh) {
      var M = MODELS[sh.model] || MODELS[Object.keys(MODELS)[0]];
      var slots = sh.boards.map(function (_, i) { return slotHtml(shelfIdx, sh, i); }).join("");
      var ear = '<span class="equip-ear"><i></i><i></i></span>';
      var theme = "theme-" + (M.theme || "zte");
      var zone = M.zoneText ? '<div class="ap-sub-zone">' + M.zoneText + "</div>" : "";
      return '<div class="equip equip-real ' + theme + (M.ears ? "" : " is-noear") + '"'
        + ' title="机型模板 ' + M.label + "（" + M.code + "）· " + M.meshNote + '">'
        + (M.ears ? ear : "")
        + '<div class="equip-body">'
        + meshHtml(M)
        + zone
        + '<div class="ap-zte-strip"><span class="ap-zte-logo">' + VLOGO[0] + "<b>" + VLOGO[1] + "</b></span><span class=\"ap-zte-code\">" + M.code + "</span></div>"
        + '<div class="equip-frame"><div class="equip-slots">' + slots + "</div></div>"
        + '<div class="ap-base-strip"><span class="ap-base-dimple"></span><span class="ap-base-dimple"></span>'
        + '<span class="ap-base-label">' + sh.name + " · 子架" + sh.no + " · " + sh.slotCount + "槽</span></div>"
        + "</div>"
        + (M.ears ? ear : "")
        + "</div>";
    }
    /* ---- 左侧：机架视图（北向机架信息，机框自底向上排布，U 标尺） ---- */
    function shelfStats(idx) {
      var sh = SHELVES[idx], filled = 0, warn = 0, ports = 0, used = 0;
      sh.boards.forEach(function (b) {
        if (b) { filled++; if (R.hasAlarm(b)) warn++; }
        ((b && b.ports) || []).forEach(function (p) { ports++; if (p.status === "在用") used++; });
      });
      return { filled: filled, warn: warn, ports: ports, used: used, idle: ports - used, empty: sh.slotCount - filled };
    }
    function gapHtml(from, to) {
      var U = RACK.u, bot = (from - 1) / U * 100, h = (to - from + 1) / U * 100;
      var t = (h / U * 100 >= 30 ? "预留（未安装设备）" : "走线空间");
      return '<div class="ap-rack-gap" style="bottom:' + bot.toFixed(2) + "%;height:" + h.toFixed(2) + '%"><span>' + t + "</span></div>";
    }
    function rackHtml() {
      var U = RACK.u;
      /* 机框自底向上排：按 U 位升序渲染已装机框，空档段绘为预留/走线区 */
      var inner = "", cursor = 1;
      SHELVES.map(function (sh, i) { return { sh: sh, i: i }; })
        .sort(function (a, b) { return a.sh.uStart - b.sh.uStart; })
        .forEach(function (o) {
          var sh = o.sh, st = shelfStats(o.i), M = MODELS[sh.model];
          if (sh.uStart > cursor) inner += gapHtml(cursor, sh.uStart - 1);
          inner += '<button type="button" class="ap-rack-shelf" data-shelf="' + o.i + '"'
            + ' style="bottom:' + ((sh.uStart - 1) / U * 100).toFixed(2) + "%;height:" + (sh.uHeight / U * 100).toFixed(2) + '%"'
            + ' title="' + RACK.name + " · " + sh.name + "（" + M.label + "）· U" + sh.uStart + "–U" + (sh.uStart + sh.uHeight - 1)
            + " · 已装机盘 " + st.filled + "/" + sh.slotCount + (st.warn ? " · 含未闭环告警板卡" : "") + "（点击右侧联动切换设备图）\">"
            + '<span class="ap-rack-shelf-name">' + sh.name + "</span>"
            + "</button>";
          cursor = sh.uStart + sh.uHeight;
        });
      if (cursor <= U) inner += gapHtml(cursor, U);
      return '<div class="ap-rack-head"><div class="ap-rack-name">' + RACK.name
        + '<code title="北向 EquipmentHolder 机架命名属性">' + RACK.dn + "</code></div>"
        + '<div class="ap-rack-sub">' + RACK.site + " · " + RACK.room + " · " + RACK.pos + "</div></div>"
        + '<div class="ap-rack-body"><div class="ap-rack-frame">'
        + '<div class="ap-rack-inner">' + inner + "</div>"
        + "</div></div>";
    }

    /* ---- 右侧：设备视图（按机框所属机型加载机框模型） ---- */
    function devHead(idx) {
      var sh = SHELVES[idx], M = MODELS[sh.model], st = shelfStats(idx);
      return '<div class="ap-dev-head"><span class="ap-dev-model">' + VLOGO[1] + " " + M.label + "</span>"
        + '<span class="ap-dev-code">' + M.code + "</span>"
        + '<span class="ap-dev-pos">' + RACK.name + " · U" + sh.uStart + "–U" + (sh.uStart + sh.uHeight - 1) + " · 子架" + sh.no + "</span>"
        + '<span class="ap-dev-stat">本子架 槽位占用 <span class="sum-strong">' + st.filled + "/" + sh.slotCount + "</span>"
        + " · 告警板卡 <span class=\"sum-strong\">" + st.warn + "</span>"
        + " · 端口 <span class=\"sum-strong\">" + st.ports + "</span>（在用 " + st.used + " · 空闲 " + st.idle + "）</span></div>";
    }
    function renderDevice(idx) {
      cur = { shelf: -1, slot: -1 };
      device.innerHTML = devHead(idx) + chassis(idx, SHELVES[idx]);
      panel.innerHTML = '<div class="rsc-board-hint">' + HINT + "</div>";
      host.querySelectorAll(".ap-rack-shelf").forEach(function (el) {
        el.classList.toggle("is-active", +el.getAttribute("data-shelf") === idx);
      });
    }

    host.innerHTML = '<div class="rsc-asset-title">设备资产图</div>'
      + '<div class="chassis-head">'
      + '<div class="chassis-summary"><b>机架汇总</b> 槽位占用 <span class="sum-strong">' + tot + "/" + (tot + empty) + "</span>"
      + " · 板卡类型 <span class=\"sum-strong\">" + Object.keys(kinds).length + "</span> 种"
      + " · 告警板卡 <span class=\"sum-strong\">" + warn + "</span> 张"
      + " · 空槽位 <span class=\"sum-strong\">" + empty + "</span> 个"
      + " · 端口 <span class=\"sum-strong\">" + RS.ports + "</span> 个（在用 " + RS.used + " · 空闲 " + RS.idle + "）</div>"
      + '<div class="chassis-legend">'
      + '<span class="lg lg-ok"><i class="lg-dot"></i>板卡面板</span>'
      + '<span class="lg lg-warn"><i class="lg-dot"></i>告警板卡</span>'
      + '<span class="lg lg-empty"><i class="lg-dot"></i>空槽位假面板</span>'
      + "</div></div>"
      + '<div class="ap-dev-split">'
      + '<div class="ap-rack">' + rackHtml() + "</div>"
      + '<div class="ap-dev" id="ap-da-device"></div>'
      + "</div>"
      + '<div class="rsc-board-panel" id="ap-da-panel"><div class="rsc-board-hint">' + HINT + "</div></div>";
    var panel = document.getElementById("ap-da-panel");
    var device = document.getElementById("ap-da-device");

    /* 默认加载最底部（U 位最小）的机框 */
    var defIdx = 0;
    SHELVES.forEach(function (sh, i) { if (sh.uStart < SHELVES[defIdx].uStart) defIdx = i; });
    renderDevice(defIdx);

    /* ---- 板卡端口使用情况 ---- */
    function portCell(shelfIdx, slot, b, p) {
      var nm = R.portName(b, slot, p);
      var cls = p.status === "在用" ? "is-used" : "is-idle";
      if (alarmsOf(p).length) cls = "is-alarm";
      var tip = nm + " · " + p.kind + " · " + p.rate + " · " + p.status
        + (p.peer ? " · 物理连接 " + p.peer + " / " + p.peerPort : "")
        + (p.tsCap ? " · VC-4 时隙 " + p.tsUsed + "/" + p.tsCap : "");
      return '<div class="rsc-port is-clickable ' + cls + '" data-port="' + esc(nm) + '" data-shelf="' + shelfIdx + '" data-slot="' + slot + '" data-no="' + p.no + '"'
        + ' title="' + esc(tip) + "（点击查看端口详情）\">"
        + '<span class="rsc-port-latch"></span>'
        + '<span class="rsc-port-cage"><i></i><i></i></span>'
        + '<span class="rsc-port-meta"><span class="rsc-port-led"></span><span class="rsc-port-no">' + p.no + "口</span></span></div>";
    }
    function renderBoard(shelfIdx, slot, b) {
      var cnt = { "在用": 0, "空闲": 0 }, al = 0, linked = 0, tsCap = 0, tsUsed = 0;
      b.ports.forEach(function (p) {
        cnt[p.status] = (cnt[p.status] || 0) + 1;
        if (alarmsOf(p).length) al++;
        if (p.peer) linked++;
        tsCap += p.tsCap; tsUsed += p.tsUsed;
      });
      var util = Math.round(cnt["在用"] / b.ports.length * 100);
      var boardAlm = (b.alarms || []).length
        ? '<div class="rsc-board-subhint" style="border-style: solid;">板卡级告警：'
          + b.alarms.map(function (a) { return a.name + "（" + a.code + " · " + a.lv + " · " + a.wf + "）"; }).join("；") + "</div>" : "";
      return '<div class="rsc-board-view">'
        + '<div class="rsc-board-view-head"><span class="rsc-board-view-title">' + b.n + "（" + b.spec + "）· SLOT " + slot + " · 端口使用情况</span>"
        + '<span class="rsc-board-view-sub">' + b.ports[0].kind + " " + b.ports.length + " 个（" + esc(b.ports[0].rate) + "）</span></div>"
        + '<div class="chassis-head"><div class="chassis-summary">端口总数 <span class="sum-strong">' + b.ports.length + "</span>"
        + " · 在用 <span class=\"sum-strong\">" + cnt["在用"] + "</span>" + (al ? "（含告警 " + al + "）" : "")
        + " · 空闲 <span class=\"sum-strong\">" + cnt["空闲"] + "</span>"
                + " · 利用率 <span class=\"sum-strong\">" + util + "%</span>"
        + " · 已建物理连接 <span class=\"sum-strong\">" + linked + "</span> 个"
        + (tsCap ? " · 已用 VC-4 时隙 <span class=\"sum-strong\">" + tsUsed + "/" + tsCap + "</span>" : " · 无 TDM 时隙结构")
        + "</div>"
        + '<div class="chassis-legend"><span class="lg lg-port-used"><i class="lg-dot"></i>在用</span>'
        + '<span class="lg lg-port-alarm"><i class="lg-dot"></i>告警</span>'
                + '<span class="lg lg-port-idle"><i class="lg-dot"></i>空闲</span></div></div>'
        + '<div class="rsc-board-face">'
        + '<span class="rsc-board-eject"><i></i></span>'
        + '<div class="rsc-board-main">'
        + '<div class="rsc-board-strip"><span class="rsc-board-mark">中兴 · ' + b.n + "（" + b.spec + "）· SLOT " + slot + "</span>"
        + '<span class="rsc-board-barcode"></span></div>'
        + '<div class="rsc-board-ports">' + b.ports.map(function (p) { return portCell(shelfIdx, slot, b, p); }).join("") + "</div>"
        + '</div><span class="rsc-board-eject"><i></i></span></div>'
        + '<div class="rsc-board-subhint">点击面板中的任一端口查看端口详情（端口属性 getAllPTPs · 连接关系 getAllTopologicalLinks · VC-4 时隙占用由 getAllCCs 交叉连接派生，可下钻至 2M / VC-12）</div>'
        + boardAlm + "</div>";
    }
    function renderNoPortBoard(shelfIdx, slot, b) {
      return '<div class="rsc-board-view">'
        + '<div class="rsc-board-view-head"><span class="rsc-board-view-title">' + b.n + "（" + b.spec + "）· SLOT " + slot + " · 板卡属性</span>"
        + '<span class="rsc-board-view-sub">无外置端口</span></div>'
        + '<div class="rsc-board-hint" style="margin-top: 8px;">该板卡在位运行，但北向 getAllPTPs 未返回端口实例（'
        + esc(b.dref || "无外置业务端口") + "），端口数为 0，故无端口面板可展开。</div>"
        + factsHtml([
            ["板卡标识（Equipment）", "/EMS=" + AMETA.ems + "/ManagedElement=" + AMETA.neId + "/EquipmentHolder=/rack=1/shelf=" + (shelfIdx + 1) + "/slot=" + slot + "/Equipment"],
            ["板卡类型 / 规格", b.n + " · " + b.spec],
            ["板卡服务状态（serviceState）", "IN_SERVICE（在服务）"],
            ["板卡软件版本（installedVersion）", b.ver],
            ["板卡序列号（installedSerialNumber）", "ZT" + b.n + String(slot).padStart(3, "0") + "CN"],
            ["端口（PTP）数", "0 个"]
          ])
        + "</div>";
    }
    function renderEmptySlot(shelfIdx, slot) {
      var sh = SHELVES[shelfIdx], i = localIdx(sh, slot);
      var prev = i > 0 ? sh.boards[i - 1] : null, next = i < sh.slotCount - 1 ? sh.boards[i + 1] : null;
      return '<div class="rsc-board-view">'
        + '<div class="rsc-board-view-head"><span class="rsc-board-view-title">SLOT ' + slot + " · 空槽位（EMPTY）· 机槽属性</span>"
        + '<span class="rsc-board-view-sub">' + AMETA.vendor + " " + AMETA.model + "</span></div>"
        + factsHtml([
            ["机槽标识（EquipmentHolder）", "/EMS=" + AMETA.ems + "/ManagedElement=" + AMETA.neId + "/EquipmentHolder=/rack=1/shelf=" + (shelfIdx + 1) + "/slot=" + slot],
            ["机槽类型（holderType）", "slot（机槽/子槽）"],
            ["机槽服务状态（holderState）", "EMPTY（未安装设备）"],
            ["机槽告警上报状态", "上报中"],
            ["父容器机框标识", "/rack=1/shelf=" + (shelfIdx + 1) + "（" + sh.name + "）"],
            ["可接受设备类型（acceptableEquipmentTypeList）", AMETA.accTypes],
            ["相邻槽位", (slot > 1 ? "SLOT " + (slot - 1) + " " + (prev ? "已装 " + prev.n : "空槽位") : "（子框起始槽，无前置槽位）")
              + "；" + (slot < sh.slotCount ? "SLOT " + (slot + 1) + " " + (next ? "已装 " + next.n : "空槽位") : "（子框末槽，无后继槽位）")]
          ])
        + "</div>";
    }

    /* ---- 端口详情（弹窗，字段口径同北向 getAllPTPs） ---- */
    function tsHtml(p) {
      if (!p.tsCap) {
        var why = { "以太口": "GE 端口承载以太业务，无 TDM 时隙结构", "网管口": "管理端口承载 Qx 管理报文，无 TDM 时隙结构",
          "时钟口": "时钟端口承载 2.048MHz 同步信号，无 TDM 时隙结构" }[p.kind] || "该端口类型无 TDM 时隙结构";
        return '<div class="rsc-ts-wrap">非时隙端口（' + p.kind + "）：" + why + "</div>";
      }
      var occ = {}, list = p.tsList || [];
      list.forEach(function (t) { occ[t.ts] = t; });
      var pct = Math.round(list.length / p.tsCap * 100);
      var h = '<div class="rsc-ts-wrap">'
        + '<div class="rsc-ts-head">端口时隙容量 <span class="rsc-ts-strong">' + p.tsCap + "</span> 个 VC-4"
        + "（等效 <span class=\"rsc-ts-strong\">" + (p.tsCap * 63) + "</span> 个 VC-12 / 2M 时隙）"
        + " · 已占用 <span class=\"rsc-ts-strong\">" + list.length + " / " + p.tsCap + "</span>（" + pct + "%）"
        + (list.length ? " · 其中 2M 时隙已用 <span class=\"rsc-ts-strong\">" + p.vc12Used + "</span> 个" : "")
        + '</div><div class="rsc-ts-grid">';
      for (var i = 1; i <= p.tsCap; i++) {
        var t = occ[i];
        h += '<span class="rsc-ts-cell' + (t ? " is-used is-clickable" : "") + '"' + (t ? ' data-vc4="' + i + '"' : "")
          + ' title="VC-4 #' + i + " · " + (t ? ("已占用 · " + t.xc + " ↔ " + t.peer + " VC-4 #" + t.peerTs + " · 承载 2M 时隙 " + t.vc12.length + " 个（点击查看明细）") : "空闲（未配置交叉连接）")
          + '">' + i + "</span>";
      }
      h += "</div>";
      if (list.length) {
        h += '<div class="rsc-ts-list"><span class="rsc-ts-list-t">已占用时隙清单（' + list.length + " 个 VC-4，均由 getAllCCs 交叉连接占用）：</span>"
          + list.map(function (t) {
              return '<span class="rsc-ts-chip">VC-4 #' + t.ts + "<em>" + t.xc + " ↔ " + t.peer + " #" + t.peerTs + "</em></span>";
            }).join("") + "</div>";
      } else {
        h += '<div class="rsc-ts-list">该端口尚未配置交叉连接，' + p.tsCap + " 个 VC-4 时隙全部空闲</div>";
      }
      h += '<div data-role="vc12-host"></div>';
      return h + "</div>";
    }
    function vc12Html(p, ts) {
      var t = null; (p.tsList || []).forEach(function (x) { if (x.ts === ts) t = x; });
      if (!t) return "";
      var occ = {}; t.vc12.forEach(function (v) { occ[v] = 1; });
      var g = "";
      for (var i = 1; i <= 63; i++) {
        g += '<span class="rsc-ts-cell is-sm' + (occ[i] ? " is-used" : "") + '" title="VC-12 #' + i + "（2M）· " + (occ[i] ? "已占用" : "空闲") + '">' + i + "</span>";
      }
      return '<div class="rsc-vc12"><div class="rsc-vc12-h">VC-4 #' + ts + " 内的 2M（VC-12）时隙占用："
        + '<span class="rsc-ts-strong">' + t.vc12.length + " / 63</span> 个，由交叉连接 <span class=\"rsc-ts-strong\">" + t.xc
        + "</span> 与 <span class=\"rsc-ts-strong\">" + t.peer + "</span> VC-4 #" + t.peerTs + " 相连接</div>"
        + '<div class="rsc-ts-grid">' + g + "</div></div>";
    }
    function openPortModal(shelfIdx, slot, no, trigger) {
      var r = boardAt(shelfIdx, slot), b = r.b; if (!b) return;
      var p = null; b.ports.forEach(function (x) { if (x.no === no) p = x; });
      if (!p) return;
      var al = alarmsOf(p), nm = R.portName(b, slot, p);
      var kindLabel = { "光口": (AMETA.neType === "SDH" ? "SDH 光接口" : "OTN 光接口"), "以太口": "以太网接口", "网管口": "管理接口", "时钟口": "时钟接口", "电口": "SDH 电接口" }[p.kind] || p.kind;
      var rows = [
        ["端口名称（PTP）", nm],
        ["端口序号", "第 " + p.no + " 口"],
        ["端口标识（NamingAttributes）", "/EMS=" + AMETA.ems + "/ManagedElement=" + AMETA.neId + "/PTP=/rack=1/shelf=" + (shelfIdx + 1) + "/slot=" + slot + "/port=" + p.no],
        ["端口类型（type）", p.type + "（" + kindLabel + "）"],
        ["端口速率", p.rate],
        ["端口方向（direction）", p.status === "空闲" ? "D_NA（未定向，未配置业务）" : "D_BIDIRECTIONAL（双向）"],
        ["端口服务状态", p.status === "在用" ? "TPCS_IN_SERVICE（在服务）" : "TPCS_OUT_OF_SERVICE（不在服务）"],
        ["连接状态（connectionState）", p.peer ? "TPCS_CONNECTED（已连接）" : "TPCS_NOT_CONNECTED（未连接）"],
        ["端口友好名称", AMETA.vendor + " " + AMETA.model + " 子架" + SHELVES[shelfIdx].no + " " + slot + "槽-" + p.no + "口 " + p.rate],
        ["所有者（owner）", AMETA.dev],
        ["入 / 出端口业务指示符", p.status === "在用" ? "SVC_ANY（任意业务）" : "—"],
        ["端口终结方式", p.term],
        ["传输参数列表（transmissionParams）", esc(p.tx)],
        ["保护相关终端点标识", "—（无，环网保护由 SNC/SNCP 承载）"],
        ["是否边界点（edgePoint）", p.boundary ? "是" : "否"],
        ["时隙占用（VC-4）", p.tsCap
          ? (p.tsUsed + " / " + p.tsCap + " 个 VC-4 已占用（等效 2M 时隙 " + p.vc12Used + " / " + (p.tsCap * 63) + "）")
          : "—（非时隙端口，无 TDM 时隙结构）"],
        ["端口告警状态", al.length
          ? "有未清除告警 " + al.length + " 条：" + al.map(function (a) { return a.name + "（" + a.code + " · " + a.lv + "）"; }).join("；")
          : "正常（无未清除告警）"],
        ["所属板卡", b.n + " · SLOT " + slot + "（" + SHELVES[shelfIdx].name + "）"],
        ["板卡规格", b.spec + " · 软件 " + b.ver],
        ["所属设备", AMETA.dev + "（" + AMETA.vendor + " " + AMETA.model + "）"],
        ["所属子网", AMETA.subnet],
        ["物理连接", p.peer
          ? "已连接 · " + esc(p.peer) + " / " + esc(p.peerPort) + "（getAllTopologicalLinks 本端锚点）"
          : "—（未连接，纤芯空闲）"],
        ["接口字段", "端口属性 getAllPTPs / 拓扑连接 getAllTopologicalLinks / 交叉连接 getAllCCs"]
      ];
      var almHtml = al.length
        ? '<div class="da-sub-t">关联告警（NT_ALARM）</div><table class="da-alm"><thead><tr>'
          + "<th>告警级别</th><th>告警原因</th><th>原因码</th><th>处理状态</th></tr></thead><tbody>"
          + al.map(function (a) {
              return '<tr><td><span class="sev sev-' + sevCls(a.lv) + '">' + a.lv + "</span></td><td>" + a.name + "</td>"
                + '<td class="code">' + a.code + "</td><td>" + a.wf + "</td></tr>";
            }).join("")
          + "</tbody></table>" : "";
      var html = '<div class="da-grid">' + rows.map(function (field) {
        return '<div class="da-it"><span class="k">' + field[0] + '</span><span class="v">' + field[1] + "</span></div>";
      }).join("") + "</div>" + '<div class="da-sub-t">时隙占用（VC-4 / VC-12）</div>' + tsHtml(p) + almHtml;
      var pane = window.PlatformContentLayers.openInline("端口详情 · " + nm, html, trigger);
      pane?.addEventListener("click", function (event) {
        var cell = event.target.closest(".rsc-ts-cell.is-clickable[data-vc4]");
        var details = pane.querySelector('[data-role="vc12-host"]');
        if (!cell || !details) return;
        var selected = details.dataset.ts === cell.dataset.vc4;
        details.innerHTML = selected ? "" : vc12Html(p, Number(cell.dataset.vc4));
        details.dataset.ts = selected ? "" : cell.dataset.vc4;
        pane.querySelectorAll(".rsc-ts-cell.is-sel").forEach(function (item) { item.classList.remove("is-sel"); });
        cell.classList.toggle("is-sel", !selected);
      });
    }

    /* ---- 交互：板卡 / 空槽位 → 面板；端口 → 端口详情 ---- */
    function markActive(el) {
      host.querySelectorAll(".chassis-slot.is-active").forEach(function (x) { x.classList.remove("is-active"); });
      if (el) el.classList.add("is-active");
    }
    host.addEventListener("click", function (e) {
      var rkEl = e.target.closest ? e.target.closest(".ap-rack-shelf") : null;
      if (rkEl) { renderDevice(+rkEl.getAttribute("data-shelf")); return; }
      var el = e.target.closest ? e.target.closest(".chassis-slot[data-slot]") : null;
      if (!el) return;
      var shelfIdx = +el.getAttribute("data-shelf"), slot = +el.getAttribute("data-slot");
      if (cur.shelf === shelfIdx && cur.slot === slot) {
        cur = { shelf: -1, slot: -1 }; markActive(null);
        panel.innerHTML = '<div class="rsc-board-hint">' + HINT + "</div>";
        return;
      }
      cur = { shelf: shelfIdx, slot: slot };
      markActive(el);
      var r = boardAt(shelfIdx, slot), b = r.b;
      panel.innerHTML = b
        ? (b.ports.length ? renderBoard(shelfIdx, slot, b) : renderNoPortBoard(shelfIdx, slot, b))
        : renderEmptySlot(shelfIdx, slot);
    });
    panel.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest(".rsc-port[data-port]") : null;
      if (!el) return;
      openPortModal(+el.getAttribute("data-shelf"), +el.getAttribute("data-slot"), +el.getAttribute("data-no"), el);
    });
  })();

  /* 传输告警使用资源台账中与当前网元明确关联的记录。 */
  (function () {
    var root = document.getElementById("ap-panel-alm");
    var securityList = document.getElementById("almsub-sec");
    var runningList = document.getElementById("almsub-run");
    var records = rack.almList.filter(function (row) { return row.dev === currentDevice.name; }).map(function (row, index) {
      return {
        id: currentDevice.neId + "-alarm-" + index,
        sourceSeverity: row.level,
        objectType: row.objType,
        deviceName: row.dev,
        position: row.pos,
        reason: row.reason,
        probableCause: row.code,
        categoryLabel: row.type,
        occurredAt: row.st,
        clearedAt: row.lt || "",
        description: row.desc
      };
    });
    var table = window.PortraitTransmissionAlarms;
    runningList.innerHTML = table.render({ source: { snapshotTime: "2026-09-12 12:00:00" }, alarms: records });
    table.bind(runningList);
    root.querySelectorAll("[data-almsub]").forEach(function (button) {
      button.addEventListener("click", function () {
        var showSecurity = button.dataset.almsub === "sec";
        root.querySelectorAll("[data-almsub]").forEach(function (tab) {
          tab.classList.toggle("active", tab === button);
          tab.setAttribute("aria-selected", String(tab === button));
        });
        securityList.hidden = !showSecurity;
        runningList.hidden = showSecurity;
      });
    });
  })();

  /* ============================================================
     ③ 脆弱性分析标签页：六维评估 / 安全评分 / 历史评估（数据取自 AP_RACK）
     ============================================================ */
  (function () {
    var root = document.getElementById("ap-panel-vul");
    if (!root) return;

    /* 六维评估模型与风险分析明细统一取自 assessment（与概览「脆弱性评估」卡同一口径） */
    var V = assessment;
    var DIMS = V.dims, OV = V.score, verdictTxt = V.verdict, ROWS = V.rows, RES_TXT = V.resTxt;

    /* 评分历史：演示网元为固定演示值；按行生成时由当前评分确定性回推（时间轴对齐台账告警 2026-09-10 起） */
    var HIST = currentDevice ? (function () {
      var h1 = Math.min(100, OV + 1), h2 = Math.min(100, OV + 2);
      return [
        { score: OV, time: "2026-09-11 12:00:00", tr: "down", dl: "-1分", note: "本次评估：未闭环告警（" + (assessment.lvStr || "无") + "）触发手动复评，运行情况维度下降" },
        { score: h1, time: "2026-09-11 02:00:03", tr: "flat", dl: "0分", note: "周期评估（告警发生前）" },
        { score: h1, time: "2026-09-04 02:00:07", tr: "up", dl: "+1分", note: "周期评估：策略配置整改后回升" },
        { score: h2, time: "2026-08-28 02:00:12", tr: "flat", dl: "0分", note: "周期评估" },
        { score: h2, time: "2026-08-21 02:00:09", tr: "flat", dl: "0分", note: "周期评估" }
      ];
    })() : [
      { score: OV, time: "2026-09-24 12:00:00", tr: "down", dl: "-2分", note: "本次评估：09:41 西城甲线东向光缆中断（R_LOS 紧急告警）触发手动复评，运行情况维度下降" },
      { score: 84, time: "2026-09-24 02:00:03", tr: "flat", dl: "0分", note: "周期评估（告警发生前）" },
      { score: 84, time: "2026-09-17 02:00:07", tr: "up", dl: "+1分", note: "周期评估：策略配置整改后回升" },
      { score: 83, time: "2026-09-10 02:00:12", tr: "flat", dl: "0分", note: "周期评估" },
      { score: 83, time: "2026-09-03 02:00:09", tr: "flat", dl: "0分", note: "周期评估" }
    ];
    var TR_TXT = { up: "环比上升", flat: "环比持平", down: "环比下降" };

    /* 评估维度雷达（六维 · 得分多边形） */
    var CX = 106, CY = 102, RR = 64;
    function rpt(di, r) {
      var ang = di * 60 * Math.PI / 180;
      return [(CX + r * Math.sin(ang)).toFixed(1), (CY - r * Math.cos(ang)).toFixed(1)];
    }
    function scoreClr(s) { return s >= 90 ? "#138A72" : s >= 80 ? "#1F9D85" : s >= 60 ? "#D98B1C" : "#D64545"; }
    function renderRadar() {
      var grid = [0.25, 0.5, 0.75, 1].map(function (k) {
        var pts = []; for (var i = 0; i < 6; i++) pts.push(rpt(i, RR * k).join(","));
        return '<polygon points="' + pts.join(" ") + '" fill="none" stroke="#DCE5E4" stroke-width="1"/>';
      }).join("");
      var axes = []; for (var i = 0; i < 6; i++) { var p = rpt(i, RR); axes.push('<line x1="' + CX + '" y1="' + CY + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#E8EEEE" stroke-width="1"/>'); }
      var LBL = [
        { nx: CX, ny: CY - RR - 16, an: "middle", sx: CX, sy: CY - RR - 7 },
        { nx: CX + RR * 0.87 + 7, ny: CY - RR * 0.5 - 6, an: "start", sx: CX + RR * 0.87 + 7, sy: CY - RR * 0.5 + 4 },
        { nx: CX + RR * 0.87 + 7, ny: CY + RR * 0.5 + 2, an: "start", sx: CX + RR * 0.87 + 7, sy: CY + RR * 0.5 + 12 },
        { nx: CX, ny: CY + RR + 16, an: "middle", sx: CX, sy: CY + RR + 25 },
        { nx: CX - RR * 0.87 - 7, ny: CY + RR * 0.5 + 2, an: "end", sx: CX - RR * 0.87 - 7, sy: CY + RR * 0.5 + 12 },
        { nx: CX - RR * 0.87 - 7, ny: CY - RR * 0.5 - 6, an: "end", sx: CX - RR * 0.87 - 7, sy: CY - RR * 0.5 + 4 }
      ];
      var labels = DIMS.map(function (d, i) {
        var L = LBL[i], c = scoreClr(d.score);
        return '<text x="' + L.nx + '" y="' + L.ny + '" text-anchor="' + L.an + '" font-size="9.5" fill="#5C6B6B">' + d.name
          + "<title>评估维度 " + d.name + "：" + d.score + " 分 / 权重 " + d.w + "%　" + d.ev + "</title></text>"
          + '<text x="' + L.sx + '" y="' + L.sy + '" text-anchor="' + L.an + '" font-size="9" font-family="Consolas,monospace" fill="' + c + '">' + d.score + "</text>";
      }).join("");
      var vp = DIMS.map(function (d, i) { return rpt(i, RR * d.score / 100).join(","); }).join(" ");
      var dots = DIMS.map(function (d, i) {
        var p = rpt(i, RR * d.score / 100);
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="#FFFFFF" stroke="#138A72" stroke-width="1.3"/>'
          + "<title>" + d.name + " " + d.score + " 分（权重 " + d.w + "%）　" + d.ev + "</title>";
      }).join("");
      root.querySelector("[data-role=\"radar\"]").innerHTML =
        '<svg viewBox="0 0 212 200" preserveAspectRatio="xMidYMid meet">' + grid + axes
        + '<g class="radar-poly"><polygon points="' + vp + '" fill="rgba(19,138,114,.14)" stroke="#138A72" stroke-width="1.6"/>' + dots + "</g>" + labels + "</svg>";
    }

    /* 安全评分仪表盘（240° 环形，0~100 分段着色） */
    var GX = 115, GY = 122, GR = 82;
    function gpt(g, r) {
      var th = (210 - 2.4 * g) * Math.PI / 180;
      return [(GX + r * Math.cos(th)).toFixed(2), (GY - r * Math.sin(th)).toFixed(2)];
    }
    function garc(g0, g1, r) {
      var p0 = gpt(g0, r), p1 = gpt(g1, r);
      return "M" + p0[0] + " " + p0[1] + " A" + r + " " + r + " 0 " + ((2.4 * (g1 - g0)) > 180 ? 1 : 0) + " 1 " + p1[0] + " " + p1[1];
    }
    var GB = [[0, 60, "#D64545"], [60, 80, "#D98B1C"], [80, 90, "#E3B341"], [90, 100, "#138A72"]];
    function renderGauge() {
      var bg = GB.map(function (b) { return '<path d="' + garc(b[0], b[1], GR) + '" fill="none" stroke="' + b[2] + '" stroke-width="10" opacity=".22"/>'; }).join("");
      var val = GB.map(function (b) {
        var s = Math.max(b[0], 0), e = Math.min(b[1], OV);
        return e > s ? '<path d="' + garc(s, e, GR) + '" fill="none" stroke="' + b[2] + '" stroke-width="10" opacity=".95"/>' : "";
      }).join("");
      var ticks = [0, 20, 40, 60, 80, 100].map(function (g) {
        var p0 = gpt(g, GR + 8), p1 = gpt(g, GR + 13), lp = gpt(g, GR + 21);
        return '<line x1="' + p0[0] + '" y1="' + p0[1] + '" x2="' + p1[0] + '" y2="' + p1[1] + '" stroke="#A7B3B2" stroke-width="1"/>'
          + '<text x="' + lp[0] + '" y="' + (+lp[1] + 2.5) + '" text-anchor="middle" font-size="7" fill="#5C6B6B" font-family="Consolas,monospace">' + g + "</text>";
      }).join("");
      var mk = gpt(OV, GR);
      root.querySelector("[data-role=\"gauge\"]").innerHTML =
        '<svg viewBox="0 0 230 152">' + bg + val + ticks
        + '<circle cx="' + mk[0] + '" cy="' + mk[1] + '" r="5" fill="#FFFFFF" stroke="#1F2D2D" stroke-width="1.4"><title>当前评分 ' + OV + " / 100（" + verdictTxt + "）</title></circle>"
        + '<text x="' + GX + '" y="' + (GY - 2) + '" text-anchor="middle" font-size="34" font-family="Consolas,monospace" font-weight="600" fill="#1F2D2D" data-role="gnum">0</text>'
        + '<text x="' + GX + '" y="' + (GY + 14) + '" text-anchor="middle" font-size="10" fill="#5C6B6B" letter-spacing="2">安 全 评 分</text>'
        + '<text x="' + GX + '" y="' + (GY + 30) + '" text-anchor="middle" font-size="7.5" fill="#A7B3B2">0-60 低危 · 60-80 中危 · 80-90 关注 · 90-100 安全</text></svg>';
    }

    function dimScore(name) { var d = DIMS.filter(function (x) { return x.name === name; })[0]; return d ? d.score : "—"; }
    function renderList() {
      root.querySelector("[data-role=\"hist-list\"]").innerHTML = HIST.map(function (h) {
        var dcls = h.tr === "up" ? "up" : h.tr === "down" ? "down" : "flat";
        var sym = h.tr === "up" ? "▲" : h.tr === "down" ? "▼" : "—";
        return '<div class="hist-row" title="' + h.note + '">'
          + '<span class="sc">' + h.score + "</span>"
          + '<span class="tm">' + h.time + "</span>"
          + '<span class="tr">' + TR_TXT[h.tr] + " " + sym + "</span>"
          + '<span class="dl ' + dcls + '">' + h.dl + "</span></div>";
      }).join("");
      root.querySelector("[data-role=\"hist-badge\"]").textContent = HIST.length;

      root.querySelector("[data-role=\"vul-rows\"]").innerHTML = ROWS.map(function (r, k) {
        return '<tr data-cat="' + r.cat + '" title="评估维度 ' + r.dim + "（" + dimScore(r.dim) + ' 分）">'
          + "<td>" + (k + 1) + "</td>"
          + "<td>" + r.dim + '<span class="vul-score">' + dimScore(r.dim) + "</span></td>"
          + "<td>" + r.risk + "</td>"
          + "<td>" + r.req + "</td>"
          + '<td class="desc" title="' + r.ana + '">' + r.ana + "</td>"
          + '<td><span class="vr-badge ' + r.res + '">' + RES_TXT[r.res] + "</span></td>"
          + "</tr>";
      }).join("");

      root.querySelector("[data-role=\"verdict\"]").textContent = verdictTxt;
      root.querySelector("[data-role=\"verdict-sub\"]").textContent =
        "综合评分 " + OV + " / 100（≥90 安全性高 · 80~89 较高 · 70~79 中等 · <70 需整改）；加权口径：系统配置 20% · 漏洞风险 20% · 运行情况 20% · 安全防护 15% · 口令强度 15% · 自主可控 10%";
      root.querySelector("[data-role=\"vul-note\"]").textContent =
        "评估维度 6 · 检查项 " + ROWS.length + " · 综合评分 " + OV + " / 100 · 数据来源：getAllPTPs / getAllCCs / getAllTopologicalLinks / NT_TCA / getAllEMSInfo";
      root.querySelector("[data-role=\"vul-tbl-note\"]").textContent =
        "评估要求：必检项 = 周期核查项，非必检项按设备类型选检；评估结果：合格 / 预警 / 不合格（运行情况维度存在未闭环告警判为预警）";
    }

    function animate() {
      var box = root.querySelector(".radar-box");
      box.classList.remove("vul-anim"); void box.offsetWidth; box.classList.add("vul-anim");
      var el = root.querySelector("[data-role=\"gnum\"]"); if (!el) return;
      var t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var k = Math.min((ts - t0) / 900, 1);
        k = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(OV * k);
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    document.getElementById("ap-tabbar").addEventListener("click", function (e) {
      var t = e.target.closest(".ap-tab");
      if (t && (t.getAttribute("data-ap-tab") === "vul" || t.getAttribute("data-ap-tab") === "baseline")) setTimeout(animate, 60);
    });

    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "vul-run") {
        animate();
        root.querySelector("[data-role=\"assess-time\"]").textContent = "2026-09-24 12:00:00";
      }
      if (act === "chk-run") root.querySelector("[data-role=\"chk-time\"]").textContent = "2026-09-24 12:00:00";
      if (act === "scan-run") root.querySelector("[data-role=\"scan-time\"]").textContent = "2026-09-24 12:00:00";
      if (act === "chk-res" || act === "scan-res") {
        var tbl = root.querySelector(".vuln-tbl .tbl-wrap");
        tbl.scrollTop = 0;
        var rows = root.querySelectorAll("[data-role=\"vul-rows\"] tr" + (act === "scan-res" ? "[data-cat=\"scan\"]" : ""));
        rows.forEach(function (tr) {
          tr.classList.remove("vul-flash"); void tr.offsetWidth; tr.classList.add("vul-flash");
        });
      }
    });

    renderRadar(); renderGauge(); renderList();
  })();

  /* ============================================================
     ④ 暴露面标签页：暴露面统计 / 开放端口（筛选+告警详情弹窗）/ 网络可达
     ============================================================ */
  (function () {
    var root = document.getElementById("ap-panel-face");
    if (!root) return;

    var META = R.meta, DEVROW_F = currentDevice;
    var E_SEG_BY_NAME = (window.ResourceTransmissionInventory || {}).segmentByName || {};
    /* 拓扑连接（getAllTopologicalLinks）：本端 PTP ↔ 对端 PTP */
    var LINKS = [];
    R.shelves.forEach(function (sh, shIdx) {
      sh.boards.forEach(function (b, i) {
        if (!b) return;
        var slot = i + 1;
        b.ports.forEach(function (p) {
          if (!p.peer) return;
          LINKS.push({
            id: "TL-" + (2001 + LINKS.length),
            aEnd: R.portName(b, slot, p), zEnd: p.peerPort, zNE: p.peer,
            rate: p.rate.split(" ")[0], rateFull: p.rate, dir: "CD_BI", dirCn: "双向", owner: META.dev,
            eng: p.eng || null, zBoard: p.zBoard || null,
            shelf: shIdx + 1, slot: slot, portNo: p.no, board: b
          });
        });
      });
    });
    LINKS.forEach(function (L) { L.live = (R.byName[L.aEnd].alarms || []).some(function (x) { return x.wf !== "处理完成"; }); });

    /* 开放端口 = 在用 PTP；有拓扑连接的端口评估为高危，其余为站内接入 */
    var FP = [];
    R.shelves.forEach(function (sh, shIdx) {
      sh.boards.forEach(function (b, i) {
        if (!b) return;
        var slot = i + 1;
        b.ports.forEach(function (p) {
          if (p.status !== "在用") return;
          var nm = R.portName(b, slot, p), link = null;
          LINKS.forEach(function (L) { if (L.aEnd === nm) link = L; });
          var f, label;
          if (link) { f = "high"; label = "高危"; }
          else if (p.kind === "网管口" || p.kind === "时钟口") { f = "mid"; label = "中危"; }
          else { f = "oth"; label = "低危"; }
          var tip = {
            high: "该端口为拓扑连接（getAllTopologicalLinks）本端锚点，与外部网元直连、暴露于光缆线路，存在光缆被搭接 / 窃取业务的风险",
            mid: "站内管理 / 同步面端口（Qx 网管 · 2048kHz 时钟），无拓扑连接，仅站内设备可达",
            oth: "站内以太网支路端口（EPE1 GE），无拓扑连接，仅接入站内业务网"
          }[f];
          FP.push({ nm: nm, kind: p.kind, f: f, label: label, tip: tip, link: link, live: (p.alarms || []).some(function (x) { return x.wf !== "处理完成"; }),
            alarms: (p.alarms || []), board: b.spec, slot: slot, shelf: shIdx + 1, shelfName: sh.name, portNo: p.no });
        });
      });
    });

    var TYPE_SPEC = {};
    R.shelves.forEach(function (sh) { sh.boards.forEach(function (b) { if (b) TYPE_SPEC[b.n] = b.spec; }); });
    var SELF_NE = META.dev;
    /* 简称：去「辽阳」前缀 + 去「-SDH-xx / -OTN-xx」网元序号后缀（演示 / 按行生成通用） */
    function tinyNE(n) { return String(n).replace(/^辽阳/, "").replace(/-(SDH|OTN)-\d+$/, ""); }
    /* 网元显示名：资产管理 SDH 合成网元（名称含「_SDH传输设备_」）取所属站点，引擎网元走 tinyNE */
    function amRegionOf(n) { var m = /^[^_]+_([^_]+)_/.exec(String(n)); return m ? m[1] : String(n); }
    function neDisp(n) { return /_(SDH传输设备|中兴S385设备|华为OptiX OSN 3500设备|烽火780D设备|阿朗1660设备)_\d+$/.test(String(n)) ? amRegionOf(n) : tinyNE(n); }
    /* 设备名称分行：资产管理台账行（单位_站点_类型_序号）拆两行显示，引擎网元走 tinyNE 单行 */
    function amNameLines(n) {
      var s = String(n), parts = s.split("_");
      if (parts.length >= 4 && parts[parts.length - 2].indexOf("传输设备") > -1) {
        return [parts.slice(0, 2).join("_"), parts.slice(2).join("_")];
      }
      return [tinyNE(s)];
    }
    var CODE_SPEC = { OL64: "STM-64 光线路板", OL16: "STM-16 光线路板", SL1O: "STM-1 光接口板", EPE1: "以太网接口板（GE）",
      STG: "时钟板", OTU2: "OTU2 线路板（10G）", OTS: "OTS 光终端板（10G）", EDFA: "光放大板（EDFA）", OSC: "光监控板（OSC）" };
    function boardOfPort(pn) { var pre = String(pn).split("-")[0]; return TYPE_SPEC[pre] || CODE_SPEC[pre] || "—"; }

    /* ---------- 物理连接台账（本网元 8 条拓扑连接 ↔ 8 条光路）----------
       两端端口取自端口台账（与端口详情同源），
       光缆 / 光缆段 / 纤芯 / ODF 成端为本地线路台账（与「资源管理-物理连接」同一字段口径） */
    var PHY_SRC = [
      { cable: "西城甲线光缆", seg: "西城甲线光缆-1段", cores: 48, tx: 1, rx: 2, odfA: "辽阳220kV变 ODF-01", odfZ: "辽阳西城变 ODF-01" },
      { cable: "西城乙线光缆", seg: "西城乙线光缆-1段", cores: 48, tx: 3, rx: 4, odfA: "辽阳220kV变 ODF-01", odfZ: "辽阳西城变 ODF-02" },
      { cable: "十里河线光缆", seg: "十里河线光缆-1段", cores: 48, tx: 5, rx: 6, odfA: "辽阳220kV变 ODF-02", odfZ: "辽阳十里河变 ODF-01" },
      { cable: "十里河线光缆", seg: "十里河线光缆-2段", cores: 72, tx: 7, rx: 8, odfA: "辽阳220kV变 ODF-02", odfZ: "辽阳十里河变 ODF-02" },
      { cable: "小屯线光缆", seg: "小屯线光缆-1段", cores: 24, tx: 3, rx: 4, odfA: "辽阳220kV变 ODF-03", odfZ: "辽阳小屯变 ODF-01" },
      { cable: "马长岭线光缆", seg: "马长岭线光缆-1段", cores: 48, tx: 9, rx: 10, odfA: "辽阳220kV变 ODF-03", odfZ: "辽阳马长岭变 ODF-01" },
      { cable: "灯塔线光缆", seg: "灯塔线光缆-1段", cores: 96, tx: 11, rx: 12, odfA: "辽阳220kV变 ODF-04", odfZ: "辽阳灯塔变 ODF-01" },
      { cable: "唐马寨线光缆", seg: "唐马寨线光缆-1段", cores: 48, tx: 13, rx: 14, odfA: "辽阳220kV变 ODF-04", odfZ: "辽阳唐马寨变 ODF-01" }
    ];
    var NE_ID = {
      "辽阳220kV变-SDH-01": "NE-YY-220-01", "辽阳西城变-SDH-01": "NE-XC-110-01",
      "辽阳十里河变-SDH-01": "NE-SLH-110-01", "辽阳小屯变-SDH-01": "NE-XT-110-01",
      "辽阳马长岭变-SDH-01": "NE-MCL-110-01", "辽阳灯塔变-SDH-01": "NE-DT-110-01",
      "辽阳唐马寨变-SDH-01": "NE-TMZ-110-01"
    };
    function neIdOf(ne) {
      if (NE_ID[ne]) return NE_ID[ne];
      /* 按行生成：对端网元标识取引擎台账 neId（NE-<类型>-<序号>） */
      var dv = null;
      ((window.ResourceTransmissionInventory || {}).devices || []).forEach(function (d) { if (!dv && d.name === ne) dv = d; });
      return (dv && dv.neId) || String(ne).replace(/^辽阳/, "NE-");
    }
    function portSeg(pn) {
      var m = /-(\d+)-(\d+)$/.exec(String(pn));
      return m ? { slot: +m[1], no: +m[2] } : { slot: 1, no: 1 };
    }
    var PHYS = LINKS.map(function (L, i) {
      var zz = portSeg(L.zEnd);
      var base = {
        topoId: L.id,
        friendly: SELF_NE + " ↔ " + L.zNE + " 光路",
        startId: neIdOf(SELF_NE) + " /shelf=" + L.shelf + " /slot=" + L.slot + " /port=" + L.portNo,
        endId: neIdOf(L.zNE) + " /shelf=1 /slot=" + zz.slot + " /port=" + zz.no,
        aPort: L.aEnd, zPort: L.zEnd, zNE: L.zNE,
        aRate: L.rateFull || L.rate, zRate: L.rateFull || L.rate,
        status: L.live ? "告警" : "在用",
        shelf: L.shelf, slot: L.slot, portNo: L.portNo,
        aBoard: L.board.n, aBoardSpec: L.board.spec, zBoard: L.zBoard || boardOfPort(L.zEnd)
      };
      if (DEVROW_F && L.eng) {
        /* 按行生成：光缆 / 光缆段 / 纤芯 / ODF 成端取引擎物理连接台账（与「资源管理-物理连接」同源同字段） */
        var g = L.eng;
        base.name = g.name;
        base.direction = g.direction || "双向（一发一收）";
        base.owner = g.owner || "国网辽阳供电公司通信班";
        base.aOdf = g.aOdf; base.zOdf = g.zOdf;
        base.cable = g.cable; base.seg = g.seg;
        base.core = g.core; base.zCore = g.zCore;
        base.topoExtra = "一发一收，双纤直连（TX / RX 成对）";
        var sg = E_SEG_BY_NAME[g.seg];
        base.cores = sg ? sg.cores : 48;
        return base;
      }
      if (DEVROW_F && !L.eng) {
        /* 资产管理 SDH 合成网元：线路台账按两端所属站点确定性生成（环形 + 跨环短接） */
        var rgA = amRegionOf(SELF_NE), rgZ = amRegionOf(L.zNE);
        var amCores = 24 + (i % 3) * 24, amC1 = 1 + (i * 2) % (amCores - 2), amC2 = amC1 + 1;
        base.name = "光路-" + rgA + "-" + (301 + i);
        base.direction = "双向（一发一收）";
        base.owner = rgA + "通信运维班组";
        base.cable = rgA + "—" + rgZ + "光缆";
        base.seg = base.cable + "-1段";
        base.cores = amCores; base.core = amC1 + "芯"; base.zCore = amC2 + "芯";
        base.aOdf = rgA + " ODF-0" + (1 + i % 4) + "-" + amC1 + "芯成端";
        base.zOdf = rgZ + " ODF-0" + (1 + (i + 1) % 4) + "-" + amC2 + "芯成端";
        base.topoExtra = "一发一收，双纤直连（TX / RX 成对）";
        return base;
      }
      /* 演示网元：本地线路台账 */
      var s = PHY_SRC[i % PHY_SRC.length];
      base.name = "光路-YY-" + (201 + i);
      base.direction = "双向（一发一收）";
      base.owner = "国网辽阳供电公司通信班";
      base.aOdf = s.odfA + "-" + s.tx + "芯成端"; base.zOdf = s.odfZ + "-" + s.rx + "芯成端";
      base.cable = s.cable; base.seg = s.seg; base.cores = s.cores; base.core = s.tx + "芯"; base.zCore = s.rx + "芯";
      base.topoExtra = "一发一收，双纤直连（TX / RX 成对）";
      return base;
    });
    var PHYS_BY_TOPO = {};
    PHYS.forEach(function (c) { PHYS_BY_TOPO[c.topoId] = c; });
    R.phys = PHYS;

    var CUR = [];                     /* 开放端口列表当前全集（对外拓扑连接） */
    var ALM_SVG = '<svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true">'
      + '<path d="M8 2.1 14.6 14H1.4z" fill="currentColor" opacity=".3"/>'
      + '<path d="M8 2.1 14.6 14H1.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
      + '<path d="M8 6.3v3.4M8 11.5v1.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    function almIcon(al, k) {
      if (!al || !al.length) return "";
      var open = al.filter(function (a) { return a.wf !== "处理完成"; }).length;
      var tip = open
        ? "本端端口存在 " + open + " 条未闭环告警，点击查看告警详情"
        : "本端端口存在 " + al.length + " 条历史告警（均已处理完成），点击查看告警详情";
      return '<span class="fp-alm-ic' + (open ? "" : " is-clear") + '" data-alm="' + k + '" role="button" tabindex="0"'
        + ' aria-label="端口告警详情" title="' + tip + '">' + ALM_SVG + "</span>";
    }

    /* 开放端口列表取本网元对外拓扑连接。 */
    function renderFP() {
      CUR = FP.filter(function (r) { return !!r.link; });
      var D = "—";
      var tbody = root.querySelector('[data-role="fp-rows"]');
      tbody.innerHTML = CUR.map(function (r, gi) {
        var L = r.link, c = L ? PHYS_BY_TOPO[L.id] : null;
        var conn = L ? (neDisp(SELF_NE) + "↔" + neDisp(L.zNE)) : D;
        var connTip = L ? (SELF_NE + " ↔ " + L.zNE + "（拓扑连接 " + L.id + " · " + L.rate + " · " + L.dir + " · owner " + L.owner + "）")
          : "该端口无拓扑连接（getAllTopologicalLinks 无本端锚点）";
        var ptp = "/EMS=" + META.ems + "/ManagedElement=" + META.neId + "/PTP=/rack=1/shelf=" + r.shelf + "/slot=" + r.slot + "/port=" + r.portNo;
        return "<tr>"
          + "<td>" + (gi + 1) + "</td>"
          + '<td title="本端 PTP 标识 ' + ptp + '">' + r.nm + almIcon(r.alarms, gi) + "</td>"
          + '<td title="' + esc(r.board) + "（equipmentType）· 机架1 · " + esc(r.shelfName) + " · 槽位 " + r.slot + '">' + r.board + "</td>"
          + '<td title="所在设备（网元名称 ManagedElement nativeEMSName）= ' + SELF_NE + '">' + SELF_NE + "</td>"
          + '<td title="' + (L ? "拓扑连接对象标识 " + L.id + "（nativeEMSName）· 点击查看该拓扑连接对应的物理连接详情" : "该端口不是任何拓扑连接的本端锚点") + '">'
          + (L && c
            ? '<button type="button" class="fp-conn" data-conn="' + gi + '" role="button"'
              + ' title="物理连接 ' + esc(c.name) + " · 一发一收，双纤直连 · 点击查看详情\">" + L.id + "</button>"
            : (L ? L.id : D)) + "</td>"
          + '<td title="' + esc(connTip) + '">' + conn + "</td>"
          + '<td title="' + (L ? "对端 PTP 标识 " + L.zEnd : "无拓扑连接，无对端端口") + '">' + (L ? L.zEnd : D) + "</td>"
          + '<td title="' + (L ? "对端板卡 " + (L.zBoard || boardOfPort(L.zEnd)) + "（由对端 PTP 标识推导）" : "无拓扑连接，无对端板卡") + '">'
          + (L ? (L.zBoard || boardOfPort(L.zEnd)) : D) + "</td>"
          + '<td title="' + (L ? "对端所属设备（网元名称 nativeEMSName）= " + L.zNE : "无拓扑连接，无对端设备") + '">' + (L ? L.zNE : D) + "</td>"
          + '<td title="' + (L ? "拓扑连接速率 rate = " + L.rate : "无拓扑连接，无链路速率") + '">' + (L ? L.rate : D) + "</td>"
          + '<td title="' + (L ? "direction = " + L.dir + "（" + L.dirCn + "）" : "无拓扑连接，方向不适用（D_NA）") + '">' + (L ? L.dirCn : D) + "</td>"
          + "</tr>";
      }).join("") || '<tr class="almt-empty"><td colspan="11">该筛选条件下无端口</td></tr>';

      var table = tbody.closest("table");
      window.PlatformContentLayers.paginate(table, { container: table.parentElement, label: "开放端口分页" });

      var lg = root.querySelector("[data-role=\"fp-almlg\"]");
      if (lg) {
        var almCnt = CUR.filter(function (r) { return r.alarms && r.alarms.length; }).length;
        var liveCnt = CUR.filter(function (r) { return r.live; }).length;
        lg.textContent = almCnt;
        lg.parentNode.title = "本端端口存在告警（网元上报 NT_TCA）时，端口号右侧显示告警图标；红色 = 存在未闭环告警，蓝色 = 仅历史告警（已处理完成）；点击图标查看告警详情。当前视图告警端口 "
          + almCnt + " 个，其中未闭环 " + liveCnt + " 个";
      }
      var note = root.querySelector("[data-role=\"fp-note\"]");
      if (note) note.textContent = "对外拓扑连接 " + CUR.length + " 条";
    }

    /* ---------- 网络可达 + 物理连接统计：均由拓扑连接（getAllTopologicalLinks）派生 ---------- */
    var peers = [];
    LINKS.forEach(function (L) {
      var g = null;
      peers.forEach(function (x) { if (x.ne === L.zNE) g = x; });
      if (!g) { g = { ne: L.zNE, short: neDisp(L.zNE), links: [] }; peers.push(g); }
      g.links.push(L);
    });
    var peerCnt = peers.length;
    root.querySelector("[data-role=\"reach-badge\"]").textContent = peerCnt;
    root.querySelector("[data-role=\"fs-reach\"]").textContent = peerCnt;
    /* 物理连接 = 北向接口 getAllTopologicalLinks 返回的拓扑连接数量（一条双向拓扑连接 = 一条物理连接），
       与右侧开放端口列表条数同源同数 */
    root.querySelector("[data-role=\"fs-total\"]").textContent = LINKS.length;

    /* 对端辐射拓扑：以本网元为中心，对端网元按拓扑连接去重后等角均布在环上；
       连线 = 拓扑连接（一条一线，同对端双链路画双线），蓝 = STM-64、青绿 = STM-16 */
    function renderReach() {
      var box = root.querySelector("[data-role=\"reach-svg\"]");
      if (!box) return;
      var W = 1400, H = 360, CX = W / 2, CY = 172, RX = 470, RY = 100;
      var RATE_CLR = { "STM-64": "#3B82C4", "STM-16": "#1F9D85" };
      var RATE_W = { "STM-64": 2.6, "STM-16": 1.6 };
      var N = peers.length || 1, lines = [], nodes = [], labels = [], lgd = [];
      var rateCnts = {};
      peers.forEach(function (g, i) {
        var ang = (i * 360 / N) * Math.PI / 180;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var px = CX + RX * ca, py = CY + RY * sa;
        var perpX = -sa, perpY = ca;
        var off = g.links.length > 1 ? 6 : 0;
        g.links.forEach(function (L, k) {
          var o = off ? (k === 0 ? -off : off) : 0;
          var clr = RATE_CLR[L.rate] || "#1F9D85", w = RATE_W[L.rate] || 1.6;
          if (rateCnts[L.rate] === undefined) rateCnts[L.rate] = 0;
          rateCnts[L.rate]++;
          lines.push('<line x1="' + (CX + 102 * ca + o * perpX).toFixed(1) + '" y1="' + (CY + 36 * sa + o * perpY).toFixed(1)
            + '" x2="' + (px - 15 * ca + o * perpX).toFixed(1) + '" y2="' + (py - 15 * sa + o * perpY).toFixed(1)
            + '" stroke="' + clr + '" stroke-width="' + w + '" opacity=".85">'
            + "<title>拓扑连接 " + L.id + " · " + esc(SELF_NE) + " ↔ " + esc(L.zNE) + " · " + L.rate + " · " + L.dir + "（" + L.dirCn + "）</title></line>");
        });
        nodes.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="9" fill="#FFFFFF" stroke="#3B82C4" stroke-width="2">'
          + "<title>对端网元 nativeEMSName = " + esc(g.ne) + "（拓扑连接 " + g.links.map(function (L) { return L.id; }).join(" / ")
          + " · " + g.links[0].rate + " · 双向" + (g.links.length > 1 ? " · 双链路" : "") + "）</title></circle>");
        var sub = g.links[0].rate + (g.links.length > 1 ? " ×" + g.links.length + "（双链路）" : "");
        /* 对端显示设备名称（资产管理台账行拆「单位_站点 / 类型_序号」两行；引擎网元单行简称） */
        var ls = amNameLines(g.ne);
        if (ls.length === 2) {
          var lx = px + (Math.abs(py - CY) < 24 ? (px >= CX ? 18 : -18) : 0);
          var anch = Math.abs(py - CY) < 24 ? (px >= CX ? "start" : "end") : "middle";
          var y1 = Math.abs(py - CY) < 24 ? CY - 9 : (py < CY ? py - 52 : py + 36);
          var y2 = Math.abs(py - CY) < 24 ? CY + 7 : (py < CY ? py - 36 : py + 52);
          var y3 = Math.abs(py - CY) < 24 ? CY + 23 : (py < CY ? py - 19 : py + 69);
          labels.push('<text font-size="13" x="' + lx.toFixed(1) + '" y="' + y1.toFixed(1) + '" text-anchor="' + anch + '">' + esc(ls[0]) + "</text>"
            + '<text font-size="13" x="' + lx.toFixed(1) + '" y="' + y2.toFixed(1) + '" text-anchor="' + anch + '">' + esc(ls[1]) + "</text>"
            + '<text class="rb-sub" x="' + lx.toFixed(1) + '" y="' + y3.toFixed(1) + '" text-anchor="' + anch + '">' + sub + "</text>");
        } else if (Math.abs(py - CY) < 24) {      /* 环左右两侧：标签贴节点外侧，水平居中于节点高度 */
          var side = px >= CX;
          labels.push('<text x="' + (px + (side ? 18 : -18)).toFixed(1) + '" y="' + (CY - 1).toFixed(1) + '" text-anchor="' + (side ? "start" : "end") + '">' + esc(ls[0]) + "</text>"
            + '<text class="rb-sub" x="' + (px + (side ? 18 : -18)).toFixed(1) + '" y="' + (CY + 16).toFixed(1) + '" text-anchor="' + (side ? "start" : "end") + '">' + sub + "</text>");
        } else if (py < CY) {                     /* 环上侧：标签在节点上方 */
          labels.push('<text x="' + px.toFixed(1) + '" y="' + (py - 34).toFixed(1) + '" text-anchor="middle">' + esc(ls[0]) + "</text>"
            + '<text class="rb-sub" x="' + px.toFixed(1) + '" y="' + (py - 17).toFixed(1) + '" text-anchor="middle">' + sub + "</text>");
        } else {                                  /* 环下侧：标签在节点下方 */
          labels.push('<text x="' + px.toFixed(1) + '" y="' + (py + 32).toFixed(1) + '" text-anchor="middle">' + esc(ls[0]) + "</text>"
            + '<text class="rb-sub" x="' + px.toFixed(1) + '" y="' + (py + 49).toFixed(1) + '" text-anchor="middle">' + sub + "</text>");
        }
      });
      /* 中心本网元节点（宽度按设备名称自适应，避免长名溢出） */
      var selfW = Math.max(208, Math.round(String(SELF_NE).length * 12.6) + 44);
      var bx = CX - selfW / 2, by = CY - 36;
      nodes.push('<rect x="' + bx.toFixed(1) + '" y="' + by + '" width="' + selfW + '" height="72" rx="8" fill="#00695C" stroke="#004D40" stroke-width="2">'
        + "<title>本网元 " + esc(SELF_NE) + "：" + esc(META.site) + " · 机架1（拓扑连接本端锚点所在网元）</title></rect>"
        + '<text x="' + CX + '" y="' + (CY - 4) + '" text-anchor="middle" class="rb-self">本网元</text>'
        + '<text x="' + CX + '" y="' + (CY + 19) + '" text-anchor="middle" class="rb-self-sub">' + esc(SELF_NE) + "</text>");
      /* 图例：速率档位按实际拓扑连接动态生成（演示网元恒为 STM-64 / STM-16 两档，间距与原版一致） */
      var lkx = 14;
      var RATE_ORDER = { "STM-64": 0, "STM-16": 1 };
      Object.keys(rateCnts).sort(function (a, b) {
        return (RATE_ORDER[a] === undefined ? 9 : RATE_ORDER[a]) - (RATE_ORDER[b] === undefined ? 9 : RATE_ORDER[b]);
      }).forEach(function (k) {
        lgd.push('<line x1="' + lkx + '" y1="' + (H - 12) + '" x2="' + (lkx + 24) + '" y2="' + (H - 12) + '" stroke="' + (RATE_CLR[k] || "#1F9D85") + '" stroke-width="' + (RATE_W[k] || 1.6) + '" />'
          + '<text x="' + (lkx + 30) + '" y="' + (H - 8) + '">' + k + " 光线路（" + rateCnts[k] + ' 条拓扑连接）</text>');
        lkx += 224;
      });
      lgd.push('<text x="' + (W - 14) + '" y="' + (H - 8) + '" text-anchor="end" class="rb-sub">双线 = 同对端双链路</text>');
      box.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet">'
        + "<g>" + lines.join("") + "</g>"
        + '<g font-size="15" fill="#1F2D2D">' + labels.join("") + "</g>"
        + "<g>" + nodes.join("") + "</g>"
        + '<g font-size="12" fill="#5C6B6B">' + lgd.join("") + "</g>"
        + "</svg>";
    }

    /* 告警详情弹窗 */
    var ALM_NOW = currentDevice ? "2026-09-12 12:00:00" : "2026-09-24 12:00:00";
    function ts2(s) { return new Date(String(s).replace(" ", "T")).getTime(); }
    function durStr(st, lt) {
      var a = ts2(st), b = ts2(lt && lt.length ? lt : ALM_NOW);
      if (!isFinite(a) || !isFinite(b) || b < a) b = a;
      var mi = Math.round((b - a) / 60000), d = Math.floor(mi / 1440), h = Math.floor((mi % 1440) / 60), m = mi % 60;
      return (d ? d + " 天 " : "") + (h ? h + " 小时 " : "") + m + " 分钟";
    }
    function sevOf(a) { return '<span class="sev sev-' + sevCls(a.lv) + '">' + a.lv + "</span>"; }
    function typeOf(a) {
      return '<span class="dot" style="background:' + (TP_CLR[a.type] || "#5C6B6B") + ';"></span>' + (a.type || "—");
    }

    function openAlarmDetail(r, trigger) {
      if (!r || !(r.alarms || []).length) return;
      var al = r.alarms.slice().sort(function (x, y) {
        var rx = { "紧急告警": 0, "主要告警": 1, "次要告警": 2, "提示告警": 3, "未确定告警": 4, "清除告警": 5 }[x.lv];
        var ry = { "紧急告警": 0, "主要告警": 1, "次要告警": 2, "提示告警": 3, "未确定告警": 4, "清除告警": 5 }[y.lv];
        return ((rx === undefined ? 9 : rx) - (ry === undefined ? 9 : ry)) || (ts2(x.st) - ts2(y.st));
      });
      var openCnt = al.filter(function (a) { return a.wf !== "处理完成"; }).length;
      var L = r.link;
      var rows = [
        ["告警对象", "物理终端点（PTP）· " + r.nm],
        ["对象标识", "/EMS=" + META.ems + "/ManagedElement=" + META.neId + "/PTP=/rack=1/shelf=" + r.shelf + "/slot=" + r.slot + "/port=" + r.portNo],
        ["对象位置", "机架1 · " + r.shelfName + " · 槽位 " + r.slot + "（" + r.board + "）"],
        ["所在设备（网元名称）", SELF_NE],
        ["所属子网", META.subnet],
        ["端口服务状态", "TPCS_IN_SERVICE（在服务）"],
        ["物理连接", L ? (L.zNE + " / " + L.zEnd + "（" + L.id + " · " + L.rate + " · " + L.dirCn + "）") : "—（无拓扑连接）"],
        ["告警统计", "未闭环 " + openCnt + " 条 · 已处理完成 " + (al.length - openCnt) + " 条（共 " + al.length + " 条）"]
      ];
      var tbl = "<table class=\"da-alm\"><colgroup>"
        + '<col style="width:38px"><col style="width:80px"><col style="width:148px"><col style="width:98px"><col style="width:104px">'
        + '<col style="width:128px"><col style="width:128px"><col style="width:96px"><col style="width:78px"></colgroup><thead><tr>'
        + "<th>序号</th><th>告警级别</th><th>告警原因</th><th>原因码</th><th>告警类型</th>"
        + "<th>产生时间</th><th>消除时间</th><th>持续时长</th><th>处理状态</th></tr></thead><tbody>"
        + al.map(function (a, i) {
            var active = !a.lt || a.lt.length === 0;
            return "<tr>"
              + "<td>" + (i + 1) + "</td>"
              + "<td>" + sevOf(a) + "</td>"
              + '<td title="北向原因 probableCause = ' + a.code + (a.id ? " · 告警标识 " + a.id : "") + '">' + a.name + "</td>"
              + '<td class="code">' + a.code + "</td>"
              + "<td>" + typeOf(a) + "</td>"
              + '<td class="code">' + a.st + "</td>"
              + '<td class="code">' + (active ? '<span style="color:#A7B3B2;">未消除</span>' : a.lt) + "</td>"
              + '<td title="' + (active ? "自产生时间起持续（基准 " + ALM_NOW.slice(0, 16) + "）" : "产生 → 消除") + '">' + durStr(a.st, a.lt) + "</td>"
              + "<td>" + a.wf + "</td></tr>";
          }).join("")
        + "</tbody></table>";
      var descs = '<ul class="da-notes">' + al.map(function (a) {
          return '<li class="' + sevCls(a.lv) + '"><b>' + a.code + " " + a.name + "</b>（" + a.lv + " · " + (a.type || "—") + "）：" + (a.desc || "—") + "</li>";
        }).join("") + "</ul>";

      var detail = '<div class="da-grid">' + rows.map(function (field) {
        return '<div class="da-it"><span class="k">' + field[0] + '</span><span class="v">' + field[1] + "</span></div>";
      }).join("") + "</div>" + '<div class="da-sub-t">关联传输告警</div>' + tbl +
        '<div class="da-sub-t">告警描述与影响</div>' + descs;
      window.PlatformContentLayers.openInline("告警详情 · " + r.nm, detail, trigger);
    }

    /* 字段表（无光缆/ODF 字段）：本地弹窗与引擎弹窗替换共用同一口径 */
    function connRows(c) {
      return [
        ["电路名称", esc(c.name)],
        ["拓扑连接标识", esc(c.topoId)],
        ["拓扑连接方向", esc(c.direction)],
        ["拓扑连接友好名称", esc(c.friendly)],
        ["所有者", esc(c.owner)],
        ["起始端口标识", '<span class="da-code">' + esc(c.startId) + "</span>"],
        ["终止端口标识", '<span class="da-code">' + esc(c.endId) + "</span>"],
        ["拓扑连接速率", esc(c.aRate)],
        ["拓扑连接附加信息", esc(c.topoExtra)],
        ["A端设备端口", esc(c.aPort) + "（本端）"],
        ["A端端口速率", esc(c.aRate)],
        ["Z端设备端口", esc(c.zPort) + "（" + esc(c.zNE) + "）"],
        ["Z端端口速率", esc(c.zRate)],
        ["状态", '<span class="status-tag ' + (c.status === "告警" ? "tag-error" : "tag-success")
          + '"><span class="status-dot"></span>' + esc(c.status) + "</span>"],
        ["连接方式", "物理连接：端口 - 端口（一发一收，双纤直连）"]
      ];
    }

    function openConnDetail(record, trigger) {
      var connection = record && record.link ? PHYS_BY_TOPO[record.link.id] : null;
      if (!connection) return;
      var details = '<div class="da-grid">' + connRows(connection).map(function (field) {
        return '<div class="da-it"><span class="k">' + field[0] + '</span><span class="v">' + field[1] + "</span></div>";
      }).join("") + "</div>" + topoChainHtml(connection);
      window.PlatformContentLayers.openInline("物理连接详情 · " + connection.name, details, trigger);
      topoDrawLines();
    }

    /* —— 引擎链路图同构标记（类名 / 结构与 resource-engine.js linkConfig.chainRender 逐字一致） —— */
    var TOPO_KIND = { OL64: "STM-64 光线路板", OL16: "STM-16 光线路板", SL1O: "STM-1 光接口板",
      EPE1: "以太网接口板（GE）", STG: "时钟板",
      OTU2: "OTU2 线路板（10G）", OTS: "OTS 光终端板（10G）", EDFA: "光放大板（EDFA）", OSC: "光监控板（OSC）" };
    var TOPO_RATE = { OL64: "STM-64", OL16: "STM-16", SL1O: "STM-1", EPE1: "GE", STG: "2048kHz",
      OTU2: "OTU2", OTS: "OTS" };
    function topoPortCell(p, hitPort, side) {
      var info = esc(p.name) + " · " + esc(p.rate) + " · " + esc(p.status);
      if (p.name !== hitPort) {
        return '<i class="rsc-topo-port" data-port="' + esc(p.name) + '" title="' + info + '">' + p.no + "</i>";
      }
      /* 占用端口只渲染单个高亮端口芯片，不再拆分发（TX）/收（RX）孔位 */
      return '<span class="rsc-topo-port is-hit is-' + side + '" data-port="' + esc(p.name) +
        '" title="' + info + '">' + p.no + "</span>";
    }
    function topoDevPanel(dev, boards, hitPort, side) {
      var rows = boards.map(function (b) {
        var cells = b.ports.length
          ? b.ports.map(function (p) { return topoPortCell(p, hitPort, side); }).join("")
          : '<span class="rsc-topo-noport">无端口</span>';
        return '<div class="rsc-topo-board"><span class="rsc-topo-slot">' + b.slot + "槽</span>" +
          '<span class="rsc-topo-bname" title="' + esc(b.kind + "（" + b.spec + "）") + '">' + esc(b.kind) + "</span>" +
          '<span class="rsc-topo-ports">' + cells + "</span></div>";
      }).join("");
      return '<div class="rsc-topo-dev" data-side="' + side + '"><div class="rsc-topo-dev-head">' +
        '<span class="rsc-topo-dev-name">' + esc(dev.name) + "</span>" +
        '<span class="rsc-topo-dev-sub">' + esc(dev.sub) + "</span></div>" +
        '<div class="rsc-topo-dev-body">' + rows + "</div></div>";
    }
    /* A 端板卡：本网元所点端口所在子架的完整板卡 / 端口清单（与 AP_RACK 台账同源） */
    function selfTopoBoards(shelfIdx) {
      var sh = R.shelves[shelfIdx - 1], out = [];
      sh.boards.forEach(function (b, i) {
        if (!b) return;
        out.push({ slot: i + 1, kind: b.n, spec: b.spec, ports: b.ports });
      });
      return out;
    }
    /* Z 端板卡（SDH 合成台账行）：按资产行机型（amSdhSpecByName 反查）渲染完整机框——
       机槽数 = 槽位总数、板卡数 = 板卡清单全量；在用端口取 AM_SDH_TOPO 中对端自身的拓扑连接端口 */
    function peerSdhBoards(zNE, spec) {
      var CODE = { "SCC": "SCC", "XCS": "XCS", "STG": "STG", "PWR": "PWR", "STM-64": "OL64", "STM-16": "OL16", "GE": "EPE1",
        /* 华为 / 烽火 / 阿朗实机控制盘类型（端口逻辑码与资产模型页一致） */
        "交叉时钟": "XCS", "主控": "SCC", "时钟": "STG", "电源": "PWR", "网管": "NCP", "公务": "OW",
        "STM-1": "SL1O", "STM-4": "OL4", "E1": "EPE1C" };
      var RATE2 = { SCC: "Qx 管理口", XCS: "", STG: "2.048MHz", PWR: "", OL64: "STM-64 (10G)", OL16: "STM-16 (2.5G)", EPE1: "GE (1G)",
        NCP: "Qx 管理口", OW: "公务电话", SL1O: "STM-1 (155M)", OL4: "STM-4 (622M)", EPE1C: "E1 (2M)" };
      var CAP2 = { SCC: 2, XCS: 0, STG: 2, PWR: 0, OL64: 4, OL16: 4, EPE1: 4,
        NCP: 2, OW: 1, SL1O: 8, OL4: 4, EPE1C: 8 };
      var lm = (window.AM_SDH_TOPO || {})[zNE] || {};
      var usedBySlot = {};
      Object.keys(lm).forEach(function (k) {
        var ks = k.split("-");
        (usedBySlot[+ks[0]] = usedBySlot[+ks[0]] || []).push(+ks[1]);
      });
      return spec.frame.map(function (c) {
        var pre = CODE[c.t] || c.t, cap = CAP2[pre] || 0, used = usedBySlot[c.s] || [];
        var ports = [];
        for (var i = 1; i <= cap; i++) {
          ports.push({ name: pre + "-" + c.s + "-" + i, no: i, rate: RATE2[pre] || "",
            status: used.indexOf(i) >= 0 ? "在用" : "空闲" });
        }
        return { slot: c.s, kind: c.n, spec: c.t, ports: ports };
      });
    }
    /* Z 端板卡：对端网元台账不在本页数据域内（引擎网元等），按端口名确定性地合成控制板 + 业务板（面板结构与引擎一致） */
    function peerTopoBoards(zPort) {
      var m = /([A-Z0-9]+)-(\d+)-(\d+)$/.exec(String(zPort)) || [null, "OL16", "1", "1"];
      var pre = m[1], slot = +m[2], no = +m[3];
      var cnt = { OL64: 4, OL16: 4, SL1O: 8, EPE1: 4, STG: 1, OTU2: 4, OTS: 4, EDFA: 2, OSC: 1 }[pre] || 4;
      var ports = [];
      for (var i = 1; i <= cnt; i++) {
        ports.push({ name: pre + "-" + slot + "-" + i, no: i, rate: TOPO_RATE[pre] || "",
          status: i === no ? "在用" : "空闲" });
      }
      return [
        { slot: 1, kind: "SCC", spec: "网元控制处理板", ports: [] },
        { slot: slot, kind: pre, spec: TOPO_KIND[pre] || pre, ports: ports }
      ];
    }
    /* 两端占用端口直连一条连线（端口不再拆分发/收孔位，连线无方向箭头），70ms 后绘制
       （引擎 chainAfter 在 60ms 清空重画，此时无纤芯锚点为 no-op，随后由本函数接管） */
    function topoDrawLines() {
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
        var NS = "http://www.w3.org/2000/svg";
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
          svg.appendChild(path);
        }
        draw(root.querySelector(".rsc-topo-port.is-hit.is-a"), root.querySelector(".rsc-topo-port.is-hit.is-z"), "is-fwd");
      }, 70);
    }
    function topoChainHtml(c) {
      /* Z 端：SDH 合成台账行按资产行机型（机槽数 / 板卡数）渲染完整机框；引擎网元回退确定性合成 */
      var zSpec = (window.amSdhSpecByName && window.amSdhSpecByName(c.zNE)) || null;
      var zBoards = zSpec ? peerSdhBoards(c.zNE, zSpec) : peerTopoBoards(c.zPort);
      var zSub = zSpec
        ? amRegionOf(c.zNE) + " · " + zSpec.model + " · " + zSpec.size + "槽 · " + zSpec.frame.length + "板"
        : String(c.zNE).replace(/-(SDH|OTN)-\d+$/, "") + " · 通信机房";
      var aBoards = selfTopoBoards(c.shelf);
      var aSh = R.shelves[c.shelf - 1] || {};
      var aSub = META.site + " · 子架" + c.shelf
        + " · " + (aSh.slotCount || aBoards.length) + "槽 · " + aBoards.length + "板";
      return '<div class="rsc-topo" id="link-topo">' +
        '<div class="rsc-topo-head"><span class="rsc-topo-title">全链路路径（A端设备端口 — Z端设备端口）</span>' +
        '<span class="rsc-topo-legend"><span class="lg"><i class="lg-chip is-hit"></i>本电路占用端口</span>' +
        '<span class="lg"><i class="lg-chip"></i>其余端口</span>' +
        '<span class="lg"><i class="lg-wire is-fwd"></i>两端端口直连（一发一收 · 双纤）</span></span></div>' +
        '<div class="rsc-topo-stage">' +
        topoDevPanel({ name: SELF_NE, sub: aSub },
          aBoards, c.aPort, "a") +
        '<div class="rsc-topo-gap" style="flex:0 0 150px" aria-hidden="true"></div>' +
        topoDevPanel({ name: c.zNE, sub: zSub },
          zBoards, c.zPort, "z") +
        '<svg class="rsc-topo-svg" aria-hidden="true"></svg>' +
        "</div></div>";
    }

    root.addEventListener("click", function (e) {
      var ic = e.target.closest(".fp-alm-ic[data-alm]");
      if (ic) { openAlarmDetail(CUR[+ic.getAttribute("data-alm")], ic); return; }
      var cn = e.target.closest(".fp-conn[data-conn]");
      if (cn) { openConnDetail(CUR[+cn.getAttribute("data-conn")], cn); return; }
      var b = e.target.closest("[data-act]"); if (!b) return;
      if (b.getAttribute("data-act") === "fp-refresh") { renderFP(); }
    });
    root.querySelector("[data-role=\"fp-rows\"]").addEventListener("keydown", function (e) {
      var ic = e.target.closest ? e.target.closest(".fp-alm-ic[data-alm]") : null;
      if (ic && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openAlarmDetail(CUR[+ic.getAttribute("data-alm")], ic); }
    });

    renderFP();
    renderReach();
  })();

  /* ============================================================
     ⑤ 性能分析标签页（getAllCurrentPMData / getHistoryPMData / NT_TCA）
     ============================================================ */
  (function () {
    var root = document.getElementById("ap-panel-pm");
    if (!root) return;

    /* 性能监测点：由 AP_RACK 在用光口派生；值 [15分钟, 24小时]；res：fail 越限 / warn 预警 / pass 正常
       演示网元为固定演示值（RST/MST 双终接层）；按行生成取 AP_RACK.pm（台账派生，L1/L2 双终接层） */
    var DEVROW_P = currentDevice;
    var PMV = rack.pm || {
      "OL16-3-1": { RST: { cv: [61, 4862], es: [3, 12], ses: [0, 2], uas: [0, 0], bbe: [59, 4790], res: "fail" },
                   MST: { cv: [12, 916], es: [0, 4], ses: [0, 0], uas: [0, 0], bbe: [11, 902], res: "pass" } },
      "OL16-3-2": { RST: { cv: [2, 42], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [2, 40], res: "pass" },
                   MST: { cv: [3, 61], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [3, 60], res: "pass" } },
      "OL16-5-1": { RST: { cv: [8, 210], es: [0, 2], ses: [0, 0], uas: [0, 0], bbe: [8, 205], res: "pass" },
                   MST: { cv: [9, 265], es: [0, 1], ses: [0, 0], uas: [0, 0], bbe: [9, 258], res: "warn" } },
      "OL16-6-1": { RST: { cv: [1, 35], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [1, 34], res: "pass" },
                   MST: { cv: [2, 48], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [2, 47], res: "pass" } },
      "OL16-6-2": { RST: { cv: [2, 55], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [2, 53], res: "pass" },
                   MST: { cv: [94, 3124], es: [0, 12], ses: [0, 12], uas: [0, 0], bbe: [92, 3080], res: "fail" } },
      "OL64-8-1": { RST: { cv: [0, 18], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 17], res: "pass" },
                   MST: { cv: [1, 27], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [1, 26], res: "pass" } },
      "OL64-8-2": { RST: { cv: [0, 12], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 11], res: "pass" },
                   MST: { cv: [0, 22], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 21], res: "pass" } },
      "OL64-2-1": { RST: { cv: [0, 9], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 9], res: "pass" },
                   MST: { cv: [1, 15], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [1, 15], res: "pass" } }
    };
    var LAYS = DEVROW_P ? ["L1", "L2"] : ["RST", "MST"];
    var META_P = R.meta;
    var THR = { "STM-64": -24.5, "STM-16": -28, "STM-1": -34, "OTU2": -24.5, "OTS": -28 };
    var RATE = { OL64: "STM-64", OL16: "STM-16", SL1O: "STM-1", OTU2: "OTU2", OTS: "OTS" };

    function rxTx(p) {
      var m = /发送 (-?\d+(?:\.\d+)?)dBm \/ 接收 (-?\d+(?:\.\d+)?)dBm/.exec(p.tx || "");
      return m ? { tx: +m[1], rx: +m[2] } : null;
    }
    var PTS = [];
    R.shelves.forEach(function (sh) {
      sh.boards.forEach(function (b) {
        if (!b) return;
        b.ports.forEach(function (p) {
          if (p.kind !== "光口" || p.status !== "在用" || !p.peer) return;
          var o = rxTx(p); if (!o) return;
          PTS.push({ name: p.name, board: b.n + "（槽 " + p.slot + "）", rate: RATE[b.n] || "",
            peer: p.peer, tx: o.tx, rx: o.rx, thr: THR[RATE[b.n]], cap: p.tsCap, used: p.tsUsed, shelf: p.shelf });
        });
      });
    });
    /* 监测位置拆行（表 7 · pMLocation）：RST/L1 按近端收 1 行；MST/L2 拆近端收 / 远端收 2 行
       （远端收 = 对端接收本端发送方向，误码确定性取近端收的 60% 向上取整）；
       通道层（VC-12，表 8 第 4 层）挂在在用光口下，含指针调整计数 PJC（可选参数） */
    function farVar(v) {
      function f(a) { return [Math.max(0, Math.ceil(a[0] * 0.6)), Math.max(0, Math.ceil(a[1] * 0.6))]; }
      return { cv: f(v.cv), es: f(v.es), ses: f(v.ses), uas: v.uas, bbe: f(v.bbe), res: v.res };
    }
    var rows = [];
    PTS.forEach(function (p) {
      LAYS.forEach(function (lay) {
        if (!PMV[p.name] || !PMV[p.name][lay]) return;
        rows.push({ p: p, lay: lay, loc: "near", v: PMV[p.name][lay] });
        if (lay === "MST" || lay === "L2") rows.push({ p: p, lay: lay, loc: "far", v: farVar(PMV[p.name][lay]) });
      });
    });
    var CH = DEVROW_P ? [] : [
      { port: "OL16-3-1", name: "VC12-3-1-02", biz: "辽阳地调 · 调度电话", v: { cv: [0, 6], es: [0, 1], ses: [0, 0], uas: [0, 0], bbe: [0, 5], res: "pass" }, pjc: [0, 0] },
      { port: "OL16-3-1", name: "VC12-3-1-05", biz: "西城甲线 · 保护信号", v: { cv: [2, 38], es: [0, 2], ses: [0, 0], uas: [0, 0], bbe: [2, 33], res: "warn" }, pjc: [1, 0] },
      { port: "OL16-5-1", name: "VC12-5-1-11", biz: "稳控装置 · 2M 通道", v: { cv: [1, 12], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [1, 11], res: "pass" }, pjc: [0, 0] },
      { port: "OL16-6-2", name: "VC12-6-2-03", biz: "继电保护 · 复用通道", v: { cv: [4, 66], es: [1, 3], ses: [0, 1], uas: [0, 0], bbe: [4, 61], res: "warn" }, pjc: [0, 2] },
      { port: "OL16-6-2", name: "VC12-6-2-08", biz: "远方跳闸 · 2M 通道", v: { cv: [0, 4], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 3], res: "pass" }, pjc: [0, 0] },
      { port: "OL64-8-1", name: "VC12-8-1-01", biz: "故障录波 · 2M 通道", v: { cv: [0, 2], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 2], res: "pass" }, pjc: [0, 0] }
    ];
    var PBY = {};
    PTS.forEach(function (p) { PBY[p.name] = p; });
    CH.forEach(function (c) { if (PBY[c.port]) rows.push({ p: PBY[c.port], lay: "VC12", loc: "near", ch: c, v: c.v }); });
    /* KPI 口径：按监测点（近端收主行）统计，远端收拆行与通道层不重复计数 */
    var base = rows.filter(function (r) { return r.loc === "near" && !r.ch; });
    /* 兜底：无在用光口的设备（如纯光放站）不空指针 */
    if (!rows.length) rows.push({ p: { name: "—", board: "—", rate: "", peer: "—", tx: 0, rx: 0, thr: -28, cap: 0, used: 0, shelf: 1 },
      lay: LAYS[0], loc: "near", v: { cv: [0, 0], es: [0, 0], ses: [0, 0], uas: [0, 0], bbe: [0, 0], res: "pass" } });
    if (!base.length) base = rows.slice(0, 1);

    /* KPI */
    var cnt15 = base.filter(function (r) { return r.v.es[0] > 0; }).length;
    var cnt24 = base.filter(function (r) { return r.v.res === "fail"; }).length;
    var worst = base.reduce(function (a, b) { return b.v.es[1] > a.v.es[1] ? b : a; }, base[0]);
    /* 无在用光口的设备（如纯光放站）PTS 为空，兜底不空指针 */
    var rxMinP = PTS.reduce(function (a, b) { return b.rx < a.rx ? b : a; }, PTS[0] || { rx: -20, thr: -28 });
    function renderKPI() {
      var q = function (s) { return root.querySelector(s); };
      q("[data-role=\"kc15\"]").textContent = cnt15;
      q("[data-role=\"kc24\"]").textContent = cnt24;
      q("[data-role=\"ke15\"]").textContent = worst.v.es[0];
      q("[data-role=\"ke24\"]").textContent = worst.v.es[1];
      q("[data-role=\"k-es-src\"]").textContent = worst.p.name + " · " + worst.lay;
      q("[data-role=\"ku15\"]").textContent = rows.reduce(function (s, r) { return s + r.v.uas[0]; }, 0);
      q("[data-role=\"ku24\"]").textContent = rows.reduce(function (s, r) { return s + r.v.uas[1]; }, 0);
      q("[data-role=\"k-rx\"]").textContent = rxMinP.rx.toFixed(1);
      q("[data-role=\"k-rx-sub\"]").textContent =
        "余量 " + (rxMinP.rx - rxMinP.thr).toFixed(1) + " dB · 越限 " +
        PTS.filter(function (p) { return p.rx < p.thr; }).length + "/" + PTS.length + " 口";
    }

    /* 越限事件：按行生成时由 PMV（台账派生）筛选越限 / 预警监测点，确定性出数 */
    var EV = DEVROW_P ? (function () {
      var evs = [];
      Object.keys(PMV).forEach(function (pn) {
        LAYS.forEach(function (lay) {
          var v = PMV[pn][lay];
          if (!v || (v.res !== "fail" && v.es[1] === 0)) return;
          var isFail = v.res === "fail";
          evs.push({ sev: isFail ? "major" : "minor", txt: isFail ? "主要告警" : "次要告警",
            name: isFail ? "接收光功率越限" : "误码性能劣化", code: isFail ? "OPR_LOW" : "EXC_B2",
            mp: pn + " · " + lay,
            cur: "ES <em>" + v.es[1] + " 秒</em> · SES " + v.ses[1] + " 秒 · CV " + v.cv[1] + " 块（24h）",
            tm: "2026-09-10 08:00 起统计窗口 · " + (isFail ? "未消除" : "预警关注") });
        });
      });
      return evs;
    })() : [
      { sev: "major", txt: "主要告警", name: "接收光功率越限", code: "OPR_LOW", mp: "OL16-3-1 · RST",
        cur: "Rx <em>-29.4 dBm</em> ＜ 门限 -28 dBm（余量 -1.4 dB）", tm: "2026-09-24 09:41:10 · 未消除" },
      { sev: "minor", txt: "次要告警", name: "B2 误码过量", code: "EXC_B2", mp: "OL16-6-2 · MST",
        cur: "CV(B2) <em>3124 块</em> ＞ 门限 2880 块（24h） · SES 12 秒", tm: "2026-09-23 21:18:47 · 处置中" },
      { sev: "minor", txt: "次要告警", name: "信号劣化", code: "SIG_DEGRAD", mp: "OL16-5-1 · MST",
        cur: "Rx <em>-26.8 dBm</em> · 门限余量仅 1.2 dB", tm: "2026-09-03 08:17:45 · 已消除（历史）" }
    ];
    function renderEV() {
      root.querySelector("[data-role=\"ev-badge\"]").textContent = EV.length;
      root.querySelector("[data-role=\"ev-list\"]").innerHTML = EV.map(function (v) {
        return '<div class="pm-ev" title="NT_TCA 性能越限事件 ' + v.code + "（网管主动上报）· 与安全告警页同源\">"
          + '<div class="r1"><span class="sev sev-' + v.sev + '">' + v.txt + "</span><b>" + v.name + "</b>"
          + '<span class="mp">' + v.mp + "</span></div>"
          + '<div class="r2">当前值：' + v.cur + "<br>" + v.tm + "</div>"
          + "</div>";
      }).join("");
    }

    /* 光功率监测（横条） */
    function renderOpt() {
      var W = 330, rowH = 17, padT = 6, padB = 16, padL = 62, padR = 42, SC = 32;
      var H = padT + PTS.length * rowH + padB;
      function x(v) { return padL + (-v) / SC * (W - padL - padR); }
      var s = "";
      [0, -8, -16, -24].forEach(function (v) {
        s += '<line x1="' + x(v) + '" y1="' + padT + '" x2="' + x(v) + '" y2="' + (H - padB) + '" stroke="#E8EEEE" stroke-width=".8"/>'
          + '<text x="' + x(v) + '" y="' + (H - padB + 11) + '" text-anchor="middle" font-size="7.5" fill="#5C6B6B">' + v + "</text>";
      });
      s += '<line x1="' + x(-32) + '" y1="' + padT + '" x2="' + x(-32) + '" y2="' + (H - padB) + '" stroke="#E8EEEE" stroke-width=".8"/>';
      s += '<text x="' + (W - 2) + '" y="' + (H - padB + 11) + '" text-anchor="end" font-size="7.5" fill="#5C6B6B">dBm</text>';
      PTS.forEach(function (p, i) {
        var y = padT + i * rowH + rowH / 2;
        var hot = p.rx < p.thr, warm = !hot && p.rx - p.thr < 3;
        var c = hot ? "#D64545" : (warm ? "#D98B1C" : "#3B82C4");
        s += '<text x="' + (padL - 5) + '" y="' + (y + 2.6) + '" text-anchor="end" font-size="8" fill="' + (hot ? "#D64545" : "#1F2D2D") + '" font-family="Consolas,monospace">' + p.name + "</text>";
        s += '<line x1="' + padL + '" y1="' + y + '" x2="' + x(p.rx) + '" y2="' + y + '" stroke="' + c + '" stroke-width="5" stroke-linecap="round" opacity=".9">';
        s += "<title>" + p.name + "（" + p.rate + "）Rx = " + p.rx + " dBm · 灵敏度门限 " + p.thr + " dBm · 余量 " + (p.rx - p.thr).toFixed(1) + " dB · 对端 " + p.peer + "</title></line>";
        s += '<line x1="' + x(p.thr) + '" y1="' + (y - 5) + '" x2="' + x(p.thr) + '" y2="' + (y + 5) + '" stroke="#1F2D2D" stroke-width="1" opacity=".75"/>';
        s += '<text x="' + (W - padR + 5) + '" y="' + (y + 2.6) + '" font-size="8" fill="' + c + '" font-family="Consolas,monospace">' + p.rx.toFixed(1) + "</text>";
      });
      var svg = root.querySelector("[data-role=\"opt-chart\"] svg");
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.innerHTML = s;
    }

    /* 24h 性能趋势：演示网元为固定演示值；按行生成时取最差监测点的 ES/SES 确定性分布 */
    var TREND_ES = { 30: 1, 52: 1, 70: 1, 78: 1, 79: 2, 80: 2, 86: 1, 95: 3 };
    var TREND_SES = { 79: 1, 86: 1 };
    var tMidChart = 86;
    if (DEVROW_P) {
      var wr2 = base.reduce(function (a, b2) { return b2.v.es[1] > a.v.es[1] ? b2 : a; }, base[0]);
      var sdT = 0, nmT = String(wr2.p.name);
      for (var ti = 0; ti < nmT.length; ti++) sdT = (sdT * 31 + nmT.charCodeAt(ti)) % 9973;
      tMidChart = 40 + sdT % 30;
      var esTot = wr2.v.es[1] || 1;
      TREND_ES = {};
      TREND_SES = {};
      TREND_ES[tMidChart] = Math.max(1, Math.round(esTot * 0.6));
      if (esTot - TREND_ES[tMidChart] > 0) TREND_ES[tMidChart + 1] = esTot - TREND_ES[tMidChart];
      if (wr2.v.ses[1] > 0) { TREND_SES[tMidChart] = 1; if (wr2.v.ses[1] - 1 > 0) TREND_SES[tMidChart + 1] = wr2.v.ses[1] - 1; }
    }
    function renderTrend() {
      var W = 330, H = 118, L = 24, R2 = 10, B = H - 22, T = 12;
      var n = 96, step = (W - L - R2) / (n - 1);
      function X(i) { return L + step * i; }
      /* 行点击下钻：TSEL 为所选监测点/通道时按其 24h 值确定性派生 96 时段曲线（getHistoryPMData） */
      var ES = TREND_ES, SES = TREND_SES, mid = tMidChart;
      if (TSEL) {
        ES = {}; SES = {};
        var sdD = 0, nmD = TSEL.key;
        for (var dI = 0; dI < nmD.length; dI++) sdD = (sdD * 31 + nmD.charCodeAt(dI)) % 9973;
        mid = 40 + sdD % 40;
        var esT = Math.max(1, TSEL.v.es[1]);
        ES[mid] = Math.max(1, Math.round(esT * 0.6));
        if (esT - ES[mid] > 0) ES[mid + 1] = esT - ES[mid];
        if (TSEL.v.ses[1] > 0) { SES[mid] = 1; if (TSEL.v.ses[1] - 1 > 0) SES[mid + 1] = TSEL.v.ses[1] - 1; }
      }
      var tMax = 4;
      Object.keys(ES).forEach(function (k) { if (ES[k] > tMax) tMax = ES[k]; });
      function Y(v) { return B - (B - T) * v / tMax; }
      var s = "";
      [0, Math.round(tMax / 2), tMax].forEach(function (v) {
        s += '<line x1="' + L + '" y1="' + Y(v) + '" x2="' + (W - R2) + '" y2="' + Y(v) + '" stroke="#E8EEEE" stroke-width=".8"/>'
          + '<text x="' + (L - 4) + '" y="' + (Y(v) + 2.5) + '" text-anchor="end" font-size="7.5" fill="#5C6B6B">' + v + "</text>";
      });
      var xm = X(mid) + step * 0.73;
      var mkTxt;
      if (TSEL) {
        var mS = mid * 15, fh3 = Math.floor(mS / 60) % 24, fm3 = mS % 60;
        mkTxt = (fh3 < 10 ? "0" : "") + fh3 + ":" + (fm3 < 10 ? "0" : "") + fm3 + " 误块集中时段";
      } else if (DEVROW_P) {
        var mTot = 720 + tMidChart * 15, fh2 = Math.floor(mTot / 60) % 24, fm2 = mTot % 60;
        mkTxt = (fh2 < 10 ? "0" : "") + fh2 + ":" + (fm2 < 10 ? "0" : "") + fm2 + " 光缆中断";
      } else mkTxt = "09:41 光缆中断";
      s += '<line x1="' + xm + '" y1="' + T + '" x2="' + xm + '" y2="' + B + '" stroke="#D64545" stroke-width=".8" stroke-dasharray="3 3" opacity=".8"/>'
        + '<text x="' + (xm + 3) + '" y="' + (T + 7) + '" font-size="7.5" fill="#D64545">' + mkTxt + "</text>";
      var esPts = [], sesPts = [];
      for (var i = 0; i < n; i++) {
        esPts.push(X(i).toFixed(1) + "," + Y(ES[i] || 0).toFixed(1));
        sesPts.push(X(i).toFixed(1) + "," + Y(SES[i] || 0).toFixed(1));
      }
      s += '<polyline points="' + sesPts.join(" ") + '" fill="none" stroke="#D98B1C" stroke-width="1.2" stroke-dasharray="4 3" stroke-linejoin="round"/>';
      s += '<polyline points="' + esPts.join(" ") + '" fill="none" stroke="#3B82C4" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>';
      Object.keys(ES).forEach(function (k) {
        var v = ES[k], i = +k;
        s += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="2.4" fill="#3B82C4"/>'
          + '<text x="' + X(i) + '" y="' + (Y(v) - 4) + '" text-anchor="middle" font-size="7.5" fill="#5C6B6B">' + v + "</text>";
      });
      s += '<line x1="' + L + '" y1="' + B + '" x2="' + (W - R2) + '" y2="' + B + '" stroke="#DCE5E4" stroke-width="1"/>';
      var TREND_LBLS = DEVROW_P
        ? [["09-10 12:00", 0], ["09-11 00:00", 48], ["12:00", 95]]
        : [["09-23 12:00", 0], ["09-24 00:00", 48], ["12:00", 95]];
      TREND_LBLS.forEach(function (a) {
        s += '<text x="' + X(a[1]) + '" y="' + (B + 12) + '" text-anchor="middle" font-size="7.5" fill="#5C6B6B">' + a[0] + "</text>";
      });
      var sub = TSEL
        ? "监测点 " + TSEL.name + " · " + TSEL.layTxt + " · " + (TSEL.loc === "far" ? "远端收" : "近端收") + "（15min 粒度 · getHistoryPMData）"
        : "最差监测点 " + (DEVROW_P ? worst.p.name + " · " + worst.lay : "OL16-3-1 · RST") + "（15min 粒度 · getHistoryPMData）";
      root.querySelector("[data-role=\"trend-sub\"]").textContent = sub;
      var svg = root.querySelector("[data-role=\"trend-chart\"] svg");
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.innerHTML = s;
    }

    /* 端口时隙利用率 */
    function renderUtil() {
      var list = PTS.map(function (p) { return { p: p, pct: p.cap ? p.used / p.cap * 100 : 0 }; })
        .sort(function (a, b) { return b.pct - a.pct; });
      root.querySelector("[data-role=\"util-list\"]").innerHTML = list.map(function (u) {
        var cls = u.pct >= 65 ? "hot" : (u.pct >= 55 ? "warm" : "");
        return '<div class="pm-util" title="' + u.p.name + "（" + u.p.rate + "）：VC-4 时隙 " + u.p.used + " / " + u.p.cap
          + "（getAllCCs 交叉连接派生）· 对端 " + u.p.peer + '">'
          + '<span class="nm">' + u.p.name + "</span>"
          + '<div class="track"><i class="' + cls + '" style="width:' + u.pct.toFixed(1) + '%"></i></div>'
          + '<span class="vl">' + u.pct.toFixed(1) + "%</span></div>";
      }).join("");
    }

    /* 性能明细表（粒度联动 + 监测层筛选 + 行点击下钻趋势图） */
    var G = "24h";
    var LAYF = "all";
    var TSEL = null;
    var LOC = { near: "近端收", far: "远端收" };
    var LAYCN = { RST: "RST", MST: "MST", L1: "RST", L2: "MST" };
    /* 性能门限（getTCATPParameter 查询口径 · 演示值）：MST CV 24h 门限 2880 与越限事件 EXC_B2 一致 */
    var PTHR = { cv: { 15: 180, 24: 2880 }, es: { 15: 40, 24: 600 }, ses: { 15: 6, 24: 60 } };
    function rowKey(r) { return r.p.name + "|" + r.lay + "|" + (r.ch ? r.ch.name : r.loc); }
    function renderRows() {
      var g = G === "15m" ? 0 : 1;
      var list = rows.filter(function (r) {
        if (LAYF === "all") return true;
        if (LAYF === "vc") return !!r.ch;
        if (LAYF === "rst") return r.lay === "RST" || r.lay === "L1";
        return r.lay === "MST" || r.lay === "L2";
      });
      root.querySelector("[data-role=\"pm-rows\"]").innerHTML = list.map(function (r, k) {
        var v = r.v, p = r.p, ch = r.ch;
        var cls = v.res === "fail" ? "fail" : (v.res === "warn" ? "warn" : "pass");
        var txt = v.res === "fail" ? "越限" : (v.res === "warn" ? "预警" : "正常");
        var tip = v.res === "fail" ? "存在未清除 NT_TCA 性能越限事件（见右栏）"
          : (v.res === "warn" ? "性能接近门限（SIG_DEGRAD 关联），建议关注光路" : "各项指标在门限内");
        var key = rowKey(r);
        var nameTd = ch
          ? '<td title="VC-12 通道终接点（TTP）· 承载业务：' + ch.biz + " · PJC 高阶 " + ch.pjc[0] + " 次 / 低阶 " + ch.pjc[1] + ' 次（24h，表 8 通道层可选参数）">'
            + '<span style="font-family:Consolas,monospace;">' + ch.name + '</span><span class="pm-lay">VC12</span></td>'
          : '<td title="PM 位置 /EMS=' + META_P.ems + "/ManagedElement=" + META_P.neId + "/PTP=/rack=1/shelf=" + p.shelf + "/slot=" + p.name.split("-")[1] + "/port=" + p.name.split("-")[2] + "（" + LAYCN[r.lay] + ' 终接层）">'
            + '<span style="font-family:Consolas,monospace;">' + p.name + '</span><span class="pm-lay">' + LAYCN[r.lay] + "</span></td>";
        function thCell(val, par, hot) {
          var thr = PTHR[par][g === 0 ? 15 : 24];
          var over = val > thr;
          var t = over ? ' title="当前值 ' + val + " ＞ 门限 " + thr + "（getTCATPParameter 查询 · " + (g === 0 ? "15 分钟" : "24 小时") + ' 粒度）"' : "";
          return '<td class="code' + (hot ? " hot" : "") + '"' + t + ">" + val + (over ? '<i class="pm-th"></i>' : "") + "</td>";
        }
        var util = ch
          ? '<td class="code" title="VC-12 通道为业务级监测点，无 VC-4 时隙占用口径">—</td>'
          : '<td class="code" title="VC-4 时隙 ' + p.used + " / " + p.cap + "（getAllCCs 派生）\">" + (p.used / p.cap * 100).toFixed(1) + "%</td>";
        return '<tr data-key="' + key + '"' + (TSEL && TSEL.key === key ? ' class="sel"' : "")
          + ' title="' + (ch ? "通道层监测点：点击行可在上方趋势图下钻该通道 24h 历史（getHistoryPMData）"
            : tip + " · 点击行可在上方趋势图下钻该监测点 24h 历史（getHistoryPMData）") + '">'
          + "<td>" + (k + 1) + "</td>"
          + nameTd
          + "<td>" + p.board + "</td>"
          + '<td title="拓扑连接对端网元（getAllTopologicalLinks）">' + p.peer + "</td>"
          + '<td title="监测位置 pMLocation（表 7）：' + LOC[r.loc] + (r.loc === "far" ? " = 对端接收本端发送方向" : " = 本端接收方向") + '"><span class="pm-loc">' + LOC[r.loc] + "</span></td>"
          + thCell(v.cv[g], "cv", false)
          + thCell(v.es[g], "es", v.es[g] > 0)
          + thCell(v.ses[g], "ses", v.ses[g] > 0)
          + '<td class="code">' + v.uas[g] + "</td>"
          + '<td class="code">' + v.bbe[g] + "</td>"
          + '<td class="code" title="接收光功率' + (p.rx < p.thr ? "：低于灵敏度门限 " + p.thr + " dBm，越限" : "（getAllCurrentPMData 快照）") + '">' + p.rx.toFixed(1) + "</td>"
          + '<td class="code">' + p.tx.toFixed(1) + "</td>"
          + util
          + '<td><span class="vr-badge ' + cls + '">' + txt + "</span></td>"
          + "</tr>";
      }).join("");
      root.querySelector("[data-role=\"pm-note\"]").textContent = DEVROW_P
        ? "监测点 " + (G === "15m" ? "15 分钟" : "24 小时") + " 粒度 · 全设备监测点 " + base.length + "（本表展示在用光口 " + PTS.length + " × 近端收/远端收：L1 物理层 + L2 TCM 子层双终接层）· CV = 误码块 · 角标 = 越过门限（getTCATPParameter）· 点击行可在趋势图下钻历史"
        : "监测点 " + (G === "15m" ? "15 分钟" : "24 小时") + " 粒度 · 全设备 132（本表展示在用光口 16 个监测点 × 近端收/远端收：RST 再生段 + MST 复用段，另附 VC-12 通道层 " + CH.length + " 条业务通道，以太 / 网管 / 时钟口计入汇总）· CV = B1/B2 误码块 · 角标 = 越过门限（getTCATPParameter）· 点击行可在趋势图下钻历史";
    }

    /* 粒度切换 */
    document.getElementById("ap2-pm-seg").addEventListener("click", function (e) {
      var t = e.target.closest("button[data-g]"); if (!t) return;
      this.querySelectorAll("button").forEach(function (b) { b.classList.remove("active"); });
      t.classList.add("active");
      G = t.getAttribute("data-g");
      root.querySelector(".pm-kpis").classList.toggle("mode15", G === "15m");
      root.querySelectorAll(".pm-card").forEach(function (c) {
        var k = G === "15m" ? "data-w15" : "data-w24";
        c.classList.toggle("warn", c.getAttribute(k) === "1");
      });
      renderRows();
    });

    /* 监测层筛选（表 5：RST 再生段 / MST 复用段 / VC-12 通道层） */
    document.getElementById("ap2-pm-lay-seg").addEventListener("click", function (e) {
      var t = e.target.closest("button[data-lay]"); if (!t) return;
      this.querySelectorAll("button").forEach(function (b) { b.classList.remove("active"); });
      t.classList.add("active");
      LAYF = t.getAttribute("data-lay");
      renderRows();
    });

    /* 明细行点击 → 趋势图下钻（再次点击同一行取消下钻） */
    root.querySelector('[data-role="pm-rows"]').addEventListener("click", function (e) {
      var tr = e.target.closest("tr[data-key]"); if (!tr) return;
      var key = tr.getAttribute("data-key");
      var r = null;
      for (var i = 0; i < rows.length; i++) if (rowKey(rows[i]) === key) { r = rows[i]; break; }
      if (!r) return;
      TSEL = (TSEL && TSEL.key === key) ? null
        : { key: key, name: r.ch ? r.ch.name : r.p.name, layTxt: r.ch ? "VC12" : LAYCN[r.lay], loc: r.loc, v: r.v };
      renderRows(); renderTrend();
    });

    renderKPI(); renderEV(); renderOpt(); renderTrend(); renderUtil(); renderRows();
  })();
})();
};

window.ResourceSdhPortrait = Object.freeze({
  mount: function (host, device) {
    currentDevice = device;
    host.replaceChildren(document.getElementById("resource-asset-profile-source").content.cloneNode(true));
    mountSdhPortrait();
  }
});
}());
