// Real-browser acceptance for the shared province topology and the router-only view.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8874';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html?region=fujian';
const storageKey = 'communication-network-layout-g6-v5';
const firstAsset = 'fuzhou-asset-terminal-01';
const router = 'backbone-router-core-a';

async function ready(page, id = 'province') {
  await page.waitForFunction(siteId => document.querySelector('[data-network-graph]').dataset.state === 'ready' &&
    NetworkTopology.getScene()?.siteId === siteId, id);
}

async function position(page, id) {
  return page.evaluate(id => {
    const graph = NetworkTopology.getGraph(), node = NetworkTopology.getScene().nodes.find(item => item.id === id);
    const host = document.querySelector('[data-network-graph]'), bounds = host.getBoundingClientRect();
    const [x, y] = graph.getViewportByCanvas([node.x, node.y]);
    return [bounds.left + x * bounds.width / host.clientWidth, bounds.top + y * bounds.height / host.clientHeight];
  }, id);
}

async function drag(page, id, dx, dy) {
  const [x, y] = await position(page, id);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(120);
}

async function verifyScene(page) {
  const result = await page.evaluate(() => {
    const scene = NetworkTopology.getScene(), graph = NetworkTopology.getGraph(), failures = [];
    const check = (ok, message) => { if (!ok) failures.push(message); };
    const byId = new Map(scene.nodes.map(node => [node.id, node]));
    const inventory = PlatformSiteInventory;
    const expectedAssets = new Map();
    const expectedLinks = Array.from(document.querySelectorAll('[data-backbone-link-id]'), line => [
      line.dataset.backboneLinkId, line.dataset.sourceId, line.dataset.targetId, 'physical'
    ]);
    if (scene.province) {
      for (const site of inventory.sites) {
        const ids = new Map();
        for (const asset of inventory.getSiteAssets(site).filter(asset => asset.type !== '网关网元')) {
          const prefix = site.id === 'fuzhou' ? 'core' : (site.id === 'fuzhou-city' ? 'fuzhou' : site.id) + '-pe';
          const suffix = asset.templateId.endsWith('-01') ? '-a' : '-b';
          const id = asset.type === '路由器' ? 'backbone-router-' + prefix + suffix : asset.id;
          ids.set(asset.templateId, id);
          expectedAssets.set(id, asset);
          check(byId.get(id)?.group === site.id, 'Asset is present at its original site: ' + id);
        }
        for (const edge of inventory.getSiteLinks(site)) {
          const source = ids.get(edge.source), target = ids.get(edge.target);
          if (source && target) expectedLinks.push([site.id + '-' + edge.id, source, target, edge.kind]);
        }
      }
      check(expectedAssets.size === 173 && scene.nodes.length === 173, 'Asset total is 173');
      check(scene.edges.length === 203, 'Connection total is 203');
      check(scene.groups.length === 10 && scene.groups.every(group => group.kind === 'site'), 'Only company labels organize the diagram');
      check(!scene.nodes.some(node => node.type === '网关网元' || node.missing), 'Gateway elements and placeholders are absent');
      check(!byId.has('ningde-asset-log-audit-server') && !byId.has('quanzhou-asset-encryption-02'), 'Recorded missing equipment stays absent');
      check(!scene.edges.some(edge => edge.target === 'backbone-router-quanzhou-pe-b' &&
        edge.source.startsWith('quanzhou-asset-')), 'No fabricated local bypass reaches Quanzhou PE-B');
    } else {
      check(scene.backbone && scene.nodes.every(node => node.routerRole), 'Independent view contains only routers');
      check(scene.nodes.length === 20 && scene.edges.length === 31, 'Original router-only counts are preserved');
      check(JSON.stringify(scene.edges[0].points) !== JSON.stringify(scene.edges[1].points), 'Parallel core links stay distinct');
    }
    const key = parts => parts.join('|');
    check(JSON.stringify(scene.edges.map(edge => key([edge.id, edge.source, edge.target, edge.kind])).sort()) ===
      JSON.stringify(expectedLinks.map(key).sort()), 'Declared visible links retain their IDs, endpoints and kinds');
    check(graph instanceof G6.Graph && graph.getNodeData().length === scene.nodes.length, 'G6 renders every node once');
    check(graph.getComboData().every(group => !group.style.lineWidth && group.style.fill === 'transparent'), 'No domain frames');
    if (scene.province) check(graph.getComboData().every(group => !group.style.label && !group.style.labelText), 'Province canvas omits company name labels');
    const stats = document.querySelector('.topology-asset-stats');
    const labels = [...stats.querySelectorAll('dt')].map(node => node.textContent.trim());
    const counts = [...stats.querySelectorAll('[data-topology-asset-count]')].map(node => Number(node.textContent));
    const graphBounds = document.querySelector('[data-network-graph]').getBoundingClientRect();
    const viewportBounds = document.querySelector('[data-topology-viewport]').getBoundingClientRect();
    const statsBounds = stats.getBoundingClientRect();
    check(labels.join('|') === '未知资产|主机设备|安防设备|网络设备|传输设备', 'Five asset categories appear in order');
    check(counts.join('|') === (scene.province ? '0|59|26|88|0' : '0|0|0|20|0'), 'Asset counts match the current topology scope');
    check(counts.reduce((sum, value) => sum + value, 0) === scene.nodes.length, 'Asset counts cover all graph nodes');
    check(getComputedStyle(stats).position === 'absolute' &&
      statsBounds.left >= graphBounds.left && statsBounds.right <= graphBounds.right &&
      statsBounds.top >= graphBounds.top && statsBounds.bottom <= graphBounds.bottom &&
      Math.abs(viewportBounds.width - document.querySelector('.detail-context-bar').getBoundingClientRect().width) < 1,
      'Asset cards overlay the full-width topology canvas');
    check(stats.querySelectorAll('img').length === 5 && [...stats.querySelectorAll('img')].every(img => img.naturalWidth > 0),
      'All five asset icons load');
    const alarms = PlatformProvinceAlarms.list();
    const errorColor = getComputedStyle(document.documentElement).getPropertyValue('--color-error').trim();
    for (const node of scene.nodes) {
      const style = graph.getNodeData(node.id).style;
      const symbol = (expectedAssets.get(node.id)?.symbol || 'city-icon-router').replace(/^city-icon-/, '');
      const icon = SiteTopologyIconGeometry.icons[symbol].file.split('/').at(-1);
      const expectedCount = alarms.filter(alarm => alarm.assetIds.includes(node.id)).length;
      const badge = document.querySelector('[data-topology-asset-alarms="' + node.id + '"]');
      check(style.iconSrc === 'assets/topology-icons/' + icon, 'Original SVG icon: ' + node.id);
      check(!style.label, 'Asset names use the original tooltip behavior: ' + node.id);
      check(node.alarmCount === expectedCount && Number(badge?.textContent || 0) === expectedCount, 'Exact scoped alarm count: ' + node.id);
      check(style.fillOpacity === (expectedCount ? .08 : 1), 'Original alarm background opacity: ' + node.id);
      check(!expectedCount || style.fill === errorColor, 'Alarmed asset is red: ' + node.id);
      check(NetworkTopologyLayout.validPosition(scene, node.id, node.x, node.y), 'Node fits without collision: ' + node.id);
      if (badge) {
        const [x, y] = graph.getViewportByCanvas([node.rect[0] + node.rect[2], node.rect[1]]);
        check(Math.abs(parseFloat(badge.style.left) - x) < .1 && Math.abs(parseFloat(badge.style.top) - y) < .1,
          'Alarm control is anchored to its device: ' + node.id);
      }
    }
    for (const edge of scene.edges) {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      check(JSON.stringify(edge.points[0]) === JSON.stringify(source.ports[edge.sourceSide]) &&
        JSON.stringify(edge.points.at(-1)) === JSON.stringify(target.ports[edge.targetSide]), 'Existing connection uses device ports: ' + edge.id);
      for (let i = 1; i < edge.points.length; i++) {
        const a = edge.points[i - 1], b = edge.points[i];
        check(a[0] === b[0] || a[1] === b[1], 'Route is orthogonal: ' + edge.id);
        for (const node of scene.nodes) {
          if (node.id === edge.source && i === 1 || node.id === edge.target && i === edge.points.length - 1) continue;
          check(!NetworkTopologyLayout.intersects(a, b, node.rect), 'Connection avoids unrelated devices: ' + edge.id + '/' + node.id);
        }
      }
    }
    return failures;
  });
  assert.deepEqual(result, [], 'Geometry, icons, original links and alarm states agree');
}

