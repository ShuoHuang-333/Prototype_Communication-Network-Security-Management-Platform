// Geometry acceptance uses the vendored ELK runtime and the same cropped image/port manifest as the page.
// Native rendering, pointer interactions, and visual acceptance are checked separately in a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const topologyRoot = 'pages/security-overview/network-architecture/';
const require = createRequire(import.meta.url);
const VendoredELK = require(path.join(root, 'shared/vendor/elkjs-0.12.0/elk.bundled.js'));
let elkStarted = 0, elkCompleted = 0;
class ObservedELK extends VendoredELK {
  async layout(graph, options) {
    elkStarted++;
    // Match the browser's single realm when passing VM-produced records into the real Node ELK worker.
    const result = await super.layout(JSON.parse(JSON.stringify(graph)), options);
    elkCompleted++;
    return result;
  }
}
const context = { window: { ELK: ObservedELK }, ELK: ObservedELK, console, setTimeout, clearTimeout, localStorage: { getItem: () => null } };
vm.createContext(context);
for (const file of ['shared/site-inventory-demo.js', topologyRoot + 'assets/topology-icons/geometry.js', topologyRoot + 'site-topology-layout.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const inventory = context.window.PlatformSiteInventory;
const layout = context.window.SiteTopologyLayout;
const iconGeometry = context.window.SiteTopologyIconGeometry;
const inventoryBefore = JSON.stringify(inventory.topology);
const EPS = 0.001;
let assertions = 0;
function check(condition, message) { assertions++; assert.ok(condition, message); }
function equal(actual, expected, message) { assertions++; assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)), message); }
function close(actual, expected, message) { check(Number.isFinite(actual) && Math.abs(actual - expected) <= EPS, `${message}: ${actual} ≠ ${expected}`); }
function pointEqual(actual, expected, message) {
  check(Array.isArray(actual) && actual.length === 2, message + ': two coordinates');
  close(actual[0], expected[0], message + ' x'); close(actual[1], expected[1], message + ' y');
}
function validRect(rect, message) {
  check(Array.isArray(rect) && rect.length === 4 && rect.every(Number.isFinite) && rect[2] > 0 && rect[3] > 0, message);
}
function rectOverlap(a, b) {
  return a[0] < b[0] + b[2] - EPS && a[0] + a[2] > b[0] + EPS && a[1] < b[1] + b[3] - EPS && a[1] + a[3] > b[1] + EPS;
}
function intersects(a, b, rect) {
  const [x, y, width, height] = rect;
  return Math.abs(a[0] - b[0]) <= EPS
    ? a[0] > x + EPS && a[0] < x + width - EPS && Math.max(a[1], b[1]) > y + EPS && Math.min(a[1], b[1]) < y + height - EPS
    : a[1] > y + EPS && a[1] < y + height - EPS && Math.max(a[0], b[0]) > x + EPS && Math.min(a[0], b[0]) < x + width - EPS;
}
function outward(from, to, side) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return side === 'N' ? Math.abs(dx) <= EPS && dy < -EPS
    : side === 'S' ? Math.abs(dx) <= EPS && dy > EPS
      : side === 'W' ? Math.abs(dy) <= EPS && dx < -EPS
        : side === 'E' && Math.abs(dy) <= EPS && dx > EPS;
}
function reachable(edges, from, to, removed) {
  const seen = new Set([from]), queue = [from];
  while (queue.length) {
    const id = queue.shift();
    if (id === to) return true;
    for (const edge of edges) {
      if (edge.kind !== 'physical' || edge.source === removed || edge.target === removed) continue;
      const other = edge.source === id ? edge.target : edge.target === id ? edge.source : '';
      if (other && !seen.has(other)) { seen.add(other); queue.push(other); }
    }
  }
  return false;
}
function visibleTemplate(template, site) { return !template.id.startsWith('wan-router-') && template.type !== '路由器' && (site?.siteType !== 'city' || template.domain !== 'platform' && template.id !== 'platform-firewall'); }
function edgeKey(edge) { return `${edge.source}|${edge.target}|${edge.kind}`; }
function verifyGraph(site, graph, stage) {
  const prefix = `${site.id} ${stage}`;
  equal([graph.width, graph.height], [1672, 941], prefix + ': stable topology canvas');
  equal(graph.engine, 'elkjs-0.12.0', prefix + ': declared engine matches bundled ELK');
  equal(Array.from(graph.domains, domain => domain.key), site.siteType === 'city' ? ['operations', 'gateway'] : ['operations', 'service', 'platform', 'gateway'], prefix + ': city has two domains; dispatch retains four');
  if (site.siteType === 'control') equal(graph.domains.find(domain => domain.key === 'platform').label, '网络安全监测平台域', prefix + ': dispatch platform is renamed');
  else check(graph.nodes.every(node => node.domain !== 'platform' && node.id !== 'platform-firewall'), prefix + ': city platform assets and its boundary firewall are absent');
  check(graph.domains.every(domain => Array.isArray(domain.rect) && domain.rect.length === 4), prefix + ': domains have geometry');
  const templates = inventory.getTemplates(site).filter(template => visibleTemplate(template, site));
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  equal(byId.size, graph.nodes.length, prefix + ': no duplicate actual nodes');
  equal(Array.from(byId.keys()).sort(), Array.from(templates, item => item.id).sort(), prefix + ': visible nodes exactly match filtered shared inventory');
  equal(graph.nodes.length, site.siteType === 'city' ? (site.id === 'quanzhou' ? 15 : 16) : (site.id === 'ningde' ? 33 : 34), prefix + ': router display removed and missing assets stay missing');
  check(graph.nodes.every(node => !/^wan-router-/.test(node.id) && node.type !== '路由器' && !/传输网$/.test(node.name)), prefix + ': no WAN/router/transport node');
  const types = site.siteType === 'city' ? ['网管终端', '网关网元', '交换机', '纵向加密装置'] : ['网管服务器', '服务器', '网管终端', '网关网元', '交换机', '防火墙', 'IDS', '堡垒机', '纵向加密装置'];
  check(types.every(type => graph.nodes.some(node => node.type === type)), prefix + ': all nine retained asset types exist');
  for (const node of graph.nodes) {
    const name = `${prefix} ${node.id}`;
    validRect(node.rect, name + ': layout rect'); validRect(node.glyphRect, name + ': image rect'); validRect(node.labelRect, name + ': label rect');
    check(!rectOverlap(node.glyphRect, node.labelRect), name + ': image and label do not overlap');
    for (const rect of [node.glyphRect, node.labelRect]) {
      check(rect[0] >= 0 && rect[1] >= 0 && rect[0] + rect[2] <= graph.width && rect[1] + rect[3] <= graph.height, name + ': visible content stays on canvas');
      const domain = graph.domains.find(domain => domain.key === node.domain);
      if (domain) check(rect[0] >= domain.rect[0] - EPS && rect[1] >= domain.rect[1] - EPS && rect[0] + rect[2] <= domain.rect[0] + domain.rect[2] + EPS && rect[1] + rect[3] <= domain.rect[1] + domain.rect[3] + EPS, name + ': visible content stays inside its domain');
      for (const other of graph.nodes.filter(other => other.id !== node.id)) {
        check(!rectOverlap(rect, other.glyphRect) && !rectOverlap(rect, other.labelRect), name + ': visible content does not overlap ' + other.id);
      }
    }

    const meta = iconGeometry.icons[node.symbol.replace('city-icon-', '')];
    check(Boolean(meta), name + ': independent icon metadata exists');
    close(node.glyphRect[2] / node.glyphRect[3], meta.viewBox[2] / meta.viewBox[3], name + ': cropped SVG aspect ratio is preserved');
    for (const side of ['N', 'S', 'W', 'E']) {
      const port = node.ports[side], uv = meta.normalizedPorts[side];
      equal(port.id, `${node.id}:${side}`, name + ': explicit ' + side + ' port id');
      equal(port.side, side, name + ': explicit port side');
      pointEqual([port.x, port.y], [node.glyphRect[0] + uv[0] * node.glyphRect[2], node.glyphRect[1] + uv[1] * node.glyphRect[3]], name + ': ' + side + ' contacts the visible SVG outline');
    }
    if (node.type === '防火墙') {
      equal(node.domain, null, name + ': firewall belongs to no domain');
      check(graph.domains.every(domain => !rectOverlap(node.glyphRect, domain.rect)), name + ': firewall glyph lies outside all domain boxes');
    }
    if (node.domain === 'operations') check(['网管终端', '交换机'].includes(node.type), name + ': terminal domain membership');
    if (node.domain === 'platform' && node.type !== '交换机') equal(node.type, '服务器', name + ': platform role is a server');
  }
  check(graph.nodes.some(node => node.symbol === 'city-icon-gateway-sdh') && graph.nodes.some(node => node.symbol === 'city-icon-gateway-otn'), prefix + ': SDH/OTN remain distinct');
  const expectedEdges = inventory.getSiteLinks(site).filter(edge => byId.has(edge.source) && byId.has(edge.target));
  equal(Array.from(graph.edges, edgeKey).sort(), Array.from(expectedEdges, edgeKey).sort(), prefix + ': routes preserve every declared present link and invent none');
  const missingIds = site.issues.filter(issue => issue.focus?.kind === 'missing-device').map(issue => issue.focus.templateId);
  equal(Array.from(graph.missing, node => node.id).sort(), Array.from(missingIds).sort(), prefix + ': missing reservations remain explicit');
  for (const missing of graph.missing) {
    check(!byId.has(missing.id), prefix + ': missing reservation is not an actual asset');
    check(!graph.edges.some(edge => edge.source === missing.id || edge.target === missing.id), prefix + ': no phantom link for ' + missing.id);
    validRect(missing.rect, prefix + ': missing reservation has a real slot');
    check(graph.nodes.every(node => !rectOverlap(node.rect, missing.rect)), prefix + ': actual asset cannot fill missing slot');
  }
  for (const edge of graph.edges) {
    const name = `${prefix} ${edge.source} → ${edge.target}`;
    check(byId.has(edge.source) && byId.has(edge.target), name + ': both endpoints resolve');
    check(edge.points.length >= 2 && edge.points.every(point => point.length === 2 && point.every(Number.isFinite)), name + ': finite routed points');
    const source = byId.get(edge.source), target = byId.get(edge.target);
    equal(edge.sourcePort, `${edge.source}:${edge.sourceSide}`, name + ': declared source port');
    equal(edge.targetPort, `${edge.target}:${edge.targetSide}`, name + ': declared target port');
    const startPort = source.ports[edge.sourceSide], endPort = target.ports[edge.targetSide];
    pointEqual(edge.points[0], [startPort.x, startPort.y], name + ': first route point contacts source outline');
    pointEqual(edge.points.at(-1), [endPort.x, endPort.y], name + ': last route point contacts target outline');
    pointEqual(edge.start, edge.points[0], name + ': start agrees with route');
    pointEqual(edge.end, edge.points.at(-1), name + ': end agrees with route');
    check(outward(edge.points[0], edge.points[1], edge.sourceSide), name + ': first segment leaves the device outward');
    check(outward(edge.points.at(-1), edge.points.at(-2), edge.targetSide), name + ': last segment arrives from outside the device');
    if (!graph.layoutEngine.manualPositions) {
      if (source.domain && source.domain === target.domain) {
        check(edge.points.length <= 4, name + ': default domain route needs at most two bends');
        if (source.domain === 'operations' || source.domain === 'platform') {
          check(edge.points.length <= 3, name + ': leaves use the nearby aisle with at most one bend');
          const length = edge.points.slice(1).reduce((sum, point, i) => sum + Math.abs(point[0] - edge.points[i][0]) + Math.abs(point[1] - edge.points[i][1]), 0);
          const direct = Math.abs(edge.start[0] - edge.end[0]) + Math.abs(edge.start[1] - edge.end[1]);
          close(length, direct, name + ': no detour or horizontal backtracking');
        }
      }
      if (source.type === '防火墙' || target.type === '防火墙') equal(edge.points.length, 2, name + ': aligned firewall ports have no staircase');
      if (target.type === '纵向加密装置') equal(edge.points.length, 2, name + ': boundary switch connects straight down to encryption');
    }
    for (let i = 1; i < edge.points.length; i++) {
      const a = edge.points[i - 1], b = edge.points[i];
      check(Math.abs(a[0] - b[0]) <= EPS || Math.abs(a[1] - b[1]) <= EPS, name + ': segment ' + i + ' is orthogonal');
      check(Math.abs(a[0] - b[0]) > EPS || Math.abs(a[1] - b[1]) > EPS, name + ': no zero-length segment');
      if (i > 1 && i < edge.points.length - 1) check(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) >= 12 - EPS, name + ': no tiny middle staircase');
      check([a, b].every(point => point[0] >= 0 && point[0] <= graph.width && point[1] >= 0 && point[1] <= graph.height), name + ': route stays on canvas');
      for (const node of graph.nodes) {
        check(!intersects(a, b, node.labelRect), name + ': segment ' + i + ' clears label ' + node.id);
        // The NMS badge makes the picture bbox wider than its chassis. Only the terminal outward stub
        // may cross its own bbox's transparent part; all later segments must clear endpoint glyphs too.
        const terminalStub = node.id === edge.source && i === 1 || node.id === edge.target && i === edge.points.length - 1;
        if (!terminalStub) check(!intersects(a, b, node.glyphRect), name + ': segment ' + i + ' clears glyph ' + node.id);
      }
      for (const missing of graph.missing) check(!intersects(a, b, missing.rect), name + ': route leaves missing slot ' + missing.id + ' empty');
    }
  }
  const physical = graph.edges.filter(edge => edge.kind === 'physical');
  for (let i = 0; i < physical.length; i++) for (let j = i + 1; j < physical.length; j++) {
    const a = physical[i], b = physical[j];
    if ([a.source, a.target].some(id => id === b.source || id === b.target)) continue;
    const overlap = a.points.slice(1).some((a2, ai) => b.points.slice(1).some((b2, bi) => {
      const a1 = a.points[ai], b1 = b.points[bi];
      if (Math.abs(a1[0] - a2[0]) <= EPS && Math.abs(b1[0] - b2[0]) <= EPS && Math.abs(a1[0] - b1[0]) <= EPS) {
        return Math.min(Math.max(a1[1], a2[1]), Math.max(b1[1], b2[1])) - Math.max(Math.min(a1[1], a2[1]), Math.min(b1[1], b2[1])) > EPS;
      }
      if (Math.abs(a1[1] - a2[1]) <= EPS && Math.abs(b1[1] - b2[1]) <= EPS && Math.abs(a1[1] - b1[1]) <= EPS) {
        return Math.min(Math.max(a1[0], a2[0]), Math.max(b1[0], b2[0])) - Math.max(Math.min(a1[0], a2[0]), Math.min(b1[0], b2[0])) > EPS;
      }
      return false;
    }));
    check(!overlap, prefix + ': unrelated links never merge on one line: ' + a.id + ' / ' + b.id);
  }
  for (const [start, firewall] of (site.siteType === 'city' ? [] : [['terminal-01', 'operations-firewall'], ['platform-server', 'platform-firewall']])) {
    check(reachable(graph.edges, start, 'server-01'), prefix + ': declared server connectivity exists');
    check(!reachable(graph.edges, start, 'server-01', firewall), prefix + ': no route bypasses ' + firewall);
    for (const suffix of ['01', '02']) check(!reachable(graph.edges, start, 'backbone-switch-' + suffix, firewall), prefix + ': no shared boundary bypass around ' + firewall);
  }
  const encryption = graph.nodes.filter(node => node.type === '纵向加密装置');
  const upperBottom = Math.max(...graph.nodes.filter(node => node.type !== '纵向加密装置').map(node => node.glyphRect[1] + node.glyphRect[3]));
  check(encryption.every(node => node.glyphRect[1] >= upperBottom), prefix + ': encryption devices form the lowest asset tier');
  check(graph.edges.every(edge => !edge.source.startsWith('wan-router-') && !edge.target.startsWith('wan-router-')), prefix + ': obsolete encryption-to-WAN downlinks are absent');
  for (const node of encryption) {
    const suffix = node.id.slice(-2), connected = graph.edges.filter(edge => edge.source === node.id || edge.target === node.id);
    equal(connected.length, 1, prefix + ': lowest encryption has only its real uplink');
    check(connected.every(edge => edge.source === 'backbone-switch-' + suffix || edge.target === 'backbone-switch-' + suffix), prefix + ': encryption uplink pairing retained');
  }
  const monitor = graph.edges.filter(edge => edge.kind === 'monitor');
  equal(monitor.length, site.siteType === 'city' ? 0 : 1, prefix + ': monitor links match the deployed IDS');
  if (monitor.length) equal([monitor[0].source, monitor[0].target], ['service-access-02', 'service-inspection'], prefix + ': mirrored traffic points from switch to IDS');
  check(!graph.edges.some(edge => edge.kind === 'physical' && [edge.source, edge.target].includes('service-inspection')), prefix + ': IDS is never inline');
}

