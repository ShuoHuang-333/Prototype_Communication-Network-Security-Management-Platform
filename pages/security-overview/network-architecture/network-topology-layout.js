/* G6 renders the result; ELK supplies the layered group order. This module then
 * snaps every security domain to a common grid and routes declared links as
 * orthogonal trunks: one shared riser per hub, one bus per device row, and
 * dedicated lower channels between layers. Layout metadata never adds links.
 */
(function () {
  "use strict";
  const CELL_X = 148, CELL_Y = 104, NODE_W = 76, NODE_H = 44;
  const SITE = { left: 36, top: 30, gap: 56, row0: 130, interGap: 56, interH: 124, encGap: 36, encH: 132, routerGap: 36, routerH: 124 };
  const BACKBONE = { side: 24, cityW: 200, cityGap: 16, cityTop: 330, rowA: 390, rowB: 490, coreW: 360, coreH: 160, coreY: 120, laneY: 260, top: 30 };
  const SHANGHAI = { width: 1900, height: 1068, cellX: 104, cellY: 64, coreA: 504, coreB: 610, gateway: 700 };
  const labels = { platform: "网络安全监测平台域", operations: "网管终端域", service: "网管服务器域", gateway: "网关网元域", interconnect: "域间安全防护与广域网连接", encryption: "纵向加密装置" };
  const DOMAIN_ORDER = ["platform", "operations", "service", "gateway"];
  const ROW_SPEC = {
    platform: [["platform-server", "ai-server"], ["data-gateway-server", "threat-server"], ["monitor-high-performance"], ["platform-switch"]],
    operations: [["terminal-01", "terminal-02"], ["terminal-03", "terminal-04"], ["operations-switch"]],
    service: [
      ["server-01", "server-02", "log-audit-server", "database-audit-server"],
      ["tms-server", "antivirus-server", "service-inspection", "operations-bastion"],
      ["service-access-01", "service-access-02"],
      ["service-switch"]
    ],
    gateway: [
      ["gateway-sdh-01", "gateway-sdh-02", "gateway-otn-01", "gateway-otn-02"],
      ["gateway-switch-01", "gateway-switch-02"],
      ["gateway-switch-core"]
    ]
  };
  const HUB_TEMPLATES = new Set([
    "operations-switch", "platform-switch", "service-access-01", "service-access-02", "service-switch",
    "gateway-switch-01", "gateway-switch-02", "gateway-switch-core",
    "operations-firewall", "backbone-switch-01", "backbone-switch-02", "encryption-01", "encryption-02"
  ]);
  const PAIR_HUBS = ["service-access-01", "service-access-02", "gateway-switch-01", "gateway-switch-02"];
  const PAIR_HUB_SET = new Set(PAIR_HUBS);
  const PROVINCE = { spineY: 770, planeGap: 58, captionGap: 60, siteGap: 42, routerGap: 160, margin: 32, depthScale: 1.22 };
  // Each row defines a distance from the router spine, an x offset, and asset slots.
  // A slot is used only when the site's inventory contains its asset.
  const CITY_BRANCH = [
    [436, -147, "terminal-01", "terminal-02", "gateway-switch-01", "gateway-switch-02"],
    [368, -147, "terminal-03", "terminal-04"],
    [298, -98, "operations-switch", null, "gateway-switch-core"]
  ];
  const CONTROL_BRANCH = [
    [548, -416, "terminal-01", "terminal-02", "platform-server", "ai-server", "server-01", "server-02", "log-audit-server", "database-audit-server"],
    [478, -416, "terminal-03", "terminal-04", "data-gateway-server", "threat-server", "tms-server", "antivirus-server", "operations-bastion", "service-inspection"],
    [408, -228, "monitor-high-performance", null, null, null, null, null, "gateway-switch-01", "gateway-switch-02"],
    [336, -369, "operations-switch", null, "platform-switch", null, "service-access-01", null, "service-access-02", null, "gateway-switch-core"],
    [264, -181, "operations-firewall", null, null, "service-switch"]
  ];
  const cache = new Map();
  let elk;
  const copy = value => JSON.parse(JSON.stringify(value));

  function wrap(text, max = 9.5) {
    const result = []; let line = "", units = 0;
    for (const char of String(text)) {
      const size = /[\u2e80-\uffff]/.test(char) ? 1 : .55;
      if (units + size > max && line) { result.push(line.trim()); line = ""; units = 0; }
      line += char; units += size;
    }
    if (line) result.push(line.trim());
    return result.join("\n");
  }

  function textWidth(text, font) {
    return Array.from(text).reduce((sum, char) => sum + (/[\u2e80-\uffff]/.test(char) ? font : / /.test(char) ? font * .5 : font * .55), 0);
  }
  function makeNode(asset, group) {
    return {
      id: asset.id, templateId: asset.templateId || asset.id.replace("backbone-router-", ""),
      name: asset.shortName || (asset.routerRole === "PE" ? asset.city + " " + asset.plane : asset.name),
      fullName: asset.name || asset.shortName, managementIp: asset.networkInfo?.managementIp || "",
      type: asset.type, symbol: asset.symbol || "city-icon-router", domain: asset.domain, routerRole: asset.routerRole, plane: asset.plane,
      group, alarmCount: asset.alarmCount || 0, missing: false
    };
  }

  function makeEdges(links, nodes) {
    const present = new Set(nodes.map(node => node.id));
    return links.map(edge => ({
      id: edge.id, source: edge.sourceId || edge.source, target: edge.targetId || edge.target,
      kind: edge.kind || "physical", label: edge.label || ""
    })).filter(edge => present.has(edge.source) && present.has(edge.target));
  }

  function makeProvinceModel(province, assets, links) {
    const nodes = assets.map(asset => makeNode(asset, asset.topologySiteId || asset.siteId));
    const groups = province.sites.map((site, index) => ({
      id: site.id, name: window.PlatformSiteInventory.getSiteLabel(site),
      kind: "site", direction: index % 2 ? 1 : -1, control: site.siteType === "control",
      nodeIds: nodes.filter(node => node.group === site.id).map(node => node.id)
    }));
    return { siteId: province.id, province: true, backbone: false, shanghai: province.id === "shanghai", groups, nodes, edges: makeEdges(links, nodes) };
  }

  function makeModel(site, assets, links) {
    if (site.siteType === "province") return makeProvinceModel(site, assets, links);
    const backbone = site.siteType === "backbone";
    const domainIds = DOMAIN_ORDER.filter(id => site.siteType !== "city" || ["operations", "gateway"].includes(id));
    const groups = backbone ? [
      { id: "core", name: "省级核心层", tier: 0, kind: "backbone", columns: 2, sequence: 1 },
      ...[...new Set(assets.filter(asset => asset.routerRole !== "核心").map(asset => asset.city))].map((city, index) => ({ id: "city-" + city, name: city, tier: 1, kind: "backbone", columns: 1, sequence: index + 1 }))
    ] : [
      ...domainIds.map((id, index) => ({ id, name: labels[id], tier: 0, kind: "domain", sequence: index + 1 })),
      ...domainIds.map(id => ({ id: id + "-switches", domain: id, name: "", tier: 0, kind: "switches" })),
      { id: "interconnect", name: labels.interconnect, tier: 1, kind: "connection" },
      { id: "encryption", name: labels.encryption, tier: 2, kind: "equipment" },
      { id: "routers", name: "路由器", tier: 3, kind: "equipment" }
    ];
    function groupOf(asset) {
      if (backbone) return asset.routerRole === "核心" ? "core" : "city-" + asset.city;
      if (asset.type === "纵向加密装置") return "encryption";
      if (asset.category === "路由器" || /路由器$/.test(asset.type)) return "routers";
      if (["交换机", "防火墙"].includes(asset.type)) return asset.domain ? asset.domain + "-switches" : "interconnect";
      return asset.domain || "interconnect";
    }
    const nodes = assets.map(asset => makeNode(asset, groupOf(asset)));
    if (!backbone) {
      const order = new Map(window.PlatformSiteInventory.topology.templates.map((node, index) => [node.id, index]));
      nodes.sort((a, b) => order.get(a.templateId) - order.get(b.templateId));
    }
    const slot = new Map();
    if (backbone) {
      nodes.forEach(node => {
        const core = node.group === "core";
        slot.set(node.id, { row: core ? 0 : /-pe-b$/.test(node.templateId) ? 1 : 0, col: core ? (/core-b$/.test(node.templateId) ? 1 : 0) : 0 });
      });
    } else {
      for (const [group, rows] of Object.entries(ROW_SPEC)) rows.forEach((row, rowIndex) => row.forEach((templateId, col) => slot.set(templateId, { row: rowIndex, col })));
      nodes.forEach(node => { if (!slot.has(node.templateId)) slot.set(node.templateId, { row: 0, col: 0 }); });
    }
    nodes.forEach(node => { const value = slot.get(node.templateId); node.row = value?.row || 0; node.col = value?.col || 0; });
    for (const group of groups) {
      group.nodeIds = nodes.filter(node => node.group === group.id).map(node => node.id);
      const members = nodes.filter(node => node.group === group.id);
      group.rows = [];
      members.forEach(node => { (group.rows[node.row] ||= []).push(node.id); });
      group.rows = group.rows.map(row => row || []);
      if (backbone) {
        if (group.id === "core") { group.width = BACKBONE.coreW; group.height = BACKBONE.coreH; }
        else { group.width = BACKBONE.cityW; group.height = 250; }
      } else if (["domain", "switches"].includes(group.kind)) {
        group.columns = Math.max(1, ...group.rows.map(row => row.length));
        group.width = group.columns * CELL_X + 40;
        group.rowSlots = ROW_SPEC[group.domain || group.id].map(row => row.filter(id => members.some(node => node.templateId === id))).filter(row => row.length);
        group.height = Math.max(1, group.rowSlots.length) * CELL_Y + (group.kind === "domain" ? 48 : 0);
      } else {
        group.columns = Math.max(1, group.rows.length ? group.rows[0].length : 1);
      }
    }
    if (!backbone) {
      const domainGroups = groups.filter(group => group.kind === "domain");
      const width = domainGroups.reduce((sum, group) => sum + group.width, 0) + Math.max(0, domainGroups.length - 1) * SITE.gap;
      const interconnect = groups.find(group => group.id === "interconnect"), encryption = groups.find(group => group.id === "encryption"), routers = groups.find(group => group.id === "routers");
      interconnect.width = encryption.width = routers.width = width;
      interconnect.height = SITE.interH; encryption.height = SITE.encH; routers.height = SITE.routerH;
    }
    return { siteId: site.id, backbone, groups, nodes, edges: makeEdges(links, nodes) };
  }

  function input(model) {
    const groups = model.groups.filter(group => group.kind !== "switches");
    const tiers = [...new Set(groups.map(group => group.tier))].sort((a, b) => a - b);
    const edges = [];
    for (let index = 0; index < tiers.length - 1; index++) {
      const upper = groups.filter(group => group.tier === tiers[index]);
      const lower = groups.filter(group => group.tier === tiers[index + 1]);
      for (const target of lower) for (const source of upper) edges.push({ id: "order-" + source.id + "-" + target.id, sources: [source.id], targets: [target.id] });
    }
    return {
      id: "layout-" + model.siteId,
      layoutOptions: {
        "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
        "elk.partitioning.activate": "true", "elk.spacing.nodeNode": "40",
        "elk.layered.spacing.nodeNodeBetweenLayers": "72", "elk.padding": "[top=0,left=0,bottom=0,right=0]",
        "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
        "elk.layered.crossingMinimization.forceNodeModelOrder": "true",
        "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX", "elk.randomSeed": "19"
      },
      children: groups.map(group => ({ id: group.id, width: group.width, height: group.height, layoutOptions: { "elk.partitioning.partition": String(group.tier) } })),
      edges
    };
  }

  async function groupOrder(model) {
    if (typeof window.ELK !== "function") return new Map();
    const descriptor = input(model), key = JSON.stringify(descriptor);
    if (!cache.has(key)) {
      try { elk ||= new window.ELK(); const task = elk.layout(copy(descriptor)); cache.set(key, task); task.catch(() => cache.delete(key)); }
      catch (_) { return new Map(); }
    }
    try {
      const output = await cache.get(key);
      return new Map((output.children || []).map((child, index) => [child.id, { x: child.x, index }]));
    } catch (_) { return new Map(); }
  }
  function ordered(groups, order) {
    return groups.map((group, index) => ({ group, index, value: order.get(group.id) }))
      .sort((a, b) => (a.value && b.value ? a.value.x - b.value.x : a.index - b.index) || a.index - b.index)
      .map(item => item.group);
  }

  function place(node, x, y, backbone = false) {
    node.x = x; node.y = y;
    node.rect = [x - NODE_W / 2, y - NODE_H / 2, NODE_W, NODE_H];
    node.ports = { N: [x, y - NODE_H / 2], S: [x, y + NODE_H / 2], E: [x + NODE_W / 2, y], W: [x - NODE_W / 2, y] };
    // Missing-device warnings stay visible; ordinary asset names use hover only.
    node.warningLabel = node.missing ? wrap("缺少" + node.name, 10) : "";
    const lines = node.warningLabel.split("\n");
    const width = Math.max(...lines.map(line => textWidth(line, 14))) + 4;
    node.labelRect = node.missing ? [x - width / 2, y + NODE_H / 2 + 6, width, lines.length * 18] : null;
  }

  function placeSite(graph, order) {
    const domains = ordered(graph.groups.filter(group => group.kind === "domain"), order);
    let x = SITE.left;
    domains.forEach(group => {
      group.rect = [x, SITE.top, group.width, group.height];
      for (const id of group.nodeIds) {
        const node = graph.nodes.find(item => item.id === id), rowIndex = group.rowSlots.findIndex(row => row.includes(node.templateId)), row = group.rowSlots[rowIndex];
        const slots = Math.max(1, row.length);
        place(node, group.rect[0] + group.width / 2 + (row.indexOf(node.templateId) - (slots - 1) / 2) * CELL_X, SITE.row0 + rowIndex * CELL_Y);
      }
      const switches = graph.groups.find(item => item.id === group.id + "-switches");
      switches.width = group.width;
      switches.rect = [x, group.rect[1] + group.rect[3] + 14, group.width, switches.height];
      switches.rowSlots.forEach((row, rowIndex) => row.forEach((templateId, col) => {
        const node = graph.nodes.find(item => item.templateId === templateId);
        place(node, x + group.width / 2 + (col - (row.length - 1) / 2) * CELL_X, switches.rect[1] + 38 + rowIndex * CELL_Y);
      }));
      x += group.width + SITE.gap;
    });
    const right = x - SITE.gap;
    const domainBottom = Math.max(...graph.groups.filter(group => group.tier === 0).map(group => group.rect[1] + group.rect[3]));
    const interconnect = graph.groups.find(group => group.id === "interconnect");
    interconnect.rect = [SITE.left, domainBottom + SITE.interGap, right - SITE.left, SITE.interH];
    const service = domains.find(group => group.id === "service") || domains.find(group => group.id === "operations"), gateway = domains.find(group => group.id === "gateway");
    const first = domains[0], firewallX = first.rect[0] + first.width + SITE.gap / 2;
    const centerY = interconnect.rect[1] + 62;
    graph.nodes.filter(node => node.group === "interconnect").forEach(node => {
      const byTemplate = { "operations-firewall": firewallX, "backbone-switch-01": service.rect[0] + service.rect[2] / 2, "backbone-switch-02": gateway.rect[0] + gateway.rect[2] / 2 };
      place(node, byTemplate[node.templateId] ?? interconnect.rect[0] + interconnect.rect[2] / 2, centerY);
    });
    const encryption = graph.groups.find(group => group.id === "encryption");
    encryption.rect = [SITE.left, interconnect.rect[1] + interconnect.rect[3] + SITE.encGap, right - SITE.left, SITE.encH];
    const bs1 = graph.nodes.find(node => node.templateId === "backbone-switch-01"), bs2 = graph.nodes.find(node => node.templateId === "backbone-switch-02");
    graph.nodes.filter(node => node.group === "encryption").forEach(node => {
      const pair = node.templateId === "encryption-02" ? bs2 : bs1;
      place(node, pair ? pair.x : encryption.rect[0] + encryption.rect[2] / 2, encryption.rect[1] + 62);
    });
    const routers = graph.groups.find(group => group.id === "routers");
    routers.rect = [SITE.left, encryption.rect[1] + encryption.rect[3] + SITE.routerGap, right - SITE.left, SITE.routerH];
    graph.nodes.filter(node => node.group === "routers").forEach(node => {
      const suffix = node.templateId.endsWith("02") ? "02" : "01";
      const pair = graph.nodes.find(item => item.templateId === "encryption-" + suffix) || (suffix === "02" ? bs2 : bs1);
      place(node, pair ? pair.x : routers.rect[0] + routers.rect[2] / 2, routers.rect[1] + 62);
    });
    graph.width = right + SITE.left;
    graph.height = routers.rect[1] + routers.rect[3] + SITE.top;
  }

  function placeBackbone(graph, order) {
    const cities = ordered(graph.groups.filter(group => group.id !== "core"), order);
    const total = BACKBONE.side * 2 + cities.length * BACKBONE.cityW + Math.max(0, cities.length - 1) * BACKBONE.cityGap;
    const core = graph.groups.find(group => group.id === "core");
    core.rect = [total / 2 - BACKBONE.coreW / 2, BACKBONE.top, BACKBONE.coreW, BACKBONE.coreH];
    const coreNodes = graph.nodes.filter(node => node.group === "core").sort((a, b) => a.templateId.localeCompare(b.templateId));
    coreNodes.forEach((node, index) => place(node, total / 2 + (index - (coreNodes.length - 1) / 2) * CELL_X, BACKBONE.coreY, true));
    cities.forEach((group, index) => {
      group.rect = [BACKBONE.side + index * (BACKBONE.cityW + BACKBONE.cityGap), BACKBONE.cityTop, BACKBONE.cityW, 250];
      const a = graph.nodes.find(node => node.group === group.id && /-pe-a$/.test(node.templateId));
      const b = graph.nodes.find(node => node.group === group.id && /-pe-b$/.test(node.templateId));
      if (a) place(a, group.rect[0] + BACKBONE.cityW / 2, BACKBONE.rowA, true);
      if (b) place(b, group.rect[0] + BACKBONE.cityW / 2, BACKBONE.rowB, true);
    });
    graph.width = total;
    graph.height = 620;
  }

  function placeProvince(graph) {
    const { spineY, planeGap, captionGap, siteGap, routerGap, margin, depthScale } = PROVINCE;
    const rowEnd = { "-1": margin - siteGap, 1: margin - siteGap };
    let lastCenter = margin - routerGap;
    let bottom = spineY;
    for (const group of graph.groups) {
      const slots = new Map();
      const spacing = group.control ? 94 : 98;
      const rows = group.control ? CONTROL_BRANCH : CITY_BRANCH;
      rows.forEach(([depth, start, ...templates]) => templates.forEach((template, index) => {
        if (template) slots.set(template, [start + index * spacing, depth]);
      }));
      const members = graph.nodes.filter(node => node.group === group.id);
      const accessX = group.id === "fuzhou" ? 86 : 98;
      for (const [index, suffix] of ["01", "02"].entries()) {
        const x = index === 0 ? -accessX : accessX;
        slots.set("backbone-switch-" + suffix, [x, 208]);
        slots.set("encryption-" + suffix, [x, 136]);
        slots.set("wan-router-" + suffix, group.id === "fuzhou" ? [x, 0] : [0, group.direction * (index === 0 ? -planeGap : planeGap)]);
      }
      const unplaced = members.filter(node => !slots.has(node.templateId));
      unplaced.forEach((node, index) => slots.set(node.templateId, [(index - (unplaced.length - 1) / 2) * spacing, rows[0][0] + 68]));
      const assigned = members.map(node => slots.get(node.templateId));
      const left = Math.min(...assigned.map(([x]) => x)) - NODE_W / 2 - 16;
      const right = Math.max(...assigned.map(([x]) => x)) + NODE_W / 2 + 16;
      const depth = Math.round(Math.max(...assigned.map(([, y]) => y)) * depthScale) + NODE_H / 2 + captionGap;
      const center = Math.max(rowEnd[group.direction] + siteGap - left, lastCenter + routerGap);
      const outerY = spineY + group.direction * depth;
      group.rect = [center + left, Math.min(outerY, spineY), right - left, depth];
      rowEnd[group.direction] = center + right;
      lastCenter = center;
      bottom = Math.max(bottom, outerY);
      for (const node of members) {
        const [x, y] = slots.get(node.templateId);
        const offset = node.routerRole ? y : Math.round(y * depthScale);
        place(node, center + x, spineY + group.direction * offset);
        if (node.routerRole) node.moveBounds = [node.x - 92, node.y - 59, 184, 118];
      }
    }
    graph.width = Math.max(...Object.values(rowEnd)) + margin;
    graph.height = bottom + margin;
  }

  function shanghaiRows(nodes, columns, center, y, position, spacing = SHANGHAI.cellX) {
    nodes.forEach((node, index) => {
      const row = Math.floor(index / columns);
      const count = Math.min(columns, nodes.length - row * columns);
      const offset = index % columns - (count - 1) / 2;
      position(node, center + offset * spacing, y + row * SHANGHAI.cellY);
    });
  }

  function placeShanghaiControl(nodes, graph, center, direction) {
    const byTemplate = new Map(nodes.map(node => [node.templateId, node]));
    const placed = new Set();
    const position = (node, x, y) => {
      if (!node) return;
      place(node, center + direction * x, y);
      placed.add(node.id);
    };
    const at = (id, x, y) => position(byTemplate.get(id), x, y);
    const coreIds = ["backbone-switch-01", "backbone-switch-02"].map(id => byTemplate.get(id)?.id);
    const coreNeighbors = new Set(graph.edges.flatMap(edge => {
      if (coreIds.includes(edge.source)) return [edge.target];
      if (coreIds.includes(edge.target)) return [edge.source];
      return [];
    }));

    const servers = nodes.filter(node => node.type === "网管服务器");
    shanghaiRows(servers, 5, -108, 58, position);
    const serviceAccess = byTemplate.get("service-access-01");
    const server = servers.find(node => graph.edges.some(edge => edge.source === node.id && edge.target === serviceAccess?.id));
    at("service-access-01", server ? (server.x - center) * direction : 92, 122);
    at("service-switch", 180, 274);
    at("encryption-01", 180, 341);
    at("service-firewall", 180, 408);
    at("operations-switch", -132, 415);
    at("operations-firewall", 24, 425);
    at("operations-kvm-switch", -132, 344);
    at("dispatch-kvm", -250, 344);
    at("network-flow-monitor", 296, 274);
    at("platform-switch", -42, 315);
    at("backbone-switch-01", 278, SHANGHAI.coreA);
    at("backbone-switch-02", 278, SHANGHAI.coreB);

    const platform = nodes.filter(node => node.domain === "platform" && !placed.has(node.id));
    const terminals = nodes.filter(node => node.type === "网管终端" && !coreNeighbors.has(node.id));
    const gateways = nodes.filter(node => node.domain === "gateway" || node.routerRole === "路由器");
    shanghaiRows(platform, 5, -108, 181, position);
    shanghaiRows(terminals, 2, -305, 430, position);
    shanghaiRows(gateways, 6, 22, SHANGHAI.gateway, position);
    shanghaiRows(nodes.filter(node => !placed.has(node.id)), 3, 63, 508, position);
  }

  function placeShanghaiAccess(nodes, center) {
    const byTemplate = new Map(nodes.map(node => [node.templateId, node]));
    const placed = new Set();
    const position = (node, x, y) => {
      if (!node) return;
      place(node, x, y);
      placed.add(node.id);
    };
    const at = (id, offset, y) => position(byTemplate.get(id), center + offset, y);
    const hasUpstreamSwitch = byTemplate.has("operations-upstream-switch");
    at("operations-management-switch", 52, 760);
    at("operations-data-switch", -52, 760);
    at("encryption-01", 0, 826);
    at("operations-upstream-switch", 0, 892);
    at("monitor-collector-low", 104, 892);
    at("operations-switch", 0, hasUpstreamSwitch ? 958 : 892);
    shanghaiRows(nodes.filter(node => !placed.has(node.id)), 4, center, hasUpstreamSwitch ? 1024 : 958, position);
  }

  function placeShanghai(graph) {
    graph.width = SHANGHAI.width;
    graph.height = SHANGHAI.height;
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    let controlIndex = 0, accessIndex = 0;
    for (const group of graph.groups) {
      const members = group.nodeIds.map(id => byId.get(id));
      if (!members.length) {
        group.rect = [0, 0, 0, 0];
        continue;
      }
      if (group.control) {
        const left = controlIndex++ === 0;
        placeShanghaiControl(members, graph, left ? 468 : 1432, left ? 1 : -1);
      } else {
        placeShanghaiAccess(members, 230 + accessIndex++ * 465);
      }
      const left = Math.min(...members.map(node => node.x)) - 76;
      const top = Math.min(...members.map(node => node.y)) - 52;
      const right = Math.max(...members.map(node => node.x)) + 76;
      const bottom = Math.max(...members.map(node => node.y)) + 52;
      group.rect = [left, top, right - left, bottom - top];
    }
  }

  async function layout(model, positions = {}, merged = true) {
    const graph = copy(model);
    graph.layoutEngine = graph.shanghai
      ? { name: "核心与接入布局", edgeRouting: "orthogonal-trunk", alignment: "canonical" }
      : graph.province
      ? { name: "省级双平面布局", groupInterior: "grid", edgeRouting: "orthogonal-trunk", alignment: "canonical" }
      : { name: "ELK Layered", version: "0.12.0", groupInterior: "grid", edgeRouting: "orthogonal-trunk", alignment: "canonical" };
    const order = graph.province ? null : await groupOrder(graph);
    const placeDefault = () => {
      if (graph.shanghai) placeShanghai(graph);
      else if (graph.province) placeProvince(graph);
      else if (graph.backbone) placeBackbone(graph, order);
      else placeSite(graph, order);
    };
    placeDefault();
    graph.nodes.forEach(node => {
      const saved = positions[node.id];
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) place(node, saved.x, saved.y, graph.backbone);
    });
    if (graph.nodes.some(node => !validPosition(graph, node.id, node.x, node.y))) placeDefault();
    try {
      return route(graph, merged);
    } catch (error) {
      if (!graph.province || !Object.keys(positions).length) throw error;
      placeDefault();
      return route(graph, merged);
    }
  }

  function detailWidth(group) {
    const framed = group.kind === "domain";
    return Math.min(group.rect[2] - 24, textWidth(group.name, framed || group.id === "core" ? 16 : 14) + 28);
  }
  function headerBox(group) {
    return { id: group.id, rect: [group.rect[0] + 12, group.rect[1] + 8, detailWidth(group), 26] };
  }
  function intersects(a, b, box) {
    return Math.abs(a[0] - b[0]) < .01 ? a[0] > box[0] + .01 && a[0] < box[0] + box[2] - .01 && Math.max(a[1], b[1]) > box[1] + .01 && Math.min(a[1], b[1]) < box[1] + box[3] - .01
      : a[1] > box[1] + .01 && a[1] < box[1] + box[3] - .01 && Math.max(a[0], b[0]) > box[0] + .01 && Math.min(a[0], b[0]) < box[0] + box[2] - .01;
  }
  function simplify(points) {
    const result = [];
    for (const point of points) {
      const p = point.map(n => Math.round(n * 100) / 100), a = result.at(-1), b = result.at(-2);
      if (a && a[0] === p[0] && a[1] === p[1]) continue;
      if (b && (b[0] === a[0] && a[0] === p[0] || b[1] === a[1] && a[1] === p[1])) result.pop();
      result.push(p);
    }
    return result;
  }
  function sharedLength(a, b, c, d) {
    if (a[0] === b[0] && c[0] === d[0] && a[0] === c[0]) return Math.max(0, Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) - Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])));
    if (a[1] === b[1] && c[1] === d[1] && a[1] === c[1]) return Math.max(0, Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) - Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])));
    return 0;
  }
  function boxesFor(graph) {
    const nodes = graph.nodes.flatMap(node => [
      { id: node.id, edge: node, glyph: true, rect: [node.rect[0] - 3, node.rect[1] - 3, node.rect[2] + 6, node.rect[3] + 6] },
      ...(node.labelRect ? [{ id: node.id, edge: node, glyph: false, rect: [node.labelRect[0] - 2, node.labelRect[1] - 2, node.labelRect[2] + 4, node.labelRect[3] + 4] }] : [])
    ]);
    const headers = graph.groups.filter(group => group.kind === "domain" || group.kind === "backbone").map(headerBox);
    return nodes.concat(headers);
  }
  function clearRoute(points, edge, boxes, tracks) {
    for (let index = 1; index < points.length; index++) {
      const a = points[index - 1], b = points[index];
      if (Math.abs(a[0] - b[0]) > .01 && Math.abs(a[1] - b[1]) > .01) return false;
      for (const box of boxes) {
        const own = box.edge && (box.edge.id === edge.source || box.edge.id === edge.target);
        if (own && box.glyph && (index === 1 || index === points.length - 1)) continue;
        if (intersects(a, b, box.rect)) return false;
      }
      for (const track of tracks) {
        if (track.edge === edge.id) continue;
        if (track.source === edge.source || track.target === edge.source || track.source === edge.target || track.target === edge.target) continue;
        if (sharedLength(a, b, track.a, track.b) > .01) return false;
      }
    }
    return true;
  }

  function placeRoute(edge, points, sourceSide, targetSide, bus, graph, tracks, boxes = boxesFor(graph)) {
    const clean = simplify(points);
    const source = graph.nodes.find(node => node.id === edge.source), target = graph.nodes.find(node => node.id === edge.target);
    if (!source || !target) return false;
    if (JSON.stringify(clean[0]) !== JSON.stringify(source.ports[sourceSide]) || JSON.stringify(clean.at(-1)) !== JSON.stringify(target.ports[targetSide])) return false;
    if (!clearRoute(clean, edge, boxes, tracks)) return false;
    Object.assign(edge, { points: clean, sourceSide, targetSide, bus: bus || null, trunk: !!bus });
    clean.slice(1).forEach((b, index) => tracks.push({ a: clean[index], b, edge: edge.id, source: edge.source, target: edge.target }));
    return true;
  }

  function busY(node) { return node.rect[1] + node.rect[3] + 14; }

  function routeSite(graph, merged) {
    const byId = new Map(graph.nodes.map(node => [node.id, node])), tracks = [];
    const route = (edge, points, sourceSide, targetSide, bus) => {
      if (!placeRoute(edge, points, sourceSide, targetSide, bus, graph, tracks)) return false;
      return true;
    };
    const domainGroups = new Map(graph.groups.filter(group => group.kind === "domain").map(group => [group.id, group]));
    const hubs = new Map();
    for (const edge of graph.edges) {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      if (!source || !target || edge.kind === "monitor") continue;
      if (source.domain !== target.domain || !domainGroups.has(source.domain)) continue;
      const lower = source.row > target.row ? source : target, upper = lower === source ? target : source;
      if (!HUB_TEMPLATES.has(lower.templateId) || lower.row <= upper.row) continue;
      if (!hubs.has(lower.id)) hubs.set(lower.id, []);
      hubs.get(lower.id).push({ edge, lower, upper });
    }
    for (const [hubId, members] of hubs) {
      const hub = byId.get(hubId);
      members.sort((a, b) => a.upper.x - b.upper.x);
      const topRow = Math.min(...members.map(member => member.upper.row));
      const blocked = graph.nodes.some(node => node.domain === hub.domain && node.row > topRow && node.row < hub.row && Math.abs(node.x - hub.x) < 4);
      const trunkX = blocked ? (members[0].upper.x + members.at(-1).upper.x) / 2 : hub.x;
      const preHubY = hub.rect[1] - 12;
      for (const member of members) {
        const { edge, upper, lower } = member;
        if (PAIR_HUB_SET.has(upper.templateId) && upper.x !== lower.x) {
          const side = upper.x < lower.x ? "E" : "W";
          const points = [upper.ports[side], [lower.x, upper.y], [lower.x, preHubY], lower.ports.N];
          if (edge.source === lower.id) points.reverse();
          route(edge, points, edge.source === lower.id ? "N" : side, edge.source === lower.id ? side : "N", "trunk:" + hub.id);
          continue;
        }
        const y = busY(upper);
        const points = [upper.ports.S, [upper.x, y], [trunkX, y], [trunkX, preHubY], [lower.x, preHubY], lower.ports.N];
        if (edge.source === lower.id) points.reverse();
        route(edge, points, edge.source === lower.id ? "N" : "S", edge.source === lower.id ? "S" : "N", "trunk:" + hub.id);
      }
    }
    const monitor = graph.edges.find(edge => edge.kind === "monitor");
    if (monitor) {
      const source = byId.get(monitor.source), target = byId.get(monitor.target);
      if (source && target) {
        if (Math.abs(source.x - target.x) < .01 && source.y > target.y) route(monitor, [source.ports.N, target.ports.S], "N", "S", null);
        else {
          const side = source.ports.W[0] <= target.ports.W[0] ? "W" : "E";
          const x = side === "W" ? source.ports.W[0] - 36 : source.ports.E[0] + 36;
          route(monitor, [source.ports[side], [x, source.ports[side][1]], [x, target.ports[side][1]], target.ports[side]], side, side, null);
        }
      }
    }
    const firewall = graph.nodes.find(node => node.templateId === "operations-firewall");
    const serviceSwitch = graph.nodes.find(node => node.templateId === "service-switch");
    const terminalSwitch = graph.nodes.find(node => node.templateId === "operations-switch");
    const gatewayCore = graph.nodes.find(node => node.templateId === "gateway-switch-core");
    const bs1 = graph.nodes.find(node => node.templateId === "backbone-switch-01"), bs2 = graph.nodes.find(node => node.templateId === "backbone-switch-02");
    const service = domainGroups.get("service");
    const domainBottom = Math.max(...graph.groups.filter(group => group.tier === 0).map(group => group.rect[1] + group.rect[3]));
    const laneMerge = domainBottom + 20, laneService = domainBottom + 28, laneGateway = domainBottom + 50;
    for (const edge of graph.edges) {
      if (edge.points) continue;
      const source = byId.get(edge.source), target = byId.get(edge.target);
      if (!source || !target) continue;
      if (target === firewall && ["platform-switch", "operations-switch"].includes(source.templateId)) {
        route(edge, [source.ports.S, [source.x, laneMerge], [firewall.x, laneMerge], firewall.ports.N], "S", "N", "trunk:" + firewall.id);
      } else if (source === firewall && target === serviceSwitch) {
        const channel = service.rect[0] + 24;
        route(edge, [firewall.ports.E, [channel, firewall.ports.E[1]], [channel, serviceSwitch.ports.W[1]], serviceSwitch.ports.W], "E", "W", "trunk:" + serviceSwitch.id);
      } else if ((source === serviceSwitch || source === gatewayCore || source === terminalSwitch) && (target === bs1 || target === bs2)) {
        if (Math.abs(source.x - target.x) < .01) route(edge, [source.ports.S, target.ports.N], "S", "N", "trunk:" + target.id);
        else {
          const lane = source === gatewayCore ? laneGateway : laneService;
          if (source.x > target.x) {
            const stepY = domainBottom + 12, approachX = source.x - 52;
            route(edge, [source.ports.S, [source.x, stepY], [approachX, stepY], [approachX, lane], [target.x, lane], target.ports.N], "S", "N", "trunk:" + target.id);
          } else {
            route(edge, [source.ports.S, [source.x, lane], [target.x, lane], target.ports.N], "S", "N", "trunk:" + target.id);
          }
        }
      } else if ((source === bs1 || source === bs2) && target.group === "encryption") {
        if (Math.abs(source.x - target.x) < .01) route(edge, [source.ports.S, target.ports.N], "S", "N", null);
        else route(edge, [source.ports.S, [source.x, laneGateway + 14], [target.x, laneGateway + 14], target.ports.N], "S", "N", null);
      } else if (source.group === "encryption" && target.group === "routers") {
        const lane = (source.ports.S[1] + target.ports.N[1]) / 2;
        route(edge, [source.ports.S, [source.x, lane], [target.x, lane], target.ports.N], "S", "N", null);
      }
    }
    for (const edge of graph.edges) if (!edge.points) {
      const result = fallbackRoute(graph, edge, tracks);
      if (!result) throw new Error("当前位置无法生成清晰连线：" + edge.id);
      Object.assign(edge, result);
      result.points.slice(1).forEach((b, index) => tracks.push({ a: result.points[index], b, edge: edge.id, source: edge.source, target: edge.target }));
    }
    graph.merged = merged;
    return graph;
  }

  function routeBackbone(graph, merged) {
    const byId = new Map(graph.nodes.map(node => [node.id, node])), tracks = [];
    const route = (edge, points, sourceSide, targetSide, bus) => {
      if (placeRoute(edge, points, sourceSide, targetSide, bus, graph, tracks)) return;
      const result = fallbackRoute(graph, edge, tracks);
      if (!result) throw new Error("当前位置无法生成清晰连线：" + edge.id);
      Object.assign(edge, result);
      result.points.slice(1).forEach((b, index) => tracks.push({ a: result.points[index], b, edge: edge.id, source: edge.source, target: edge.target }));
    };
    const core = graph.groups.find(group => group.id === "core"), cities = graph.groups.filter(group => group.id !== "core");
    const coreNodes = graph.nodes.filter(node => node.group === "core");
    const coreEdges = graph.edges.filter(edge => coreNodes.some(node => node.id === edge.source) && coreNodes.some(node => node.id === edge.target));
    coreEdges.forEach((edge, index) => {
      const source = byId.get(edge.source), target = byId.get(edge.target), left = source.x < target.x;
      if (index === 0) route(edge, [left ? source.ports.E : source.ports.W, left ? target.ports.W : target.ports.E], left ? "E" : "W", left ? "W" : "E", null);
      else {
        const lane = core.rect[1] + 46;
        route(edge, [source.ports.N, [source.x, lane], [target.x, lane], target.ports.N], "N", "N", "trunk:" + source.id + ":" + target.id);
      }
    });
    for (const city of cities) {
      const cityNodes = graph.nodes.filter(node => node.group === city.id);
      const uplinks = graph.edges.filter(edge => {
        const source = byId.get(edge.source), target = byId.get(edge.target);
        return source && target && (cityNodes.includes(source) && coreNodes.includes(target) || cityNodes.includes(target) && coreNodes.includes(source));
      });
      if (!uplinks.length) continue;
      const coreNode = coreNodes.find(node => uplinks.some(edge => edge.source === node.id || edge.target === node.id));
      const direction = city.rect[0] + city.rect[2] / 2 < coreNode.x ? -1 : 1;
      const coreSide = direction < 0 ? "W" : "E", corePort = coreNode.ports[coreSide], approachX = corePort[0] + direction * 18;
      const trunkX = city.rect[0] + city.rect[2] / 2, branchY = city.rect[1] - 10;
      const railX = direction < 0 ? city.rect[0] - 12 : city.rect[0] + city.rect[2] + 12;
      for (const edge of uplinks) {
        const source = byId.get(edge.source), target = byId.get(edge.target);
        const peer = cityNodes.includes(source) ? source : target;
        const bNode = peer.templateId.endsWith("-pe-b"), peerSide = bNode ? (direction < 0 ? "W" : "E") : "N";
        const points = bNode
          ? [corePort, [approachX, corePort[1]], [approachX, BACKBONE.laneY], [trunkX, BACKBONE.laneY], [trunkX, branchY], [railX, branchY], [railX, peer.y], peer.ports[peerSide]]
          : [corePort, [approachX, corePort[1]], [approachX, BACKBONE.laneY], [trunkX, BACKBONE.laneY], [trunkX, peer.ports.N[1]], peer.ports.N];
        if (source === peer) points.reverse();
        const sourceSide = source === peer ? peerSide : coreSide, targetSide = source === peer ? coreSide : peerSide;
        route(edge, points, sourceSide, targetSide, "trunk:" + coreNode.id + ":" + city.id);
      }
    }
    for (const edge of graph.edges) {
      if (edge.points) continue;
      const source = byId.get(edge.source), target = byId.get(edge.target);
      if (!source || !target) continue;
      if (source.group === target.group) {
        const upper = source.y < target.y ? source : target, lower = upper === source ? target : source;
        const points = [upper.ports.S, lower.ports.N];
        if (source === lower) points.reverse();
        route(edge, points, source === lower ? "N" : "S", source === lower ? "S" : "N", null);
      } else if (source.routerRole === "PE" && target.routerRole === "PE") {
        const left = source.x < target.x;
        route(edge, [left ? source.ports.E : source.ports.W, left ? target.ports.W : target.ports.E], left ? "E" : "W", left ? "W" : "E", null);
      } else {
        const result = fallbackRoute(graph, edge, tracks);
        if (!result) throw new Error("当前位置无法生成清晰连线：" + edge.id);
        Object.assign(edge, result);
        result.points.slice(1).forEach((b, index) => tracks.push({ a: result.points[index], b, edge: edge.id, source: edge.source, target: edge.target }));
      }
    }
    graph.merged = merged;
    return graph;
  }

  function routeProvince(graph, merged) {
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const boxes = boxesFor(graph);
    const tracks = [];
    const route = (edge, points, sourceSide, targetSide, bus = null) =>
      placeRoute(edge, points, sourceSide, targetSide, bus, graph, tracks, boxes);
    const completeRoute = edge => {
      const result = fallbackRoute(graph, edge, tracks, boxes);
      if (!result || !route(edge, result.points, result.sourceSide, result.targetSide)) {
        throw new Error("当前位置无法生成清晰连线：" + edge.id);
      }
    };
    const horizontalLink = (edge, source, target) => {
      const fromLeft = source.x < target.x;
      const from = fromLeft ? "E" : "W", to = fromLeft ? "W" : "E";
      const a = source.ports[from], b = target.ports[to], middle = (a[0] + b[0]) / 2;
      return route(edge, [a, [middle, a[1]], [middle, b[1]], b], from, to);
    };
    // Keep the existing backbone endpoints and both parallel core links.
    let coreLinks = 0;
    const backbone = graph.edges.filter(edge => byId.get(edge.source).routerRole && byId.get(edge.target).routerRole);
    for (const edge of backbone) {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      let routed;
      if (source.routerRole === "核心" && target.routerRole === "核心") {
        const lane = Math.max(source.ports.S[1], target.ports.S[1]) + 18;
        routed = coreLinks++ === 0 ? horizontalLink(edge, source, target)
          : route(edge, [source.ports.S, [source.x, lane], [target.x, lane], target.ports.S], "S", "S");
      } else if (source.plane === "CORE-A") {
        const elbow = source.x + 60;
        routed = route(edge, [source.ports.E, [elbow, source.y], [elbow, target.y], target.ports.W], "E", "W");
      } else if (source.plane === "CORE-B") {
        const elbow = source.x + 80;
        const side = target.y < PROVINCE.spineY ? "S" : "N";
        const lane = PROVINCE.spineY + (side === "S" ? -29 : 29);
        routed = route(edge, [source.ports.E, [elbow, source.y], [elbow, lane], [target.x, lane], target.ports[side]], "E", side);
      } else if (source.plane === target.plane) {
        routed = horizontalLink(edge, source, target);
      } else {
        const lane = (source.ports.S[1] + target.ports.N[1]) / 2;
        routed = route(edge, [source.ports.S, [source.x, lane], [target.x, lane], target.ports.N], "S", "N");
      }
      if (!routed) completeRoute(edge);
    }

    const isCore = id => /^backbone-switch-0[12]$/.test(byId.get(id).templateId);
    const edgePriority = edge => {
      if (isCore(edge.source) && isCore(edge.target)) return 0;
      return edge.kind === "carrier" ? 1 : 2;
    };
    const links = graph.shanghai ? graph.edges.slice().sort((left, right) => edgePriority(left) - edgePriority(right)) : graph.edges;
    for (const edge of links) {
      if (edge.points) continue;
      const source = byId.get(edge.source), target = byId.get(edge.target);
      if (source.y === target.y && horizontalLink(edge, source, target)) continue;
      const direction = source.y < target.y ? 1 : -1;
      const from = direction === 1 ? "S" : "N", to = direction === 1 ? "N" : "S";
      const start = source.ports[from], end = target.ports[to];
      const bus = edge.kind === "physical" && HUB_TEMPLATES.has(target.templateId) ? "trunk:" + target.id : null;
      const lanes = target.routerRole
        ? [end[1] - 12 * direction, (start[1] + end[1]) / 2]
        : [(start[1] + end[1]) / 2, start[1] + 12 * direction, end[1] - 12 * direction, start[1] + 20 * direction, end[1] - 20 * direction];
      const routed = lanes.some(lane => (lane - start[1]) * direction > 3 && (end[1] - lane) * direction > 3 &&
        route(edge, [start, [start[0], lane], [end[0], lane], end], from, to, bus));
      if (routed) continue;

      const forward = source.x < target.x ? 1 : -1;
      const out = forward === 1 ? "E" : "W", entry = forward === 1 ? "W" : "E";
      const exit = source.ports[out], side = target.ports[entry];
      const column = exit[0] + 14 * forward;
      if (forward * (side[0] - column) > 3 &&
          (route(edge, [start, [start[0], side[1]], side], from, entry, bus) ||
           route(edge, [exit, [column, exit[1]], [column, side[1]], side], out, entry, bus))) continue;
      completeRoute(edge);
    }
    graph.merged = merged;
    return graph;
  }

  function fallbackRoute(graph, edge, tracks, boxes = boxesFor(graph)) {
    const source = graph.nodes.find(node => node.id === edge.source), target = graph.nodes.find(node => node.id === edge.target);
    if (!source || !target) return null;
    const orderedSides = (a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y;
      return [dy >= 0 ? "S" : "N", dy >= 0 ? "N" : "S", dx >= 0 ? "E" : "W", dx >= 0 ? "W" : "E"];
    };
    const sourceSides = orderedSides(source, target), targetSides = orderedSides(target, source);
    const offset = { N: [0, -14], S: [0, 14], E: [14, 0], W: [-14, 0] };
    const clear = points => {
      if (points.some((point, index) => index && Math.abs(point[0] - points[index - 1][0]) > .01 && Math.abs(point[1] - points[index - 1][1]) > .01)) return false;
      return clearRoute(points, edge, boxes, tracks);
    };
    let best = null, bestScore = Infinity;
    const consider = (raw, sourceSide, targetSide) => {
      const points = simplify(raw), first = points[1], last = points.at(-2), a = points[0], b = points.at(-1);
      if (!first || !last) return;
      if ((first[0] - a[0]) * offset[sourceSide][0] + (first[1] - a[1]) * offset[sourceSide][1] <= 0) return;
      if ((last[0] - b[0]) * offset[targetSide][0] + (last[1] - b[1]) * offset[targetSide][1] <= 0) return;
      if (!clear(points)) return;
      let score = (points.length - 2) * 30 + points.slice(1).reduce((sum, point, index) => sum + Math.abs(point[0] - points[index][0]) + Math.abs(point[1] - points[index][1]), 0);
      if (score < bestScore) { bestScore = score; best = { points, sourceSide, targetSide, bus: null }; }
    };
    for (const sourceSide of sourceSides) for (const targetSide of targetSides) {
      const a = source.ports[sourceSide], b = target.ports[targetSide];
      const as = [a[0] + offset[sourceSide][0], a[1] + offset[sourceSide][1]], bs = [b[0] + offset[targetSide][0], b[1] + offset[targetSide][1]];
      if (as[0] === bs[0] || as[1] === bs[1]) consider([a, as, bs, b], sourceSide, targetSide);
      consider([a, as, [as[0], bs[1]], bs, b], sourceSide, targetSide);
      consider([a, as, [bs[0], as[1]], bs, b], sourceSide, targetSide);
      const xs = new Set([(as[0] + bs[0]) / 2]), ys = new Set([(as[1] + bs[1]) / 2]);
      boxes.forEach(box => { xs.add(box.rect[0] - 9); xs.add(box.rect[0] + box.rect[2] + 9); ys.add(box.rect[1] - 9); ys.add(box.rect[1] + box.rect[3] + 9); });
      for (const y of ys) consider([a, as, [as[0], y], [bs[0], y], bs, b], sourceSide, targetSide);
      for (const x of xs) consider([a, as, [x, as[1]], [x, bs[1]], bs, b], sourceSide, targetSide);
    }
    if (!best) {
      const allX = [0, graph.width], allY = [0, graph.height];
      boxes.forEach(box => { allX.push(box.rect[0] - 9, box.rect[0] + box.rect[2] + 9); allY.push(box.rect[1] - 9, box.rect[1] + box.rect[3] + 9); });
      for (const sourceSide of sourceSides) for (const targetSide of targetSides) {
        const a = source.ports[sourceSide], b = target.ports[targetSide], as = [a[0] + offset[sourceSide][0], a[1] + offset[sourceSide][1]], bs = [b[0] + offset[targetSide][0], b[1] + offset[targetSide][1]];
        const xs = [...new Set([...allX, as[0], bs[0]])].sort((x, y) => x - y), ys = [...new Set([...allY, as[1], bs[1]])].sort((x, y) => x - y);
        const start = [xs.indexOf(as[0]), ys.indexOf(as[1])], end = [xs.indexOf(bs[0]), ys.indexOf(bs[1])];
        const queue = [{ x: start[0], y: start[1], cost: 0, dir: -1, path: [as] }], visited = new Map();
        let limit = 0;
        while (queue.length && limit++ < 16000) {
          queue.sort((left, right) => (right.cost + Math.abs(xs[right.x] - bs[0]) + Math.abs(ys[right.y] - bs[1])) - (left.cost + Math.abs(xs[left.x] - bs[0]) + Math.abs(ys[left.y] - bs[1])));
          const current = queue.pop();
          if (current.x === end[0] && current.y === end[1]) {
            const points = simplify([a, ...current.path, b]);
            if (clear(points)) { best = { points, sourceSide, targetSide, bus: null }; break; }
          }
          for (const [dx, dy, dir] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) {
            const x = current.x + dx, y = current.y + dy;
            if (x < 0 || y < 0 || x >= xs.length || y >= ys.length) continue;
            const p = [xs[current.x], ys[current.y]], q = [xs[x], ys[y]];
            if (!clearRoute([p, q], edge, boxes, tracks)) continue;
            const cost = current.cost + Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + (current.dir !== -1 && current.dir !== dir ? 22 : 0), key = x + ":" + y + ":" + dir;
            if (visited.has(key) && visited.get(key) <= cost) continue;
            visited.set(key, cost);
            queue.push({ x, y, cost, dir, path: current.path.concat([q]) });
          }
        }
        if (best) break;
      }
    }
    return best;
  }

  function route(graph, merged = true) {
    for (const edge of graph.edges) { edge.points = undefined; edge.sourceSide = undefined; edge.targetSide = undefined; edge.bus = null; edge.trunk = false; }
    if (graph.province) return routeProvince(graph, merged);
    return graph.backbone ? routeBackbone(graph, merged) : routeSite(graph, merged);
  }
  function overlap(a, b, gap = 8) { return a[0] < b[0] + b[2] + gap && a[0] + a[2] + gap > b[0] && a[1] < b[1] + b[3] + gap && a[1] + a[3] + gap > b[1]; }
  function occupied(node) {
    if (!node.labelRect) return node.rect.slice();
    const left = Math.min(node.rect[0], node.labelRect[0]), top = Math.min(node.rect[1], node.labelRect[1]);
    return [left, top, Math.max(node.rect[0] + node.rect[2], node.labelRect[0] + node.labelRect[2]) - left, Math.max(node.rect[1] + node.rect[3], node.labelRect[1] + node.labelRect[3]) - top];
  }
  function boxesOf(node) { return node.labelRect ? [node.rect, node.labelRect] : [node.rect]; }
  function clashes(a, b, gap = 4) { return boxesOf(a).some(left => boxesOf(b).some(right => overlap(left, right, gap))); }
  function validPosition(graph, id, x, y) {
    const original = graph.nodes.find(node => node.id === id), group = graph.groups.find(item => item.id === original?.group);
    if (!original || !group || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const node = copy(original); place(node, x, y, graph.backbone);
    const box = original.moveBounds || group.rect;
    const topLimit = group.kind === "domain" ? box[1] + 44 : group.kind === "backbone" ? box[1] + 24 : box[1] + 8;
    if (boxesOf(node).some(rect => rect[0] < box[0] + 8 || rect[1] < topLimit || rect[0] + rect[2] > box[0] + box[2] - 8 || rect[1] + rect[3] > box[1] + box[3] - 6)) return false;
    return !graph.nodes.some(other => other.id !== id && clashes(node, other, 4));
  }
  function move(graph, id, x, y, merged) {
    if (!validPosition(graph, id, x, y)) return null;
    const next = copy(graph);
    place(next.nodes.find(node => node.id === id), x, y, next.backbone);
    try { return route(next, merged); } catch (_) { return null; }
  }
  window.NetworkTopologyLayout = Object.freeze({ makeModel, input, layout, route, move, validPosition, occupied, intersects, wrap });
}());
