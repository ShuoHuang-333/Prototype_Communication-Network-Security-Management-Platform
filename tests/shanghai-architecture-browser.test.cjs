// Run against the local prototype with PLAYWRIGHT_MODULE and CHROME_PATH set as needed.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const expectedSites = [
  ['shanghai-ict', '上海信通公司'],
  ['shanghai-dispatch', '上海市调'],
  ['xintong-backup', '新通备调'],
  ['pudong-base', '浦东基地'],
  ['urban-base', '市区基地'],
  ['gudai-road-base', '顾戴路基地']
];
const domainLabels = {
  operations: '网管终端域',
  service: '网管服务器域',
  platform: '网络安全监测平台域',
  gateway: '网关网元域'
};

async function ready(page, siteId) {
  await page.waitForFunction(id => {
    const state = document.querySelector('[data-network-graph]').dataset.state;
    return state === 'error' || state === 'ready' && NetworkTopology.getScene()?.siteId === id;
  }, siteId);
  assert.equal(await page.locator('[data-network-graph]').getAttribute('data-state'), 'ready',
    await page.locator('[data-network-status]').textContent());
}

async function verifyLocatedAssets(page, expectedIds) {
  const located = await page.locator('[data-device-id].is-located').evaluateAll(buttons => {
    const graph = NetworkTopology.getGraph();
    return buttons.map(button => {
      const id = button.dataset.deviceId;
      const outline = getComputedStyle(button, '::after');
      const { size, radius } = graph.getNodeData(id).style;
      const zoom = graph.getZoom();
      const matchesFrame = [outline.width, outline.height, outline.borderTopLeftRadius]
        .every((value, index) => Math.abs(parseFloat(value) - [...size, radius][index] * zoom) < 0.1);
      return { id, matchesFrame, visible: outline.borderColor === 'rgb(25, 169, 154)' && outline.boxShadow !== 'none' };
    });
  });
  assert.deepEqual(located.map(asset => asset.id).sort(), expectedIds.sort());
  assert.ok(located.every(asset => asset.visible && asset.matchesFrame));
}

async function verifyCards(page) {
  const result = await page.evaluate(labels => {
    const top = [...document.querySelectorAll('[data-control-center-row] .site-card')];
    const bottom = [...document.querySelectorAll('[data-city-card-grid] .site-card')];
    const inventory = ShanghaiArchitectureInventory;
    const cards = [...top, ...bottom].map(card => {
      const bounds = card.getBoundingClientRect();
      const site = inventory.sites.find(item => item.id === card.dataset.siteId);
      const assets = inventory.getSiteAssets(site);
      const counts = Object.fromEntries(Object.entries(labels).flatMap(([key, label]) => {
        const count = assets.filter(asset => asset.domain === key).length;
        return count ? [[label, count]] : [];
      }));
      return {
        site: [site.id, card.querySelector('.site-card__name').textContent],
        bounds: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom },
        counts,
        shownCounts: Object.fromEntries([...card.querySelectorAll('.site-domain-summary')].map(summary => [
          summary.querySelector('strong').textContent, Number(summary.querySelector('b').textContent)
        ])),
        missingEncryption: !!card.querySelector('.encryption-boundary--missing'),
        issueCount: site.issues.length,
        terminalCount: assets.filter(asset => asset.type === '网管终端').length,
        encryptionCount: assets.filter(asset => asset.type === '纵向加密装置').length,
        lowEndCollectorCount: assets.filter(asset => asset.type === '监测装置' && asset.name.includes('低端')).length
      };
    });
    const viewport = document.querySelector('[data-architecture-viewport]').getBoundingClientRect();
    return { cards, topCount: top.length, bottomCount: bottom.length, viewport: viewport.toJSON() };
  }, domainLabels);

  assert.equal(result.topCount, 2);
  assert.equal(result.bottomCount, 4);
  assert.deepEqual(result.cards.map(card => card.site), expectedSites);
  assert.deepEqual(result.cards.map(card => card.encryptionCount), [1, 1, 1, 1, 1, 0]);
  assert.deepEqual(result.cards.map(card => card.issueCount), [0, 0, 0, 0, 0, 1]);
  assert.deepEqual(result.cards.slice(2).map(card => card.terminalCount), [4, 2, 2, 2]);
  assert.deepEqual(result.cards.slice(2).map(card => card.lowEndCollectorCount), [1, 1, 1, 1]);
  assert.ok(result.cards[1].counts['网络安全监测平台域'] > 0);
  for (const card of result.cards) {
    assert.deepEqual(card.shownCounts, card.counts, card.site[1] + ' counts exactly its own assets');
    assert.equal(card.missingEncryption, card.site[0] === 'gudai-road-base', card.site[1] + ' shows its encryption status');
    assert.ok(card.bounds.left >= result.viewport.left && card.bounds.right <= result.viewport.right + 1 &&
      card.bounds.bottom <= result.viewport.bottom + 1, card.site[1] + ' is visible at desktop size');
  }
  const top = result.cards.slice(0, 2).map(card => card.bounds);
  const bottom = result.cards.slice(2).map(card => card.bounds);
  assert.ok(top[0].right < top[1].left && top[0].top === top[1].top);
  assert.ok(bottom.every((card, index) => card.top > top[1].bottom && card.top === bottom[0].top &&
    (index === 0 || card.left > bottom[index - 1].right)));
}