equal(inventory.sites.length, 10, 'All ten company positions are covered');
equal(JSON.parse(fs.readFileSync(path.join(root, topologyRoot + 'assets/topology-icons/geometry.json'), 'utf8')), iconGeometry, 'JSON and classic-script geometry manifests agree');
for (const site of inventory.sites) {
  equal(inventory.getSiteAssets(site).filter(asset => asset.type === '路由器').length, 2, site.id + ': shared inventory keeps routers for other functions');
  verifyGraph(site, layout.get(site, { iconGeometry }), 'synchronous');
}
for (const site of inventory.sites) {
  const graph = await layout.layout(site, { iconGeometry });
  equal(graph.layoutEngine.runtimeCompleted, true, site.id + ': actual ELK runtime finished');
  equal(graph.layoutEngine.status, 'ready', site.id + ': final graph is ready');
  verifyGraph(site, graph, 'ELK completed');
}
// Saved positions and actual drags must use the same image/port model and keep missing slots vacant.
const backup = inventory.sites.find(site => site.id === 'ningde');
const backupGraph = layout.get(backup, { iconGeometry });
const missingLog = backupGraph.missing.find(node => node.id === 'log-audit-server');
const ids = backupGraph.nodes.find(node => node.id === 'service-inspection');
const occupiedMissing = [missingLog.rect[0], missingLog.rect[1], ids.rect[2], ids.rect[3]];
equal(layout.validateMove(backup, ids.id, occupiedMissing, { iconGeometry }), false, 'Dragging cannot occupy the missing log-audit reservation');
const restored = layout.get(backup, { iconGeometry, positions: { [ids.id]: occupiedMissing } });
equal(restored.nodes.find(node => node.id === ids.id).rect, ids.rect, 'Saved invalid position cannot occupy the missing reservation either');
verifyGraph(backup, restored, 'invalid saved position rejected');
const mainSite = inventory.sites.find(site => site.id === 'fuzhou');
const dragGraph = layout.get(mainSite, { iconGeometry });
let acceptedMove;
for (const node of dragGraph.nodes.filter(node => node.domain && !['交换机', '防火墙', '纵向加密装置'].includes(node.type))) {
  for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [0, 8]]) {
    const candidate = [node.rect[0] + dx, node.rect[1] + dy, node.rect[2], node.rect[3]];
    if (layout.validateMove(mainSite, node.id, candidate, { iconGeometry })) { acceptedMove = { node, candidate }; break; }
  }
  if (acceptedMove) break;
}
check(Boolean(acceptedMove), 'At least one real domain asset can be adjusted without breaking routes');
const moved = await layout.layout(mainSite, { iconGeometry, positions: { [acceptedMove.node.id]: acceptedMove.candidate } });
equal(moved.nodes.find(node => node.id === acceptedMove.node.id).rect, acceptedMove.candidate, 'Accepted drag changes actual layout coordinates');
verifyGraph(mainSite, moved, 'after accepted drag');
// The public renderer facade must expose the same synchronous layout, not obsolete node-border geometry.
vm.runInContext(fs.readFileSync(path.join(root, topologyRoot + 'site-topology.js'), 'utf8'), context);
equal(context.window.SiteTopology.geometry(mainSite), layout.get(mainSite, { iconGeometry }), 'Renderer geometry delegates to the shared layout model');
check(elkStarted >= 4 && elkCompleted === elkStarted, 'At least four domain layouts ran to completion in the real vendored ELK runtime');
equal(JSON.stringify(inventory.topology), inventoryBefore, 'Layout never mutates shared asset inventory or physical relationships');
console.log(JSON.stringify({ assertions, sites: inventory.sites.length, elkStarted, elkCompleted, geometry: 'Visible SVG outline ports, orthogonal routes, all label/glyph avoidance, missing slots, and firewall/IDS semantics verified' }, null, 2));
