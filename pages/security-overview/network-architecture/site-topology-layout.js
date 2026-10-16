/* ELK Layered lays out each domain; declared boundary lanes keep firewall paths explicit.
 * Layout records describe the fixed front-end topology, not discovered connectivity.
 * External SVG icons, labels, ports and edges share one 1672 × 941 coordinate system.
 * A port-aware routing pass scores length and bends after aisle refinement; it does not reuse ELK detours.
 */
(function () {
  "use strict";
  const WIDTH = 1672, HEIGHT = 941, VERSION = 4;
  const inventory = window.PlatformSiteInventory;
  const domains = [
    { key: "operations", label: "网管终端域", rect: [24, 52, 248, 584] },
    { key: "service", label: "网管服务器域", rect: [384, 52, 480, 584] },
    { key: "platform", label: "网络建设平台域", rect: [976, 52, 288, 584] },
    { key: "gateway", label: "网关网元域", rect: [1336, 52, 312, 584] }
  ];
  function getDomains(site) {
    if (site.siteType !== "city") return clone(domains);
    const cityRects = { operations: [24, 52, 328, 584], service: [464, 52, 640, 584], gateway: [1216, 52, 432, 584] };
    return domains.filter(domain => domain.key !== "platform").map(domain => ({ ...domain, rect: cityRects[domain.key].slice() }));
  }
  const rows = {
    operations: [["terminal-01", "terminal-02"], ["terminal-03", "terminal-04"], [], ["operations-switch"]],
    service: [["server-01", "server-02", "log-audit-server", "database-audit-server"], ["tms-server", "antivirus-server", "service-inspection", "operations-bastion"], ["service-access-01", "service-access-02"], ["service-switch"]],
    platform: [["platform-server", "ai-server"], ["data-gateway-server", "threat-server"], [], ["platform-switch"]],
    gateway: [["gateway-sdh-01", "gateway-otn-01"], ["gateway-sdh-02", "gateway-otn-02"], ["gateway-switch-01", "gateway-switch-02"], ["gateway-switch-core"]]
  };
  const rowY = [108, 256, 428, 548];
  const sideNames = { N: "NORTH", S: "SOUTH", E: "EAST", W: "WEST" };
  const rawCache = new Map(), calculated = new Set(), pending = new Map();
  let elkInstance;
  const PRECOMPUTED = {"operations":{"width":219,"height":370,"children":[{"id":"terminal-01","x":5.5,"y":0,"width":94,"height":114},{"id":"terminal-02","x":119.5,"y":0,"width":94,"height":114},{"id":"terminal-03","x":11,"y":146,"width":94,"height":114},{"id":"terminal-04","x":125,"y":146,"width":94,"height":114},{"id":"operations-switch","x":37.5,"y":292,"width":144,"height":78}]},"service":{"width":460,"height":496,"children":[{"id":"server-01","x":12,"y":0,"width":94,"height":114},{"id":"server-02","x":126,"y":0,"width":94,"height":114},{"id":"log-audit-server","x":240,"y":0,"width":94,"height":114},{"id":"database-audit-server","x":354,"y":0,"width":94,"height":114},{"id":"tms-server","x":11,"y":146,"width":94,"height":114},{"id":"antivirus-server","x":125,"y":146,"width":94,"height":114},{"id":"service-inspection","x":251,"y":146,"width":94,"height":114},{"id":"operations-bastion","x":366,"y":146,"width":94,"height":114},{"id":"service-access-01","x":92,"y":292,"width":128,"height":94},{"id":"service-access-02","x":240,"y":292,"width":128,"height":94},{"id":"service-switch","x":158,"y":418,"width":144,"height":78}]},"platform":{"width":219,"height":370,"children":[{"id":"platform-server","x":5.5,"y":0,"width":94,"height":114},{"id":"ai-server","x":119.5,"y":0,"width":94,"height":114},{"id":"data-gateway-server","x":11,"y":146,"width":94,"height":114},{"id":"threat-server","x":125,"y":146,"width":94,"height":114},{"id":"platform-switch","x":37.5,"y":292,"width":144,"height":78}]},"gateway":{"width":296,"height":480,"children":[{"id":"gateway-sdh-01","x":14,"y":0,"width":124,"height":114},{"id":"gateway-otn-01","x":158,"y":0,"width":124,"height":114},{"id":"gateway-sdh-02","x":14,"y":146,"width":124,"height":114},{"id":"gateway-otn-02","x":158,"y":146,"width":124,"height":114},{"id":"gateway-switch-01","x":10,"y":292,"width":128,"height":78},{"id":"gateway-switch-02","x":158,"y":292,"width":128,"height":78},{"id":"gateway-switch-core","x":76,"y":402,"width":144,"height":78}]}};

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function geometry(options) { return options.iconGeometry || window.SiteTopologyIconGeometry; }
  function symbolKey(node) { return node.symbol.replace(/^city-icon-/, ""); }
  function meta(node, options) {
    const result = geometry(options)?.icons?.[symbolKey(node)];
    if (!result) throw new Error("资产图标几何信息不存在：" + node.symbol);
    return result;
  }
  function visible(node) { return node.type !== "路由器" && !/^wan-router-/.test(node.id); }
  function rowOf(node) { return rows[node.domain]?.findIndex(row => row.includes(node.id)) ?? -1; }
  function isInfrastructure(node) { return node.type === "交换机" || node.type === "防火墙" || node.type === "纵向加密装置"; }
  function labelLines(node) {
    const names = {
      "server-01": ["网管服务器 01"], "server-02": ["网管服务器 02"],
      "log-audit-server": ["日志审计", "服务器"], "database-audit-server": ["数据库审计", "服务器"],
      "tms-server": ["TMS采集", "服务器"], "antivirus-server": ["防病毒", "服务器"],
      "ai-server": ["人工智能", "服务器"], "threat-server": ["威胁分析", "服务器"],
      "service-access-01": ["服务器接入", "交换机 A"], "service-access-02": ["服务器接入", "交换机 B"],
      "operations-firewall": ["终端域边界", "防火墙"], "platform-firewall": ["平台域边界", "防火墙"]
    };
    return names[node.id] || [node.name];
  }
  function size(node, options) {
    const infrastructure = isInfrastructure(node);
    const sideLabel = /^backbone-switch-/.test(node.id);
    const width = sideLabel ? 228 : infrastructure ? (node.type === "防火墙" ? 104 : /^(service-access|gateway-switch-0)/.test(node.id) ? 128 : 144) : node.domain === "gateway" ? 124 : 94;
    const imageMaxWidth = infrastructure ? (node.type === "防火墙" ? 76 : node.type === "纵向加密装置" ? 84 : 72) : node.domain === "gateway" ? 104 : 78;
    const imageMaxHeight = infrastructure ? (node.type === "纵向加密装置" ? 50 : 48) : 66;
    const icon = meta(node, options), ratio = icon.viewBox[2] / icon.viewBox[3];
    const glyphWidth = Math.min(imageMaxWidth, imageMaxHeight * ratio), glyphHeight = glyphWidth / ratio;
    const glyphY = infrastructure ? 0 : 48;
    if (sideLabel) return { width, height: 48, glyph: [0, 0, glyphWidth, glyphHeight], label: [glyphWidth + 12, 12, 144, 24], labelPlacement: "aside" };
    const labelHeight = labelLines(node).length > 1 ? 40 : 24;
    return { width, height: infrastructure ? Math.ceil(glyphHeight + 6 + labelHeight) : 114, glyph: [(width - glyphWidth) / 2, glyphY, glyphWidth, glyphHeight], label: [0, infrastructure ? glyphHeight + 6 : 0, width, labelHeight], labelPlacement: infrastructure ? "below" : "above" };
  }
  function makeNode(template, x, y, options) {
    const s = size(template, options), icon = meta(template, options);
    const glyphRect = [x + s.glyph[0], y + s.glyph[1], s.glyph[2], s.glyph[3]];
    const labelRect = [x + s.label[0], y + s.label[1], s.label[2], s.label[3]];
    const ports = Object.fromEntries(Object.entries(icon.normalizedPorts).map(([side, normalized]) => [side, {
      id: template.id + ":" + side, side,
      x: glyphRect[0] + normalized[0] * glyphRect[2], y: glyphRect[1] + normalized[1] * glyphRect[3]
    }]));
    return { ...template, rect: [x, y, s.width, s.height], glyphRect, imageRect: glyphRect.slice(), labelRect, labelLines: labelLines(template), labelPlacement: s.labelPlacement, ports, row: rowOf(template) };
  }
  function descriptor(domain, options) {
    const templates = inventory.topology.templates.filter(template => template.domain === domain.key && visible(template));
    const included = new Set(templates.map(template => template.id));
    const edges = inventory.topology.links.filter(edge => included.has(edge.source) && included.has(edge.target));
    const children = templates.map(template => {
      const s = size(template, options), icon = meta(template, options);
      return {
        id: template.id, width: s.width, height: s.height,
        layoutOptions: { "elk.partitioning.partition": String(rowOf(template)), "elk.portConstraints": "FIXED_POS" },
        ports: Object.entries(icon.normalizedPorts).map(([side, normalized]) => ({
          id: template.id + ":" + side, width: 0, height: 0,
          x: side === "E" ? s.width : side === "W" ? 0 : s.glyph[0] + normalized[0] * s.glyph[2],
          y: side === "S" ? s.height : side === "N" ? 0 : s.glyph[1] + normalized[1] * s.glyph[3],
          layoutOptions: { "elk.port.side": sideNames[side] }
        }))
      };
    });
    return {
      id: domain.key,
      layoutOptions: {
        "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
        "elk.partitioning.activate": "true", "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
        "elk.layered.crossingMinimization.forceNodeModelOrder": "true", "elk.layered.nodePlacement.strategy": "SIMPLE",
        "elk.padding": "[top=0,left=0,bottom=0,right=0]", "elk.layered.spacing.nodeNodeBetweenLayers": "32",
        "elk.spacing.nodeNode": "20", "elk.spacing.edgeNode": "10", "elk.layered.spacing.edgeNodeBetweenLayers": "12",
        "elk.layered.mergeEdges": "false", "elk.randomSeed": "19"
      },
      children,
      edges: edges.map(edge => {
        const reversed = edge.kind === "monitor", source = reversed ? edge.target : edge.source, target = reversed ? edge.source : edge.target;
        const sourceNode = templates.find(node => node.id === source);
        const sourceSide = sourceNode.type === "交换机" ? (source.endsWith("01") ? "W" : "E") : "S";
        return { id: edge.id, sources: [source + ":" + sourceSide], targets: [target + ":N"], reversed };
      })
    };
  }
  function rawSignature(options) { return JSON.stringify({ geometry: geometry(options), model: inventory.topology.templates.filter(visible).map(node => [node.id, node.domain, node.symbol]) }); }
  function compact(raw) {
    return {
      width: raw.width, height: raw.height,
      children: raw.children.map(node => ({ id: node.id, x: node.x, y: node.y, width: node.width, height: node.height })),
    };
  }
  function mapY(raw, templates) {
    const anchors = [];
    rows[templates[0].domain].forEach((ids, row) => {
      const children = raw.children.filter(child => ids.includes(child.id));
      if (!children.length) return;
      const top = Math.min(...children.map(child => child.y)), bottom = Math.max(...children.map(child => child.y + child.height));
      anchors.push([top, rowY[row]], [bottom, rowY[row] + bottom - top]);
    });
    anchors.sort((a, b) => a[0] - b[0]);
    return value => {
      if (value <= anchors[0][0]) return anchors[0][1] + value - anchors[0][0];
      for (let i = 1; i < anchors.length; i++) {
        if (value <= anchors[i][0]) {
          const a = anchors[i - 1], b = anchors[i], ratio = (value - a[0]) / (b[0] - a[0] || 1);
          return a[1] + ratio * (b[1] - a[1]);
        }
      }
      return anchors.at(-1)[1] + value - anchors.at(-1)[0];
    };
  }
  function simplify(points) {
    const result = [];
    for (const point of points) {
      const p = point.map(value => Math.round(value * 10000) / 10000), last = result.at(-1), previous = result.at(-2);
      if (last && Math.abs(last[0] - p[0]) < 0.0001 && Math.abs(last[1] - p[1]) < 0.0001) continue;
      if (previous && ((previous[0] === last[0] && last[0] === p[0]) || (previous[1] === last[1] && last[1] === p[1]))) result.pop();
      result.push(p);
    }
    return result;
  }
  function pathData(points) { return points.map((p, index) => (index ? "L" : "M") + p.join(" ")).join(" "); }
  function edgeRecord(edge, points, sourceSide, targetSide, routing) {
    points = simplify(points);
    return { ...edge, sourcePort: edge.source + ":" + sourceSide, targetPort: edge.target + ":" + targetSide, sourceSide, targetSide, points, start: points[0], end: points.at(-1), path: pathData(points), routing };
  }
  function p(node, side) { return [node.ports[side].x, node.ports[side].y]; }
  function moveNode(node, x, y) {
    const dx = x - node.rect[0], dy = y - node.rect[1];
    [node.rect, node.glyphRect, node.imageRect, node.labelRect].forEach(box => { box[0] += dx; box[1] += dy; });
    Object.values(node.ports).forEach(port => { port.x += dx; port.y += dy; });
  }
  function centerOnPort(node, side, x) { moveNode(node, node.rect[0] + x - node.ports[side].x, node.rect[1]); }
  function refineAccessPositions(nodes) {
    // Reserve the nearest aisle between leaf columns instead of sending upper rows around the domain.
    // ELK determines the rows and ordering; access switches follow the actual free aisle, not a rigid grid.
    const byId = new Map(nodes.map(node => [node.id, node]));
    const groups = [
      ["operations-switch", ["terminal-01", "terminal-03"], ["terminal-02", "terminal-04"]],
      ["platform-switch", ["platform-server", "data-gateway-server"], ["ai-server", "threat-server"]],
      ["service-access-01", ["server-01", "tms-server"], ["server-02", "antivirus-server"]],
      ["service-access-02", ["log-audit-server", "service-inspection"], ["database-audit-server", "operations-bastion"]]
    ];
    for (const [switchId, leftIds, rightIds] of groups) {
      if (!byId.has(switchId)) continue;
      const left = leftIds.map(id => byId.get(id)), right = rightIds.map(id => byId.get(id));
      const rightEdge = Math.min(...right.map(node => node.rect[0]));
      for (const node of left) {
        const overflow = node.rect[0] + node.rect[2] + 16 - rightEdge;
        if (overflow > 0) moveNode(node, node.rect[0] - overflow, node.rect[1]);
      }
      const aisle = (Math.max(...left.map(node => node.rect[0] + node.rect[2])) + rightEdge) / 2;
      centerOnPort(byId.get(switchId), "N", aisle);
    }
    // A lower gateway can connect straight down. Its upper peer uses a nearby side aisle.
    for (const [leaf, target] of [["gateway-sdh-02", "gateway-switch-01"], ["gateway-otn-02", "gateway-switch-02"]]) {
      centerOnPort(byId.get(target), "N", byId.get(leaf).ports.S.x);
    }
    for (const [leftId, rightId, targetId] of [["service-access-01", "service-access-02", "service-switch"], ["gateway-switch-01", "gateway-switch-02", "gateway-switch-core"]]) {
      const left = byId.get(leftId).labelRect, right = byId.get(rightId).labelRect;
      centerOnPort(byId.get(targetId), "N", (left[0] + left[2] + right[0]) / 2);
    }
  }
  function assemble(rawDomains, options, site) {
    const nodes = [], edges = [];
    getDomains(site).forEach(domain => {
      const raw = rawDomains[domain.key];
      if (!raw || !raw.children.every(node => Number.isFinite(node.x) && Number.isFinite(node.y))) throw new Error("ELK布局结果不完整：" + domain.key);
      const templates = inventory.topology.templates.filter(template => template.domain === domain.key && visible(template));
      const y = mapY(raw, templates), dx = domain.rect[0] + (domain.rect[2] - raw.width) / 2;
      raw.children.forEach(child => nodes.push(makeNode(templates.find(template => template.id === child.id), dx + child.x, y(child.y), options)));
    });
    refineAccessPositions(nodes);
    if (site.siteType === "city") {
      for (const node of nodes.filter(node => ["service-switch", "gateway-switch-core"].includes(node.id))) {
        const glyph = node.glyphRect;
        node.labelRect = [glyph[0] + glyph[2] + 12, glyph[1] + 12, 144, 24];
        node.labelPlacement = "aside";
        node.rect = [glyph[0], glyph[1], glyph[2] + 156, glyph[3]];
      }
    }
    const fixed = { "operations-firewall": [site.siteType === "city" ? 408 : 328, 548], "platform-firewall": [920, 548], "backbone-switch-01": [744, 738], "backbone-switch-02": [1060, 738], "encryption-01": [744, 846], "encryption-02": [1060, 846] };
    inventory.topology.templates.filter(template => visible(template) && !template.domain).forEach(template => {
      const position = site.siteType === "city" && template.id === "platform-firewall" ? null : fixed[template.id], s = size(template, options);
      if (position) nodes.push(makeNode(template, position[0] - s.glyph[0] - s.glyph[2] / 2, position[1], options));
    });
    const included = new Set(nodes.map(node => node.id));
    inventory.topology.links.filter(edge => included.has(edge.source) && included.has(edge.target)).forEach(edge => edges.push({ ...edge }));
    return { nodes, edges };
  }
  function outward(a, b, side) {
    const dx = b[0] - a[0], dy = b[1] - a[1], epsilon = 0.001;
    return side === "N" ? Math.abs(dx) < epsilon && dy < -epsilon : side === "S" ? Math.abs(dx) < epsilon && dy > epsilon : side === "W" ? Math.abs(dy) < epsilon && dx < -epsilon : Math.abs(dy) < epsilon && dx > epsilon;
  }
  function pathClear(points, source, target, graph, bounds) {
    if (points.length < 2 || !points.every(point => point[0] >= bounds[0] && point[1] >= bounds[1] && point[0] <= bounds[0] + bounds[2] && point[1] <= bounds[1] + bounds[3])) return false;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (graph.missing.some(node => intersectsSegment(a, b, node.rect))) return false;
      for (const node of graph.nodes) {
        const label = node.labelRect, glyph = node.glyphRect;
        if (intersectsSegment(a, b, [label[0] - 6, label[1] - 6, label[2] + 12, label[3] + 12])) return false;
        if (node.id === source.id && i === 1 || node.id === target.id && i === points.length - 1) continue;
        if (intersectsSegment(a, b, [glyph[0] - 4, glyph[1] - 4, glyph[2] + 8, glyph[3] + 8])) return false;
      }
    }
    return true;
  }
  function routeBetween(source, target, graph, sourceSides, targetSides) {
    const domain = source.domain && source.domain === target.domain && graph.domains.find(domain => domain.key === source.domain);
    const bounds = domain ? [domain.rect[0] + 4, domain.rect[1] + 48, domain.rect[2] - 8, domain.rect[3] - 52] : [0, 0, WIDTH, HEIGHT];
    const boxes = graph.nodes.flatMap(node => [node.glyphRect, node.labelRect]).concat(graph.missing.map(node => node.rect));
    let best, score = Infinity;
    for (const sourceSide of sourceSides) for (const targetSide of targetSides) {
      const a = p(source, sourceSide), b = p(target, targetSide);
      function consider(raw) {
        const points = simplify(raw);
        if (points.length < 2 || !outward(points[0], points[1], sourceSide) || !outward(points.at(-1), points.at(-2), targetSide)) return;
        // A short staircase is never preferable to a clear straight run. Keep real ports exact.
        if (points.slice(2, -1).some((point, index) => Math.abs(point[0] - points[index + 1][0]) + Math.abs(point[1] - points[index + 1][1]) < 12)) return;
        const length = points.slice(1).reduce((sum, point, i) => sum + Math.abs(point[0] - points[i][0]) + Math.abs(point[1] - points[i][1]), 0);
        const candidateScore = length + (points.length - 2) * 48;
        if (candidateScore >= score || !pathClear(points, source, target, graph, bounds)) return;
        score = candidateScore; best = { points, sourceSide, targetSide };
      }
      consider([a, b]);
      consider([a, [a[0], b[1]], b]); consider([a, [b[0], a[1]], b]);
      const xs = new Set([a[0] - 12, a[0] + 12, b[0] - 12, b[0] + 12, (a[0] + b[0]) / 2]);
      const ys = new Set([a[1] - 12, a[1] + 12, b[1] - 12, b[1] + 12, (a[1] + b[1]) / 2]);
      boxes.forEach(box => { xs.add(box[0] - 12); xs.add(box[0] + box[2] + 12); ys.add(box[1] - 12); ys.add(box[1] + box[3] + 12); });
      for (const x of xs) consider([a, [x, a[1]], [x, b[1]], b]);
      for (const y of ys) consider([a, [a[0], y], [b[0], y], b]);
    }
    return best;
  }
  function routeGraph(graph) {
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const routed = [];
    for (const edge of graph.edges) {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      let route, routing = "elk-layered-simplified";
      if (source.domain && source.domain === target.domain) {
        if (edge.kind === "monitor") {
          const reverse = routeBetween(target, source, graph, ["S"], ["W"]);
          if (reverse) route = { points: reverse.points.slice().reverse(), sourceSide: reverse.targetSide, targetSide: reverse.sourceSide };
        } else if (source.domain === "gateway" && source.type !== "交换机" && source.row === 0) {
          // Keep the two gateway access trees separate; never merge an upper gateway into the core trunk.
          const outerSide = source.id.includes("sdh") ? "W" : "E";
          route = routeBetween(source, target, graph, [outerSide], [outerSide]);
        } else {
          const targetSides = source.type === "交换机" || source.domain === "gateway" ? ["N", "W", "E"] : ["N"];
          route = routeBetween(source, target, graph, ["S", "E", "W"], targetSides);
        }
      } else {
        routing = "declared-boundary-lane";
        let sourceSide = (edge.sourceSide || edge.sourcePort).split(":").at(-1), targetSide = (edge.targetSide || edge.targetPort).split(":").at(-1), points;
        if (source.type === "防火墙" || target.type === "防火墙") {
          route = routeBetween(source, target, graph, [sourceSide], [targetSide]);
        } else if (target.id.startsWith("backbone-switch")) {
          const service = source.id === "service-switch", rightTarget = target.id.endsWith("02");
          sourceSide = source.labelPlacement === "aside" ? "S" : service ? "E" : "W"; targetSide = "N";
          const a = p(source, sourceSide), b = p(target, targetSide);
          // Separate A/B uplinks even where a removed domain leaves a horizontal shortcut.
          // Otherwise distinct source trees would overlap and imply a connection before either switch.
          const lane = (service ? 658 : 696) + (rightTarget ? 18 : 0);
          if (sourceSide === "S") points = [a, [a[0], lane], [b[0], lane], b];
          else {
            const exitX = service ? source.labelRect[0] + source.labelRect[2] + 12 : source.labelRect[0] - 12;
            points = [a, [exitX, a[1]], [exitX, lane], [b[0], lane], b];
          }
        } else if (target.id.startsWith("encryption")) {
          sourceSide = "S"; targetSide = "N"; points = [p(source, sourceSide), p(target, targetSide)];
        }
        if (points) route = { points, sourceSide, targetSide };
      }
      if (!route) return false;
      routed.push(edgeRecord(edge, route.points, route.sourceSide, route.targetSide, routing));
    }
    graph.edges = routed;
    return true;
  }
  function applyPositions(graph, site, options) {
    const saved = options.positions?.[site.id] || options.positions || {}, moved = new Set();
    const originalNodes = clone(graph.nodes), originalEdges = clone(graph.edges);
    graph.nodes.forEach(node => {
      const rect = saved[node.id];
      if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) || node.type === "交换机" || !node.domain || rect[2] !== node.rect[2] || rect[3] !== node.rect[3]) return;
      const domain = graph.domains.find(domain => domain.key === node.domain);
      if (rect[0] < domain.rect[0] + 8 || rect[1] < domain.rect[1] + 48 || rect[0] + rect[2] > domain.rect[0] + domain.rect[2] - 8 || rect[1] + rect[3] > domain.rect[1] + domain.rect[3] - 8) return;
      if (graph.nodes.concat(graph.missing).some(other => other.id !== node.id && rect[0] < other.rect[0] + other.rect[2] + 6 && rect[0] + rect[2] + 6 > other.rect[0] && rect[1] < other.rect[1] + other.rect[3] + 6 && rect[1] + rect[3] + 6 > other.rect[1])) return;
      const dx = rect[0] - node.rect[0], dy = rect[1] - node.rect[1];
      [node.rect, node.glyphRect, node.imageRect, node.labelRect].forEach(box => { box[0] += dx; box[1] += dy; });
      Object.values(node.ports).forEach(port => { port.x += dx; port.y += dy; });
      moved.add(node.id);
    });
    if (moved.size && (!routeGraph(graph) || !routesClear(graph))) {
      graph.nodes = originalNodes; graph.edges = originalEdges; moved.clear();
    }
    graph.layoutEngine.manualPositions = moved.size > 0;
  }
  function build(site, options, runtimeCompleted) {
    const key = rawSignature(options), raw = rawCache.get(key) || PRECOMPUTED;
    const graph = assemble(raw, options, site), present = new Set(inventory.getTemplates(site).filter(visible).map(node => node.id));
    graph.missing = graph.nodes.filter(node => !present.has(node.id)).map(node => ({ ...node, missing: true }));
    graph.nodes = graph.nodes.filter(node => present.has(node.id));
    graph.edges = graph.edges.filter(edge => present.has(edge.source) && present.has(edge.target));
    Object.assign(graph, { width: WIDTH, height: HEIGHT, version: VERSION, engine: "elkjs-0.12.0", domains: getDomains(site), layoutEngine: { name: "ELK Layered", version: "0.12.0", status: runtimeCompleted ? "ready" : "precomputed", runtimeCompleted: !!runtimeCompleted, manualPositions: false } });
    if (!routeGraph(graph)) throw new Error("未找到清晰的正交连接路径");
    applyPositions(graph, site, options);
    return graph;
  }
  function get(site, options = {}) { return build(site, options, calculated.has(rawSignature(options))); }
  async function layout(site, options = {}) {
    const key = rawSignature(options);
    if (!calculated.has(key)) {
      if (typeof window.ELK !== "function") return get(site, options);
      if (!pending.has(key)) {
        const calculation = (async () => {
          elkInstance ||= new window.ELK();
          const result = {};
          // Run the four graphs serially and share this promise between rapid site switches.
          for (const domain of domains) {
            const output = await elkInstance.layout(clone(descriptor(domain, options)));
            result[domain.key] = compact(output);
          }
          rawCache.set(key, result); calculated.add(key);
        })();
        pending.set(key, calculation);
      }
      try { await pending.get(key); } finally { pending.delete(key); }
    }
    return get(site, options);
  }
  function intersectsSegment(a, b, box, epsilon = 0.01) {
    return Math.abs(a[0] - b[0]) < epsilon
      ? a[0] > box[0] + epsilon && a[0] < box[0] + box[2] - epsilon && Math.max(a[1], b[1]) > box[1] + epsilon && Math.min(a[1], b[1]) < box[1] + box[3] - epsilon
      : a[1] > box[1] + epsilon && a[1] < box[1] + box[3] - epsilon && Math.max(a[0], b[0]) > box[0] + epsilon && Math.min(a[0], b[0]) < box[0] + box[2] - epsilon;
  }
  function routesClear(graph) {
    return graph.edges.every(edge => edge.points.slice(1).every((point, index) => {
      const start = edge.points[index];
      if (Math.abs(start[0] - point[0]) > 0.001 && Math.abs(start[1] - point[1]) > 0.001) return false;
      if (graph.missing.some(other => intersectsSegment(start, point, other.rect))) return false;
      return graph.nodes.every(other => {
        if (intersectsSegment(start, point, other.labelRect)) return false;
        if (other.id === edge.source && index === 0 || other.id === edge.target && index === edge.points.length - 2) return true;
        return !intersectsSegment(start, point, other.glyphRect);
      });
    }));
  }
  function validateMove(site, id, rect, options = {}) {
    const current = get(site, options), node = current.nodes.find(node => node.id === id), domain = current.domains.find(domain => domain.key === node?.domain);
    if (!node || !domain || isInfrastructure(node) || !Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) || rect[2] !== node.rect[2] || rect[3] !== node.rect[3]) return false;
    if (rect[0] < domain.rect[0] + 8 || rect[1] < domain.rect[1] + 48 || rect[0] + rect[2] > domain.rect[0] + domain.rect[2] - 8 || rect[1] + rect[3] > domain.rect[1] + domain.rect[3] - 8) return false;
    const obstacles = current.nodes.concat(current.missing).filter(other => other.id !== id);
    if (obstacles.some(other => rect[0] < other.rect[0] + other.rect[2] + 6 && rect[0] + rect[2] + 6 > other.rect[0] && rect[1] < other.rect[1] + other.rect[3] + 6 && rect[1] + rect[3] + 6 > other.rect[1])) return false;
    const positions = { ...(options.positions?.[site.id] || options.positions || {}), [id]: rect };
    const updated = get(site, { ...options, positions });
    if (!updated.nodes.find(node => node.id === id).rect.every((value, index) => value === rect[index])) return false;
    return routesClear(updated);
  }
  window.SiteTopologyLayout = Object.freeze({ width: WIDTH, height: HEIGHT, version: VERSION, getDomains, get, layout, validateMove, descriptor, compact });
}());