async function verifyOverviewHover(page) {
  const card = page.locator('[data-site-id="shanghai-ict"]');
  const server = card.locator('.site-domain-summary--service');
  const tooltip = server.locator('.site-domain-tooltip');
  const terminal = card.locator('.site-domain-summary').first();
  const gateway = card.locator('.site-domain-summary').last();
  const terminalBounds = await terminal.boundingBox();
  const gatewayBounds = await gateway.boundingBox();
  await page.mouse.move(terminalBounds.x + terminalBounds.width / 2, terminalBounds.y + terminalBounds.height / 2);
  assert.ok(await tooltip.isHidden(), 'Other domains do not open the server tooltip');
  await page.mouse.move(gatewayBounds.x + gatewayBounds.width / 2, gatewayBounds.y + gatewayBounds.height / 2);
  assert.ok(await tooltip.isHidden(), 'Gateway domain does not open the server tooltip');

  const serverBounds = await server.boundingBox();
  const serverPoint = { x: serverBounds.x + serverBounds.width / 2, y: serverBounds.y + serverBounds.height / 2 };
  await page.mouse.move(serverPoint.x, serverPoint.y);
  assert.ok(await tooltip.isVisible(), 'Server tooltip appears inside the server domain');
  const ictText = await tooltip.innerText();
  assert.match(ictText, /^网管服务器\s*5 台/);
  assert.match(ictText, /在线 5\/5\s+告警 1 条/);
  assert.doesNotMatch(ictText, /浪潮/);
  const ictVendors = await tooltip.locator('.site-domain-tooltip__vendor-row').evaluateAll(rows =>
    rows.map(row => [
      row.querySelector('.site-domain-tooltip__vendor-name').textContent,
      row.querySelector('.site-domain-tooltip__vendor-count').textContent
    ])
  );
  assert.deepEqual(ictVendors, [['华为', '2 台'], ['中兴', '1 台'], ['烽火', '1 台'], ['阿朗', '1 台']]);
  assert.match(await card.locator('.site-domain-summary--service b').first().innerText(), /12/,
    'Domain total remains distinct from the number of NMS servers');
  await page.mouse.move(terminalBounds.x + terminalBounds.width / 2, terminalBounds.y + terminalBounds.height / 2);
  assert.ok(await tooltip.isHidden(), 'Server tooltip closes when the pointer leaves the server domain');

  await page.mouse.click(serverPoint.x, serverPoint.y);
  await ready(page, 'shanghai');
  await page.locator('[data-back-overview]').click();
  assert.ok(await card.locator('.site-card__open-overlay').evaluate(button => button === document.activeElement),
    'Clicking the server domain still opens the topology and returns focus to the site card');

  const dispatchServer = page.locator('[data-site-id="shanghai-dispatch"] .site-domain-summary--service');
  const dispatchTooltip = dispatchServer.locator('.site-domain-tooltip');
  const dispatchBounds = await dispatchServer.boundingBox();
  await page.mouse.move(dispatchBounds.x + dispatchBounds.width / 2, dispatchBounds.y + dispatchBounds.height / 2);
  const dispatchText = await dispatchTooltip.innerText();
  assert.match(dispatchText, /^网管服务器\s*4 台/, 'Each site displays its own server count');
  assert.doesNotMatch(dispatchText, /浪潮/);
  const dispatchVendors = await dispatchTooltip.locator('.site-domain-tooltip__vendor-row').evaluateAll(rows =>
    rows.map(row => [
      row.querySelector('.site-domain-tooltip__vendor-name').textContent,
      row.querySelector('.site-domain-tooltip__vendor-count').textContent
    ])
  );
  assert.deepEqual(dispatchVendors, [['华为', '1 台'], ['中兴', '1 台'], ['烽火', '1 台'], ['阿朗', '1 台']]);
  assert.ok(await tooltip.isHidden(), 'Only the server domain under the pointer displays a tooltip');

  const backbone = page.locator('.management-backbone');
  const router = backbone.locator('.backbone-router').first();
  assert.equal(await backbone.locator('.backbone-router use[href="assets/overview-icons.svg#router"]').count(), 4,
    'All four assets use the original overview router icon');
  assert.equal(await backbone.locator('.backbone-router img').count(), 0);
  await page.mouse.move(terminalBounds.x + terminalBounds.width / 2, terminalBounds.y + terminalBounds.height / 2);
  const normalBackground = await backbone.evaluate(element => getComputedStyle(element).backgroundColor);
  const routerBounds = await router.boundingBox();
  await page.mouse.move(routerBounds.x + routerBounds.width / 2, routerBounds.y + routerBounds.height / 2);
  assert.notEqual(await backbone.evaluate(element => getComputedStyle(element).backgroundColor), normalBackground,
    'Hovering an asset highlights the whole management network');
  assert.equal(await router.evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)',
    'The individual asset does not get a separate hover background');
  const backboneBounds = await backbone.boundingBox();
  await page.mouse.click(backboneBounds.x + 75, backboneBounds.y + 80);
  await ready(page, 'shanghai');
  const backboneAssetIds = await page.evaluate(() => ShanghaiArchitectureInventory.sites
    .flatMap(ShanghaiArchitectureInventory.getSiteAssets).filter(asset => asset.domain === 'backbone').map(asset => asset.id));
  await verifyLocatedAssets(page, backboneAssetIds);
  await page.locator('[data-back-overview]').click();
  assert.ok(await backbone.locator('.management-backbone__title').evaluate(button => button === document.activeElement),
    'Clicking empty space in the management network also opens the topology');
}