async function openAssetAlarm(page, id) {
  const badge = page.locator('[data-topology-asset-alarms="' + id + '"]');
  const expected = await page.evaluate(assetId => PlatformProvinceAlarms.list({ assetId }).map(alert => alert.id).sort(), id);
  assert.ok(expected.length, 'Fixture has associated security alarms');
  assert.equal(Number(await badge.innerText()), expected.length);
  await badge.click();
  const portrait = page.locator('[data-asset-portrait-modal]');
  assert.equal(await portrait.getAttribute('data-active-tab'), 'alerts');
  const alerts = portrait.locator('[data-unified-alarm-view]');
  assert.equal(await alerts.getAttribute('data-asset-id'), id);
  assert.equal(await alerts.locator('thead th').count(), 16);
  assert.equal(await alerts.locator('[data-content-size]').inputValue(), '20');
  assert.deepEqual(await alerts.locator('[data-portrait-alert-row]').evaluateAll(rows => rows.map(row => row.dataset.portraitAlertRow).sort()), expected);
  assert.equal(await page.locator('[role="dialog"]:visible').count(), 1);
  await portrait.locator('[data-asset-portrait-close="button"]').click();
  assert.ok(await badge.evaluate(node => document.activeElement === node));
}

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (!request.url().startsWith(base) && !/^(data|blob):/.test(request.url())) external.push(request.url()); });
    await page.goto(url);

    const cards = page.locator('[data-open-site-id]');
    const companies = await cards.evaluateAll(nodes => nodes.map(node => node.dataset.openSiteId).sort());
    assert.deepEqual(companies, await page.evaluate(() => PlatformSiteInventory.sites.map(site => site.id).sort()));
    assert.equal(await page.locator('.site-card [data-open-domain], .architecture-tools').count(), 0);
    const dispatch = page.locator('.site-card[data-site-id="fuzhou"]');
    const background = () => dispatch.evaluate(card => getComputedStyle(card).backgroundColor);
    const initialBackground = await background();
    await dispatch.locator('[data-open-site-id]').hover();
    assert.notEqual(await background(), initialBackground, 'The whole dispatch card is highlighted');
    const overviewTransform = () => page.locator('[data-architecture-canvas]').evaluate(canvas => getComputedStyle(canvas).transform);
    const initialTransform = await overviewTransform();
    await page.locator('[data-architecture-viewport]').dispatchEvent('wheel', { ctrlKey: true, deltaY: -100 });
    assert.equal(await overviewTransform(), initialTransform);

    const identity = () => page.evaluate(() => {
      const scene = NetworkTopology.getScene();
      return { nodes: scene.nodes.map(node => [node.id, node.x, node.y]), links: scene.edges.map(edge => [edge.id, edge.source, edge.target]) };
    });
    let provinceScene;
    for (const card of await cards.all()) {
      await card.click();
      await ready(page);
      assert.equal(await page.locator('[data-detail-context-title]').innerText(), '福建省通信网拓扑');
      const current = await identity();
      provinceScene ||= current;
      assert.deepEqual(current, provinceScene, 'Every company enters the same whole-province graph');
      assert.equal(page.url(), url);
      await page.locator('[data-back-overview]').click();
      assert.ok(await card.evaluate(button => document.activeElement === button), 'Returning restores focus to the company entry');
    }

    await cards.first().click();
    await ready(page);
    await verifyScene(page);
    const routerIdentity = () => page.evaluate(() => NetworkTopology.getScene().nodes.filter(node => node.routerRole)
      .map(node => [node.id, node.fullName, node.managementIp]).sort((left, right) => left[0].localeCompare(right[0])));
    const provinceRouters = await routerIdentity();

    const [x, y] = await position(page, firstAsset);
    await page.mouse.move(x, y);
    await page.locator('[data-network-tooltip]').waitFor({ state: 'visible' });
    assert.match(await page.locator('[data-network-tooltip-name]').innerText(), /福建省信通公司.*网管终端 01/);
    await page.mouse.click(x, y, { button: 'right' });
    await page.locator('[data-asset-menu-action="portrait"]').click();
    await page.locator('[data-asset-portrait-tab="model"]').click();
    assert.ok(await page.locator('[data-asset-portrait-content]').isVisible());
    await page.locator('[data-asset-portrait-close="button"]').click();
    for (const id of [firstAsset, 'ningde-asset-server-02', 'quanzhou-asset-encryption-01']) await openAssetAlarm(page, id);

    const filterTabs = page.locator('[data-topology-filter-tabs] button');
    assert.deepEqual(await filterTabs.allTextContents(), ['资产', '连线']);
    const [assetTab, linksTab] = await Promise.all((await filterTabs.all()).map(button => button.boundingBox()));
    assert.equal(assetTab.x, linksTab.x);
    assert.ok(linksTab.y > assetTab.y + assetTab.height, 'The buttons stack with a gap');
    const viewBeforeTools = await page.evaluate(() => NetworkTopology.getView());
    const tools = page.locator('[data-topology-management]');
    for (const [index, title, total] of [[0, '资产数据', 173], [1, '连接关系管理', 203]]) {
      const button = filterTabs.nth(index);
      assert.equal(await button.evaluate(node => getComputedStyle(node).writingMode), 'vertical-rl');
      await button.click();
      assert.ok(await tools.getByRole('dialog', { name: title }).isVisible());
      assert.equal(await tools.locator('[data-content-total]').textContent(), '总共 ' + total + ' 条数据');
      assert.equal(await tools.locator('[data-content-size]').inputValue(), '20');
      await page.keyboard.press('Escape');
      assert.ok(await tools.isHidden());
      assert.ok(await button.evaluate(node => node === document.activeElement));
    }
    assert.deepEqual(await page.evaluate(() => NetworkTopology.getView()), viewBeforeTools);
    assert.deepEqual(await identity(), provinceScene);

    const nodeY = id => page.evaluate(id => NetworkTopology.getScene().nodes.find(node => node.id === id).y, id);
    const beforeDrag = await nodeY(firstAsset);
    await drag(page, firstAsset, 0, 12);
    const afterDrag = await nodeY(firstAsset);
    assert.ok(afterDrag > beforeDrag, 'Dragging moves the original node and routes its links');
    assert.ok(await page.evaluate(({ key, assetId }) => !!JSON.parse(localStorage.getItem(key)).province[assetId], { key: storageKey, assetId: firstAsset }));
    await page.reload();
    await page.locator('[data-site-issues="ningde"]').click();
    const siteIssues = page.locator('[data-site-issues-modal="ningde"]');
    assert.ok(await siteIssues.getByText('缺乏日志审计服务器', { exact: true }).isVisible());
    assert.equal(await siteIssues.locator('.site-issue-details button, .site-issue-details a').count(), 0);
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('[data-site-issues="ningde"]').evaluate(node => node === document.activeElement));

    const drawer = page.locator('[data-overview-issues-drawer]');
    const issueCards = drawer.locator('article.issue-card');
    await page.locator('[data-overview-issues-open]').click();
    assert.equal(await issueCards.count(), 3);
    assert.equal(await drawer.locator('button.issue-card, .issue-card button, .issue-card a').count(), 0);
    await issueCards.first().click();
    assert.ok(await drawer.isVisible());
    assert.ok(await page.locator('[data-topology-detail-view]').isHidden());
    await page.keyboard.press('Escape');

    await page.locator('[data-open-site-id="ningde"]').click();
    await ready(page);
    assert.equal(await nodeY(firstAsset), afterDrag, 'Province layout is shared across entrances and survives reload');

    await page.locator('[data-detail-status]').click();
    assert.equal(await page.locator('[data-overview-issue-count]').innerText(), '3');
    const beforeIssue = await page.evaluate(() => NetworkTopology.getView());
    await issueCards.nth(1).click();
    assert.ok(await drawer.isVisible());
    assert.deepEqual(await page.evaluate(() => NetworkTopology.getView()), beforeIssue);
    assert.equal(await page.locator('[data-topology-site-select]').count(), 0);
    assert.equal(await page.locator('[data-detail-context-title]').innerText(), '福建省通信网拓扑');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('[data-detail-status]').evaluate(node => node === document.activeElement));
    await page.locator('[data-back-overview]').click();

    await page.locator('.backbone-router').first().click();
    await ready(page, 'backbone');
    assert.ok(await page.locator('[data-topology-filter-tabs]').isHidden());
    await verifyScene(page);
    assert.deepEqual(await routerIdentity(), provinceRouters);
    const routerBefore = await nodeY(router);
    await drag(page, router, 0, 12);
    assert.ok(await nodeY(router) > routerBefore, 'Router-only view retains native dragging');
    await page.locator('[data-device-id="' + router + '"]').press('Shift+F10');
    assert.deepEqual(await page.locator('[data-asset-menu-action]').allTextContents(), ['资产画像', '资产测绘', '安全评估', '节点信息', '节点确认']);
    await page.locator('[data-asset-menu-action="node-confirm"]').click();
    await page.locator('[data-business-select]').first().check();
    await page.locator('[data-business-confirm-submit]').click();
    await page.waitForFunction(id => NetworkTopology.getGraph().getNodeData(id).style.badges[0].text === '✓', router);
    await page.locator('[data-topology-business-close="button"]').click();
    await page.locator('[data-back-overview]').click();
    await cards.first().click();
    await ready(page);
    assert.equal(await page.evaluate(id => NetworkTopology.getGraph().getNodeData(id).style.badges[0].text, router), '✓');
    const routerLayoutY = await nodeY(router);
    assert.notEqual(routerLayoutY, await page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)).backbone[id].y, { key: storageKey, id: router }));
    await drag(page, router, 0, 12);
    assert.ok(await nodeY(router) > routerLayoutY, 'Province router can move within its plane without changing router identity');

    // Source updates add and clear the marker on the existing canvas node.
    const routerAlarm = page.locator('[data-topology-asset-alarms="' + router + '"]');
    const checkedRecord = await page.evaluate(assetId => {
      const key = 'network-backbone-topology-business-v1';
      const original = localStorage.getItem(key);
      const state = JSON.parse(original);
      state.baselines = [{ id: 'browser-topology-alarm', assetId, CIID: 'H94-01', applicable: true, ISCHECK: 2, CHECKITEMNAME: '管理访问配置' }];
      localStorage.setItem(key, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('platform-alarms-source-changed'));
      return original;
    }, router);
    await routerAlarm.waitFor({ state: 'visible' });
    await openAssetAlarm(page, router);
    assert.equal(await page.evaluate(id => NetworkTopology.getGraph().getNodeData(id).style.fillOpacity, router), .08);
    await page.evaluate(original => {
      localStorage.setItem('network-backbone-topology-business-v1', original);
      window.dispatchEvent(new CustomEvent('platform-alarms-source-changed'));
    }, checkedRecord);
    await routerAlarm.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(id => NetworkTopology.getGraph().getNodeData(id).style.fillOpacity, router), 1);

    await page.setViewportSize({ width: 1000, height: 700 });
    await page.waitForFunction(() => document.querySelector('#prototype-canvas').style.transform === 'scale(0.68)');
    await openAssetAlarm(page, firstAsset);
    await page.evaluate(() => {
      for (const selector of ['.backbone-router', '[data-open-site-id]', '.backbone-router', '[data-open-site-id]']) {
        document.querySelector('[data-back-overview]').click();
        document.querySelector(selector).click();
      }
    });
    await ready(page);
    assert.deepEqual(errors, [], 'No browser runtime errors');
    assert.deepEqual(external, [], 'Runtime loads only local dependencies and assets');

    const unavailable = await browser.newPage();
    await unavailable.route('**/antv-g6-5.0.49/g6.min.js*', route => route.abort());
    await unavailable.goto(url);
    await unavailable.locator('[data-open-site-id="fuzhou"]').click();
    await unavailable.waitForFunction(() => document.querySelector('[data-network-graph]').dataset.state === 'error');
    assert.match(await unavailable.locator('[data-network-status]').textContent(), /暂不可用/);
    console.log('Verified all 10 company entries, 173 assets, 203 links, alarm and confirmation badges, shared layout, and independent router topology.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
