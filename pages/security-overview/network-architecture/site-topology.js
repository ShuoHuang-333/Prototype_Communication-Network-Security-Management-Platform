/* Site topology: ELK layout and one SVG coordinate system for visible glyphs, labels and edges.
 * HTML buttons are interaction targets only; they never stretch or position the device images.
 */
(function () {
  "use strict";
  const inventory = window.PlatformSiteInventory;
  const engine = window.SiteTopologyLayout;
  const iconGeometry = window.SiteTopologyIconGeometry;
  const storageKey = "communication-site-topology-layout-v2";
  const WIDTH = 1672, HEIGHT = 941;
  let editing = false, currentSite = null, currentGraph = null, revision = 0;
  let changed = null, saveFailure = false, positions = {};
  try { positions = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch (_) { /* Current-page layout remains available. */ }
  if (!positions || typeof positions !== "object" || Array.isArray(positions)) positions = {};
  function escape(value) { return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]); }
  function options(site) { return { positions: positions[site.id] || {}, iconGeometry }; }
  function geometry(site) { return engine.get(site, options(site)); }
  function applyRect(element, rect) {
    ["left", "top", "width", "height"].forEach((key, index) => { element.style[key] = rect[index] / (index % 2 ? HEIGHT : WIDTH) * 100 + "%"; });
  }
  function pathData(points) { return points.map((point, index) => (index ? "L" : "M") + (Array.isArray(point) ? point.join(" ") : point.x + " " + point.y)).join(" "); }
  function labelLines(name, width) {
    const units = text => Array.from(text).reduce((sum, char) => sum + (/[\u2e80-\uffff]/.test(char) ? 14 : 8), 0);
    if (units(name) <= width) return [name];
    const suffix = /^(.*?)(服务器|防火墙)$/.exec(name);
    if (suffix && units(suffix[1]) <= width && units(suffix[2]) <= width) return [suffix[1], suffix[2]];
    const lines = []; let line = "";
    for (const char of name) { if (line && units(line + char) > width) { lines.push(line.trim()); line = ""; } line += char; }
    if (line) lines.push(line.trim());
    return lines;
  }
  function point(value) { return Array.isArray(value) ? { x: value[0], y: value[1] } : value; }
  function assetId(site, id) { return site.id + "-asset-" + id; }
  function drawLabel(node) {
    const rect = node.labelRect, lines = node.labelLines || labelLines(node.name, rect[2] - 4);
    const lineHeight = 18, top = rect[1] + (rect[3] - lines.length * lineHeight) / 2;
    return '<g class="site-topology-label" aria-hidden="true"><rect x="' + rect[0] + '" y="' + top + '" width="' + rect[2] + '" height="' + lines.length * lineHeight + '"/><text x="' + (rect[0] + rect[2] / 2) + '" y="' + (top + 14) + '">' + lines.map((line, index) => '<tspan x="' + (rect[0] + rect[2] / 2) + '" dy="' + (index ? lineHeight : 0) + '">' + escape(line) + '</tspan>').join("") + '</text></g>';
  }
  function drawNode(site, node) {
    const rect = node.glyphRect, suffix = node.symbol.replace("city-icon-", "");
    const file = iconGeometry.icons[suffix].file;
    return '<g class="site-topology-device" data-site-node-visual="' + escape(assetId(site, node.id)) + '"><image data-site-glyph="' + escape(node.id) + '" href="assets/topology-icons/' + escape(file.split('/').at(-1)) + '" x="' + rect[0] + '" y="' + rect[1] + '" width="' + rect[2] + '" height="' + rect[3] + '" preserveAspectRatio="xMidYMid meet"/>' + drawLabel(node) + '</g>';
  }
  function missingItems(graph) { return graph.missing || graph.missingNodes || graph.nodes.filter(node => node.missing); }
  function drawMissing(node) {
    const rect = node.rect, lines = node.labelLines || labelLines(node.name, rect[2] - 8), x = rect[0] + rect[2] / 2;
    return '<g class="site-topology-missing" data-missing-template="' + escape(node.templateId || node.id.replace(/^missing-/, "")) + '"><rect x="' + rect[0] + '" y="' + rect[1] + '" width="' + rect[2] + '" height="' + rect[3] + '" rx="4"/><text x="' + x + '" y="' + (rect[1] + 20) + '">!</text><text x="' + x + '" y="' + (rect[1] + rect[3] / 2 - (lines.length - 1) * 9 + 4) + '">' + lines.map((line, index) => '<tspan x="' + x + '" dy="' + (index ? 18 : 0) + '">' + escape(line) + '</tspan>').join("") + '</text><text x="' + x + '" y="' + (rect[1] + rect[3] - 8) + '">未识别</text></g>';
  }
  function paint(site, graph) {
    currentGraph = graph;
    const layer = document.querySelector("[data-site-topology-layer]");
    if (!layer) return graph;
    const byId = new Map(graph.nodes.map(node => [node.id, node]));
    const edges = graph.edges.map(edge => {
      const path = pathData(edge.points), first = point(edge.points[0]), last = point(edge.points.at(-1));
      return '<g class="site-topology-edge is-' + escape(edge.kind) + '" data-site-link-id="' + escape(edge.id) + '" data-source-id="' + escape(assetId(site, edge.source)) + '" data-target-id="' + escape(assetId(site, edge.target)) + '"><title>' + escape((edge.kind === "monitor" ? "旁路监测：" : "连接：") + byId.get(edge.source).name + " → " + byId.get(edge.target).name) + '</title><path class="site-topology-edge__casing" d="' + path + '"/><path d="' + path + '"/><circle cx="' + first.x + '" cy="' + first.y + '" r="2.2"/><circle cx="' + last.x + '" cy="' + last.y + '" r="2.2"/></g>';
    }).join("");
    layer.setAttribute("aria-label", graph.domains.length + "个安全域资产连接拓扑");
    layer.innerHTML = '<svg viewBox="0 0 1672 941" aria-label="' + graph.domains.length + '域分层网络拓扑"><g class="site-topology-boundary"><path d="M 624 832 H 1116"/><text x="902" y="850">广域网加密边界</text></g>' + edges + graph.nodes.filter(node => !node.missing).map(node => drawNode(site, node)).join("") + missingItems(graph).map(drawMissing).join("") + '<g class="site-topology-legend"><path d="M 28 890 H 64"/><text x="74" y="895">网络连接</text><path class="is-monitor" d="M 28 916 H 64"/><text x="74" y="921">旁路监测</text></g></svg>';
    layer.hidden = false;
    (graph.domains || []).forEach(domain => {
      const element = document.querySelector('[data-topology-domain="' + (domain.key || domain.id) + '"]');
      if (element) applyRect(element, domain.rect);
    });
    document.querySelectorAll(".site-topology-node").forEach(button => {
      const node = graph.nodes.find(node => assetId(site, node.id) === button.dataset.deviceId);
      if (!node) return;
      applyRect(button, node.rect);
      button.classList.toggle("is-layout-editable", editing && canMove(node));
      const badge = button.querySelector(".topology-asset-alarm-badge");
      if (badge) {
        badge.style.left = (node.glyphRect[0] + node.glyphRect[2] - node.rect[0] - 2) / node.rect[2] * 100 + "%";
        badge.style.top = (node.glyphRect[1] - node.rect[1] - 6) / node.rect[3] * 100 + "%";
      }
    });
    const oldMissing = document.querySelector("[data-topology-encryption-lane]");
    if (oldMissing) { oldMissing.innerHTML = ""; oldMissing.hidden = true; }
    if (changed) changed();
    return graph;
  }
  function draw(site) {
    currentSite = site;
    const ticket = ++revision, opts = options(site);
    paint(site, engine.get(site, opts));
    engine.layout(site, opts).then(graph => {
      if (ticket === revision && currentSite?.id === site.id && document.querySelector(".topology-canvas.is-editable-site")) paint(site, graph);
    }).catch(error => {
      console.error("Site topology layout failed", error);
      const hint = document.querySelector("[data-site-layout-hint]");
      if (hint && ticket === revision) hint.textContent = "布局暂不可用";
    });
    return currentGraph;
  }
  function icon(asset) { return '<span class="site-topology-node__accessible">' + escape(asset.shortName || asset.name) + '</span>'; }
  function canMove(node) { return !!node.domain && !/交换机|防火墙|纵向加密|路由器/.test(node.type) && !node.missing; }
  function overlaps(a, b, gap = 8) { return a[0] < b[0] + b[2] + gap && a[0] + a[2] + gap > b[0] && a[1] < b[1] + b[3] + gap && a[1] + a[3] + gap > b[1]; }
  function validRect(node, rect, graph) {
    const domain = graph.domains.find(item => (item.key || item.id) === node.domain);
    if (!domain || rect[0] < domain.rect[0] + 10 || rect[1] < domain.rect[1] + 52 || rect[0] + rect[2] > domain.rect[0] + domain.rect[2] - 10 || rect[1] + rect[3] > domain.rect[1] + domain.rect[3] - 10) return false;
    return !graph.nodes.concat(missingItems(graph)).some(other => other.id !== node.id && overlaps(rect, other.rect));
  }
  function persist() { try { localStorage.setItem(storageKey, JSON.stringify(positions)); saveFailure = false; } catch (_) { saveFailure = true; } }
  function setEditing(value) {
    editing = value;
    const button = document.querySelector("[data-site-layout-edit]");
    if (button) { button.setAttribute("aria-pressed", String(editing)); button.textContent = editing ? "完成布局" : "调整布局"; }
    const hint = document.querySelector("[data-site-layout-hint]");
    if (hint) hint.textContent = editing ? "拖动域内端设备调整位置，连线随设备更新" : saveFailure ? "布局仅在本页保留，浏览器存储不可用" : "";
    if (currentSite) draw(currentSite);
  }
  function clear() { revision++; currentSite = null; currentGraph = null; editing = false; const button = document.querySelector("[data-site-layout-edit]"); if (button) { button.textContent = "调整布局"; button.setAttribute("aria-pressed", "false"); } const hint = document.querySelector("[data-site-layout-hint]"); if (hint) hint.textContent = ""; const layer = document.querySelector("[data-site-topology-layer]"); if (layer) { layer.innerHTML = ""; layer.hidden = true; } }
  function rectFor(site, id) { const graph = geometry(site); return graph.nodes.concat(missingItems(graph)).find(node => node.id === id || node.templateId === id || node.id === "missing-" + id)?.rect; }
  function bind() {
    const viewport = document.querySelector("[data-topology-viewport]"); let drag;
    document.querySelector("[data-site-layout-edit]").addEventListener("click", () => setEditing(!editing));
    document.querySelector("[data-site-layout-reset]").addEventListener("click", () => { if (!currentSite) return; delete positions[currentSite.id]; persist(); draw(currentSite); });
    viewport.addEventListener("pointerdown", event => {
      const button = event.target.closest(".site-topology-node");
      if (!editing || !button || event.button !== 0 || !currentSite) return;
      const graph = currentGraph || geometry(currentSite), node = graph.nodes.find(item => assetId(currentSite, item.id) === button.dataset.deviceId);
      if (!node || !canMove(node)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const box = document.querySelector("[data-topology-canvas]").getBoundingClientRect();
      drag = { button, node, graph, pointerId: event.pointerId, x: event.clientX, y: event.clientY, rect: node.rect.slice(), scaleX: WIDTH / box.width, scaleY: HEIGHT / box.height };
      button.setPointerCapture(event.pointerId);
    }, true);
    viewport.addEventListener("pointermove", event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const rect = [Math.round((drag.rect[0] + (event.clientX - drag.x) * drag.scaleX) / 4) * 4, Math.round((drag.rect[1] + (event.clientY - drag.y) * drag.scaleY) / 4) * 4, drag.rect[2], drag.rect[3]];
      if (!validRect(drag.node, rect, drag.graph) || !engine.validateMove(currentSite, drag.node.id, rect, options(currentSite))) return;
      positions[currentSite.id] ||= {}; positions[currentSite.id][drag.node.id] = rect;
      draw(currentSite);
    }, true);
    function stop(event) { if (!drag || drag.pointerId !== event.pointerId) return; if (drag.button.hasPointerCapture(event.pointerId)) drag.button.releasePointerCapture(event.pointerId); drag = null; persist(); if (changed) changed(); }
    viewport.addEventListener("pointerup", stop, true); viewport.addEventListener("pointercancel", stop, true);
  }
  window.SiteTopology = Object.freeze({ geometry, draw, icon, bind, applyRect, setEditing, clear, rectFor, isEditing: () => editing, onLayoutChanged: callback => { changed = callback; } });
}());