async function verifyAssetAlarm(page) {
  const asset = 'shanghai-ict-asset-terminal-01';
  const alarmIds = await page.evaluate(assetId => PlatformProvinceAlarms.list({ assetId }).map(alert => alert.id).sort(), asset);
  const badge = page.locator(`[data-topology-asset-alarms="${asset}"]`);
  assert.equal(alarmIds.length, 2);
  assert.equal(Number(await badge.textContent()), alarmIds.length);
  const highlighted = await page.evaluate(assetId => {
    const style = NetworkTopology.getGraph().getNodeData(assetId).style;
    return style.fill === getComputedStyle(document.documentElement).getPropertyValue('--color-error').trim() && style.fillOpacity > 0;
  }, asset);
  assert.ok(highlighted);
  await badge.click();
  const portrait = page.locator('[data-asset-portrait-modal]');
  assert.equal(await portrait.getAttribute('data-active-tab'), 'alerts');
  const rowIds = await portrait.locator('[data-portrait-alert-row]').evaluateAll(rows => rows.map(row => row.dataset.portraitAlertRow).sort());
  assert.deepEqual(rowIds, alarmIds);
  await portrait.locator('[data-asset-portrait-close="button"]').click();
}

async function verifyAlarmPages(page) {
  const header = page.locator('[data-header-alarm]');
  await page.waitForFunction(() => document.querySelector('[data-header-alarm]').dataset.headerAlarmId);
  const alarmId = await header.getAttribute('data-header-alarm-id');
  const expected = await page.evaluate(id => {
    const alarm = PlatformProvinceAlarms.get(id);
    return { title: alarm.title, site: alarm.siteLabel };
  }, alarmId);
  assert.match(await header.textContent(), /上海/);
  assert.equal(new URL(await header.getAttribute('href')).searchParams.get('alarmId'), alarmId);
  await header.click();
  const drawer = page.locator('[data-alarm-drawer]');
  await drawer.waitFor();
  assert.equal(await drawer.locator('[data-alarm-detail-site]').textContent(), expected.site);
  assert.match(await drawer.locator('[data-alarm-detail]').textContent(), new RegExp(expected.title));
  assert.equal(await page.locator(`[data-alarm-id="${alarmId}"]`).count(), 1);

  await page.goto(base + '/pages/security-overview/network-attack/network-attack-monitoring.html');
  const rows = page.locator('[data-attack-rows] [data-alarm-open]');
  assert.equal(await page.locator('[data-site-select]').inputValue(), 'shanghai-ict');
  const eventIds = await page.evaluate(() => PlatformProvinceAlarms.list({ siteId: 'shanghai-ict', categoryCode: 'network_attack' }).map(alert => alert.id));
  assert.deepEqual(await rows.evaluateAll(buttons => buttons.map(button => button.dataset.alarmOpen)), eventIds);
  assert.match(await page.locator('[data-attack-rows]').textContent(), /上海信通公司/);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.locator('.site-card').first().waitFor();
    assert.match(await page.locator('#architecture-title').textContent(), /上海/);
    await verifyCards(page);
    await verifyOverviewHover(page);

    const gudaiIssues = page.locator('[data-site-issues="gudai-road-base"]');
    assert.match(await gudaiIssues.textContent(), /1\s*项不合规/);
    await gudaiIssues.click();
    const issueModal = page.locator('[data-site-issues-modal="gudai-road-base"]');
    assert.match(await issueModal.textContent(), /顾戴路基地.*纵向加密/);
    await page.keyboard.press('Escape');
    assert.ok(await issueModal.isHidden());
    const overviewIssueCount = page.locator('[data-overview-issue-trigger-count]');
    assert.equal(await overviewIssueCount.textContent(), '1');
    assert.match(await page.locator('[data-backbone-overview-title]').textContent(), /传输网管网/);
    assert.equal(await page.locator('[data-backbone-overview-status]').textContent(), '未发现不合规');

    const switches = page.locator('[data-backbone-overview-track] [data-open-backbone-topology]');
    assert.equal(await switches.count(), 4);
    assert.ok((await switches.allTextContents()).every(name => name.includes('交换机')));

    const cards = page.locator('[data-open-site-id]');
    const returnButton = page.locator('[data-back-overview]');
    const overviewEntries = [...await cards.all(), page.locator('.management-backbone__title'), ...await switches.all()];
    let expectedScene;
    for (const card of overviewEntries) {
      const expectedIds = await card.evaluate(button => {
        const inventory = ShanghaiArchitectureInventory;
        const siteId = button.dataset.openSiteId;
        return inventory.sites.filter(site => !siteId || site.id === siteId)
          .flatMap(inventory.getSiteAssets)
          .filter(asset => siteId || asset.domain === 'backbone')
          .map(asset => asset.id);
      });
      await card.click();
      await ready(page, 'shanghai');
      assert.ok(expectedIds.length);
      await verifyLocatedAssets(page, expectedIds);
      assert.equal(await page.locator('[data-detail-context-title]').textContent(), '上海市通信网拓扑');
      assert.equal(page.url(), url);
      const scene = await page.evaluate(() => {
        const { nodes, edges } = NetworkTopology.getScene();
        return { nodes: nodes.map(node => [node.id, node.x, node.y]), edges: edges.map(edge => [edge.id, edge.source, edge.target]) };
      });
      expectedScene ||= scene;
      assert.equal(scene.nodes.length, 96);
      assert.ok(scene.nodes.every(([id]) => id !== 'shanghai-dispatch-asset-data-network-router'));
      assert.deepEqual(scene, expectedScene);
      await returnButton.click();
      await verifyLocatedAssets(page, []);
      assert.ok(await card.evaluate(button => button === document.activeElement));
    }

    await cards.last().click();
    await ready(page, 'shanghai');
    const topology = await page.evaluate(() => {
      const scene = NetworkTopology.getScene();
      const expected = ShanghaiArchitectureInventory.sites.flatMap(site => ShanghaiArchitectureInventory.getSiteAssets(site)
        .map(asset => [asset.id, site.id, asset.type]));
      const actual = scene.nodes.map(node => [node.id, node.group, node.type]);
      const graphNodes = new Map(scene.nodes.map(node => [node.id, node]));
      const linkKeys = new Set(scene.edges.map(edge => `${edge.source}|${edge.target}|${edge.kind}`));
      const siteLinks = ShanghaiArchitectureInventory.sites.flatMap(site => ShanghaiArchitectureInventory.getSiteLinks(site));
      const connected = new Set();
      const pending = [scene.nodes[0].id];
      while (pending.length) {
        const id = pending.pop();
        if (connected.has(id)) continue;
        connected.add(id);
        for (const edge of scene.edges) {
          if (edge.source === id) pending.push(edge.target);
          if (edge.target === id) pending.push(edge.source);
        }
      }
      return {
        groups: scene.groups.map(group => [group.id, group.name]).sort(),
        comboCount: NetworkTopology.getGraph().getComboData().length,
        connectedCount: connected.size,
        actual: actual.sort(),
        expected: expected.sort(),
        visibleNodeCount: NetworkTopology.getGraph().getNodeData().length,
        nodeCount: scene.nodes.length,
        missingLocalLinks: siteLinks.filter(edge => !linkKeys.has(`${edge.sourceId}|${edge.targetId}|${edge.kind}`)),
        invalidPositions: scene.nodes.filter(node => !NetworkTopologyLayout.validPosition(scene, node.id, node.x, node.y)).map(node => node.id),
        invalidLinks: scene.edges.filter(edge => {
          const source = graphNodes.get(edge.source);
          const target = graphNodes.get(edge.target);
          const pointMatches = (point, port) => port && point[0] === port[0] && point[1] === port[1];
          return !pointMatches(edge.points[0], source?.ports[edge.sourceSide]) ||
            !pointMatches(edge.points.at(-1), target?.ports[edge.targetSide]);
        }).map(edge => edge.id)
      };
    });
    assert.deepEqual(topology.groups, [...expectedSites].sort());
    assert.equal(topology.comboCount, 0);
    assert.equal(topology.connectedCount, topology.nodeCount);
    assert.deepEqual(topology.actual, topology.expected);
    assert.equal(topology.visibleNodeCount, topology.nodeCount);
    assert.deepEqual(topology.missingLocalLinks, []);
    assert.deepEqual(topology.invalidPositions, []);
    assert.deepEqual(topology.invalidLinks, []);
    await verifyAssetAlarm(page);
    await returnButton.click();
    await verifyAlarmPages(page);

    await page.setViewportSize({ width: 666, height: 724 });
    await page.goto(url);
    await page.locator('[data-open-site-id="gudai-road-base"]').click();
    await ready(page, 'shanghai');
    await returnButton.click();
    assert.ok(await page.locator('[data-open-site-id="gudai-road-base"]').evaluate(button => button === document.activeElement));

    await page.goto(url + '?spec=1');
    assert.deepEqual(await page.locator('.site-card__name').allTextContents(), expectedSites.map(([, label]) => label));
    const switchIcon = switches.nth(2);
    await switchIcon.evaluate(button => button.addEventListener('click', () => {
      button.dataset.overviewScrollLeft = document.getElementById('prototype-viewport').scrollLeft;
    }, { once: true }));
    await switchIcon.click();
    await ready(page, 'shanghai');
    const located = page.locator('[data-device-id].is-located');
    assert.equal(await located.count(), 4);
    const visible = await located.evaluateAll(buttons => buttons.every(button => {
      const bounds = button.getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= window.innerWidth;
    }));
    assert.ok(visible, 'All four highlighted devices are in view on narrow screens');
    await page.waitForTimeout(4000);
    assert.equal(await located.count(), 4, 'The outline remains visible during the five-second interval');
    await located.first().waitFor({ state: 'detached', timeout: 2000 });
    assert.equal(await located.count(), 0);
    assert.equal(await page.locator('[data-network-graph]').getAttribute('data-node-count'), '96');
    await returnButton.click();
    assert.equal(await page.locator('#prototype-viewport').evaluate(viewport => viewport.scrollLeft),
      Number(await switchIcon.getAttribute('data-overview-scroll-left')));
    assert.deepEqual(errors, []);
    console.log('Verified Shanghai architecture cards, temporary asset outline glow, connected topology and shared alarm links.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
