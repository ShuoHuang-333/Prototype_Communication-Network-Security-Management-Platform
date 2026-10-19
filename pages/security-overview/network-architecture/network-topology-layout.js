/* ELK positions business groups; a grid positions devices inside each group.
 * Only declared asset links are routed. Layout constraints and shared tracks are
 * presentation metadata, never additional network connections.
 */
(function () {
  "use strict";
  const CELL_X = 148, CELL_Y = 104, NODE_W = 76, NODE_H = 44;
  const labels = { platform: "网络安全监测平台域", operations: "网管终端域", service: "网管服务器域", gateway: "网关网元域", interconnect: "域间安全防护与广域网连接", encryption: "纵向加密装置" };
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
  function makeModel(site, assets, links) {
    const backbone = site.siteType === "backbone";
    const groups = backbone ? [
      { id: "core", name: "省级核心层", tier: 0, columns: 2, kind: "backbone" },
      ...[...new Set(assets.filter(asset => asset.routerRole !== "核心").map(asset => asset.city))].map(city => ({ id: "city-" + city, name: city, tier: 1, columns: 1, kind: "backbone" }))
    ] : [
      ...(site.siteType === "city" ? [] : [{ id: "platform", tier: 0, columns: 2, kind: "domain", sequence: 1 }]),
      { id: "operations", tier: 0, columns: 2, kind: "domain", sequence: site.siteType === "city" ? 1 : 2 },
      { id: "service", tier: 0, columns: 4, kind: "domain", sequence: site.siteType === "city" ? 2 : 3 },
      { id: "gateway", tier: 0, columns: 4, kind: "domain", sequence: site.siteType === "city" ? 3 : 4 },
      { id: "interconnect", tier: 1, columns: 4, kind: "connection" },
      { id: "encryption", tier: 2, columns: 2, kind: "equipment" }
    ].map(group => ({ ...group, name: labels[group.id] }));
    function groupOf(asset) {
      if (backbone) return asset.routerRole === "核心" ? "core" : "city-" + asset.city;
      if (asset.type === "纵向加密装置") return "encryption";
      return asset.domain || "interconnect";
    }
    const nodes = assets.map(asset => ({
      id: asset.id, templateId: asset.templateId || asset.id.replace("backbone-router-", ""),
      name: asset.shortName || (asset.routerRole === "核心" ? asset.name : asset.city + " " + asset.plane),
      type: asset.type, symbol: asset.symbol || "city-icon-router", domain: asset.domain,
      group: groupOf(asset), alarmCount: asset.alarmCount || 0, missing: false
    }));
    if (!backbone) for (const issue of site.issues || []) {
      if (issue.focus?.kind !== "missing-device") continue;
      const template = window.PlatformSiteInventory.topology.templates.find(node => node.id === issue.focus.templateId);
      if (!template || nodes.some(node => node.templateId === template.id)) continue;
      const group = template.type === "纵向加密装置" ? "encryption" : template.domain || "interconnect";
      if (groups.some(item => item.id === group)) nodes.push({ ...template, id: "missing-" + template.id, templateId: template.id, group, missing: true, name: template.name });
    }
    if (!backbone) {
      const order = new Map(window.PlatformSiteInventory.topology.templates.map((node, index) => [node.id, index]));
      nodes.sort((a, b) => order.get(a.templateId) - order.get(b.templateId));
    }
    for (const group of groups) {
      group.nodeIds = nodes.filter(node => node.group === group.id).map(node => node.id);
      group.columns = Math.min(group.columns, Math.max(1, group.nodeIds.length));
      const members = nodes.filter(node => node.group === group.id);
      const chunks = items => Array.from({ length: Math.ceil(items.length / group.columns) }, (_, i) => items.slice(i * group.columns, (i + 1) * group.columns).map(node => node.id));
      if (group.kind === "domain") {
        const core = members.filter(node => ["service-switch", "gateway-switch-core"].includes(node.templateId));
        const access = members.filter(node => node.type === "交换机" && !core.includes(node));
        group.rows = chunks(members.filter(node => node.type !== "交换机")).concat(chunks(access), chunks(core));
      } else group.rows = chunks(members);
      group.width = group.columns * CELL_X + 40;
      group.height = group.rows.length * CELL_Y + 66;
    }
    const present = new Set(assets.map(asset => asset.id));
    return { siteId: site.id, backbone, groups, nodes, edges: links.map(edge => ({
      id: edge.id, source: edge.sourceId || edge.source, target: edge.targetId || edge.target,
      kind: edge.kind || "physical", label: edge.label || ""
    })).filter(edge => present.has(edge.source) && present.has(edge.target)) };
  }
  function input(model) {
    const top = model.groups.filter(group => group.tier === 0), middle = model.groups.find(group => group.tier === 1), bottom = model.groups.find(group => group.tier === 2);
    return {
      id: "layout-" + model.siteId,
      layoutOptions: {
        "elk.algorithm": "layered", "elk.direction": "DOWN", "elk.edgeRouting": "ORTHOGONAL",
        "elk.partitioning.activate": "true", "elk.spacing.nodeNode": model.backbone ? "12" : "56",
        "elk.layered.spacing.nodeNodeBetweenLayers": "88", "elk.padding": "[top=30,left=36,bottom=30,right=36]",
        "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
        "elk.layered.crossingMinimization.forceNodeModelOrder": "true",
        "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX", "elk.randomSeed": "19"
      },
      children: model.groups.map(group => ({ id: group.id, width: group.width, height: group.height, layoutOptions: { "elk.partitioning.partition": String(group.tier) } })),
      // These group-level constraints are kept separate from the asset edge list.
      edges: model.backbone ? model.groups.filter(group => group.tier === 1).map(group => ({ id: "arrange-" + group.id, sources: ["core"], targets: [group.id] }))
        : top.map(group => ({ id: "arrange-" + group.id, sources: [group.id], targets: [middle.id] })).concat([{ id: "arrange-lower", sources: [middle.id], targets: [bottom.id] }])
    };
  }
  function place(node, x, y) {
    node.x = x; node.y = y;
    node.rect = [x - NODE_W / 2, y - NODE_H / 2, NODE_W, NODE_H];
    node.label = wrap(node.name) + (node.missing ? "\n缺失" : "");
    const labelWidth = Math.min(138, Math.max(...node.label.split("\n").map(line => Array.from(line).reduce((sum, char) => sum + (/[\u2e80-\uffff]/.test(char) ? 14 : 8), 0))) + 6);
    node.labelPlacement = /^(backbone-switch-\d+|service-switch|gateway-switch-core)$/.test(node.templateId) ? "right" : "bottom";
    const labelHeight = node.label.split("\n").length * 18;
    node.labelRect = node.labelPlacement === "right" ? [x + NODE_W / 2 + 8, y - labelHeight / 2, labelWidth, labelHeight] : [x - labelWidth / 2, y + NODE_H / 2 + 5, labelWidth, labelHeight];
    node.ports = { N: [x, y - NODE_H / 2], S: [x, y + NODE_H / 2], E: [x + NODE_W / 2, y], W: [x - NODE_W / 2, y] };
  }
  async function layout(model, positions = {}, merged = true) {
    if (typeof window.ELK !== "function") throw new Error("布局引擎暂不可用");
    const descriptor = input(model), key = JSON.stringify(descriptor);
    if (!cache.has(key)) {
      elk ||= new window.ELK();
      const task = elk.layout(copy(descriptor)); cache.set(key, task);
      task.catch(() => cache.delete(key));
    }
    const output = await cache.get(key), graph = copy(model);
    graph.width = output.width; graph.height = output.height;
    graph.layoutEngine = { name: "ELK Layered", version: "0.12.0", groupInterior: "grid", edgeRouting: "orthogonal" };
    const topY = Math.min(...graph.groups.filter(group => group.tier === 0).map(group => output.children.find(child => child.id === group.id).y));
    graph.groups.forEach(group => {
      const box = output.children.find(child => child.id === group.id);
      group.rect = [box.x, group.tier === 0 ? topY : box.y, box.width, box.height];
      group.rows.forEach((row, index) => row.forEach((id, column) => {
        const node = graph.nodes.find(node => node.id === id);
        place(node, group.rect[0] + box.width / 2 + (column - (row.length - 1) / 2) * CELL_X, group.rect[1] + 76 + index * CELL_Y);
      }));
    });
    if (!graph.backbone) {
      const domains = graph.groups.filter(group => group.kind === "domain"), left = Math.min(...domains.map(group => group.rect[0])), right = Math.max(...domains.map(group => group.rect[0] + group.rect[2]));
      const lowerY = Math.max(...domains.map(group => group.rect[1] + group.rect[3])) + 56;
      const connection = graph.groups.find(group => group.id === "interconnect"), encryption = graph.groups.find(group => group.id === "encryption");
      // These rectangles constrain dragging only. They are not rendered domains.
      connection.rect = [left, lowerY, right - left, 124];
      encryption.rect = [left, lowerY + 148, right - left, 132];
      const byTemplate = id => graph.nodes.find(node => node.templateId === id);
      const domainCenter = id => { const rect = domains.find(group => group.id === id)?.rect; return rect ? rect[0] + rect[2] / 2 : null; };
      for (const node of graph.nodes.filter(node => node.group === "interconnect")) {
        const x = node.templateId === "operations-firewall" ? (domainCenter("operations") + (domainCenter("platform") ?? domainCenter("operations"))) / 2 : node.templateId === "backbone-switch-01" ? byTemplate("service-switch").x : byTemplate("gateway-switch-core").x;
        place(node, x, lowerY + 54);
      }
      for (const node of graph.nodes.filter(node => node.group === "encryption")) place(node, byTemplate(node.templateId.replace("encryption-", "backbone-switch-")).x, encryption.rect[1] + 44);
      graph.height = encryption.rect[1] + encryption.rect[3] + 30;
    }
    graph.nodes.forEach(node => { const saved = positions[node.id]; if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) place(node, saved.x, saved.y); });
    // Reject obsolete, corrupted or overlapping stored positions as one transaction.
    if (graph.nodes.some(node => !validPosition(graph, node.id, node.x, node.y))) {
      if (Object.keys(positions).length) return layout(model, {}, merged);
      throw new Error("设备布局暂不可用，请刷新后重试");
    }
    route(graph, merged);
    return graph;
  }
  function overlap(a, b, gap = 8) { return a[0] < b[0] + b[2] + gap && a[0] + a[2] + gap > b[0] && a[1] < b[1] + b[3] + gap && a[1] + a[3] + gap > b[1]; }
  function occupied(node) {
    const left = Math.min(node.rect[0], node.labelRect[0], node.labelPlacement === "bottom" ? node.x - 69 : node.rect[0]), top = Math.min(node.rect[1], node.labelRect[1]);
    return [left, top, Math.max(node.rect[0] + node.rect[2], node.labelRect[0] + node.labelRect[2], node.labelPlacement === "bottom" ? node.x + 69 : node.x) - left, Math.max(node.rect[1] + node.rect[3], node.labelRect[1] + node.labelRect[3]) - top];
  }
  function validPosition(graph, id, x, y) {
    const original = graph.nodes.find(node => node.id === id), group = graph.groups.find(group => group.id === original?.group);
    if (!original || !group || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const node = copy(original); place(node, x, y); const rect = occupied(node), box = group.rect;
    return rect[0] >= box[0] + 12 && rect[1] >= box[1] + (group.kind === "connection" || group.kind === "equipment" ? 12 : 42) && rect[0] + rect[2] <= box[0] + box[2] - 12 && rect[1] + rect[3] <= box[1] + box[3] - 8 && !graph.nodes.some(other => other.id !== id && overlap(rect, occupied(other), 4));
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
  const offset = { N: [0, -14], S: [0, 14], E: [14, 0], W: [-14, 0] };
  function sharedLength(a, b, c, d) {
    if (a[0] === b[0] && c[0] === d[0] && a[0] === c[0]) return Math.max(0, Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) - Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])));
    if (a[1] === b[1] && c[1] === d[1] && a[1] === c[1]) return Math.max(0, Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) - Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])));
    return 0;
  }
  function headerBox(group) {
    const width = Array.from(group.name).reduce((sum, char) => sum + (/[\u2e80-\uffff]/.test(char) ? 16 : 9), 0) + 110;
    return [group.rect[0] + 12, group.rect[1] + 10, Math.min(group.rect[2] - 24, width), 28];
  }
  function route(graph, merged = true) {
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const routeGroups = graph.groups.filter(group => group.kind !== "connection" && group.kind !== "equipment");
    const domainBottom = graph.backbone ? 0 : Math.max(...graph.groups.filter(group => group.kind === "domain").map(group => group.rect[1] + group.rect[3]));
    const boxes = graph.nodes.flatMap(node => [
      { id: node.id, rect: [node.rect[0] - 5, node.rect[1] - 5, node.rect[2] + 10, node.rect[3] + 10], glyph: true },
      { id: node.id, rect: [node.labelRect[0] - 3, node.labelRect[1] - 2, node.labelRect[2] + 6, node.labelRect[3] + 4] }
    ]);
    const tracks = [];
    const fan = new Map();
    graph.edges.forEach(edge => {
      for (const [hub, peer] of [[edge.target, edge.source], [edge.source, edge.target]]) {
        const key = edge.kind + ":" + hub + ":" + byId.get(peer).group;
        if (!fan.has(key)) fan.set(key, new Set());
        fan.get(key).add(peer);
      }
    });
    graph.edges.forEach((edge, ordinal) => {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      const downlink = !graph.backbone && ["service-switch", "gateway-switch-core"].includes(source.templateId) && /^backbone-switch-/.test(target.templateId);
      const encryptionLink = !graph.backbone && /^backbone-switch-/.test(source.templateId) && target.type === "纵向加密装置";
      const sourceSides = downlink || encryptionLink ? ["S"] : graph.backbone ? ["N", "E", "W"] : ["S", "N", "E", "W"], targetSides = downlink || encryptionLink ? ["N"] : graph.backbone ? ["N", "E", "W"] : ["N", "E", "W", "S"];
      const targetKey = edge.kind + ":" + target.id + ":" + source.group, sourceKey = edge.kind + ":" + source.id + ":" + target.group;
      edge.bus = edge.kind === "physical" && fan.get(targetKey).size > 1 ? targetKey : edge.kind === "physical" && fan.get(sourceKey).size > 1 ? sourceKey : null;
      const hub = edge.bus === targetKey ? target : source;
      const preferredY = downlink ? domainBottom + 28 + ordinal % 4 * 8 : hub.y - NODE_H / 2 - 15 + (merged ? 0 : (ordinal % 5 - 2) * 3);
      const unrelated = tracks.filter(track => ![edge.source, edge.target].includes(track.source) && ![edge.source, edge.target].includes(track.target));
      const segmentAllowed = (a, b) => (!(downlink || encryptionLink) || Math.min(a[1], b[1]) >= source.ports.S[1] - .01) && (!downlink || a[1] !== b[1] || a[1] >= domainBottom + 16) && !unrelated.some(track => sharedLength(a, b, track.a, track.b) > .01);
      const clear = points => points.slice(1).every((b, i) => {
        const a = points[i];
        if (Math.abs(a[0] - b[0]) > .01 && Math.abs(a[1] - b[1]) > .01) return false;
        if (!segmentAllowed(a, b)) return false;
        if (routeGroups.some(group => intersects(a, b, headerBox(group)) || group.id !== source.group && group.id !== target.group && intersects(a, b, group.rect))) return false;
        return boxes.every(box => box.glyph && (box.id === source.id && i === 0 || box.id === target.id && i === points.length - 2) || !intersects(a, b, box.rect));
      });
      let best, bestScore = Infinity;
      const consider = (raw, sourceSide, targetSide) => {
        const points = simplify(raw);
        if (graph.edges.slice(0, ordinal).some(previous => (previous.source === edge.source && previous.target === edge.target || previous.source === edge.target && previous.target === edge.source) && JSON.stringify(previous.points) === JSON.stringify(points))) return;
        const first = points[1], last = points.at(-2), a = points[0], b = points.at(-1);
        if (!first || !last || (first[0] - a[0]) * offset[sourceSide][0] + (first[1] - a[1]) * offset[sourceSide][1] <= 0 || (last[0] - b[0]) * offset[targetSide][0] + (last[1] - b[1]) * offset[targetSide][1] <= 0) return;
        if (!clear(points)) return;
        let score = (points.length - 2) * 22;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i], length = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
          score += length;
          for (const track of tracks) {
            const shared = sharedLength(a, b, track.a, track.b);
            score += shared * (merged && edge.bus && edge.bus === track.bus ? -.72 : 1.8);
          }
        }
        if (merged && edge.bus && points.some((p, i) => i && p[1] === preferredY && points[i - 1][1] === preferredY)) score -= 30;
        if (score < bestScore) { bestScore = score; best = { points, sourceSide, targetSide }; }
      };
      for (const sourceSide of sourceSides) for (const targetSide of targetSides) {
        const a = source.ports[sourceSide], b = target.ports[targetSide];
        const as = a.map((n, i) => n + offset[sourceSide][i]), bs = b.map((n, i) => n + offset[targetSide][i]);
        const check = middle => consider([a, as, ...middle, bs, b], sourceSide, targetSide);
        if (as[0] === bs[0] || as[1] === bs[1]) check([]);
        check([[as[0], bs[1]]]); check([[bs[0], as[1]]]);
        const ys = new Set([preferredY, (as[1] + bs[1]) / 2]), xs = new Set([(as[0] + bs[0]) / 2]);
        boxes.forEach(box => { xs.add(box.rect[0] - 9); xs.add(box.rect[0] + box.rect[2] + 9); ys.add(box.rect[1] - 9); ys.add(box.rect[1] + box.rect[3] + 9); });
        routeGroups.forEach(group => { xs.add(group.rect[0] - 16); xs.add(group.rect[0] + group.rect[2] + 16); ys.add(group.rect[1] - 16); ys.add(group.rect[1] + group.rect[3] + 16); });
        unrelated.forEach(track => { if (track.a[0] === track.b[0]) { xs.add(track.a[0] - 6); xs.add(track.a[0] + 6); } else { ys.add(track.a[1] - 6); ys.add(track.a[1] + 6); } });
        for (const y of ys) check([[as[0], y], [bs[0], y]]);
        for (const x of xs) check([[x, as[1]], [x, bs[1]]]);
      }
      if (!best) {
        // Sparse orthogonal visibility search handles manual positions that need > 3 bends.
        const blocked = boxes.concat(routeGroups.map(group => ({ rect: group.id !== source.group && group.id !== target.group ? group.rect : headerBox(group) })));
        best = search(source, target, blocked, graph, clear, segmentAllowed, unrelated, sourceSides, targetSides, preferredY);
      }
      if (!best) throw new Error("当前位置无法生成清晰连线：" + source.name + " → " + target.name);
      Object.assign(edge, best);
      edge.points.slice(1).forEach((b, i) => tracks.push({ a: edge.points[i], b, bus: edge.bus, source: edge.source, target: edge.target }));
    });
    graph.merged = merged;
    return graph;
  }
  function search(source, target, boxes, graph, clear, segmentAllowed, tracks, sourceSides, targetSides, preferredY) {
    const allX = [0, graph.width], allY = [0, graph.height, preferredY];
    boxes.forEach(box => { allX.push(box.rect[0] - 9, box.rect[0] + box.rect[2] + 9); allY.push(box.rect[1] - 9, box.rect[1] + box.rect[3] + 9); });
    tracks.forEach(track => { if (track.a[0] === track.b[0]) allX.push(track.a[0] - 6, track.a[0] + 6); else allY.push(track.a[1] - 6, track.a[1] + 6); });
    for (const sourceSide of sourceSides) for (const targetSide of targetSides) {
      const a = source.ports[sourceSide], b = target.ports[targetSide], as = a.map((n, i) => n + offset[sourceSide][i]), bs = b.map((n, i) => n + offset[targetSide][i]);
      const xs = [...new Set([...allX, as[0], bs[0]])].sort((a, b) => a - b), ys = [...new Set([...allY, as[1], bs[1]])].sort((a, b) => a - b);
      const start = [xs.indexOf(as[0]), ys.indexOf(as[1])], end = [xs.indexOf(bs[0]), ys.indexOf(bs[1])];
      const queue = [{ x: start[0], y: start[1], cost: 0, score: 0, path: [as], dir: -1 }], visited = new Map();
      let limit = 0;
      while (queue.length && limit++ < 14000) {
        queue.sort((a, b) => b.score - a.score); const current = queue.pop();
        if (current.x === end[0] && current.y === end[1]) {
          const points = simplify([a, ...current.path, b]);
          if (clear(points)) return { points, sourceSide, targetSide };
          break;
        }
        for (const [dx, dy, dir] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) {
          const x = current.x + dx, y = current.y + dy;
          if (x < 0 || y < 0 || x >= xs.length || y >= ys.length) continue;
          const p = [xs[current.x], ys[current.y]], q = [xs[x], ys[y]];
          if (!segmentAllowed(p, q) || boxes.some(box => intersects(p, q, box.rect))) continue;
          const cost = current.cost + Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + (current.dir !== -1 && current.dir !== dir ? 22 : 0), key = x + ":" + y + ":" + dir;
          if (visited.has(key) && visited.get(key) <= cost) continue;
          visited.set(key, cost); queue.push({ x, y, cost, dir, score: cost + Math.abs(q[0] - bs[0]) + Math.abs(q[1] - bs[1]), path: current.path.concat([q]) });
        }
      }
    }
    return null;
  }
  function move(graph, id, x, y, merged) {
    if (!validPosition(graph, id, x, y)) return null;
    const next = copy(graph); place(next.nodes.find(node => node.id === id), x, y);
    try { return route(next, merged); } catch (_) { return null; }
  }
  window.NetworkTopologyLayout = Object.freeze({ makeModel, input, layout, route, move, validPosition, occupied, intersects, wrap });
}());
