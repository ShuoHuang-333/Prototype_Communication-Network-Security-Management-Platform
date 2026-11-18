(function () {
  "use strict";

  const scanTasks = window.SecurityScanTasks;
  const backboneOperations = window.BackboneTopologyOperations;
  const ASSET_BASELINE_HISTORY_PAGE_SIZE = 20;

  const DESIGN_WIDTH = 1920;
  const DESIGN_HEIGHT = 1080;
  const MIN_PAGE_SCALE = 0.68;
  const ARCHITECTURE_BASE_WIDTH = 1840;
  const ARCHITECTURE_BASE_HEIGHT = 880;
  const ARCHITECTURE_CITY_CARDS_PER_ROW = 5;
  const ARCHITECTURE_CITY_ADDITIONAL_ROW_HEIGHT = 200;
  const MIN_ARCHITECTURE_SCALE = 0.7;
  const MAX_ARCHITECTURE_SCALE = 1.6;
  const ARCHITECTURE_SCALE_STEP = 0.1;
  const MIN_TOPOLOGY_SCALE = 0.75;
  const MAX_TOPOLOGY_SCALE = 1.6;
  const TOPOLOGY_SCALE_STEP = 0.1;
  const ENCRYPTION_ICON = "assets/vertical-encryption-reference.png";
  const BACKBONE_ROUTER_IMAGE = "assets/router-backbone-node-generated-v1.png";
  const TOPOLOGY_IMAGE_WIDTH = 1672;
  const TOPOLOGY_IMAGE_HEIGHT = 941;
  const TOPOLOGY_NODE_STATE_LABELS = {
    new: "新接入",
    disconnected: "已断开",
    connected: "已接入"
  };
  const TOPOLOGY_SCOPE_LABELS = {
    lan: "局域网",
    data: "数据网",
    frontend: "前置机",
    encryption: "纵向加密",
    monitor: "监测装置",
    unknown: "未知资产"
  };
  const ASSET_PORTRAIT_TABS = [
    { key: "overview", label: "概览" },
    { key: "model", label: "资产模型" },
    { key: "behavior", label: "资产行为" },
    { key: "alerts", label: "安全告警" },
    { key: "vulnerability", label: "基线核查" },
    { key: "exposure", label: "暴露面" }
  ];
  const GATEWAY_PORTRAIT_TABS = [
    { key: "overview", label: "概览" },
    { key: "model", label: "资产模型" },
    { key: "alerts", label: "安全告警" },
    { key: "vulnerability", label: "基线核查" },
    { key: "physical", label: "物理连接" },
    { key: "performance", label: "性能分析" }
  ];
  const SPACE_PORTRAIT_TABS = [
    { key: "overview", label: "概览" },
    { key: "assets", label: "空间资产" },
    { key: "behavior", label: "空间行为" },
    { key: "alerts", label: "安全告警" },
    { key: "vulnerability", label: "基线核查" }
  ];
  const SPACE_ASSET_COLUMNS = [
    { key: "collection", label: "采集开关", kind: "enum", width: 116 },
    { key: "assetId", label: "资产 ID", kind: "text", width: 220 },
    { key: "name", label: "资产名称", kind: "text", width: 260 },
    { key: "shortName", label: "资产简称", kind: "text", width: 190 },
    { key: "ip", label: "管理 IP", kind: "text", width: 160 },
    { key: "type", label: "资产类型", kind: "enum", width: 150 },
    { key: "status", label: "确认状态", kind: "enum", width: 140 },
    { key: "operatingStatus", label: "投运状态", kind: "enum", width: 140 },
    { key: "domain", label: "所属域", kind: "enum", width: 150 }
  ];
  window.PortraitBehaviors.bind(document);
  const SPACE_ICON_ROOT = "../../../assets/images/illustrations/";

  /*
   * 省级传输网管网承载层独立于各地市安全域。坐标以 1672 × 941 逻辑画布维护，
   * 参与顶部网络设备统计，不生成站点架构不合规项。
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

  const domainMeta = {
    service: {
      label: "网管服务器域",
      shortLabel: "服务器域",
      icon: "服",
      description: "网管服务器及安全支撑服务器",
      resourceKey: "servers"
    },
    gateway: {
      label: "网关网元域",
      shortLabel: "网元域",
      icon: "网",
      description: "SDH、OTN 网关网元与接入交换机",
      resourceKey: "gateways"
    },
    platform: {
      label: "网络安全监测平台域", shortLabel: "监测平台域", icon: "安",
      description: "平台、人工智能、数据网关及威胁分析服务器", resourceKey: "servers"
    },
    operations: {
      label: "网管终端域",
      shortLabel: "终端域",
      icon: "终",
      description: "网管终端与接入交换机",
      resourceKey: "terminals"
    }
  };

  function getDomainLabel(domainKey) {
    if (domainKey === "backbone") return "传输网管网";
    return domainMeta[domainKey]?.label || window.PlatformSiteInventory.getDomainLabel(domainKey);
  }

  /*
   * 每个 rect 都以 1672 × 941 原图像素坐标维护，渲染时再换算为百分比。
   * 这些名称、类型和位置对应拓扑图上的资产热区，详情属性由资产记录生成。
   */
  const CONTROL_ASSET_TEMPLATES = window.PlatformSiteInventory.controlAssets;

  const CITY_ASSET_TEMPLATES = window.PlatformSiteInventory.cityAssets;

  /*
   * 总览画布采用固定 10 列微网格：每张地市卡片跨 2 列。
   * 显式定义位置，避免为了视觉排序而改变 sites 的数据顺序，进而影响不合规项排序。
   */
  const CITY_CARD_LAYOUT_ORDER = [
    { id: "sanming", row: 1, column: 1 },
    { id: "nanping", row: 1, column: 3 },
    { id: "putian", row: 1, column: 5 },
    { id: "fuzhou-city", row: 1, column: 7 },
    { id: "quanzhou", row: 1, column: 9 },
    { id: "longyan", row: 2, column: 3 },
    { id: "zhangzhou", row: 2, column: 5 },
    { id: "xiamen", row: 2, column: 7 }
  ];

  const sites = window.PlatformSiteInventory.sites;

  sites.forEach(function (site, siteIndex) {
    site.alerts = window.PlatformProvinceAlarms.createForSite(site, siteIndex).filter(alert => isSiteAlertVisible(site, alert));
  });

  let activeSite = sites[0];
  let overviewReturnTarget = null;
  let overviewIssuesReturnTarget = null;
  let issuesTopology = null;
  let activeTopologyMode = "site";
  let activeDomain = "operations";
  let activeDeviceId = "";
  let focusedIssueId = "";
  let deviceRegistry = new Map();
  let architectureScale = 1;
  let architectureWorldWidth = ARCHITECTURE_BASE_WIDTH;
  let architectureWorldHeight = ARCHITECTURE_BASE_HEIGHT;
  let topologyScale = 1;
  let topologyPanX = 0;
  let topologyPanY = 0;
  let toastTimer = 0;
  let configReturnTarget = null;
  let assetViewReturnTarget = null;
  let topologyFilterReturnTarget = null;
  let assetContextDeviceId = "";
  let assetContextReturnTarget = null;
  let topologyContextReturnTarget = null;
  let assetPortraitReturnTarget = null;
  let assetPortraitSpaceOrigin = null;
  let assetPortraitDeviceId = "";
  let activeAssetPortraitTab = "overview";
  let gatewayPortraitAlarmTab = "transmission";
  let assetPortraitSelectedAlertId = "";
  let assetBaselineConfirmReturnTarget = null;
  let pendingAssetBaselineDeviceId = "";
  let pendingAssetTaskType = "baseline";
  let assetAssessmentTab = "baseline";
  let renderedAssetScanId = "";
  let renderedAssetBaselineResultId = "";
  let assetBaselineHistoryPage = 1;
  let assetBaselineHistoryRenderedTaskId = "";
  let portraitAlertConfirmReturnTarget = null;
  let pendingPortraitAlertId = "";
  let pendingSpaceAlertIds = [];
  let spacePortraitReturnTarget = null;
  let activeSpacePortraitTab = "overview";
  let spaceAssetsMode = "known";
  let spaceAssetsPage = 1;
  let spaceAssetsPageSize = 20;
  let spaceAssetsFilters = {};
  let spaceAssetsFilterField = "";
  let spaceAssetsFilterTrigger = null;
  let spaceAlertLevel = "all";
  let spaceAlertSearch = "";
  let spaceBehaviorRange = "week";
  let spaceBehaviorFilterOpen = false;
  let spaceBehaviorCategory = "all";
  const spaceCollectionDisabled = new Set();
  let topologyFilterMode = "nodes";
  let topologyFilterPage = 1;
  let topologyFilterPageSize = 20;
  const topologyFilterState = {
    nodeStates: new Set(Object.keys(TOPOLOGY_NODE_STATE_LABELS)),
    scopes: new Set(Object.keys(TOPOLOGY_SCOPE_LABELS)),
    highlightManualLinks: false
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function assetModelField(label, code, value) {
    return { label: label, code: code, value: value };
  }

  function assetInspectorValue(label, value) {
    return { label: label, value: value };
  }

  function assetInspectorLink(label, text, view) {
    return { label: label, text: text, view: view };
  }

  function stableSeed(value) {
    let hash = 2166136261;
    String(value).split("").forEach(function (character) {
      hash ^= character.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    });
    return hash >>> 0;
  }

  function sampleInteger(seed, offset, minimum, maximum) {
    const span = maximum - minimum + 1;
    return minimum + ((seed + offset * 7919) % span);
  }

  function samplePercent(seed, offset, minimum, maximum) {
    const minimumHundredths = Math.round(minimum * 100);
    const maximumHundredths = Math.round(maximum * 100);
    const value = sampleInteger(seed, offset, minimumHundredths, maximumHundredths) / 100;
    return value.toFixed(2) + "%";
  }

  function sampleMac(seed) {
    const bytes = [
      0x02,
      0x35,
      (seed >>> 24) & 0xff,
      (seed >>> 16) & 0xff,
      (seed >>> 8) & 0xff,
      seed & 0xff
    ];
    return bytes.map(function (value) {
      return value.toString(16).padStart(2, "0");
    }).join(":");
  }

  // 网关网元使用独立的传输设备画像，其余参数入口保留既有模型。
  function isGatewayElementTemplate(template) {
    return template.type === "网关网元" || /^网关网元\s/.test(template.name);
  }

  function getAssetModelMeta(device) {
    const type = device.type;
    if (type === "网关网元") {
      return {
        key: "gateway-element",
        typeCode: "7401",
        standardType: "网关网元",
        model: "网关网元（GATEWAY_NE_ASSET）",
        vendor: device.deviceInfo ? device.deviceInfo.vendor : "华为",
        product: device.deviceInfo ? device.deviceInfo.model : "OptiX OSN 1800 网元",
        software: "传输网元管理软件 V1"
      };
    }
    if (type === "网管服务器" || type === "服务器" || type === "数据库服务器") {
      return { key: "server", typeCode: "7101", standardType: "服务器", model: "主机（HOST_ASSET）", vendor: "浪潮", product: "NF5280M6 机架式服务器", software: "银河麒麟高级服务器操作系统 V10" };
    }
    if (type === "网管终端") {
      return { key: "workstation", typeCode: "7102", standardType: "工作站", model: "主机（HOST_ASSET）", vendor: "联想", product: "ThinkStation P360 工作站", software: "统信桌面操作系统 V20" };
    }
    if (type === "监测装置") {
      return { key: "monitor", typeCode: "未取得", standardType: "监测装置", model: "基础资产（ASSET）", vendor: "未取得", product: "二代监测装置高性能版", software: "未取得" };
    }
    if (type.indexOf("路由器") >= 0) {
      return { key: "router", typeCode: "7201", standardType: "路由器", model: "路由器（ROUTE_ASSET）", vendor: "华为", product: "NE40E-X8A 核心路由器", software: "VRP V8" };
    }
    if (type === "交换机") {
      const identity = window.PlatformBaselineChecks.switchIdentity(device);
      return { key: "switch", typeCode: "7202", standardType: "交换机", model: "交换机（SW_ASSET）", vendor: identity.vendor || "未取得", product: identity.model || "未取得", software: device.deviceInfo?.software || device.software || "未取得" };
    }
    if (type === "纵向加密装置") {
      return { key: "vertical-encryption", typeCode: "7302", standardType: "纵向加密装置", model: "纵向加密认证装置（VEAD_ASSET）", vendor: "北京科东", product: "纵向加密认证装置 V3", software: "纵向加密应用 V3.3" };
    }
    if (type === "防火墙") {
      return { key: "firewall", typeCode: "7303", standardType: "防火墙", model: "防火墙（FW_ASSET）", vendor: "启明星辰", product: "USG-FW-3000 工业防火墙", software: "防火墙应用 V5" };
    }
    if (type === "入侵检测设备" || type === "IDS") {
      return { key: "ids", typeCode: "7304", standardType: "入侵检测设备", model: "入侵检测（IDS_ASSET）", vendor: "启明星辰", product: "IDS-2000 入侵检测设备", software: "入侵检测应用 V4" };
    }
    if (type === "堡垒机" || type === "运维审计设备" && device.name.indexOf("堡垒机") >= 0) {
      return { key: "bastion", typeCode: "9012", standardType: "运维网关", model: "运维网关（SASH_ASSET）", vendor: "齐治科技", product: "S2000 运维安全网关", software: "运维网关应用 V3" };
    }
    return { key: "generic", typeCode: "9999", standardType: type, model: "基础资产（ASSET）", vendor: "国电南瑞", product: type + " G1000", software: "设备应用 V1" };
  }

  function createRouteRows(sample) {
    return [
      {
        routeId: "RT-" + String(sample.seed % 100000).padStart(5, "0") + "-01",
        interfaceId: sample.interfaceId,
        destination: "0.0.0.0",
        mask: "0",
        nextHop: "10." + sample.siteOctet + "." + sample.domainOctet + ".1",
        type: "静态",
        metric: "60",
        protocol: "Static",
        created: sample.created,
        updated: sample.updated,
        source: sample.tableSource
      },
      {
        routeId: "RT-" + String(sample.seed % 100000).padStart(5, "0") + "-02",
        interfaceId: sample.interfaceId,
        destination: "10." + sample.siteOctet + "." + sample.domainOctet + ".0",
        mask: "24",
        nextHop: "直连",
        type: "动态",
        metric: "0",
        protocol: "Direct",
        created: sample.created,
        updated: sample.updated,
        source: sample.tableSource
      },
      {
        routeId: "RT-" + String(sample.seed % 100000).padStart(5, "0") + "-03",
        interfaceId: "LoopBack0",
        destination: "172.20." + (sample.siteOctet % 100) + ".0",
        mask: "24",
        nextHop: "10." + sample.siteOctet + "." + sample.domainOctet + ".2",
        type: "动态",
        metric: "10",
        protocol: "OSPF",
        created: sample.created,
        updated: sample.updated,
        source: sample.tableSource
      }
    ];
  }

  function createAclRows(sample) {
    return [
      {
        aclId: "ACL-" + (3000 + sample.seed % 600),
        interfaceId: sample.interfaceId,
        sequence: "10",
        type: "IPv4访问控制",
        sourceIp: "10." + sample.siteOctet + "." + sample.domainOctet + ".0/24",
        destinationIp: "10." + sample.siteOctet + ".99.0/24",
        protocol: "TCP",
        sourcePort: "1-65535",
        destinationPort: "22,443",
        direction: "双向",
        action: "接受",
        description: "网管访问白名单",
        enabled: "启用",
        effective: "00:00-24:00",
        policy: "permit tcp source management destination nms eq 22 443",
        updated: sample.updated,
        source: sample.tableSource
      },
      {
        aclId: "ACL-" + (3600 + sample.seed % 300),
        interfaceId: sample.interfaceId,
        sequence: "20",
        type: "IPv4访问控制",
        sourceIp: "0.0.0.0/0",
        destinationIp: sample.managementIp + "/32",
        protocol: "ALL",
        sourcePort: "1-65535",
        destinationPort: "1-65535",
        direction: "入站",
        action: "拒绝",
        description: "非授权访问拒绝",
        enabled: "启用",
        effective: "00:00-24:00",
        policy: "deny ip source any destination management",
        updated: sample.updated,
        source: sample.tableSource
      }
    ];
  }

  function createVlanRows(sample) {
    const baseVlan = sample.vlanId;
    return [
      {
        vlanId: String(baseVlan),
        type: "static",
        ip: "10." + sample.siteOctet + "." + sample.domainOctet + ".1",
        mask: "24",
        description: "网管业务 VLAN",
        interfaces: sample.interfaceId + ", GE1/0/2",
        created: sample.created,
        updated: sample.updated,
        source: sample.tableSource
      },
      {
        vlanId: String(baseVlan + 10),
        type: "static",
        ip: "—",
        mask: "—",
        description: "设备管理 VLAN",
        interfaces: "GE1/0/23, GE1/0/24",
        created: sample.created,
        updated: sample.updated,
        source: sample.tableSource
      }
    ];
  }

  function createPhysicalPortRows(sample) {
    return [
      {
        ethernetId: sample.mac,
        name: "eth0",
        type: "电口",
        mac: sample.mac,
        speed: "1000 Mbps",
        workMode: "full",
        connection: "连接",
        netType: "内网",
        updated: sample.updated,
        source: sample.tableSource
      },
      {
        ethernetId: sample.secondaryMac,
        name: "eth1",
        type: "电口",
        mac: sample.secondaryMac,
        speed: "1000 Mbps",
        workMode: "full",
        connection: "连接",
        netType: "外网",
        updated: sample.updated,
        source: sample.tableSource
      }
    ];
  }

  // 字段结构依据空间资产模型规范，数值由当前资产记录稳定生成。
  function createAssetModel(device, meta) {
    const seed = stableSeed(device.id);
    const siteIndex = sites.findIndex(function (site) { return site.id === device.siteId; });
    const siteOctet = device.domain === "backbone" ? 250 : 20 + Math.max(0, siteIndex);
    const domainOctetMap = { service: 10, operations: 20, gateway: 30, backbone: 40, platform: 50 };
    const domainOctet = domainOctetMap[device.domain] || 50;
    const hostOctet = 10 + ((device.sampleOrdinal || 0) % 230);
    const managementIp = "10." + siteOctet + "." + domainOctet + "." + hostOctet;
    const mac = sampleMac(seed);
    const secondaryMac = sampleMac((seed + 1) >>> 0);
    const assetId = meta.typeCode + "350100" + String(seed % 100000000).padStart(8, "0");
    const created = "未取得";
    const updated = "未取得";
    const cpuRate = samplePercent(seed, 4, 16, 58);
    const memoryRate = samplePercent(seed, 5, 32, 72);
    const diskRate = samplePercent(seed, 6, 28, 68);
    const memoryCapacityMb = meta.key === "server" ? 65536 : 16384;
    const memoryUsedMb = Math.round(memoryCapacityMb * parseFloat(memoryRate) / 100);
    const memoryAvailableMb = memoryCapacityMb - memoryUsedMb;
    const vlanId = 100 + domainOctet + sampleInteger(seed, 7, 1, 9);
    const interfaceId = meta.key === "router" || meta.key === "switch" ? "GigabitEthernet1/0/1" : "eth0";
    const tableSource = "当前资产记录";
    const sample = {
      seed: seed,
      siteOctet: siteOctet,
      domainOctet: domainOctet,
      managementIp: managementIp,
      mac: mac,
      secondaryMac: secondaryMac,
      assetId: assetId,
      created: created,
      updated: updated,
      cpuRate: cpuRate,
      memoryRate: memoryRate,
      diskRate: diskRate,
      vlanId: vlanId,
      interfaceId: interfaceId,
      tableSource: tableSource
    };

    device.deviceInfo = Object.assign({}, device.deviceInfo, {
      assetId: assetId,
      vendor: meta.vendor,
      model: meta.product,
      location: device.site + " · " + getDomainLabel(device.domain)
    });
    device.networkInfo = {
      managementIp: managementIp,
      subnet: "10." + siteOctet + "." + domainOctet + ".0/24",
      vlanVrfVpn: "VLAN " + vlanId + " / VRF-NMS",
      upstreamDevice: device.site + " · " + getDomainLabel(device.domain) + "接入交换机",
      upstreamPort: "GE1/0/" + sampleInteger(seed, 8, 1, 24),
      lastCollection: updated
    };
    device.source = "当前资产记录";

    const baseFields = [
      assetModelField("资产标识", "ASSET_ID", assetId),
      assetModelField("设备序列号", "DEVICE_SN", "SN-FJ-" + meta.typeCode + "-" + String(seed % 1000000).padStart(6, "0")),
      assetModelField("设备名称", "DEVICE_NAME", device.name),
      assetModelField("资产类型", "ASSET_TYPE", meta.typeCode + " · " + meta.standardType),
      assetModelField("确认状态", "CONFIRMED_ASSETS", "注册完成"),
      assetModelField("是否自主可控", "IS_LOCALIZATION", "是"),
      assetModelField("资产标签", "ASSET_LABEL", device.category + ";" + getDomainLabel(device.domain)),
      assetModelField("采集方式", "DATA_ACQUISITION", "待明确"),
      assetModelField("网络功能", "NET_FUNC", meta.standardType + "网络功能"),
      assetModelField("数据生成时间", "DATA_CREATE_TIME", created),
      assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
      assetModelField("数据来源", "DATA_SOURCE", tableSource)
    ];
    const managementFields = [
      assetModelField("调控云资产标识", "DCLOUD_ID", "DCLOUD-FJ-" + String(seed % 100000000).padStart(8, "0")),
      assetModelField("机构名称", "DISPATCH_NAME", device.site),
      assetModelField("区域名称", "REGIONAL_NAME", getDomainLabel(device.domain)),
      assetModelField("资产全称", "FULL_NAME", device.name),
      assetModelField("资产简称", "SHORT_NAME", device.name.split(" · ").pop()),
      assetModelField("资产类型", "ASSET_TYPE", meta.typeCode + " · " + meta.standardType),
      assetModelField("资产厂商", "ASSET_BRAND", meta.vendor),
      assetModelField("资产型号", "ASSET_MODEL", meta.product),
      assetModelField("关基设施", "IS_CII", "是"),
      assetModelField("运行方式", "CLASS", "持续运行"),
      assetModelField("资产重要性等级", "IMPORTANCE_LEVEL", String(sampleInteger(seed, 9, 3, 5))),
      assetModelField("投运状态", "STATUS", "在运"),
      assetModelField("网络类型", "NET_TYPE", "传输网管网"),
      assetModelField("安全区", "SECURITY_AREA", "管理信息大区"),
      assetModelField("备注", "NOTES", "纳入省级传输网管网资产统一管理"),
      assetModelField("数据生成时间", "DATA_CREATE_TIME", created),
      assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated)
    ];
    const statusFields = [
      assetModelField("资产标识", "ASSET_ID", assetId),
      assetModelField("在线状态", "ONLINE_STATUS", "在线"),
      assetModelField("硬件异常", "HARDWARE_ERR", "无"),
      assetModelField("软件异常", "SOFTWARE_ERR", "无"),
      assetModelField("网络异常", "NETWORK_ERR", device.alarmCount ? "需关注（关联告警）" : "无"),
      assetModelField("应用异常", "APP_ERR", "无"),
      assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated)
    ];
    const hardwareFields = [
      assetModelField("硬件标识", "HARDWARE_ID", "00"),
      assetModelField("品牌", "BRAND", meta.vendor),
      assetModelField("型号", "MODEL", meta.product),
      assetModelField("版本", "VERSION", "V1.0.0"),
      assetModelField("硬件序列号", "SERIAL_NUM", "HW-" + String(seed % 10000000).padStart(7, "0")),
      assetModelField("总处理器使用率", "TOTAL_CPU_RATE", cpuRate),
      assetModelField("总物理内存使用率", "TOTAL_MEM_RATE", memoryRate),
      assetModelField("总磁盘使用率", "TOTAL_DISK_RATE", diskRate),
      assetModelField("处理器异常", "CPU_ERR", "正常"),
      assetModelField("内存异常", "MEMORY_ERR", "正常"),
      assetModelField("磁盘异常", "DISK_ERR", "正常"),
      assetModelField("物理网口异常", "ETH_ERR", "正常"),
      assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
      assetModelField("数据来源", "DATA_SOURCE", tableSource)
    ];
    const interfaceFields = [
      assetModelField("接口标识", "INTERFACE_ID", interfaceId),
      assetModelField("网口标识", "ETHERNET_ID", mac),
      assetModelField("接口名", "INTERFACE_NAME", interfaceId),
      assetModelField("接口类型", "CLASS", "物理接口"),
      assetModelField("启用状态", "LINK_STATUS", "UP"),
      assetModelField("IP地址清单", "IP", managementIp + "/24"),
      assetModelField("IPV6地址清单", "IPV6", "—"),
      assetModelField("MAC地址", "MAC", mac),
      assetModelField("功能分类", "TYPE", device.domain === "gateway" ? "外网口" : "内网口"),
      assetModelField("协商速率", "SPEED", meta.key === "server" || meta.key === "workstation" ? "1000 Mbps" : "10000 Mbps"),
      assetModelField("最大传输单元", "MTU", "1500 字节"),
      assetModelField("授权状态", "AUTHORIZATION_STATUS", "允许接入"),
      assetModelField("流控是否自动协商", "AUTONEGOTIATE", "是"),
      assetModelField("允许接收 PAUSE 帧", "RX_PAUSE", "是"),
      assetModelField("允许发送 PAUSE 帧", "TX_PAUSE", "是"),
      assetModelField("接口所属 VLAN 清单", "VLAN_LIST", String(vlanId)),
      assetModelField("数据生成时间", "DATA_CREATE_TIME", created),
      assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
      assetModelField("数据来源", "DATA_SOURCE", tableSource)
    ];

    if (meta.key === "server" || meta.key === "workstation") {
      interfaceFields.push(
        assetModelField("地址分配模式", "ALLOCATION_MODE_TYPE", "静态"),
        assetModelField("DHCP服务器地址", "DHCP_SERVER", "—"),
        assetModelField("绑定模式", "BOND_MODE", "未绑定"),
        assetModelField("绑定接口名", "BOND_INTERFACE", "—"),
        assetModelField("接口索引", "IF_INDEX", "1")
      );
    } else if (meta.key === "switch" || meta.key === "router") {
      interfaceFields.push(
        assetModelField("绑定模式", "BOND_MODE", "未绑定"),
        assetModelField("绑定接口名", "BOND_INTERFACE", "—"),
        assetModelField("逻辑接口名", "LOGICAL_INTERFACE", interfaceId),
        assetModelField("接口索引", "IF_INDEX", "1"),
        assetModelField("绑定MAC地址标识", "MACBINDFLAG", "否"),
        assetModelField("绑定MAC地址清单", "MACBIND", "—")
      );
    }

    const detailSections = [
      { title: "基础资产", model: "ASSET", fields: baseFields },
      { title: "管理信息", model: "MANAGEMENT", fields: managementFields },
      { title: "资产运行状态", model: "ASSET_STATUS", fields: statusFields },
      { title: "硬件与资源状态", model: "HARDWARE / HARDWARE_STATUS", fields: hardwareFields },
      { title: "网络接口", model: "NETWORK_INTERFACE", fields: interfaceFields }
    ];

    if (meta.key === "server" || meta.key === "workstation") {
      detailSections.push({
        title: "主机软件与系统运行状态",
        model: "HOST_SOFTWARE / SYSTEM_RUNTIME_STATUS",
        fields: [
          assetModelField("软件标识", "SOFTWARE_ID", "00"),
          assetModelField("品牌", "BRAND", meta.key === "server" ? "银河麒麟" : "统信软件"),
          assetModelField("型号", "MODEL", meta.software),
          assetModelField("版本", "VERSION", meta.key === "server" ? "V10.0.2" : "V20.1050"),
          assetModelField("系统15分钟负载", "15_MIN_LOAD", (sampleInteger(seed, 10, 5, 180) / 100).toFixed(2)),
          assetModelField("系统5分钟负载", "5_MIN_LOAD", (sampleInteger(seed, 11, 5, 210) / 100).toFixed(2)),
          assetModelField("系统1分钟负载", "1_MIN_LOAD", (sampleInteger(seed, 12, 5, 260) / 100).toFixed(2)),
          assetModelField("进程数", "SYS_USED_PROCESS_NUM", String(sampleInteger(seed, 13, 96, 186))),
          assetModelField("僵尸进程数", "SYS_ZOMBIE_PROCESS_NUM", "0"),
          assetModelField("线程数", "SYS_USED_THREAD_NUM", String(sampleInteger(seed, 14, 180, 430))),
          assetModelField("已使用内存", "MEM_USED", memoryUsedMb + " MB"),
          assetModelField("可用内存", "MEM_AVAILABLE", memoryAvailableMb + " MB"),
          assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
          assetModelField("数据来源", "DATA_SOURCE", tableSource)
        ]
      });
    }

    if (meta.key === "switch") {
      detailSections.push({
        title: "交换机网络接口运行状态",
        model: "SW_NETIF_RUNNING_STATUS",
        fields: [
          assetModelField("接收丢包率", "IN_LOST_RATE", samplePercent(seed, 15, 0, 0.35)),
          assetModelField("发送丢包率", "OUT_LOST_RATE", samplePercent(seed, 16, 0, 0.28)),
          assetModelField("接收错包率", "IN_ERR_RATE", samplePercent(seed, 17, 0, 0.16)),
          assetModelField("发送错包率", "OUT_ERR_RATE", samplePercent(seed, 18, 0, 0.12)),
          assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
          assetModelField("数据来源", "DATA_SOURCE", tableSource)
        ]
      });
    }

    if (meta.key === "vertical-encryption") {
      detailSections.push({
        title: "纵向加密应用",
        model: "VEAD_APPLICATION / VEAD_RUNNING_STATUS",
        fields: [
          assetModelField("应用软件标识", "APP_ID", "P000000VEAD" + String(seed % 100000).padStart(5, "0")),
          assetModelField("名称", "NAME", "纵向加密应用"),
          assetModelField("品牌", "BRAND", meta.vendor),
          assetModelField("版本", "VERSION", "V3.3"),
          assetModelField("工作模式", "MODEL", "安全模式"),
          assetModelField("协议版本", "PROTOCOL_VERSION", "0x00000303"),
          assetModelField("运行状态", "RUNNING_STATUS", "在线正常"),
          assetModelField("主备", "PRIMARY_STANDBY", sampleInteger(seed, 19, 1, 2) === 1 ? "主机" : "备机"),
          assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
          assetModelField("数据来源", "DATA_SOURCE", tableSource)
        ]
      });
    } else if (meta.key === "ids") {
      detailSections.push({
        title: "入侵检测应用",
        model: "IDS_APPLICATION",
        fields: [
          assetModelField("应用软件标识", "APP_ID", "P0000000IDS" + String(seed % 100000).padStart(5, "0")),
          assetModelField("名称", "NAME", "入侵检测应用"),
          assetModelField("品牌", "BRAND", meta.vendor),
          assetModelField("版本", "VERSION", "V4.2"),
          assetModelField("特征库版本", "FEATURE_LIBRARY_VERSION", "V2026.09"),
          assetModelField("特征库发布时间", "RELEASE_TIME", "2026-09-01 08:00:00"),
          assetModelField("版本升级时间", "VERSION_UPDATE_TIME", updated),
          assetModelField("数据来源", "DATA_SOURCE", tableSource)
        ]
      });
    } else if (["firewall", "bastion"].includes(meta.key)) {
      detailSections.push({
        title: "业务应用",
        model: "APPLICATION",
        fields: [
          assetModelField("应用软件标识", "APP_ID", "P" + meta.typeCode + String(seed % 10000000000).padStart(10, "0")),
          assetModelField("名称", "NAME", meta.software),
          assetModelField("品牌", "BRAND", meta.vendor),
          assetModelField("版本", "VERSION", "V2.0"),
          assetModelField("启动时间", "START_TIME", "2026-08-01 09:05:00"),
          assetModelField("投运状态", "STATUS", "在运"),
          assetModelField("消息通信IP-A", "MESSAGE_IP_A", managementIp),
          assetModelField("运行状态", "RUNNING_STATUS", "在线正常"),
          assetModelField("CPU使用率", "CPU_USAGE_RATE", cpuRate),
          assetModelField("内存使用率", "MEM_USAGE_RATE", memoryRate),
          assetModelField("磁盘使用率", "DISK_USAGE_RATE", diskRate),
          assetModelField("数据更新时间", "DATA_UPDATE_TIME", updated),
          assetModelField("数据来源", "DATA_SOURCE", tableSource)
        ]
      });
    }

    const routesSupported = ["router", "vertical-encryption", "firewall"].includes(meta.key);
    const aclSupported = ["switch", "router", "vertical-encryption", "firewall"].includes(meta.key);
    const vlanSupported = meta.key === "switch";
    const portsSupported = meta.key === "vertical-encryption";
    const routeRows = routesSupported ? createRouteRows(sample) : [];
    const aclRows = aclSupported ? createAclRows(sample) : [];
    const vlanRows = vlanSupported ? createVlanRows(sample) : [];
    const physicalPortRows = portsSupported ? createPhysicalPortRows(sample) : [];
    const views = [{ key: "detail", label: "资产详情" }];
    if (routesSupported) views.push({ key: "route", label: "路由配置" });
    if (aclSupported) views.push({ key: "acl", label: "访问控制策略" });
    if (vlanSupported) views.push({ key: "vlan", label: "VLAN配置" });

    const managementSummary = [
      assetInspectorValue("设备名称", device.name),
      assetInspectorValue("设备类型", device.type),
      assetInspectorValue("厂商", meta.vendor),
      assetInspectorValue("所属地区", device.site),
      assetInspectorValue("所属域", getDomainLabel(device.domain)),
      assetInspectorValue("在线状态", "在线")
    ];
    let assetSummary;
    let configurationSummary = [];
    if (meta.key === "server" || meta.key === "workstation") {
      assetSummary = [
        assetInspectorValue("IP地址", managementIp),
        assetInspectorValue("MAC地址", mac),
        assetInspectorValue("CPU利用率", cpuRate),
        assetInspectorValue("内存利用率", memoryRate),
        assetInspectorValue("磁盘利用率", diskRate),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
    } else if (meta.key === "switch") {
      assetSummary = [
        assetInspectorValue("接收丢包率", samplePercent(seed, 15, 0, 0.35)),
        assetInspectorValue("发送丢包率", samplePercent(seed, 16, 0, 0.28)),
        assetInspectorValue("接收错包率", samplePercent(seed, 17, 0, 0.16)),
        assetInspectorValue("发送错包率", samplePercent(seed, 18, 0, 0.12)),
        assetInspectorLink("VLAN配置", "查看配置", "vlan"),
        assetInspectorLink("访问控制策略", "查看策略", "acl"),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
    } else if (meta.key === "router") {
      assetSummary = [
        assetInspectorLink("路由配置", "查看路由", "route"),
        assetInspectorLink("访问控制策略", "查看策略", "acl"),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
    } else if (meta.key === "vertical-encryption") {
      assetSummary = [
        assetInspectorValue("物理网口", physicalPortRows.length + " 个"),
        assetInspectorLink("路由配置", "查看路由", "route"),
        assetInspectorLink("访问控制策略", "查看策略", "acl"),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
      configurationSummary = [
        assetInspectorLink("路由配置", "查看配置", "route"),
        assetInspectorLink("访问控制策略", "查看配置", "acl")
      ];
    } else if (meta.key === "firewall") {
      assetSummary = [
        assetInspectorValue("IP地址", managementIp),
        assetInspectorValue("MAC地址", mac),
        assetInspectorLink("路由配置", "查看路由", "route"),
        assetInspectorLink("访问控制策略", "查看策略", "acl"),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
      configurationSummary = [
        assetInspectorLink("路由配置", "查看配置", "route"),
        assetInspectorLink("访问控制策略", "查看配置", "acl")
      ];
    } else {
      assetSummary = [
        assetInspectorValue("IP地址", managementIp),
        assetInspectorValue("MAC地址", mac),
        assetInspectorValue("CPU利用率", cpuRate),
        assetInspectorValue("内存利用率", memoryRate),
        assetInspectorValue("磁盘利用率", diskRate),
        assetInspectorLink("详细信息", "展开详情", "detail")
      ];
    }

    return {
      key: meta.key,
      typeCode: meta.typeCode,
      standardType: meta.standardType,
      sourceModel: meta.model,
      sample: sample,
      managementSummary: managementSummary,
      assetSummary: assetSummary,
      configurationSummary: configurationSummary,
      detailSections: detailSections,
      views: views,
      routeRows: routeRows,
      aclRows: aclRows,
      vlanRows: vlanRows,
      physicalPortRows: physicalPortRows
    };
  }

  function applyAssetModel(device) {
    const meta = getAssetModelMeta(device);
    device.assetModel = createAssetModel(device, meta);
    return device;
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
    return window.PlatformSiteInventory.getSiteLabel(site);
  }

  function getSiteStatus(site) {
    return site.issues.length > 0 ? "noncompliant" : "normal";
  }

  function createDomainButton(site, domainKey) {
    const domain = domainMeta[domainKey];
    const count = window.PlatformSiteInventory.getSiteAssets(site).filter(asset => asset.domain === domainKey).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "site-domain-button site-domain-button--" + domainKey;
    button.dataset.openSiteId = site.id;
    button.dataset.openDomain = domainKey;
    button.setAttribute("aria-label", getSiteLabel(site) + "，" + domain.label + "，点击查看网络拓扑");
    const icon = { operations: "terminal", service: "server", platform: "platform", gateway: "gateway" }[domainKey];
    button.innerHTML =
      '<span class="site-domain-button__icon" aria-hidden="true"><svg viewBox="0 0 80 64"><use href="assets/overview-icons.svg#' + icon + '"></use></svg></span>' +
      '<span class="site-domain-button__copy"><small><b>' + count + '</b> 台设备</small><strong>' + domain.label + '</strong></span>';
    return button;
  }

  function createEncryptionBoundary(site) {
    const boundary = document.createElement("div");
    const hasMissingEncryption = site.encryption < 2;
    boundary.className = "encryption-boundary" + (hasMissingEncryption ? " encryption-boundary--missing" : "");
    boundary.setAttribute(
      "aria-label",
      getSiteLabel(site) + "，纵向加密认证装置，" + (hasMissingEncryption ? "装置缺失" : "已识别装置")
    );

    const statusVisual = hasMissingEncryption
      ? '<span class="encryption-placeholder" aria-label="纵向加密认证装置缺失">!</span>'
      : '<svg viewBox="0 0 36 20" role="img" aria-label="纵向加密认证装置"><rect x="0" y="2" width="36" height="16" rx="2" fill="currentColor"/><path d="m7 5 11 5L7 15Zm22 0-11 5 11 5Z" fill="white"/></svg>';

    boundary.innerHTML =
      '<span class="encryption-boundary__label">纵向加密认证装置</span>' +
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
    const serviceNote = '<button type="button" class="site-status" data-site-issues="' + escapeHtml(site.id) + '"' +
      (site.issues.length ? ' aria-label="查看' + escapeHtml(getSiteLabel(site)) + '的' + site.issues.length + '项不合规详情"' : ' disabled') + '>' + statusText + '</button>';
    header.innerHTML =
      '<div class="site-card__identity">' +
        '<strong class="site-card__name">' + escapeHtml(getSiteLabel(site)) + '</strong>' +
      '</div>' + serviceNote;

    const domains = document.createElement("div");
    domains.className = "site-card__domains";
    getDomainKeys(site).forEach(key => domains.appendChild(createDomainButton(site, key)));

    article.appendChild(header);
    article.appendChild(domains);
    article.appendChild(createEncryptionBoundary(site));
    if (site.siteType === "city") {
      const openOverlay = document.createElement("button");
      openOverlay.type = "button";
      openOverlay.className = "site-card__open-overlay";
      openOverlay.dataset.openSiteId = site.id;
      openOverlay.dataset.openDomain = "operations";
      openOverlay.setAttribute("aria-label", "查看" + getSiteLabel(site) + "网络拓扑");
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

  function updateBackboneScrollControls() {
    const track = document.querySelector("[data-backbone-overview-track]");
    if (!track) return;
    const previous = document.querySelector('[data-backbone-scroll="-1"]');
    const next = document.querySelector('[data-backbone-scroll="1"]');
    if (previous) previous.disabled = track.scrollLeft <= 1;
    if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  }

  function renderBackboneOverview() {
    const track = document.querySelector("[data-backbone-overview-track]");
    if (!track) return;
    // The overview reuses the same 20 declared routers as the backbone detail.
    track.innerHTML = BACKBONE_ROUTER_TEMPLATES.map(function (router) {
      return '<button type="button" class="backbone-router" data-open-backbone-topology aria-label="查看' + escapeHtml(router.name) + '所在骨干网拓扑">' +
        '<span class="backbone-router__visual" aria-hidden="true"><svg viewBox="0 0 80 64"><use href="assets/overview-icons.svg#router"></use></svg></span>' +
        '<span class="backbone-router__name">' + escapeHtml(router.name) + '</span></button>';
    }).join("");
    const count = document.querySelector("[data-backbone-overview-count]");
    if (count) count.textContent = BACKBONE_ROUTER_TEMPLATES.length + " 台";
    track.addEventListener("scroll", updateBackboneScrollControls, { passive: true });
    window.requestAnimationFrame(updateBackboneScrollControls);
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

    renderBackboneOverview();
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

  function getAllIssues() {
    return sites.flatMap(function (site) {
      return site.issues.map(function (issue) {
        return { site: site, issue: issue };
      });
    });
  }

  function createIssueCard(site, issue, includeAction) {
    const card = document.createElement(includeAction ? "button" : "article");
    if (includeAction) card.type = "button";
    card.className = "issue-card";
    if (includeAction) {
      card.dataset.issueSiteId = site.id;
      card.dataset.issueDomain = issue.domain;
      card.dataset.issueId = issue.id;
    }
    card.innerHTML =
      '<span class="issue-card__meta">' +
        '<span class="issue-card__location">' + escapeHtml(getSiteLabel(site)) + '</span>' +
      '</span>' +
      '<strong class="issue-card__title">' + escapeHtml(issue.title) + '</strong>' +
      '<span class="issue-card__description">' + escapeHtml(issue.description) + '</span>' +
      (includeAction ? '<span class="issue-card__action">定位问题拓扑 →</span>' : "");
    return card;
  }

  function renderOverviewIssues() {
    const allIssues = getAllIssues();
    const issues = issuesTopology
      ? issuesTopology.issues.map(issue => ({ site: issuesTopology, issue }))
      : allIssues;
    const issueList = document.querySelector("[data-overview-issue-list]");
    const issueCount = document.querySelector("[data-overview-issue-count]");
    if (!issueList || !issueCount) return;

    issueCount.textContent = issues.length;
    const affected = new Set(issues.map(function (item) { return item.site.id; })).size;
    document.querySelector("[data-overview-issue-trigger-count]").textContent = allIssues.length;
    document.querySelector("[data-overview-issues-open]").classList.toggle("has-issues", allIssues.length > 0);
    const scopeLabel = issuesTopology?.siteType === "backbone" ? "传输网管网" : issuesTopology ? getSiteLabel(issuesTopology) : "全省传输网管网";
    document.querySelector("[data-issues-scope]").textContent = scopeLabel;
    document.querySelector("[data-overview-compliance-summary]").classList.toggle("is-clear", !issues.length);
    document.querySelector("[data-overview-compliance-icon]").textContent = issues.length ? "!" : "✓";
    document.querySelector("[data-overview-compliance-message]").textContent = issuesTopology
      ? (issues.length ? scopeLabel + "存在 " + issues.length + " 项不合规" : "当前位置未发现不合规")
      : (issues.length ? affected + " 个位置存在不合规" : "各位置未发现不合规");
    issueList.innerHTML = "";
    issues.forEach(function (item) {
      issueList.appendChild(createIssueCard(item.site, item.issue, !issuesTopology));
    });
    if (!issues.length) issueList.innerHTML = '<div class="compliance-empty">未发现不合规项</div>';
  }

  function openOverviewIssues(trigger, topology = null) {
    const drawer = document.querySelector("[data-overview-issues-drawer]");
    overviewIssuesReturnTarget = trigger;
    issuesTopology = topology;
    renderOverviewIssues();
    drawer.hidden = false;
    document.querySelector("[data-overview-view]").inert = true;
    document.querySelector("[data-topology-detail-view]").inert = true;
    trigger.setAttribute("aria-expanded", "true");
    drawer.querySelector('button[data-overview-issues-close]').focus({ preventScroll: true });
  }
  function closeOverviewIssues(restoreFocus = true) {
    const drawer = document.querySelector("[data-overview-issues-drawer]");
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    document.querySelector("[data-overview-view]").inert = false;
    document.querySelector("[data-topology-detail-view]").inert = false;
    overviewIssuesReturnTarget?.setAttribute("aria-expanded", "false");
    issuesTopology = null;
    if (restoreFocus && overviewIssuesReturnTarget?.isConnected) overviewIssuesReturnTarget.focus({ preventScroll: true });
  }
  function isSiteTemplateVisible(site, template) {
    return site.siteType !== "city" || template.domain !== "platform" && template.id !== "platform-firewall";
  }
  function isSiteAlertVisible(site, alert) {
    const template = window.PlatformSiteInventory.topology.templates.find(item => item.id === alert.assetTemplateId);
    return !template || isSiteTemplateVisible(site, template);
  }

  function openSiteIssues(siteId, trigger) {
    const site = sites.find(item => item.id === siteId);
    if (!site || !site.issues.length) return;
    const html = '<div class="site-issue-details">' + site.issues.map(issue =>
      '<article><span>' + escapeHtml(getSiteLabel(site) + ' · ' + getDomainLabel(issue.domain)) + '</span>' +
      '<h4>' + escapeHtml(issue.title) + '</h4><p>' + escapeHtml(issue.description) + '</p>' +
      '<button type="button" class="button-secondary" data-issue-site-id="' + escapeHtml(site.id) + '" data-issue-domain="' + escapeHtml(issue.domain) + '" data-issue-id="' + escapeHtml(issue.id) + '">定位问题拓扑 →</button></article>'
    ).join('') + '</div>';
    const modal = window.PlatformContentLayers.showDetail(getSiteLabel(site) + ' · 不合规详情', html, trigger);
    modal.dataset.siteIssuesModal = site.id;
    modal.issueReturnTarget = trigger;
  }

  function clearIssueFocus() {
    focusedIssueId = "";
    document.querySelectorAll('.is-issue-focused').forEach(node => node.classList.remove('is-issue-focused'));
    window.NetworkTopology.focusIssue(null);
  }

  function focusTopologyIssue(issueId) {
    const issue = activeSite.issues.find(item => item.id === issueId);
    if (activeTopologyMode !== 'site' || !issue) return;
    clearIssueFocus();
    updateDomainSelection(issue.domain, false);
    const focus = issue.focus || { kind: 'domain', domains: [issue.domain] };
    (focus.domains || [issue.domain]).forEach(key => {
      const domain = document.querySelector('[data-topology-domain="' + key + '"]');
      if (domain) domain.classList.add('is-issue-focused');
    });
    focusedIssueId = issue.id;
    window.NetworkTopology.focusIssue({ ...focus, domains: focus.domains || [issue.domain] });
    resetTopologyTransform();
    document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
  }

  function getDomainKeys(site) {
    return window.SiteTopologyLayout.getDomains(site).map(domain => domain.key);
  }

  function getAssetTemplates(site) {
    const templates = site.siteType === "city" ? CITY_ASSET_TEMPLATES : CONTROL_ASSET_TEMPLATES;
    const ids = new Set(window.PlatformSiteInventory.getSiteAssets(site).map(asset => asset.templateId));
    return templates.filter(template => ids.has(template.id) && isSiteTemplateVisible(site, template));
  }

  function getAssetStatus(site, template, index) {
    const hasAlert = site.alerts.some(function (alert) { return alert.assetTemplateId === template.id; });
    if (hasAlert) return "告警";
    const hasIssue = site.issues.some(function (issue) { return issue.domain === template.domain; });
    const templates = getAssetTemplates(site);
    const firstAssetIndex = templates.findIndex(function (item) { return item.domain === template.domain; });
    return hasIssue && index === firstAssetIndex ? "需关注" : "在线";
  }

  function makeAsset(site, template, index) {
    const alarmCount = site.alerts.filter(function (alert) { return alert.assetTemplateId === template.id; }).length;
    const gatewayElement = isGatewayElementTemplate(template);
    const seed = stableSeed(site.id + "-" + template.id);
    const siteIndex = sites.findIndex(function (item) { return item.id === site.id; });
    const siteOctet = 20 + Math.max(0, siteIndex);
    const hostOctet = 10 + (index % 230);
    const managementIp = "10." + siteOctet + ".30." + hostOctet;
    const assetId = "7401350100" + String(seed % 1000000).padStart(6, "0");
    const device = {
      ...template,
      id: site.id + "-asset-" + template.id,
      siteId: site.id,
      site: getSiteLabel(site),
      domain: template.domain,
      templateId: template.id,
      shortName: template.name,
      symbol: template.symbol,
      name: getSiteLabel(site) + " · " + template.name,
      type: template.type,
      category: template.category,
      icon: template.icon,
      rect: template.rect,
      sampleOrdinal: index,
      status: getAssetStatus(site, template, index),
      alarmCount: alarmCount,
      isGatewayElement: gatewayElement,
      deviceInfo: {
        assetId: assetId,
        vendor: template.vendor || (gatewayElement ? "华为" : "未取得"),
        model: template.model || (gatewayElement ? "OptiX OSN 1800 网元" : "未取得"),
        location: getSiteLabel(site) + " · " + getDomainLabel(template.domain)
      },
      networkInfo: {
        managementIp: managementIp,
        subnet: "10." + siteOctet + ".30.0/24",
        vlanVrfVpn: "VLAN 130 / VRF-NMS",
        upstreamDevice: getSiteLabel(site) + " · 网关网元域核心交换机",
        upstreamPort: "GE1/0/" + (1 + index % 24),
        lastCollection: "2026-09-15 14:" + String(20 + index % 30).padStart(2, "0") + ":00"
      },
      configProfile: [
        { key: "管理协议", value: "SNMPv3 / SSH" },
        { key: "访问控制策略", value: "仅允许网管网段访问" },
        { key: "日志与告警策略", value: "实时上送安全监测平台" }
      ],
      source: "安全监测平台资产台账与配置采集"
    };
    const result = gatewayElement ? device : applyAssetModel(device);
    const related = window.PlatformSiteInventory.getSiteLinks(site).filter(edge =>
      edge.kind === "physical" && edge.source === template.id || edge.kind === "monitor" && edge.target === template.id
    );
    const names = related.map(edge => {
      const id = edge.source === template.id ? edge.target : edge.source;
      return window.PlatformSiteInventory.topology.templates.find(item => item.id === id)?.name;
    }).filter(Boolean);
    result.networkInfo.upstreamDevice = names.length ? names.join("、") : "未取得";
    result.networkInfo.upstreamPort = "未取得";
    result.networkInfo.lastCollection = "未取得";
    result.source = "当前资产记录";
    return result;
  }

  function getSiteAssets(site) {
    return getAssetTemplates(site).map(function (template, index) {
      return makeAsset(site, template, index);
    });
  }

  function makeBackboneAsset(template, index) {
    const matchedSite = template.city ?
      (sites.find(function (site) { return site.siteType === "city" && site.name === template.city; }) ||
        sites.find(function (site) { return site.name === template.city; })) : null;
    const locationLabel = matchedSite ? getSiteLabel(matchedSite) : "省级核心";
    const device = {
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
      sampleOrdinal: index,
      status: "在线",
      alarmCount: 0,
      isGatewayElement: false,
      deviceInfo: {
        assetId: "7201350100" + String(index + 1).padStart(8, "0"),
        vendor: "华为",
        model: "NE40E-X8A 核心路由器",
        location: locationLabel + " · 传输网管网"
      },
      networkInfo: {
        managementIp: "10.250.40." + (10 + index),
        subnet: "10.250.40.0/24",
        vlanVrfVpn: "VLAN 140 / VRF-NMS",
        upstreamDevice: template.role === "核心" ? "省级核心交换机" : "省级核心路由器",
        upstreamPort: "GE1/0/" + (1 + index % 24),
        lastCollection: "2026-09-15 14:30:00"
      },
      configProfile: [
        { key: "路由协议配置", value: "OSPF / BGP" },
        { key: "承载策略配置", value: "双平面链路保护" },
        { key: "日志与告警策略", value: "实时上送安全监测平台" }
      ],
      source: "安全监测平台资产台账与配置采集"
    };
    device.status = "未知";
    device.networkInfo.lastCollection = "未取得";
    device.source = "当前资产记录";
    device.assetModel = backboneOperations.createRouterModel(device);
    return device;
  }

  function getBackboneAssets() {
    const alerts = window.PlatformProvinceAlarms.list({ siteId: backboneTopology.id });
    return BACKBONE_ROUTER_TEMPLATES.map(makeBackboneAsset).map(asset => ({
      ...asset, alarmCount: alerts.filter(alert => alert.assetIds.includes(asset.id)).length
    }));
  }

  function getTopologyAssets(topology) {
    if (topology.siteType === "backbone") return getBackboneAssets();
    const routers = getBackboneAssets().filter(asset => topology.id === "fuzhou" ? asset.routerRole === "核心" : asset.city === topology.name);
    return getSiteAssets(topology).map(asset => {
      if (asset.type !== "路由器") return asset;
      const plane = asset.templateId === "wan-router-02" ? "B" : "A";
      const router = routers.find(item => item.plane.endsWith("-" + plane));
      return { ...router, templateId: asset.templateId, rect: asset.rect.slice(), sampleOrdinal: asset.sampleOrdinal };
    });
  }

  function getTopologyLinks(topology) {
    if (topology.siteType === "backbone") {
      return Array.from(document.querySelectorAll("[data-backbone-link-id]")).map(line => ({ id: line.dataset.backboneLinkId, sourceId: line.dataset.sourceId, targetId: line.dataset.targetId, label: line.dataset.linkLabel }));
    }
    const ids = new Map(getCurrentTopologyAssets().map(asset => [asset.templateId, asset.id]));
    return window.PlatformSiteInventory.getSiteLinks(topology).map(edge => ({ ...edge, sourceId: ids.get(edge.source), targetId: ids.get(edge.target) }));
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
    domainLayer.className = "topology-domain-layer is-site-domains";
    domainLayer.innerHTML = "";

    domainKeys.forEach(function (domainKey) {
      const devices = getDomainDevices(site, domainKey);
      const issue = site.issues.find(function (item) { return item.domain === domainKey; });
      const domain = document.createElement("section");
      domain.className = "topology-domain topology-domain--" + domainKey + (domainKey === activeDomain ? " is-active" : "") + (issue ? " has-issue" : "");
      domain.dataset.topologyDomain = domainKey;
      window.SiteTopology.applyRect(domain, window.SiteTopologyLayout.getDomains(site).find(item => item.key === domainKey).rect);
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

    function addLink(from, to, className, sourceId, targetId, label) {
      const linkId = "backbone-link-" + String(links.length + 1).padStart(2, "0");
      links.push('<line class="backbone-topology-link ' + className + '" data-backbone-link-id="' + linkId + '" data-source-id="backbone-router-' + escapeHtml(sourceId) + '" data-target-id="backbone-router-' + escapeHtml(targetId) + '" data-link-label="' + escapeHtml(label) + '" x1="' + from.x + '" y1="' + from.y + '" x2="' + to.x + '" y2="' + to.y + '"></line>');
      linkDots.push('<circle class="backbone-topology-link-dot" cx="' + from.x + '" cy="' + from.y + '" r="4"></circle>');
      linkDots.push('<circle class="backbone-topology-link-dot" cx="' + to.x + '" cy="' + to.y + '" r="4"></circle>');
    }

    const coreALeft = { x: coreA.rect[0] + 30, y: coreA.rect[1] + coreA.rect[3] / 2 };
    const coreARight = { x: coreA.rect[0] + coreA.rect[2] - 10, y: coreA.rect[1] + coreA.rect[3] / 2 };
    const coreBLeft = { x: coreB.rect[0] + 10, y: coreB.rect[1] + coreB.rect[3] / 2 };
    const coreBRight = { x: coreB.rect[0] + coreB.rect[2] - 30, y: coreB.rect[1] + coreB.rect[3] / 2 };
    const coreLinkY1 = coreA.rect[1] + 34;
    const coreLinkY2 = coreA.rect[1] + 70;

    addLink({ x: coreARight.x, y: coreLinkY1 }, { x: coreBLeft.x, y: coreLinkY1 }, "is-core-link", coreA.id, coreB.id, "核心互联 A");
    addLink({ x: coreARight.x, y: coreLinkY2 }, { x: coreBLeft.x, y: coreLinkY2 }, "is-core-link", coreA.id, coreB.id, "核心互联 B");
    addLink(coreALeft, getBackboneRouterCenter(topPlane[0].id), "is-core-access", coreA.id, topPlane[0].id, "核心 A 接入 PE-A");
    addLink(coreALeft, getBackboneRouterCenter(bottomPlane[0].id), "is-core-access", coreA.id, bottomPlane[0].id, "核心 A 接入 PE-B");
    addLink(coreBRight, getBackboneRouterCenter(topPlane[topPlane.length - 1].id), "is-core-access", coreB.id, topPlane[topPlane.length - 1].id, "核心 B 接入 PE-A");
    addLink(coreBRight, getBackboneRouterCenter(bottomPlane[bottomPlane.length - 1].id), "is-core-access", coreB.id, bottomPlane[bottomPlane.length - 1].id, "核心 B 接入 PE-B");

    topPlane.forEach(function (template, index) {
      const topCenter = getBackboneRouterCenter(template.id);
      const bottomCenter = getBackboneRouterCenter(bottomPlane[index].id);
      if (index < topPlane.length - 1) {
        addLink(topCenter, getBackboneRouterCenter(topPlane[index + 1].id), "is-pe-link", template.id, topPlane[index + 1].id, template.city + "—" + topPlane[index + 1].city + " PE-A");
        addLink(bottomCenter, getBackboneRouterCenter(bottomPlane[index + 1].id), "is-pe-link", bottomPlane[index].id, bottomPlane[index + 1].id, template.city + "—" + bottomPlane[index + 1].city + " PE-B");
      }
      addLink(topCenter, bottomCenter, "is-city-link", template.id, bottomPlane[index].id, template.city + "双平面互联");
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

  function getTopologyNodeState(index) {
    if (index > 0 && index % 13 === 0) return "disconnected";
    if (index % 11 === 0) return "new";
    return "connected";
  }

  function getTopologyFilterScope(asset) {
    const signature = [asset.name, asset.type, asset.category].join(" ");
    if (asset.type === "纵向加密装置") return "encryption";
    if (asset.type === "网管服务器") return "frontend";
    if (/(检测|监测|审计|采集)/.test(signature)) return "monitor";
    if (/(路由器|网关网元)/.test(signature) || asset.category === "网元" || asset.category === "路由器") return "data";
    if (asset.category) return "lan";
    return "unknown";
  }

  function renderTopologyAssets(topology) {
    const assetLayer = document.querySelector("[data-topology-asset-layer]");
    if (!assetLayer) return;
    assetLayer.innerHTML = "";
    const isBackbone = topology.siteType === "backbone";

    getTopologyAssets(topology).forEach(function (asset, index) {
      const button = document.createElement("button");
      const rect = asset.rect;
      const router = asset.domain === "backbone";
      asset.topologyNodeState = isBackbone ? "new" : getTopologyNodeState(index);
      asset.topologyFilterScope = getTopologyFilterScope(asset);
      deviceRegistry.set(asset.id, asset);
      button.type = "button";
      button.className = "topology-asset-hotspot" + (router ? " topology-router-node" : " site-topology-node") + (asset.alarmCount ? " is-alarm" : "");
      button.dataset.deviceId = asset.id;
      button.dataset.topologyNodeState = asset.topologyNodeState;
      button.dataset.topologyFilterScope = asset.topologyFilterScope;
      if (router) button.dataset.routerRole = asset.routerRole;
      button.style.left = toPercent(rect[0], TOPOLOGY_IMAGE_WIDTH);
      button.style.top = toPercent(rect[1], TOPOLOGY_IMAGE_HEIGHT);
      button.style.width = toPercent(rect[2], TOPOLOGY_IMAGE_WIDTH);
      button.style.height = toPercent(rect[3], TOPOLOGY_IMAGE_HEIGHT);
      button.setAttribute("aria-label", asset.name + "，" + asset.type + "，点击选中资产，右键查看资产操作");
      if (asset.alarmCount) {
        button.setAttribute("aria-label", asset.name + "，" + asset.type + "，" + asset.alarmCount + " 条告警，点击选中资产，右键查看资产操作");
      }
      button.setAttribute("aria-pressed", "false");
      button.title = asset.name + " · " + asset.type;
      button.innerHTML = router
        ? '<img src="' + BACKBONE_ROUTER_IMAGE + '" alt="" aria-hidden="true"><span class="topology-router-node__code">' + escapeHtml(asset.plane) + '</span><span class="topology-asset-hotspot__label">' + escapeHtml(asset.name) + "</span>"
        : window.SiteTopology.icon(asset);
      assetLayer.appendChild(button);
      if (asset.alarmCount) {
        const badge = document.createElement("button");
        badge.type = "button";
        badge.className = "network-alarm-button";
        badge.dataset.topologyAssetAlarms = asset.id;
        badge.textContent = asset.alarmCount;
        const label = asset.name + "，" + asset.alarmCount + " 条安全告警，查看资产画像安全告警";
        badge.setAttribute("aria-label", label);
        badge.title = label;
        badge.hidden = true;
        assetLayer.appendChild(badge);
      }
    });
  }

  function getCurrentTopologyAssets() {
    return Array.from(deviceRegistry.values()).sort(function (left, right) {
      return (left.sampleOrdinal || 0) - (right.sampleOrdinal || 0) || left.id.localeCompare(right.id, "zh-CN");
    });
  }

  function isTopologyAssetVisible(asset) {
    return topologyFilterState.nodeStates.has(asset.topologyNodeState) && topologyFilterState.scopes.has(asset.topologyFilterScope);
  }

  function getFilteredTopologyAssets() {
    return getCurrentTopologyAssets().filter(isTopologyAssetVisible);
  }

  function createTopologyConnectionRows(assets) {
    const byId = new Map(assets.map(asset => [asset.id, asset]));
    return getTopologyLinks(activeSite).filter(edge => byId.has(edge.sourceId) && byId.has(edge.targetId)).map(edge => {
      const source = byId.get(edge.sourceId), target = byId.get(edge.targetId);
      return { id: edge.id, kind: edge.kind, sourceName: source.name, destinationName: target.name,
        sourceIp: source.networkInfo.managementIp, destinationIp: target.networkInfo.managementIp };
    });
  }

  function renderTopologyFilterResults() {
    const host = document.querySelector("[data-topology-filter-results]");
    if (!host || activeTopologyMode !== "site") return;
    const allAssets = getCurrentTopologyAssets();
    const visibleAssets = getFilteredTopologyAssets();
    const rows = topologyFilterMode === "connections" ? createTopologyConnectionRows(visibleAssets) : visibleAssets;
    const totalPages = Math.max(1, Math.ceil(rows.length / topologyFilterPageSize));
    topologyFilterPage = Math.min(Math.max(1, topologyFilterPage), totalPages);
    const pageStart = (topologyFilterPage - 1) * topologyFilterPageSize;
    const pageRows = rows.slice(pageStart, pageStart + topologyFilterPageSize);
    const tableHead = topologyFilterMode === "connections"
      ? "<tr><th scope=\"col\">A资产</th><th scope=\"col\">B资产</th><th scope=\"col\">源 IP</th><th scope=\"col\">目的 IP</th><th scope=\"col\">连接类型</th></tr>"
      : "<tr><th scope=\"col\">名称</th><th scope=\"col\">IP</th><th scope=\"col\">操作</th></tr>";
    let tableBody = "";
    if (!pageRows.length) {
      tableBody = '<tr class="topology-filter-table__empty"><td colspan="' + (topologyFilterMode === "connections" ? 5 : 3) + '">' +
        (topologyFilterMode === "connections" ? "暂无连接数据" : "暂无节点数据") + "</td></tr>";
    } else if (topologyFilterMode === "connections") {
      tableBody = pageRows.map(function (row) {
        return "<tr><td>" + escapeHtml(row.sourceName) + "</td><td>" + escapeHtml(row.destinationName) + "</td><td>" +
          escapeHtml(row.sourceIp) + "</td><td>" + escapeHtml(row.destinationIp) + "</td><td>" + (row.kind === "monitor" ? "旁路监测" : "网络连接") + "</td></tr>";
      }).join("");
    } else {
      tableBody = pageRows.map(function (asset) {
        return '<tr><td><span class="topology-filter-node-name"><strong>' + escapeHtml(asset.name) + "</strong><small>" +
          escapeHtml(TOPOLOGY_NODE_STATE_LABELS[asset.topologyNodeState]) + " · " + escapeHtml(TOPOLOGY_SCOPE_LABELS[asset.topologyFilterScope]) +
          "</small></span></td><td>" + escapeHtml(asset.networkInfo.managementIp) + '</td><td><button type="button" data-filter-locate-device="' +
          escapeHtml(asset.id) + '">定位</button></td></tr>';
      }).join("");
    }
    const pageSizeOptions = [10, 20, 50].map(function (size) {
      return '<option value="' + size + '"' + (size === topologyFilterPageSize ? " selected" : "") + ">" + size + " 条/页</option>";
    }).join("");
    host.innerHTML =
      '<div class="topology-filter-results__summary"><span>当前显示 <strong>' + visibleAssets.length + "</strong> / " + allAssets.length +
        " 台资产</span><span>" + (topologyFilterMode === "connections" ? "连接数据" : "节点数据") + "</span></div>" +
      '<div class="topology-filter-table-wrap"><table class="topology-filter-table topology-filter-table--' + topologyFilterMode + '"><thead>' + tableHead + "</thead><tbody>" + tableBody + "</tbody></table></div>" +
      '<div class="topology-filter-pagination"><span>总共 <strong>' + rows.length + '</strong> 条数据</span>' +
        '<button type="button" data-filter-page="previous" aria-label="上一页"' + (topologyFilterPage === 1 ? " disabled" : "") + ">‹</button>" +
        '<strong class="topology-filter-pagination__current">' + topologyFilterPage + "</strong>" +
        '<button type="button" data-filter-page="next" aria-label="下一页"' + (topologyFilterPage === totalPages ? " disabled" : "") + ">›</button>" +
        '<select data-filter-page-size aria-label="每页数据条数">' + pageSizeOptions + "</select>" +
        '<label>跳至 <input type="number" min="1" max="' + totalPages + '" value="' + topologyFilterPage + '" data-filter-page-jump aria-label="跳转页码"> 页</label>' +
      "</div>";
  }

  function syncTopologyFilterControls() {
    document.querySelectorAll("[data-topology-state-filter]").forEach(function (input) {
      input.checked = topologyFilterState.nodeStates.has(input.value);
    });
    document.querySelectorAll("[data-topology-scope-filter]").forEach(function (input) {
      input.checked = topologyFilterState.scopes.has(input.value);
    });
    const highlightInput = document.querySelector("[data-topology-highlight-links]");
    if (highlightInput) highlightInput.checked = topologyFilterState.highlightManualLinks;
    document.querySelectorAll("[data-topology-filter-tab]").forEach(function (button) {
      const selected = button.dataset.topologyFilterTab === topologyFilterMode;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", selected ? "true" : "false");
    });
  }

  function applyTopologyFilter() {
    const canvas = document.querySelector("[data-topology-canvas]");
    const filterButton = document.querySelector("[data-topology-filter-open]");
    const siteMode = activeTopologyMode === "site";
    if (filterButton) filterButton.hidden = !siteMode;
    if (!canvas) return;
    canvas.classList.toggle("is-manual-links-highlighted", siteMode && topologyFilterState.highlightManualLinks);
    if (!siteMode) { window.NetworkTopology.filter(new Set(getCurrentTopologyAssets().map(asset => asset.id)), false); return; }

    let visibleCount = 0;
    let selectedDeviceWasFiltered = false;
    document.querySelectorAll("[data-topology-asset-layer] [data-device-id]").forEach(function (button) {
      const asset = deviceRegistry.get(button.dataset.deviceId);
      const visible = asset ? isTopologyAssetVisible(asset) : true;
      button.classList.toggle("is-filtered-out", !visible);
      button.disabled = !visible;
      button.tabIndex = visible ? 0 : -1;
      button.setAttribute("aria-hidden", visible ? "false" : "true");
      if (visible) visibleCount += 1;
      if (!visible && button.dataset.deviceId === activeDeviceId) selectedDeviceWasFiltered = true;
    });
    document.querySelectorAll("[data-site-node-visual]").forEach(node => {
      const asset = deviceRegistry.get(node.dataset.siteNodeVisual);
      node.classList.toggle("is-filtered-out", !asset || !isTopologyAssetVisible(asset));
    });
    document.querySelectorAll("[data-site-link-id]").forEach(edge => {
      const source = deviceRegistry.get(edge.dataset.sourceId), target = deviceRegistry.get(edge.dataset.targetId);
      edge.classList.toggle("is-filtered-out", !source || !target || !isTopologyAssetVisible(source) || !isTopologyAssetVisible(target));
    });
    document.querySelectorAll("[data-wan-link]").forEach(path => {
      const asset = deviceRegistry.get(activeSite.id + "-asset-" + path.dataset.wanLink);
      path.style.display = asset && isTopologyAssetVisible(asset) ? "" : "none";
    });
    if (selectedDeviceWasFiltered) {
      activeDeviceId = "";
    }
    window.NetworkTopology.filter(new Set(getCurrentTopologyAssets().filter(isTopologyAssetVisible).map(asset => asset.id)), topologyFilterState.highlightManualLinks);
    if (filterButton) {
      const total = getCurrentTopologyAssets().length;
      const label = "数据过滤：当前显示 " + visibleCount + " / " + total + " 台资产";
      filterButton.title = label;
      filterButton.setAttribute("aria-label", label);
    }
    const drawer = document.querySelector("[data-topology-filter-drawer]");
    if (drawer && !drawer.hidden) renderTopologyFilterResults();
  }

  function openTopologyFilter(trigger) {
    const drawer = document.querySelector("[data-topology-filter-drawer]");
    const context = document.querySelector("[data-topology-filter-context]");
    const filterButton = document.querySelector("[data-topology-filter-open]");
    if (!drawer || activeTopologyMode !== "site") return;
    if (drawer.hidden) topologyFilterReturnTarget = trigger || document.activeElement;
    topologyFilterPage = 1;
    if (context) context.textContent = getSiteLabel(activeSite) + " · 网络拓扑";
    syncTopologyFilterControls();
    renderTopologyFilterResults();
    closeTopologyContextMenu();
    drawer.hidden = false;
    if (filterButton) filterButton.setAttribute("aria-expanded", "true");
    const closeButton = drawer.querySelector('[data-topology-filter-close="button"]');
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeTopologyFilter(restoreFocus) {
    const drawer = document.querySelector("[data-topology-filter-drawer]");
    const filterButton = document.querySelector("[data-topology-filter-open]");
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    if (filterButton) filterButton.setAttribute("aria-expanded", "false");
    if (restoreFocus !== false && topologyFilterReturnTarget && topologyFilterReturnTarget.isConnected) {
      topologyFilterReturnTarget.focus({ preventScroll: true });
    }
    topologyFilterReturnTarget = null;
  }

  function closeTopologyContextMenu(restoreFocus) {
    const menu = document.querySelector("[data-topology-context-menu]");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (restoreFocus === true && topologyContextReturnTarget && topologyContextReturnTarget.isConnected) topologyContextReturnTarget.focus({ preventScroll: true });
    topologyContextReturnTarget = null;
  }

  function closeAssetContextMenu(restoreFocus) {
    const menu = document.querySelector("[data-asset-context-menu]");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menu.innerHTML = "";
    if (restoreFocus === true && assetContextReturnTarget && assetContextReturnTarget.isConnected) {
      assetContextReturnTarget.focus({ preventScroll: true });
    }
    assetContextDeviceId = "";
    assetContextReturnTarget = null;
  }

  function getAssetContextActions(device) {
    const commonActions = [
      { key: "portrait", label: "资产画像" },
      { key: "mapping", label: "资产测绘" },
      { key: "security-evaluation", label: "安全评估" },
      { key: "node-info", label: "节点信息" },
      { key: "node-confirm", label: "节点确认" }
    ];
    if (device.type === "交换机" || (device.assetModel && device.assetModel.key === "router")) return commonActions;
    return [
      { key: "register", label: "资产注册" },
      { key: "merge", label: "资产合并" }
    ].concat(commonActions);
  }

  function openAssetContextMenu(event, assetButton, viewport) {
    const menu = document.querySelector("[data-asset-context-menu]");
    const device = deviceRegistry.get(assetButton.dataset.deviceId);
    if (!menu || !device || !["site", "backbone"].includes(activeTopologyMode)) return;
    event.preventDefault();
    closeTopologyContextMenu();
    closeAssetContextMenu(false);
    updateSelectedDevice(device.id);
    assetContextDeviceId = device.id;
    assetContextReturnTarget = assetButton;
    menu.setAttribute("aria-label", device.name + "资产操作菜单");
    menu.classList.toggle("is-backbone-menu", activeTopologyMode === "backbone");
    menu.innerHTML = getAssetContextActions(device).map(function (action) {
      return '<button type="button" role="menuitem" tabindex="-1" data-asset-menu-action="' + escapeHtml(action.key) + '">' + escapeHtml(action.label) + '</button>';
    }).join("");
    menu.hidden = false;

    const bounds = viewport.getBoundingClientRect();
    const scaleX = bounds.width ? viewport.clientWidth / bounds.width : 1;
    const scaleY = bounds.height ? viewport.clientHeight / bounds.height : 1;
    const rawLeft = (event.clientX - bounds.left) * scaleX;
    const rawTop = (event.clientY - bounds.top) * scaleY;
    const left = Math.max(8, Math.min(rawLeft, viewport.clientWidth - menu.offsetWidth - 8));
    const top = Math.max(8, Math.min(rawTop, viewport.clientHeight - menu.offsetHeight - 8));
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    const firstItem = menu.querySelector("button");
    if (firstItem) firstItem.focus({ preventScroll: true });
  }

  function triggerAssetMenuAction(button) {
    const device = deviceRegistry.get(assetContextDeviceId);
    const returnTarget = assetContextReturnTarget;
    if (!device) {
      closeAssetContextMenu(false);
      return;
    }
    const action = button.dataset.assetMenuAction;
    const label = button.textContent.trim();
    closeAssetContextMenu(false);
    if (action === "portrait") {
      openAssetPortrait(device, "overview", returnTarget);
      return;
    }
    if (action === "security-evaluation") {
      openAssetPortrait(device, "vulnerability", returnTarget);
      return;
    }
    if (device.domain === "backbone" && ["mapping", "node-info", "node-confirm"].includes(action)) {
      backboneOperations.assetAction(action, device, returnTarget);
      return;
    }
    if (action === "node-info") {
      updateSelectedDevice(device.id);
      window.PlatformContentLayers.showDetail(device.name + " · 节点信息", renderDeviceInformation(device), returnTarget);
      return;
    }
    showToast("“" + label + "”暂不可用。");
  }

  function openTopologyContextMenu(event, viewport) {
    const menu = document.querySelector("[data-topology-context-menu]");
    if (!menu || !["site", "backbone"].includes(activeTopologyMode)) return;
    event.preventDefault();
    closeAssetContextMenu(false);
    topologyContextReturnTarget = viewport;
    menu.classList.toggle("is-backbone-menu", activeTopologyMode === "backbone");
    menu.querySelector('[data-topology-menu-action="spatial-profile"]').hidden = activeTopologyMode === "backbone";
    menu.querySelectorAll("button").forEach(function (button) { button.tabIndex = -1; });
    const bounds = viewport.getBoundingClientRect();
    const scaleX = bounds.width ? viewport.clientWidth / bounds.width : 1;
    const scaleY = bounds.height ? viewport.clientHeight / bounds.height : 1;
    menu.hidden = false;
    const rawLeft = (event.clientX - bounds.left) * scaleX;
    const rawTop = (event.clientY - bounds.top) * scaleY;
    const left = Math.max(8, Math.min(rawLeft, viewport.clientWidth - menu.offsetWidth - 8));
    const top = Math.max(8, Math.min(rawTop, viewport.clientHeight - menu.offsetHeight - 8));
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    const firstItem = menu.querySelector("button");
    if (firstItem) firstItem.focus({ preventScroll: true });
  }

  function triggerTopologyMenuAction(button) {
    const label = button.textContent.trim();
    const returnTarget = topologyContextReturnTarget;
    closeTopologyContextMenu(true);
    if (button.dataset.topologyMenuAction === "global-view") {
      resetTopologyTransform();
      showToast("拓扑已恢复为全局显示。");
    } else if (button.dataset.topologyMenuAction === "spatial-profile") {
      openSpacePortrait();
    } else if (activeTopologyMode === "backbone") {
      backboneOperations.topologyAction(button.dataset.topologyMenuAction, returnTarget);
    } else {
      showToast("“" + label + "”暂不可用。");
    }
  }

  function getActiveTopology() {
    return activeTopologyMode === "backbone" ? backboneTopology : activeSite;
  }

  function renderLegacyDeviceInspector(device) {
    return '<div class="device-summary">' +
        '<span class="device-summary__icon" aria-hidden="true">' + escapeHtml(device.icon) + '</span>' +
        '<span class="device-summary__copy"><strong>' + escapeHtml(device.name) + '</strong><span>' + escapeHtml(device.status) + (device.alarmCount ? " · " + device.alarmCount + " 条关联告警" : "") + '</span></span>' +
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
        '<span class="asset-config-entry__note">查看该资产的参数配置；编辑和保存需具备相应操作权限。</span>' +
        '<button class="button-primary" type="button" data-open-asset-config>进入参数配置</button>' +
      '</section>';
  }

  function renderAssetInspectorItems(items) {
    if (!items.length) return '<p class="asset-inspector-section__empty">无</p>';
    return '<dl class="device-facts device-facts--asset-model">' + items.map(function (item) {
      const value = item.view
        ? '<a class="asset-model-link" href="#asset-' + escapeHtml(item.view) + '" data-open-asset-view="' + escapeHtml(item.view) + '">' + escapeHtml(item.text) + '<span aria-hidden="true"> →</span></a>'
        : escapeHtml(item.value);
      return '<div><dt>' + escapeHtml(item.label) + '</dt><dd>' + value + '</dd></div>';
    }).join("") + '</dl>';
  }

  function renderAssetInspectorSection(title, items) {
    return '<section class="asset-inspector-section">' +
      '<h4 class="asset-inspector-section__title">' + escapeHtml(title) + '</h4>' +
      renderAssetInspectorItems(items) +
    '</section>';
  }

  function renderDeviceInformation(device) {
    if (device && device.domain === "backbone") {
      return backboneOperations.renderInspector(device);
    }
    if (!device) return "";
    if (device.isGatewayElement || !device.assetModel) {
      return renderLegacyDeviceInspector(device);
    }

    return (
      '<div class="device-summary">' +
        '<span class="device-summary__icon" aria-hidden="true">' + escapeHtml(device.icon) + '</span>' +
        '<span class="device-summary__copy"><strong>' + escapeHtml(device.name) + '</strong><span>' + escapeHtml(device.status) + (device.alarmCount ? " · " + device.alarmCount + " 条关联告警" : "") + '</span><small>' + escapeHtml(device.assetModel.sourceModel) + '</small></span>' +
      '</div>' +
      '<p class="asset-model-sample-note">字段结构依据空间资产模型规范，采集来源与时间以资产记录为准。</p>' +
      renderAssetInspectorSection("管理信息", device.assetModel.managementSummary) +
      renderAssetInspectorSection("资产信息", device.assetModel.assetSummary) +
      renderAssetInspectorSection("配置信息", device.assetModel.configurationSummary));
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
    window.NetworkTopology.select(deviceId);
  }

  function updateDomainSelection(domainKey, selectDefaultDevice) {
    if (activeTopologyMode === "backbone") {
      activeDomain = "backbone";
      return;
    }
    if (!getDomainKeys(activeSite).includes(domainKey)) return;
    activeDomain = domainKey;
    window.NetworkTopology.setDomain(domainKey);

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
    clearIssueFocus();
    const canvas = document.querySelector("[data-topology-canvas]");
    const siteLayer = document.querySelector("[data-site-topology-layer]");
    const siteTools = document.querySelector("[data-site-topology-tools]");
    const domainLayer = document.querySelector("[data-topology-domain-layer]");
    const encryptionLane = document.querySelector("[data-topology-encryption-lane]");
    const domainTabs = document.querySelector("[data-domain-tabs]");
    if (!canvas) return;
    deviceRegistry = new Map();
    const isBackbone = topology.siteType === "backbone";
    canvas.className = "topology-canvas" + (isBackbone ? " is-backbone" : " is-editable-site");
    if (siteTools) siteTools.hidden = true;

    if (isBackbone) {
      window.SiteTopology.clear();
      if (siteLayer) { siteLayer.hidden = true; siteLayer.innerHTML = ""; }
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
      if (domainTabs) { domainTabs.hidden = true; domainTabs.innerHTML = ""; }
      if (domainLayer) domainLayer.hidden = false;
      if (encryptionLane) encryptionLane.hidden = false;
      clearBackboneTopology();
      renderTopologyDomains(topology);
      renderTopologyAssets(topology);
    }
    activeDeviceId = "";
    document.querySelectorAll("[data-device-id]").forEach(function (element) {
      element.classList.remove("is-selected");
      element.setAttribute("aria-pressed", "false");
    });
    topologyFilterPage = 1;
    window.NetworkTopology.draw(topology, getCurrentTopologyAssets(), getTopologyLinks(topology));
    applyTopologyFilter();
  }

  function setDetailMetric(metricKey, label, value, unit) {
    const labelElement = document.querySelector('[data-detail-metric-label="' + metricKey + '"]');
    const unitElement = document.querySelector('[data-detail-metric-unit="' + metricKey + '"]');
    const valueSelectors = {
      total: "[data-detail-device-total]",
      secondary: "[data-detail-domain-total]",
      tertiary: "[data-detail-encryption-total]",
      issues: "[data-detail-issue-total]",
      gateways: "[data-detail-gateway-total]",
      routers: "[data-detail-router-total]"
    };
    const valueElement = document.querySelector(valueSelectors[metricKey]);
    if (labelElement) labelElement.textContent = label;
    if (valueElement) valueElement.textContent = value;
    if (unitElement) unitElement.textContent = unit;
  }

  function updateDetailHeader(topology) {
    const contextTitle = document.querySelector("[data-detail-context-title]");
    const detailStatus = document.querySelector("[data-detail-status]");

    document.querySelectorAll('.primary-dropdown__item[href]').forEach(function (link) {
      if (!/\/(baseline-security|operation-security|network-attack)\//.test(link.pathname)) return;
      const url = new URL(link.href);
      if (/\/(baseline-security|operation-security)\//.test(url.pathname) || topology.siteType === "backbone") url.searchParams.delete("site");
      else url.searchParams.set("site", topology.id);
      link.href = url.href;
    });

    const isBackbone = topology.siteType === "backbone";
    const footer = document.querySelector(".actual-topology-card__footer");
    if (footer) {
      footer.classList.toggle("is-backbone", isBackbone);
      footer.querySelectorAll("[data-detail-metric]").forEach(function (metric) {
        metric.hidden = isBackbone && metric.dataset.detailMetric !== "total";
      });
    }
    if (isBackbone) {
      if (contextTitle) contextTitle.textContent = "传输网管网路由拓扑";
      const issueCount = topology.issues.length;
      if (detailStatus) {
        detailStatus.textContent = issueCount ? issueCount + " 项不合规" : "未发现不合规";
        detailStatus.className = "status-tag " + (issueCount ? "status-tag--danger" : "status-tag--success");
      }
      setDetailMetric("total", "路由器资产总数", getBackboneAssets().length, " 台");
      return;
    }

    const title = getSiteLabel(topology) + "网络拓扑";
    const issueCount = topology.issues.length;
    if (contextTitle) contextTitle.textContent = title;
    if (detailStatus) {
      detailStatus.textContent = issueCount ? issueCount + " 项不合规" : "未发现不合规";
      detailStatus.className = "status-tag " + (issueCount ? "status-tag--danger" : "status-tag--success");
    }

    const assets = getTopologyAssets(topology);
    const countTypes = types => assets.filter(asset => types.includes(asset.type)).length;
    setDetailMetric("total", "资产总数", assets.length, " 台");
    setDetailMetric("secondary", "主机资产", countTypes(["网管终端", "网管服务器", "服务器"]), " 台");
    setDetailMetric("tertiary", "交换机资产", countTypes(["交换机"]), " 台");
    setDetailMetric("routers", "路由器资产", assets.filter(asset => asset.category === "路由器").length, " 台");
    setDetailMetric("issues", "安防资产", countTypes(["防火墙", "IDS", "堡垒机", "纵向加密装置"]), " 台");
    setDetailMetric("gateways", "网关网元资产", countTypes(["网关网元"]), " 台");
  }

  function applyTopologyTransform() {
    if (window.NetworkTopology.getGraph()) { window.NetworkTopology.setView({ scale: topologyScale, panX: topologyPanX, panY: topologyPanY }); return; }
    const transform = document.querySelector("[data-topology-transform]");
    const scaleLabel = document.querySelector("[data-topology-scale]");
    if (transform) {
      transform.style.transform = "translate(" + topologyPanX + "px, " + topologyPanY + "px) scale(" + topologyScale + ")";
    }
    if (scaleLabel) scaleLabel.textContent = Math.round(topologyScale * 100) + "%";
  }

  function resetTopologyTransform() {
    if (window.NetworkTopology.getGraph()) { window.NetworkTopology.fit(); return; }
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
    const isCity = topology.siteType === "city";
    if (inspector) inspector.classList.toggle("detail-inspector--city", isCity);
  }

  function renderAssetModelFields(fields) {
    return '<dl class="asset-model-fields">' + fields.map(function (field) {
      return '<div class="asset-model-field">' +
        '<dt><span>' + escapeHtml(field.label) + '</span><code>' + escapeHtml(field.code) + '</code></dt>' +
        '<dd>' + escapeHtml(field.value) + '</dd>' +
      '</div>';
    }).join("") + '</dl>';
  }

  function renderAssetModelTable(columns, rows, emptyText) {
    if (!rows.length) {
      return '<div class="asset-model-table-empty">' + escapeHtml(emptyText) + '</div>';
    }
    return '<div class="asset-model-table-wrap"><table class="asset-model-table">' +
      '<thead><tr>' + columns.map(function (column) {
        return '<th scope="col"><span>' + escapeHtml(column.label) + '</span><code>' + escapeHtml(column.code) + '</code></th>';
      }).join("") + '</tr></thead>' +
      '<tbody>' + rows.map(function (row) {
        return '<tr>' + columns.map(function (column) {
          return '<td>' + escapeHtml(row[column.key] === undefined ? "—" : row[column.key]) + '</td>';
        }).join("") + '</tr>';
      }).join("") + '</tbody>' +
    '</table></div>';
  }

  function renderAssetDetailContent(device) {
    const model = device.assetModel;
    const sections = model.detailSections.map(function (section) {
      return '<section class="asset-model-card">' +
        '<header class="asset-model-card__header"><h3>' + escapeHtml(section.title) + '</h3><code>' + escapeHtml(section.model) + '</code></header>' +
        renderAssetModelFields(section.fields) +
      '</section>';
    }).join("");
    const physicalPortSection = model.physicalPortRows.length
      ? '<section class="asset-model-card asset-model-card--wide">' +
          '<header class="asset-model-card__header"><h3>物理网口</h3><code>VEAD_ETHERNET / ETHERNET</code></header>' +
          renderAssetModelTable([
            { key: "ethernetId", label: "物理网口标识", code: "ETH_ID" },
            { key: "name", label: "名称", code: "NAME" },
            { key: "type", label: "类型", code: "ETHERNET_TYPE" },
            { key: "mac", label: "MAC地址", code: "MAC" },
            { key: "speed", label: "速率", code: "SPEED" },
            { key: "workMode", label: "工作模式", code: "WORK_MODE" },
            { key: "connection", label: "连接状态", code: "CONNECTION_STATUS" },
            { key: "netType", label: "网络位置类型", code: "NET_TYPE" },
            { key: "updated", label: "数据更新时间", code: "DATA_UPDATE_TIME" },
            { key: "source", label: "数据来源", code: "DATA_SOURCE" }
          ], model.physicalPortRows, "暂无物理网口记录") +
        '</section>'
      : "";
    return '<div class="asset-model-notice"><strong>数据说明</strong><span>字段名称和模型标识依据空间资产模型规范，采集来源与时间以资产记录为准。</span></div>' +
      '<div class="asset-model-card-grid">' + sections + physicalPortSection + '</div>';
  }

  function getAssetTableView(viewKey, model) {
    if (viewKey === "route") {
      return {
        title: "路由配置",
        model: "网络路由（ROUTE）",
        description: "展示该资产最近一次采集到的网络路由模型字段。",
        rows: model.routeRows,
        emptyText: "当前资产模型不提供路由配置记录。",
        columns: [
          { key: "routeId", label: "路由标识", code: "ROUTE_ID" },
          { key: "interfaceId", label: "接口标识", code: "INTERFACE_ID" },
          { key: "destination", label: "目标网络", code: "DEST_NETWORK" },
          { key: "mask", label: "目标掩码", code: "DEST_MASK" },
          { key: "nextHop", label: "下一跳地址", code: "NEXT_HOP_ADDRESS" },
          { key: "type", label: "类型", code: "TYPE" },
          { key: "metric", label: "度量值", code: "METRIC" },
          { key: "protocol", label: "路由协议类型", code: "ROUTE_PROTOCOL_TYPE" },
          { key: "created", label: "数据生成时间", code: "DATA_CREATE_TIME" },
          { key: "updated", label: "数据更新时间", code: "DATA_UPDATE_TIME" },
          { key: "source", label: "数据来源", code: "DATA_SOURCE" }
        ]
      };
    }
    if (viewKey === "acl") {
      return {
        title: "访问控制策略",
        model: "网络访问控制策略（ACCESS_CONTROL_LIST）",
        description: "按规范字段展示源、目的、协议、端口、方向和动作等策略信息。",
        rows: model.aclRows,
        emptyText: "当前资产模型不提供访问控制策略记录。",
        columns: [
          { key: "aclId", label: "策略标识", code: "ACCESS_CONTROL_LIST_ID" },
          { key: "interfaceId", label: "接口标识", code: "INTERFACE_ID" },
          { key: "sequence", label: "策略编号", code: "SEQUENCE_NUMBER" },
          { key: "type", label: "策略类型", code: "TYPE" },
          { key: "sourceIp", label: "源IP", code: "SOURCE_BEGIN_IP / SOURCE_END_IP" },
          { key: "destinationIp", label: "目的IP", code: "DEST_BEGIN_IP / DEST_END_IP" },
          { key: "protocol", label: "协议", code: "PROTOCOL" },
          { key: "sourcePort", label: "源端口范围", code: "SOURCE_PORT" },
          { key: "destinationPort", label: "目的端口范围", code: "DEST_PORT" },
          { key: "direction", label: "传输方向", code: "DIRECTION" },
          { key: "action", label: "动作", code: "ACTION" },
          { key: "description", label: "描述", code: "DESCRIPTION" },
          { key: "enabled", label: "启用状态", code: "ENABLE_STATUS" },
          { key: "effective", label: "生效时间段", code: "EFFECTIVE_TIME" },
          { key: "policy", label: "原始策略", code: "POLICY" },
          { key: "updated", label: "数据更新时间", code: "DATA_UPDATE_TIME" },
          { key: "source", label: "数据来源", code: "DATA_SOURCE" }
        ]
      };
    }
    return {
      title: "VLAN配置",
      model: "虚拟局域网（VLAN）",
      description: "展示交换机资产关联的 VLAN 模型字段。",
      rows: model.vlanRows,
      emptyText: "当前资产模型不提供 VLAN 配置记录。",
      columns: [
        { key: "vlanId", label: "VLAN标识", code: "VLAN_ID" },
        { key: "type", label: "类型", code: "VLAN_TYPE" },
        { key: "ip", label: "IP地址", code: "IP" },
        { key: "mask", label: "掩码", code: "MASK" },
        { key: "description", label: "描述", code: "DESCRIPTION" },
        { key: "interfaces", label: "接口列表", code: "NET_IF_LIST" },
        { key: "created", label: "数据生成时间", code: "DATA_CREATE_TIME" },
        { key: "updated", label: "数据更新时间", code: "DATA_UPDATE_TIME" },
        { key: "source", label: "数据来源", code: "DATA_SOURCE" }
      ]
    };
  }

  function renderAssetTableContent(viewKey, device) {
    const view = getAssetTableView(viewKey, device.assetModel);
    return '<section class="asset-model-table-card">' +
      '<header class="asset-model-table-card__header"><div><h3>' + escapeHtml(view.title) + '</h3><p>' + escapeHtml(view.description) + '</p></div><code>' + escapeHtml(view.model) + '</code></header>' +
      renderAssetModelTable(view.columns, view.rows, view.emptyText) +
    '</section>';
  }

  function renderAssetDrilldown(device, viewKey) {
    const model = device.assetModel;
    const view = model.views.find(function (item) { return item.key === viewKey; }) || model.views[0];
    const title = document.querySelector("[data-asset-view-title]");
    const context = document.querySelector("[data-asset-view-context]");
    const status = document.querySelector("[data-asset-view-status]");
    const summary = document.querySelector("[data-asset-view-summary]");
    const navigation = document.querySelector("[data-asset-view-navigation]");
    const content = document.querySelector("[data-asset-view-content]");
    if (!title || !context || !status || !summary || !navigation || !content) return;

    title.textContent = view.label + " · " + device.name;
    context.textContent = device.site + " / " + getDomainLabel(device.domain) + " / " + device.name;
    status.textContent = "在线";
    summary.innerHTML =
      '<div class="asset-drilldown-identity"><span class="device-summary__icon" aria-hidden="true">' + escapeHtml(device.icon) + '</span><div><strong>' + escapeHtml(device.shortName || device.name) + '</strong><span>' + escapeHtml(model.standardType || device.type) + '</span></div></div>' +
      '<dl class="asset-drilldown-facts">' +
        '<div><dt>资产标识</dt><dd>' + escapeHtml(device.deviceInfo.assetId) + '</dd></div>' +
        '<div><dt>标准类型</dt><dd>' + escapeHtml(model.typeCode + " · " + model.standardType) + '</dd></div>' +
        '<div><dt>厂商 / 型号</dt><dd>' + escapeHtml(device.deviceInfo.vendor + " / " + device.deviceInfo.model) + '</dd></div>' +
        '<div><dt>管理 IP</dt><dd>' + escapeHtml(device.networkInfo.managementIp) + '</dd></div>' +
        '<div><dt>所属位置</dt><dd>' + escapeHtml(device.site + " · " + getDomainLabel(device.domain)) + '</dd></div>' +
        '<div><dt>数据更新时间</dt><dd>' + escapeHtml(model.sample?.updated || "未取得") + '</dd></div>' +
      '</dl>';
    navigation.innerHTML = model.views.map(function (item) {
      return '<a href="#asset-' + escapeHtml(item.key) + '" class="asset-drilldown-nav__link' + (item.key === view.key ? " is-active" : "") + '" data-open-asset-view="' + escapeHtml(item.key) + '"' + (item.key === view.key ? ' aria-current="page"' : "") + '>' + escapeHtml(item.label) + '<span aria-hidden="true">→</span></a>';
    }).join("");
    content.innerHTML = view.key === "detail" ? renderAssetDetailContent(device) : renderAssetTableContent(view.key, device);
  }

  function openAssetDrilldown(viewKey, trigger) {
    const device = deviceRegistry.get(activeDeviceId);
    const topologyDetail = document.querySelector("[data-topology-detail-view]");
    const assetView = document.querySelector("[data-asset-drilldown-view]");
    if (!device || device.isGatewayElement || !device.assetModel || !assetView || !topologyDetail) return;
    const supportsView = device.assetModel.views.some(function (item) { return item.key === viewKey; });
    if (!supportsView) return;
    if (assetView.hidden) assetViewReturnTarget = trigger || document.activeElement;
    renderAssetDrilldown(device, viewKey);
    assetView.hidden = false;
    const closeButton = assetView.querySelector("button[data-back-topology]");
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeAssetDrilldown() {
    const assetView = document.querySelector("[data-asset-drilldown-view]");
    if (!assetView || assetView.hidden) return;
    assetView.hidden = true;
    if (assetViewReturnTarget && assetViewReturnTarget.isConnected) assetViewReturnTarget.focus({ preventScroll: true });
    assetViewReturnTarget = null;
  }

  function getPortraitAssetModel(device) {
    if (device.assetModel) return device.assetModel;
    const portraitDevice = Object.assign({}, device, {
      deviceInfo: Object.assign({}, device.deviceInfo),
      networkInfo: Object.assign({}, device.networkInfo),
      configProfile: (device.configProfile || []).map(function (item) { return Object.assign({}, item); })
    });
    return createAssetModel(portraitDevice, getAssetModelMeta(portraitDevice));
  }

  function findAssetModelField(model, code, fallback) {
    const fields = model.detailSections.reduce(function (allFields, section) {
      return allFields.concat(section.fields);
    }, []);
    const field = fields.find(function (item) { return item.code === code; });
    return field ? field.value : fallback;
  }

  function getPortraitDeviceAlerts(device) {
    if (window.PortraitGatewayData.isGateway(device)) return getGatewayAlarmSource(device).list();
    return window.PlatformProvinceAlarms.list({ assetId: device.id });
  }

  function getGatewayPortraitData(device) {
    return window.PortraitGatewayData.get(Object.assign({}, device, { assetModel:getPortraitAssetModel(device) }));
  }

  function getGatewayAlarmSource(device) {
    return {
      list: function () { return getGatewayPortraitData(device).alarms; }
    };
  }

  function getAssetPortraitAlarmSource(device) {
    return window.PortraitGatewayData.isGateway(device) && gatewayPortraitAlarmTab === "transmission" ?
      getGatewayAlarmSource(device) : window.PlatformProvinceAlarms;
  }

  function getAssetPortraitAlarmChartOptions(device) {
    const source = getAssetPortraitAlarmSource(device);
    const options = { getRecords:() => source.list({ assetId:device.id, siteId:device.siteId }) };
    if (window.PortraitGatewayData.isGateway(device) && gatewayPortraitAlarmTab === "transmission") {
      options.severities = ["紧急告警", "主要告警", "次要告警", "提示告警", "未确定告警", "清除告警"];
      options.summaryLevels = ["紧急告警", "主要告警"];
      options.levelColors = ["var(--color-error)", "var(--color-warning)", "var(--color-chart-purple)", "var(--color-chart-blue)", "var(--color-text-secondary)", "var(--color-success)"];
      options.statusMetrics = [
        { label:"未消除", count:rows => rows.filter(row => !row.clearedAt).length },
        { label:"已消除", count:rows => rows.filter(row => !!row.clearedAt).length }
      ];
    }
    return options;
  }

  function getAssetPortraitTabs(device) {
    return window.PortraitGatewayData.isGateway(device) ? GATEWAY_PORTRAIT_TABS : ASSET_PORTRAIT_TABS;
  }

  function getPortraitSeverity(alert) {
    if (alert.severityKey === "critical") return { key: "urgent", label: "紧急" };
    if (alert.severityKey === "major") return { key: "major", label: "重要" };
    if (alert.severityKey === "minor") return { key: "normal", label: "一般" };
    return { key: "notice", label: "告知" };
  }

  function renderAssetPortraitTabs(device) {
    const tabs = document.querySelector("[data-asset-portrait-tabs]");
    if (!tabs) return;
    tabs.innerHTML = getAssetPortraitTabs(device).map(function (tab) {
      const active = tab.key === activeAssetPortraitTab;
      const label = tab.label;
      return '<button type="button" role="tab" data-asset-portrait-tab="' + escapeHtml(tab.key) + '" aria-selected="' + (active ? "true" : "false") + '" class="' + (active ? "is-active" : "") + '">' + escapeHtml(label) + '</button>';
    }).join("");
  }

  function renderPortraitAssetGlyph(device) {
    const symbol = String(device.symbol || "").replace("city-icon-", "");
    const icon = window.SiteTopologyIconGeometry.icons[symbol];
    if (icon) return '<img src="assets/topology-icons/' + escapeHtml(icon.file.split("/").pop()) + '" alt="">';
    const type = String(device.type || "");
    let shape = '<path d="M13 18h38v27H13z"></path><path d="M20 25h24M20 32h24M20 39h14"></path><circle cx="45" cy="39" r="2"></circle>';
    if (type.indexOf("交换机") >= 0) {
      shape = '<rect x="8" y="20" width="48" height="24" rx="4"></rect><path d="M14 27h6v5h-6zm10 0h6v5h-6zm10 0h6v5h-6zm10 0h6v5h-6zM14 36h6v3h-6zm10 0h6v3h-6zm10 0h6v3h-6z"></path><circle cx="50" cy="38" r="2"></circle>';
    } else if (type.indexOf("终端") >= 0 || type.indexOf("主机") >= 0 || type.indexOf("工作站") >= 0) {
      shape = '<rect x="10" y="10" width="44" height="31" rx="4"></rect><path d="M18 18h28v15H18zM32 41v8M23 51h18"></path>';
    } else if (type.indexOf("防火墙") >= 0 || type.indexOf("安全") >= 0) {
      shape = '<path d="M32 7l20 8v14c0 13-8 22-20 28C20 51 12 42 12 29V15z"></path><path d="M19 22h26M19 29h26M19 36h26M27 22v7m10 0v7"></path>';
    } else if (type.indexOf("网关") >= 0) {
      shape = '<path d="M32 49V29M21 49h22M17 25a21 21 0 0 1 30 0M23 31a13 13 0 0 1 18 0"></path><circle cx="32" cy="21" r="4"></circle><rect x="14" y="49" width="36" height="7" rx="3"></rect>';
    } else if (type.indexOf("加密") >= 0) {
      shape = '<rect x="11" y="25" width="42" height="31" rx="5"></rect><path d="M21 25v-7a11 11 0 0 1 22 0v7M32 36v10"></path><circle cx="32" cy="35" r="3"></circle>';
    }
    return '<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">' + shape + '</svg>';
  }

  // Keep sidebar values tied to their own model section: VERSION also occurs on hardware and applications.
  function portraitSectionValue(model, sectionName, code) {
    const section = (model.detailSections || []).find(function (item) { return item.model === sectionName; });
    const field = section && section.fields.find(function (item) { return item.code === code; });
    return field && field.value != null && String(field.value).trim() ? String(field.value) : "未取得";
  }

  function renderAssetPortraitIdentity(device, model) {
    const overview = activeAssetPortraitTab === "overview";
    const gateway = window.PortraitGatewayData.isGateway(device);
    const facts = gateway ? [
      ["设备名称", device.shortName || device.name], ["管理 IP", device.networkInfo.managementIp],
      ["资产类型", "网关网元"], ["设备型号", device.deviceInfo.model], ["设备厂商", device.deviceInfo.vendor]
    ] : [
      ["设备名称", device.shortName || device.name],
      ["资产 IP", device.networkInfo.managementIp],
      ["资产类型", model.standardType || device.type],
      ["系统版本", portraitSectionValue(model, "HOST_SOFTWARE / SYSTEM_RUNTIME_STATUS", "VERSION")],
      ["系统架构", "未取得"]
    ];
    if (overview) facts.unshift(facts.splice(1, 1)[0]);
    const states = [["运行状态", portraitSectionValue(model, "ASSET_STATUS", "ONLINE_STATUS")], ["投运状态", portraitSectionValue(model, "MANAGEMENT", "STATUS")]];
    const stateMarkup = '<dl class="portrait-asset-state-list">' + states.map(function (item) {
      const known = ["在线", "在运"].includes(item[1]);
      return '<div><dt>' + item[0] + '</dt><dd class="' + (known ? 'is-online' : 'is-unknown') + '"><i aria-hidden="true"></i>' + escapeHtml(item[1]) + '</dd></div>';
    }).join("") + '</dl>';
    return '<section class="portrait-asset-profile' + (overview ? ' is-overview' : '') + '">' +
      '<div class="portrait-asset-profile__visual"><span class="asset-portrait-identity__icon" aria-hidden="true">' + renderPortraitAssetGlyph(device) + '</span>' + (overview ? stateMarkup : '') + '</div>' +
      '<dl class="portrait-asset-profile__facts">' + facts.map(function (item) {
        return '<div><dt>' + item[0] + '</dt><dd title="' + escapeHtml(item[1] || "未取得") + '">' + escapeHtml(item[1] || "未取得") + '</dd></div>';
      }).join("") + '</dl>' + (!overview ? stateMarkup : '') + '</section>';
  }

  function renderPortraitResource(label, value, icon) {
    const number = Number.parseFloat(value), known = Number.isFinite(number);
    const percent = known ? Math.max(0, Math.min(100, number)) : 0;
    return '<div class="portrait-resource-row"><svg viewBox="0 0 24 24" aria-hidden="true">' + icon + '</svg><span>' + label + '运行情况</span><span class="portrait-resource-track"' + (known ? ' role="meter" aria-label="' + label + '使用率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"' : '') + '><i style="width:' + percent + '%"></i></span><strong>' + escapeHtml(known ? value : "未取得") + '</strong></div>';
  }

  function renderAssetPortraitSidebar(device, model) {
    const sidebar = document.querySelector("[data-asset-portrait-sidebar]");
    if (!sidebar) return;
    if (window.PortraitGatewayData.isGateway(device)) {
      const data = getGatewayPortraitData(device);
      let detail = "";
      if (activeAssetPortraitTab === "overview") detail = window.PortraitGatewayOverview.renderSidebar(data);
      if (activeAssetPortraitTab === "physical") detail = window.PortraitGatewayDetail.renderPhysicalSidebar(data);
      if (activeAssetPortraitTab === "performance") detail = window.PortraitGatewayDetail.renderPerformanceSidebar(data);
      if (activeAssetPortraitTab === "model") detail = '<nav class="asset-portrait-model-tree" aria-label="网元资产结构"><h3>资产结构树</h3><div class="asset-portrait-tree-children">' + data.modelSections.map(function (section, index) { return '<button type="button" data-portrait-model-section="gateway-model-section-' + index + '"><span aria-hidden="true">└</span>' + escapeHtml(section.title) + '</button>'; }).join("") + '</div></nav>';
      sidebar.innerHTML = renderAssetPortraitIdentity(device, model) + detail;
      return;
    }
    let supplemental = "";
    if (activeAssetPortraitTab === "model") {
      supplemental = '<nav class="asset-portrait-model-tree" aria-label="资产结构树"><h3>资产结构树</h3>' +
        '<div class="asset-portrait-tree-root"><span>▾</span><strong>' + escapeHtml(model.standardType) + '</strong></div>' +
        '<div class="asset-portrait-tree-children">' + model.detailSections.map(function (section, index) {
          return '<button type="button" data-portrait-model-section="portrait-model-section-' + index + '"><span aria-hidden="true">└</span>' + escapeHtml(section.title) + '</button>';
        }).join("") + '</div></nav>';
    }
    if (activeAssetPortraitTab === "overview") {
      // A current online state does not establish availability or elapsed online/offline durations.
      supplemental = '<div class="portrait-availability">' + ["设备在线率", "离线时长", "在线时长"].map(function (label) { return '<div><strong>未取得</strong><span>' + label + '</span></div>'; }).join("") + '</div>' +
        '<section class="asset-portrait-health" aria-label="资源运行情况">' +
        renderPortraitResource("CPU", findAssetModelField(model, "TOTAL_CPU_RATE", "未取得"), '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>') +
        renderPortraitResource("内存", findAssetModelField(model, "TOTAL_MEM_RATE", "未取得"), '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M7 9v6m5-6v6m5-6v6M6 18v3m4-3v3m4-3v3m4-3v3"/>') +
        renderPortraitResource("磁盘", findAssetModelField(model, "TOTAL_DISK_RATE", "未取得"), '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="4"/><path d="m12 10 5 6M7 18h2"/>') + '</section>';
      const records = getAssetBehaviorRecords(device), summary = window.PortraitBehaviors.summarize(records);
      supplemental += portraitPanel("资产行为", '<div class="portrait-sidebar-behaviors">' + renderPortraitMetric("资产行为", summary.total, "当前资产") + renderPortraitMetric("可疑行为", summary.suspicious, "研判结果") + renderPortraitMetric("越线行为", summary.crossline, "规则识别") + '</div>' + window.PortraitBehaviors.renderTrend(records, { compact:true, width:390 }), "portrait-sidebar-behavior");
    }
    if (activeAssetPortraitTab === "exposure") {
      const ports = device.domain === "backbone" ? null : getExposurePorts(device, model);
      const metrics = [["暴露面", "未取得"], ["开放端口", ports ? ports.length : "未取得"], ["危险端口", ports ? ports.filter(function (port) { return port[2] === "高"; }).length : "未取得"], ["外设接入", device.domain === "backbone" ? "未取得" : 0], ["网络可达", "未取得"]];
      supplemental = '<section class="portrait-exposure-summary"><h3>暴露面统计</h3><dl>' + metrics.map(function (item) { return '<div><dt>' + item[0] + '</dt><dd>' + escapeHtml(item[1]) + '</dd></div>'; }).join("") + '</dl></section>';
    }
    sidebar.innerHTML = renderAssetPortraitIdentity(device, model) + supplemental;
  }

  function portraitPanel(title, content, extraClass) {
    return '<section class="asset-portrait-panel' + (extraClass ? " " + extraClass : "") + '"><header><h3>' + escapeHtml(title) + '</h3></header>' + content + '</section>';
  }

  function renderPortraitMetric(label, value, note) {
    return '<div class="asset-portrait-metric"><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong><small>' + escapeHtml(note) + '</small></div>';
  }

  function renderPortraitRadar(dimensions, compact) {
    const centerX = 160;
    const centerY = 102;
    const radius = compact ? 58 : 72;
    const count = dimensions.length;
    const pointAt = function (index, ratio) {
      const angle = (-Math.PI / 2) + (Math.PI * 2 * index / count);
      return [centerX + Math.cos(angle) * radius * ratio, centerY + Math.sin(angle) * radius * ratio];
    };
    const polygon = function (ratio) {
      return dimensions.map(function (_, index) {
        const point = pointAt(index, ratio);
        return point[0].toFixed(1) + "," + point[1].toFixed(1);
      }).join(" ");
    };
    const dataPoints = dimensions.map(function (item, index) {
      const point = pointAt(index, Math.max(0, Math.min(100, item[1])) / 100);
      return point[0].toFixed(1) + "," + point[1].toFixed(1);
    }).join(" ");
    const axes = dimensions.map(function (_, index) {
      const point = pointAt(index, 1);
      return '<line x1="' + centerX + '" y1="' + centerY + '" x2="' + point[0].toFixed(1) + '" y2="' + point[1].toFixed(1) + '"></line>';
    }).join("");
    const labels = dimensions.map(function (item, index) {
      const point = pointAt(index, 1.26);
      const anchor = point[0] < centerX - 8 ? "end" : (point[0] > centerX + 8 ? "start" : "middle");
      const value = Number.isFinite(item[1]) ? item[1] + "分" : "未取得";
      return '<text x="' + point[0].toFixed(1) + '" y="' + point[1].toFixed(1) + '" text-anchor="' + anchor + '"><tspan>' + escapeHtml(item[0]) + '</tspan><tspan class="asset-portrait-radar__score" x="' + point[0].toFixed(1) + '" dy="12">' + escapeHtml(value) + '</tspan></text>';
    }).join("");
    const nodes = dimensions.map(function (item, index) {
      const point = pointAt(index, Math.max(0, Math.min(100, item[1])) / 100);
      const value = Number.isFinite(item[1]) ? item[1] + "分" : "未取得";
      return '<circle class="asset-portrait-radar__node" cx="' + point[0].toFixed(1) + '" cy="' + point[1].toFixed(1) + '" r="3" tabindex="0" aria-label="' + escapeHtml(item[0] + " " + value) + '"><title>' + escapeHtml(item[0] + "：" + value) + '</title></circle>';
    }).join("");
    return '<div class="asset-portrait-radar' + (compact ? ' is-compact' : '') + '"><svg viewBox="0 0 320 210" role="img" aria-label="资产六维安全评估雷达图">' +
      '<g class="asset-portrait-radar__grid"><polygon points="' + polygon(0.25) + '"></polygon><polygon points="' + polygon(0.5) + '"></polygon><polygon points="' + polygon(0.75) + '"></polygon><polygon points="' + polygon(1) + '"></polygon>' + axes + '</g>' +
      '<polygon class="asset-portrait-radar__value" points="' + dataPoints + '"></polygon>' + nodes + labels +
    '</svg></div>';
  }

  function getPortraitBehaviorRecords() {
    const topology = activeTopologyMode === "backbone" ? backboneTopology : activeSite;
    return window.PortraitBehaviors.getRecords(getTopologyAssets(topology), window.NetworkTopology.getScene()?.edges || [], topology);
  }

  function getAssetBehaviorRecords(device) {
    return window.PortraitBehaviors.fromAsset(getPortraitBehaviorRecords(), device);
  }

  function renderAssetPortraitOverview(device, model) {
    const alerts = getPortraitDeviceAlerts(device);
    const ports = getExposurePorts(device, model);
    const spaceMarkup = portraitPanel("网络空间图", window.PortraitTopologyPreview.render(window.NetworkTopology.getScene(), device.id, { hops:1, maxNodes:9 }), "asset-portrait-panel--space");
    let assessmentMarkup = "";
    if (device.domain === "backbone") {
      const summary = backboneOperations.baselineSummary(device);
      assessmentMarkup = portraitPanel("安全评估", '<dl class="portrait-router-assessment"><div><dt>已核查项目</dt><dd>' + summary.checked + '</dd></div><div><dt>待核查项目</dt><dd>' + summary.pending + '</dd></div><div><dt>需人工确认</dt><dd>' + summary.review + '</dd></div><div><dt>合规率</dt><dd>' + escapeHtml(summary.rate) + '</dd></div><div><dt>漏洞扫描结果</dt><dd>未取得</dd></div></dl>', "asset-portrait-panel--overview-vulnerability");
    }
    const exposure = device.domain === "backbone" ? { ports:"未取得", reachable:"未取得", peripherals:"未取得", protocols:"未取得" } : {
      ports:ports.length, reachable:"未取得", peripherals:0,
      // No application-protocol observation is configured for these assets.
      protocols:"未取得"
    };
    const siteTask = device.domain === "backbone" ? null : scanTasks.latest({ type:"baseline", scope:"site", siteId:device.siteId }, true);
    const baseline = device.domain === "backbone" ? null : assetBaselineRecord(device);
    const baselineRows = baseline ? baseline.items.map(item => [item.group, item.name, "", item.observation, item.status === "pass" ? "合格" : "不合格"]) : [];
    const support = portraitBaselineSupport(device);
    if (!support.supported) assessmentMarkup = portraitPanel("基线核查", '<p class="portrait-baseline-support-reason">' + escapeHtml(support.reason) + '</p>', "asset-portrait-panel--overview-vulnerability");
    const options = { device:device, spaceMarkup:spaceMarkup, baseline:baseline, rows:baselineRows, alerts:alerts, exposure:exposure, assessmentMarkup:assessmentMarkup };
    if (window.PortraitGatewayData.isGateway(device)) options.data = getGatewayPortraitData(device);
    return window.PortraitGatewayData.isGateway(device) ? window.PortraitGatewayOverview.render(options) : window.PortraitAssetOverview.render(options);
  }

  function renderPortraitModelFields(fields) {
    return '<dl class="asset-portrait-model-fields">' + fields.map(function (field) {
      return '<div><dt>' + escapeHtml(field.label) + '<small>' + escapeHtml(field.code) + '</small></dt><dd>' + escapeHtml(field.value) + '</dd></div>';
    }).join("") + '</dl>';
  }

  function renderAssetPortraitModel(model) {
    return '<div class="asset-portrait-model-view">' + model.detailSections.map(function (section, index) {
      return '<section class="asset-portrait-model-section" id="portrait-model-section-' + index + '"><header><h3>' + escapeHtml(section.title) + '</h3><code>' + escapeHtml(section.model) + '</code></header>' + renderPortraitModelFields(section.fields) + '</section>';
    }).join("") + '</div>';
  }

  function renderPortraitPagination(total) {
    return '<div class="asset-portrait-pagination"><span>共 ' + total + ' 条数据</span><button type="button" disabled aria-label="上一页">‹</button><button class="is-current" type="button" aria-current="page">1</button><button type="button" disabled aria-label="下一页">›</button><label>20 条 / 页</label><span>跳至</span><input type="number" min="1" value="1" aria-label="跳转页码"><span>页</span></div>';
  }

  function renderAssetPortraitBehavior(device) {
    return window.PortraitBehaviors.render(getAssetBehaviorRecords(device), { scope: "asset", scopeId: device, period: "week" });
  }

  function getPortraitAlertType(alert) {
    return window.PlatformProvinceAlarms.categoryLabel(alert.categoryCode);
  }

  function renderPortraitAlertActions(alert) {
    return window.PlatformAlarmUI.rowActions(alert);
  }

  function renderAssetPortraitAlerts(device) {
    const gateway = window.PortraitGatewayData.isGateway(device), chartOptions = getAssetPortraitAlarmChartOptions(device);
    const tabs = gateway ? '<nav class="portrait-gateway-alarm-tabs" role="tablist" aria-label="网元告警模型">' + [["transmission", "传输网元告警"], ["security", "安全告警"]].map(function ([key, label]) {
      const active = gatewayPortraitAlarmTab === key;
      return '<button type="button" role="tab" id="gateway-alarm-tab-' + key + '" data-gateway-alarm-tab="' + key + '" aria-controls="gateway-alarm-panel" aria-selected="' + active + '" tabindex="' + (active ? 0 : -1) + '">' + label + '</button>';
    }).join("") + '</nav>' : '';
    const query = { assetId:device.id, siteId:device.siteId, relatedDomain:gateway && gatewayPortraitAlarmTab === "transmission" ? "" : device.domain, selectedId:assetPortraitSelectedAlertId };
    return '<div class="portrait-alert-view' + (gateway ? ' portrait-gateway-alert-view' : '') + '">' + tabs +
      '<div' + (gateway ? ' id="gateway-alarm-panel" role="tabpanel" aria-labelledby="gateway-alarm-tab-' + gatewayPortraitAlarmTab + '" data-gateway-alarm-model="' + gatewayPortraitAlarmTab + '"' : '') + '>' +
      window.PortraitCharts.alarmSummary(chartOptions.getRecords(), chartOptions) +
      (gateway && gatewayPortraitAlarmTab === "transmission" ? window.PortraitTransmissionAlarms.render(getGatewayPortraitData(device), { getRecords:chartOptions.getRecords }) : window.PlatformAlarmUI.viewMarkup(query)) + '</div></div>';
  }

  function getAssetPortraitScore(device, alerts) {
    return Math.max(68, 92 - alerts.length * 8 - (device.status === "告警" ? 4 : 0));
  }

  function assetBaselineTaskQuery(device) {
    return { type: "baseline", scope: "asset", siteId: device.siteId, assetId: device.id };
  }

  function formatAssetBaselineTime(timestamp) {
    const date = new Date(timestamp);
    const pad = function (value) { return String(value).padStart(2, "0"); };
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " +
      pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds());
  }

  function renderAssetBaselineHistory(device) {
    const host = document.querySelector("[data-asset-baseline-history]");
    if (!host || !device || activeAssetPortraitTab !== "vulnerability") return;
    const support = portraitBaselineSupport(device);
    const records = scanTasks.list({ scope: "asset", siteId: device.siteId, assetId: device.id }, true).filter(task => task.type === "vulnerability" || (support.supported && task.type === "baseline")).sort((a, b) => (b.startedAt + b.durationMs) - (a.startedAt + a.durationMs));
    const newestId = records.length ? records[0].id : "";
    if (newestId !== assetBaselineHistoryRenderedTaskId) assetBaselineHistoryPage = 1;
    assetBaselineHistoryRenderedTaskId = newestId;
    const pages = Math.max(1, Math.ceil(records.length / ASSET_BASELINE_HISTORY_PAGE_SIZE));
    assetBaselineHistoryPage = Math.min(Math.max(1, assetBaselineHistoryPage), pages);
    const start = (assetBaselineHistoryPage - 1) * ASSET_BASELINE_HISTORY_PAGE_SIZE;
    const visible = records.slice(start, start + ASSET_BASELINE_HISTORY_PAGE_SIZE);
    const rows = visible.map(function (task) {
      const completedAt = task.startedAt + task.durationMs;
      const score = task.type === "vulnerability" ? "已完成" : (Number.isFinite(task.score) ? task.score + " 分" : task.totalUnits + " 项");
      return '<li><strong>' + score + '</strong><time datetime="' + new Date(completedAt).toISOString() + '">' + formatAssetBaselineTime(completedAt) + '</time><span>' + (task.type === 'vulnerability' ? '漏洞扫描' : '基线核查') + '</span></li>';
    }).join("");
    host.innerHTML = records.length ?
      '<ul class="asset-portrait-history">' + rows + '</ul><div class="asset-portrait-history-pagination"><span>共 ' + records.length + ' 条 · 第 ' + assetBaselineHistoryPage + ' / ' + pages + ' 页</span><div><button type="button" data-asset-baseline-history-page="' + (assetBaselineHistoryPage - 1) + '"' + (assetBaselineHistoryPage === 1 ? ' disabled' : '') + '>上一页</button><button type="button" data-asset-baseline-history-page="' + (assetBaselineHistoryPage + 1) + '"' + (assetBaselineHistoryPage === pages ? ' disabled' : '') + '>下一页</button></div></div>' :
      '<div class="asset-portrait-history-empty">暂无评估记录。</div>';

  }

  function portraitBaselineSupport(device) {
    return window.PlatformBaselineChecks.supportFor?.(device) || { supported: false, reason: "未取得核查支持信息" };
  }

  function assetBaselineRecord(device) {
    const support = portraitBaselineSupport(device);
    if (!support.supported) return { asset: device, items: [], passed: 0, failed: 0, rate: null, state: "na", checkTask: null };
    const assetTask = scanTasks.latest(assetBaselineTaskQuery(device), true);
    const siteTask = scanTasks.latest({ type: "baseline", scope: "site", siteId: device.siteId }, true);
    const task = [assetTask, siteTask].filter(Boolean).sort((a, b) => (b.startedAt + b.durationMs) - (a.startedAt + a.durationMs))[0] || null;
    return Object.assign(window.PlatformBaselineChecks.checkAsset(device, task ? task.id : 0), { checkTask: task });
  }

  function renderAssetPortraitVulnerability(device, model) {
    const alerts = getPortraitDeviceAlerts(device);
    const latestCheck = scanTasks.latest(assetBaselineTaskQuery(device), true);
    const score = latestCheck && Number.isFinite(latestCheck.score) ? latestCheck.score : getAssetPortraitScore(device, alerts);
    const dimensions = [
      ["系统配置", 92], ["运行情况", device.status === "告警" ? 76 : 90], ["安全防护", 86],
      ["口令强度", 88], ["自主可控", 84], ["漏洞风险", alerts.length ? 72 : 91]
    ];
    const support = portraitBaselineSupport(device), baseline = assetBaselineRecord(device);
    const rows = [];
    renderedAssetBaselineResultId = baseline.checkTask?.id || "";
    const scan = scanTasks.latest({ type:"vulnerability", scope:"asset", siteId:device.siteId, assetId:device.id }, true);
    renderedAssetScanId = scan ? scan.id : "";
    const findings = scan ? window.PlatformBaselineChecks.scanAsset(device, scan.id).findings : [];
    const vulnerabilities = findings.map(item => [item.id, item.title, item.shortDescription || null, item.description || null, item.severity || null, item.suggestion || null]);
    return '<div class="asset-portrait-vulnerability-view">' +
      portraitPanel("评估维度", renderPortraitRadar(dimensions, false), "asset-portrait-panel--dimension") +
      portraitPanel("安全评估", '<div class="asset-portrait-security-score"><div class="asset-portrait-score-gauge" style="--score:' + score + '"><strong>' + score + '</strong><span>安全评分</span></div><p>' + (score >= 85 ? "资产安全性较高" : "资产存在待核验事项") + '</p><div class="asset-portrait-assessment-actions"><section><strong>基线核查</strong><button type="button" data-portrait-baseline-check' + (support.supported ? '' : ' disabled title="' + escapeHtml(support.reason) + '"') + '>开始核查</button>' + (support.supported ? '' : '<small class="portrait-baseline-support-reason">' + escapeHtml(support.reason) + '</small>') + '<small data-asset-baseline-time>核查时间：—</small></section><section><strong>漏洞扫描</strong><button type="button" data-portrait-vulnerability-scan>开始扫描</button><small data-asset-scan-time>扫描时间：—</small></section></div></div>') +
      portraitPanel("历史评估", '<div class="asset-portrait-history-content" data-asset-baseline-history></div>', "asset-portrait-panel--history") +
      portraitPanel("评估明细", window.PortraitGatewayDetail.renderAssessment(rows, { baselineItems: baseline.items, baselineUnsupportedReason: support.supported ? "" : support.reason, vulnerabilities: vulnerabilities, scanCompleted: !!scan, initialTab: assetAssessmentTab }), "asset-portrait-panel--wide asset-portrait-panel--table") +
    '</div>';
  }

  function getExposurePorts(device, model) {
    if (model.key === "vertical-encryption") return [["443", "HTTPS 管理", "低"], ["500", "IKE", "低"], ["4500", "IPsec NAT-T", "低"]];
    if (model.key === "switch" || model.key === "router" || model.key === "gateway-element") return [["22", "SSH 管理", "低"], ["161", "SNMP 采集", "中"], ["830", "NETCONF", "低"]];
    return [["22", "SSH 管理", "低"], ["443", "HTTPS 管理", "低"]];
  }

  function renderAssetPortraitExposure(device, model) {
    return window.PortraitAssetExposure.render({
      ports:getExposurePorts(device, model), peripherals:[],
      // No reachability probe result is configured; network adjacency is not a result.
      reachability:{}
    });
  }

  function renderAssetPortrait(device) {
    const model = getPortraitAssetModel(device);
    const content = document.querySelector("[data-asset-portrait-content]");
    const context = document.querySelector("[data-asset-portrait-context]");
    if (!content || !context) return;
    const gateway = window.PortraitGatewayData.isGateway(device);
    if (!getAssetPortraitTabs(device).some(function (tab) { return tab.key === activeAssetPortraitTab; })) activeAssetPortraitTab = "overview";
    document.querySelector("[data-asset-portrait-modal]").classList.toggle("is-gateway-portrait", gateway);
    context.textContent = device.site + " / " + getDomainLabel(device.domain) + " / " + device.name;
    document.querySelector("[data-asset-portrait-modal]").dataset.activeTab = activeAssetPortraitTab;
    const portraitFocus = device.domain === "backbone" ? backboneOperations.focusBookmark() : null;
    renderAssetPortraitTabs(device);
    if (device.domain === "backbone") {
      backboneOperations.renderPortrait(device, activeAssetPortraitTab);
      if (activeAssetPortraitTab !== "model") renderAssetPortraitSidebar(device, model);
      if (activeAssetPortraitTab === "overview") content.innerHTML = renderAssetPortraitOverview(device, model);
      else if (activeAssetPortraitTab === "behavior") content.innerHTML = renderAssetPortraitBehavior(device, model);
      else if (activeAssetPortraitTab === "alerts") content.innerHTML = renderAssetPortraitAlerts(device);
      window.PlatformAlarmUI.initViews(content, { resolveAsset: id => deviceRegistry.get(id) });
      window.PortraitCharts.bindAlarmSummary(content, getPortraitDeviceAlerts(device), getAssetPortraitAlarmChartOptions(device));
      window.PortraitAssetOverview.bind(content);
      window.PortraitGatewayDetail.bind(content);
    window.PortraitAssetExposure.bind(content);
      content.querySelectorAll('table:not(.pb-table):not(.pao-assessment-table):not(.pae-table):not(.pgd-table)').forEach(table => window.PlatformContentLayers.paginate(table));
      backboneOperations.restoreBookmark(portraitFocus);
      return;
    }
    document.querySelector("[data-asset-portrait-modal]").classList.remove("is-router-portrait");
    renderAssetPortraitSidebar(device, model);
    if (gateway && activeAssetPortraitTab === "model") content.innerHTML = window.PortraitGatewayDetail.renderModel(getGatewayPortraitData(device));
    else if (gateway && activeAssetPortraitTab === "physical") content.innerHTML = window.PortraitGatewayDetail.renderPhysical(getGatewayPortraitData(device));
    else if (gateway && activeAssetPortraitTab === "performance") content.innerHTML = window.PortraitGatewayDetail.renderPerformance(getGatewayPortraitData(device));
    else if (activeAssetPortraitTab === "model") content.innerHTML = renderAssetPortraitModel(model);
    else if (activeAssetPortraitTab === "behavior") content.innerHTML = renderAssetPortraitBehavior(device, model);
    else if (activeAssetPortraitTab === "alerts") content.innerHTML = renderAssetPortraitAlerts(device);
    else if (activeAssetPortraitTab === "vulnerability") content.innerHTML = renderAssetPortraitVulnerability(device, model);
    else if (activeAssetPortraitTab === "exposure") content.innerHTML = renderAssetPortraitExposure(device, model);
    else content.innerHTML = renderAssetPortraitOverview(device, model);
    content.querySelectorAll('.asset-portrait-pagination').forEach(pager => pager.remove());
    if (!(gateway && activeAssetPortraitTab === "alerts" && gatewayPortraitAlarmTab === "transmission")) {
      window.PlatformAlarmUI.initViews(content, { resolveAsset: id => deviceRegistry.get(id) });
    }
    window.PortraitCharts.bindAlarmSummary(content, getPortraitDeviceAlerts(device), getAssetPortraitAlarmChartOptions(device));
    window.PortraitAssetOverview.bind(content);
    window.PortraitAssetExposure.bind(content);
    if (gateway) window.PortraitGatewayOverview.bind(content);
    if (gateway) window.PortraitTransmissionAlarms.bind(content);
    window.PortraitGatewayDetail.bind(content);
    content.querySelectorAll('table:not(.pb-table):not(.pao-assessment-table):not(.pae-table):not(.pgo-alert-table):not(.pgd-table):not(.ptga-table)').forEach(table => window.PlatformContentLayers.paginate(table));
    if (activeAssetPortraitTab === "vulnerability") {
      renderAssetBaselineHistory(device);
      renderAssetBaselineTask(device);
    }
    content.scrollTop = 0;
  }

  function renderAssetBaselineTask(device) {
    if (!device || activeAssetPortraitTab !== "vulnerability") return;
    const query = assetBaselineTaskQuery(device);
    const scanQuery = { type:"vulnerability", scope:"asset", siteId:device.siteId, assetId:device.id };
    const support = portraitBaselineSupport(device);
    const task = support.supported ? scanTasks.latest(query) : null;
    const scan = scanTasks.latest(scanQuery);
    const completedScan = scanTasks.latest(scanQuery, true);
    const completedBaseline = support.supported ? assetBaselineRecord(device).checkTask : null;
    function updateTime(selector, buttonSelector, current, completed, label) {
      const host = document.querySelector(selector), button = document.querySelector(buttonSelector);
      if (!host) return;
      const state = current && scanTasks.progress(current);
      const running = state && !state.done;
      if (button) button.disabled = !!running || (label === '核查' && !support.supported);
      host.innerHTML = running
        ? '<span class="asset-assessment-progress"><progress value="' + state.percent + '" max="100" aria-label="' + label + '进度"></progress><b>' + state.percent + '%</b></span>'
        : label + '时间：' + (completed ? formatAssetBaselineTime(completed.startedAt + completed.durationMs) : '—');
    }
    updateTime('[data-asset-baseline-time]', '[data-portrait-baseline-check]', task, completedBaseline, '核查');
    updateTime('[data-asset-scan-time]', '[data-portrait-vulnerability-scan]', scan, completedScan, '扫描');
    const newestHistory = scanTasks.list({ scope: "asset", siteId: device.siteId, assetId: device.id }, true)
      .filter(item => item.type === "vulnerability" || (support.supported && item.type === "baseline"))
      .sort((a, b) => (b.startedAt + b.durationMs) - (a.startedAt + a.durationMs))[0];
    if ((newestHistory?.id || '') !== assetBaselineHistoryRenderedTaskId) renderAssetBaselineHistory(device);
    if ((completedScan ? completedScan.id : '') !== renderedAssetScanId || (completedBaseline?.id || '') !== renderedAssetBaselineResultId) {
      renderAssetPortrait(device);
    }

  }

  function openAssetBaselineConfirm(trigger, type = "baseline") {
    const device = deviceRegistry.get(assetPortraitDeviceId);
    const popover = document.querySelector("[data-asset-baseline-confirm]");
    if (!device || !popover || (type === "baseline" && !portraitBaselineSupport(device).supported)) return;
    pendingAssetBaselineDeviceId = device.id;
    pendingAssetTaskType = type;
    popover.querySelector("#asset-baseline-confirm-title").textContent = type === "baseline" ? "基线核查确认" : "漏洞扫描确认";
    assetBaselineConfirmReturnTarget = trigger;
    popover.querySelector("[data-asset-baseline-confirm-message]").textContent = "是否对 “" + device.name + "” 资产进行" + (type === "baseline" ? "基线核查" : "漏洞扫描") + "？";
    popover.hidden = false;
    popover.querySelector("[data-asset-baseline-submit]").focus({ preventScroll: true });
  }

  function closeAssetBaselineConfirm(restoreFocus) {
    const popover = document.querySelector("[data-asset-baseline-confirm]");
    if (!popover || popover.hidden) return;
    popover.hidden = true;
    pendingAssetBaselineDeviceId = "";
    if (restoreFocus !== false && assetBaselineConfirmReturnTarget && assetBaselineConfirmReturnTarget.isConnected) assetBaselineConfirmReturnTarget.focus({ preventScroll: true });
    assetBaselineConfirmReturnTarget = null;
  }

  function confirmAssetBaseline() {
    const device = deviceRegistry.get(pendingAssetBaselineDeviceId);
    if (!device) { closeAssetBaselineConfirm(false); return; }
    const type = pendingAssetTaskType;
    if (type === "baseline" && !portraitBaselineSupport(device).supported) { closeAssetBaselineConfirm(false); return; }
    const totalUnits = type === "baseline" ? window.PlatformBaselineChecks.rulesFor(device).length : scanTasks.BASELINE_ITEM_COUNT;
    if (!totalUnits) { closeAssetBaselineConfirm(false); showToast("当前资产没有已启用的适用核查项"); return; }
    scanTasks.start({
      type: type, scope: "asset", siteId: device.siteId, siteLabel: device.site,
      assetId: device.id, assetName: device.name, totalUnits: totalUnits,
      unitLabel: "项", score: getAssetPortraitScore(device, getPortraitDeviceAlerts(device))
    });
    closeAssetBaselineConfirm();
    renderAssetBaselineTask(device);
  }

  function getPortraitAlertById(alertId) {
    return window.PlatformProvinceAlarms.get(alertId);
  }

  function openPortraitAlertConfirm(alertId, trigger) {
    const alert = getPortraitAlertById(alertId);
    const modal = document.querySelector("[data-asset-alert-confirm-modal]");
    const message = document.querySelector("[data-asset-alert-confirm-message]");
    if (!alert || alert.status !== "未确认" || !modal || !message) return;
    pendingPortraitAlertId = alertId;
    pendingSpaceAlertIds = [];
    portraitAlertConfirmReturnTarget = trigger || document.activeElement;
    message.textContent = "确认“" + alert.title + "”后，该告警将进入处置中状态。";
    modal.hidden = false;
    const submit = modal.querySelector("[data-asset-alert-confirm-submit]");
    if (submit) submit.focus({ preventScroll: true });
  }

  function closePortraitAlertConfirm(restoreFocus) {
    const modal = document.querySelector("[data-asset-alert-confirm-modal]");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    pendingPortraitAlertId = "";
    pendingSpaceAlertIds = [];
    if (restoreFocus !== false && portraitAlertConfirmReturnTarget && portraitAlertConfirmReturnTarget.isConnected) {
      portraitAlertConfirmReturnTarget.focus({ preventScroll: true });
    }
    portraitAlertConfirmReturnTarget = null;
  }

  function confirmPortraitAlert() {
    const alertId = pendingPortraitAlertId;
    const alert = getPortraitAlertById(alertId);
    const batch = pendingSpaceAlertIds.map(getPortraitAlertById).filter(function (item) { return item && item.status === "未确认"; });
    if ((!alert || alert.status !== "未确认") && !batch.length) {
      closePortraitAlertConfirm(false);
      return;
    }
    (batch.length ? batch : [alert]).forEach(item => window.PlatformProvinceAlarms.updateStatus(item, '处置中'));
    closePortraitAlertConfirm(false);
    const device = deviceRegistry.get(assetPortraitDeviceId);
    if (device && activeAssetPortraitTab === "alerts") renderAssetPortrait(device);
    if (!document.querySelector("[data-space-portrait-modal]").hidden && activeSpacePortraitTab === "alerts") renderSpacePortrait();
    const disposeButton = Array.from(document.querySelectorAll("[data-portrait-alert-dispose]")).find(function (button) {
      return button.dataset.portraitAlertDispose === alertId || (batch.length && button.dataset.portraitAlertDispose === batch[0].id);
    });
    if (disposeButton) disposeButton.focus({ preventScroll: true });
    showToast(batch.length ? "已确认 " + batch.length + " 条告警，状态更新为处置中。" : "告警“" + alert.title + "”已确认，当前进入处置中状态。");
  }

  function openAssetPortrait(device, tabKey, trigger, alertId, presentation) {
    assetAssessmentTab = "baseline";
    const modal = document.querySelector("[data-asset-portrait-modal]");
    if (!device || !modal || !["site", "backbone"].includes(activeTopologyMode)) return;
    const spaceModal = document.querySelector("[data-space-portrait-modal]");
    const fromSpace = presentation === "space" && spaceModal && !spaceModal.hidden;
    if (fromSpace && !getSpacePortraitAssets().some(asset => asset.id === device.id)) { showToast("当前资产画像暂不可用。"); return; }
    assetPortraitSpaceOrigin = fromSpace ? { modal: spaceModal, siteId: activeSite.id, trigger: trigger } : null;
    // Replace the active layer while retaining the scoped list and its controls.
    if (fromSpace) window.PlatformContentLayers.close(spaceModal, false);
    if (device.domain === "backbone") backboneOperations.beginPortrait(device);
    const requestedTab = getAssetPortraitTabs(device).some(function (tab) { return tab.key === tabKey; }) ? tabKey : "overview";
    assetPortraitReturnTarget = trigger || document.activeElement;
    modal.dataset.presentation = 'modal';
    assetBaselineHistoryPage = 1;
    assetBaselineHistoryRenderedTaskId = "";
    assetPortraitDeviceId = device.id;
    const securityAlarm = trigger?.hasAttribute("data-topology-asset-alarms") ||
      alertId && window.PortraitGatewayData.isGateway(device) && !getGatewayPortraitData(device).alarms.some(alert => alert.id === alertId);
    gatewayPortraitAlarmTab = securityAlarm ? "security" : "transmission";
    activeAssetPortraitTab = requestedTab;
    assetPortraitSelectedAlertId = requestedTab === "alerts" ? (alertId || "") : "";
    closeAssetBaselineConfirm(false);
    closePortraitAlertConfirm(false);
    closeTopologyFilter(false);
    closeAssetConfig();
    renderAssetPortrait(device);
    modal.hidden = false;
    const closeButton = modal.querySelector('[data-asset-portrait-close="button"]');
    if (closeButton) {
      closeButton.textContent = fromSpace ? "←" : "×";
      closeButton.setAttribute('aria-label', fromSpace ? '返回空间画像' : '关闭资产画像');
      closeButton.title = fromSpace ? '返回空间画像' : '关闭资产画像';
    }
    window.PlatformContentLayers.open(modal, { trigger: assetPortraitReturnTarget, onClose: closeAssetPortrait, focus: closeButton });
    if (closeButton) closeButton.focus({ preventScroll: true });
    if (assetPortraitSelectedAlertId) {
      const selectedRow = Array.from(modal.querySelectorAll("[data-portrait-alert-row]")).find(function (row) {
        return row.dataset.portraitAlertRow === assetPortraitSelectedAlertId;
      });
      if (selectedRow) selectedRow.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function closeAssetPortrait(restoreFocus) {
    const modal = document.querySelector("[data-asset-portrait-modal]");
    if (!modal || modal.hidden) return;
    const spaceOrigin = assetPortraitSpaceOrigin;
    assetPortraitSpaceOrigin = null;
    closeAssetBaselineConfirm(false);
    closePortraitAlertConfirm(false);
    if (modal.dataset.presentation === 'modal') window.PlatformContentLayers.close(modal, spaceOrigin ? false : restoreFocus);
    modal.hidden = true;
    if (modal.classList.contains("is-router-portrait")) {
      modal.classList.remove("is-router-portrait");

    }
    assetPortraitDeviceId = "";
    assetPortraitSelectedAlertId = "";
    if (spaceOrigin && restoreFocus !== false && spaceOrigin.siteId === activeSite.id) {
      window.PlatformContentLayers.open(spaceOrigin.modal, { trigger: spacePortraitReturnTarget, onClose: closeSpacePortrait, focus: spaceOrigin.trigger });
    } else if (!spaceOrigin && restoreFocus !== false && assetPortraitReturnTarget && assetPortraitReturnTarget.isConnected) {
      assetPortraitReturnTarget.focus({ preventScroll: true });
    }
    assetPortraitReturnTarget = null;
  }

  function spacePortraitIcon(name, label) {
    return '<img src="' + SPACE_ICON_ROOT + 'space-portrait-' + name + '.svg" alt="' + escapeHtml(label || "") + '">';
  }

  // Decorative icons belong only to the space overview; labels and actions stay intact.
  const SPACE_OVERVIEW_ICONS = {
    topology: '<rect x="8" y="3" width="8" height="6" rx="1.5"/><rect x="2" y="16" width="7" height="5" rx="1.5"/><rect x="15" y="16" width="7" height="5" rx="1.5"/><path d="M12 9v4M5.5 16v-3h13v3"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8.5 11.5 2.5 2.5 4.5-5"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M6 11h3l2-4 3 7 2-3h2"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    platform: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    link: '<path d="m10 13 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 2 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>',
    assets: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9m-4-16.5 8 4.5"/>',
    known: '<rect x="3" y="3" width="13" height="18" rx="2"/><path d="M7 7h5m-5 4h4m2 6 3 3 6-7"/>',
    unknown: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9.5 8.5a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 2.5m0 3h.01"/>',
    server: '<rect x="4" y="3" width="16" height="8" rx="2"/><rect x="4" y="13" width="16" height="8" rx="2"/><path d="M8 7h.01M8 17h.01m4-10h4m-4 10h4"/>',
    behavior: '<path d="M4 3v17h17M7 14l4-5 4 3 5-7"/><path d="M16 5h4v4"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5m-10-13v3m0 3h.01"/>',
    boundary: '<path d="M12 3v3m0 3v3m0 3v3m0 3v.01M3 12h6m6 0h6m-3-3 3 3-3 3M6 9l-3 3 3 3"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
    pending: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    processing: '<path d="M20 7v5h-5M4 17v-5h5m-4.8-4a8 8 0 0 1 13-3L20 8M4 16l2.8 3a8 8 0 0 0 13-3"/>',
    urgent: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
    warning: '<path d="m10.3 4-8 14a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
    settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
    key: '<circle cx="8" cy="9" r="5"/><path d="m12 12 9 9m-6-6 3-3m0 6 3-3"/>',
    vulnerability: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2m-5 10V9m0 9h.01"/>',
    ports: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10v6h-3v3h-4v-3H7zm3 0v3m4-3v3"/>',
    peripheral: '<path d="M12 3v14m-4-4-3-3V7m7 7 6-5V6M9 6l3-3 3 3"/><circle cx="12" cy="19" r="2"/><circle cx="5" cy="5" r="2"/><path d="M16 3h4v4h-4z"/>',
    protocol: '<path d="m8 5-6 7 6 7m8-14 6 7-6 7m-3-13-2 14"/>',
    control: '<path d="M8 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/><rect x="8" y="2" width="8" height="5" rx="1"/><path d="m8 14 3 3 5-6"/>'
  };

  function spaceOverviewIcon(name) {
    return '<i class="sp-overview-icon sp-overview-icon--' + name + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + SPACE_OVERVIEW_ICONS[name] + '</svg></i>';
  }

  function spaceOverviewPanel(title, content, extraClass, icon) {
    return '<section class="asset-portrait-panel ' + extraClass + '"><header><h3>' + spaceOverviewIcon(icon) + escapeHtml(title) + '</h3></header>' + content + '</section>';
  }

  function spaceOverviewMetric(label, value, icon) {
    return '<div>' + spaceOverviewIcon(icon) + '<strong>' + escapeHtml(value) + '</strong><span>' + escapeHtml(label) + '</span></div>';
  }

  function getSpacePortraitAssets() {
    return getCurrentTopologyAssets();
  }

  function getSpaceUnknownAssets() {
    const siteIndex = Math.max(0, sites.findIndex(function (site) { return site.id === activeSite.id; }));
    return [1, 2].map(function (index) {
      return {
        id: activeSite.id + "-pending-" + index,
        name: getSiteLabel(activeSite) + " · 待识别节点 " + String(index).padStart(2, "0"),
        shortName: "待识别节点 " + String(index).padStart(2, "0"),
        ip: "10." + (20 + siteIndex) + ".31." + (200 + index),
        type: "未知资产",
        status: "未确认",
        domain: "待归属"
      };
    });
  }

  function getSpacePortraitSnapshot() {
    const assets = getSpacePortraitAssets();
    const alerts = window.PlatformProvinceAlarms.list({ siteId: activeSite.id }).filter(alert => isSiteAlertVisible(activeSite, alert));
    const security = assets.filter(function (device) { return device.category === "安全设备" || device.category === "纵密设备"; });
    const monitors = assets.filter(function (device) { return /检测|监测|采集|审计/.test(device.type); });
    const countHealthy = function (items) { return items.filter(function (item) { return item.status !== "告警"; }).length; };
    const percent = function (numerator, denominator) { return denominator ? Math.round(numerator / denominator * 100) + "%" : "—"; };
    return {
      assets: assets,
      alerts: alerts,
      behaviors: getPortraitBehaviorRecords(),
      security: security,
      unknown: getSpaceUnknownAssets(),
      metrics: [
        ["安防设备可靠率", percent(countHealthy(security), security.length)],
        ["受控设备监控率", percent(assets.length, assets.length)],
        ["监测装置运行可靠率", percent(countHealthy(monitors), monitors.length)],
        ["网安平台可靠率", "100%"],
        ["纵向密通率", percent(activeSite.encryption, 2)],
        ["纵向密通保持率", activeSite.encryption ? "100%" : "0%"]
      ]
    };
  }

  function renderSpacePortraitSidebar(snapshot) {
    const sidebar = document.querySelector("[data-space-portrait-sidebar]");
    if (!sidebar) return;
    const assets = snapshot.assets;
    const count = function (predicate) { return assets.filter(predicate).length; };
    const behaviorSummary = window.PortraitBehaviors.summarize(snapshot.behaviors);
    const urgent = snapshot.alerts.filter(function (alert) { return getPortraitSeverity(alert).key === "urgent"; }).length;
    const major = snapshot.alerts.filter(function (alert) { return getPortraitSeverity(alert).key === "major"; }).length;
    const factIcon = function (name) { return activeSpacePortraitTab === "overview" ? spaceOverviewIcon(name) : ""; };
    sidebar.innerHTML = '<div class="space-portrait-sidebar__hero">' + spacePortraitIcon("building", "") + '</div>' +
      '<dl class="space-portrait-sidebar__facts">' +
        '<div><dt>' + factIcon("assets") + '空间资产</dt><dd>' + (assets.length + snapshot.unknown.length) + '</dd></div>' +
        '<div><dt>' + factIcon("known") + '已知设备</dt><dd>' + assets.length + '</dd></div>' +
        '<div><dt>' + factIcon("unknown") + '未知设备</dt><dd>' + snapshot.unknown.length + '</dd></div>' +
        '<div><dt>' + factIcon("server") + '主机设备</dt><dd>' + count(function (item) { return item.category === "服务器" || item.category === "终端"; }) + '</dd></div>' +
        '<div><dt>' + factIcon("shield") + '安防设备</dt><dd>' + snapshot.security.length + '</dd></div>' +
        '<div><dt>' + factIcon("topology") + '交换机设备</dt><dd>' + count(function (item) { return item.type === "交换机"; }) + '</dd></div>' +
        '<div><dt>' + factIcon("topology") + '网关网元设备</dt><dd>' + count(function (item) { return item.type === "网关网元"; }) + '</dd></div>' +
        '<div><dt>' + factIcon("monitor") + '监测装置</dt><dd>' + count(function (item) { return /检测|监测|采集|审计/.test(item.type); }) + '</dd></div>' +
      '</dl>' + (activeSpacePortraitTab === "overview" ? renderSpacePortraitOverviewBehavior(snapshot) :
      '<dl class="space-portrait-sidebar__facts is-secondary">' +
        '<div><dt>' + factIcon("behavior") + '空间行为</dt><dd>' + behaviorSummary.total + '</dd></div><div><dt>' + factIcon("search") + '可疑行为</dt><dd>' + behaviorSummary.suspicious + '</dd></div>' +
        '<div><dt>' + factIcon("boundary") + '越线行为</dt><dd>' + behaviorSummary.crossline + '</dd></div><div><dt>' + factIcon("bell") + '安全告警</dt><dd>' + snapshot.alerts.length + '</dd></div>' +
        '<div><dt>' + factIcon("urgent") + '紧急告警</dt><dd>' + urgent + '</dd></div><div><dt>' + factIcon("warning") + '重要告警</dt><dd>' + major + '</dd></div>' +
      '</dl>');
  }

  function renderSpacePortraitTabs() {
    const tabs = document.querySelector("[data-space-portrait-tabs]");
    if (!tabs) return;
    tabs.innerHTML = SPACE_PORTRAIT_TABS.map(function (tab) {
      const selected = tab.key === activeSpacePortraitTab;
      return '<button type="button" role="tab" data-space-portrait-tab="' + tab.key + '" aria-selected="' + selected + '" class="' + (selected ? "is-active" : "") + '">' + tab.label + '</button>';
    }).join("");
  }

  function renderSpaceEmpty(title, description) {
    return '<div class="space-portrait-empty">' + spacePortraitIcon("empty", "") + '<strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(description) + '</span></div>';
  }

  function renderSpaceBars(values, label) {
    return '<div class="space-portrait-chart" role="img" aria-label="' + escapeHtml(label) + '">' + values.map(function (value, index) {
      return '<span><i style="height:' + value + '%"></i><small>' + String(index * Math.floor(24 / values.length)).padStart(2, "0") + ':00</small></span>';
    }).join("") + '</div>';
  }

  function renderSpacePortraitOverviewBehavior(snapshot) {
    const summary = window.PortraitBehaviors.summarize(snapshot.behaviors);
    return spaceOverviewPanel("空间行为", '<div class="space-portrait-stat-grid">' +
      spaceOverviewMetric("空间行为", summary.total, "behavior") +
      spaceOverviewMetric("可疑行为", summary.suspicious, "search") +
      spaceOverviewMetric("越线行为", summary.crossline, "boundary") + '</div>' +
      window.PortraitBehaviors.renderTrend(snapshot.behaviors, { compact: true, width: 330 }),
      "space-portrait-overview__behavior space-portrait-sidebar__behavior", "behavior");
  }

  function renderSpacePortraitOverview(snapshot) {
    const domainKeys = getDomainKeys(activeSite);
    const baseline = window.PortraitVulnerability.summary(snapshot, activeSite);
    const riskItems = [
      ["适用核查项", baseline.total, "settings"], ["合格项", baseline.passed, "shield"],
      ["不合规项", baseline.failed, "vulnerability"], ["存在不合规资产", baseline.failedAssets, "server"]
    ];
    return '<div class="space-portrait-overview">' +
      spaceOverviewPanel("网络空间图", window.PortraitTopologyPreview.renderSpace(window.NetworkTopology.getScene()), "space-portrait-overview__map", "topology") +
      spaceOverviewPanel("基线核查", '<div class="space-portrait-risk-head">' + spacePortraitIcon("shield", "") + '<div><strong>' + (baseline.rate === null ? "—" : baseline.rate.toFixed(1) + "%") + '</strong><span>基线项合规率</span></div></div><p class="portrait-baseline-scope-note">已纳入核查 ' + baseline.includedAssets + ' 台 · 未纳入核查 ' + baseline.excludedAssets + ' 台</p><ul class="space-portrait-risk-list">' + riskItems.map(function (row) { return '<li><span>' + spaceOverviewIcon(row[2]) + row[0] + '</span><strong>' + row[1] + (row[0] === "存在不合规资产" ? ' 台' : ' 项') + '</strong></li>'; }).join("") + '</ul>', "space-portrait-overview__risk", "shield") +
      spaceOverviewPanel("安全告警", '<div class="space-portrait-overview-alarm-body"><div class="space-portrait-overview-alarm-total">' + spaceOverviewIcon("bell") + '<strong>' + snapshot.alerts.length + '</strong><span>告警总数</span></div><ul class="space-portrait-recent-alerts">' + (snapshot.alerts.length ? snapshot.alerts.slice(0, 5).map(function (alert) { return '<li><span class="asset-portrait-level is-' + getPortraitSeverity(alert).key + '">' + getPortraitSeverity(alert).label + '</span><span>' + escapeHtml(alert.title) + '</span></li>'; }).join("") : '<li class="is-empty">暂无安全告警</li>') + '</ul></div>', "space-portrait-overview__alerts", "bell") +
      spaceOverviewPanel("暴露面", '<div class="space-portrait-exposure">' + spaceOverviewMetric("开放端口", snapshot.assets.length * 2, "ports") + spaceOverviewMetric("网络访问可达域", domainKeys.length, "topology") + spaceOverviewMetric("异常外设接入", 0, "peripheral") + spaceOverviewMetric("应用协议类型", 3, "protocol") + '</div>', "space-portrait-overview__exposure", "ports") +
      spaceOverviewPanel("资产管控", '<div class="space-portrait-control-body"></div>', "space-portrait-overview__control", "control") +
    '</div>';
  }

  function renderSpacePortraitPagination(total, page, pages) {
    return '<div class="space-portrait-pagination"><span>总共 ' + total + ' 条数据</span>' +
      '<button type="button" data-space-assets-page="previous"' + (page <= 1 ? ' disabled' : '') + ' aria-label="上一页">‹</button>' +
      '<strong aria-current="page">' + page + '</strong>' +
      '<button type="button" data-space-assets-page="next"' + (page >= pages ? ' disabled' : '') + ' aria-label="下一页">›</button>' +
      '<select data-space-page-size aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (spaceAssetsPageSize === size ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select>' +
      '<label>跳至 <input type="number" min="1" max="' + pages + '" value="' + page + '" data-space-page-jump aria-label="跳转页码"> 页</label></div>';
  }

  function getSpacePortraitAssetRows(snapshot) {
    const known = spaceAssetsMode === "known";
    const items = known ? snapshot.assets.map(function (device) {
      return { id: device.id, assetId: device.deviceInfo.assetId, name: device.name, shortName: device.name.split(" · ").pop(), ip: device.networkInfo.managementIp, type: device.type, status: "注册完成", domain: getDomainLabel(device.domain), device: device };
    }) : snapshot.unknown.map(function (item) { return Object.assign({}, item, { assetId: item.id }); });
    return items.map(function (item) {
      return Object.assign({}, item, { collection: known && !spaceCollectionDisabled.has(item.id) ? "开启" : "关闭", operatingStatus: known ? "已投运" : "待确认" });
    });
  }

  function spaceAssetFilterActive(key) {
    const value = spaceAssetsFilters[key];
    return Array.isArray(value) ? value.length > 0 : !!value;
  }

  function spaceAssetControlIcon(kind) {
    const paths = {
      text: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      enum: '<path d="M3 4h18l-7 8v7l-4 2V12z"/>',
      refresh: '<path d="M20 5v6h-6M20 11a8 8 0 1 0-1 7"/>',
      reset: '<path d="M4 7v6h6M4 13a8 8 0 1 1 2 5"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[kind] + '</svg>';
  }

  function closeSpaceAssetFilter(focus) {
    const panel = document.querySelector('[data-space-assets-filter-panel]');
    if (panel) { window.TableFilterPopover.close(panel); panel.hidden = true; }
    const trigger = spaceAssetsFilterTrigger;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    spaceAssetsFilterField = "";
    spaceAssetsFilterTrigger = null;
    if (focus && trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function openSpaceAssetFilter(fieldKey, trigger) {
    const panel = document.querySelector('[data-space-assets-filter-panel]');
    if (!panel) return;
    if (!panel.hidden && spaceAssetsFilterField === fieldKey) { closeSpaceAssetFilter(true); return; }
    closeSpaceAssetFilter(false);
    const field = SPACE_ASSET_COLUMNS.find(function (column) { return column.key === fieldKey; });
    let controls;
    if (!field) {
      controls = '<div class="space-assets-filter-menu">' + SPACE_ASSET_COLUMNS.map(function (column) {
        return '<button type="button" data-space-asset-filter="' + column.key + '">' + spaceAssetControlIcon(column.kind) + '<span>' + column.label + '</span>' + (spaceAssetFilterActive(column.key) ? '<small>已设置</small>' : '') + '</button>';
      }).join('') + '</div>';
    } else if (field.kind === 'enum') {
      const values = Array.from(new Set(getSpacePortraitAssetRows(getSpacePortraitSnapshot()).map(function (row) { return String(row[field.key] ?? ''); }))).sort(function (a, b) { return a.localeCompare(b, 'zh-CN'); });
      const selected = spaceAssetsFilters[field.key] || [];
      controls = '<div class="table-header-filter-fields"><label>查找选项<input type="search" data-space-assets-option-search autocomplete="off"></label></div><div class="table-header-filter-options">' + (values.map(function (value) {
        return '<label data-space-assets-option><input type="checkbox" data-space-assets-option-value value="' + escapeHtml(value) + '"' + (selected.includes(value) ? ' checked' : '') + '><span>' + escapeHtml(value) + '</span></label>';
      }).join('') || '<span>当前范围无可选值</span>') + '</div><p class="space-assets-option-empty" data-space-assets-option-empty hidden>没有匹配的选项</p>';
    } else {
      controls = '<div class="table-header-filter-fields"><label>' + field.label + '包含<input type="search" data-space-assets-filter-text value="' + escapeHtml(spaceAssetsFilters[field.key] || '') + '" placeholder="请输入关键词" autocomplete="off"></label></div>';
    }
    panel.innerHTML = '<header class="table-header-filter-title">' + (field ? '<button type="button" data-space-assets-filter-back aria-label="返回筛选字段">‹</button>' : '') + '<h4>' + (field ? field.label : '筛选字段') + '</h4><button type="button" data-space-assets-filter-close aria-label="关闭资产筛选">×</button></header>' + controls + (field ? '<footer class="table-header-filter-actions"><button type="button" data-space-assets-clear-filter="' + field.key + '">清除此列</button><button type="submit">确定</button></footer>' : '');
    panel.setAttribute('aria-label', field ? field.label + (field.kind === 'enum' ? '筛选' : '搜索') : '空间资产筛选字段');
    spaceAssetsFilterField = field ? field.key : 'fields';
    spaceAssetsFilterTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    window.TableFilterPopover.open(panel, trigger, { width: 300, maxHeight: 340 });
    (panel.querySelector('input') || panel.querySelector('[data-space-asset-filter]') || panel.querySelector('button')).focus({ preventScroll: true });
  }

  function renderSpacePortraitAssets(snapshot) {
    const known = spaceAssetsMode === "known";
    const raw = getSpacePortraitAssetRows(snapshot);
    const filtered = raw.filter(function (item) {
      return SPACE_ASSET_COLUMNS.every(function (column) {
        const condition = spaceAssetsFilters[column.key];
        const value = String(item[column.key] ?? '');
        return column.kind === 'enum' ? !condition?.length || condition.includes(value) : !condition || value.toLocaleLowerCase().includes(condition.toLocaleLowerCase());
      });
    });
    const pages = Math.max(1, Math.ceil(filtered.length / spaceAssetsPageSize));
    spaceAssetsPage = Math.max(1, Math.min(Math.trunc(spaceAssetsPage) || 1, pages));
    const rows = filtered.slice((spaceAssetsPage - 1) * spaceAssetsPageSize, spaceAssetsPage * spaceAssetsPageSize);
    const active = SPACE_ASSET_COLUMNS.filter(function (column) { return spaceAssetFilterActive(column.key); });
    const toolbar = '<div class="space-portrait-toolbar"><div class="space-portrait-segment"><button type="button" data-space-assets-mode="known" class="' + (known ? 'is-active' : '') + '">已知资产 ' + snapshot.assets.length + '</button><button type="button" data-space-assets-mode="unknown" class="' + (!known ? 'is-active' : '') + '">未知资产 ' + snapshot.unknown.length + '</button></div><div class="space-portrait-toolbar__actions"><button type="button" data-space-refresh>' + spaceAssetControlIcon('refresh') + '刷新</button><button type="button" data-space-reset>' + spaceAssetControlIcon('reset') + '重置</button><button type="button" data-space-filter-toggle aria-expanded="false" aria-controls="space-assets-filter-panel"' + (active.length ? ' class="is-active"' : '') + '>' + spaceAssetControlIcon('enum') + '筛选</button></div></div>';
    const conditions = '<div class="space-assets-active-conditions" aria-live="polite">' + active.map(function (column) {
      const condition = spaceAssetsFilters[column.key];
      const label = column.label + '：' + (Array.isArray(condition) ? condition.join('、') : condition);
      return '<button type="button" data-space-assets-clear-filter="' + column.key + '" aria-label="移除' + column.label + '筛选" title="' + escapeHtml(label) + '"><span>' + escapeHtml(label) + '</span><span aria-hidden="true">×</span></button>';
    }).join('') + '</div>';
    const header = '<colgroup>' + SPACE_ASSET_COLUMNS.map(function (column) { return '<col style="width:' + column.width + 'px">'; }).join('') + '<col style="width:120px"></colgroup><thead><tr>' + SPACE_ASSET_COLUMNS.map(function (column) {
      const label = (column.kind === 'enum' ? '筛选' : '搜索') + column.label;
      return '<th scope="col"><div class="table-header-cell"><span>' + column.label + '</span><div class="table-header-actions"><button type="button" class="table-header-button' + (spaceAssetFilterActive(column.key) ? ' is-active' : '') + '" data-space-asset-filter="' + column.key + '" aria-label="' + label + '" title="' + label + '" aria-expanded="false" aria-controls="space-assets-filter-panel">' + spaceAssetControlIcon(column.kind) + '</button></div></div></th>';
    }).join('') + '<th scope="col">操作</th></tr></thead>';
    const table = '<div class="space-portrait-table-wrap" tabindex="0" aria-label="空间资产明细，可横向和纵向滚动"><table class="space-portrait-table space-portrait-assets-table">' + header + '<tbody>' + (rows.length ? rows.map(function (item) {
      const enabled = item.collection === '开启';
      return '<tr><td><button class="space-portrait-switch' + (enabled ? ' is-on' : '') + '" type="button" data-space-collection="' + escapeHtml(item.id) + '" aria-pressed="' + enabled + '" aria-label="' + escapeHtml(item.name) + '采集开关">' + (enabled ? '开启' : '关闭') + '</button></td>' +
        '<td>' + escapeHtml(item.assetId) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(item.shortName) + '</td><td>' + escapeHtml(item.ip) + '</td><td>' + escapeHtml(item.type) + '</td><td>' + escapeHtml(item.status) + '</td><td>' + escapeHtml(item.operatingStatus) + '</td><td>' + escapeHtml(item.domain) + '</td><td>' + (item.device ? '<button type="button" class="space-portrait-link" data-space-open-asset-id="' + escapeHtml(item.id) + '">查看详情</button>' : '<span>待识别</span>') + '</td></tr>';
    }).join("") : '<tr><td colspan="10">' + renderSpaceEmpty("没有匹配的资产", "请调整或清除筛选条件。") + '</td></tr>') + '</tbody></table></div>';
    const editor = '<form id="space-assets-filter-panel" class="table-header-filter-panel space-assets-filter-panel" data-space-assets-filter-panel aria-label="空间资产筛选" popover="manual" hidden></form>';
    return toolbar + portraitPanel("空间资产明细", conditions + editor + table + renderSpacePortraitPagination(filtered.length, spaceAssetsPage, pages), "space-portrait-assets-panel");
  }

  function renderSpacePortraitBehavior(snapshot) {
    return window.PortraitBehaviors.render(snapshot.behaviors, { scope: "space", scopeId: activeSite.id, period: spaceBehaviorRange });
  }

  function renderSpacePortraitAlerts(snapshot) {
    return '<div class="portrait-alert-view">' + window.PortraitCharts.alarmSummary(snapshot.alerts) + window.PlatformAlarmUI.viewMarkup({ siteId: activeSite.id }) + '</div>';
  }

  function renderSpacePortraitVulnerability(snapshot) {
    return window.PortraitVulnerability.render(snapshot, activeSite);
  }

  function renderSpacePortrait() {
    const modal = document.querySelector("[data-space-portrait-modal]");
    const content = document.querySelector("[data-space-portrait-content]");
    const context = document.querySelector("[data-space-portrait-context]");
    const kpis = document.querySelector("[data-space-portrait-kpis]");
    if (!modal || modal.hidden || !content || !context || !kpis) return;
    const assetsScroll = content.querySelector('.space-portrait-assets-panel .space-portrait-table-wrap');
    const assetsScrollLeft = assetsScroll ? assetsScroll.scrollLeft : 0;
    closeSpaceAssetFilter(false);
    const snapshot = getSpacePortraitSnapshot();
    modal.dataset.activeTab = activeSpacePortraitTab;
    context.textContent = getSiteLabel(activeSite);
    renderSpacePortraitTabs();
    renderSpacePortraitSidebar(snapshot);
    kpis.hidden = activeSpacePortraitTab !== "overview";
    const metricIcons = ["shield", "monitor", "pulse", "platform", "lock", "link"];
    kpis.innerHTML = kpis.hidden ? "" : snapshot.metrics.map(function (metric, index) { return '<div><strong>' + metric[1] + '</strong><span>' + metric[0] + '</span>' + spaceOverviewIcon(metricIcons[index]) + '</div>'; }).join("");
    if (activeSpacePortraitTab === "assets") content.innerHTML = renderSpacePortraitAssets(snapshot);
    else if (activeSpacePortraitTab === "behavior") content.innerHTML = renderSpacePortraitBehavior(snapshot);
    else if (activeSpacePortraitTab === "alerts") content.innerHTML = renderSpacePortraitAlerts(snapshot);
    else if (activeSpacePortraitTab === "vulnerability") content.innerHTML = renderSpacePortraitVulnerability(snapshot);
    else content.innerHTML = renderSpacePortraitOverview(snapshot);
    if (activeSpacePortraitTab === 'vulnerability') window.PortraitVulnerability.bind(content, { onOpenAsset: function (assetId, trigger) {
      const device = deviceRegistry.get(assetId);
      if (!device || !getSpacePortraitAssets().some(asset => asset.id === device.id)) { showToast("当前资产画像暂不可用。"); return; }
      openAssetPortrait(device, "vulnerability", trigger, null, "space");
    } });
    if (activeSpacePortraitTab !== 'assets') {
      content.querySelectorAll('.asset-portrait-pagination, .space-portrait-pagination').forEach(pager => pager.remove());
      window.PlatformAlarmUI.initViews(content, { resolveAsset: id => deviceRegistry.get(id) });
      window.PortraitCharts.bindAlarmSummary(content, snapshot.alerts);
      content.querySelectorAll('table:not(.pb-table):not(.pv-table)').forEach(table => window.PlatformContentLayers.paginate(table));
    }
    const nextAssetsScroll = content.querySelector('.space-portrait-assets-panel .space-portrait-table-wrap');
    if (nextAssetsScroll) nextAssetsScroll.scrollLeft = assetsScrollLeft;
    content.scrollTop = 0;
  }

  function openSpacePortrait() {
    const modal = document.querySelector("[data-space-portrait-modal]");
    if (!modal || activeTopologyMode !== "site") return;
    spacePortraitReturnTarget = document.querySelector("[data-topology-viewport]");
    activeSpacePortraitTab = "overview";
    spaceAssetsMode = "known";
    spaceAssetsPage = 1;
    spaceAssetsFilters = {};
    spaceAlertLevel = "all";
    spaceAlertSearch = "";
    spaceBehaviorRange = "week";
    spaceBehaviorFilterOpen = false;
    spaceBehaviorCategory = "all";
    closeTopologyFilter(false);
    closeAssetContextMenu(false);
    closeAssetPortrait(false);
    closeAssetConfig();
    modal.hidden = false;
    modal.dataset.presentation = "modal";
    renderSpacePortrait();
    window.PlatformContentLayers.open(modal, { trigger: spacePortraitReturnTarget, onClose: closeSpacePortrait, focus: modal.querySelector('[data-space-portrait-close="button"]') });
    const closeButton = modal.querySelector('[data-space-portrait-close="button"]');
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeSpacePortrait(restoreFocus) {
    const modal = document.querySelector("[data-space-portrait-modal]");
    if (!modal || modal.hidden) return;
    closeSpaceAssetFilter(false);
    window.PlatformContentLayers.close(modal, restoreFocus);
    modal.hidden = true;
    if (restoreFocus !== false && spacePortraitReturnTarget && spacePortraitReturnTarget.isConnected) {
      spacePortraitReturnTarget.focus({ preventScroll: true });
    }
    spacePortraitReturnTarget = null;
  }

  function enterTopology(trigger) {
    const detail = document.querySelector('[data-topology-detail-view]');
    if (detail.hidden) overviewReturnTarget = trigger || document.activeElement;
    document.querySelectorAll('[data-overview-scene]').forEach(panel => { panel.hidden = true; });
    detail.hidden = false;
    document.querySelector(".overview-main-layout").classList.add("is-detail");
    closeOverviewIssues(false);
    const select = document.querySelector('[data-topology-site-select]');
    select.innerHTML = sites.map(site => '<option value="' + escapeHtml(site.id) + '">' + escapeHtml(getSiteLabel(site)) + '</option>').join('') + '<option value="backbone">传输网管网</option>';
    select.value = activeTopologyMode === 'backbone' ? 'backbone' : activeSite.id;
  }

  function openDetail(siteId, domainKey, trigger) {
    const site = sites.find(function (item) { return item.id === siteId; });
    if (!site) return;
    activeTopologyMode = "site";
    activeSite = site;
    activeDomain = getDomainKeys(site).includes(domainKey) ? domainKey : getDomainKeys(site)[0];

    const assetView = document.querySelector("[data-asset-drilldown-view]");
    enterTopology(trigger);
    if (assetView) assetView.hidden = true;
    closeTopologyFilter(false);
    closeTopologyContextMenu();
    closeAssetContextMenu(false);
    closeAssetPortrait(false);
    closeSpacePortrait(false);
    assetViewReturnTarget = null;

    updateDetailInspectorLayout(site);
    updateDetailHeader(site);
    renderTopology(site);
    updateDomainSelection(activeDomain, false);
    resetTopologyTransform();
    document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
  }

  function openBackboneDetail(trigger) {
    activeTopologyMode = "backbone";
    activeDomain = "backbone";

    const assetView = document.querySelector("[data-asset-drilldown-view]");
    enterTopology(trigger);
    if (assetView) assetView.hidden = true;
    closeTopologyFilter(false);
    closeTopologyContextMenu();
    closeAssetContextMenu(false);
    closeAssetPortrait(false);
    closeSpacePortrait(false);
    assetViewReturnTarget = null;

    updateDetailInspectorLayout(backboneTopology);
    updateDetailHeader(backboneTopology);
    renderTopology(backboneTopology);
    backboneOperations.updateMarkers();
    resetTopologyTransform();
    document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
  }

  function closeDetail() {
    window.NetworkTopology.clear();
    backboneOperations.close(false);
    document.querySelector(".overview-main-layout").classList.remove("is-detail");
    const detail = document.querySelector("[data-topology-detail-view]");
    const assetView = document.querySelector("[data-asset-drilldown-view]");
    document.querySelectorAll('[data-overview-scene]').forEach(panel => { panel.hidden = false; });
    if (detail) detail.hidden = true;
    if (assetView) assetView.hidden = true;
    closeTopologyFilter(false);
    closeTopologyContextMenu();
    closeAssetContextMenu(false);
    closeAssetPortrait(false);
    closeSpacePortrait(false);
    assetViewReturnTarget = null;
    closeAssetConfig();
    if (overviewReturnTarget && overviewReturnTarget.isConnected) overviewReturnTarget.focus({ preventScroll: true });
    overviewReturnTarget = null;
  }

  function openAlertDetail(alert, trigger) {
    return window.PlatformAlarmUI.openDetail(alert, trigger);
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
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeAssetConfig() {
    const modal = document.querySelector("[data-config-modal]");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (configReturnTarget && configReturnTarget.isConnected) configReturnTarget.focus({ preventScroll: true });
    configReturnTarget = null;
  }

  function saveAssetConfig() {
    const device = deviceRegistry.get(activeDeviceId);
    if (device) {
      const inputs = Array.from(document.querySelectorAll("[data-config-fields] input"));
      device.configProfile.forEach(function (field, index) {
        if (inputs[index]) field.value = inputs[index].value.trim();
      });
    }
    closeAssetConfig();
    showToast((device ? device.name : "当前资产") + "的配置已更新；未下发设备。");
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
    document.addEventListener("pointerdown", function (event) {
      if (spaceAssetsFilterField && !event.target.closest('[data-space-assets-filter-panel], [data-space-asset-filter], [data-space-filter-toggle]')) closeSpaceAssetFilter(false);
    });
    document.addEventListener("input", function (event) {
      if (!event.target.matches('[data-space-assets-option-search]')) return;
      const query = event.target.value.trim().toLocaleLowerCase();
      const panel = event.target.closest('[data-space-assets-filter-panel]');
      const options = Array.from(panel.querySelectorAll('[data-space-assets-option]'));
      options.forEach(function (option) { option.hidden = !option.textContent.toLocaleLowerCase().includes(query); });
      panel.querySelector('[data-space-assets-option-empty]').hidden = !options.length || options.some(function (option) { return !option.hidden; });
      window.TableFilterPopover.position(panel, spaceAssetsFilterTrigger);
    });
    document.addEventListener("submit", function (event) {
      if (!event.target.matches('[data-space-assets-filter-panel]')) return;
      event.preventDefault();
      const field = SPACE_ASSET_COLUMNS.find(function (column) { return column.key === spaceAssetsFilterField; });
      if (!field) return;
      const panel = event.target;
      const value = field.kind === 'enum' ? Array.from(panel.querySelectorAll('[data-space-assets-option-value]:checked')).map(function (input) { return input.value; }) : panel.querySelector('[data-space-assets-filter-text]').value.trim();
      if (value.length) spaceAssetsFilters[field.key] = value;
      else delete spaceAssetsFilters[field.key];
      spaceAssetsPage = 1;
      renderSpacePortrait();
      document.querySelector('[data-space-asset-filter="' + field.key + '"]').focus({ preventScroll: true });
    });
    document.addEventListener("click", function (event) {
      const topologyAlarm = event.target.closest('[data-topology-asset-alarms]');
      if (topologyAlarm) {
        const device = deviceRegistry.get(topologyAlarm.dataset.topologyAssetAlarms);
        if (device) {
          closeTopologyContextMenu();
          closeAssetContextMenu(false);
          updateSelectedDevice(device.id);
          openAssetPortrait(device, "alerts", topologyAlarm);
        }
        return;
      }
      const assetFilter = event.target.closest('[data-space-asset-filter]');
      if (assetFilter) {
        openSpaceAssetFilter(assetFilter.dataset.spaceAssetFilter, assetFilter.closest('[data-space-assets-filter-panel]') ? spaceAssetsFilterTrigger : assetFilter);
        return;
      }
      if (event.target.closest('[data-space-assets-filter-close]')) { closeSpaceAssetFilter(true); return; }
      if (event.target.closest('[data-space-assets-filter-back]')) { openSpaceAssetFilter('fields', spaceAssetsFilterTrigger); return; }
      const clearAssetFilter = event.target.closest('[data-space-assets-clear-filter]');
      if (clearAssetFilter) {
        const field = clearAssetFilter.dataset.spaceAssetsClearFilter;
        delete spaceAssetsFilters[field];
        spaceAssetsPage = 1;
        renderSpacePortrait();
        document.querySelector('[data-space-asset-filter="' + field + '"]').focus({ preventScroll: true });
        return;
      }
      const overviewIssuesOpen = event.target.closest("[data-overview-issues-open]");
      if (overviewIssuesOpen) { openOverviewIssues(overviewIssuesOpen); return; }
      const detailIssuesOpen = event.target.closest("[data-detail-status]");
      if (detailIssuesOpen) { openOverviewIssues(detailIssuesOpen, getActiveTopology()); return; }
      if (event.target.closest("[data-overview-issues-close]")) { closeOverviewIssues(); return; }
      const spaceClose = event.target.closest("[data-space-portrait-close]");
      if (spaceClose) {
        closeSpacePortrait();
        return;
      }
      const spaceTab = event.target.closest("[data-space-portrait-tab]");
      if (spaceTab) {
        activeSpacePortraitTab = spaceTab.dataset.spacePortraitTab;
        renderSpacePortrait();
        return;
      }
      const spaceAssetsModeButton = event.target.closest("[data-space-assets-mode]");
      if (spaceAssetsModeButton) {
        spaceAssetsMode = spaceAssetsModeButton.dataset.spaceAssetsMode;
        spaceAssetsPage = 1;
        spaceAssetsFilters = {};
        renderSpacePortrait();
        return;
      }
      const spacePage = event.target.closest("[data-space-assets-page]");
      if (spacePage) {
        spaceAssetsPage += spacePage.dataset.spaceAssetsPage === "next" ? 1 : -1;
        renderSpacePortrait();
        return;
      }
      const spaceFilterToggle = event.target.closest("[data-space-filter-toggle]");
      if (spaceFilterToggle) {
        if (activeSpacePortraitTab === "behavior") spaceBehaviorFilterOpen = !spaceBehaviorFilterOpen;
        else { openSpaceAssetFilter('fields', spaceFilterToggle); return; }
        renderSpacePortrait();
        return;
      }
      const spaceAlertSearchButton = event.target.closest("[data-space-alert-search-submit]");
      if (spaceAlertSearchButton) {
        spaceAlertSearch = document.querySelector("[data-space-alert-search-input]").value;
        renderSpacePortrait();
        return;
      }
      const spaceCollection = event.target.closest("[data-space-collection]");
      if (spaceCollection) {
        const id = spaceCollection.dataset.spaceCollection;
        if (spaceAssetsMode === "known") {
          if (spaceCollectionDisabled.has(id)) spaceCollectionDisabled.delete(id);
          else spaceCollectionDisabled.add(id);
          renderSpacePortrait();
          showToast("采集开关状态已更新。");
        } else {
          showToast("未知资产完成识别后才可开启采集。");
        }
        return;
      }
      const spaceOpenAsset = event.target.closest("[data-space-open-asset-id]");
      if (spaceOpenAsset) {
        const device = deviceRegistry.get(spaceOpenAsset.dataset.spaceOpenAssetId);
        if (device) {
          openAssetPortrait(device, "overview", spaceOpenAsset, null, 'modal');
        }
        return;
      }
      const spaceRange = event.target.closest("[data-space-behavior-range]");
      if (spaceRange) {
        spaceBehaviorRange = spaceRange.dataset.spaceBehaviorRange;
        renderSpacePortrait();
        return;
      }
      if (event.target.closest("[data-space-refresh]")) {
        renderSpacePortrait();
        showToast("当前空间画像已刷新。");
        return;
      }
      if (event.target.closest("[data-space-reset]")) {
        spaceAssetsFilters = {};
        spaceAssetsPage = 1;
        spaceAlertLevel = "all";
        spaceAlertSearch = "";
        spaceBehaviorRange = "week";
        spaceBehaviorCategory = "all";
        renderSpacePortrait();
        return;
      }
      if (event.target.closest("[data-space-batch-confirm]")) {
        const selected = Array.from(document.querySelectorAll('[data-space-alert-select-id]:checked')).map(function (input) { return input.dataset.spaceAlertSelectId; });
        const pending = selected.filter(function (id) { const alert = getPortraitAlertById(id); return alert && alert.status === "未确认"; });
        if (!pending.length) {
          showToast(selected.length ? "所选告警已确认，无需重复确认。" : "请先勾选需要确认的告警。");
          return;
        }
        const dialog = document.querySelector("[data-asset-alert-confirm-modal]");
        pendingPortraitAlertId = "";
        pendingSpaceAlertIds = pending;
        portraitAlertConfirmReturnTarget = event.target;
        document.querySelector("[data-asset-alert-confirm-message]").textContent = "确认所选 " + pending.length + " 条告警后，它们将进入处置中状态。";
        dialog.hidden = false;
        dialog.querySelector("[data-asset-alert-confirm-submit]").focus({ preventScroll: true });
        return;
      }
      if (event.target.closest("[data-space-batch-dispose]")) {
        showToast("批量处置暂不可用。");
        return;
      }
      const assetMenuAction = event.target.closest("[data-asset-menu-action]");
      if (assetMenuAction) {
        triggerAssetMenuAction(assetMenuAction);
        return;
      }
      const topologyMenuAction = event.target.closest("[data-topology-menu-action]");
      if (topologyMenuAction) {
        triggerTopologyMenuAction(topologyMenuAction);
        return;
      }
      if (!event.target.closest("[data-topology-context-menu]")) closeTopologyContextMenu();
      if (!event.target.closest("[data-asset-context-menu]")) closeAssetContextMenu(false);

      const resultTab = event.target.closest("[data-pgd-assessment-tab]");
      if (resultTab) assetAssessmentTab = resultTab.dataset.pgdAssessmentTab;
      const scanButton = event.target.closest("[data-portrait-vulnerability-scan]");
      if (scanButton) { openAssetBaselineConfirm(scanButton, "vulnerability"); return; }
      const assetBaselineCheck = event.target.closest("[data-portrait-baseline-check]");
      if (assetBaselineCheck) {
        openAssetBaselineConfirm(assetBaselineCheck);
        return;
      }

      if (event.target.closest("[data-asset-baseline-cancel]")) {
        closeAssetBaselineConfirm();
        return;
      }

      if (event.target.closest("[data-asset-baseline-submit]")) {
        confirmAssetBaseline();
        return;
      }

      const historyPageButton = event.target.closest("[data-asset-baseline-history-page]");
      if (historyPageButton && !historyPageButton.disabled) {
        const device = deviceRegistry.get(assetPortraitDeviceId);
        if (device) {
          assetBaselineHistoryPage = Number(historyPageButton.dataset.assetBaselineHistoryPage);
          renderAssetBaselineHistory(device);
        }
        return;
      }

      const portraitAlertConfirmClose = event.target.closest("[data-asset-alert-confirm-close]");
      if (portraitAlertConfirmClose) {
        closePortraitAlertConfirm();
        return;
      }

      const portraitAlertConfirmSubmit = event.target.closest("[data-asset-alert-confirm-submit]");
      if (portraitAlertConfirmSubmit) {
        confirmPortraitAlert();
        return;
      }

      const portraitAlertConfirm = event.target.closest("[data-portrait-alert-confirm]");
      if (portraitAlertConfirm) {
        openPortraitAlertConfirm(portraitAlertConfirm.dataset.portraitAlertConfirm, portraitAlertConfirm);
        return;
      }

      const portraitAlertDispose = event.target.closest("[data-portrait-alert-dispose]");
      if (portraitAlertDispose) {
        const alert = getPortraitAlertById(portraitAlertDispose.dataset.portraitAlertDispose);
        showToast(alert ? "“" + alert.title + "”的处置暂不可用。" : "告警处置暂不可用。");
        return;
      }

      const portraitAlertQuery = event.target.closest("[data-portrait-alert-query]");
      if (portraitAlertQuery) {
        const alert = getPortraitAlertById(portraitAlertQuery.dataset.portraitAlertQuery);
        if (alert) openAlertDetail(alert, portraitAlertQuery);
        else showToast('告警查询暂不可用。');
        return;
      }

      const portraitRefresh = event.target.closest("[data-portrait-refresh]");
      if (portraitRefresh) {
        const device = deviceRegistry.get(assetPortraitDeviceId);
        if (device) renderAssetPortrait(device);
        showToast("当前资产画像数据已刷新。");
        return;
      }

      const portraitPlaceholder = event.target.closest("[data-portrait-placeholder]");
      if (portraitPlaceholder) {
        showToast("“" + portraitPlaceholder.dataset.portraitPlaceholder + "”暂不可用。");
        return;
      }

      const portraitClose = event.target.closest("[data-asset-portrait-close]");
      if (portraitClose) {
        closeAssetPortrait();
        return;
      }

      const portraitTab = event.target.closest("[data-asset-portrait-tab]");
      if (portraitTab) {
        const device = deviceRegistry.get(assetPortraitDeviceId);
        if (device) {
          closeAssetBaselineConfirm(false);
          activeAssetPortraitTab = portraitTab.dataset.assetPortraitTab;
          renderAssetPortrait(device);
        }
        return;
      }

      const gatewayAlarmTab = event.target.closest("[data-gateway-alarm-tab]");
      if (gatewayAlarmTab) {
        const device = deviceRegistry.get(assetPortraitDeviceId);
        const next = gatewayAlarmTab.dataset.gatewayAlarmTab;
        if (device && window.PortraitGatewayData.isGateway(device) && ["transmission", "security"].includes(next)) {
          gatewayPortraitAlarmTab = next;
          assetPortraitSelectedAlertId = "";
          renderAssetPortrait(device);
          document.querySelector('[data-gateway-alarm-tab="' + next + '"]')?.focus({ preventScroll:true });
        }
        return;
      }

      const portraitModelSection = event.target.closest("[data-portrait-model-section]");
      if (portraitModelSection) {
        const content = document.querySelector("[data-asset-portrait-content]");
        const section = document.getElementById(portraitModelSection.dataset.portraitModelSection);
        if (content && section) content.scrollTo({ top: Math.max(0, section.offsetTop - 12), behavior: "smooth" });
        return;
      }

      const filterOpen = event.target.closest("[data-topology-filter-open]");
      if (filterOpen) {
        openTopologyFilter(filterOpen);
        return;
      }

      const filterClose = event.target.closest("[data-topology-filter-close]");
      if (filterClose) {
        closeTopologyFilter();
        return;
      }

      const filterTab = event.target.closest("[data-topology-filter-tab]");
      if (filterTab) {
        topologyFilterMode = filterTab.dataset.topologyFilterTab;
        topologyFilterPage = 1;
        syncTopologyFilterControls();
        renderTopologyFilterResults();
        return;
      }

      const filterPageButton = event.target.closest("[data-filter-page]");
      if (filterPageButton) {
        topologyFilterPage += filterPageButton.dataset.filterPage === "previous" ? -1 : 1;
        renderTopologyFilterResults();
        return;
      }

      const filterLocateButton = event.target.closest("[data-filter-locate-device]");
      if (filterLocateButton) {
        const deviceId = filterLocateButton.dataset.filterLocateDevice;
        closeTopologyFilter();
        updateSelectedDevice(deviceId);
        return;
      }

      const assetViewLink = event.target.closest("[data-open-asset-view]");
      if (assetViewLink) {
        event.preventDefault();
        openAssetDrilldown(assetViewLink.dataset.openAssetView, assetViewLink);
        return;
      }

      if (event.target.closest("[data-back-topology]")) {
        closeAssetDrilldown();
        return;
      }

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

      const backboneScroll = event.target.closest("[data-backbone-scroll]");
      if (backboneScroll) {
        const track = document.querySelector("[data-backbone-overview-track]");
        if (track) track.scrollBy({ left: Number(backboneScroll.dataset.backboneScroll) * track.clientWidth, behavior: "auto" });
        updateBackboneScrollControls();
        return;
      }

      if (event.target.closest("[data-open-backbone-topology]")) {
        openBackboneDetail(event.target.closest('[data-open-backbone-topology]'));
        return;
      }

      const openDomainButton = event.target.closest("[data-open-site-id][data-open-domain]");
      if (openDomainButton) {
        openDetail(openDomainButton.dataset.openSiteId, openDomainButton.dataset.openDomain, openDomainButton);
        return;
      }

      const siteIssues = event.target.closest('[data-site-issues]');
      if (siteIssues) {
        if (!siteIssues.disabled) openSiteIssues(siteIssues.dataset.siteIssues, siteIssues);
        return;
      }
      const issueCard = event.target.closest("[data-issue-site-id][data-issue-domain]");
      if (issueCard) {
        let trigger = issueCard;
        if (issueCard.closest("[data-overview-issues-drawer]")) { trigger = overviewIssuesReturnTarget; closeOverviewIssues(false); }
        const issueModal = issueCard.closest('[data-site-issues-modal]');
        if (issueModal) {
          trigger = issueModal.issueReturnTarget;
          window.PlatformContentLayers.close(issueModal);
          issueModal.remove();
        }
        if (!document.querySelector("[data-topology-detail-view]").hidden) {
          if (activeSite.id !== issueCard.dataset.issueSiteId) {
            openDetail(issueCard.dataset.issueSiteId, issueCard.dataset.issueDomain, trigger);
          } else {
            updateDomainSelection(issueCard.dataset.issueDomain, false);
          }
        } else {
          openDetail(issueCard.dataset.issueSiteId, issueCard.dataset.issueDomain, trigger);
        }
        focusTopologyIssue(issueCard.dataset.issueId);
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
        openDetail(cityCard.dataset.siteId, "operations", cityCard);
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

      if (event.target.closest("[data-refresh-page]")) {
        const updatedTime = document.querySelector("[data-page-updated-time]");
        if (updatedTime) updatedTime.textContent = formatNow();
        showToast("页面数据已刷新；正式数据需接入资产台账和规则判定结果。" );
      }
    });

    document.addEventListener("change", function (event) {
      if (event.target.matches('[data-topology-site-select]')) {
        if (event.target.value === 'backbone') openBackboneDetail(event.target);
        else openDetail(event.target.value, 'operations', event.target);
        return;
      }
      if (event.target.matches("[data-space-behavior-category]")) {
        spaceBehaviorCategory = event.target.value;
        renderSpacePortrait();
        return;
      }
      if (event.target.matches("[data-space-page-size]")) {
        spaceAssetsPageSize = Number(event.target.value) || 20;
        spaceAssetsPage = 1;
        renderSpacePortrait();
        return;
      }
      if (event.target.matches("[data-space-page-jump]")) {
        spaceAssetsPage = Number(event.target.value) || 1;
        renderSpacePortrait();
        return;
      }
      if (event.target.matches("[data-space-alert-level]")) {
        spaceAlertLevel = event.target.value;
        renderSpacePortrait();
        return;
      }
      if (event.target.matches("[data-portrait-alert-trend-dimension]")) {
        const labels = { severity: "按告警等级", type: "按告警类型", status: "按处理状态" };
        const profiles = {
          severity: [36, 54, 32, 70, 48, 42, 60],
          type: [48, 31, 62, 45, 72, 38, 55],
          status: [28, 46, 58, 40, 64, 52, 34]
        };
        const dimension = event.target.value;
        const chart = event.target.closest(".asset-portrait-panel").querySelector(".is-alert-trend");
        const device = deviceRegistry.get(assetPortraitDeviceId);
        const hasAlerts = device && getPortraitDeviceAlerts(device).length > 0;
        if (chart) {
          chart.setAttribute("aria-label", "近一周" + labels[dimension] + "统计趋势");
          Array.from(chart.children).forEach(function (bar, index) {
            bar.style.setProperty("--trend-height", (hasAlerts ? profiles[dimension][index] : 4) + "%");
          });
        }
        showToast("告警趋势已切换为“" + labels[dimension] + "”。");
        return;
      }
      if (event.target.matches("[data-topology-state-filter]")) {
        if (event.target.checked) topologyFilterState.nodeStates.add(event.target.value);
        else topologyFilterState.nodeStates.delete(event.target.value);
        topologyFilterPage = 1;
        applyTopologyFilter();
        return;
      }
      if (event.target.matches("[data-topology-scope-filter]")) {
        if (event.target.checked) topologyFilterState.scopes.add(event.target.value);
        else topologyFilterState.scopes.delete(event.target.value);
        topologyFilterPage = 1;
        applyTopologyFilter();
        return;
      }
      if (event.target.matches("[data-topology-highlight-links]")) {
        topologyFilterState.highlightManualLinks = event.target.checked;
        applyTopologyFilter();
        return;
      }
      if (event.target.matches("[data-filter-page-size]")) {
        topologyFilterPageSize = Number(event.target.value) || 20;
        topologyFilterPage = 1;
        renderTopologyFilterResults();
        return;
      }
      if (event.target.matches("[data-filter-page-jump]")) {
        topologyFilterPage = Number(event.target.value) || 1;
        renderTopologyFilterResults();
      }
    });

    document.addEventListener("keydown", function (event) {
      const gatewayAlarmTab = event.target.closest("[data-gateway-alarm-tab]");
      if (gatewayAlarmTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        const next = event.key === "Home" ? "transmission" : event.key === "End" ? "security" : gatewayAlarmTab.dataset.gatewayAlarmTab === "transmission" ? "security" : "transmission";
        document.querySelector('[data-gateway-alarm-tab="' + next + '"]')?.click();
        return;
      }
      if (event.key === "Escape" && spaceAssetsFilterField) {
        event.preventDefault(); event.stopImmediatePropagation(); closeSpaceAssetFilter(true); return;
      }
      if (event.key === "Enter" && event.target.matches('[data-space-page-jump]')) {
        event.preventDefault(); event.target.dispatchEvent(new Event('change', { bubbles: true })); return;
      }
      const overviewDrawer = document.querySelector("[data-overview-issues-drawer]");
      if (!overviewDrawer.hidden) {
        if (event.key === "Escape") { event.preventDefault(); closeOverviewIssues(); return; }
        if (event.key === "Tab") {
          const items = Array.from(overviewDrawer.querySelectorAll("button:not(:disabled)"));
          const first = items[0], last = items.at(-1), active = document.activeElement;
          if (!overviewDrawer.contains(active) || event.shiftKey && active === first || !event.shiftKey && active === last) {
            event.preventDefault(); (event.shiftKey ? last : first).focus();
          }
          return;
        }
      }
      const modal = document.querySelector("[data-config-modal]");
      const assetView = document.querySelector("[data-asset-drilldown-view]");
      const filterDrawer = document.querySelector("[data-topology-filter-drawer]");
      const contextMenu = document.querySelector("[data-topology-context-menu]");
      const assetContextMenu = document.querySelector("[data-asset-context-menu]");
      const assetPortrait = document.querySelector("[data-asset-portrait-modal]");
      const assetBaselineConfirm = document.querySelector("[data-asset-baseline-confirm]");
      const spacePortrait = document.querySelector("[data-space-portrait-modal]");
      const portraitAlertConfirm = document.querySelector("[data-asset-alert-confirm-modal]");
      const openMenu = assetContextMenu && !assetContextMenu.hidden ? assetContextMenu : contextMenu && !contextMenu.hidden ? contextMenu : null;
      if (openMenu && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        const items = Array.from(openMenu.querySelectorAll("button")).filter(function (item) { return !item.hidden; });
        const index = items.indexOf(document.activeElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
        if (items[next]) items[next].focus({ preventScroll: true });
        return;
      }
      if (openMenu && event.key === "Tab") {
        closeTopologyContextMenu(true);
        closeAssetContextMenu(true);
        return;
      }
      if (event.key === "Tab" && spacePortrait && !spacePortrait.hidden && (!portraitAlertConfirm || portraitAlertConfirm.hidden)) {
        const focusable = Array.from(spacePortrait.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled)")).filter(function (element) {
          return element.getClientRects().length > 0;
        });
        if (focusable.length) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (!spacePortrait.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (event.key === "Escape" && assetBaselineConfirm && !assetBaselineConfirm.hidden) {
        closeAssetBaselineConfirm();
      } else if (event.key === "Escape" && portraitAlertConfirm && !portraitAlertConfirm.hidden) {
        closePortraitAlertConfirm();
      } else if (event.key === "Escape" && contextMenu && !contextMenu.hidden) {
        closeTopologyContextMenu(true);
      } else if (event.key === "Escape" && assetContextMenu && !assetContextMenu.hidden) {
        closeAssetContextMenu(true);
      } else if (event.key === "Escape" && assetPortrait && !assetPortrait.hidden) {
        closeAssetPortrait();
      } else if (event.key === "Escape" && spacePortrait && !spacePortrait.hidden) {
        closeSpacePortrait();
      } else if (event.key === "Escape" && modal && !modal.hidden) {
        closeAssetConfig();
      } else if (event.key === "Escape" && assetView && !assetView.hidden) {
        closeAssetDrilldown();
      } else if (event.key === "Escape" && filterDrawer && !filterDrawer.hidden) {
        closeTopologyFilter();
      }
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
      if (event.target.closest("[data-network-graph]")) return;
      if (!event.ctrlKey) return;
      event.preventDefault();
      closeTopologyContextMenu();
      closeAssetContextMenu(false);
      setTopologyScale(topologyScale + (event.deltaY < 0 ? TOPOLOGY_SCALE_STEP : -TOPOLOGY_SCALE_STEP));
    }, { passive: false });

    viewport.addEventListener("contextmenu", function (event) {
      if (event.target.closest("[data-network-graph]")) return;
      if (!["site", "backbone"].includes(activeTopologyMode)) return;
      const assetButton = event.target.closest("[data-device-id]");
      if (assetButton && !assetButton.disabled) {
        openAssetContextMenu(event, assetButton, viewport);
        return;
      }
      if (event.target.closest("button, a, input, select, label")) return;
      openTopologyContextMenu(event, viewport);
    });

    viewport.addEventListener("keydown", function (event) {
      if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
      event.preventDefault();
      const target = event.target.closest("[data-device-id]") || viewport;
      const bounds = target.getBoundingClientRect();
      const menuEvent = { clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2, preventDefault: function () {} };
      if (target !== viewport) openAssetContextMenu(menuEvent, target, viewport);
      else openTopologyContextMenu(menuEvent, viewport);
    });

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;

    viewport.addEventListener("pointerdown", function (event) {
      if (event.target.closest("[data-network-graph]")) return;
      if (event.button !== 0 || event.target.closest("button")) return;
      closeTopologyContextMenu();
      closeAssetContextMenu(false);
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
    window.addEventListener('platform-alarms-changed', () => {
      const topology = getActiveTopology();
      topology.alerts = window.PlatformProvinceAlarms.list({ siteId: topology.id }).filter(alert => isSiteAlertVisible(topology, alert));
      const assetPortrait = document.querySelector("[data-asset-portrait-modal]");
      if (!assetPortrait.hidden && activeAssetPortraitTab === "overview") {
        const device = deviceRegistry.get(assetPortraitDeviceId);
        if (device) renderAssetPortrait(device);
      }
      if (!document.querySelector("[data-space-portrait-modal]").hidden && activeSpacePortraitTab === "overview") renderSpacePortrait();
    });
    backboneOperations.configure({
      isBackbone: function () {
        const device = deviceRegistry.get(assetPortraitDeviceId || activeDeviceId);
        return !document.querySelector("[data-topology-detail-view]").hidden && (activeTopologyMode === "backbone" || device?.domain === "backbone");
      },
      getAssets: function () { return getCurrentTopologyAssets().filter(asset => asset.domain === "backbone"); },
      getLinks: function () {
        const ids = new Set(getCurrentTopologyAssets().filter(asset => asset.domain === "backbone").map(asset => asset.id));
        return getTopologyLinks(getActiveTopology()).filter(edge => ids.has(edge.sourceId) || ids.has(edge.targetId));
      },
      getView: function () { return window.NetworkTopology.getView(); },
      setView: function (view) { window.NetworkTopology.setView(view); },
      openPortrait: function (device, tabKey, trigger) {
        const portrait = document.querySelector("[data-asset-portrait-modal]");
        if (!portrait.hidden && assetPortraitDeviceId === device.id) {
          activeAssetPortraitTab = tabKey;
          renderAssetPortrait(device);
          const tab = portrait.querySelector('[data-asset-portrait-tab="' + tabKey + '"]');
          if (tab) tab.focus({ preventScroll: true });
        } else openAssetPortrait(device, tabKey, trigger);
      },
      rebuild: function () {
        const selectedId = activeDeviceId;
        renderTopology(getActiveTopology());
        if (deviceRegistry.has(selectedId)) updateSelectedDevice(selectedId);
      },
      refresh: function () {
        const bookmark = backboneOperations.focusBookmark();
        backboneOperations.updateMarkers();
        window.NetworkTopology.confirmations();
        updateDetailHeader(getActiveTopology());
        const portrait = document.querySelector("[data-asset-portrait-modal]");
        if (!portrait.hidden && assetPortraitDeviceId) renderAssetPortrait(deviceRegistry.get(assetPortraitDeviceId));
        backboneOperations.restoreBookmark(bookmark);
      },
      toast: showToast
    });
    updatePrototypeScale();
    window.requestAnimationFrame(updatePrototypeScale);
    renderArchitecture();
    renderOverviewIssues();
    window.NetworkTopology.configure({
      select: function (id) { closeTopologyContextMenu(); closeAssetContextMenu(false); updateSelectedDevice(id); },
      context: function (id, event, button) { if (button) openAssetContextMenu(event, button, document.querySelector('[data-topology-viewport]')); },
      canvasContext: function (event) { openTopologyContextMenu(event, document.querySelector('[data-topology-viewport]')); },
      dismiss: function () { closeTopologyContextMenu(); closeAssetContextMenu(false); },
      ready: function () {
        applyTopologyFilter();
        window.NetworkTopology.setDomain(activeDomain);
        if (focusedIssueId) focusTopologyIssue(focusedIssueId);
      },
      positions: function (scene) { scene.nodes.forEach(node => { const device = deviceRegistry.get(node.id); if (device) device.rect = node.rect.slice(); }); }
    });
    window.NetworkTopology.bind();
    bindPageEvents();
    window.setInterval(function () {
      const portrait = document.querySelector("[data-asset-portrait-modal]");
      if (!portrait || portrait.hidden || activeAssetPortraitTab !== "vulnerability") return;
      renderAssetBaselineTask(deviceRegistry.get(assetPortraitDeviceId));
    }, 500);
  });

  window.addEventListener("resize", updatePrototypeScale);
})();
