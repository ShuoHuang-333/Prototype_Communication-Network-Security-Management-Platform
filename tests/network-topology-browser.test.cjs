// Real-browser acceptance for the G6 + ELK topology. Start a local HTTP server first.
// PLAYWRIGHT_MODULE and CHROME_PATH can point to an existing browser installation.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8874';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const storageKey = 'communication-network-layout-g6-v5';
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const eq = (a, b, message) => { assert.deepEqual(a, b, message); checks++; };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
    const page = await context.newPage(), errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (!request.url().startsWith(base) && !/^(data|blob):/.test(request.url())) external.push(request.url()); });
    await page.goto(url);
    eq(await page.locator('.site-card--control [data-open-domain="platform"] strong').allTextContents(), ['网络安全监测平台域', '网络安全监测平台域'], 'Both dispatch cards use the security monitoring platform domain name');
    eq(await page.locator('.site-card--city [data-open-domain="service"]').count(), 0, 'All eight city overview cards omit the server domain');
    eq(await page.locator('.site-card--city .site-domain-button[data-open-domain]').count(), 16, 'Each city overview card contains two domains');
    await page.locator('[data-open-site-id="fuzhou"]').first().click();
    const ready = async id => {
      await page.waitForFunction(id => document.querySelector('[data-network-graph]').dataset.state === 'ready' && NetworkTopology.getScene()?.siteId === id, id);
      await page.waitForFunction(() => NetworkTopology.getGraph().getSize()[1] === document.querySelector('[data-topology-viewport]').clientHeight);
    };
    const client = async (id, targetPage = page) => targetPage.evaluate(id => { const node = NetworkTopology.getScene().nodes.find(node => node.id === id), container = document.querySelector('[data-network-graph]'), bounds = container.getBoundingClientRect(), point = NetworkTopology.getGraph().getViewportByCanvas([node.x, node.y]); return [bounds.left + point[0] * bounds.width / container.clientWidth, bounds.top + point[1] * bounds.height / container.clientHeight]; }, id);
    const drag = async (id, dx, dy, targetPage = page) => { const point = await client(id, targetPage); await targetPage.mouse.move(point[0], point[1]); await targetPage.mouse.down(); await targetPage.waitForTimeout(120); await targetPage.mouse.move(point[0] + dx, point[1] + dy, { steps: 5 }); await targetPage.mouse.up(); await targetPage.waitForTimeout(80); };
    await ready('fuzhou');
    ok(await page.evaluate(() => NetworkTopology.getGraph() instanceof G6.Graph), 'Active renderer is a real G6 Graph');
    eq(await page.locator('[data-topology-viewport]').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(255, 255, 255)', 'White topology canvas');
    eq(await page.locator('.network-legend').count(), 0, 'The topology legend is removed');
    eq(await page.locator('.network-topology-toolbar, [data-network-selection]').count(), 0, 'The removed toolbar and asset summary do not exist');
    eq(await page.evaluate(() => NetworkTopology.exportData().presentation), { merged: true, names: false }, 'Trunk organization uses icons without persistent asset names');
    eq(await page.locator('[data-current-domain-label], .detail-domain-indicator').count(), 0, 'The current-location indicator is removed');
    eq(await page.locator('[data-topology-alert-open], [data-topology-alert-drawer]').count(), 0, 'The location alert button and drawer are removed');
    ok(await page.locator('[data-network-graph]').evaluate(node => node.clientWidth > 1800), 'Topology keeps the full workspace width');
    for (const template of ['terminal-01', 'server-01', 'platform-server', 'operations-switch', 'operations-firewall', 'gateway-sdh-01', 'encryption-01']) {
      const id = 'fuzhou-asset-' + template, point = await client(id);
      await page.mouse.click(point[0], point[1]);
      await page.waitForFunction(id => NetworkTopology.getGraph().getElementState(id).includes('selected'), id);
      ok(await page.locator('[data-asset-portrait-modal]').isHidden() && await page.locator('[data-asset-drilldown-view]').isHidden() && await page.locator('[data-topology-alert-drawer]').count() === 0, 'Click selects without opening any asset panel: ' + template);
    }
    const verify = async () => {
      const result = await page.evaluate(() => {
        const graph = NetworkTopology.getScene(), native = NetworkTopology.getGraph(), failures = []; let count = 0;
        const check = (value, label) => { count++; if (!value) failures.push(label); };
        const byId = new Map(graph.nodes.map(node => [node.id, node]));
        const actual = graph.nodes.filter(node => !node.missing);
        const ids = Array.from(document.querySelectorAll('[data-topology-asset-layer] [data-device-id]'), node => node.dataset.deviceId).sort();
        check(JSON.stringify(actual.map(node => node.id).sort()) === JSON.stringify(ids), 'Actual assets equal the business registry');
        check(native.getNodeData().length === actual.length && actual.length === graph.nodes.length, 'Only actual assets are rendered');
        check(native.getEdgeData().length === graph.edges.length, 'No decorative connections in the native edge list');
        check(Array.from(document.querySelectorAll('.network-keyboard-node > *')).every(node => getComputedStyle(node).display === 'none'), 'Keyboard bridges never duplicate visible G6 images');
        const byTemplate = new Map(graph.nodes.map(node => [node.templateId, node]));
        const siteLinks = graph.backbone ? [] : PlatformSiteInventory.getSiteLinks(PlatformSiteInventory.sites.find(site => site.id === graph.siteId));
        const expected = graph.backbone ? Array.from(document.querySelectorAll('[data-backbone-link-id]'), node => node.dataset.backboneLinkId) : siteLinks.filter(edge => byTemplate.has(edge.source) && byTemplate.has(edge.target)).map(edge => edge.id);
        check(JSON.stringify(graph.edges.map(edge => edge.id).sort()) === JSON.stringify(expected.sort()), 'Declared links are neither removed nor invented');
        for (const edge of siteLinks) {
          const actual = graph.edges.find(item => item.id === edge.id);
          check(actual?.source === byTemplate.get(edge.source)?.id && actual?.target === byTemplate.get(edge.target)?.id, 'Site link resolves to the displayed asset identities: ' + edge.id);
        }
        for (const node of graph.nodes) {
          check(NetworkTopologyLayout.validPosition(graph, node.id, node.x, node.y), 'Group bounds and collision clearance: ' + node.id);
          const label = native.context.element.getElement(node.id).getShape('label');
          check(!label, 'Ordinary assets have no persistent name: ' + node.id);
          check(node.labelRect === null, 'Hidden asset names reserve no layout space: ' + node.id);
          const style = native.getNodeData(node.id).style;
          check(style.fillOpacity === (node.alarmCount ? .08 : 1), 'Alarm assets have a light red background: ' + node.id);
          if (node.alarmCount) {
            check(style.fill === getComputedStyle(document.documentElement).getPropertyValue('--color-error').trim(), 'Alarm fill reuses the error token: ' + node.id);
            const badge = document.querySelector('[data-topology-asset-alarms="' + node.id + '"]');
            check(badge?.tagName === 'BUTTON' && Number(badge.textContent) === node.alarmCount, 'Alarm badge is an accessible control with the asset count: ' + node.id);
            const point = native.getViewportByCanvas([node.rect[0] + node.rect[2], node.rect[1]]);
            check(Math.abs(parseFloat(badge.style.left) - point[0]) < .1 && Math.abs(parseFloat(badge.style.top) - point[1]) < .1, 'Alarm badge follows the native node: ' + node.id);
          }
          check(Math.abs(native.getNodeData(node.id).style.x - node.x) < .01 && Math.abs(native.getNodeData(node.id).style.y - node.y) < .01, 'Native and layout positions agree: ' + node.id);
          if (node.missing) check(!graph.edges.some(edge => edge.source === node.id || edge.target === node.id), 'No phantom link to a missing device');
        }
        for (const group of graph.groups) for (const other of graph.groups.filter(other => other.tier > group.tier)) check(group.rect[1] + group.rect[3] < other.rect[1], 'ELK business tiers remain separated');
        for (const edge of graph.edges) {
          const source = byId.get(edge.source), target = byId.get(edge.target);
          check(JSON.stringify(edge.points[0]) === JSON.stringify(source.ports[edge.sourceSide]), 'Source port: ' + edge.id);
          check(JSON.stringify(edge.points.at(-1)) === JSON.stringify(target.ports[edge.targetSide]), 'Target port: ' + edge.id);
          const nativePoints = native.getEdgeData(edge.id).style.routePoints;
          check(JSON.stringify(nativePoints) === JSON.stringify(edge.points), 'Native route matches calculated route: ' + edge.id);
          for (let i = 1; i < edge.points.length; i++) {
            const a = edge.points[i - 1], b = edge.points[i];
            check(a[0] === b[0] || a[1] === b[1], 'Orthogonal segment: ' + edge.id);
            for (const node of graph.nodes) {
              if (node.labelRect) check(!NetworkTopologyLayout.intersects(a, b, node.labelRect), 'Line clears the missing-device warning: ' + edge.id + '/' + node.id);
              if (!(node.id === edge.source && i === 1 || node.id === edge.target && i === edge.points.length - 1)) check(!NetworkTopologyLayout.intersects(a, b, node.rect), 'Line clears node: ' + edge.id + '/' + node.id);
            }
          }
        }
        const shared = (a, b, c, d) => a[0] === b[0] && c[0] === d[0] && a[0] === c[0] ? Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) - Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) > .01 : a[1] === b[1] && c[1] === d[1] && a[1] === c[1] && Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) - Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) > .01;
        graph.edges.forEach((edge, index) => {
          for (const other of graph.edges.slice(index + 1)) {
            if ([edge.source, edge.target].some(id => id === other.source || id === other.target)) continue;
            check(!edge.points.slice(1).some((b, i) => other.points.slice(1).some((d, j) => shared(edge.points[i], b, other.points[j], d))), 'Unrelated links never merge: ' + edge.id + '/' + other.id);
          }
        });
        if (graph.backbone) {
          check(actual.length === 20 && graph.edges.length === 31, '20 routers and 31 logical links');
          check(JSON.stringify(graph.edges[0].points) !== JSON.stringify(graph.edges[1].points), 'Parallel core links remain visually distinct');
          check(native.getComboData().every(group => !group.style.lineWidth), 'Backbone location labels are not security-domain frames');
        } else {
          const domains = graph.groups.filter(group => group.kind === 'domain').sort((a, b) => a.rect[0] - b.rect[0]);
          check(JSON.stringify(domains.map(group => group.id)) === JSON.stringify(domains.length === 4 ? ['platform', 'operations', 'service', 'gateway'] : ['operations', 'gateway']), 'Security domains retain the requested left-to-right order');
          check(domains.every(group => group.rect[1] === domains[0].rect[1]), 'Security domain tops align');
          check(native.getComboData().length === domains.length && native.getComboData().every(group => domains.some(domain => group.id === 'group-' + domain.id)), 'Only security domains have visible group frames');
          const infrastructureTypes = ['交换机', '防火墙', '纵向加密装置', '路由器'];
          for (const node of actual) {
            const infrastructure = infrastructureTypes.includes(node.type) || /路由器$/.test(node.type);
            const domain = domains.find(group => group.nodeIds.includes(node.id));
            check(infrastructure ? !domain && !native.getNodeData(node.id).combo : domain?.id === node.domain && native.getNodeData(node.id).combo === 'group-' + domain.id, 'Domain membership contains only end assets: ' + node.id);
            if (infrastructure) check(domains.every(group => node.rect[0] + node.rect[2] <= group.rect[0] || node.rect[0] >= group.rect[0] + group.rect[2] || node.rect[1] + node.rect[3] <= group.rect[1] || node.rect[1] >= group.rect[1] + group.rect[3]), 'Infrastructure stays outside every domain frame: ' + node.id);
          }
          const control = domains.some(group => group.id === 'platform');
          check(domains.find(group => group.id === 'operations').name === '网管终端域', 'Terminal domain uses the correct name');
          const firewall = actual.filter(node => node.type === '防火墙');
          if (control) {
            check(domains.find(group => group.id === 'platform').name === '网络安全监测平台域', 'Dispatch monitoring platform name is consistent');
            check(domains.find(group => group.id === 'service').name === '网管服务器域', 'Dispatch keeps the server domain');
            check(firewall.length === 1, 'Dispatch domains share one firewall');
            for (const template of ['operations-switch', 'platform-switch']) check(graph.edges.some(edge => edge.source === actual.find(node => node.templateId === template).id && edge.target === firewall[0].id), 'Dispatch access switch connects to the shared firewall: ' + template);
            check(graph.edges.some(edge => edge.source === firewall[0].id && edge.target === actual.find(node => node.templateId === 'service-switch').id), 'Dispatch firewall connects to server aggregation');
          } else {
            check(firewall.length === 0 && !graph.nodes.some(node => node.domain === 'service' || node.domain === 'platform'), 'City server domain, its dedicated assets, platform assets and firewalls are absent');
            check(actual.length === (graph.siteId === 'quanzhou' ? 17 : 18), 'City asset totals include both routers');
            for (const suffix of ['01', '02']) check(graph.edges.some(edge => byId.get(edge.source).templateId === 'operations-switch' && byId.get(edge.target).templateId === 'backbone-switch-' + suffix), 'City terminal switch connects directly to boundary ' + suffix);
            check(PlatformProvinceAlarms.list({siteId: graph.siteId}).every(alert => !['service', 'platform'].includes(alert.domain)), 'City alarms contain no deleted domain records');
          }
          const domainBottom = Math.max(...domains.map(group => group.rect[1] + group.rect[3]));
          for (const edge of graph.edges.filter(edge => /^backbone-switch-/.test(byId.get(edge.target).templateId) && ['service-switch', 'gateway-switch-core', 'operations-switch'].includes(byId.get(edge.source).templateId))) {
            check(edge.sourceSide === 'S' && edge.targetSide === 'N', 'Aggregation-to-boundary links leave from below');
            check(edge.points.slice(1).every((point, i) => point[1] !== edge.points[i][1] || point[1] > domainBottom), 'Aggregation-to-boundary horizontal routes stay below the domains');
          }
          for (const edge of graph.edges.filter(edge => /^backbone-switch-/.test(byId.get(edge.source).templateId) && byId.get(edge.target).type === '纵向加密装置')) check(edge.points.length === 2 && edge.sourceSide === 'S' && edge.targetSide === 'N' && byId.get(edge.source).x === byId.get(edge.target).x, 'Each encryption device connects straight below its boundary switch');
          const routers = actual.filter(node => node.group === 'routers');
          check(routers.length === 2, 'Every site renders two routers');
          check(Number(document.querySelector('[data-detail-router-total]').textContent) === 2 && Number(document.querySelector('[data-detail-device-total]').textContent) === actual.length, 'Site metrics include the displayed routers');
          for (const router of routers) {
            const suffix = router.templateId.endsWith('02') ? '02' : '01';
            const encryption = byTemplate.get('encryption-' + suffix);
            check(router.y > Math.max(...actual.filter(node => node.type === '纵向加密装置').map(node => node.y)), 'Router layer is below encryption equipment');
            if (encryption) {
              const edge = graph.edges.find(edge => edge.source === encryption.id && edge.target === router.id);
              check(edge?.points.length === 2 && edge.sourceSide === 'S' && edge.targetSide === 'N' && encryption.x === router.x, 'Each encryption device connects vertically to its matching router');
            } else check(!graph.edges.some(edge => edge.target === router.id), 'An absent encryption device creates no bypass to its router');
          }
          const monitor = graph.edges.filter(edge => edge.kind === 'monitor');
          check(control ? monitor.length === 1 && byId.get(monitor[0].target).type === 'IDS' : monitor.length === 0, 'Passive monitoring exists only where its IDS is deployed');
          check(!graph.edges.some(edge => edge.kind === 'physical' && [byId.get(edge.source).type, byId.get(edge.target).type].includes('IDS')), 'IDS has no inline physical link');
        }
        return { count, failures, nodes: actual.length, edges: graph.edges.length };
      });
      eq(result.failures, [], 'Geometry, renderer and original connections agree'); checks += result.count;
      return result;
    };
    const locations = await page.locator('[data-topology-site-select] option').evaluateAll(nodes => nodes.map(node => node.value));
    eq(locations.length, 11, 'All ten companies and backbone are available');
    const siteRouters = [];
    let backboneRouters;
    for (const id of locations) {
      await page.locator('[data-topology-site-select]').selectOption(id); await ready(id);
      const first = await page.evaluate(() => NetworkTopology.getScene().nodes.find(node => !node.missing).id), firstPoint = await client(first);
      await page.mouse.click(firstPoint[0], firstPoint[1]);
      await page.waitForFunction(id => NetworkTopology.getGraph().getElementState(id).includes('selected'), first);
      ok(await page.locator('[data-topology-alert-drawer]').count() === 0, 'A freshly fitted view accepts asset clicks without opening a drawer: ' + id);
      await verify();
      const routerIdentity = await page.evaluate(() => NetworkTopology.getScene().nodes.filter(node => /路由器$/.test(node.type)).map(node => ({ id: node.id, name: node.fullName, ip: node.managementIp })));
      if (id === 'backbone') backboneRouters = routerIdentity;
      else siteRouters.push({ siteId: id, routers: routerIdentity });
      await page.mouse.move(10, 100);
      await page.mouse.move(firstPoint[0], firstPoint[1]);
      ok(await page.locator('[data-network-tooltip]').isVisible(), 'Hover shows an asset tooltip: ' + id);
      const expectedTooltip = await page.evaluate(id => { const node = NetworkTopology.getScene().nodes.find(node => node.id === id); return [node.fullName || node.name, node.managementIp]; }, first);
      eq(await page.locator('[data-network-tooltip-name]').textContent(), expectedTooltip[0], 'Hover shows the full asset name: ' + id);
      eq(await page.locator('[data-network-tooltip-ip]').textContent(), expectedTooltip[1], 'Hover shows the existing management IP: ' + id);
      await page.mouse.move(10, 100);
      ok(await page.locator('[data-network-tooltip]').isHidden(), 'Leaving an asset hides its tooltip: ' + id);
      const bends = await page.evaluate(() => Math.max(...NetworkTopology.getScene().edges.map(edge => edge.points.length - 2)));
      ok(bends <= (id === 'backbone' ? 6 : 4), 'Layered trunk routes stay within the bend budget: ' + id);
      if (id === 'ningde') ok(await page.evaluate(() => !NetworkTopology.getScene().nodes.some(node => node.templateId === 'log-audit-server')), 'Absent audit server has no placeholder');
      if (id === 'quanzhou') ok(await page.evaluate(() => !NetworkTopology.getScene().nodes.some(node => node.templateId === 'encryption-02')), 'Absent encryption device has no placeholder');
    }
    const canonicalRouters = new Map(backboneRouters.map(router => [router.id, router]));
    for (const site of siteRouters) {
      const prefix = site.siteId === 'fuzhou' ? 'core' : (site.siteId === 'fuzhou-city' ? 'fuzhou' : site.siteId) + '-pe';
      eq(site.routers.map(router => router.id).sort(), ['backbone-router-' + prefix + '-a', 'backbone-router-' + prefix + '-b'], 'Site routers match the confirmed backbone pair: ' + site.siteId);
      for (const router of site.routers) eq(router, canonicalRouters.get(router.id), 'Router identity is shared across both topology views: ' + router.id);
    }
    const sharedRouter = 'backbone-router-ningde-pe-a';
    let localRouterModel;
    for (const location of ['ningde', 'backbone']) {
      await page.locator('[data-topology-site-select]').selectOption(location); await ready(location);
      await page.locator('[data-device-id="' + sharedRouter + '"]').press('Shift+F10');
      await page.locator('[data-asset-menu-action="portrait"]').click();
      const portrait = page.locator('[data-asset-portrait-modal]');
      ok(await portrait.evaluate(node => node.classList.contains('is-router-portrait')), 'Both views open the router portrait');
      await portrait.locator('[data-asset-portrait-tab="model"]').click();
      const base = await portrait.locator('[data-asset-portrait-content]').innerText();
      if (location === 'ningde') localRouterModel = base;
      else eq(base, localRouterModel, 'Both views share router model fields and asset identity');
      await portrait.locator('[data-router-model-tab="hardware"]').click();
      ok(await portrait.locator('[data-router-model-tab="hardware"]').evaluate(node => node.classList.contains('is-active')), 'Router model sub-tabs work in both views');
      await portrait.locator('[data-router-model-tab="network"]').click();
      await portrait.locator('[data-router-network-tab="routes"]').click();
      ok(await portrait.locator('[data-router-network-tab="routes"]').evaluate(node => node.classList.contains('is-active')), 'Router network tabs work in both views');
      ok((await page.locator('[data-detail-context-title]').innerText()).includes(location === 'ningde' ? '宁德市公司' : '传输网管网'), 'Router tab updates retain the current topology context');
      await portrait.locator('[data-asset-portrait-close="button"]').click();
      if (location === 'ningde') {
        const before = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, sharedRouter);
        await drag(sharedRouter, 0, 12);
        ok(await page.evaluate(({ id, y }) => NetworkTopology.getScene().nodes.find(node => node.id === id).y > y, { id: sharedRouter, y: before }), 'Site router supports dragging with its encryption link');
        await verify();
      }
    }
    await page.locator('[data-topology-site-select]').selectOption('fuzhou'); await ready('fuzhou');
    const tooltipTerminal = await client('fuzhou-asset-terminal-01');
    await page.mouse.move(tooltipTerminal[0], tooltipTerminal[1]);
    eq(await page.locator('[data-network-tooltip-ip]').textContent(), '10.20.20.10', 'Terminal tooltip uses the management address from its asset record');
    await page.mouse.move(10, 100);
    const original = await page.evaluate(() => NetworkTopology.exportData().edges.map(edge => [edge.id, edge.source, edge.target, edge.kind]));
    const openAlarmBadge = async template => {
      const id = 'fuzhou-asset-' + template;
      const badge = page.locator('[data-topology-asset-alarms="' + id + '"]');
      const expected = await page.evaluate(id => PlatformProvinceAlarms.list({ assetId: id }).length, id);
      eq(Number(await badge.textContent()), expected, 'Badge uses directly associated security alarms');
      await badge.click();
      const portrait = page.locator('[data-asset-portrait-modal]');
      ok(await portrait.isVisible(), 'Left click opens the asset portrait');
      eq(await portrait.getAttribute('data-active-tab'), 'alerts', 'Badge selects the alarm tab directly');
      const alarms = portrait.locator('[data-unified-alarm-view]');
      eq(await alarms.getAttribute('data-asset-id'), id, 'Alarm list stays scoped to the clicked asset');
      eq(await alarms.locator('thead th').count(), 16, 'Security alarm list retains all sixteen fields');
      eq(await alarms.locator('[data-content-size]').inputValue(), '20', 'Alarm list defaults to twenty records per page');
      if (template.startsWith('gateway-')) eq(await portrait.locator('[data-gateway-alarm-model]').getAttribute('data-gateway-alarm-model'), 'security', 'Gateway badge selects security alarms');
      eq(page.url(), url, 'Alarm navigation stays on the same page');
      eq(await page.locator('[role="dialog"]:visible').count(), 1, 'Asset alarms use one centered dialog');
      await portrait.locator('[data-asset-portrait-close="button"]').click();
      ok(await badge.evaluate(node => document.activeElement === node), 'Closing the portrait restores focus to the badge');
    };
    for (const template of ['terminal-01', 'gateway-sdh-01', 'service-access-02', 'encryption-01']) await openAlarmBadge(template);
    await page.locator('[data-topology-site-select]').selectOption('backbone'); await ready('backbone');
    const router = 'backbone-router-core-a', routerBefore = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, router);
    await drag(router, 0, 14);
    ok(await page.evaluate(({ id, y }) => NetworkTopology.getScene().nodes.find(node => node.id === id).y > y, { id: router, y: routerBefore }), 'Backbone router supports native drag'); await verify();
    let routerPoint = await client(router); await page.mouse.click(routerPoint[0], routerPoint[1], { button: 'right' });
    eq(await page.locator('[data-asset-menu-action]').allTextContents(), ['资产画像', '资产测绘', '安全评估', '节点信息', '节点确认'], 'Native backbone menu preserves all five business actions');
    await page.locator('[data-asset-menu-action="node-confirm"]').click();
    await page.locator('[data-business-select]').first().check(); await page.locator('[data-business-confirm-submit]').click();
    await page.waitForFunction(id => NetworkTopology.getGraph().getNodeData(id).style.badges[0].text === '✓', router);
    ok(await page.evaluate(id => NetworkTopology.getGraph().getNodeData(id).style.badges[0].text === '✓', router), 'Confirmation updates the visible G6 node badge');
    await page.locator('[data-topology-business-close="button"]').click();
    await page.locator('[data-topology-site-select]').selectOption('fuzhou'); await ready('fuzhou');
    const terminal = 'fuzhou-asset-terminal-01'; let point = await client(terminal);
    await page.mouse.click(point[0], point[1]);
    await page.waitForFunction(id => NetworkTopology.getGraph().getElementState(id).includes('selected'), terminal);
    eq(await page.locator('[data-network-selection]').count(), 0, 'Asset selection never creates a summary overlay');
    point = await client(terminal); await page.mouse.click(point[0], point[1], { button: 'right' });
    ok(await page.locator('[data-asset-context-menu]').isVisible(), 'Native right click opens the existing asset menu'); await page.keyboard.press('Escape');
    const before = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, terminal);
    await drag(terminal, 0, 16);
    const after = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, terminal);
    ok(after > before, 'Native drag moves a terminal and redraws its original link'); await verify();
    ok(await page.evaluate(key => !!localStorage.getItem(key), storageKey), 'Layout is stored in this browser');
    await page.reload(); await page.locator('[data-open-site-id="fuzhou"]').first().click(); await ready('fuzhou');
    eq(await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, terminal), after, 'Reload restores device coordinates');
    const firewall = 'fuzhou-asset-operations-firewall', firewallBefore = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, firewall);
    await drag(firewall, 0, 14); ok(await page.evaluate(({ id, y }) => NetworkTopology.getScene().nodes.find(node => node.id === id).y > y, { id: firewall, y: firewallBefore }), 'Infrastructure devices are draggable too'); await verify();
    const zoom = await page.evaluate(() => NetworkTopology.getView().scale);
    await page.mouse.move(1100, 800); await page.mouse.wheel(0, -150); await page.waitForTimeout(100);
    ok(await page.evaluate(z => NetworkTopology.getView().scale > z, zoom), 'Wheel zoom works without Ctrl');
    const pan = await page.evaluate(() => NetworkTopology.getView().panX);
    await page.mouse.move(1450, 750); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.move(1400, 750, { steps: 6 }); await page.mouse.up();
    ok(await page.evaluate(x => Math.abs(NetworkTopology.getView().panX - x) > 20, pan), 'Empty canvas pans independently of the page');
    await page.locator('[data-network-graph]').click({ button: 'right', position: { x: 20, y: 20 } });
    await page.locator('[data-topology-menu-action="global-view"]').click();
    ok(await page.evaluate(() => NetworkTopology.getGraph().getNodeData().every(node => node.style.label === false)), 'Asset names stay hidden after interactions');
    await verify();
    eq(await page.evaluate(() => NetworkTopology.exportData().edges.map(edge => [edge.id, edge.source, edge.target, edge.kind])), original, 'All interactions retain original link identities and semantics');
    await page.locator('[data-topology-filter-open]').click();
    for (const checkbox of await page.locator('[data-topology-scope-filter]').all()) await checkbox.uncheck();
    ok(await page.locator('[data-network-empty]').isVisible(), 'Empty filter has explicit feedback');
    ok(await page.evaluate(() => NetworkTopology.getScene().nodes.every(node => NetworkTopology.getGraph().getElementVisibility(node.id) === 'hidden')), 'Native graph filtering hides nodes');
    eq(await page.locator('[data-topology-asset-alarms]:visible').count(), 0, 'Filtering also hides asset alarm controls');
    for (const checkbox of await page.locator('[data-topology-scope-filter]').all()) await checkbox.check();
    await page.locator('[data-topology-filter-close="button"]').click(); ok(!(await page.locator('[data-network-empty]').isVisible()), 'Restoring filter restores topology');
    await page.locator('[data-back-overview]').click(); await page.locator('[data-overview-issues-open]').click();
    await page.locator('[data-overview-issue-list] [data-issue-id="ISSUE-001"]').click(); await ready('ningde');
    eq(await page.locator('[data-topology-issue-focus]').count(), 0, 'Issue navigation has no top warning banner');
    ok(await page.evaluate(() => NetworkTopology.getGraph().getElementState('group-service').includes('attention')), 'Issue navigation highlights the affected domain');
    ok(await page.locator('[data-network-status]').isHidden(), 'Removed missing-device hint stays hidden');
    ok(await page.evaluate(() => !NetworkTopology.getScene().nodes.some(node => node.missing)), 'Issue focus creates no missing-device marker');
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.waitForFunction(() => document.querySelector('#prototype-canvas').style.transform === 'scale(0.68)');
    eq(await page.locator('#prototype-canvas').evaluate(node => node.style.transform), 'scale(0.68)', 'Fixed desktop canvas keeps the 0.68 minimum');
    await page.locator('[data-topology-site-select]').selectOption('fuzhou'); await ready('fuzhou');
    await openAlarmBadge('terminal-01');
    await openAlarmBadge('gateway-sdh-01');
    const minimumTerminal = 'fuzhou-asset-terminal-02';
    const minimumBefore = await page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, minimumTerminal);
    const minimumPoint = await client(minimumTerminal);
    ok(await page.evaluate(id => { const graph = NetworkTopology.getScene(), node = graph.nodes.find(node => node.id === id); return NetworkTopologyLayout.validPosition(graph, id, node.x, node.y + 13 / (.68 * NetworkTopology.getView().scale)); }, minimumTerminal), 'Scaled pointer check uses an unoccupied target position');
    await drag(minimumTerminal, 0, 13);
    ok(await page.evaluate(({ id, y }) => NetworkTopology.getScene().nodes.find(node => node.id === id).y > y, { id: minimumTerminal, y: minimumBefore }), 'Native drag remains accurate at page scale 0.68');
    const movedPoint = await client(minimumTerminal); ok(Math.abs(movedPoint[1] - minimumPoint[1] - 13) < 2, 'Scaled node follows the pointer without accumulated coordinate drift: ' + (movedPoint[1] - minimumPoint[1]));
    await verify();
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => { const select = document.querySelector('[data-topology-site-select]'); for (const id of ['backbone', 'ningde', 'quanzhou', 'fuzhou']) { select.value = id; select.dispatchEvent(new Event('change', { bubbles: true })); } });
    await ready('fuzhou'); eq(await page.evaluate(() => NetworkTopology.getScene().siteId), 'fuzhou', 'Rapid switching discards stale layout results');
    eq(errors, [], 'No browser runtime errors'); eq(external, [], 'Runtime uses only local dependencies and assets');
    const denied = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await denied.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('storage denied'); }; });
    const deniedPage = await denied.newPage(); await deniedPage.goto(url); await deniedPage.locator('[data-open-site-id="fuzhou"]').first().click();
    await deniedPage.waitForFunction(() => document.querySelector('[data-network-graph]').dataset.state === 'ready');
    await drag(terminal, 0, 12, deniedPage);
    ok((await deniedPage.locator('[data-network-status]').textContent()).includes('仅在本页保留'), 'Storage denial does not claim persistence'); await denied.close();
    const unavailable = await browser.newContext(); const unavailablePage = await unavailable.newPage(); await unavailablePage.route('**/antv-g6-5.0.49/g6.min.js*', route => route.abort()); await unavailablePage.goto(url); await unavailablePage.locator('[data-open-site-id="fuzhou"]').first().click();
    await unavailablePage.waitForFunction(() => document.querySelector('[data-network-graph]').dataset.state === 'error');
    ok((await unavailablePage.locator('[data-network-status]').textContent()).includes('暂不可用'), 'Missing renderer has visible failure feedback'); await unavailable.close();
    console.log(JSON.stringify({ checks, locations: locations.length, nativeRenderer: 'G6 5.0.49', layout: 'ELK 0.12.0', errors: errors.length, externalRequests: external.length }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
