/* Shared inventory selection for architecture and monitoring pages.
 * The existing Fujian records below remain available through ?region=fujian.
 * Pages load the Shanghai inventory before this script for the default view.
 */
(function () {
  "use strict";

  // One source for the inventory, node layout and explicit links. Coordinates: 1672 × 941.
  // These are fixed front-end records, not a discovered or production network.
  const domains = [
    { key: "operations", label: "网管终端域", rect: [24, 52, 248, 508] },
    { key: "service", label: "网管服务器域", rect: [384, 52, 480, 508] },
    { key: "platform", label: "网络安全监测平台域", rect: [976, 52, 288, 508] },
    { key: "gateway", label: "网关网元域", rect: [1336, 52, 312, 508] }
  ];

  function node(id, domain, name, type, symbol, x, y, width = 104, height = 100) {
    const categories = { "网管服务器": "服务器", "服务器": "服务器", "网管终端": "终端", "网关网元": "网元", "交换机": "交换设备", "路由器": "路由器", "防火墙": "安全设备", "IDS": "安全设备", "堡垒机": "安全设备", "纵向加密装置": "纵密设备", "监测装置": "监测装置" };
    return { id, domain, name, type, category: categories[type], icon: name[0], symbol: "city-icon-" + symbol, rect: [x - width / 2, y, width, height] };
  }

  const ASSET_TEMPLATES = [
    node("terminal-01", "operations", "网管终端 01", "网管终端", "terminal", 88, 116, 100),
    node("terminal-02", "operations", "网管终端 02", "网管终端", "terminal", 208, 116, 100),
    node("terminal-03", "operations", "网管终端 03", "网管终端", "terminal", 88, 246, 100),
    node("terminal-04", "operations", "网管终端 04", "网管终端", "terminal", 208, 246, 100),
    node("server-01", "service", "网管服务器 01", "网管服务器", "nms-server", 444, 116),
    node("server-02", "service", "网管服务器 02", "网管服务器", "nms-server", 564, 116),
    node("log-audit-server", "service", "日志审计服务器", "服务器", "server", 684, 116),
    node("database-audit-server", "service", "数据库审计服务器", "服务器", "server", 804, 116),
    node("tms-server", "service", "TMS采集服务器", "服务器", "server", 444, 246),
    node("antivirus-server", "service", "防病毒服务器", "服务器", "server", 564, 246),
    node("service-inspection", "service", "IDS", "IDS", "ids", 684, 246),
    node("operations-bastion", "service", "堡垒机", "堡垒机", "bastion", 804, 246),
    node("platform-server", "platform", "平台服务器", "服务器", "server", 1048, 116),
    node("ai-server", "platform", "人工智能服务器", "服务器", "server", 1192, 116),
    node("data-gateway-server", "platform", "数据网关机", "服务器", "server", 1048, 246),
    node("threat-server", "platform", "威胁分析服务器", "服务器", "server", 1192, 246),
    node("gateway-sdh-01", "gateway", "SDH 网关网元 01", "网关网元", "gateway-sdh", 1414, 116, 130),
    node("gateway-otn-01", "gateway", "OTN 网关网元 01", "网关网元", "gateway-otn", 1570, 116, 130),
    node("gateway-sdh-02", "gateway", "SDH 网关网元 02", "网关网元", "gateway-sdh", 1414, 246, 130),
    node("gateway-otn-02", "gateway", "OTN 网关网元 02", "网关网元", "gateway-otn", 1570, 246, 130),
    // Explicit front-end identity configuration, reusing the existing portrait
    // model. Other switch identities remain unknown; never infer them by type.
    { ...node("operations-switch", "operations", "终端接入交换机", "交换机", "switch", 148, 452, 136, 82), vendor: "华为", model: "S5735-L24T4S-A1" },
    { ...node("service-access-01", "service", "服务器接入交换机 A", "交换机", "switch", 504, 378, 160, 74), vendor: "华为", model: "S5735-L24T4S-A1" },
    { ...node("service-access-02", "service", "服务器接入交换机 B", "交换机", "switch", 744, 378, 160, 74), vendor: "华为", model: "S5735-L24T4S-A1" },
    node("service-switch", "service", "服务器汇聚交换机", "交换机", "switch", 624, 470, 164, 74),
    { ...node("platform-switch", "platform", "平台接入交换机", "交换机", "switch", 1120, 452, 144, 82), vendor: "华为", model: "S5735-L24T4S-A1" },
    node("gateway-switch-01", "gateway", "SDH 接入交换机", "交换机", "switch", 1414, 378, 140, 74),
    node("gateway-switch-02", "gateway", "OTN 接入交换机", "交换机", "switch", 1570, 378, 140, 74),
    node("gateway-switch-core", "gateway", "网元汇聚交换机", "交换机", "switch", 1492, 470, 144, 74),
    node("operations-firewall", null, "域间防火墙", "防火墙", "firewall", 328, 452, 104, 82),
    node("backbone-switch-01", null, "边界交换机 A", "交换机", "switch", 720, 610, 144, 74),
    node("backbone-switch-02", null, "边界交换机 B", "交换机", "switch", 1032, 610, 144, 74),
    node("encryption-01", null, "纵向加密装置 A", "纵向加密装置", "encryption", 720, 718, 144, 74),
    node("encryption-02", null, "纵向加密装置 B", "纵向加密装置", "encryption", 1032, 718, 144, 74),
    node("wan-router-01", null, "广域网路由器 A", "路由器", "router", 720, 826, 144, 74),
    node("wan-router-02", null, "广域网路由器 B", "路由器", "router", 1032, 826, 144, 74),
    { ...node("monitor-high-performance", "platform", "二代监测装置高性能版", "监测装置", "monitor", 1048, 350), siteIds: ["fuzhou"] }
  ];
  const CONTROL_ASSET_TEMPLATES = ASSET_TEMPLATES;
  const CITY_ASSET_TEMPLATES = ASSET_TEMPLATES.filter(template =>
    !["service", "platform"].includes(template.domain) && template.type !== "防火墙");

  // Explicit endpoint records replace the old adjacent-array-item connections.
  const links = [];
  function link(source, target, kind = "physical", sourcePort = "S", targetPort = "N", via = []) {
    links.push({ id: "site-link-" + source + "-" + target, source, target, kind, sourcePort, targetPort, via });
  }
  ["terminal-01", "terminal-02", "terminal-03", "terminal-04"].forEach(id => link(id, "operations-switch"));
  ["server-01", "server-02", "tms-server", "antivirus-server"].forEach(id => link(id, "service-access-01"));
  ["log-audit-server", "database-audit-server", "operations-bastion"].forEach(id => link(id, "service-access-02"));
  link("service-access-02", "service-inspection", "monitor", "N", "S");
  ["platform-server", "ai-server", "data-gateway-server", "threat-server"].forEach(id => link(id, "platform-switch"));
  link("monitor-high-performance", "platform-switch");
  ["gateway-sdh-01", "gateway-sdh-02"].forEach(id => link(id, "gateway-switch-01"));
  ["gateway-otn-01", "gateway-otn-02"].forEach(id => link(id, "gateway-switch-02"));
  link("service-access-01", "service-switch");
  link("service-access-02", "service-switch");
  link("gateway-switch-01", "gateway-switch-core");
  link("gateway-switch-02", "gateway-switch-core");
  link("operations-switch", "operations-firewall", "physical", "E", "W");
  link("operations-firewall", "service-switch", "physical", "E", "W");
  link("platform-switch", "operations-firewall", "physical", "S", "N");
  link("service-switch", "backbone-switch-01", "physical", "S", "N", [[624, 582], [720, 582]]);
  link("service-switch", "backbone-switch-02", "physical", "S", "N", [[624, 598], [1032, 598]]);
  link("gateway-switch-core", "backbone-switch-01", "physical", "S", "N", [[1492, 570], [748, 570], [748, 598], [720, 598]]);
  link("gateway-switch-core", "backbone-switch-02", "physical", "S", "N", [[1492, 586], [1032, 586]]);
  ["01", "02"].forEach(id => {
    link("backbone-switch-" + id, "encryption-" + id);
    link("encryption-" + id, "wan-router-" + id);
  });

  const sites = [
    {
      id: "fuzhou",
      name: "福州",
      displayName: "福建省信通公司",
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
      displayName: "宁德市公司",
      role: "备调",
      siteType: "control",
      hasServiceDomain: true,
      encryption: 2,
      resources: { switches: 4, servers: 6, terminals: 6, gateways: 20, security: 5 },
      issues: [
        {
          id: "ISSUE-001",
          domain: "service",
          focus: { kind: "missing-device", domains: ["service"], label: "日志审计服务器", templateId: "log-audit-server" },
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
          focus: { kind: "path", domains: ["operations", "gateway"] },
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
          focus: { kind: "missing-device", domains: ["gateway"], label: "纵向加密装置", templateId: "encryption-02" },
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

  function getSiteLabel(site) {
    return site.displayName || site.name + (site.siteType === "control" ? site.role : "市公司");
  }

  function getTemplates(site) {
    return (site.siteType === "city" ? CITY_ASSET_TEMPLATES : CONTROL_ASSET_TEMPLATES).filter(template => {
      if (template.siteIds && !template.siteIds.includes(site.id)) return false;
      if (template.type === "纵向加密装置" && Number(template.id.split("-").pop()) > site.encryption) return false;
      return !site.issues.some(issue => issue.focus?.kind === "missing-device" && issue.focus.templateId === template.id);
    });
  }

  function getSiteAssets(site) {
    return getTemplates(site).map(template => ({
      ...template,
      id: site.id + "-asset-" + template.id,
      templateId: template.id,
      siteId: site.id,
      site: getSiteLabel(site),
      name: getSiteLabel(site) + " · " + template.name
    }));
  }

  function getSiteLinks(site) {
    const present = new Set(getTemplates(site).map(template => template.id));
    const siteLinks = site.siteType === "city" ? links.concat(["01", "02"].map(id => ({
      id: "site-link-operations-switch-backbone-switch-" + id,
      source: "operations-switch", target: "backbone-switch-" + id,
      kind: "physical", sourcePort: "S", targetPort: "N", via: []
    }))) : links;
    return siteLinks.filter(edge => present.has(edge.source) && present.has(edge.target)).map(edge => ({
      ...edge, sourceId: site.id + "-asset-" + edge.source, targetId: site.id + "-asset-" + edge.target
    }));
  }

  function getDomainLabel(key) {
    return domains.find(domain => domain.key === key)?.label || (key === "backbone" ? "传输网管网" : "域间及广域网边界");
  }

  sites.forEach(site => {
    const assets = getSiteAssets(site);
    site.resources = {
      switches: assets.filter(asset => /交换机|路由器/.test(asset.type)).length,
      servers: assets.filter(asset => /服务器/.test(asset.type)).length,
      terminals: assets.filter(asset => asset.type === "网管终端").length,
      gateways: assets.filter(asset => asset.type === "网关网元").length,
      security: assets.filter(asset => /防火墙|IDS|堡垒机/.test(asset.type)).length
    };
  });

  const fujianInventory = Object.freeze({
    region: "fujian",
    sites: sites,
    domains: domains,
    topology: Object.freeze({ width: 1672, height: 941, domains: domains, templates: ASSET_TEMPLATES, links: links }),
    getTemplates: getTemplates,
    getSiteLinks: getSiteLinks,
    getDomainLabel: getDomainLabel,
    controlAssets: CONTROL_ASSET_TEMPLATES,
    cityAssets: CITY_ASSET_TEMPLATES,
    reportingDevice: Object.freeze({ id: "fuzhou-asset-monitor-high-performance", name: "二代监测装置高性能版" }),
    getSiteLabel: getSiteLabel,
    getSiteAssets: getSiteAssets
  });

  const shanghaiInventory = window.ShanghaiArchitectureInventory;
  if (shanghaiInventory) {
    window.ShanghaiArchitectureInventory = Object.freeze({
      ...shanghaiInventory,
      domains,
      getDomainLabel,
      topology: Object.freeze({ ...shanghaiInventory.topology, domains })
    });
  }
  const region = shanghaiInventory ? new URLSearchParams(window.location?.search || "").get("region") : "fujian";
  window.PlatformSiteInventory = region === "fujian" ? fujianInventory : window.ShanghaiArchitectureInventory || fujianInventory;
}());
