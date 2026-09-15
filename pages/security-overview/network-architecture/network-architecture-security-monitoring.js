(function () {
  "use strict";

  const DESIGN_WIDTH = 1920;
  const DESIGN_HEIGHT = 1080;
  const MIN_PAGE_SCALE = 0.68;
  const ARCHITECTURE_BASE_WIDTH = 1660;
  const ARCHITECTURE_BASE_HEIGHT = 760;
  const ARCHITECTURE_CITY_CARDS_PER_ROW = 6;
  const ARCHITECTURE_CITY_ADDITIONAL_ROW_HEIGHT = 212;
  const MIN_ARCHITECTURE_SCALE = 0.7;
  const MAX_ARCHITECTURE_SCALE = 1.6;
  const ARCHITECTURE_SCALE_STEP = 0.1;
  const MIN_TOPOLOGY_SCALE = 0.75;
  const MAX_TOPOLOGY_SCALE = 1.6;
  const TOPOLOGY_SCALE_STEP = 0.1;
  const ENCRYPTION_ICON = "assets/vertical-encryption-reference.png";
  const CONTROL_TOPOLOGY_IMAGE = "assets/control-center-topology-generated-v2.png";
  const CITY_TOPOLOGY_IMAGE = "assets/city-topology-generated-v2.png";
  const BACKBONE_ROUTER_IMAGE = "assets/router-backbone-node-generated-v1.png";
  const TOPOLOGY_IMAGE_WIDTH = 1672;
  const TOPOLOGY_IMAGE_HEIGHT = 941;

  /*
   * 省级传输网管网承载层独立于各地市安全域。坐标以 1672 × 941 逻辑画布维护，
   * 不参与顶部资产和不合规统计。
   */
  const BACKBONE_ROUTER_TEMPLATES = [
    { id: "core-a", role: "核心", plane: "CORE-A", name: "省级核心路由器 A", type: "省级核心路由器", rect: [548, 54, 180, 104] },
    { id: "core-b", role: "核心", plane: "CORE-B", name: "省级核心路由器 B", type: "省级核心路由器", rect: [944, 54, 180, 104] },
    { id: "fuzhou-pe-a", role: "PE", plane: "PE-A", city: "福州", name: "福州 PE-A 路由器", type: "地市 PE 路由器", rect: [51, 300, 90, 72] },
    { id: "ningde-pe-a", role: "PE", plane: "PE-A", city: "宁德", name: "宁德 PE-A 路由器", type: "地市 PE 路由器", rect: [244, 300, 90, 72] },
    { id: "xiamen-pe-a", role: "PE", plane: "PE-A", city: "厦门", name: "厦门 PE-A 路由器", type: "地市 PE 路由器", rect: [437, 300, 90, 72] },
    { id: "putian-pe-a", role: "PE", plane: "PE-A", city: "莆田", name: "莆田 PE-A 路由器", type: "地市 PE 路由器", rect: [630, 300, 90, 72] },
    { id: "sanming-pe-a", role: "PE", plane: "PE-A", city: "三明", name: "三明 PE-A 路由器", type: "地市 PE 路由器", rect: [823, 300, 90, 72] },
    { id: "quanzhou-pe-a", role: "PE", plane: "PE-A", city: "泉州", name: "泉州 PE-A 路由器", type: "地市 PE 路由器", rect: [1016, 300, 90, 72] },
    { id: "zhangzhou-pe-a", role: "PE", plane: "PE-A", city: "漳州", name: "漳州 PE-A 路由器", type: "地市 PE 路由器", rect: [1209, 300, 90, 72] },
    { id: "nanping-pe-a", role: "PE", plane: "PE-A", city: "南平", name: "南平 PE-A 路由器", type: "地市 PE 路由器", rect: [1402, 300, 90, 72] },
    { id: "longyan-pe-a", role: "PE", plane: "PE-A", city: "龙岩", name: "龙岩 PE-A 路由器", type: "地市 PE 路由器", rect: [1592, 300, 80, 72] },
    { id: "fuzhou-pe-b", role: "PE", plane: "PE-B", city: "福州", name: "福州 PE-B 路由器", type: "地市 PE 路由器", rect: [51, 620, 90, 72] },
    { id: "ningde-pe-b", role: "PE", plane: "PE-B", city: "宁德", name: "宁德 PE-B 路由器", type: "地市 PE 路由器", rect: [244, 620, 90, 72] },
    { id: "xiamen-pe-b", role: "PE", plane: "PE-B", city: "厦门", name: "厦门 PE-B 路由器", type: "地市 PE 路由器", rect: [437, 620, 90, 72] },
    { id: "putian-pe-b", role: "PE", plane: "PE-B", city: "莆田", name: "莆田 PE-B 路由器", type: "地市 PE 路由器", rect: [630, 620, 90, 72] },
    { id: "sanming-pe-b", role: "PE", plane: "PE-B", city: "三明", name: "三明 PE-B 路由器", type: "地市 PE 路由器", rect: [823, 620, 90, 72] },
    { id: "quanzhou-pe-b", role: "PE", plane: "PE-B", city: "泉州", name: "泉州 PE-B 路由器", type: "地市 PE 路由器", rect: [1016, 620, 90, 72] },
    { id: "zhangzhou-pe-b", role: "PE", plane: "PE-B", city: "漳州", name: "漳州 PE-B 路由器", type: "地市 PE 路由器", rect: [1209, 620, 90, 72] },
    { id: "nanping-pe-b", role: "PE", plane: "PE-B", city: "南平", name: "南平 PE-B 路由器", type: "地市 PE 路由器", rect: [1402, 620, 90, 72] },
    { id: "longyan-pe-b", role: "PE", plane: "PE-B", city: "龙岩", name: "龙岩 PE-B 路由器", type: "地市 PE 路由器", rect: [1592, 620, 80, 72] }
  ];

  const BACKBONE_CITY_LABELS = [
    { city: "福州", x: 96 }, { city: "宁德", x: 289 }, { city: "厦门", x: 482 },
    { city: "莆田", x: 675 }, { city: "三明", x: 868 }, { city: "泉州", x: 1061 },
    { city: "漳州", x: 1254 }, { city: "南平", x: 1447 }, { city: "龙岩", x: 1632 }
  ];

  const backboneTopology = {
    id: "backbone",
    name: "传输网管网",
    siteType: "backbone",
    role: "省级逻辑承载",
    issues: []
  };

  const RESOURCE_STAT_META = [
    { key: "servers", label: "网管服务器" },
    { key: "terminals", label: "网管终端" },
    { key: "gateways", label: "网关网元" },
    { key: "switches", label: "交换机" },
    { key: "security", label: "安全设备" },
    { key: "encryption", label: "纵向加密装置" }
  ];

  const domainMeta = {
    service: {
      label: "网管服务器域",
      shortLabel: "服务器域",
      icon: "服",
      description: "网管服务器与省侧安全支撑设备",
      resourceKey: "servers"
    },
    gateway: {
      label: "网关网元域",
      shortLabel: "网元域",
      icon: "网",
      description: "网关网元及接入安全监测设备",
      resourceKey: "gateways"
    },
    operations: {
      label: "网管终端域",
      shortLabel: "终端域",
      icon: "终",
      description: "运维终端、堡垒机与审计设备",
      resourceKey: "terminals"
    }
  };

  function getDomainLabel(domainKey) {
    if (domainKey === "backbone") return "传输网管网";
    return domainMeta[domainKey] ? domainMeta[domainKey].label : "待接入安全域";
  }

  /*
   * 每个 rect 都以 1672 × 941 原图像素坐标维护，渲染时再换算为百分比。
   * 这些名称、类型和位置用于原型示意；具体资产属性来自待接入资产台账。
   */
  const CONTROL_ASSET_TEMPLATES = [
    { id: "server-01", domain: "service", name: "网管服务器 01", type: "网管服务器", category: "服务器", icon: "服", rect: [58, 137, 82, 114] },
    { id: "server-02", domain: "service", name: "网管服务器 02", type: "网管服务器", category: "服务器", icon: "服", rect: [142, 137, 82, 114] },
    { id: "server-03", domain: "service", name: "网管服务器 03", type: "网管服务器", category: "服务器", icon: "服", rect: [226, 137, 82, 114] },
    { id: "server-04", domain: "service", name: "网管服务器 04", type: "网管服务器", category: "服务器", icon: "服", rect: [310, 137, 82, 114] },
    { id: "server-05", domain: "service", name: "网管服务器 05", type: "网管服务器", category: "服务器", icon: "服", rect: [58, 267, 82, 116] },
    { id: "server-06", domain: "service", name: "网管服务器 06", type: "网管服务器", category: "服务器", icon: "服", rect: [142, 267, 82, 116] },
    { id: "server-07", domain: "service", name: "网管服务器 07", type: "网管服务器", category: "服务器", icon: "服", rect: [226, 267, 82, 116] },
    { id: "server-08", domain: "service", name: "网管服务器 08", type: "网管服务器", category: "服务器", icon: "服", rect: [310, 267, 82, 116] },
    { id: "service-security", domain: "service", name: "网管服务器域安全设备", type: "安全防护设备", category: "安全设备", icon: "盾", rect: [399, 178, 119, 76] },
    { id: "service-inspection", domain: "service", name: "网管服务器域检测设备", type: "入侵检测设备", category: "安全设备", icon: "检", rect: [403, 284, 118, 77] },
    { id: "service-switch", domain: "service", name: "网管服务器域接入交换机", type: "交换机", category: "交换设备", icon: "交", rect: [197, 398, 181, 61] },
    { id: "terminal-01", domain: "operations", name: "运维终端 01", type: "网管终端", category: "终端", icon: "终", rect: [603, 141, 104, 82] },
    { id: "terminal-02", domain: "operations", name: "运维终端 02", type: "网管终端", category: "终端", icon: "终", rect: [714, 141, 104, 82] },
    { id: "terminal-03", domain: "operations", name: "运维终端 03", type: "网管终端", category: "终端", icon: "终", rect: [825, 141, 104, 82] },
    { id: "terminal-04", domain: "operations", name: "运维终端 04", type: "网管终端", category: "终端", icon: "终", rect: [603, 269, 104, 84] },
    { id: "terminal-05", domain: "operations", name: "运维终端 05", type: "网管终端", category: "终端", icon: "终", rect: [714, 269, 104, 84] },
    { id: "terminal-06", domain: "operations", name: "运维终端 06", type: "网管终端", category: "终端", icon: "终", rect: [825, 269, 104, 84] },
    { id: "operations-bastion", domain: "operations", name: "运维堡垒机", type: "运维审计设备", category: "安全设备", icon: "堡", rect: [947, 177, 126, 79] },
    { id: "operations-audit", domain: "operations", name: "运维日志审计设备", type: "日志审计设备", category: "安全设备", icon: "审", rect: [947, 283, 126, 81] },
    { id: "operations-switch", domain: "operations", name: "网管终端域接入交换机", type: "交换机", category: "交换设备", icon: "交", rect: [748, 397, 181, 69] },
    { id: "gateway-antenna-01", domain: "gateway", name: "网关网元 01", type: "网关网元", category: "网元", icon: "网", rect: [1169, 135, 104, 87] },
    { id: "gateway-antenna-02", domain: "gateway", name: "网关网元 02", type: "网关网元", category: "网元", icon: "网", rect: [1320, 135, 104, 87] },
    { id: "gateway-antenna-03", domain: "gateway", name: "网关网元 03", type: "网关网元", category: "网元", icon: "网", rect: [1484, 135, 106, 87] },
    { id: "gateway-switch-01", domain: "gateway", name: "网关域交换机 01", type: "交换机", category: "交换设备", icon: "交", rect: [1158, 274, 113, 70] },
    { id: "gateway-switch-02", domain: "gateway", name: "网关域交换机 02", type: "交换机", category: "交换设备", icon: "交", rect: [1307, 274, 113, 70] },
    { id: "gateway-switch-03", domain: "gateway", name: "网关域交换机 03", type: "交换机", category: "交换设备", icon: "交", rect: [1420, 274, 113, 70] },
    { id: "gateway-firewall", domain: "gateway", name: "网关域防火墙", type: "防火墙", category: "安全设备", icon: "墙", rect: [1535, 274, 112, 70] },
    { id: "gateway-switch-core", domain: "gateway", name: "网关网元域核心交换机", type: "交换机", category: "交换设备", icon: "交", rect: [1285, 395, 181, 69] },
    { id: "backbone-switch-01", domain: "gateway", name: "主备调承载交换机 01", type: "交换机", category: "交换设备", icon: "交", rect: [590, 586, 196, 72] },
    { id: "backbone-switch-02", domain: "gateway", name: "主备调承载交换机 02", type: "交换机", category: "交换设备", icon: "交", rect: [890, 586, 198, 72] },
    { id: "encryption-01", domain: "gateway", name: "纵向加密认证装置 01", type: "纵向加密装置", category: "纵密设备", icon: "密", rect: [632, 792, 158, 78] },
    { id: "encryption-02", domain: "gateway", name: "纵向加密认证装置 02", type: "纵向加密装置", category: "纵密设备", icon: "密", rect: [877, 792, 159, 78] }
  ];

  const CITY_ASSET_TEMPLATES = [
    { id: "terminal-01", domain: "operations", name: "运维终端 01", type: "网管终端", category: "终端", icon: "终", rect: [57, 159, 108, 88] },
    { id: "terminal-02", domain: "operations", name: "运维终端 02", type: "网管终端", category: "终端", icon: "终", rect: [183, 159, 108, 88] },
    { id: "terminal-03", domain: "operations", name: "运维终端 03", type: "网管终端", category: "终端", icon: "终", rect: [308, 159, 108, 88] },
    { id: "terminal-04", domain: "operations", name: "运维终端 04", type: "网管终端", category: "终端", icon: "终", rect: [433, 159, 108, 88] },
    { id: "terminal-05", domain: "operations", name: "运维终端 05", type: "网管终端", category: "终端", icon: "终", rect: [57, 333, 108, 88] },
    { id: "terminal-06", domain: "operations", name: "运维终端 06", type: "网管终端", category: "终端", icon: "终", rect: [183, 333, 108, 88] },
    { id: "terminal-07", domain: "operations", name: "运维终端 07", type: "网管终端", category: "终端", icon: "终", rect: [308, 333, 108, 88] },
    { id: "terminal-08", domain: "operations", name: "运维终端 08", type: "网管终端", category: "终端", icon: "终", rect: [433, 333, 108, 88] },
    { id: "operations-firewall", domain: "operations", name: "地市边界防火墙", type: "防火墙", category: "安全设备", icon: "墙", rect: [621, 157, 142, 91] },
    { id: "operations-security", domain: "operations", name: "地市安全防护设备", type: "安全防护设备", category: "安全设备", icon: "盾", rect: [621, 289, 142, 78] },
    { id: "operations-inspection", domain: "operations", name: "地市检测设备", type: "入侵检测设备", category: "安全设备", icon: "检", rect: [621, 390, 142, 80] },
    { id: "gateway-switch-01", domain: "gateway", name: "网关网元 01", type: "交换机", category: "交换设备", icon: "交", rect: [914, 177, 105, 78] },
    { id: "gateway-switch-02", domain: "gateway", name: "网关网元 02", type: "交换机", category: "交换设备", icon: "交", rect: [1019, 177, 105, 78] },
    { id: "gateway-router-01", domain: "gateway", name: "网关网元 03", type: "路由器", category: "网元", icon: "路", rect: [1124, 173, 106, 82] },
    { id: "gateway-router-02", domain: "gateway", name: "网关网元 04", type: "路由器", category: "网元", icon: "路", rect: [1262, 173, 106, 82] },
    { id: "gateway-switch-03", domain: "gateway", name: "网关网元 05", type: "交换机", category: "交换设备", icon: "交", rect: [1398, 177, 106, 78] },
    { id: "gateway-switch-04", domain: "gateway", name: "网关网元 06", type: "交换机", category: "交换设备", icon: "交", rect: [1510, 177, 106, 78] },
    { id: "gateway-collector", domain: "gateway", name: "地市网关采集设备", type: "安全数据采集设备", category: "安全设备", icon: "采", rect: [1180, 380, 177, 83] },
    { id: "backbone-switch-01", domain: "gateway", name: "地市承载交换机 01", type: "交换机", category: "交换设备", icon: "交", rect: [611, 567, 181, 87] },
    { id: "backbone-switch-02", domain: "gateway", name: "地市承载交换机 02", type: "交换机", category: "交换设备", icon: "交", rect: [897, 568, 181, 87] },
    { id: "encryption-01", domain: "gateway", name: "纵向加密认证装置 01", type: "纵向加密装置", category: "纵密设备", icon: "密", rect: [607, 787, 180, 88] },
    { id: "encryption-02", domain: "gateway", name: "纵向加密认证装置 02", type: "纵向加密装置", category: "纵密设备", icon: "密", rect: [894, 787, 180, 88] }
  ];

  /*
   * 总览画布采用固定 12 列微网格：每张地市卡片跨 2 列。
   * 显式定义位置，避免为了视觉排序而改变 sites 的数据顺序，进而影响不合规项排序。
   */
  const CITY_CARD_LAYOUT_ORDER = [
    { id: "sanming", row: 1, column: 1 },
    { id: "nanping", row: 1, column: 3 },
    { id: "putian", row: 1, column: 5 },
    { id: "fuzhou-city", row: 1, column: 7 },
    { id: "ningde-city", row: 1, column: 9 },
    { id: "quanzhou", row: 1, column: 11 },
    { id: "longyan", row: 2, column: 4 },
    { id: "zhangzhou", row: 2, column: 6 },
    { id: "xiamen", row: 2, column: 8 }
  ];

  const sites = [
    {
      id: "fuzhou",
      name: "福州",
      role: "主调",
      siteType: "control",
      hasServiceDomain: true,
      encryption: 2,
      resources: { switches: 4, servers: 6, terminals: 8, gateways: 24, security: 6 },
      issues: []
    },
    {
      id: "ningde",
      name: "宁德",
      role: "备调",
      siteType: "control",
      hasServiceDomain: true,
      encryption: 2,
      resources: { switches: 4, servers: 6, terminals: 6, gateways: 20, security: 5 },
      issues: [
        {
          id: "ISSUE-001",
          domain: "service",
          title: "缺乏日志审计服务器",
          description: "网管服务器域未识别到日志审计服务器，无法形成完整操作留痕。"
        }
      ]
    },
    {
      id: "fuzhou-city",
      name: "福州",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 3, servers: 0, terminals: 8, gateways: 20, security: 3 },
      issues: []
    },
    {
      id: "ningde-city",
      name: "宁德",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 6, gateways: 14, security: 3 },
      issues: []
    },
    {
      id: "xiamen",
      name: "厦门",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 3, servers: 0, terminals: 7, gateways: 18, security: 3 },
      issues: []
    },
    {
      id: "putian",
      name: "莆田",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 5, gateways: 12, security: 3 },
      issues: []
    },
    {
      id: "sanming",
      name: "三明",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 4, gateways: 10, security: 3 },
      issues: [
        {
          id: "ISSUE-002",
          domain: "operations",
          title: "运维访问路径绕过堡垒机",
          description: "发现运维终端绕过堡垒机访问网关网元的路径，访问链路不符合受控要求。"
        }
      ]
    },
    {
      id: "quanzhou",
      name: "泉州",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 1,
      resources: { switches: 3, servers: 0, terminals: 8, gateways: 22, security: 3 },
      issues: [
        {
          id: "ISSUE-003",
          domain: "gateway",
          title: "网管网边界纵密设备缺失",
          description: "网关网元域至传输网管网边界仅检测到 1 台纵向加密认证装置，另一侧位置缺失。"
        }
      ]
    },
    {
      id: "zhangzhou",
      name: "漳州",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 6, gateways: 15, security: 3 },
      issues: []
    },
    {
      id: "nanping",
      name: "南平",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 4, gateways: 11, security: 3 },
      issues: []
    },
    {
      id: "longyan",
      name: "龙岩",
      role: "地市",
      siteType: "city",
      hasServiceDomain: false,
      encryption: 2,
      resources: { switches: 2, servers: 0, terminals: 4, gateways: 10, security: 3 },
      issues: []
    }
  ];

  let activeSite = sites[0];
  let activeTopologyMode = "site";
  let activeDomain = "operations";
  let activeDeviceId = "";
  let deviceRegistry = new Map();
  let architectureScale = 1;
  let architectureWorldWidth = ARCHITECTURE_BASE_WIDTH;
  let architectureWorldHeight = ARCHITECTURE_BASE_HEIGHT;
  let topologyScale = 1;
  let topologyPanX = 0;
  let topologyPanY = 0;
  let toastTimer = 0;
  let configReturnTarget = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function updatePrototypeScale() {
    const viewport = document.getElementById("prototype-viewport");
    const stage = document.getElementById("prototype-stage");
    const canvas = document.getElementById("prototype-canvas");
    if (!viewport || !stage || !canvas) return;

    const scale = Math.max(
      MIN_PAGE_SCALE,
      Math.min(viewport.clientWidth / DESIGN_WIDTH, viewport.clientHeight / DESIGN_HEIGHT)
    );
    canvas.style.transform = "scale(" + scale + ")";
    stage.style.width = Math.round(DESIGN_WIDTH * scale) + "px";
    stage.style.height = Math.round(DESIGN_HEIGHT * scale) + "px";
  }

  function getSiteLabel(site) {
    return site.name + (site.siteType === "control" ? site.role : "市公司");
  }

  function getSiteStatus(site) {
    return site.issues.length > 0 ? "noncompliant" : "normal";
  }

  function createDomainButton(site, domainKey) {
    const domain = domainMeta[domainKey];
    const count = site.resources[domain.resourceKey] || 0;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "site-domain-button site-domain-button--" + domainKey;
    button.dataset.openSiteId = site.id;
    button.dataset.openDomain = domainKey;
    button.setAttribute("aria-label", getSiteLabel(site) + "，" + domain.label + "，点击查看实际网络拓扑");
    button.innerHTML =
      '<span class="site-domain-button__icon" aria-hidden="true">' + domain.icon + '</span>' +
      '<span class="site-domain-button__copy"><strong>' + domain.label + '</strong><small>' + count + ' 台示例设备</small></span>' +
      '<span class="site-domain-button__arrow" aria-hidden="true">›</span>';
    return button;
  }

  function createEncryptionBoundary(site) {
    const boundary = document.createElement("div");
    const hasMissingEncryption = site.encryption < 2;
    boundary.className = "encryption-boundary" + (hasMissingEncryption ? " encryption-boundary--missing" : "");
    boundary.setAttribute(
      "aria-label",
      getSiteLabel(site) + "纵向加密安全边界，" + (hasMissingEncryption ? "纵密装置缺失" : "已识别纵密装置")
    );

    const statusVisual = hasMissingEncryption
      ? '<span class="encryption-placeholder" aria-label="纵向加密认证装置缺失">!</span>'
      : '<img src="' + ENCRYPTION_ICON + '" alt="纵向加密认证装置">';

    boundary.innerHTML =
      '<span class="encryption-boundary__label">纵密安全边界</span>' +
      '<span class="encryption-boundary__icons">' + statusVisual + '</span>';
    return boundary;
  }

  function createSiteCard(site) {
    const status = getSiteStatus(site);
    const article = document.createElement("article");
    article.className = "site-card site-card--" + site.siteType + " site-card--" + status;
    article.dataset.siteId = site.id;

    const header = document.createElement("header");
    header.className = "site-card__header";
    const statusText = status === "normal" ? "未发现不合规" : site.issues.length + " 项不合规";
    const serviceNote = '<span class="site-status">' + statusText + '</span>';
    header.innerHTML =
      '<div class="site-card__identity">' +
        '<span class="site-card__role">' + escapeHtml(site.role) + '</span>' +
        '<strong class="site-card__name">' + escapeHtml(getSiteLabel(site)) + '</strong>' +
      '</div>' + serviceNote;

    const domains = document.createElement("div");
    domains.className = "site-card__domains";
    if (site.hasServiceDomain) domains.appendChild(createDomainButton(site, "service"));
    domains.appendChild(createDomainButton(site, "operations"));
    domains.appendChild(createDomainButton(site, "gateway"));

    article.appendChild(header);
    if (site.siteType === "city") {
      article.appendChild(createEncryptionBoundary(site));
      article.appendChild(domains);
    } else {
      article.appendChild(domains);
      article.appendChild(createEncryptionBoundary(site));
    }
    if (site.siteType === "city") {
      const openOverlay = document.createElement("button");
      openOverlay.type = "button";
      openOverlay.className = "site-card__open-overlay";
      openOverlay.dataset.openSiteId = site.id;
      openOverlay.dataset.openDomain = "operations";
      openOverlay.setAttribute("aria-label", "查看" + getSiteLabel(site) + "实际网络拓扑");
      article.appendChild(openOverlay);
    }
    return article;
  }

  function applyArchitectureScale() {
    const canvas = document.querySelector("[data-architecture-canvas]");
    const stage = document.querySelector("[data-architecture-canvas-stage]");
    const scaleLabel = document.querySelector("[data-architecture-scale]");
    if (canvas) {
      canvas.style.width = architectureWorldWidth + "px";
      canvas.style.height = architectureWorldHeight + "px";
      canvas.style.transform = "scale(" + architectureScale + ")";
    }
    if (stage) {
      stage.style.width = Math.round(architectureWorldWidth * architectureScale) + "px";
      stage.style.height = Math.round(architectureWorldHeight * architectureScale) + "px";
    }
    if (scaleLabel) scaleLabel.textContent = Math.round(architectureScale * 100) + "%";
  }

  function setArchitectureScale(nextScale) {
    const viewport = document.querySelector("[data-architecture-viewport]");
    const previousScale = architectureScale;
    const centerX = viewport ? (viewport.scrollLeft + viewport.clientWidth / 2) / previousScale : 0;
    const centerY = viewport ? (viewport.scrollTop + viewport.clientHeight / 2) / previousScale : 0;
    architectureScale = Math.min(MAX_ARCHITECTURE_SCALE, Math.max(MIN_ARCHITECTURE_SCALE, nextScale));
    architectureScale = Math.round(architectureScale * 100) / 100;
    applyArchitectureScale();
    if (viewport) {
      viewport.scrollLeft = centerX * architectureScale - viewport.clientWidth / 2;
      viewport.scrollTop = centerY * architectureScale - viewport.clientHeight / 2;
    }
  }

  function resetArchitectureView() {
    const viewport = document.querySelector("[data-architecture-viewport]");
    architectureScale = 1;
    applyArchitectureScale();
    if (viewport) {
      window.requestAnimationFrame(function () {
        viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
        viewport.scrollTop = 0;
      });
    }
  }

  function configureArchitectureWorld(cityCount) {
    const cityCardGrid = document.querySelector("[data-city-card-grid]");
    const rows = Math.max(2, Math.ceil(cityCount / ARCHITECTURE_CITY_CARDS_PER_ROW));
    architectureWorldWidth = ARCHITECTURE_BASE_WIDTH;
    architectureWorldHeight = ARCHITECTURE_BASE_HEIGHT + Math.max(0, rows - 2) * ARCHITECTURE_CITY_ADDITIONAL_ROW_HEIGHT;
    if (cityCardGrid) cityCardGrid.style.removeProperty("--city-columns");
    applyArchitectureScale();
  }

  function renderCityCardConnections(cityCardGrid) {
    const connectionLayer = document.createElement("div");
    connectionLayer.className = "city-card-grid__connections";
    connectionLayer.setAttribute("aria-hidden", "true");

    const directOffsets = [-665, -399, -133, 133, 399, 665];
    const dropOffsets = [-266, 0, 266];
    connectionLayer.innerHTML =
      directOffsets.map(function (offset) {
        return '<span class="city-card-grid__connector city-card-grid__connector--direct" style="--city-connection-x:' + offset + 'px"></span>';
      }).join("") +
      '<span class="city-card-grid__connector city-card-grid__connector--trunk"></span>' +
      '<span class="city-card-grid__connector city-card-grid__connector--rail"></span>' +
      dropOffsets.map(function (offset) {
        return '<span class="city-card-grid__connector city-card-grid__connector--drop" style="--city-connection-x:' + offset + 'px"></span>';
      }).join("");
    cityCardGrid.appendChild(connectionLayer);
  }

  function renderArchitecture() {
    const controlCenterRow = document.querySelector("[data-control-center-row]");
    const cityCardGrid = document.querySelector("[data-city-card-grid]");
    if (!controlCenterRow || !cityCardGrid) return;

    controlCenterRow.innerHTML = "";
    cityCardGrid.innerHTML = "";
    const citySites = sites.filter(function (site) { return site.siteType === "city"; });
    const citySitesById = new Map(citySites.map(function (site) { return [site.id, site]; }));
    configureArchitectureWorld(citySites.length);

    sites.filter(function (site) { return site.siteType === "control"; }).forEach(function (site) {
      controlCenterRow.appendChild(createSiteCard(site));
    });

    renderCityCardConnections(cityCardGrid);
    CITY_CARD_LAYOUT_ORDER.forEach(function (placement) {
      const site = citySitesById.get(placement.id);
      if (!site) return;
      const card = createSiteCard(site);
      card.classList.add("city-card--row-" + placement.row);
      card.style.gridColumn = placement.column + " / span 2";
      card.style.gridRow = String(placement.row);
      cityCardGrid.appendChild(card);
    });
    resetArchitectureView();
  }

  function renderOverviewResourceStats() {
    const stats = document.querySelector("[data-overview-resource-stats]");
    if (!stats) return;
    const totals = sites.reduce(function (result, site) {
      RESOURCE_STAT_META.forEach(function (item) {
        const value = item.key === "encryption" ? site.encryption : (site.resources[item.key] || 0);
        result[item.key] = (result[item.key] || 0) + value;
      });
      return result;
    }, {});
    stats.innerHTML = RESOURCE_STAT_META.map(function (item) {
      return '<span class="overview-resource-stat" data-resource-stat="' + item.key + '">' +
        '<span class="overview-resource-stat__label">' + escapeHtml(item.label) + '</span>' +
        '<strong class="overview-resource-stat__value" data-overview-resource-value="' + item.key + '">' + totals[item.key] + '</strong>' +
        '<span>台</span>' +
      '</span>';
    }).join("");
  }

  function getAllIssues() {
    return sites.flatMap(function (site) {
      return site.issues.map(function (issue) {
        return { site: site, issue: issue };
      });
    });
  }

  function createIssueCard(site, issue, includeAction) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "issue-card";
    button.dataset.issueSiteId = site.id;
    button.dataset.issueDomain = issue.domain;
    button.innerHTML =
      '<span class="issue-card__meta">' +
        '<span class="issue-card__location">' + escapeHtml(getSiteLabel(site)) + ' · ' + escapeHtml(domainMeta[issue.domain].label) + '</span>' +
      '</span>' +
      '<strong class="issue-card__title">' + escapeHtml(issue.title) + '</strong>' +
      '<span class="issue-card__description">' + escapeHtml(issue.description) + '</span>' +
      (includeAction ? '<span class="issue-card__action">定位问题拓扑 →</span>' : "");
    return button;
  }

  function renderOverviewIssues() {
    const issues = getAllIssues();
    const issueList = document.querySelector("[data-overview-issue-list]");
    const issueCount = document.querySelector("[data-overview-issue-count]");
    const affectedSiteCount = document.querySelector("[data-overview-affected-site-count]");
    if (!issueList || !issueCount || !affectedSiteCount) return;

    issueCount.textContent = issues.length;
    affectedSiteCount.textContent = new Set(issues.map(function (item) { return item.site.id; })).size;
    issueList.innerHTML = "";
    issues.forEach(function (item) {
      issueList.appendChild(createIssueCard(item.site, item.issue, true));
    });
  }

  function getDomainKeys(site) {
    return site.hasServiceDomain ? ["service", "operations", "gateway"] : ["operations", "gateway"];
  }

  function getAssetTemplates(site) {
    return site.siteType === "city" ? CITY_ASSET_TEMPLATES : CONTROL_ASSET_TEMPLATES;
  }

  function getAssetStatus(site, domainKey, index) {
    const hasIssue = site.issues.some(function (issue) { return issue.domain === domainKey; });
    const templates = getAssetTemplates(site);
    const firstAssetIndex = templates.findIndex(function (template) { return template.domain === domainKey; });
    return hasIssue && index === firstAssetIndex ? "需关注（原型示例）" : "在线（原型示例）";
  }

  function makeAsset(site, template, index) {
    const issueInDomain = site.issues.some(function (issue) { return issue.domain === template.domain; });
    const templates = getAssetTemplates(site);
    const firstAssetIndex = templates.findIndex(function (item) { return item.domain === template.domain; });
    const alarmCount = issueInDomain && index === firstAssetIndex ? 1 : 0;
    return {
      id: site.id + "-asset-" + template.id,
      siteId: site.id,
      site: getSiteLabel(site),
      domain: template.domain,
      name: getSiteLabel(site) + " · " + template.name,
      type: template.type,
      category: template.category,
      icon: template.icon,
      rect: template.rect,
      status: getAssetStatus(site, template.domain, index),
      alarmCount: alarmCount,
      deviceInfo: {
        assetId: "待接入资产台账",
        vendor: "待接入资产台账",
        model: "待接入资产台账",
        location: "图示位置（原型示意）"
      },
      networkInfo: {
        managementIp: "待接入配置采集",
        subnet: "待接入配置采集",
        vlanVrfVpn: "待接入配置采集",
        upstreamDevice: "待接入配置采集",
        upstreamPort: "待接入配置采集",
        lastCollection: "待采集"
      },
      configProfile: [
        { key: "管理协议", value: "待接入配置采集" },
        { key: "访问控制策略", value: "待接入配置采集" },
        { key: "日志与告警策略", value: "待接入配置采集" }
      ],
      source: "原型示意；待接入资产台账/待接入配置采集"
    };
  }

  function getSiteAssets(site) {
    return getAssetTemplates(site).map(function (template, index) {
      return makeAsset(site, template, index);
    });
  }

  function makeBackboneAsset(template) {
    const matchedSite = template.city ?
      (sites.find(function (site) { return site.siteType === "city" && site.name === template.city; }) ||
        sites.find(function (site) { return site.name === template.city; })) : null;
    const locationLabel = matchedSite ? getSiteLabel(matchedSite) : "省级核心";
    return {
      id: "backbone-router-" + template.id,
      siteId: backboneTopology.id,
      site: locationLabel,
      domain: "backbone",
      name: matchedSite ? locationLabel + " " + template.plane + " 路由器" : template.name,
      type: template.type,
      category: "路由器",
      icon: "路",
      rect: template.rect,
      plane: template.plane,
      routerRole: template.role,
      city: template.city || "省级核心",
      status: "待接入",
      alarmCount: 0,
      deviceInfo: {
        assetId: "待接入资产台账",
        vendor: "待接入资产台账",
        model: "待接入资产台账",
        location: "省级核心与地市 PE 路由器逻辑承载示意"
      },
      networkInfo: {
        managementIp: "待接入配置采集",
        subnet: "待接入配置采集",
        vlanVrfVpn: "待接入配置采集",
        upstreamDevice: "待接入配置采集",
        upstreamPort: "待接入配置采集",
        lastCollection: "待接入配置采集"
      },
      configProfile: [
        { key: "路由协议配置", value: "待接入配置采集" },
        { key: "承载策略配置", value: "待接入配置采集" },
        { key: "日志与告警策略", value: "待接入配置采集" }
      ],
      source: "省级核心与地市 PE 路由器逻辑承载示意；待接入资产台账/配置采集"
    };
  }

  function getBackboneAssets() {
    return BACKBONE_ROUTER_TEMPLATES.map(makeBackboneAsset);
  }

  function getTopologyAssets(topology) {
    return topology.siteType === "backbone" ? getBackboneAssets() : getSiteAssets(topology);
  }

  function getDomainDevices(site, domainKey) {
    return getSiteAssets(site).filter(function (asset) { return asset.domain === domainKey; });
  }

  function renderDomainTabs(site) {
    const tabs = document.querySelector("[data-domain-tabs]");
    if (!tabs) return;
    tabs.innerHTML = "";
    getDomainKeys(site).forEach(function (domainKey) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "domain-tab" + (domainKey === activeDomain ? " is-active" : "");
      button.dataset.selectDomain = domainKey;
      button.textContent = domainMeta[domainKey].label;
      button.setAttribute("aria-pressed", domainKey === activeDomain ? "true" : "false");
      tabs.appendChild(button);
    });
  }

  function renderTopologyDomains(site) {
    const domainLayer = document.querySelector("[data-topology-domain-layer]");
    if (!domainLayer) return;
    const domainKeys = getDomainKeys(site);
    domainLayer.className = "topology-domain-layer" + (site.siteType === "city" ? " is-city" : "");
    domainLayer.innerHTML = "";

    domainKeys.forEach(function (domainKey) {
      const devices = getDomainDevices(site, domainKey);
      const issue = site.issues.find(function (item) { return item.domain === domainKey; });
      const domain = document.createElement("section");
      domain.className = "topology-domain topology-domain--" + domainKey + (domainKey === activeDomain ? " is-active" : "") + (issue ? " has-issue" : "");
      domain.dataset.topologyDomain = domainKey;
      devices.forEach(function (device) {
        deviceRegistry.set(device.id, device);
      });
      domain.dataset.defaultDeviceId = devices[0] ? devices[0].id : "";
      domain.innerHTML =
        '<header class="topology-domain__header">' +
          '<strong class="topology-domain__title">' + escapeHtml(domainMeta[domainKey].label) + '</strong>' +
          '<span class="topology-domain__meta">' + escapeHtml(domainMeta[domainKey].description) + '</span>' +
        '</header>' +
        '<button class="topology-domain__action" type="button" data-select-domain="' + domainKey + '">查看域设备</button>' +
        (issue ? '<span class="domain-issue-marker">' + escapeHtml(issue.title) + '</span>' : "");
      domainLayer.appendChild(domain);
    });
  }

  function toPercent(value, total) {
    return (value / total * 100).toFixed(3) + "%";
  }

  function getBackboneRouterTemplate(id) {
    return BACKBONE_ROUTER_TEMPLATES.find(function (template) { return template.id === id; });
  }

  function getBackboneRouterCenter(id) {
    const template = getBackboneRouterTemplate(id);
    if (!template) return { x: 0, y: 0 };
    return {
      x: template.rect[0] + template.rect[2] / 2,
      y: template.rect[1] + template.rect[3] / 2
    };
  }

  function renderBackboneTopology() {
    const layer = document.querySelector("[data-backbone-topology-layer]");
    if (!layer) return;
    const coreA = getBackboneRouterTemplate("core-a");
    const coreB = getBackboneRouterTemplate("core-b");
    const topPlane = BACKBONE_ROUTER_TEMPLATES.filter(function (item) { return item.plane === "PE-A"; });
    const bottomPlane = BACKBONE_ROUTER_TEMPLATES.filter(function (item) { return item.plane === "PE-B"; });
    const links = [];
    const linkDots = [];

    function addLink(from, to, className) {
      links.push('<line class="backbone-topology-link ' + className + '" x1="' + from.x + '" y1="' + from.y + '" x2="' + to.x + '" y2="' + to.y + '"></line>');
      linkDots.push('<circle class="backbone-topology-link-dot" cx="' + from.x + '" cy="' + from.y + '" r="4"></circle>');
      linkDots.push('<circle class="backbone-topology-link-dot" cx="' + to.x + '" cy="' + to.y + '" r="4"></circle>');
    }

    const coreALeft = { x: coreA.rect[0] + 30, y: coreA.rect[1] + coreA.rect[3] / 2 };
    const coreARight = { x: coreA.rect[0] + coreA.rect[2] - 10, y: coreA.rect[1] + coreA.rect[3] / 2 };
    const coreBLeft = { x: coreB.rect[0] + 10, y: coreB.rect[1] + coreB.rect[3] / 2 };
    const coreBRight = { x: coreB.rect[0] + coreB.rect[2] - 30, y: coreB.rect[1] + coreB.rect[3] / 2 };
    const coreLinkY1 = coreA.rect[1] + 34;
    const coreLinkY2 = coreA.rect[1] + 70;

    addLink({ x: coreARight.x, y: coreLinkY1 }, { x: coreBLeft.x, y: coreLinkY1 }, "is-core-link");
    addLink({ x: coreARight.x, y: coreLinkY2 }, { x: coreBLeft.x, y: coreLinkY2 }, "is-core-link");
    addLink(coreALeft, getBackboneRouterCenter(topPlane[0].id), "is-core-access");
    addLink(coreALeft, getBackboneRouterCenter(bottomPlane[0].id), "is-core-access");
    addLink(coreBRight, getBackboneRouterCenter(topPlane[topPlane.length - 1].id), "is-core-access");
    addLink(coreBRight, getBackboneRouterCenter(bottomPlane[bottomPlane.length - 1].id), "is-core-access");

    topPlane.forEach(function (template, index) {
      const topCenter = getBackboneRouterCenter(template.id);
      const bottomCenter = getBackboneRouterCenter(bottomPlane[index].id);
      if (index < topPlane.length - 1) {
        addLink(topCenter, getBackboneRouterCenter(topPlane[index + 1].id), "is-pe-link");
        addLink(bottomCenter, getBackboneRouterCenter(bottomPlane[index + 1].id), "is-pe-link");
      }
      addLink(topCenter, bottomCenter, "is-city-link");
    });

    const cityLabels = BACKBONE_CITY_LABELS.map(function (item) {
      return '<span class="backbone-city-label" style="left:' + toPercent(item.x, TOPOLOGY_IMAGE_WIDTH) + '">' + escapeHtml(item.city) + '</span>';
    }).join("");

    layer.hidden = false;
    layer.innerHTML =
      '<svg class="backbone-topology-svg" viewBox="0 0 ' + TOPOLOGY_IMAGE_WIDTH + ' ' + TOPOLOGY_IMAGE_HEIGHT + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
        '<g class="backbone-topology-links">' + links.join("") + '</g>' +
        '<g class="backbone-topology-link-dots">' + linkDots.join("") + '</g>' +
      '</svg>' +
      '<div class="backbone-topology-city-labels" aria-label="地市路由器节点">' + cityLabels + '</div>';
  }

  function clearBackboneTopology() {
    const layer = document.querySelector("[data-backbone-topology-layer]");
    if (!layer) return;
    layer.hidden = true;
    layer.innerHTML = "";
  }

  function renderTopologyAssets(topology) {
    const assetLayer = document.querySelector("[data-topology-asset-layer]");
    if (!assetLayer) return;
    assetLayer.innerHTML = "";
    const isBackbone = topology.siteType === "backbone";

    getTopologyAssets(topology).forEach(function (asset) {
      const button = document.createElement("button");
      const rect = asset.rect;
      deviceRegistry.set(asset.id, asset);
      button.type = "button";
      button.className = "topology-asset-hotspot" + (isBackbone ? " topology-router-node" : "") + (asset.alarmCount ? " is-alarm" : "");
      button.dataset.deviceId = asset.id;
      if (isBackbone) button.dataset.routerRole = asset.routerRole;
      button.style.left = toPercent(rect[0], TOPOLOGY_IMAGE_WIDTH);
      button.style.top = toPercent(rect[1], TOPOLOGY_IMAGE_HEIGHT);
      button.style.width = toPercent(rect[2], TOPOLOGY_IMAGE_WIDTH);
      button.style.height = toPercent(rect[3], TOPOLOGY_IMAGE_HEIGHT);
      button.setAttribute("aria-label", asset.name + "，" + asset.type + "，点击查看资产信息");
      button.setAttribute("aria-pressed", "false");
      button.title = asset.name + " · " + asset.type;
      button.innerHTML = isBackbone
        ? '<img src="' + BACKBONE_ROUTER_IMAGE + '" alt="" aria-hidden="true"><span class="topology-router-node__code">' + escapeHtml(asset.plane) + '</span><span class="topology-asset-hotspot__label">' + escapeHtml(asset.name) + "</span>"
        : '<span class="topology-asset-hotspot__label">' + escapeHtml(asset.name) + "</span>";
      assetLayer.appendChild(button);
    });
  }

  function renderEncryptionLane(site) {
    const lane = document.querySelector("[data-topology-encryption-lane]");
    if (!lane) return;
    lane.innerHTML = "";
    if (site.encryption < 2) {
      lane.innerHTML =
        '<div class="image-missing-encryption" aria-label="纵向加密认证装置位置缺失">' +
          '<span class="image-missing-encryption__icon" aria-hidden="true">!</span>' +
          '<span class="image-missing-encryption__copy"><strong>纵密位置缺失</strong><small>期望设备未识别</small></span>' +
        '</div>';
    }
  }

  function renderDetailAlerts(topology) {
    const list = document.querySelector("[data-detail-alert-list]");
    const count = document.querySelector("[data-detail-alert-count]");
    if (!list || !count) return;

    const alerts = Array.isArray(topology.alerts) ? topology.alerts : [];
    count.textContent = alerts.length;
    list.innerHTML = "";
    if (alerts.length === 0) {
      list.innerHTML =
        '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">✓</span>' +
        '<strong>当前无告警</strong><span>告警数据接入后将在此展示当前位置的实时告警。</span></div>';
      return;
    }
    alerts.forEach(function (alert) {
      const card = document.createElement("article");
      card.className = "issue-card";
      card.innerHTML =
        '<span class="issue-card__meta"><span class="issue-card__location">' + escapeHtml(getDomainLabel(alert.domain)) + '</span></span>' +
        '<strong class="issue-card__title">' + escapeHtml(alert.title) + '</strong>' +
        '<span class="issue-card__description">' + escapeHtml(alert.description) + '</span>';
      list.appendChild(card);
    });
  }

  function renderDeviceInspector(device) {
    const inspector = document.querySelector("[data-device-inspector]");
    if (!inspector) return;
    if (!device) {
      inspector.innerHTML =
        '<div class="empty-state asset-inspector-empty"><span class="empty-state__icon" aria-hidden="true">设</span>' +
        '<strong>请选择资产</strong><span>点击拓扑图中的任一资产图标，查看该资产的设备信息、网络信息和配置入口。</span></div>';
      return;
    }

    inspector.innerHTML =
      '<div class="device-summary">' +
        '<span class="device-summary__icon" aria-hidden="true">' + escapeHtml(device.icon) + '</span>' +
        '<span class="device-summary__copy"><strong>' + escapeHtml(device.name) + '</strong><span>' + escapeHtml(device.status) + (device.alarmCount ? " · " + device.alarmCount + " 条关联问题" : "") + '</span></span>' +
      '</div>' +
      '<section class="asset-inspector-section">' +
        '<h4 class="asset-inspector-section__title">设备信息</h4>' +
        '<dl class="device-facts">' +
          '<div><dt>设备名称</dt><dd>' + escapeHtml(device.name) + '</dd></div>' +
          '<div><dt>设备类型</dt><dd>' + escapeHtml(device.type) + '</dd></div>' +
          '<div><dt>资产编号</dt><dd>' + escapeHtml(device.deviceInfo.assetId) + '</dd></div>' +
          '<div><dt>厂商 / 型号</dt><dd>' + escapeHtml(device.deviceInfo.vendor) + ' / ' + escapeHtml(device.deviceInfo.model) + '</dd></div>' +
          '<div><dt>所属位置</dt><dd>' + escapeHtml(device.site) + ' · ' + escapeHtml(getDomainLabel(device.domain)) + '</dd></div>' +
          '<div><dt>运行状态</dt><dd>' + escapeHtml(device.status) + '</dd></div>' +
          '<div><dt>数据来源</dt><dd>' + escapeHtml(device.source) + '</dd></div>' +
        '</dl>' +
      '</section>' +
      '<section class="asset-inspector-section">' +
        '<h4 class="asset-inspector-section__title">网络信息</h4>' +
        '<dl class="device-facts">' +
          '<div><dt>管理 IP</dt><dd>' + escapeHtml(device.networkInfo.managementIp) + '</dd></div>' +
          '<div><dt>网段</dt><dd>' + escapeHtml(device.networkInfo.subnet) + '</dd></div>' +
          '<div><dt>VLAN / VRF</dt><dd>' + escapeHtml(device.networkInfo.vlanVrfVpn) + '</dd></div>' +
          '<div><dt>上联设备</dt><dd>' + escapeHtml(device.networkInfo.upstreamDevice) + '</dd></div>' +
          '<div><dt>上联端口</dt><dd>' + escapeHtml(device.networkInfo.upstreamPort) + '</dd></div>' +
          '<div><dt>最近采集</dt><dd>' + escapeHtml(device.networkInfo.lastCollection) + '</dd></div>' +
        '</dl>' +
      '</section>' +
      '<section class="asset-config-entry">' +
        '<strong class="asset-inspector-section__title">配置入口</strong>' +
        '<span class="asset-config-entry__note">查看该资产的示例参数配置；正式配置需接入配置采集与权限控制。</span>' +
        '<button class="button-primary" type="button" data-open-asset-config>进入参数配置</button>' +
      '</section>';
  }

  function updateSelectedDevice(deviceId) {
    const device = deviceRegistry.get(deviceId);
    if (!device) return;
    activeDeviceId = deviceId;
    document.querySelectorAll("[data-device-id]").forEach(function (element) {
      const selected = element.dataset.deviceId === deviceId;
      element.classList.toggle("is-selected", selected);
      element.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    updateDomainSelection(device.domain, false);
    const currentDomainLabel = document.querySelector("[data-current-domain-label]");
    if (currentDomainLabel) currentDomainLabel.textContent = device.name;
    renderDeviceInspector(device);
    const inspector = document.querySelector(".device-inspector");
    if (inspector) {
      inspector.classList.remove("is-open");
      window.requestAnimationFrame(function () { inspector.classList.add("is-open"); });
    }
  }

  function updateDomainSelection(domainKey, selectDefaultDevice) {
    if (activeTopologyMode === "backbone") {
      activeDomain = "backbone";
      const backboneLabel = document.querySelector("[data-current-domain-label]");
      if (backboneLabel) backboneLabel.textContent = "传输网管网";
      return;
    }
    if (!getDomainKeys(activeSite).includes(domainKey)) return;
    activeDomain = domainKey;
    const currentDomainLabel = document.querySelector("[data-current-domain-label]");
    if (currentDomainLabel) currentDomainLabel.textContent = domainMeta[domainKey].label;

    document.querySelectorAll("[data-select-domain]").forEach(function (button) {
      const active = button.dataset.selectDomain === domainKey;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    document.querySelectorAll("[data-topology-domain]").forEach(function (domain) {
      domain.classList.toggle("is-active", domain.dataset.topologyDomain === domainKey);
    });

    if (selectDefaultDevice) {
      const domain = document.querySelector('[data-topology-domain="' + domainKey + '"]');
      if (domain && domain.dataset.defaultDeviceId) updateSelectedDevice(domain.dataset.defaultDeviceId);
    }
  }

  function renderTopology(topology) {
    const canvas = document.querySelector("[data-topology-canvas]");
    const generatedImage = document.querySelector("[data-generated-topology-art]");
    const domainLayer = document.querySelector("[data-topology-domain-layer]");
    const encryptionLane = document.querySelector("[data-topology-encryption-lane]");
    const domainTabs = document.querySelector("[data-domain-tabs]");
    if (!canvas) return;
    deviceRegistry = new Map();
    const isBackbone = topology.siteType === "backbone";
    canvas.className = "topology-canvas" + (isBackbone ? " is-backbone" : (topology.siteType === "city" ? " is-city" : " is-control"));

    if (isBackbone) {
      if (generatedImage) generatedImage.hidden = true;
      if (domainTabs) {
        domainTabs.hidden = true;
        domainTabs.innerHTML = "";
      }
      if (domainLayer) {
        domainLayer.hidden = true;
        domainLayer.innerHTML = "";
      }
      if (encryptionLane) {
        encryptionLane.hidden = true;
        encryptionLane.innerHTML = "";
      }
      renderBackboneTopology();
      renderTopologyAssets(topology);
    } else {
      if (generatedImage) {
        generatedImage.hidden = false;
        generatedImage.src = topology.siteType === "city" ? CITY_TOPOLOGY_IMAGE : CONTROL_TOPOLOGY_IMAGE;
        generatedImage.alt = topology.siteType === "city"
          ? "图像模型参考用户拓扑生成的" + getSiteLabel(topology) + "两域实际网络拓扑图"
          : "图像模型参考用户拓扑生成的" + getSiteLabel(topology) + "三域实际网络拓扑图";
      }
      if (domainTabs) domainTabs.hidden = false;
      if (domainLayer) domainLayer.hidden = false;
      if (encryptionLane) encryptionLane.hidden = false;
      clearBackboneTopology();
      renderDomainTabs(topology);
      renderTopologyDomains(topology);
      renderTopologyAssets(topology);
      renderEncryptionLane(topology);
    }
    activeDeviceId = "";
    document.querySelectorAll("[data-device-id]").forEach(function (element) {
      element.classList.remove("is-selected");
      element.setAttribute("aria-pressed", "false");
    });
    renderDeviceInspector(null);
  }

  function setDetailMetric(metricKey, label, value, unit) {
    const labelElement = document.querySelector('[data-detail-metric-label="' + metricKey + '"]');
    const unitElement = document.querySelector('[data-detail-metric-unit="' + metricKey + '"]');
    const valueSelectors = {
      total: "[data-detail-device-total]",
      secondary: "[data-detail-domain-total]",
      tertiary: "[data-detail-encryption-total]",
      issues: "[data-detail-issue-total]"
    };
    const valueElement = document.querySelector(valueSelectors[metricKey]);
    if (labelElement) labelElement.textContent = label;
    if (valueElement) valueElement.textContent = value;
    if (unitElement) unitElement.textContent = unit;
  }

  function updateDetailHeader(topology) {
    const contextTitle = document.querySelector("[data-detail-context-title]");
    const topologyTitle = document.querySelector("[data-topology-title]");
    const detailStatus = document.querySelector("[data-detail-status]");
    const boundaryNote = document.querySelector("[data-topology-boundary-note]");

    if (topology.siteType === "backbone") {
      const backboneTitle = "传输网管网路由器拓扑";
      const backboneScope = "省级核心与地市 PE 路由器逻辑承载示意，不代表完整物理链路。";
      if (contextTitle) contextTitle.textContent = backboneTitle;
      if (topologyTitle) topologyTitle.textContent = backboneTitle;
      if (detailStatus) {
        detailStatus.textContent = "未发现不合规";
        detailStatus.className = "status-tag status-tag--success";
      }
      if (boundaryNote) boundaryNote.textContent = backboneScope;
      setDetailMetric("total", "路由器总数", 20, " 台");
      setDetailMetric("secondary", "省级核心", 2, " 台");
      setDetailMetric("tertiary", "地市 PE", 18, " 台");
      setDetailMetric("issues", "不合规", 0, " 项");
      return;
    }

    const title = getSiteLabel(topology) + "实际网络拓扑";
    const issueCount = topology.issues.length;
    if (contextTitle) contextTitle.textContent = title;
    if (topologyTitle) topologyTitle.textContent = title;
    if (detailStatus) {
      detailStatus.textContent = issueCount ? issueCount + " 项不合规" : "未发现不合规";
      detailStatus.className = "status-tag " + (issueCount ? "status-tag--danger" : "status-tag--success");
    }
    if (boundaryNote) {
      boundaryNote.textContent = topology.hasServiceDomain
        ? "该位置为主备调，拓扑包含网管服务器域、网关网元域、网管终端域。"
        : "该位置为普通地市，只展示网关网元域和网管终端域，不配置网管服务器。";
    }

    const deviceTotal = topology.encryption + Object.values(topology.resources).reduce(function (sum, value) { return sum + value; }, 0);
    setDetailMetric("total", "设备总数", deviceTotal, " 台");
    setDetailMetric("secondary", "安全域", getDomainKeys(topology).length, " 个");
    setDetailMetric("tertiary", "纵密设备", topology.encryption, " 台");
    setDetailMetric("issues", "不合规", issueCount, " 项");
  }

  function applyTopologyTransform() {
    const transform = document.querySelector("[data-topology-transform]");
    const scaleLabel = document.querySelector("[data-topology-scale]");
    if (transform) {
      transform.style.transform = "translate(" + topologyPanX + "px, " + topologyPanY + "px) scale(" + topologyScale + ")";
    }
    if (scaleLabel) scaleLabel.textContent = Math.round(topologyScale * 100) + "%";
  }

  function resetTopologyTransform() {
    topologyScale = 1;
    topologyPanX = 0;
    topologyPanY = 0;
    applyTopologyTransform();
  }

  function setTopologyScale(nextScale) {
    topologyScale = Math.min(MAX_TOPOLOGY_SCALE, Math.max(MIN_TOPOLOGY_SCALE, nextScale));
    topologyScale = Math.round(topologyScale * 100) / 100;
    applyTopologyTransform();
  }

  function updateDetailInspectorLayout(topology) {
    const inspector = document.querySelector(".detail-inspector");
    const boundaryFooter = document.querySelector(".detail-inspector__footer");
    const isCity = topology.siteType === "city";
    if (inspector) inspector.classList.toggle("detail-inspector--city", isCity);
    if (boundaryFooter) boundaryFooter.hidden = isCity;
  }

  function openDetail(siteId, domainKey) {
    const site = sites.find(function (item) { return item.id === siteId; });
    if (!site) return;
    activeTopologyMode = "site";
    activeSite = site;
    activeDomain = getDomainKeys(site).includes(domainKey) ? domainKey : getDomainKeys(site)[0];

    const overview = document.querySelector("[data-overview-view]");
    const detail = document.querySelector("[data-topology-detail-view]");
    if (overview) overview.hidden = true;
    if (detail) detail.hidden = false;

    updateDetailInspectorLayout(site);
    updateDetailHeader(site);
    renderTopology(site);
    renderDetailAlerts(site);
    updateDomainSelection(activeDomain, false);
    resetTopologyTransform();
  }

  function openBackboneDetail() {
    activeTopologyMode = "backbone";
    activeDomain = "backbone";

    const overview = document.querySelector("[data-overview-view]");
    const detail = document.querySelector("[data-topology-detail-view]");
    const currentDomainLabel = document.querySelector("[data-current-domain-label]");
    if (overview) overview.hidden = true;
    if (detail) detail.hidden = false;
    if (currentDomainLabel) currentDomainLabel.textContent = "传输网管网";

    updateDetailInspectorLayout(backboneTopology);
    updateDetailHeader(backboneTopology);
    renderTopology(backboneTopology);
    renderDetailAlerts(backboneTopology);
    resetTopologyTransform();
  }

  function closeDetail() {
    const overview = document.querySelector("[data-overview-view]");
    const detail = document.querySelector("[data-topology-detail-view]");
    if (overview) overview.hidden = false;
    if (detail) detail.hidden = true;
    closeAssetConfig();
  }

  function openAssetConfig(trigger) {
    const device = deviceRegistry.get(activeDeviceId);
    const modal = document.querySelector("[data-config-modal]");
    const context = document.querySelector("[data-config-context]");
    const summary = document.querySelector("[data-config-summary]");
    const fields = document.querySelector("[data-config-fields]");
    if (!device || !modal || !context || !summary || !fields) return;

    configReturnTarget = trigger || document.activeElement;
    context.textContent = device.name;
    summary.innerHTML =
      '<div><dt>设备类型</dt><dd>' + escapeHtml(device.type) + '</dd></div>' +
      '<div><dt>所属区域</dt><dd>' + escapeHtml(getDomainLabel(device.domain)) + '</dd></div>' +
      '<div><dt>资产编号</dt><dd>' + escapeHtml(device.deviceInfo.assetId) + '</dd></div>' +
      '<div><dt>管理 IP</dt><dd>' + escapeHtml(device.networkInfo.managementIp) + '</dd></div>';
    fields.innerHTML = device.configProfile.map(function (field, index) {
      const inputId = "asset-config-field-" + index;
      return '<div class="asset-config-field">' +
        '<label for="' + inputId + '">' + escapeHtml(field.key) + '</label>' +
        '<input id="' + inputId + '" type="text" value="' + escapeHtml(field.value) + '" aria-label="' + escapeHtml(device.name + field.key) + '">' +
      '</div>';
    }).join("");
    modal.hidden = false;
    const closeButton = modal.querySelector('[data-config-close="button"]');
    if (closeButton) closeButton.focus();
  }

  function closeAssetConfig() {
    const modal = document.querySelector("[data-config-modal]");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (configReturnTarget && configReturnTarget.isConnected) configReturnTarget.focus();
    configReturnTarget = null;
  }

  function saveAssetConfig() {
    const device = deviceRegistry.get(activeDeviceId);
    closeAssetConfig();
    showToast((device ? device.name : "当前资产") + "的示例配置已保存；该操作不下发真实设备。");
  }

  function showToast(message) {
    const toast = document.querySelector("[data-page-toast]");
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2600);
  }

  function formatNow() {
    const now = new Date();
    const pad = function (value) { return String(value).padStart(2, "0"); };
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + " " +
      pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  }

  function bindPageEvents() {
    document.addEventListener("click", function (event) {
      const configClose = event.target.closest("[data-config-close]");
      if (configClose) {
        closeAssetConfig();
        return;
      }

      if (event.target.closest("[data-config-save]")) {
        saveAssetConfig();
        return;
      }

      const configOpen = event.target.closest("[data-open-asset-config]");
      if (configOpen) {
        openAssetConfig(configOpen);
        return;
      }

      if (event.target.closest("[data-open-backbone-topology]")) {
        openBackboneDetail();
        return;
      }

      const openDomainButton = event.target.closest("[data-open-site-id][data-open-domain]");
      if (openDomainButton) {
        openDetail(openDomainButton.dataset.openSiteId, openDomainButton.dataset.openDomain);
        return;
      }

      const issueCard = event.target.closest("[data-issue-site-id][data-issue-domain]");
      if (issueCard) {
        if (document.querySelector("[data-overview-view]").hidden) {
          if (activeSite.id !== issueCard.dataset.issueSiteId) {
            openDetail(issueCard.dataset.issueSiteId, issueCard.dataset.issueDomain);
          } else {
            updateDomainSelection(issueCard.dataset.issueDomain, false);
          }
        } else {
          openDetail(issueCard.dataset.issueSiteId, issueCard.dataset.issueDomain);
        }
        return;
      }

      const domainTab = event.target.closest("[data-select-domain]");
      if (domainTab) {
        updateDomainSelection(domainTab.dataset.selectDomain, false);
        return;
      }

      const deviceButton = event.target.closest("[data-device-id]");
      if (deviceButton) {
        updateSelectedDevice(deviceButton.dataset.deviceId);
        return;
      }

      const cityCard = event.target.closest(".site-card--city[data-site-id]");
      if (cityCard) {
        openDetail(cityCard.dataset.siteId, "operations");
        return;
      }

      if (event.target.closest("[data-back-overview]")) {
        closeDetail();
        return;
      }

      if (event.target.closest("[data-architecture-zoom-in]")) {
        setArchitectureScale(architectureScale + ARCHITECTURE_SCALE_STEP);
        return;
      }
      if (event.target.closest("[data-architecture-zoom-out]")) {
        setArchitectureScale(architectureScale - ARCHITECTURE_SCALE_STEP);
        return;
      }
      if (event.target.closest("[data-architecture-reset]")) {
        resetArchitectureView();
        return;
      }

      if (event.target.closest("[data-topology-zoom-in]")) {
        setTopologyScale(topologyScale + TOPOLOGY_SCALE_STEP);
        return;
      }
      if (event.target.closest("[data-topology-zoom-out]")) {
        setTopologyScale(topologyScale - TOPOLOGY_SCALE_STEP);
        return;
      }
      if (event.target.closest("[data-topology-reset]")) {
        resetTopologyTransform();
        return;
      }

      if (event.target.closest("[data-refresh-page]")) {
        const updatedTime = document.querySelector("[data-page-updated-time]");
        if (updatedTime) updatedTime.textContent = formatNow();
        showToast("页面数据已刷新；正式数据需接入资产台账和规则判定结果。" );
      }
    });

    document.addEventListener("keydown", function (event) {
      const modal = document.querySelector("[data-config-modal]");
      if (event.key === "Escape" && modal && !modal.hidden) closeAssetConfig();
    });

    const architectureViewport = document.querySelector("[data-architecture-viewport]");
    if (architectureViewport) {
      architectureViewport.addEventListener("wheel", function (event) {
        if (!event.ctrlKey) return;
        event.preventDefault();
        setArchitectureScale(architectureScale + (event.deltaY < 0 ? ARCHITECTURE_SCALE_STEP : -ARCHITECTURE_SCALE_STEP));
      }, { passive: false });

      let architectureDragging = false;
      let architectureStartX = 0;
      let architectureStartY = 0;
      let architectureStartScrollLeft = 0;
      let architectureStartScrollTop = 0;

      architectureViewport.addEventListener("pointerdown", function (event) {
        if (event.target.closest("button")) return;
        architectureDragging = true;
        architectureStartX = event.clientX;
        architectureStartY = event.clientY;
        architectureStartScrollLeft = architectureViewport.scrollLeft;
        architectureStartScrollTop = architectureViewport.scrollTop;
        architectureViewport.setPointerCapture(event.pointerId);
      });

      architectureViewport.addEventListener("pointermove", function (event) {
        if (!architectureDragging) return;
        architectureViewport.scrollLeft = architectureStartScrollLeft - (event.clientX - architectureStartX);
        architectureViewport.scrollTop = architectureStartScrollTop - (event.clientY - architectureStartY);
      });

      function stopArchitectureDragging(event) {
        if (!architectureDragging) return;
        architectureDragging = false;
        if (architectureViewport.hasPointerCapture(event.pointerId)) {
          architectureViewport.releasePointerCapture(event.pointerId);
        }
      }

      architectureViewport.addEventListener("pointerup", stopArchitectureDragging);
      architectureViewport.addEventListener("pointercancel", stopArchitectureDragging);
    }

    const viewport = document.querySelector("[data-topology-viewport]");
    if (!viewport) return;

    viewport.addEventListener("wheel", function (event) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      setTopologyScale(topologyScale + (event.deltaY < 0 ? TOPOLOGY_SCALE_STEP : -TOPOLOGY_SCALE_STEP));
    }, { passive: false });

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;

    viewport.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button")) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      startPanX = topologyPanX;
      startPanY = topologyPanY;
      viewport.setPointerCapture(event.pointerId);
    });

    viewport.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      topologyPanX = startPanX + event.clientX - startX;
      topologyPanY = startPanY + event.clientY - startY;
      applyTopologyTransform();
    });

    function stopDragging(event) {
      if (!dragging) return;
      dragging = false;
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    }

    viewport.addEventListener("pointerup", stopDragging);
    viewport.addEventListener("pointercancel", stopDragging);
  }

  document.addEventListener("DOMContentLoaded", function () {
    updatePrototypeScale();
    window.requestAnimationFrame(updatePrototypeScale);
    renderOverviewResourceStats();
    renderArchitecture();
    renderOverviewIssues();
    bindPageEvents();
  });

  window.addEventListener("resize", updatePrototypeScale);
})();
