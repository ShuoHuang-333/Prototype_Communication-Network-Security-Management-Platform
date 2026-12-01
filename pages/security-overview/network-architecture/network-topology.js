/* G6 is the visible renderer and owns pointer dragging, panning and zooming.
 * DOM asset buttons are keyboard/context-menu bridges, synchronized to G6's view.
 */
(function () {
  "use strict";
  const engine = window.NetworkTopologyLayout, storageKey = "communication-network-layout-g6-v5", names = false, merged = true;
  const ASSET_LOCATION_DURATION = 5000;
  let graph = null, scene = null, model = null, site = null, ticket = 0, bridge = {}, selected = "", selectedDomain = "", dragFrame = 0, draggingId = "", dragRejected = false, lastDrag = 0;
  let positions = {}, storageAvailable = true, hidden = new Set(), highlightManual = false, selectedLink = "";
  let assetButtons = new Map(), alarmButtons = new Map(), alarmCounts = new Map();
  let assetLocationTimer = 0;
  try { const value = JSON.parse(localStorage.getItem(storageKey) || "{}"); if (value && typeof value === "object" && !Array.isArray(value)) positions = value; } catch (_) { storageAvailable = false; }
  const $ = selector => document.querySelector(selector);
  const copy = value => JSON.parse(JSON.stringify(value));
  function color(token) { return getComputedStyle(document.documentElement).getPropertyValue(token).trim(); }
  function palette() { return { primary: color("--color-primary"), surface: color("--color-surface"), border: color("--color-border"), text: color("--color-text"), secondary: color("--color-text-secondary"), link: color("--color-chart-blue"), monitor: color("--color-chart-purple"), error: color("--color-error"), subtle: color("--color-surface-subtle") }; }
  function status(text, state = "ready") { const host = $("[data-network-status]"); host.textContent = text; host.dataset.state = state; host.hidden = !text; $("[data-network-graph]").setAttribute("aria-busy", String(state === "loading")); }
  function persist() {
    if (!scene || !site) return;
    positions[site.id] = Object.fromEntries(scene.nodes.filter(node => !node.missing).map(node => [node.id, { x: node.x, y: node.y }]));
    try { localStorage.setItem(storageKey, JSON.stringify(positions)); storageAvailable = true; } catch (_) { storageAvailable = false; }
  }
  function nodeView(node, colors) {
    const key = node.symbol.replace("city-icon-", ""), icon = window.SiteTopologyIconGeometry.icons[key];
    const ratio = icon.viewBox[2] / icon.viewBox[3], width = Math.min(62, 34 * ratio), height = width / ratio;
    const confirmation = node.routerRole && (scene?.backbone || scene?.province)
      ? !!assetButton(node.id)?.classList.contains("is-node-confirmed") : null;
    const badges = confirmation !== null ? [{ text: confirmation ? "✓" : "待", placement: node.alarmCount ? "top-left" : "top-right", fill: confirmation ? colors.surface : colors.secondary, backgroundFill: confirmation ? colors.primary : colors.subtle }] : [];
    return {
      id: node.id, ...(scene.groups.some(group => group.id === node.group && ["domain", "backbone"].includes(group.kind)) ? { combo: "group-" + node.group } : {}), data: { templateId: node.templateId, name: node.name, group: node.group, missing: node.missing },
      style: {
        x: node.x, y: node.y, size: [node.rect[2], node.rect[3]], radius: 5,
        fill: node.alarmCount ? colors.error : colors.surface, fillOpacity: node.alarmCount ? .08 : 1,
        stroke: node.missing || node.alarmCount ? colors.error : colors.border, strokeOpacity: node.alarmCount ? .35 : 1, lineWidth: 1.2,
        lineDash: node.missing ? [5, 3] : [],
        iconSrc: node.missing ? "" : "assets/topology-icons/" + icon.file.split("/").at(-1),
        iconText: node.missing ? "!" : "", iconFill: colors.error, iconFontSize: 24, iconWidth: node.missing ? 32 : width, iconHeight: node.missing ? 32 : height,
        label: !!node.missing, labelText: node.warningLabel, labelFill: colors.error,
        labelPlacement: "bottom", labelOffsetX: 0, labelOffsetY: 6,
        labelFontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif', labelFontSize: 14, labelLineHeight: 18,
        labelTextAlign: "center", labelTextBaseline: "top", labelWordWrap: false,
        badges,
        badgeFill: colors.surface, badgeFontSize: scene.province ? 15 : 11, badgeBackgroundFill: colors.error,
        ports: Object.entries(node.ports).map(([key, point]) => ({ key, placement: [(point[0] - node.rect[0]) / node.rect[2], (point[1] - node.rect[1]) / node.rect[3]], r: 0 })),
        cursor: node.missing ? "default" : "grab", zIndex: 3
      }
    };
  }
  function edgeView(edge, colors) {
    const confirmed = edge.id.startsWith("backbone-link-") && !!$('[data-backbone-link-id="' + edge.id + '"].is-link-confirmed');
    return { id: edge.id, source: edge.source, target: edge.target, type: "network-orthogonal", data: { originalConnection: true, kind: edge.kind, bus: edge.bus, confirmed }, style: {
      routePoints: edge.points, controlPoints: edge.points.slice(1, -1), sourcePort: edge.sourceSide, targetPort: edge.targetSide,
      stroke: confirmed ? colors.primary : edge.kind === "monitor" ? colors.monitor : merged && edge.bus ? colors.primary : colors.link,
      lineWidth: highlightManual ? 2.7 : merged && edge.bus ? 1.9 : 1.35,
      lineDash: [], radius: 0, opacity: 1, zIndex: 1
    } };
  }
  function comboView(group, colors) {
    const framed = group.kind === "domain";
    const showLabel = group.kind !== "site";
    return { id: "group-" + group.id, type: "network-group", data: { name: group.name, tier: group.tier, groupId: group.id }, style: {
      x: group.rect[0] + group.rect[2] / 2, y: group.rect[1] + group.rect[3] / 2, size: group.rect.slice(2),
      fixedBox: group.rect, fill: framed ? colors.surface : "transparent", stroke: framed ? colors.border : "transparent", lineWidth: framed ? 1 : 0, radius: framed ? 7 : 0,
      label: showLabel, labelText: showLabel ? group.name : "",
      labelFill: colors.primary, labelFontSize: framed || group.id === "core" ? 16 : 14,
      labelFontWeight: 600, labelPlacement: "top-left",
      labelOffsetX: 16, labelOffsetY: 18, labelTextAlign: "left", labelTextBaseline: "top",
      labelFontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif', labelWordWrap: false, zIndex: 0
    } };
  }
  function register() {
    if (!window.G6 || register.done) return;
    class OrthogonalEdge extends window.G6.Polyline {
      getKeyPath(attributes) { return (attributes.routePoints || []).map((point, i) => [i ? "L" : "M", point[0], point[1]]); }
    }
    class FixedGroup extends window.G6.RectCombo {
      getKeySize(attributes) { return attributes.fixedBox.slice(2); }
      getContentBBox(attributes) {
        // RectCombo measures child labels by default; fixed frames instead use the
        // explicit ELK group rectangle. Node moves cannot silently change ownership.
        const [x, y, width, height] = attributes.fixedBox;
        return { min: [x, y, 0], max: [x + width, y + height, 0], center: [x + width / 2, y + height / 2, 0], halfExtents: [width / 2, height / 2, 0] };
      }
    }
    function cssScale(context) {
      const container = context.canvas.getContainer(), bounds = container.getBoundingClientRect();
      return [bounds.width / container.clientWidth || 1, bounds.height / container.clientHeight || 1];
    }
    class ScaledDragElement extends window.G6.DragElement {
      getDelta(event) { const delta = super.getDelta(event), scale = cssScale(this.context); return [delta[0] / scale[0], delta[1] / scale[1]]; }
    }
    class ScaledDragCanvas extends window.G6.DragCanvas {
      translate(offset, animation) { const scale = cssScale(this.context); return super.translate([offset[0] / scale[0], offset[1] / scale[1]], animation); }
    }
    window.G6.register(window.G6.ExtensionCategory.EDGE, "network-orthogonal", OrthogonalEdge);
    window.G6.register(window.G6.ExtensionCategory.COMBO, "network-group", FixedGroup);
    window.G6.register(window.G6.ExtensionCategory.BEHAVIOR, "network-drag-element", ScaledDragElement);
    window.G6.register(window.G6.ExtensionCategory.BEHAVIOR, "network-drag-canvas", ScaledDragCanvas);
    register.done = true;
  }
  function assetButton(id) { return assetButtons.get(id); }
  let tooltip, tooltipAsset = "";
  function hideTooltip() {
    if (tooltip) tooltip.hidden = true;
    if (tooltipAsset) assetButton(tooltipAsset)?.removeAttribute("aria-describedby");
    tooltipAsset = "";
  }
  function showTooltip(id) {
    hideTooltip();
    const node = scene?.nodes.find(item => item.id === id);
    if (!tooltip || !graph?.rendered || !node || hidden.has(id) || draggingId) return;
    tooltip.querySelector("[data-network-tooltip-name]").textContent = (node.missing ? "缺失 · " : "") + (node.fullName || node.name);
    tooltip.querySelector("[data-network-tooltip-ip]").textContent = node.managementIp || "未取得";
    tooltip.hidden = false;
    tooltipAsset = id;
    assetButton(id)?.setAttribute("aria-describedby", tooltip.id);
    const container = $("[data-network-graph]"), bounds = container.getBoundingClientRect();
    const point = graph.getViewportByCanvas([node.x, node.y]);
    const sx = bounds.width / container.clientWidth, sy = bounds.height / container.clientHeight;
    const x = bounds.left + point[0] * sx, y = bounds.top + point[1] * sy;
    const box = tooltip.getBoundingClientRect(), margin = 8;
    const left = Math.max(margin, Math.min(x - box.width / 2, window.innerWidth - box.width - margin));
    const above = y - node.rect[3] / 2 * graph.getZoom() * sy - box.height - margin;
    const top = above >= margin ? above : y + node.rect[3] / 2 * graph.getZoom() * sy + margin;
    tooltip.style.left = left + "px";
    tooltip.style.top = Math.max(margin, Math.min(top, window.innerHeight - box.height - margin)) + "px";
  }
  function eventPoint(event) { const e = event.originalEvent || event; return { clientX: e.clientX ?? event.client?.x ?? 0, clientY: e.clientY ?? event.client?.y ?? 0, preventDefault() { e.preventDefault?.(); } }; }
  function sync() {
    if (!graph || !scene || graph.destroyed || !graph.rendered) return;
    const zoom = graph.getZoom();
    $("[data-topology-asset-layer]").style.setProperty("--network-view-scale", zoom);
    $("[data-topology-scale]").textContent = Math.round(zoom * 100) + "%";
    scene.nodes.filter(node => !node.missing).forEach(node => {
      const button = assetButton(node.id); if (!button) return;
      const [x, y] = graph.getViewportByCanvas([node.x, node.y]);
      button.style.left = x - 44 * zoom + "px"; button.style.top = y - 26 * zoom + "px";
      button.style.width = 88 * zoom + "px"; button.style.height = 52 * zoom + "px";
      button.classList.add("network-keyboard-node");
      button.removeAttribute("title");
      const badge = alarmButtons.get(node.id);
      if (badge) {
        const point = graph.getViewportByCanvas([node.rect[0] + node.rect[2], node.rect[1]]);
        const badgeScale = scene.province ? Math.max(zoom, Math.min(.92, zoom * 1.7)) : zoom;
        badge.style.left = point[0] + "px";
        badge.style.top = point[1] + "px";
        badge.style.transform = "translate(-50%, -50%) scale(" + badgeScale + ")";
        badge.hidden = hidden.has(node.id);
      }
    });
    bridge.positions?.(scene);
    $("[data-network-graph]").dataset.nodeCount = String(scene.nodes.filter(node => !node.missing).length);
    $("[data-network-graph]").dataset.edgeCount = String(scene.edges.length);
  }
  async function refreshStates() {
    if (!graph || !scene || !graph.rendered) return;
    const states = {};
    const link = scene.edges.find(edge => edge.id === selectedLink);
    scene.nodes.forEach(node => { states[node.id] = [selected, link?.source, link?.target].includes(node.id) ? ["selected"] : []; });
    scene.groups.filter(group => group.kind === "domain").forEach(group => {
      states["group-" + group.id] = selectedDomain === group.id ? ["active"] : [];
    });
    scene.edges.forEach(edge => {
      states[edge.id] = edge === link || selected && (edge.source === selected || edge.target === selected) ? ["selected"] : [];
    });
    await graph.setElementState(states, false);
  }
  async function fit() {
    if (!graph?.rendered || !scene) return;
    const current = graph;
    await current.fitView({ when: "always", direction: "both" }, false);
    if (current !== graph || current.destroyed) return;
    sync();
  }
  async function waitForPicking(current, revision) {
    const canvasDocument = current.getCanvas().getLayer("main").document, deadline = performance.now() + 3000;
    while (current === graph && revision === ticket && !current.destroyed) {
      const ready = scene.nodes.filter(node => !hidden.has(node.id)).every(node => {
        let target = canvasDocument.elementFromPointSync(node.x, node.y);
        while (target && target !== canvasDocument) {
          if (target.id === node.id) return true;
          target = target.parentElement;
        }
        return false;
      });
      if (ready) return;
      if (performance.now() > deadline) throw new Error("拓扑交互暂不可用，请刷新后重试");
      // G builds its first spatial index in an idle callback, after render().
      // Wait for actual node picking, rather than declaring readiness early.
      await new Promise(resolve => window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 100 }) : requestAnimationFrame(resolve));
    }
  }
  function flushDrag() {
    if (!graph || !scene || !draggingId) return;
    if (dragFrame) { cancelAnimationFrame(dragFrame); dragFrame = 0; }
    const node = graph.getNodeData(draggingId), old = scene.nodes.find(item => item.id === draggingId);
    if (!node || !old) return;
    const x = Math.round(node.style.x / 2) * 2, y = Math.round(node.style.y / 2) * 2;
    if (x === old.x && y === old.y) return;
    const next = engine.move(scene, draggingId, x, y, merged);
    dragRejected = !next;
    if (next) scene = next;
    const valid = scene.nodes.find(item => item.id === draggingId);
    graph.updateNodeData([{ id: draggingId, style: { x: valid.x, y: valid.y } }]);
    graph.updateEdgeData(scene.edges.map(edge => edgeView(edge, palette())));
    graph.draw().then(sync).catch(error => status(error.message, "error"));
  }
  function clearAssetLocation() {
    if (!assetLocationTimer) return;
    window.clearTimeout(assetLocationTimer);
    assetLocationTimer = 0;
    for (const button of assetButtons.values()) button.classList.remove("is-located");
  }
  function revealLocatedAssets(buttons) {
    const viewport = buttons[0].closest(".prototype-viewport");
    if (!viewport) return;
    const viewportBounds = viewport.getBoundingClientRect();
    const assetBounds = buttons.map(button => button.getBoundingClientRect());
    const margin = 8;
    function scrollDelta(start, end, extent) {
      if (end - start > extent) return (start + end - extent) / 2;
      return Math.min(start, 0) + Math.max(end - extent, 0);
    }
    viewport.scrollBy({
      left: scrollDelta(
        Math.min(...assetBounds.map(rect => rect.left)) - viewportBounds.left - margin,
        Math.max(...assetBounds.map(rect => rect.right)) - viewportBounds.left + margin,
        viewport.clientWidth
      ),
      top: scrollDelta(
        Math.min(...assetBounds.map(rect => rect.top)) - viewportBounds.top - margin,
        Math.max(...assetBounds.map(rect => rect.bottom)) - viewportBounds.top + margin,
        viewport.clientHeight
      ),
      behavior: "auto"
    });
  }
  function showAssetLocation(ids) {
    clearAssetLocation();
    const buttons = ids.map(assetButton).filter(Boolean);
    if (!buttons.length) return;
    for (const button of buttons) {
      const { size, radius } = graph.getNodeData(button.dataset.deviceId).style;
      button.style.setProperty("--asset-outline-width", size[0] + "px");
      button.style.setProperty("--asset-outline-height", size[1] + "px");
      button.style.setProperty("--asset-outline-radius", radius + "px");
      button.classList.add("is-located");
    }
    revealLocatedAssets(buttons);
    assetLocationTimer = window.setTimeout(clearAssetLocation, ASSET_LOCATION_DURATION);
  }
  function destroy() {
    clearAssetLocation();
    hideTooltip();
    if (dragFrame) cancelAnimationFrame(dragFrame);
    dragFrame = 0; draggingId = "";
    if (graph) { graph.destroy(); graph = null; }
  }
  async function draw(topology, assets, links, highlightAssetIds = []) {
    const revision = ++ticket; site = topology; selected = ""; selectedLink = ""; selectedDomain = ""; hidden = new Set(); lastDrag = 0;
    model = engine.makeModel(topology, assets, links); scene = null;
    destroy();
    assetButtons = new Map(Array.from(document.querySelectorAll("[data-topology-asset-layer] [data-device-id]"), button => [button.dataset.deviceId, button]));
    alarmCounts = new Map(assets.map(asset => [asset.id, asset.alarmCount]));
    indexAlarmButtons();
    $("[data-network-graph]").dataset.state = "loading";
    status("正在整理网络拓扑…", "loading"); setBusy(true);
    try {
      register();
      if (!window.G6) throw new Error("拓扑显示暂不可用，请刷新后重试");
      const calculated = await engine.layout(model, positions[topology.id] || {}, merged);
      if (revision !== ticket) return;
      scene = calculated;
      scene.nodes.forEach(node => { node.alarmCount = alarmCounts.get(node.id) || 0; });
      const colors = palette(), container = $("[data-network-graph]");
      const stats = container.parentElement.querySelector(".topology-asset-stats");
      // Keep the fitted graph clear of the floating cards while leaving the full canvas available for panning.
      const leftPadding = stats ? stats.offsetLeft + stats.offsetWidth + 16 : 40;
      const visibleGroups = scene.shanghai ? [] : scene.groups;
      graph = new window.G6.Graph({
        container, width: container.clientWidth, height: container.clientHeight, padding: [28, 40, 38, leftPadding], autoResize: false,
        animation: false, zoomRange: [.2, 3], background: colors.surface,
        data: { nodes: scene.nodes.map(node => nodeView(node, colors)), edges: scene.edges.map(edge => edgeView(edge, colors)), combos: visibleGroups.filter(group => ["domain", "backbone", "site"].includes(group.kind)).map(group => comboView(group, colors)) },
        node: { type: "rect", state: { selected: { stroke: colors.primary, strokeOpacity: 1, lineWidth: 2.5, halo: true, haloStroke: colors.primary, haloLineWidth: 5, haloStrokeOpacity: .12 } } },
        combo: { type: "network-group", state: { active: { stroke: colors.primary, lineWidth: 1.8, halo: false } } },
        edge: { type: "network-orthogonal", state: { selected: { stroke: colors.primary, lineWidth: 3, halo: false, zIndex: 2 } } },
        behaviors: ["network-drag-canvas", { type: "zoom-canvas", animation: false, sensitivity: .7 }, {
          type: "network-drag-element", animation: false, dropEffect: "none", enable: event => scene.nodes.some(node => node.id === event.target.id && !node.missing),
          onFinish: () => { flushDrag(); lastDrag = Date.now(); draggingId = ""; persist(); status(dragRejected ? "该位置不可放置，请避开其他设备并保持在所属区域内" : storageAvailable ? "布局已保存在当前浏览器" : "浏览器存储不可用，布局仅在本页保留"); }
        }]
      });
      graph.on("node:pointerenter", event => showTooltip(event.target.id));
      graph.on("node:pointermove", event => { if (tooltipAsset !== event.target.id) showTooltip(event.target.id); });
      graph.on("node:pointerleave", hideTooltip);
      graph.on("node:click", event => { if (Date.now() - lastDrag < 200 || scene.nodes.find(node => node.id === event.target.id)?.missing) return; select(event.target.id); bridge.select?.(selected); });
      graph.on("node:contextmenu", event => { hideTooltip(); const node = scene.nodes.find(node => node.id === event.target.id); if (!node || node.missing) return; select(node.id); bridge.context?.(node.id, eventPoint(event), assetButton(node.id)); });
      graph.on("node:dragstart", event => { hideTooltip(); draggingId = event.target.id; dragRejected = false; select(draggingId); bridge.select?.(draggingId); });
      graph.on("node:drag", () => { if (!dragFrame) dragFrame = requestAnimationFrame(() => { dragFrame = 0; flushDrag(); }); });
      graph.on("canvas:contextmenu", event => bridge.canvasContext?.(eventPoint(event)));
      graph.on("combo:contextmenu", event => bridge.canvasContext?.(eventPoint(event)));
      graph.on("edge:contextmenu", event => bridge.canvasContext?.(eventPoint(event)));
      graph.on("canvas:pointerdown", () => bridge.dismiss?.());
      graph.on("combo:pointerdown", () => bridge.dismiss?.());
      graph.on("edge:pointerdown", () => bridge.dismiss?.());
      graph.on("aftertransform", () => { hideTooltip(); sync(); }); graph.on("afterdraw", sync);
      await graph.render();
      if (revision !== ticket) return;
      await fit();
      await refreshStates();
      await waitForPicking(graph, revision);
      if (revision !== ticket) return;
      showAssetLocation(highlightAssetIds);
      status("");
      container.dataset.state = "ready";
      bridge.ready?.();
    } catch (error) {
      if (revision !== ticket) return;
      status(error.message || "拓扑暂不可用，请重试", "error"); $("[data-network-graph]").dataset.state = "error";
      console.error("Network topology:", error);
    } finally { if (revision === ticket) setBusy(false); }
  }
  function setBusy(busy) { document.querySelectorAll("[data-network-action]").forEach(button => { button.disabled = busy; }); }
  function select(id) { selected = id; selectedLink = ""; selectedDomain = scene?.nodes.find(node => node.id === id)?.group || selectedDomain; const revision = ticket; refreshStates().catch(error => { if (revision === ticket) status(error.message, "error"); }); }
  async function locate(id, isLink) {
    if (!graph?.rendered) return;
    const current = graph;
    const node = scene.nodes.find(item => item.id === id);
    const edge = scene.edges.find(item => item.id === id);
    const index = edge && Math.floor((edge.points.length - 1) / 2);
    const point = isLink
      ? edge?.points[index].map((value, axis) => (value + edge.points[index + 1][axis]) / 2)
      : node && [node.x, node.y];
    if (!point) return;
    clearAssetLocation();
    selected = isLink ? "" : id;
    selectedLink = isLink ? id : "";
    selectedDomain = isLink ? "" : node.group;
    await refreshStates();
    if (current !== graph || current.destroyed) return;
    const host = $("[data-network-graph]");
    const viewport = $("#prototype-viewport");
    const bounds = host.getBoundingClientRect();
    const visible = viewport.getBoundingClientRect();
    const statsRight = host.parentElement.querySelector(".topology-asset-stats")?.getBoundingClientRect().right || bounds.left;
    const left = Math.max(bounds.left, visible.left);
    const right = Math.min(bounds.right, visible.left + viewport.clientWidth);
    const usableLeft = statsRight < right - 80 ? Math.max(left, statsRight) : left;
    const top = Math.max(bounds.top, visible.top);
    const bottom = Math.min(bounds.bottom, visible.top + viewport.clientHeight);
    const centerX = ((usableLeft + right) / 2 - bounds.left) * host.clientWidth / bounds.width;
    const centerY = ((top + bottom) / 2 - bounds.top) * host.clientHeight / bounds.height;
    const [x, y] = current.getViewportByCanvas(point);
    await current.translateBy([centerX - x, centerY - y], false);
    if (!isLink && current === graph && !current.destroyed) showAssetLocation([id]);
  }
  async function updateLinks(links) {
    if (!graph?.rendered || !scene) throw new Error("拓扑尚未就绪，请稍后重试。");
    const current = graph;
    const previous = current.getData();
    const previousScene = scene;
    const oldIds = new Set(scene.edges.map(edge => edge.id));
    const next = copy(scene);
    const ids = new Set(links.map(link => link.id));
    next.edges = next.edges.filter(edge => ids.has(edge.id));
    const added = links.filter(link => !oldIds.has(link.id));
    next.edges.push(...added.map(link => ({ id: link.id, source: link.sourceId, target: link.targetId, kind: link.kind, label: link.label })));
    if (added.length) engine.route(next, merged);
    current.setData({ ...previous, edges: next.edges.map(edge => edgeView(edge, palette())) });
    try {
      await current.draw();
      if (current !== graph || current.destroyed) throw new Error("拓扑已切换，请重新操作。");
      scene = next;
      await refreshStates();
      sync();
    } catch (error) {
      if (current === graph && !current.destroyed) {
        scene = previousScene;
        current.setData(previous);
        await current.draw();
      }
      throw error;
    }
  }
  function filter(ids, highlight) {
    hideTooltip();
    if (!graph || !scene) return;
    const next = new Set(scene.nodes.filter(node => !node.missing && !ids.has(node.id)).map(node => node.id));
    const changed = next.size !== hidden.size || [...next].some(id => !hidden.has(id));
    if (next.has(selected)) { selected = ""; refreshStates(); }
    if (highlightManual !== highlight) { highlightManual = highlight; graph.updateEdgeData(scene.edges.map(edge => edgeView(edge, palette()))); graph.draw(); }
    if (changed) {
      hidden = next; const visibility = {};
      scene.nodes.forEach(node => { visibility[node.id] = hidden.has(node.id) ? "hidden" : "visible"; });
      scene.edges.forEach(edge => { visibility[edge.id] = hidden.has(edge.source) || hidden.has(edge.target) ? "hidden" : "visible"; });
      graph.setElementVisibility(visibility, false);
    }
    const empty = $("[data-network-empty]"); empty.hidden = ids.size > 0; sync();
  }
  function exportData() {
    if (!scene) return null;
    return { schemaVersion: 1, siteId: site.id, name: site.name, renderer: { name: "AntV G6", version: "5.0.49" }, layout: scene.layoutEngine,
      view: getView(), presentation: { merged, names }, groups: copy(scene.groups),
      nodes: scene.nodes.filter(node => !node.missing).map(node => ({ id: node.id, templateId: node.templateId, name: node.name, type: node.type, domain: node.domain, group: node.group, position: { x: node.x, y: node.y } })),
      missingDevices: scene.nodes.filter(node => node.missing).map(node => ({ templateId: node.templateId, name: node.name, group: node.group, position: { x: node.x, y: node.y } })),
      edges: scene.edges.map(edge => ({ id: edge.id, source: edge.source, target: edge.target, kind: edge.kind, label: edge.label, points: copy(edge.points), bus: edge.bus })) };
  }
  function getView() { return graph?.rendered ? { scale: graph.getZoom(), panX: graph.getPosition()[0], panY: graph.getPosition()[1] } : { scale: 1, panX: 0, panY: 0 }; }
  function indexAlarmButtons() {
    alarmButtons = new Map(Array.from(document.querySelectorAll("[data-topology-asset-alarms]"), button => [button.dataset.topologyAssetAlarms, button]));
  }
  async function updateAlarms(counts) {
    alarmCounts = counts;
    indexAlarmButtons();
    if (!graph?.rendered || !scene) return;
    const changes = scene.nodes.filter(node => node.alarmCount !== (counts.get(node.id) || 0));
    if (!changes.length) return;
    const current = graph, colors = palette();
    for (const node of changes) node.alarmCount = counts.get(node.id) || 0;
    current.updateNodeData(changes.map(node => nodeView(node, colors)));
    try {
      await current.draw();
      if (current === graph) await refreshStates();
    } catch (error) {
      if (current === graph) status(error.message, "error");
    }
  }
  async function confirmations() {
    if (!graph?.rendered || !scene) return;
    const colors = palette();
    graph.updateNodeData(scene.nodes.filter(node => node.domain === "backbone").map(node => nodeView(node, colors)));
    graph.updateEdgeData(scene.edges.filter(edge => edge.id.startsWith("backbone-link-")).map(edge => edgeView(edge, colors)));
    await graph.draw(); await refreshStates();
  }
  async function setView(view) { if (!graph?.rendered) return; await graph.zoomTo(view.scale, false); await graph.translateTo([view.panX, view.panY], false); sync(); }
  function bind() {
    tooltip = document.createElement("div");
    tooltip.className = "network-asset-tooltip";
    tooltip.id = "network-asset-tooltip";
    tooltip.dataset.networkTooltip = "";
    tooltip.setAttribute("role", "tooltip");
    tooltip.hidden = true;
    tooltip.innerHTML = '<div class="network-asset-tooltip__name" data-network-tooltip-name></div><div class="network-asset-tooltip__ip"><span>管理 IP</span><strong data-network-tooltip-ip></strong></div>';
    document.body.appendChild(tooltip);
    const container = $("[data-network-graph]");
    container.addEventListener("contextmenu", event => event.preventDefault());
    container.addEventListener("pointerleave", hideTooltip);
    document.addEventListener("pointerdown", hideTooltip, true);
    document.addEventListener("scroll", hideTooltip, true);
    document.addEventListener("keydown", event => { if (event.key === "Escape") hideTooltip(); });
    document.addEventListener("focusin", event => {
      const button = event.target.closest?.(".network-keyboard-node");
      if (button) showTooltip(button.dataset.deviceId);
    });
    document.addEventListener("focusout", hideTooltip);
    window.addEventListener("resize", hideTooltip);
    document.querySelectorAll("[data-network-action]").forEach(button => button.addEventListener("click", async () => {
      if (!scene || !graph) return;
      try {
        const action = button.dataset.networkAction;
        if (action === "zoom-in" || action === "zoom-out") { await graph.zoomTo(Math.max(.2, Math.min(3, graph.getZoom() * (action === "zoom-in" ? 1.2 : 1 / 1.2))), false); sync(); }
      } catch (error) { status(error.message || "布局暂不可用", "error"); setBusy(false); }
    }));
    new ResizeObserver(() => { if (graph && !graph.destroyed) { const box = $("[data-network-graph]"); if (box.clientWidth && box.clientHeight) { graph.setSize(box.clientWidth, box.clientHeight); if (graph.rendered) fit(); } } }).observe($("[data-network-graph]"));
  }
  window.NetworkTopology = Object.freeze({
    configure: value => { bridge = value; }, bind, draw, fit, select, filter, locate, updateLinks, getView, setView, exportData, confirmations, updateAlarms,
    setDomain: value => { selectedDomain = value; const revision = ticket; refreshStates().catch(error => { if (revision === ticket) status(error.message, "error"); }); },
    clear: () => { ticket++; destroy(); scene = null; model = null; site = null; },
    getScene: () => scene && copy(scene), getGraph: () => graph
  });
}());
