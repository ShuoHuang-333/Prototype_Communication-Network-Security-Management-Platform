/* Shared sample site and asset inventory for the architecture, baseline, operation, and attack prototypes.
 * These templates are the assets rendered in each primary/backup dispatch and city topology.
 * Monitoring values on the new pages are generated separately from these asset records.
 */
(function () {
  "use strict";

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
          focus: { kind: "missing-device", domains: ["service"], label: "日志审计服务器", rect: [376, 368, 160, 98] },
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
          focus: { kind: "missing-device", domains: ["gateway"], label: "纵向加密装置", rect: [889, 783, 190, 102] },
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
    return site.name + (site.siteType === "control" ? site.role : "市公司");
  }

  function getSiteAssets(site) {
    const templates = site.siteType === "city" ? CITY_ASSET_TEMPLATES : CONTROL_ASSET_TEMPLATES;
    return templates.filter(function (template) {
      if (template.type !== "纵向加密装置") return true;
      return Number(template.id.split("-").pop()) <= site.encryption;
    }).map(function (template) {
      return {
        id: site.id + "-asset-" + template.id,
        templateId: template.id,
        siteId: site.id,
        site: getSiteLabel(site),
        domain: template.domain,
        name: getSiteLabel(site) + " · " + template.name,
        type: template.type,
        category: template.category,
        icon: template.icon
      };
    });
  }

  window.PlatformSiteInventory = Object.freeze({
    sites: sites,
    controlAssets: CONTROL_ASSET_TEMPLATES,
    cityAssets: CITY_ASSET_TEMPLATES,
    getSiteLabel: getSiteLabel,
    getSiteAssets: getSiteAssets
  });
}());
