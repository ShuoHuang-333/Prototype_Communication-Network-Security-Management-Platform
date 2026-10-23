/* Read-only portrait excerpts of the currently rendered topology scene.
 * This module never lays out nodes, creates links, or changes the main graph.
 */
(function () {
  "use strict";

  let serial = 0;
  const COLORS = {
    primary: "var(--color-primary, #00695C)",
    text: "var(--color-text, #1F2D2D)",
    secondary: "var(--color-text-secondary, #5C6B6B)",
    border: "var(--color-border, #DCE5E4)",
    surface: "var(--color-surface, #FFFFFF)",
    subtle: "var(--color-surface-subtle, #F2F6F6)",
    link: "var(--color-chart-blue, #3B82C4)",
    monitor: "var(--color-chart-purple, #8064A2)",
    error: "var(--color-error, #D64545)"
  };

  function escape(value) {
    return String(value == null ? "" : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }

  function number(value, fallback) {
    const result = Number(value);
    return Number.isFinite(result) ? result : fallback;
  }

  function endpoint(value) {
    return String(typeof value === "object" && value ? value.id || "" : value || "");
  }

  function point(value) {
    const x = number(Array.isArray(value) ? value[0] : value?.x, NaN);
    const y = number(Array.isArray(value) ? value[1] : value?.y, NaN);
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
  }

  function rectangle(value) {
    return Array.isArray(value) && value.length >= 4 && value.slice(0, 4).every(item => Number.isFinite(Number(item)))
      && Number(value[2]) > 0 && Number(value[3]) > 0 ? value.slice(0, 4).map(Number) : null;
  }

  function wrap(value, limit) {
    const lines = [];
    String(value || "").split(/\r?\n/).forEach(part => {
      let line = "", width = 0;
      for (const character of part) {
        const size = /[\u2e80-\uffff]/.test(character) ? 1 : .55;
        if (width + size > limit && line) { lines.push(line.trim()); line = ""; width = 0; }
        line += character; width += size;
      }
      if (line) lines.push(line.trim());
    });
    return lines.length ? lines : ["未命名资产"];
  }

  function normalizeNode(node) {
    const location = point([node.x ?? node.position?.x ?? node.style?.x, node.y ?? node.position?.y ?? node.style?.y]);
    if (!location || node.id == null) return null;
    const box = rectangle(node.rect) || [location[0] - 38, location[1] - 22, 76, 44];
    const name = String(node.name || node.fullName || "未命名资产");
    const lines = wrap(name, 9.5);
    const labelHeight = lines.length * 16 + (node.missing ? 0 : 17);
    return {
      original: node, id: String(node.id), x: location[0], y: location[1], rect: box,
      name, lines, labelY: box[1] + box[3] + 19, labelHeight,
      labelRect: [location[0] - 69, box[1] + box[3] + 5, 138, labelHeight + 8],
      ip: String(node.managementIp || node.networkInfo?.managementIp || "未取得")
    };
  }

  function normalizeScene(scene) {
    const nodes = (Array.isArray(scene?.nodes) ? scene.nodes : []).map(normalizeNode).filter(Boolean);
    const ids = new Set(nodes.map(node => node.id));
    const edges = (Array.isArray(scene?.edges) ? scene.edges : []).map(edge => {
      const source = endpoint(edge.source || edge.sourceId), target = endpoint(edge.target || edge.targetId);
      // Only original routed links are drawn. Missing route geometry is not
      // replaced with a newly inferred straight or orthogonal connection.
      const route = edge.points || edge.routePoints || edge.style?.routePoints;
      const parsed = Array.isArray(route) ? route.map(point) : [];
      const points = parsed.every(Boolean) ? parsed : [];
      return { original: edge, id: String(edge.id || source + ":" + target), source, target, points };
    }).filter(edge => ids.has(edge.source) && ids.has(edge.target));
    return { nodes, edges, groups: Array.isArray(scene?.groups) ? scene.groups : [] };
  }

  function neighborhood(scene, selectedId, options) {
    const byId = new Map(scene.nodes.filter(node => !node.original.missing).map(node => [node.id, node]));
    const selected = byId.get(String(selectedId));
    if (!selected) return null;
    const hops = Math.max(1, Math.min(2, Math.round(number(options.hops, 2))));
    const maxNodes = Math.max(2, Math.min(40, Math.round(number(options.maxNodes, 15))));
    const neighbors = new Map([...byId.keys()].map(id => [id, new Set()]));
    scene.edges.forEach(edge => {
      if (!byId.has(edge.source) || !byId.has(edge.target)) return;
      neighbors.get(edge.source).add(edge.target); neighbors.get(edge.target).add(edge.source);
    });
    const distances = new Map([[selected.id, 0]]);
    let frontier = [selected.id];
    for (let depth = 1; depth <= hops; depth++) {
      const next = [];
      frontier.forEach(id => neighbors.get(id).forEach(neighbor => {
        if (distances.has(neighbor)) return;
        distances.set(neighbor, depth); next.push(neighbor);
      }));
      frontier = next;
    }
    // Rank by hop count, then original spatial distance. This keeps a local
    // excerpt local even when a backbone core connects many distant cities.
    const candidates = [...distances.keys()].filter(id => id !== selected.id).sort((a, b) => {
      const left = byId.get(a), right = byId.get(b);
      return distances.get(a) - distances.get(b)
        || Math.hypot(left.x - selected.x, left.y - selected.y) - Math.hypot(right.x - selected.x, right.y - selected.y)
        || a.localeCompare(b);
    });
    const included = new Set([selected.id]);
    candidates.forEach(id => {
      if (included.size >= maxNodes) return;
      // Keep every included node connected to an already included node;
      // truncation cannot accidentally leave an isolated second-hop asset.
      if ([...neighbors.get(id)].some(neighbor => included.has(neighbor))) included.add(id);
    });
    return {
      selected, hops, distances, total: distances.size,
      nodes: scene.nodes.filter(node => included.has(node.id)),
      edges: scene.edges.filter(edge => included.has(edge.source) && included.has(edge.target))
    };
  }

  function boundsFor(nodes, edges, options) {
    const coordinates = [];
    nodes.forEach(node => {
      [node.rect, node.labelRect].forEach(box => coordinates.push([box[0], box[1]], [box[0] + box[2], box[1] + box[3]]));
      coordinates.push([node.x - 56, node.rect[1] - 32], [node.x + 56, node.rect[1] + node.rect[3] + 6]);
    });
    edges.forEach(edge => coordinates.push(...edge.points));
    const padding = Math.max(12, Math.min(80, number(options.padding, 28)));
    let x = Math.min(...coordinates.map(value => value[0])) - padding;
    let y = Math.min(...coordinates.map(value => value[1])) - padding;
    let width = Math.max(...coordinates.map(value => value[0])) - x + padding;
    let height = Math.max(...coordinates.map(value => value[1])) - y + padding;
    const minimumWidth = Math.max(160, number(options.minWidth, 400));
    const minimumHeight = Math.max(120, number(options.minHeight, 260));
    if (width < minimumWidth) { x -= (minimumWidth - width) / 2; width = minimumWidth; }
    if (height < minimumHeight) { y -= (minimumHeight - height) / 2; height = minimumHeight; }
    return [x, y, width, height];
  }

  function iconFor(node) {
    const geometry = window.SiteTopologyIconGeometry?.icons || {};
    const key = String(node.original.symbol || "city-icon-router").replace(/^city-icon-/, "");
    const meta = geometry[key] || geometry.router;
    const file = String(meta?.file || key + ".svg").split(/[\\/]/).pop();
    // Icon paths are limited to the same local icon directory used by G6.
    const safeFile = /^[a-z0-9-]+\.svg$/i.test(file) ? file : "router.svg";
    const ratio = meta?.viewBox?.[2] && meta?.viewBox?.[3] ? meta.viewBox[2] / meta.viewBox[3] : 1.5;
    const width = Math.min(62, 34 * ratio), height = width / ratio;
    return '<image href="assets/topology-icons/' + escape(safeFile) + '" x="' + (node.x - width / 2) + '" y="' + (node.y - height / 2) + '" width="' + width + '" height="' + height + '" preserveAspectRatio="xMidYMid meet"/>';
  }

  function drawNode(node, selectedId, distances) {
    const selected = node.id === selectedId, missing = !!node.original.missing;
    const box = node.rect, label = node.labelRect;
    const caption = missing ? "缺少" + node.name : node.name + " · " + node.ip;
    const highlight = selected ? '<rect x="' + (box[0] - 9) + '" y="' + (box[1] - 9) + '" width="' + (box[2] + 18) + '" height="' + (box[3] + 18) + '" rx="14" fill="' + COLORS.primary + '" fill-opacity=".1" stroke="' + COLORS.primary + '" stroke-opacity=".25" stroke-width="7"/>' : "";
    const labelBackground = '<rect x="' + label[0] + '" y="' + label[1] + '" width="' + label[2] + '" height="' + label[3] + '" rx="4" fill="' + COLORS.surface + '" fill-opacity=".94"/>';
    const names = node.lines.map((line, index) => '<tspan x="' + node.x + '" y="' + (node.labelY + index * 16) + '">' + escape((missing && index === 0 ? "缺少" : "") + line) + '</tspan>').join("");
    const ip = missing ? "" : '<text x="' + node.x + '" y="' + (node.labelY + node.lines.length * 16) + '" text-anchor="middle" font-size="11" fill="' + COLORS.secondary + '">' + escape(node.ip) + '</text>';
    return '<g class="portrait-topology-preview__node' + (selected ? ' is-current' : '') + '" data-preview-node="' + escape(node.id) + '" data-preview-hop="' + (distances?.get(node.id) ?? "") + '"><title>' + escape(caption) + '</title>' + highlight +
      '<rect x="' + box[0] + '" y="' + box[1] + '" width="' + box[2] + '" height="' + box[3] + '" rx="6" fill="' + (selected ? COLORS.subtle : COLORS.surface) + '" stroke="' + (missing ? COLORS.error : selected ? COLORS.primary : COLORS.border) + '" stroke-width="' + (selected ? 2.4 : 1.2) + '"' + (missing ? ' stroke-dasharray="5 3"' : '') + '/>' +
      (missing ? '<text x="' + node.x + '" y="' + (node.y + 8) + '" text-anchor="middle" font-size="26" fill="' + COLORS.error + '">!</text>' : iconFor(node)) +
      (selected ? '<rect x="' + (node.x - 31) + '" y="' + (box[1] - 32) + '" width="62" height="20" rx="10" fill="' + COLORS.primary + '"/><text x="' + node.x + '" y="' + (box[1] - 18) + '" text-anchor="middle" font-size="11" fill="white">当前资产</text>' : '') +
      labelBackground + '<text text-anchor="middle" font-size="12" font-weight="' + (selected ? 600 : 400) + '" fill="' + (missing ? COLORS.error : COLORS.text) + '">' + names + '</text>' + ip + '</g>';
  }

  function drawEdge(edge, selectedId) {
    if (edge.points.length < 2) return "";
    const focus = edge.source === selectedId || edge.target === selectedId;
    const monitor = edge.original.kind === "monitor";
    const color = focus ? COLORS.primary : monitor ? COLORS.monitor : edge.original.bus ? COLORS.primary : COLORS.link;
    return '<path data-preview-edge="' + escape(edge.id) + '" d="' + edge.points.map((value, index) => (index ? "L" : "M") + value.join(" ")).join(" ") + '" fill="none" stroke="' + color + '" stroke-width="' + (focus ? 2.5 : 1.5) + '" stroke-linejoin="round"' + (monitor ? ' stroke-dasharray="6 5"' : '') + ' opacity="' + (focus ? 1 : .7) + '"/>';
  }

  function drawGroups(groups, nodes, box) {
    const included = new Set(nodes.map(node => node.original.group));
    return groups.filter(group => included.has(group.id) && ["domain", "backbone"].includes(group.kind)).map(group => {
      const rect = rectangle(group.rect);
      if (!rect) return "";
      const x = Math.max(rect[0], box[0] + 8), y = Math.max(rect[1], box[1] + 8);
      const right = Math.min(rect[0] + rect[2], box[0] + box[2] - 8), bottom = Math.min(rect[1] + rect[3], box[1] + box[3] - 8);
      if (right <= x || bottom <= y) return "";
      // Crop the original domain frame. The node positions and connections
      // remain in the source scene's coordinate system.
      return '<g class="portrait-topology-preview__domain"><rect x="' + x + '" y="' + y + '" width="' + (right - x) + '" height="' + (bottom - y) + '" rx="7" fill="' + COLORS.subtle + '" fill-opacity=".45" stroke="' + COLORS.border + '" stroke-dasharray="5 4"/><text x="' + (x + 12) + '" y="' + (y + 20) + '" font-size="12" font-weight="600" fill="' + COLORS.secondary + '">' + escape(group.name) + '</text></g>';
    }).join("");
  }

  function empty(message) {
    return '<div class="portrait-topology-preview is-empty" style="display:grid;place-items:center;height:100%;min-height:160px;color:' + COLORS.secondary + '">' + escape(message || "网络空间图暂不可用") + '</div>';
  }

  function renderScene(scene, excerpt, options) {
    const nodes = excerpt.nodes, edges = excerpt.edges, selectedId = excerpt.selected?.id || "";
    if (!nodes.length) return empty();
    const box = boundsFor(nodes, edges, options), prefix = "portrait-topology-" + (++serial);
    const selectedName = excerpt.selected?.original.fullName || excerpt.selected?.name;
    const scope = selectedId ? (excerpt.total > nodes.length ? excerpt.hops + " 跳内，展示最近 " + nodes.length + " 台资产" : excerpt.hops + " 跳关联范围 · " + nodes.length + " 台资产") : "空间资产 " + nodes.filter(node => !node.original.missing).length + " 台";
    const title = selectedId ? selectedName + "及其关联资产网络拓扑" : "当前空间网络拓扑";
    const content = drawGroups(scene.groups, nodes, box) + edges.map(edge => drawEdge(edge, selectedId)).join("") +
      nodes.filter(node => node.id !== selectedId).map(node => drawNode(node, selectedId, excerpt.distances)).join("") +
      nodes.filter(node => node.id === selectedId).map(node => drawNode(node, selectedId, excerpt.distances)).join("");
    return '<div class="portrait-topology-preview" data-preview-node-count="' + nodes.length + '" data-preview-edge-count="' + edges.filter(edge => edge.points.length > 1).length + '" style="display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;overflow:hidden">' +
      '<svg class="portrait-topology-preview__graph" xmlns="http://www.w3.org/2000/svg" viewBox="' + box.join(" ") + '" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="' + prefix + '-title ' + prefix + '-desc" style="display:block;flex:1;width:100%;height:100%;min-height:0;font-family:Microsoft YaHei,PingFang SC,sans-serif"><title id="' + prefix + '-title">' + escape(title) + '</title><desc id="' + prefix + '-desc">' + escape(scope + "；保留当前拓扑中的节点位置和连接路径。") + '</desc><defs><clipPath id="' + prefix + '-clip"><rect x="' + box[0] + '" y="' + box[1] + '" width="' + box[2] + '" height="' + box[3] + '"/></clipPath></defs><g clip-path="url(#' + prefix + '-clip)">' + content + '</g></svg>' +
      '<div class="portrait-topology-preview__legend" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 12px;border-top:1px solid ' + COLORS.border + ';font-size:12px;line-height:20px;color:' + COLORS.secondary + '"><span>' + escape(scope) + '</span>' + (selectedId ? '<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><i style="display:inline-block;width:9px;height:9px;border:2px solid ' + COLORS.primary + ';border-radius:50%;background:' + COLORS.subtle + '"></i>当前资产高亮</span>' : '<span>连接 ' + edges.filter(edge => edge.points.length > 1).length + ' 条</span>') + '</div></div>';
  }

  function render(scene, selectedId, options) {
    options = options && typeof options === "object" ? options : {};
    const normalized = normalizeScene(scene);
    const excerpt = neighborhood(normalized, selectedId, options);
    return excerpt ? renderScene(normalized, excerpt, options) : empty("当前资产网络空间图暂不可用");
  }

  function renderSpace(scene, options) {
    options = options && typeof options === "object" ? options : {};
    const normalized = normalizeScene(scene);
    return renderScene(normalized, { nodes: normalized.nodes, edges: normalized.edges }, options);
  }

  window.PortraitTopologyPreview = Object.freeze({ render, renderSpace });
}());
