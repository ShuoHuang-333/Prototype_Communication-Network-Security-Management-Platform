/* Site inventory transcribed from the supplied Shanghai asset overview.
 * Nodes represent the individually drawn assets. Diagram annotations, SDH
 * transport clouds, and paths without identifiable endpoints stay out.
 * Inventory fields absent from the diagram, including addresses and operating
 * state, are assigned for the prototype.
 */
(function () {
  "use strict";

  const types = {
    terminal: { type: "网管终端", category: "终端", symbol: "terminal" },
    kvm: { type: "KVM", category: "终端", symbol: "terminal" },
    nms: { type: "网管服务器", category: "服务器", symbol: "nms-server" },
    server: { type: "服务器", category: "服务器", symbol: "server" },
    database: { type: "数据库服务器", category: "服务器", symbol: "server" },
    // 安全审计、防病毒、运行安全监管、威胁监测与流量分析、漏洞自动检测系统暂用服务器图标。
    // 如需恢复这批系统的原图标，将 security 的 symbol 改回 "ids"（ids.svg）。
    security: { type: "安全设备", category: "安全设备", symbol: "server" },
    // 上海 IPS 图标上的字样为 IDS，资产名称由各站点记录提供。
    ips: { type: "入侵防御设备", category: "安全设备", symbol: "ips" },
    monitor: { type: "监测装置", category: "监测装置", symbol: "monitor" },
    gateway: { type: "网关网元", category: "网元", symbol: "gateway-sdh" },
    switch: { type: "交换机", category: "交换设备", symbol: "switch" },
    router: { type: "路由器", category: "路由器", symbol: "router" },
    firewall: { type: "防火墙", category: "安全设备", symbol: "firewall" },
    encryption: { type: "纵向加密装置", category: "纵密设备", symbol: "encryption" }
  };

  const hostIdentity = { vendor: "浪潮", model: "NF5280M6", software: "银河麒麟高级服务器操作系统 V10" };
  const nmsIdentity = { model: "网管服务器", software: "银河麒麟高级服务器操作系统 V10" };
  const defaultIdentity = {
    terminal: { vendor: "联想", model: "ThinkStation P360", software: "统信桌面操作系统 V20" },
    kvm: { vendor: "通用设备", model: "机架式 KVM", software: "KVM 管理固件" },
    nms: nmsIdentity,
    server: hostIdentity,
    database: hostIdentity,
    security: { vendor: "国电南瑞", model: "网络安全管理设备", software: "安全管理应用 V1" },
    ips: { vendor: "启明星辰", model: "入侵防御设备", software: "入侵防御应用 V1" },
    monitor: { vendor: "北京科东", model: "电力通信网络安全数据采集装置", software: "数据采集应用 V2" },
    gateway: { vendor: "华为", model: "OptiX OSN 1800", software: "传输网元管理软件 V1" },
    switch: { vendor: "华为", model: "S5735-L24T4S-A1", software: "VRP V8" },
    router: { vendor: "华为", model: "NE40E-X8A", software: "VRP V8" },
    firewall: { vendor: "启明星辰", model: "USG-FW-3000", software: "防火墙应用 V5" },
    encryption: { vendor: "北京科东", model: "纵向加密认证装置 V3", software: "纵向加密应用 V3.3" }
  };

  const templateAreas = {
    operations: { left: 32, top: 108, columns: 2, cellWidth: 120 },
    service: { left: 392, top: 108, columns: 4, cellWidth: 120 },
    platform: { left: 988, top: 108, columns: 2, cellWidth: 138 },
    gateway: { left: 1344, top: 108, columns: 2, cellWidth: 152 },
    backbone: { left: 24, top: 744, columns: 1, cellWidth: 120 },
    boundary: { left: 388, top: 672, columns: 6, cellWidth: 144 }
  };

  function controlBoundary(aggregationAccessName, corePrefix) {
    const aggregationIdentity = {
      vendor: aggregationAccessName.startsWith("阿朗") ? "阿朗" : "中兴",
      model: "网管接入交换机",
      software: "交换机管理软件"
    };
    return [
      ["operations-switch", "operations", "接入交换机", "switch"],
      ["service-access-01", "service", aggregationAccessName, "switch", aggregationIdentity],
      ["service-switch", "service", "汇聚交换机", "switch"],
      ["operations-firewall", null, "百兆防火墙", "firewall"],
      ["service-firewall", null, "千兆防火墙", "firewall"],
      ["backbone-switch-01", "backbone", corePrefix + "核心交换机 A", "switch"],
      ["backbone-switch-02", "backbone", corePrefix + "核心交换机 B", "switch"],
      ["encryption-01", null, "千兆纵密", "encryption"]
    ];
  }

  const controlLinks = [
    ["service-access-01", "service-switch"],
    ["service-switch", "encryption-01"],
    ["encryption-01", "service-firewall"],
    ["service-firewall", "backbone-switch-01"],
    ["service-firewall", "backbone-switch-02"],
    ["backbone-switch-01", "backbone-switch-02"],
    ["operations-switch", "operations-firewall", "carrier"],
    ["operations-firewall", "backbone-switch-01"],
    ["security-audit", "backbone-switch-01"],
    ["antivirus-server", "backbone-switch-01"],
    ["antivirus-server", "backbone-switch-02"],
    ["intrusion-prevention", "backbone-switch-01"],
    ["intrusion-prevention", "backbone-switch-02"],
    ["service-switch", "network-flow-monitor", "monitor"]
  ];

  const terminalPair = [
    ["terminal-01", "operations", "华为客户端", "terminal"],
    ["terminal-02", "operations", "阿朗客户端", "terminal"]
  ];

  const terminalLinks = [
    ["terminal-01", "operations-switch"],
    ["terminal-02", "operations-switch"]
  ];

  const lowEndCollector = ["monitor-collector-low", "operations", "电力通信网络安全专用数据采集模块（低端）", "monitor"];
  const branchProtection = [
    ["encryption-01", null, "百兆纵密", "encryption"],
    lowEndCollector
  ];

  const supportDevices = [
    ["security-audit", "service", "安全审计系统", "security"],
    ["antivirus-server", "service", "防病毒系统", "security"],
    ["intrusion-prevention", "service", "IPS", "ips"]
  ];

  const platformDevices = [
    ["platform-server", "platform", "监视与告警服务器（主）", "server"],
    ["platform-server-backup", "platform", "监视与告警服务器（备）", "server"],
    ["analysis-audit-server", "platform", "分析审计与核查服务器（主）", "server"],
    ["analysis-audit-server-backup", "platform", "分析审计与核查服务器（备）", "server"],
    ["platform-database", "platform", "数据库服务器（主）", "database"],
    ["platform-database-backup", "platform", "数据库服务器（备）", "database"],
    ["data-gateway-server", "platform", "数据网关机（主）", "server"],
    ["data-gateway-server-backup", "platform", "数据网关机（备）", "server"],
    ["monitor-collector-high", "platform", "电力通信网络安全专用数据采集模块（高端·主）", "monitor"],
    ["monitor-collector-high-backup", "platform", "电力通信网络安全专用数据采集模块（高端·备）", "monitor"]
  ];

  const definitions = [
    {
      id: "shanghai-ict", name: "上海信通公司", siteType: "control",
      assets: [
        ...terminalPair,
        ["terminal-03", "operations", "烽火客户端", "terminal"],
        ["terminal-04", "operations", "人机工作站", "terminal"],
        ["dispatch-kvm", "operations", "通调 KVM", "kvm"],
        ["operations-kvm-switch", "operations", "通调 KVM 接入交换机", "switch"],
        ["server-01", "service", "烽火服务器", "nms", { vendor: "烽火" }],
        ["server-02", "service", "中兴服务器", "nms", { vendor: "中兴" }],
        ["server-03", "service", "华为 NCE 服务器", "nms", { vendor: "华为" }],
        ["server-04", "service", "华为 U2000 服务器", "nms", { vendor: "华为" }],
        ["server-05", "service", "阿朗服务器", "nms", { vendor: "阿朗" }],
        ...supportDevices,
        ["operation-security-01", "service", "运行安全监管系统 01", "security"],
        ["operation-security-02", "service", "运行安全监管系统 02", "security"],
        ["monitor-collector-high", "platform", "电力通信网络安全专用数据采集模块（高端·主）", "monitor"],
        ["monitor-collector-high-backup", "platform", "电力通信网络安全专用数据采集模块（高端·备）", "monitor"],
        ["network-flow-monitor", "platform", "网络流量监测采集装置（主）", "monitor"],
        ["gateway-element-01", "gateway", "三级网中兴网关网元 01", "gateway", { vendor: "中兴", model: "SDH 网关网元" }],
        ["gateway-element-02", "gateway", "三级网中兴网关网元 02", "gateway", { vendor: "中兴", model: "SDH 网关网元" }],
        ["gateway-element-03", "gateway", "四级网阿朗网关网元", "gateway", { vendor: "阿朗", model: "SDH 网关网元" }],
        ["gateway-sdh-01", "gateway", "三级网华为 7500 网关网元", "gateway", { vendor: "华为", model: "7500" }],
        ["gateway-sdh-02", "gateway", "华为 3500 网关网元", "gateway", { vendor: "华为", model: "3500" }],
        ["gateway-element-04", "gateway", "四级网华为网关网元", "gateway", { vendor: "华为" }],
        ...controlBoundary("阿朗接入交换机", "信通")
      ],
      links: [
        ...terminalLinks,
        ...controlLinks,
        ["terminal-03", "operations-switch"],
        ["terminal-04", "operations-switch"],
        ["dispatch-kvm", "operations-kvm-switch"],
        ["operations-kvm-switch", "operations-switch"],
        ["server-01", "service-switch"],
        ["server-02", "service-switch"],
        ["server-03", "service-switch"],
        ["server-04", "service-switch"],
        ["server-05", "service-access-01"],
        ["monitor-collector-high", "service-switch"],
        ["monitor-collector-high-backup", "service-switch"],
        ["operation-security-01", "backbone-switch-01"],
        ["operation-security-02", "backbone-switch-02"],
        ["operations-firewall", "backbone-switch-02"],
        ["gateway-element-01", "backbone-switch-02"],
        ["gateway-element-02", "backbone-switch-02"],
        ["gateway-element-03", "backbone-switch-02"],
        ["gateway-sdh-01", "backbone-switch-01"],
        ["gateway-sdh-02", "backbone-switch-01"],
        ["gateway-element-04", "backbone-switch-01"]
      ]
    },
    {
      id: "shanghai-dispatch", name: "上海市调", siteType: "control",
      assets: [
        ...terminalPair,
        ["terminal-03", "operations", "IMS", "terminal"],
        ["server-01", "service", "华为服务器", "nms", { vendor: "华为" }],
        ["server-02", "service", "阿朗服务器", "nms", { vendor: "阿朗" }],
        ["server-03", "service", "中兴服务器", "nms", { vendor: "中兴" }],
        ["server-04", "service", "烽火维保专用服务器", "nms", { vendor: "烽火" }],
        ...supportDevices,
        ["vulnerability-detection", "service", "网管系统漏洞自动检测系统", "security"],
        ["threat-analysis", "service", "威胁监测与流量分析系统", "security"],
        ["network-flow-monitor", "platform", "网络流量监测采集装置（备）", "monitor"],
        ...platformDevices,
        ["platform-switch", "platform", "平台接入交换机", "switch"],
        ["gateway-sdh-01", "gateway", "源深路三级网华为 7500 网关网元", "gateway", { vendor: "华为", model: "7500" }],
        ["gateway-sdh-02", "gateway", "源深路三级网华为 SM3500 网关网元", "gateway", { vendor: "华为", model: "SM3500" }],
        ["gateway-element-03", "gateway", "阿朗 DCNBOX 网关网元", "gateway", { vendor: "阿朗", model: "DCNBOX" }],
        ["gateway-element-04", "gateway", "市调烽火网关网元（服务器）", "gateway", { vendor: "烽火", model: "网关网元服务器" }],
        ["gateway-sdh-03", "gateway", "源深路三级网华为 OSN3500 网关网元", "gateway", { vendor: "华为", model: "OSN3500" }],
        ...controlBoundary("中兴接入交换机", "市调")
      ],
      links: [
        ...terminalLinks,
        ...controlLinks,
        ["terminal-03", "backbone-switch-01"],
        ["terminal-03", "backbone-switch-02"],
        ["server-01", "service-switch"],
        ["server-02", "service-switch"],
        ["server-03", "service-access-01"],
        ["server-04", "service-switch"],
        ["platform-switch", "service-switch"],
        ...platformDevices.map(([id]) => [id, "platform-switch"]),
        ["vulnerability-detection", "backbone-switch-01"],
        ["vulnerability-detection", "backbone-switch-02"],
        ["threat-analysis", "backbone-switch-01"],
        ["threat-analysis", "backbone-switch-02"],
        ["gateway-sdh-01", "backbone-switch-01", "carrier"],
        ["gateway-sdh-02", "backbone-switch-01", "carrier"],
        ["gateway-element-03", "backbone-switch-02", "carrier"],
        ["gateway-element-04", "backbone-switch-02", "carrier"],
        ["gateway-sdh-03", "backbone-switch-02", "carrier"]
      ]
    },
    {
      id: "xintong-backup", name: "新通备调", siteType: "city",
      assets: [
        ["terminal-01", "operations", "华为客户端", "terminal"],
        ["terminal-02", "operations", "中兴客户端", "terminal"],
        ["terminal-03", "operations", "烽火客户端", "terminal"],
        ["terminal-04", "operations", "阿朗客户端", "terminal"],
        ["operations-switch", "operations", "弱电间接入交换机", "switch"],
        ["operations-upstream-switch", "operations", "千兆交换机", "switch"],
        ...branchProtection
      ],
      links: [
        ...terminalLinks,
        ["terminal-03", "operations-switch"],
        ["terminal-04", "operations-switch"],
        ["operations-switch", "operations-upstream-switch"],
        ["monitor-collector-low", "operations-upstream-switch"],
        ["operations-upstream-switch", "encryption-01"]
      ]
    },
    {
      id: "pudong-base", name: "浦东基地", siteType: "city",
      assets: [
        ...terminalPair,
        ["operations-switch", "operations", "4 楼网管交换机", "switch"],
        ["operations-upstream-switch", "operations", "A 楼 10 楼交换机", "switch"],
        ["operations-management-switch", "operations", "华为网管交换机", "switch", { vendor: "华为" }],
        ["operations-data-switch", "operations", "综合数据网交换节点", "switch"],
        ...branchProtection
      ],
      links: [
        ...terminalLinks,
        ["operations-switch", "operations-upstream-switch"],
        ["monitor-collector-low", "operations-upstream-switch"],
        ["operations-upstream-switch", "encryption-01"],
        ["encryption-01", "operations-management-switch"],
        ["encryption-01", "operations-data-switch"]
      ]
    },
    {
      id: "urban-base", name: "市区基地", siteType: "city",
      assets: [
        ...terminalPair,
        ["operations-switch", "operations", "华为四级网交换机", "switch", { vendor: "华为" }],
        ["operations-upstream-switch", "operations", "华为网管交换机", "switch", { vendor: "华为" }],
        ...branchProtection
      ],
      links: [
        ["terminal-01", "operations-switch"],
        ["terminal-02", "operations-upstream-switch"],
        ["operations-switch", "operations-upstream-switch"],
        ["monitor-collector-low", "operations-upstream-switch"],
        ["operations-upstream-switch", "encryption-01"]
      ]
    },
    {
      id: "gudai-road-base", name: "顾戴路基地", siteType: "city",
      assets: [
        ...terminalPair,
        ["operations-switch", "operations", "千兆交换机", "switch"],
        lowEndCollector
      ],
      links: [
        ...terminalLinks,
        ["monitor-collector-low", "operations-switch"]
      ],
      issues: [{
        id: "ISSUE-SH-GUDAI-ENCRYPTION-01",
        domain: "operations",
        focus: {
          kind: "missing-device",
          domains: ["operations"],
          label: "纵向加密认证装置",
          templateId: "encryption-01",
          adjacentTemplateId: "operations-switch"
        },
        title: "纵向加密认证装置缺失",
        description: "顾戴路基地网管网边界缺少纵向加密认证装置。"
      }]
    }
  ];

  const siteNetworkOctets = {
    "shanghai-ict": 20,
    "shanghai-dispatch": 21,
    "xintong-backup": 22,
    "pudong-base": 23,
    "urban-base": 24,
    "gudai-road-base": 25
  };

  function privateAddress(siteId, templateId) {
    let hash = 0;
    for (const character of templateId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    const prefix = "10." + siteNetworkOctets[siteId] + "." + (30 + ((hash >>> 8) % 64));
    const ip = prefix + "." + (1 + (hash % 254));
    return { ip, managementIp: ip, subnet: prefix + ".0/24" };
  }

  function createTemplates(siteId, assets) {
    const positions = new Map();
    return assets.map(([id, domain, name, typeKey, identity = {}]) => {
      const { type, category, symbol } = types[typeKey];
      const area = templateAreas[domain || "boundary"];
      const position = positions.get(area) || 0;
      const x = area.left + (position % area.columns) * area.cellWidth;
      const y = area.top + Math.floor(position / area.columns) * 84;
      positions.set(area, position + 1);
      const status = siteId === "urban-base" && id === "terminal-02" ? "离线" : "在线";
      return {
        id, domain, name, type, category, icon: name[0], symbol: "city-icon-" + symbol, rect: [x, y, 104, 76],
        ...privateAddress(siteId, id),
        ...defaultIdentity[typeKey],
        ...identity,
        operatingStatus: "在运",
        status,
        registrationStatus: "注册完成",
        lastCollection: status === "离线" ? "2026-11-30 09:30:00" : "2026-11-30 09:45:00",
        source: "资产台账"
      };
    });
  }

  function createLinks(siteId, links) {
    return links.map(([source, target, kind = "physical"]) => ({
      id: "site-link-" + source + "-" + target,
      source,
      target,
      kind,
      sourcePort: "S",
      targetPort: "N",
      via: [],
      sourceId: siteId + "-asset-" + source,
      targetId: siteId + "-asset-" + target
    }));
  }

  const templatesBySiteId = new Map();
  const linksBySiteId = new Map();
  const sites = definitions.map(({ id, name, siteType, assets, links, issues = [] }) => {
    const templates = createTemplates(id, assets);
    templatesBySiteId.set(id, templates);
    linksBySiteId.set(id, createLinks(id, links));
    return {
      id,
      name,
      displayName: name,
      siteType,
      hasServiceDomain: templates.some(template => template.domain === "service"),
      encryption: templates.filter(template => template.type === "纵向加密装置").length,
      issues,
      resources: {
        switches: templates.filter(asset => /交换机|路由器/.test(asset.type)).length,
        servers: templates.filter(asset => asset.type.includes("服务器")).length,
        terminals: templates.filter(asset => asset.type === "网管终端").length,
        gateways: templates.filter(asset => asset.type === "网关网元").length,
        security: templates.filter(asset => asset.category === "安全设备").length
      }
    };
  });

  const interSiteLinks = [
    ["shanghai-core-interconnect-01", "shanghai-ict-asset-backbone-switch-01", "shanghai-dispatch-asset-backbone-switch-01", "physical", "中心站点核心交换机 A 互联"],
    ["shanghai-core-interconnect-02", "shanghai-ict-asset-backbone-switch-02", "shanghai-dispatch-asset-backbone-switch-02", "physical", "中心站点核心交换机 B 互联"],
    ["shanghai-xintong-carrier", "shanghai-ict-asset-operations-switch", "xintong-backup-asset-encryption-01", "carrier", "华为 SDH 承载"],
    ["shanghai-pudong-carrier", "shanghai-ict-asset-backbone-switch-02", "pudong-base-asset-operations-data-switch", "carrier", "综合数据网承载"],
    ["pudong-urban-carrier", "pudong-base-asset-operations-management-switch", "urban-base-asset-encryption-01", "carrier", "华为 SDH 承载"],
    ["dispatch-urban-carrier", "shanghai-dispatch-asset-gateway-sdh-02", "urban-base-asset-encryption-01", "carrier", "华为 SDH 承载"],
    ["dispatch-gudai-carrier", "shanghai-dispatch-asset-gateway-sdh-03", "gudai-road-base-asset-operations-switch", "carrier", "顾戴路承载链路（纵密缺失）"]
  ].map(([id, sourceId, targetId, kind, label]) => ({ id, sourceId, targetId, kind, label }));

  function getSiteLabel(site) {
    return site.displayName;
  }

  function getTemplates(site) {
    return templatesBySiteId.get(site.id) || [];
  }

  function getSiteLinks(site) {
    return linksBySiteId.get(site.id) || [];
  }

  function getSiteAssets(site) {
    return getTemplates(site).map(template => ({
      ...template,
      id: site.id + "-asset-" + template.id,
      templateId: template.id,
      siteId: site.id,
      site: getSiteLabel(site),
      name: getSiteLabel(site) + " · " + template.name,
      shortName: template.name,
      networkInfo: { managementIp: template.managementIp, subnet: template.subnet, lastCollection: template.lastCollection }
    }));
  }

  function uniqueById(items) {
    return Array.from(new Map(items.map(item => [item.id, item])).values());
  }

  const controlAssets = uniqueById(sites.filter(site => site.siteType === "control").flatMap(getTemplates));
  const cityAssets = uniqueById(sites.filter(site => site.siteType === "city").flatMap(getTemplates));
  const reportingDeviceTemplate = getTemplates(sites.find(site => site.id === "shanghai-dispatch"))
    .find(template => template.id === "monitor-collector-high");
  const reportingDevice = Object.freeze({
    id: "shanghai-dispatch-asset-" + reportingDeviceTemplate.id,
    name: reportingDeviceTemplate.name
  });
  const topology = Object.freeze({
    width: 1672,
    height: 941,
    templates: uniqueById([...cityAssets, ...controlAssets]),
    links: uniqueById(sites.flatMap(getSiteLinks))
  });
  window.ShanghaiArchitectureInventory = {
    region: "shanghai", sites, getSiteLabel, getTemplates, getSiteLinks, getSiteAssets, interSiteLinks,
    controlAssets, cityAssets, reportingDevice, topology
  };
}());
