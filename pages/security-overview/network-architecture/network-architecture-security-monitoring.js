(function () {
  "use strict";

  const scanTasks = window.SecurityScanTasks;
  const backboneOperations = window.BackboneTopologyOperations;
  const ASSET_BASELINE_HISTORY_PAGE_SIZE = 20;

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
    { key: "vulnerability", label: "脆弱性分析" },
    { key: "exposure", label: "暴露面" }
  ];
  const SPACE_PORTRAIT_TABS = [
    { key: "overview", label: "概览" },
    { key: "assets", label: "空间资产" },
    { key: "behavior", label: "空间行为" },
    { key: "alerts", label: "安全告警" },
    { key: "vulnerability", label: "脆弱性评估" }
  ];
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

  const RESOURCE_STAT_META = [
    { key: "servers", label: "网管服务器" },
    { key: "terminals", label: "网管终端" },
    { key: "gateways", label: "网关网元" },
    { key: "network", label: "网络设备", description: "交换机、路由器，包含传输网管网路由器；网关网元按角色统计，与本项可能重叠" },
    { key: "security", label: "通用安全设备", description: "防火墙、IDS、IPS、堡垒机等通用安全防护设备，不含纵向加密和横向隔离装置" },
    { key: "encryption", label: "专用安防设备", description: "纵向加密、横向隔离等专用安全防护设备" }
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
    return domainMeta[domainKey] ? domainMeta[domainKey].label : "未定义安全域";
  }

  /*
   * 每个 rect 都以 1672 × 941 原图像素坐标维护，渲染时再换算为百分比。
   * 这些名称、类型和位置对应拓扑图上的资产热区，详情属性由资产记录生成。
   */
  const CONTROL_ASSET_TEMPLATES = window.PlatformSiteInventory.controlAssets;

  const CITY_ASSET_TEMPLATES = window.PlatformSiteInventory.cityAssets;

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

  const sites = window.PlatformSiteInventory.sites;

  sites.forEach(function (site, siteIndex) {
    site.alerts = window.PlatformProvinceAlarms.createForSite(site, siteIndex);
  });

  let activeSite = sites[0];
  let overviewReturnTarget = null;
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
  let assetViewReturnTarget = null;
  let topologyFilterReturnTarget = null;
  let assetContextDeviceId = "";
  let assetContextReturnTarget = null;
  let topologyContextReturnTarget = null;
  let assetPortraitReturnTarget = null;
  let assetPortraitDeviceId = "";
  let activeAssetPortraitTab = "overview";
  let assetPortraitSelectedAlertId = "";
  let assetBaselineConfirmReturnTarget = null;
  let pendingAssetBaselineDeviceId = "";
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
  let spaceAssetsSearch = "";
  let spaceAssetsType = "all";
  let spaceAssetsFilterOpen = false;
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

  // 网关网元尚未确定资产详情模型，继续沿用原右侧检查器与参数入口。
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
    if (type === "网管服务器") {
      return { key: "server", typeCode: "7101", standardType: "服务器", model: "主机（HOST_ASSET）", vendor: "浪潮", product: "NF5280M6 机架式服务器", software: "银河麒麟高级服务器操作系统 V10" };
    }
    if (type === "网管终端") {
      return { key: "workstation", typeCode: "7102", standardType: "工作站", model: "主机（HOST_ASSET）", vendor: "联想", product: "ThinkStation P360 工作站", software: "统信桌面操作系统 V20" };
    }
    if (type.indexOf("路由器") >= 0) {
      return { key: "router", typeCode: "7201", standardType: "路由器", model: "路由器（ROUTE_ASSET）", vendor: "华为", product: "NE40E-X8A 核心路由器", software: "VRP V8" };
    }
    if (type === "交换机") {
      return { key: "switch", typeCode: "7202", standardType: "交换机", model: "交换机（SW_ASSET）", vendor: "华为", product: "S5735-L24T4S-A1 接入交换机", software: "VRP V8" };
    }
    if (type === "纵向加密装置") {
      return { key: "vertical-encryption", typeCode: "7302", standardType: "纵向加密装置", model: "纵向加密认证装置（VEAD_ASSET）", vendor: "北京科东", product: "纵向加密认证装置 V3", software: "纵向加密应用 V3.3" };
    }
    if (type === "防火墙") {
      return { key: "firewall", typeCode: "7303", standardType: "防火墙", model: "防火墙（FW_ASSET）", vendor: "启明星辰", product: "USG-FW-3000 工业防火墙", software: "防火墙应用 V5" };
    }
    if (type === "入侵检测设备") {
      return { key: "ids", typeCode: "7304", standardType: "入侵检测设备", model: "入侵检测（IDS_ASSET）", vendor: "启明星辰", product: "IDS-2000 入侵检测设备", software: "入侵检测应用 V4" };
    }
    if (type === "运维审计设备" && device.name.indexOf("堡垒机") >= 0) {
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
    const domainOctetMap = { service: 10, operations: 20, gateway: 30, backbone: 40 };
    const domainOctet = domainOctetMap[device.domain] || 50;
    const hostOctet = 10 + ((device.sampleOrdinal || 0) % 230);
    const managementIp = "10." + siteOctet + "." + domainOctet + "." + hostOctet;
    const mac = sampleMac(seed);
    const secondaryMac = sampleMac((seed + 1) >>> 0);
    const assetId = meta.typeCode + "350100" + String(seed % 100000000).padStart(8, "0");
    const created = "2026-08-01 09:00:00";
    const updated = "2026-09-15 14:" + String(sampleInteger(seed, 3, 20, 49)).padStart(2, "0") + ":00";
    const cpuRate = samplePercent(seed, 4, 16, 58);
    const memoryRate = samplePercent(seed, 5, 32, 72);
    const diskRate = samplePercent(seed, 6, 28, 68);
    const memoryCapacityMb = meta.key === "server" ? 65536 : 16384;
    const memoryUsedMb = Math.round(memoryCapacityMb * parseFloat(memoryRate) / 100);
    const memoryAvailableMb = memoryCapacityMb - memoryUsedMb;
    const vlanId = 100 + domainOctet + sampleInteger(seed, 7, 1, 9);
    const interfaceId = meta.key === "router" || meta.key === "switch" ? "GigabitEthernet1/0/1" : "eth0";
    const tableSource = "安全监测平台";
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

    device.deviceInfo = {
      assetId: assetId,
      vendor: meta.vendor,
      model: meta.product,
      location: device.site + " · " + getDomainLabel(device.domain)
    };
    device.networkInfo = {
      managementIp: managementIp,
      subnet: "10." + siteOctet + "." + domainOctet + ".0/24",
      vlanVrfVpn: "VLAN " + vlanId + " / VRF-NMS",
      upstreamDevice: device.site + " · " + getDomainLabel(device.domain) + "接入交换机",
      upstreamPort: "GE1/0/" + sampleInteger(seed, 8, 1, 24),
      lastCollection: updated
    };
    device.source = "安全监测平台资产台账与配置采集";

    const baseFields = [
      assetModelField("资产标识", "ASSET_ID", assetId),
      assetModelField("设备序列号", "DEVICE_SN", "SN-FJ-" + meta.typeCode + "-" + String(seed % 1000000).padStart(6, "0")),
      assetModelField("设备名称", "DEVICE_NAME", device.name),
      assetModelField("资产类型", "ASSET_TYPE", meta.typeCode + " · " + meta.standardType),
      assetModelField("确认状态", "CONFIRMED_ASSETS", "注册完成"),
      assetModelField("是否自主可控", "IS_LOCALIZATION", "是"),
      assetModelField("资产标签", "ASSET_LABEL", device.category + ";" + getDomainLabel(device.domain)),
      assetModelField("采集方式", "DATA_ACQUISITION", "SNMP / 主动采集"),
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
    return site.name + (site.siteType === "control" ? site.role : "市公司");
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
    button.setAttribute("aria-label", getSiteLabel(site) + "，" + domain.label + "，点击查看实际网络拓扑");
    button.innerHTML =
      '<span class="site-domain-button__icon" aria-hidden="true">' + domain.icon + '</span>' +
      '<span class="site-domain-button__copy"><strong>' + domain.label + '</strong><small>' + count + ' 台设备</small></span>' +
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
    const serviceNote = '<button type="button" class="site-status" data-site-issues="' + escapeHtml(site.id) + '"' +
      (site.issues.length ? ' aria-label="查看' + escapeHtml(getSiteLabel(site)) + '的' + site.issues.length + '项不合规详情"' : ' disabled') + '>' + statusText + '</button>';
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
    const assets = sites.flatMap(site => window.PlatformSiteInventory.getSiteAssets(site)).concat(getBackboneAssets());
    const count = predicate => assets.filter(predicate).length;
    const totals = {
      servers: count(asset => /服务器/.test(asset.type)),
      terminals: count(asset => /终端/.test(asset.type)),
      gateways: count(asset => asset.type === '网关网元' || /(?:^| · )网关网元\s/.test(asset.name)),
      network: count(asset => /交换机|路由器/.test(asset.type)),
      security: count(asset => /防火墙|入侵检测|入侵防御|安全防护|运维审计|日志审计|堡垒机|IDS|IPS/.test(asset.type)),
      encryption: count(asset => /纵向加密|横向隔离|正向隔离|反向隔离/.test(asset.type))
    };
    stats.innerHTML = RESOURCE_STAT_META.map(function (item) {
      return '<span class="overview-resource-stat" data-resource-stat="' + item.key + '"' + (item.description ? ' title="' + escapeHtml(item.description) + '"' : '') + '>' +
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
    button.dataset.issueId = issue.id;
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
    document.querySelector('[data-topology-issue-focus]').hidden = true;
    const layer = document.querySelector('[data-topology-issue-layer]');
    layer.innerHTML = '';
    layer.hidden = true;
    document.querySelectorAll('.is-issue-focused').forEach(node => node.classList.remove('is-issue-focused'));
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
    const banner = document.querySelector('[data-topology-issue-focus]');
    banner.hidden = false;
    banner.dataset.issueId = issue.id;
    banner.querySelector('[data-focused-issue-title]').textContent = issue.title;
    banner.querySelector('[data-focused-issue-description]').textContent = issue.description;
    const layer = document.querySelector('[data-topology-issue-layer]');
    layer.hidden = false;
    layer.dataset.issueId = issue.id;
    const rect = focus.rect;
    if (focus.kind === 'missing-device' && rect) {
      layer.innerHTML = '<div class="topology-missing-object" style="left:' + toPercent(rect[0], TOPOLOGY_IMAGE_WIDTH) + ';top:' + toPercent(rect[1], TOPOLOGY_IMAGE_HEIGHT) + ';width:' + toPercent(rect[2], TOPOLOGY_IMAGE_WIDTH) + ';height:' + toPercent(rect[3], TOPOLOGY_IMAGE_HEIGHT) + '"><span aria-hidden="true">!</span><strong>缺失：' + escapeHtml(focus.label) + '</strong></div>';
    } else if (focus.kind === 'path') {
      layer.innerHTML = '<svg class="topology-issue-path" viewBox="0 0 1672 941" aria-label="运维终端域至网关网元域的违规访问关系"><path d="M 790 290 H 840 V 350 H 886"/><path d="M 870 338 L 886 350 L 870 362"/></svg><span class="topology-issue-path-label">违规路径：运维终端 → 网关网元 · 绕过堡垒机</span>';
    }
    resetTopologyTransform();
    banner.querySelector('[data-clear-issue-focus]').focus({ preventScroll: true });
  }

  function getDomainKeys(site) {
    return site.hasServiceDomain ? ["service", "operations", "gateway"] : ["operations", "gateway"];
  }

  function getAssetTemplates(site) {
    const templates = site.siteType === "city" ? CITY_ASSET_TEMPLATES : CONTROL_ASSET_TEMPLATES;
    const ids = new Set(window.PlatformSiteInventory.getSiteAssets(site).map(asset => asset.templateId));
    return templates.filter(template => ids.has(template.id));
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
      id: site.id + "-asset-" + template.id,
      siteId: site.id,
      site: getSiteLabel(site),
      domain: template.domain,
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
        vendor: "华为",
        model: "OptiX OSN 1800 网元",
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
    return gatewayElement ? device : applyAssetModel(device);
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
      asset.topologyNodeState = isBackbone ? "new" : getTopologyNodeState(index);
      asset.topologyFilterScope = getTopologyFilterScope(asset);
      deviceRegistry.set(asset.id, asset);
      button.type = "button";
      button.className = "topology-asset-hotspot" + (isBackbone ? " topology-router-node" : "") + (asset.alarmCount ? " is-alarm" : "");
      button.dataset.deviceId = asset.id;
      button.dataset.topologyNodeState = asset.topologyNodeState;
      button.dataset.topologyFilterScope = asset.topologyFilterScope;
      if (isBackbone) button.dataset.routerRole = asset.routerRole;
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
      const alarmBadge = asset.alarmCount
        ? '<span class="topology-asset-alarm-badge" aria-label="' + asset.alarmCount + ' 条告警">' + asset.alarmCount + '</span>'
        : "";
      button.innerHTML = isBackbone
        ? '<img src="' + BACKBONE_ROUTER_IMAGE + '" alt="" aria-hidden="true"><span class="topology-router-node__code">' + escapeHtml(asset.plane) + '</span><span class="topology-asset-hotspot__label">' + escapeHtml(asset.name) + "</span>" + alarmBadge
        : '<span class="topology-asset-hotspot__label">' + escapeHtml(asset.name) + "</span>" + alarmBadge;
      assetLayer.appendChild(button);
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
    const groups = new Map();
    assets.forEach(function (asset) {
      if (!groups.has(asset.domain)) groups.set(asset.domain, []);
      groups.get(asset.domain).push(asset);
    });
    const rows = [];
    groups.forEach(function (groupAssets) {
      groupAssets.forEach(function (asset, index) {
        if (index === 0) return;
        const previous = groupAssets[index - 1];
        rows.push({
          id: previous.id + "-" + asset.id,
          sourceName: previous.name,
          destinationName: asset.name,
          sourceIp: previous.networkInfo.managementIp,
          destinationIp: asset.networkInfo.managementIp
        });
      });
    });
    return rows;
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
      ? "<tr><th scope=\"col\">A资产</th><th scope=\"col\">B资产</th><th scope=\"col\">源 IP</th><th scope=\"col\">目的 IP</th></tr>"
      : "<tr><th scope=\"col\">名称</th><th scope=\"col\">IP</th><th scope=\"col\">操作</th></tr>";
    let tableBody = "";
    if (!pageRows.length) {
      tableBody = '<tr class="topology-filter-table__empty"><td colspan="' + (topologyFilterMode === "connections" ? 4 : 3) + '">' +
        (topologyFilterMode === "connections" ? "暂无连接数据" : "暂无节点数据") + "</td></tr>";
    } else if (topologyFilterMode === "connections") {
      tableBody = pageRows.map(function (row) {
        return "<tr><td>" + escapeHtml(row.sourceName) + "</td><td>" + escapeHtml(row.destinationName) + "</td><td>" +
          escapeHtml(row.sourceIp) + "</td><td>" + escapeHtml(row.destinationIp) + "</td></tr>";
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
      '<div class="topology-filter-pagination"><span>共 <strong>' + rows.length + '</strong> 条数据</span>' +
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
    if (!siteMode) return;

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
    if (selectedDeviceWasFiltered) {
      activeDeviceId = "";
    }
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
    if (context) context.textContent = getSiteLabel(activeSite) + " · 实际网络拓扑";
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
    if (activeTopologyMode === "backbone" && ["mapping", "node-info", "node-confirm"].includes(action)) {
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
    alerts.forEach(window.PlatformProvinceAlarms.syncAction);
    const section = list.closest(".detail-issue-section");
    if (section) section.classList.toggle("has-alerts", alerts.length > 0);
    count.textContent = alerts.length;
    list.innerHTML = "";
    if (alerts.length === 0) {
      list.innerHTML =
        '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">✓</span>' +
        '<strong>当前无告警</strong><span>当前位置暂无告警记录。</span></div>';
      return;
    }
    alerts.forEach(function (alert) {
      const device = deviceRegistry.get(topology.id + "-asset-" + alert.assetTemplateId);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "issue-card asset-alert-card";
      card.dataset.openAlertId = alert.id;
      card.setAttribute("aria-label", "查看“" + alert.title + "”关联资产的安全告警");
      card.innerHTML =
        '<span class="issue-card__meta">' +
          '<span class="alert-severity-badge alert-severity-badge--' + escapeHtml(alert.severityKey) + '">' + escapeHtml(alert.severity) + '</span>' +
          '<span class="asset-alert-card__time">' + escapeHtml(alert.occurredAt.slice(5)) + '</span>' +
        '</span>' +
        '<strong class="issue-card__title">' + escapeHtml(alert.title) + '</strong>' +
        '<span class="issue-card__description">' + escapeHtml(device ? device.name : getDomainLabel(alert.domain)) + '</span>';
      list.appendChild(card);
    });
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
      '<p class="asset-model-sample-note">字段结构依据空间资产模型规范，数值来自最近一次采集。</p>' +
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
    const currentDomainLabel = document.querySelector("[data-current-domain-label]");
    if (currentDomainLabel) currentDomainLabel.textContent = device.name;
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
    clearIssueFocus();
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
      const showDomainTabs = topology.siteType === "city";
      if (domainTabs) {
        domainTabs.hidden = !showDomainTabs;
        if (!showDomainTabs) domainTabs.innerHTML = "";
      }
      if (domainLayer) domainLayer.hidden = false;
      if (encryptionLane) encryptionLane.hidden = false;
      clearBackboneTopology();
      if (showDomainTabs) renderDomainTabs(topology);
      renderTopologyDomains(topology);
      renderTopologyAssets(topology);
      renderEncryptionLane(topology);
    }
    activeDeviceId = "";
    document.querySelectorAll("[data-device-id]").forEach(function (element) {
      element.classList.remove("is-selected");
      element.setAttribute("aria-pressed", "false");
    });
    topologyFilterPage = 1;
    applyTopologyFilter();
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
    const detailStatus = document.querySelector("[data-detail-status]");

    document.querySelectorAll('.primary-dropdown__item[href]').forEach(function (link) {
      if (!/\/(baseline-security|operation-security|network-attack)\//.test(link.pathname)) return;
      const url = new URL(link.href);
      if (topology.siteType === "backbone") url.searchParams.delete("site");
      else url.searchParams.set("site", topology.id);
      link.href = url.href;
    });

    if (topology.siteType === "backbone") {
      const backboneTitle = "传输网管网路由器拓扑";
      if (contextTitle) contextTitle.textContent = backboneTitle;
      if (detailStatus) {
        const summaries = getBackboneAssets().map(backboneOperations.baselineSummary);
        const failed = summaries.reduce(function (sum, item) { return sum + item.fail; }, 0);
        const incomplete = summaries.some(function (item) { return item.pending || item.review; });
        detailStatus.textContent = failed ? failed + " 项核查不合规" : incomplete ? "安全核查未完成" : "当前核查项合规";
        detailStatus.className = "status-tag " + (failed ? "status-tag--danger" : incomplete ? "status-tag--warning" : "status-tag--success");
      }
      setDetailMetric("total", "路由器总数", 20, " 台");
      setDetailMetric("secondary", "省级核心", 2, " 台");
      setDetailMetric("tertiary", "地市 PE", 18, " 台");
      const summaries = getBackboneAssets().map(backboneOperations.baselineSummary);
      const checked = summaries.reduce(function (sum, item) { return sum + item.checked; }, 0);
      setDetailMetric("issues", "核查不合规", checked ? summaries.reduce(function (sum, item) { return sum + item.fail; }, 0) : "—", " 项");
      return;
    }

    const title = getSiteLabel(topology) + "实际网络拓扑";
    const issueCount = topology.issues.length;
    if (contextTitle) contextTitle.textContent = title;
    if (detailStatus) {
      detailStatus.textContent = issueCount ? issueCount + " 项不合规" : "未发现不合规";
      detailStatus.className = "status-tag " + (issueCount ? "status-tag--danger" : "status-tag--success");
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
    return '<div class="asset-model-notice"><strong>数据说明</strong><span>字段名称和模型标识依据空间资产模型规范，数值来自最近一次采集。</span></div>' +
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
      '<div class="asset-drilldown-identity"><span class="device-summary__icon" aria-hidden="true">' + escapeHtml(device.icon) + '</span><div><strong>' + escapeHtml(device.name) + '</strong><span>' + escapeHtml(model.sourceModel) + '</span></div></div>' +
      '<dl class="asset-drilldown-facts">' +
        '<div><dt>资产标识</dt><dd>' + escapeHtml(device.deviceInfo.assetId) + '</dd></div>' +
        '<div><dt>标准类型</dt><dd>' + escapeHtml(model.typeCode + " · " + model.standardType) + '</dd></div>' +
        '<div><dt>厂商 / 型号</dt><dd>' + escapeHtml(device.deviceInfo.vendor + " / " + device.deviceInfo.model) + '</dd></div>' +
        '<div><dt>管理 IP</dt><dd>' + escapeHtml(device.networkInfo.managementIp) + '</dd></div>' +
        '<div><dt>所属位置</dt><dd>' + escapeHtml(device.site + " · " + getDomainLabel(device.domain)) + '</dd></div>' +
        '<div><dt>数据更新时间</dt><dd>' + escapeHtml(model.sample.updated) + '</dd></div>' +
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
    const topology = getActiveTopology();
    const prefix = topology.id + "-asset-";
    const templateId = device.id.indexOf(prefix) === 0 ? device.id.slice(prefix.length) : "";
    return (topology.alerts || []).map(window.PlatformProvinceAlarms.syncAction).filter(function (alert) {
      return alert.assetTemplateId === templateId;
    });
  }

  function getPortraitSeverity(alert) {
    if (alert.severityKey === "critical") return { key: "urgent", label: "紧急" };
    if (alert.severityKey === "major") return { key: "major", label: "重要" };
    if (alert.severityKey === "minor") return { key: "normal", label: "一般" };
    return { key: "notice", label: "告知" };
  }

  function renderAssetPortraitTabs() {
    const tabs = document.querySelector("[data-asset-portrait-tabs]");
    if (!tabs) return;
    tabs.innerHTML = ASSET_PORTRAIT_TABS.map(function (tab) {
      const active = tab.key === activeAssetPortraitTab;
      const label = activeTopologyMode === "backbone" && tab.key === "vulnerability" ? "安全评估" : tab.label;
      return '<button type="button" role="tab" data-asset-portrait-tab="' + escapeHtml(tab.key) + '" aria-selected="' + (active ? "true" : "false") + '" class="' + (active ? "is-active" : "") + '">' + escapeHtml(label) + '</button>';
    }).join("");
  }

  function renderPortraitAssetGlyph(device) {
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

  function renderAssetPortraitIdentity(device, model) {
    return '<div class="asset-portrait-identity">' +
      '<span class="asset-portrait-identity__icon" aria-hidden="true">' + renderPortraitAssetGlyph(device) + '</span>' +
      '<div><strong>' + escapeHtml(device.name) + '</strong><span>' + escapeHtml(model.sourceModel) + '</span></div>' +
      '<span class="asset-portrait-status' + (device.status === "在线" ? " is-online" : " is-attention") + '">' + escapeHtml(device.status) + '</span>' +
    '</div>' +
    '<dl class="asset-portrait-sidebar-facts">' +
      '<div><dt>资产 IP</dt><dd>' + escapeHtml(device.networkInfo.managementIp) + '</dd></div>' +
      '<div><dt>资产类型</dt><dd>' + escapeHtml(model.standardType) + '</dd></div>' +
      '<div><dt>资产编号</dt><dd>' + escapeHtml(device.deviceInfo.assetId) + '</dd></div>' +
      '<div><dt>所属位置</dt><dd>' + escapeHtml(device.site + " · " + getDomainLabel(device.domain)) + '</dd></div>' +
      '<div><dt>厂商 / 型号</dt><dd>' + escapeHtml(device.deviceInfo.vendor + " / " + device.deviceInfo.model) + '</dd></div>' +
      '<div><dt>最近采集</dt><dd>' + escapeHtml(model.sample.updated) + '</dd></div>' +
    '</dl>';
  }

  function renderAssetPortraitSidebar(device, model) {
    const sidebar = document.querySelector("[data-asset-portrait-sidebar]");
    if (!sidebar) return;
    const cpuRate = findAssetModelField(model, "TOTAL_CPU_RATE", "—");
    const memoryRate = findAssetModelField(model, "TOTAL_MEM_RATE", "—");
    const diskRate = findAssetModelField(model, "TOTAL_DISK_RATE", "—");
    let supplemental = '<section class="asset-portrait-health"><h3>运行状态</h3>' +
      '<div><span>CPU</span><strong>' + escapeHtml(cpuRate) + '</strong></div>' +
      '<div><span>内存</span><strong>' + escapeHtml(memoryRate) + '</strong></div>' +
      '<div><span>磁盘</span><strong>' + escapeHtml(diskRate) + '</strong></div>' +
    '</section>';
    if (activeAssetPortraitTab === "model") {
      supplemental = '<nav class="asset-portrait-model-tree" aria-label="资产结构树"><h3>资产结构树</h3>' +
        '<div class="asset-portrait-tree-root"><span>▾</span><strong>' + escapeHtml(model.standardType) + '</strong></div>' +
        '<div class="asset-portrait-tree-children">' + model.detailSections.map(function (section, index) {
          return '<button type="button" data-portrait-model-section="portrait-model-section-' + index + '"><span aria-hidden="true">└</span>' + escapeHtml(section.title) + '</button>';
        }).join("") + '</div></nav>';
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
      return '<text x="' + point[0].toFixed(1) + '" y="' + point[1].toFixed(1) + '" text-anchor="' + anchor + '">' + escapeHtml(item[0]) + '</text>';
    }).join("");
    return '<div class="asset-portrait-radar' + (compact ? ' is-compact' : '') + '"><svg viewBox="0 0 320 210" role="img" aria-label="资产六维安全评估雷达图">' +
      '<g class="asset-portrait-radar__grid"><polygon points="' + polygon(0.25) + '"></polygon><polygon points="' + polygon(0.5) + '"></polygon><polygon points="' + polygon(0.75) + '"></polygon><polygon points="' + polygon(1) + '"></polygon>' + axes + '</g>' +
      '<polygon class="asset-portrait-radar__value" points="' + dataPoints + '"></polygon>' + labels +
    '</svg></div>';
  }

  function renderAssetPortraitOverview(device, model) {
    const alerts = getPortraitDeviceAlerts(device);
    const score = Math.max(68, 92 - alerts.length * 8);
    const alertSummary = alerts.length ? alerts.slice(0, 3).map(function (alert) {
      const severity = getPortraitSeverity(alert);
      return '<li><span class="asset-portrait-level is-' + severity.key + '">' + severity.label + '</span><strong>' + escapeHtml(alert.title) + '</strong><time>' + escapeHtml(alert.occurredAt.slice(5)) + '</time></li>';
    }).join("") : '<li class="asset-portrait-empty-row">当前资产无关联告警</li>';
    const space = portraitPanel("网络空间图", '<div class="asset-portrait-space-map">' +
      '<div class="asset-space-node is-upstream"><span>上联</span><strong>' + escapeHtml(device.networkInfo.upstreamDevice) + '</strong></div>' +
      '<span class="asset-space-link" aria-hidden="true"></span>' +
      '<div class="asset-space-node is-current"><span>' + escapeHtml(device.icon) + '</span><strong>' + escapeHtml(device.name) + '</strong><small>' + escapeHtml(device.networkInfo.managementIp) + '</small></div>' +
      '<span class="asset-space-link" aria-hidden="true"></span>' +
      '<div class="asset-space-node"><span>域</span><strong>' + escapeHtml(getDomainLabel(device.domain)) + '</strong></div>' +
      '</div>', "asset-portrait-panel--space");
    const vulnerabilityDimensions = [
      ["系统配置", 92], ["运行情况", device.status === "告警" ? 76 : 90], ["安全防护", 86],
      ["口令强度", 88], ["自主可控", 84], ["漏洞风险", alerts.length ? 72 : 91]
    ];
    const vulnerability = portraitPanel("脆弱性评估", '<div class="asset-portrait-overview-vulnerability">' +
      renderPortraitRadar(vulnerabilityDimensions, true) +
      '<div class="asset-portrait-overview-score"><strong>' + score + '</strong><span>综合评分</span><small>' + (score >= 85 ? "安全性较高" : "存在待核验项") + '</small></div>' +
      '</div>', "asset-portrait-panel--overview-vulnerability");
    const behavior = portraitPanel("资产行为", '<div class="asset-portrait-behavior-summary">' +
      renderPortraitMetric("空间行为", "3", "今日") + renderPortraitMetric("可疑行为", alerts.length ? "1" : "0", "今日") + renderPortraitMetric("越线行为", "0", "今日") +
      '</div><div class="asset-portrait-mini-trend" aria-label="近十二个时段行为趋势">' + [28, 36, 31, 44, 39, 52, 47, 62, 54, 68, 59, 72].map(function (height) { return '<span style="--trend-height:' + height + '%"></span>'; }).join("") + '</div>', "asset-portrait-panel--overview-behavior");
    const alertPanel = portraitPanel("安全告警", '<div class="asset-portrait-alert-metrics">' +
      renderPortraitMetric("告警总数", String(alerts.length), "当前资产") + renderPortraitMetric("未确认", String(alerts.filter(function (item) { return item.status === "未确认"; }).length), "待处理") + renderPortraitMetric("处理中", String(alerts.filter(function (item) { return item.status === "处理中"; }).length), "处置中") +
      '</div><ul class="asset-portrait-alert-list">' + alertSummary + '</ul>', "asset-portrait-panel--overview-alert");
    const exposure = portraitPanel("暴露面", '<div class="asset-portrait-exposure-grid">' +
      renderPortraitMetric("开放端口", model.key === "switch" ? "3" : "2", "管理面") + renderPortraitMetric("高危端口", "0", "未发现") + renderPortraitMetric("外设接入", "0", "未发现") + renderPortraitMetric("网络可达", "2", "受控网段") +
      '</div>', "asset-portrait-panel--overview-exposure");
    return '<div class="asset-portrait-dashboard">' + space + vulnerability + behavior + alertPanel + exposure + '</div>';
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

  function renderAssetPortraitBehavior(device, model) {
    const events = [
      { category: "配置采集", description: "平台按计划采集设备运行配置", risk: "基线内", subject: "安全监测平台", object: device.networkInfo.managementIp, reporter: device.name },
      { category: "管理登录", description: "运维终端通过受控管理通道登录", risk: "已授权", subject: device.networkInfo.subnet, object: device.networkInfo.managementIp, reporter: device.name },
      { category: "状态心跳", description: "设备向平台上送在线状态心跳", risk: "正常", subject: device.networkInfo.managementIp, object: "安全监测平台", reporter: device.name },
      { category: "日志上送", description: "安全日志发送至集中日志平台", risk: "正常", subject: device.networkInfo.managementIp, object: "集中日志平台", reporter: device.name },
      { category: "拓扑发现", description: "识别上联设备与当前资产连接关系", risk: "已识别", subject: device.networkInfo.upstreamDevice, object: device.name, reporter: "拓扑采集服务" }
    ];
    const behaviorType = portraitPanel("行为类型", '<div class="asset-portrait-behavior-type"><div class="asset-portrait-donut" aria-label="今日行为 3 条"><strong>3</strong><span>今日行为</span></div><dl><div><dt>配置行为</dt><dd>1</dd></div><div><dt>访问行为</dt><dd>1</dd></div><div><dt>网络行为</dt><dd>1</dd></div></dl></div>');
    const suspicious = portraitPanel("可疑行为", '<div class="asset-portrait-defense"><div class="asset-portrait-defense__shield" aria-hidden="true">盾</div><strong>' + (device.alarmCount ? "1" : "0") + '<small> 安防设施运行异常</small></strong><div class="asset-portrait-defense__steps">' + ["初始访问", "执行", "持久化", "提升权限", "横向移动", "发现"].map(function (label) { return '<span><i aria-hidden="true">◇</i>' + label + '</span>'; }).join("") + '</div></div>');
    const trend = portraitPanel("行为趋势", '<div class="asset-portrait-behavior-trend-summary">' + renderPortraitMetric("空间行为", "3", "日环比 0%") + renderPortraitMetric("可疑行为", device.alarmCount ? "1" : "0", "日环比 0%") + renderPortraitMetric("越线行为", "0", "日环比 0%") + '</div><div class="asset-portrait-large-trend" aria-label="近二十四小时行为趋势">' + [22, 30, 26, 39, 35, 52, 41, 58, 47, 66, 60, 74, 68, 56, 62, 49, 45, 54, 42, 36, 40, 32, 28, 24].map(function (height, index) { return '<span style="--trend-height:' + height + '%" title="' + String(index).padStart(2, "0") + ':00"></span>'; }).join("") + '</div>');
    const table = '<div class="asset-portrait-table-wrap"><table class="asset-portrait-table asset-portrait-behavior-table"><thead><tr><th>序号</th><th>发生时间</th><th>行为类别</th><th>描述</th><th>风险标签</th><th>主体</th><th>客体</th><th>上报设备</th></tr></thead><tbody>' + events.map(function (row, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(model.sample.updated.slice(0, 11) + String(14 - index).padStart(2, "0") + ":" + String(12 + index * 7).padStart(2, "0") + ':00') + '</td><td>' + escapeHtml(row.category) + '</td><td>' + escapeHtml(row.description) + '</td><td><span class="asset-portrait-result is-pass">' + escapeHtml(row.risk) + '</span></td><td>' + escapeHtml(row.subject) + '</td><td>' + escapeHtml(row.object) + '</td><td>' + escapeHtml(row.reporter) + '</td></tr>';
    }).join("") + '</tbody></table></div>' + renderPortraitPagination(events.length);
    return '<div class="asset-portrait-behavior-view">' +
      '<div class="asset-portrait-behavior-top">' + behaviorType + suspicious + trend + '</div>' +
      portraitPanel("最新行为", table, "asset-portrait-panel--table") +
    '</div>';
  }

  function getPortraitAlertType(alert) {
    if (alert.domain === "gateway") return "链路异常";
    if (alert.domain === "operations") return "运行异常";
    if (alert.domain === "service") return "资源异常";
    return "安全监测";
  }

  function renderPortraitAlertActions(alert) {
    const confirmed = alert.status !== "未确认";
    return '<div class="asset-portrait-alert-actions">' +
      '<button type="button" data-portrait-alert-confirm="' + escapeHtml(alert.id) + '" aria-label="确认告警：' + escapeHtml(alert.title) + '" title="告警确认"' + (confirmed ? ' disabled' : '') + '><span aria-hidden="true">✓</span></button>' +
      '<button type="button" data-portrait-alert-dispose="' + escapeHtml(alert.id) + '" aria-label="处置告警：' + escapeHtml(alert.title) + '" title="告警处置" class="' + (alert.status === "处理中" ? 'is-active' : '') + '"><span aria-hidden="true">↗</span></button>' +
      '<button type="button" data-portrait-alert-query="' + escapeHtml(alert.id) + '" aria-label="查询告警：' + escapeHtml(alert.title) + '" title="查询详情"><span aria-hidden="true">⌕</span></button>' +
    '</div>';
  }

  function renderAssetPortraitAlerts(device) {
    const alerts = getPortraitDeviceAlerts(device);
    const unconfirmed = alerts.filter(function (item) { return item.status === "未确认"; }).length;
    const handling = alerts.filter(function (item) { return item.status === "处理中"; }).length;
    const urgent = alerts.filter(function (item) { return getPortraitSeverity(item).key === "urgent"; }).length;
    const major = alerts.filter(function (item) { return getPortraitSeverity(item).key === "major"; }).length;
    const alertRows = alerts.map(function (alert, index) {
      const severity = getPortraitSeverity(alert);
      const latestTime = alert.occurredAt.slice(0, 17) + String(18 + index * 7).padStart(2, "0");
      return '<tr data-portrait-alert-row="' + escapeHtml(alert.id) + '" class="' + (alert.id === assetPortraitSelectedAlertId ? 'is-selected-alert' : '') + '">' +
        '<td><input type="checkbox" aria-label="选择告警 ' + escapeHtml(alert.id) + '"></td>' +
        '<td>' + (index + 1) + '</td>' +
        '<td>' + escapeHtml(alert.occurredAt) + '</td>' +
        '<td>' + escapeHtml(latestTime) + '</td>' +
        '<td>' + escapeHtml(alert.title) + '</td>' +
        '<td>' + escapeHtml(getPortraitAlertType(alert)) + '</td>' +
        '<td>' + escapeHtml(alert.description) + '</td>' +
        '<td><span class="asset-portrait-level is-' + severity.key + '">' + severity.label + '</span></td>' +
        '<td>' + escapeHtml(device.networkInfo.managementIp) + '</td>' +
        '<td>' + escapeHtml(device.name) + '</td>' +
        '<td>' + escapeHtml(alert.source) + '</td>' +
        '<td>' + escapeHtml(device.networkInfo.upstreamPort || "安全监测线路 01") + '</td>' +
        '<td>' + escapeHtml(device.site) + '</td>' +
        '<td>' + escapeHtml(getDomainLabel(device.domain)) + '</td>' +
        '<td><span class="asset-portrait-process is-' + (alert.status === "处理中" ? "handling" : "pending") + '">' + escapeHtml(alert.status) + '</span></td>' +
        '<td>' + renderPortraitAlertActions(alert) + '</td>' +
      '</tr>';
    }).join("");
    const emptyRow = '<tr><td colspan="16"><div class="asset-portrait-empty is-table-empty"><span aria-hidden="true">✓</span><strong>当前资产无安全告警</strong><p>该资产暂未关联未恢复告警。</p></div></td></tr>';
    const table = '<div class="asset-portrait-table-wrap asset-portrait-alert-table-wrap"><table class="asset-portrait-table asset-portrait-alert-table"><thead><tr><th><input type="checkbox" aria-label="选择全部告警"></th><th>序号</th><th>开始时间</th><th>最新时间</th><th>告警名称</th><th>告警类型</th><th>描述</th><th>告警等级</th><th>发起资产</th><th>受影响资产</th><th>上报设备</th><th>采集线路</th><th>区域</th><th>安全区</th><th>处理状态</th><th>操作</th></tr></thead><tbody>' + (alertRows || emptyRow) + '</tbody></table></div>';
    const statisticPanel = portraitPanel("告警统计", '<div class="asset-portrait-alert-statistic"><div><span>告警总数</span><strong>' + alerts.length + '</strong></div><dl><div><dt>紧急</dt><dd>' + urgent + '</dd></div><div><dt>重要</dt><dd>' + major + '</dd></div></dl><div class="asset-portrait-alert-status-counts">' + renderPortraitMetric("未确认", String(unconfirmed), "待处理") + renderPortraitMetric("处理中", String(handling), "处置中") + renderPortraitMetric("处置完成", "0", "当前周期") + '</div></div>');
    const distributionPanel = portraitPanel("类型分布", '<div class="asset-portrait-distribution"><span style="--distribution-value:' + (alerts.length ? 78 : 0) + '%"><strong>运行异常</strong><small>' + alerts.filter(function (item) { return item.domain === "operations"; }).length + ' 条</small></span><span style="--distribution-value:' + (alerts.length ? 54 : 0) + '%"><strong>链路异常</strong><small>' + alerts.filter(function (item) { return item.domain === "gateway"; }).length + ' 条</small></span><span style="--distribution-value:' + (alerts.length ? 36 : 0) + '%"><strong>资源异常</strong><small>' + alerts.filter(function (item) { return item.domain === "service"; }).length + ' 条</small></span></div>');
    const trendPanel = portraitPanel("告警趋势", '<div class="asset-portrait-panel-tools"><button class="is-active" type="button">近一周</button><button type="button" data-portrait-placeholder="告警趋势近一月">近一月</button><button type="button" data-portrait-placeholder="告警趋势自定义时间">自定义</button><select data-portrait-alert-trend-dimension aria-label="告警趋势统计维度"><option value="severity">按告警等级</option><option value="type">按告警类型</option><option value="status">按处理状态</option></select></div><div class="asset-portrait-large-trend is-alert-trend" aria-label="近一周按告警等级统计趋势">' + [36, 54, 32, 70, 48, 42, 60].map(function (height) { return '<span style="--trend-height:' + (alerts.length ? height : 4) + '%"></span>'; }).join("") + '</div>');
    return '<div class="asset-portrait-alert-view">' +
      '<div class="asset-portrait-alert-top">' + statisticPanel + distributionPanel + trendPanel + '</div>' +
      '<div class="asset-portrait-table-toolbar"><div><button type="button" data-portrait-placeholder="批量确认">批量确认</button><button type="button" data-portrait-placeholder="批量处置">批量处置</button></div><div><button type="button" data-portrait-refresh>刷新</button><button type="button" data-portrait-placeholder="重置告警筛选">重置</button><button type="button" data-portrait-placeholder="告警筛选">筛选</button></div></div>' +
      portraitPanel("告警明细", table + renderPortraitPagination(alerts.length), "asset-portrait-panel--table asset-portrait-panel--alert-detail") +
    '</div>';
  }

  function getVulnerabilityRows(device, alertCount) {
    return [
      ["系统配置", "系统配置不合规", "必检项", "未发现不合规配置", "合格"],
      ["系统配置", "策略配置不合规", "必检项", "未发现不合规策略", "合格"],
      ["漏洞风险", "存在安全漏洞", "必检项", alertCount ? "关联告警需进一步核验" : "未发现安全风险漏洞", alertCount ? "待核验" : "合格"],
      ["口令强度", "存在弱口令", "必检项", "未发现弱口令配置", "合格"],
      ["自主可控", "设备可控性", "非必检", device.deviceInfo.vendor + "设备", "合格"],
      ["运行情况", "设备发生离线", "必检项", "设备当前处于在线状态", "合格"],
      ["运行情况", "设备运行异常", "非必检", device.status === "告警" ? "存在关联告警，建议核查" : "设备运行状态正常", device.status === "告警" ? "待核验" : "合格"],
      ["安全防护", "安全监测覆盖", "非必检", "已纳入安全监测平台", "合格"]
    ];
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
    const records = scanTasks.list(assetBaselineTaskQuery(device), true);
    const newestId = records.length ? records[0].id : "";
    if (newestId !== assetBaselineHistoryRenderedTaskId) assetBaselineHistoryPage = 1;
    assetBaselineHistoryRenderedTaskId = newestId;
    const pages = Math.max(1, Math.ceil(records.length / ASSET_BASELINE_HISTORY_PAGE_SIZE));
    assetBaselineHistoryPage = Math.min(Math.max(1, assetBaselineHistoryPage), pages);
    const start = (assetBaselineHistoryPage - 1) * ASSET_BASELINE_HISTORY_PAGE_SIZE;
    const visible = records.slice(start, start + ASSET_BASELINE_HISTORY_PAGE_SIZE);
    const rows = visible.map(function (task) {
      const completedAt = task.startedAt + task.durationMs;
      const score = Number.isFinite(task.score) ? task.score + " 分" : task.totalUnits + " 项";
      return '<li><strong>' + score + '</strong><time datetime="' + new Date(completedAt).toISOString() + '">' + formatAssetBaselineTime(completedAt) + '</time><span>基线核查</span></li>';
    }).join("");
    host.innerHTML = records.length ?
      '<ul class="asset-portrait-history">' + rows + '</ul><div class="asset-portrait-history-pagination"><span>共 ' + records.length + ' 条 · 第 ' + assetBaselineHistoryPage + ' / ' + pages + ' 页</span><div><button type="button" data-asset-baseline-history-page="' + (assetBaselineHistoryPage - 1) + '"' + (assetBaselineHistoryPage === 1 ? ' disabled' : '') + '>上一页</button><button type="button" data-asset-baseline-history-page="' + (assetBaselineHistoryPage + 1) + '"' + (assetBaselineHistoryPage === pages ? ' disabled' : '') + '>下一页</button></div></div>' :
      '<div class="asset-portrait-history-empty">暂无基线核查记录。完成一次核查后将在这里留痕。</div>';
    const evaluatedAt = document.querySelector("[data-asset-portrait-evaluated-at]");
    if (evaluatedAt && records.length) evaluatedAt.textContent = "评估时间：" + formatAssetBaselineTime(records[0].startedAt + records[0].durationMs);
  }

  function renderAssetPortraitVulnerability(device, model) {
    const alerts = getPortraitDeviceAlerts(device);
    const latestCheck = scanTasks.latest(assetBaselineTaskQuery(device), true);
    const score = latestCheck && Number.isFinite(latestCheck.score) ? latestCheck.score : getAssetPortraitScore(device, alerts);
    const dimensions = [
      ["系统配置", 92], ["运行情况", device.status === "告警" ? 76 : 90], ["安全防护", 86],
      ["口令强度", 88], ["自主可控", 84], ["漏洞风险", alerts.length ? 72 : 91]
    ];
    const rows = getVulnerabilityRows(device, alerts.length);
    return '<div class="asset-portrait-vulnerability-view">' +
      '<section class="asset-portrait-baseline-task" data-asset-baseline-task role="group" aria-label="当前资产基线核查进度" hidden></section>' +
      portraitPanel("评估维度", renderPortraitRadar(dimensions, false), "asset-portrait-panel--dimension") +
      portraitPanel("安全评估", '<div class="asset-portrait-security-score"><div class="asset-portrait-score-gauge" style="--score:' + score + '"><strong>' + score + '</strong><span>安全评分</span></div><p>' + (score >= 85 ? "资产安全性较高" : "资产存在待核验事项") + '</p><button type="button" data-portrait-baseline-check>基线核查当前资产</button><small data-asset-portrait-evaluated-at>评估时间：' + escapeHtml(model.sample.updated) + '</small></div>') +
      portraitPanel("历史评估", '<div class="asset-portrait-history-content" data-asset-baseline-history></div>', "asset-portrait-panel--history") +
      portraitPanel("评估明细", '<div class="asset-portrait-table-wrap"><table class="asset-portrait-table"><thead><tr><th>序号</th><th>评估维度</th><th>风险项</th><th>评估要求</th><th>安全风险分析</th><th>评估结果</th></tr></thead><tbody>' + rows.map(function (row, index) { return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(row[0]) + '</td><td>' + escapeHtml(row[1]) + '</td><td>' + escapeHtml(row[2]) + '</td><td>' + escapeHtml(row[3]) + '</td><td><span class="asset-portrait-result ' + (row[4] === "合格" ? "is-pass" : "is-review") + '">' + escapeHtml(row[4]) + '</span></td></tr>'; }).join("") + '</tbody></table></div>', "asset-portrait-panel--wide asset-portrait-panel--table") +
    '</div>';
  }

  function getExposurePorts(device, model) {
    if (model.key === "vertical-encryption") return [["443", "HTTPS 管理", "低"], ["500", "IKE", "低"], ["4500", "IPsec NAT-T", "低"]];
    if (model.key === "switch" || model.key === "router" || model.key === "gateway-element") return [["22", "SSH 管理", "低"], ["161", "SNMP 采集", "中"], ["830", "NETCONF", "低"]];
    return [["22", "SSH 管理", "低"], ["443", "HTTPS 管理", "低"]];
  }

  function renderAssetPortraitExposure(device, model) {
    const ports = getExposurePorts(device, model);
    const portSummary = '<div class="asset-portrait-port-summary">' +
      renderPortraitMetric("开放端口总数", String(ports.length), "已识别") +
      renderPortraitMetric("高危端口总数", "0", "未发现") +
      renderPortraitMetric("中低危端口总数", String(ports.length), "持续监测") +
      renderPortraitMetric("其他端口总数", "0", "未发现") +
    '</div>';
    const portTable = '<div class="asset-portrait-table-toolbar is-compact"><span>端口明细</span><div><button type="button" data-portrait-refresh>刷新</button><button type="button" data-portrait-placeholder="重置端口筛选">重置</button></div></div><div class="asset-portrait-table-wrap"><table class="asset-portrait-table"><thead><tr><th>序号</th><th>端口号</th><th>服务名称</th><th>监听地址</th><th>脆弱性评估</th></tr></thead><tbody>' + ports.map(function (port, index) { return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(port[0]) + '</td><td>' + escapeHtml(port[1]) + '</td><td>' + escapeHtml(device.networkInfo.managementIp) + '</td><td><span class="asset-portrait-result ' + (port[2] === "低" ? "is-pass" : "is-review") + '">' + escapeHtml(port[2]) + '风险</span></td></tr>'; }).join("") + '</tbody></table></div>';
    const reachability = '<div class="asset-portrait-reachability"><article><span>区域内网络可达</span><strong>' + escapeHtml(device.networkInfo.subnet) + '</strong><i aria-hidden="true">域内</i><small>受访问控制策略保护</small></article><article><span>区域外网络可达</span><strong>' + escapeHtml(device.networkInfo.upstreamDevice) + '</strong><i aria-hidden="true">上联</i><small>' + escapeHtml(device.networkInfo.upstreamPort) + '</small></article></div>';
    return '<div class="asset-portrait-exposure-view">' +
      portraitPanel("开放端口", portSummary + portTable, "asset-portrait-panel--ports asset-portrait-panel--table") +
      portraitPanel("外设接入", '<div class="asset-portrait-table-wrap"><table class="asset-portrait-table"><thead><tr><th>序号</th><th>接口类型</th><th>接口名称</th><th>接入设备名</th><th>接入设备类型</th><th>接入状态</th></tr></thead><tbody><tr><td colspan="6"><div class="asset-portrait-empty is-compact is-table-empty"><span aria-hidden="true">✓</span><strong>未发现未授权外设接入</strong><p>最近一次采集未识别异常接入记录。</p></div></td></tr></tbody></table></div>', "asset-portrait-panel--external asset-portrait-panel--table") +
      portraitPanel("网络可达", reachability, "asset-portrait-panel--reachability") +
    '</div>';
  }

  function renderAssetPortrait(device) {
    const model = getPortraitAssetModel(device);
    const content = document.querySelector("[data-asset-portrait-content]");
    const context = document.querySelector("[data-asset-portrait-context]");
    if (!content || !context) return;
    context.textContent = device.site + " / " + getDomainLabel(device.domain) + " / " + device.name;
    const portraitFocus = device.domain === "backbone" ? backboneOperations.focusBookmark() : null;
    renderAssetPortraitTabs();
    if (device.domain === "backbone") {
      backboneOperations.renderPortrait(device, activeAssetPortraitTab);
      backboneOperations.restoreBookmark(portraitFocus);
      return;
    }
    document.querySelector("[data-asset-portrait-modal]").classList.remove("is-router-portrait");
    renderAssetPortraitSidebar(device, model);
    if (activeAssetPortraitTab === "model") content.innerHTML = renderAssetPortraitModel(model);
    else if (activeAssetPortraitTab === "behavior") content.innerHTML = renderAssetPortraitBehavior(device, model);
    else if (activeAssetPortraitTab === "alerts") content.innerHTML = renderAssetPortraitAlerts(device);
    else if (activeAssetPortraitTab === "vulnerability") content.innerHTML = renderAssetPortraitVulnerability(device, model);
    else if (activeAssetPortraitTab === "exposure") content.innerHTML = renderAssetPortraitExposure(device, model);
    else content.innerHTML = renderAssetPortraitOverview(device, model);
    content.querySelectorAll('.asset-portrait-pagination').forEach(pager => pager.remove());
    window.PlatformContentLayers.paginateTables(content);
    if (activeAssetPortraitTab === "vulnerability") {
      renderAssetBaselineHistory(device);
      renderAssetBaselineTask(device);
    }
    content.scrollTop = 0;
  }

  function renderAssetBaselineTask(device) {
    const host = document.querySelector("[data-asset-baseline-task]");
    if (!host || !device || activeAssetPortraitTab !== "vulnerability") return;
    const query = assetBaselineTaskQuery(device);
    const task = scanTasks.latest(query);
    const lastCompleted = scanTasks.latest(query, true);
    if ((lastCompleted ? lastCompleted.id : "") !== assetBaselineHistoryRenderedTaskId) renderAssetBaselineHistory(device);
    host.hidden = !task;
    if (!task) return;
    const state = scanTasks.progress(task);
    host.innerHTML = '<strong>' + (state.done ? "当前资产基线核查已完成" : "当前资产基线核查进行中") + '</strong>' +
      '<span class="asset-portrait-baseline-task__detail">' + escapeHtml(device.name) + ' · ' + state.completedUnits + ' / ' + task.totalUnits + ' 项<small>' + (lastCompleted ? '上次核查时间：' + formatAssetBaselineTime(lastCompleted.startedAt + lastCompleted.durationMs) : '首次核查进行中') + '</small></span>' +
      '<progress value="' + state.percent + '" max="100" aria-label="当前资产基线核查进度"></progress><b>' + state.percent + '%</b>';
  }

  function openAssetBaselineConfirm(trigger) {
    const device = deviceRegistry.get(assetPortraitDeviceId);
    const popover = document.querySelector("[data-asset-baseline-confirm]");
    if (!device || !popover) return;
    pendingAssetBaselineDeviceId = device.id;
    assetBaselineConfirmReturnTarget = trigger;
    popover.querySelector("[data-asset-baseline-confirm-message]").textContent = "是否对 “" + device.name + "” 资产进行基线核查？";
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
    scanTasks.start({
      type: "baseline", scope: "asset", siteId: device.siteId, siteLabel: device.site,
      assetId: device.id, assetName: device.name, totalUnits: scanTasks.BASELINE_ITEM_COUNT,
      unitLabel: "项", score: getAssetPortraitScore(device, getPortraitDeviceAlerts(device))
    });
    closeAssetBaselineConfirm();
    renderAssetBaselineTask(device);
  }

  function getPortraitAlertById(alertId) {
    const topology = getActiveTopology();
    return (topology.alerts || []).find(function (alert) { return alert.id === alertId; });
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
    (batch.length ? batch : [alert]).forEach(item => window.PlatformProvinceAlarms.updateStatus(item, '处理中'));
    closePortraitAlertConfirm(false);
    const topology = getActiveTopology();
    const device = deviceRegistry.get(assetPortraitDeviceId);
    if (device && activeAssetPortraitTab === "alerts") renderAssetPortrait(device);
    if (!document.querySelector("[data-space-portrait-modal]").hidden && activeSpacePortraitTab === "alerts") renderSpacePortrait();
    renderDetailAlerts(topology);
    const disposeButton = Array.from(document.querySelectorAll("[data-portrait-alert-dispose]")).find(function (button) {
      return button.dataset.portraitAlertDispose === alertId || (batch.length && button.dataset.portraitAlertDispose === batch[0].id);
    });
    if (disposeButton) disposeButton.focus({ preventScroll: true });
    showToast(batch.length ? "已确认 " + batch.length + " 条告警，状态更新为处理中。" : "告警“" + alert.title + "”已确认，当前进入处置中状态。");
  }

  function openAssetPortrait(device, tabKey, trigger, alertId, presentation) {
    const modal = document.querySelector("[data-asset-portrait-modal]");
    if (!device || !modal || !["site", "backbone"].includes(activeTopologyMode)) return;
    if (device.domain === "backbone") backboneOperations.beginPortrait(device);
    const requestedTab = ASSET_PORTRAIT_TABS.some(function (tab) { return tab.key === tabKey; }) ? tabKey : "overview";
    assetPortraitReturnTarget = trigger || document.activeElement;
    modal.dataset.presentation = presentation || 'drawer';
    assetBaselineHistoryPage = 1;
    assetBaselineHistoryRenderedTaskId = "";
    assetPortraitDeviceId = device.id;
    activeAssetPortraitTab = requestedTab;
    assetPortraitSelectedAlertId = requestedTab === "alerts" ? (alertId || "") : "";
    closeAssetBaselineConfirm(false);
    closePortraitAlertConfirm(false);
    closeTopologyFilter(false);
    closeAssetConfig();
    renderAssetPortrait(device);
    modal.hidden = false;
    if (device.domain === "backbone") {
      backboneOperations.setBackgroundInert(true);
    }
    const closeButton = modal.querySelector('[data-asset-portrait-close="button"]');
    if (closeButton) closeButton.setAttribute('aria-label', presentation === 'modal' ? '关闭资产详情' : '关闭资产画像抽屉');
    if (presentation === 'modal') window.PlatformContentLayers.open(modal, { trigger: assetPortraitReturnTarget, onClose: closeAssetPortrait, focus: closeButton });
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
    closeAssetBaselineConfirm(false);
    closePortraitAlertConfirm(false);
    if (modal.dataset.presentation === 'modal') window.PlatformContentLayers.close(modal, restoreFocus);
    modal.hidden = true;
    if (modal.classList.contains("is-router-portrait")) {
      modal.classList.remove("is-router-portrait");
      backboneOperations.setBackgroundInert(false);
    }
    assetPortraitDeviceId = "";
    assetPortraitSelectedAlertId = "";
    if (restoreFocus !== false && assetPortraitReturnTarget && assetPortraitReturnTarget.isConnected) {
      assetPortraitReturnTarget.focus({ preventScroll: true });
    }
    assetPortraitReturnTarget = null;
  }

  function spacePortraitIcon(name, label) {
    return '<img src="' + SPACE_ICON_ROOT + 'space-portrait-' + name + '.svg" alt="' + escapeHtml(label || "") + '">';
  }

  function getSpacePortraitAssets() {
    return Array.from(deviceRegistry.values()).filter(function (device) { return device.siteId === activeSite.id; });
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
    const alerts = activeSite.alerts || [];
    const security = assets.filter(function (device) { return device.category === "安全设备" || device.category === "纵密设备"; });
    const monitors = assets.filter(function (device) { return /检测|采集|审计/.test(device.type); });
    const countHealthy = function (items) { return items.filter(function (item) { return item.status !== "告警"; }).length; };
    const percent = function (numerator, denominator) { return denominator ? Math.round(numerator / denominator * 100) + "%" : "—"; };
    return {
      assets: assets,
      alerts: alerts,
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
    const urgent = snapshot.alerts.filter(function (alert) { return getPortraitSeverity(alert).key === "urgent"; }).length;
    const major = snapshot.alerts.filter(function (alert) { return getPortraitSeverity(alert).key === "major"; }).length;
    sidebar.innerHTML = '<div class="space-portrait-sidebar__hero">' + spacePortraitIcon("building", "") +
      '<strong>' + escapeHtml(getSiteLabel(activeSite)) + '</strong><small>实际网络拓扑</small></div>' +
      '<dl class="space-portrait-sidebar__facts">' +
        '<div><dt>空间资产</dt><dd>' + (assets.length + snapshot.unknown.length) + '</dd></div>' +
        '<div><dt>已知设备</dt><dd>' + assets.length + '</dd></div>' +
        '<div><dt>未知设备</dt><dd>' + snapshot.unknown.length + '</dd></div>' +
        '<div><dt>安防设备</dt><dd>' + snapshot.security.length + '</dd></div>' +
        '<div><dt>网络设备</dt><dd>' + count(function (item) { return item.category === "交换设备" || item.category === "网元"; }) + '</dd></div>' +
        '<div><dt>主机设备</dt><dd>' + count(function (item) { return item.category === "服务器" || item.category === "终端"; }) + '</dd></div>' +
        '<div><dt>监测装置</dt><dd>' + count(function (item) { return /检测|采集|审计/.test(item.type); }) + '</dd></div>' +
      '</dl>' +
      '<dl class="space-portrait-sidebar__facts is-secondary">' +
        '<div><dt>空间行为</dt><dd>5</dd></div><div><dt>可疑行为</dt><dd>' + snapshot.alerts.filter(function (alert) { return alert.domain === "operations"; }).length + '</dd></div>' +
        '<div><dt>越线行为</dt><dd>0</dd></div><div><dt>安全告警</dt><dd>' + snapshot.alerts.length + '</dd></div>' +
        '<div><dt>紧急告警</dt><dd>' + urgent + '</dd></div><div><dt>重要告警</dt><dd>' + major + '</dd></div>' +
      '</dl>';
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

  function renderSpacePortraitOverview(snapshot) {
    const domainKeys = getDomainKeys(activeSite);
    const nodes = domainKeys.map(function (key) {
      const count = snapshot.assets.filter(function (device) { return device.domain === key; }).length;
      return '<div class="space-portrait-map-node"><span>' + domainMeta[key].icon + '</span><strong>' + domainMeta[key].label + '</strong><small>' + count + ' 台已知资产</small></div>';
    }).join('<span class="space-portrait-map-link" aria-hidden="true"></span>');
    const riskItems = [
      ["系统配置", snapshot.alerts.filter(function (item) { return item.domain === "service"; }).length],
      ["运行情况", snapshot.alerts.filter(function (item) { return item.domain === "operations"; }).length],
      ["口令强度", 0], ["漏洞风险", activeSite.issues.length], ["自主可控", 0]
    ];
    const critical = snapshot.alerts.filter(function (item) { return getPortraitSeverity(item).key === "urgent"; }).length;
    return '<div class="space-portrait-overview">' +
      portraitPanel("网络空间图", '<div class="space-portrait-map"><div class="space-portrait-map__path">' + nodes + '</div><div class="space-portrait-map__footer"><span>当前位置：' + escapeHtml(getSiteLabel(activeSite)) + '</span><span>安全域 ' + domainKeys.length + ' 个 · 纵向加密装置 ' + activeSite.encryption + ' 台</span></div></div>', "space-portrait-overview__map") +
      portraitPanel("脆弱性评估", '<div class="space-portrait-risk-head">' + spacePortraitIcon("shield", "") + '<div><strong>' + Math.max(55, 92 - snapshot.alerts.length * 2 - activeSite.issues.length * 5) + ' 分</strong><span>空间安全评分</span></div></div><ul class="space-portrait-risk-list">' + riskItems.map(function (row) { return '<li><span>' + row[0] + '</span><strong>' + row[1] + ' 项待核验</strong></li>'; }).join("") + '</ul>', "space-portrait-overview__risk") +
      portraitPanel("空间行为", '<div class="space-portrait-stat-grid"><div><strong>5</strong><span>空间行为</span></div><div><strong>' + snapshot.alerts.filter(function (item) { return item.domain === "operations"; }).length + '</strong><span>可疑行为</span></div><div><strong>0</strong><span>越线行为</span></div></div>' + renderSpaceBars([14, 24, 20, 36, 25, 46, 31, 52, 45, 58, 42, 33], "近 24 小时空间行为趋势"), "space-portrait-overview__behavior") +
      portraitPanel("安全告警", '<div class="space-portrait-alert-summary"><div><strong>' + snapshot.alerts.length + '</strong><span>告警总数</span></div><div><strong>' + snapshot.alerts.filter(function (item) { return item.status === "未确认"; }).length + '</strong><span>未确认</span></div><div><strong>' + snapshot.alerts.filter(function (item) { return item.status === "处理中"; }).length + '</strong><span>处理中</span></div><div><strong>' + critical + '</strong><span>紧急</span></div></div><ul class="space-portrait-recent-alerts">' + snapshot.alerts.slice(0, 3).map(function (alert) { return '<li><span class="asset-portrait-level is-' + getPortraitSeverity(alert).key + '">' + getPortraitSeverity(alert).label + '</span><span>' + escapeHtml(alert.title) + '</span></li>'; }).join("") + '</ul>', "space-portrait-overview__alerts") +
      portraitPanel("暴露面", '<div class="space-portrait-exposure"><div><strong>' + (snapshot.assets.length * 2) + '</strong><span>开放端口</span></div><div><strong>' + domainKeys.length + '</strong><span>网络访问可达域</span></div><div><strong>0</strong><span>异常外设接入</span></div><div><strong>3</strong><span>应用协议类型</span></div></div>', "space-portrait-overview__exposure") +
      portraitPanel("资产管控", '<div class="space-portrait-control"><div><strong>' + snapshot.assets.length + '</strong><span>已登记资产</span></div><div><strong>' + snapshot.unknown.length + '</strong><span>待识别资产</span></div><div><strong>' + snapshot.security.length + '</strong><span>安防设备</span></div></div>', "space-portrait-overview__control") +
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

  function renderSpacePortraitAssets(snapshot) {
    const known = spaceAssetsMode === "known";
    const raw = known ? snapshot.assets.map(function (device) {
      return { id: device.id, name: device.name, shortName: device.name.split(" · ").pop(), ip: device.networkInfo.managementIp, type: device.type, status: "注册完成", domain: getDomainLabel(device.domain), device: device };
    }) : snapshot.unknown;
    const keyword = spaceAssetsSearch.trim().toLowerCase();
    const filtered = raw.filter(function (item) {
      return (!keyword || [item.id, item.name, item.ip, item.type].join(" ").toLowerCase().includes(keyword)) &&
        (spaceAssetsType === "all" || item.type === spaceAssetsType);
    });
    const pages = Math.max(1, Math.ceil(filtered.length / spaceAssetsPageSize));
    spaceAssetsPage = Math.max(1, Math.min(Math.trunc(spaceAssetsPage) || 1, pages));
    const rows = filtered.slice((spaceAssetsPage - 1) * spaceAssetsPageSize, spaceAssetsPage * spaceAssetsPageSize);
    const typeOptions = Array.from(new Set(raw.map(function (item) { return item.type; }))).sort().map(function (type) {
      return '<option value="' + escapeHtml(type) + '"' + (spaceAssetsType === type ? ' selected' : '') + '>' + escapeHtml(type) + '</option>';
    }).join("");
    const toolbar = '<div class="space-portrait-toolbar"><div class="space-portrait-segment"><button type="button" data-space-assets-mode="known" class="' + (known ? 'is-active' : '') + '">已知资产 ' + snapshot.assets.length + '</button><button type="button" data-space-assets-mode="unknown" class="' + (!known ? 'is-active' : '') + '">未知资产 ' + snapshot.unknown.length + '</button></div><div class="space-portrait-toolbar__actions"><button type="button" data-space-refresh>刷新</button><button type="button" data-space-reset>重置</button><button type="button" data-space-filter-toggle aria-expanded="' + spaceAssetsFilterOpen + '">筛选</button></div></div>' +
      (spaceAssetsFilterOpen ? '<div class="space-portrait-filters"><input type="search" data-space-search-input value="' + escapeHtml(spaceAssetsSearch) + '" placeholder="资产名称 / ID / IP" aria-label="搜索空间资产"><button type="button" data-space-search-submit>查询</button><label>资产类型 <select data-space-assets-type><option value="all">全部类型</option>' + typeOptions + '</select></label></div>' : '');
    const table = '<div class="space-portrait-table-wrap"><table class="space-portrait-table space-portrait-assets-table"><thead><tr><th>采集开关</th><th>资产 ID</th><th>资产名称</th><th>资产简称</th><th>管理 IP</th><th>资产类型</th><th>确认状态</th><th>投运状态</th><th>所属域</th><th>操作</th></tr></thead><tbody>' + (rows.length ? rows.map(function (item) {
      const enabled = !spaceCollectionDisabled.has(item.id) && known;
      return '<tr><td><button class="space-portrait-switch' + (enabled ? ' is-on' : '') + '" type="button" data-space-collection="' + escapeHtml(item.id) + '" aria-pressed="' + enabled + '" aria-label="' + escapeHtml(item.name) + '采集开关">' + (enabled ? '开启' : '关闭') + '</button></td>' +
        '<td>' + escapeHtml(item.device ? item.device.deviceInfo.assetId : item.id) + '</td><td>' + escapeHtml(item.name) + '</td><td>' + escapeHtml(item.shortName) + '</td><td>' + escapeHtml(item.ip) + '</td><td>' + escapeHtml(item.type) + '</td><td>' + escapeHtml(item.status) + '</td><td>' + (known ? '已投运' : '待确认') + '</td><td>' + escapeHtml(item.domain) + '</td><td>' + (item.device ? '<button type="button" class="space-portrait-link" data-space-open-asset-id="' + escapeHtml(item.id) + '">查看详情</button>' : '<span>待识别</span>') + '</td></tr>';
    }).join("") : '<tr><td colspan="10">' + renderSpaceEmpty("没有匹配的资产", "请调整搜索条件或切换资产类型。") + '</td></tr>') + '</tbody></table></div>';
    return toolbar + portraitPanel("空间资产明细", table + renderSpacePortraitPagination(filtered.length, spaceAssetsPage, pages), "space-portrait-assets-panel");
  }

  function renderSpacePortraitBehavior(snapshot) {
    const assets = snapshot.assets;
    const sample = assets.slice(0, 5);
    const events = ["配置采集", "管理登录", "状态心跳", "拓扑发现", "日志上送"].map(function (category, index) {
      const device = sample[index] || assets[0];
      return { category: category, device: device, time: "2026-09-16 " + String(14 - index).padStart(2, "0") + ":" + String(12 + index * 7).padStart(2, "0") + ":00" };
    });
    const rangeLabel = spaceBehaviorRange === "month" ? "近一月" : spaceBehaviorRange === "custom" ? "自定义" : "近一周";
    const rangeDates = spaceBehaviorRange === "month" ? "2026/08/23—2026/09/21" : spaceBehaviorRange === "custom" ? "2026/09/18—2026/09/21" : "2026/09/15—2026/09/21";
    const rangeValues = spaceBehaviorRange === "month" ? [20, 32, 22, 36, 31, 51, 44, 56, 38, 62, 48, 41] : spaceBehaviorRange === "custom" ? [10, 18, 16, 29, 20, 33, 27, 42, 36, 51, 39, 30] : [15, 20, 18, 24, 30, 28, 22, 36, 32, 45, 38, 28];
    const rangeTools = '<div class="space-portrait-range"><span>' + rangeDates + '</span><button type="button" data-space-behavior-range="week" class="' + (spaceBehaviorRange === "week" ? 'is-active' : '') + '">近一周</button><button type="button" data-space-behavior-range="month" class="' + (spaceBehaviorRange === "month" ? 'is-active' : '') + '">近一月</button><button type="button" data-space-behavior-range="custom" class="' + (spaceBehaviorRange === "custom" ? 'is-active' : '') + '">自定义</button></div>';
    const visibleEvents = spaceBehaviorCategory === "all" ? events : events.filter(function (item) { return item.category === spaceBehaviorCategory; });
    const body = '<div class="space-portrait-behavior-top">' +
      portraitPanel("行为类型", rangeTools + '<div class="space-portrait-behavior-types"><div><strong>' + events.length + '</strong><span>空间行为</span></div><div><strong>0</strong><span>越线行为</span></div><div><strong>' + snapshot.alerts.filter(function (item) { return item.domain === "operations"; }).length + '</strong><span>可疑行为</span></div></div>' + renderSpaceBars(rangeValues, rangeLabel + "行为类型趋势")) +
      portraitPanel("可疑行为", rangeTools + '<div class="space-portrait-defense">' + spacePortraitIcon("shield", "") + '<strong>' + snapshot.alerts.filter(function (item) { return item.domain === "operations"; }).length + '</strong><span>安防设施运行异常</span></div><div class="space-portrait-defense-steps">' + ["初始访问", "执行", "持久化", "提升权限", "横向移动", "发现"].map(function (label) { return '<span>' + label + '</span>'; }).join("") + '</div>') +
      portraitPanel("行为趋势", '<div class="space-portrait-behavior-types"><div><strong>' + events.length + '</strong><span>空间行为</span></div><div><strong>' + snapshot.alerts.filter(function (item) { return item.domain === "operations"; }).length + '</strong><span>可疑行为</span></div><div><strong>0</strong><span>越线行为</span></div></div>' + renderSpaceBars([23, 27, 34, 25, 42, 30, 38, 45, 50, 44, 32, 28], "近 24 小时行为趋势")) + '</div>';
    const rows = visibleEvents.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + item.time + '</td><td>' + item.category + '</td><td>' + (item.category === "拓扑发现" ? "识别上联设备与拓扑连接关系" : item.category) + '</td><td>正常</td><td>' + escapeHtml(item.device ? item.device.networkInfo.managementIp : "—") + '</td><td>' + escapeHtml(item.device ? item.device.name : "—") + '</td><td>安全监测平台</td></tr>';
    }).join("");
    return body + '<div class="space-portrait-toolbar"><strong>最新行为</strong><div class="space-portrait-toolbar__actions"><button type="button" data-space-refresh>刷新</button><button type="button" data-space-reset>重置</button><button type="button" data-space-filter-toggle aria-expanded="' + spaceBehaviorFilterOpen + '">筛选</button></div></div>' +
      (spaceBehaviorFilterOpen ? '<div class="space-portrait-filters"><label>行为类别 <select data-space-behavior-category><option value="all">全部类别</option>' + ["配置采集", "管理登录", "状态心跳", "拓扑发现", "日志上送"].map(function (category) { return '<option value="' + category + '"' + (spaceBehaviorCategory === category ? ' selected' : '') + '>' + category + '</option>'; }).join("") + '</select></label></div>' : '') +
      portraitPanel("最近采集记录", '<div class="space-portrait-table-wrap"><table class="space-portrait-table"><thead><tr><th>序号</th><th>发生时间</th><th>行为类别</th><th>描述</th><th>风险标签</th><th>主体</th><th>客体</th><th>上报设备</th></tr></thead><tbody>' + rows + '</tbody></table></div><div class="space-portrait-pagination">共 ' + visibleEvents.length + ' 条数据</div>', "space-portrait-behavior-list");
  }

  function renderSpacePortraitAlerts(snapshot) {
    const allAlerts = snapshot.alerts;
    const keyword = spaceAlertSearch.trim().toLowerCase();
    const alerts = allAlerts.filter(function (alert) {
      return (spaceAlertLevel === "all" || getPortraitSeverity(alert).key === spaceAlertLevel) &&
        (!keyword || [alert.title, alert.description, alert.id].join(" ").toLowerCase().includes(keyword));
    });
    const countLevel = function (key) { return allAlerts.filter(function (alert) { return getPortraitSeverity(alert).key === key; }).length; };
    const stats = portraitPanel("告警统计", '<div class="space-portrait-alert-hero"><div><span>告警总数</span><strong>' + allAlerts.length + '</strong></div><dl><div><dt>紧急</dt><dd>' + countLevel("urgent") + '</dd></div><div><dt>重要</dt><dd>' + countLevel("major") + '</dd></div></dl></div><div class="space-portrait-behavior-types"><div><strong>' + allAlerts.filter(function (item) { return item.status === "未确认"; }).length + '</strong><span>未确认</span></div><div><strong>' + allAlerts.filter(function (item) { return item.status === "处理中"; }).length + '</strong><span>处理中</span></div><div><strong>0</strong><span>处置完成</span></div></div>');
    const distribution = portraitPanel("类型分布", '<div class="space-portrait-distribution">' + ["operations", "gateway", "service"].map(function (domain) {
      const label = domain === "operations" ? "运行异常" : domain === "gateway" ? "链路异常" : "资源异常";
      const count = allAlerts.filter(function (item) { return item.domain === domain; }).length;
      return '<div><strong>' + label + '</strong><span>' + count + ' 条</span><i style="--bar-width:' + (allAlerts.length ? Math.round(count / allAlerts.length * 100) : 0) + '%"></i></div>';
    }).join("") + '</div>');
    const trend = portraitPanel("告警趋势", '<div class="space-portrait-range"><span>2026/09/15—2026/09/21</span><span>近一周</span><select data-space-alert-level aria-label="按告警等级筛选"><option value="all">按告警等级</option><option value="urgent"' + (spaceAlertLevel === "urgent" ? ' selected' : '') + '>紧急</option><option value="major"' + (spaceAlertLevel === "major" ? ' selected' : '') + '>重要</option><option value="normal"' + (spaceAlertLevel === "normal" ? ' selected' : '') + '>一般</option><option value="notice"' + (spaceAlertLevel === "notice" ? ' selected' : '') + '>告知</option></select></div>' + renderSpaceBars([18, 28, 17, 39, 22, 31, 25], "近一周告警趋势统计"));
    const rows = alerts.map(function (alert, index) {
      const device = deviceRegistry.get(activeSite.id + "-asset-" + alert.assetTemplateId);
      const severity = getPortraitSeverity(alert);
      const latestTime = alert.occurredAt.slice(0, 17) + String(18 + allAlerts.indexOf(alert) * 7).padStart(2, "0");
      return '<tr><td><input type="checkbox" data-space-alert-select-id="' + escapeHtml(alert.id) + '" aria-label="选择告警 ' + escapeHtml(alert.id) + '"></td><td>' + (index + 1) + '</td><td>' + escapeHtml(alert.occurredAt) + '</td><td>' + escapeHtml(latestTime) + '</td><td>' + escapeHtml(alert.title) + '</td><td>' + escapeHtml(getPortraitAlertType(alert)) + '</td><td>' + escapeHtml(alert.description) + '</td><td><span class="asset-portrait-level is-' + severity.key + '">' + severity.label + '</span></td><td>' + escapeHtml(device ? device.networkInfo.managementIp : "—") + '</td><td>' + escapeHtml(device ? device.name : "—") + '</td><td>' + escapeHtml(alert.source) + '</td><td>' + escapeHtml(device ? device.networkInfo.upstreamPort : "—") + '</td><td>' + escapeHtml(getSiteLabel(activeSite)) + '</td><td>' + escapeHtml(getDomainLabel(alert.domain)) + '</td><td>' + escapeHtml(alert.status) + '</td><td>' + renderPortraitAlertActions(alert) + '</td></tr>';
    }).join("");
    return '<div class="space-portrait-alert-top">' + stats + distribution + trend + '</div><div class="space-portrait-toolbar"><div><button type="button" data-space-batch-confirm>批量确认</button><button type="button" data-space-batch-dispose>批量处置</button></div><div class="space-portrait-toolbar__actions"><input type="search" data-space-alert-search-input value="' + escapeHtml(spaceAlertSearch) + '" placeholder="搜索告警名称 / 编号" aria-label="搜索告警"><button type="button" data-space-alert-search-submit>查询</button><button type="button" data-space-refresh>刷新</button><button type="button" data-space-reset>重置</button></div></div>' +
      portraitPanel("告警明细", '<div class="space-portrait-table-wrap"><table class="space-portrait-table space-portrait-alert-table"><thead><tr><th>选择</th><th>序号</th><th>开始时间</th><th>最新时间</th><th>告警名称</th><th>告警类型</th><th>描述</th><th>告警等级</th><th>发起资产</th><th>受影响资产</th><th>上报设备</th><th>采集线路</th><th>区域</th><th>安全区</th><th>处理状态</th><th>操作</th></tr></thead><tbody>' + (rows || '<tr><td colspan="16">' + renderSpaceEmpty("没有匹配的告警", "请调整等级或搜索条件。") + '</td></tr>') + '</tbody></table></div><div class="space-portrait-pagination">共 ' + alerts.length + ' 条数据</div>', "space-portrait-alert-list");
  }

  function renderSpacePortraitVulnerability(snapshot) {
    const score = Math.max(55, 92 - snapshot.alerts.length * 2 - activeSite.issues.length * 5);
    const security = snapshot.security;
    const boundary = snapshot.assets.filter(function (item) { return item.domain === "gateway"; });
    const internal = snapshot.assets.filter(function (item) { return item.domain !== "gateway"; });
    const evaluated = [
      ["系统配置", "策略配置完整性", activeSite.issues.length ? "待核验" : "合格"],
      ["运行情况", "资产在线状态", "合格"],
      ["安全防护", "告警关联风险", snapshot.alerts.length ? "待核验" : "合格"],
      ["边界防护", "纵向加密装置完整性", activeSite.encryption < 2 ? "待核验" : "合格"],
      ["口令强度", "弱口令配置", "合格"],
      ["自主可控", "设备与平台受控情况", "合格"]
    ];
    const scoredAssets = snapshot.assets.slice(0, 12).map(function (device, index) {
      const value = Math.max(65, 94 - device.alarmCount * 8 - (device.status === "需关注" ? 6 : 0));
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(device.name) + '</td><td>' + escapeHtml(device.networkInfo.managementIp) + '</td><td>' + escapeHtml(device.type) + '</td><td>' + value + ' 分</td><td><button type="button" class="space-portrait-link" data-space-open-asset-id="' + escapeHtml(device.id) + '">查看详情</button></td></tr>';
    }).join("");
    return '<div class="space-portrait-vulnerability-top">' +
      portraitPanel("空间安全评分", '<div class="space-portrait-score">' + spacePortraitIcon("shield", "") + '<div><strong>' + score + '</strong><span>分</span></div><p>' + (score >= 85 ? "空间安全性较高" : "存在待核验风险项，建议优先核查") + '</p></div><ul class="space-portrait-risk-list">' + evaluated.map(function (row) { return '<li><span>' + row[0] + ' · ' + row[1] + '</span><strong>' + row[2] + '</strong></li>'; }).join("") + '</ul>') +
      portraitPanel("评估资产分布", '<div class="space-portrait-category-cards"><div><strong>' + security.length + '</strong><span>安防设施</span></div><div><strong>' + boundary.length + '</strong><span>边界主机及网元</span></div><div><strong>' + internal.length + '</strong><span>内部主机及终端</span></div></div>') +
    '</div>' + portraitPanel("设备评估明细", '<div class="space-portrait-table-wrap"><table class="space-portrait-table"><thead><tr><th>序号</th><th>设备名称</th><th>设备 IP</th><th>设备类型</th><th>评估分</th><th>操作</th></tr></thead><tbody>' + scoredAssets + '</tbody></table></div><div class="space-portrait-pagination">共 ' + snapshot.assets.length + ' 台已知资产 · 展示前 12 台</div>', "space-portrait-vulnerability-list");
  }

  function renderSpacePortrait() {
    const modal = document.querySelector("[data-space-portrait-modal]");
    const content = document.querySelector("[data-space-portrait-content]");
    const context = document.querySelector("[data-space-portrait-context]");
    const kpis = document.querySelector("[data-space-portrait-kpis]");
    if (!modal || modal.hidden || !content || !context || !kpis) return;
    const snapshot = getSpacePortraitSnapshot();
    context.textContent = getSiteLabel(activeSite) + " · 实际网络拓扑";
    renderSpacePortraitTabs();
    renderSpacePortraitSidebar(snapshot);
    kpis.hidden = activeSpacePortraitTab !== "overview";
    kpis.innerHTML = kpis.hidden ? "" : snapshot.metrics.map(function (metric) { return '<div><strong>' + metric[1] + '</strong><span>' + metric[0] + '</span></div>'; }).join("");
    if (activeSpacePortraitTab === "assets") content.innerHTML = renderSpacePortraitAssets(snapshot);
    else if (activeSpacePortraitTab === "behavior") content.innerHTML = renderSpacePortraitBehavior(snapshot);
    else if (activeSpacePortraitTab === "alerts") content.innerHTML = renderSpacePortraitAlerts(snapshot);
    else if (activeSpacePortraitTab === "vulnerability") content.innerHTML = renderSpacePortraitVulnerability(snapshot);
    else content.innerHTML = renderSpacePortraitOverview(snapshot);
    if (activeSpacePortraitTab !== 'assets') {
      content.querySelectorAll('.asset-portrait-pagination, .space-portrait-pagination').forEach(pager => pager.remove());
      window.PlatformContentLayers.paginateTables(content);
    }
    content.scrollTop = 0;
  }

  function openSpacePortrait() {
    const modal = document.querySelector("[data-space-portrait-modal]");
    if (!modal || activeTopologyMode !== "site") return;
    spacePortraitReturnTarget = document.querySelector("[data-topology-viewport]");
    activeSpacePortraitTab = "overview";
    spaceAssetsMode = "known";
    spaceAssetsPage = 1;
    spaceAssetsSearch = "";
    spaceAssetsType = "all";
    spaceAssetsFilterOpen = false;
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
    const detail = document.querySelector("[data-topology-detail-view]");
    if (detail) detail.inert = true;
    renderSpacePortrait();
    const closeButton = modal.querySelector('[data-space-portrait-close="button"]');
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeSpacePortrait(restoreFocus) {
    const modal = document.querySelector("[data-space-portrait-modal]");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    const detail = document.querySelector("[data-topology-detail-view]");
    if (detail) detail.inert = false;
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
    renderDetailAlerts(site);
    updateDomainSelection(activeDomain, false);
    resetTopologyTransform();
    document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
  }

  function openBackboneDetail(trigger) {
    activeTopologyMode = "backbone";
    activeDomain = "backbone";

    const assetView = document.querySelector("[data-asset-drilldown-view]");
    const currentDomainLabel = document.querySelector("[data-current-domain-label]");
    enterTopology(trigger);
    if (assetView) assetView.hidden = true;
    closeTopologyFilter(false);
    closeTopologyContextMenu();
    closeAssetContextMenu(false);
    closeAssetPortrait(false);
    closeSpacePortrait(false);
    assetViewReturnTarget = null;
    if (currentDomainLabel) currentDomainLabel.textContent = "传输网管网";

    updateDetailInspectorLayout(backboneTopology);
    updateDetailHeader(backboneTopology);
    renderTopology(backboneTopology);
    backboneOperations.updateMarkers();
    renderDetailAlerts(backboneTopology);
    resetTopologyTransform();
    document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
  }

  function closeDetail() {
    backboneOperations.close(false);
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
    if (!alert) return;
    const topology = getActiveTopology();
    const device = deviceRegistry.get(topology.id + '-asset-' + alert.assetTemplateId);
    const fields = [
      ['告警编号', alert.id], ['所属位置', getSiteLabel(topology)], ['关联资产', device ? device.name : '未关联资产'],
      ['告警级别', alert.severity], ['处置状态', alert.status], ['发生时间', alert.occurredAt],
      ['告警来源', alert.source], ['告警内容', alert.description], ['监测指标', alert.metric],
      ['判定条件', alert.threshold], ['当前观测', alert.observed], ['处置建议', alert.suggestion]
    ].map(([label, value]) => ({ label, code: '', value: value ?? '—' }));
    window.PlatformContentLayers.showDetail(alert.title, renderAssetModelFields(fields), trigger);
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
    document.addEventListener("click", function (event) {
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
        spaceAssetsSearch = "";
        spaceAssetsType = "all";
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
        else spaceAssetsFilterOpen = !spaceAssetsFilterOpen;
        renderSpacePortrait();
        return;
      }
      const spaceSearch = event.target.closest("[data-space-search-submit]");
      if (spaceSearch) {
        spaceAssetsSearch = document.querySelector("[data-space-search-input]").value;
        spaceAssetsPage = 1;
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
        spaceAssetsSearch = "";
        spaceAssetsType = "all";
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

      const alertOpen = event.target.closest("[data-open-alert-id]");
      if (alertOpen) {
        const alert = getPortraitAlertById(alertOpen.dataset.openAlertId);
        if (alert) openAlertDetail(alert, alertOpen);
        else showToast("该告警暂未关联可查看的资产。");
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
      if (event.target.closest('[data-clear-issue-focus]')) {
        clearIssueFocus();
        document.querySelector('[data-detail-context-title]').focus({ preventScroll: true });
        return;
      }
      const issueCard = event.target.closest("[data-issue-site-id][data-issue-domain]");
      if (issueCard) {
        let trigger = issueCard;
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
      if (event.target.matches("[data-space-assets-type]")) {
        spaceAssetsType = event.target.value;
        spaceAssetsPage = 1;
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
      if (!event.ctrlKey) return;
      event.preventDefault();
      closeTopologyContextMenu();
      closeAssetContextMenu(false);
      setTopologyScale(topologyScale + (event.deltaY < 0 ? TOPOLOGY_SCALE_STEP : -TOPOLOGY_SCALE_STEP));
    }, { passive: false });

    viewport.addEventListener("contextmenu", function (event) {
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
    backboneOperations.configure({
      isBackbone: function () { return activeTopologyMode === "backbone" && !document.querySelector("[data-topology-detail-view]").hidden; },
      getAssets: getCurrentTopologyAssets,
      getLinks: function () { return Array.from(document.querySelectorAll("[data-backbone-link-id]")).map(function (line) { return { id: line.dataset.backboneLinkId, sourceId: line.dataset.sourceId, targetId: line.dataset.targetId, label: line.dataset.linkLabel }; }); },
      getView: function () { return { scale: topologyScale, panX: topologyPanX, panY: topologyPanY }; },
      setView: function (view) { topologyScale = Math.max(MIN_TOPOLOGY_SCALE, Math.min(MAX_TOPOLOGY_SCALE, view.scale)); topologyPanX = view.panX; topologyPanY = view.panY; applyTopologyTransform(); },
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
        renderTopology(backboneTopology);
        if (deviceRegistry.has(selectedId)) updateSelectedDevice(selectedId);
      },
      refresh: function () {
        const bookmark = backboneOperations.focusBookmark();
        backboneOperations.updateMarkers();
        updateDetailHeader(backboneTopology);
        const portrait = document.querySelector("[data-asset-portrait-modal]");
        if (!portrait.hidden && assetPortraitDeviceId) renderAssetPortrait(deviceRegistry.get(assetPortraitDeviceId));
        backboneOperations.restoreBookmark(bookmark);
      },
      toast: showToast
    });
    updatePrototypeScale();
    window.requestAnimationFrame(updatePrototypeScale);
    renderOverviewResourceStats();
    renderArchitecture();
    renderOverviewIssues();
    bindPageEvents();
    window.setInterval(function () {
      const portrait = document.querySelector("[data-asset-portrait-modal]");
      if (!portrait || portrait.hidden || activeAssetPortraitTab !== "vulnerability") return;
      renderAssetBaselineTask(deviceRegistry.get(assetPortraitDeviceId));
    }, 500);
  });

  window.addEventListener("resize", updatePrototypeScale);
})();
