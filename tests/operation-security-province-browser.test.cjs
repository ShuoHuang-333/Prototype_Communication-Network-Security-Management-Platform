const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.env.OPERATION_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/operation-security/operation-security-monitoring.html';
let checks = 0;
const errors = [];

function equal(actual, expected, message) {
  assert.deepEqual(actual, expected, message);
  checks++;
}

function check(condition, message) {
  assert.ok(condition, message);
  checks++;
}

async function selectEnums(page, index, values) {
  await page.locator('[data-operation-head] [data-tcc-filter="' + index + '"]').click();
  const editor = page.locator('.table-header-filter-panel');
  for (const input of await editor.locator('[name="choices"]').all()) {
    await input.setChecked(values.includes(await input.inputValue()));
  }
  await editor.locator('button[type="submit"]').click();
}

async function checkHeaderFit(page) {
  const overlapping = await page.locator('[data-operation-head] .table-header-cell').evaluateAll(cells => cells.filter(cell => {
    const label = cell.querySelector(':scope > span').getBoundingClientRect();
    const actions = cell.querySelector('.table-header-actions').getBoundingClientRect();
    return label.right > actions.left + 0.5;
  }).map(cell => cell.innerText));
  equal(overlapping, [], 'column labels fit beside their controls');
}

async function readKpis(page) {
  return page.locator('[data-operation-kpis] .monitor-kpi').evaluateAll(cards => cards.map(card => [
    card.querySelector('.monitor-kpi__label').textContent.trim(),
    card.querySelector('.monitor-kpi__value').textContent.trim()
  ]));
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  });
  try {
    for (const width of [1920, 666]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1920 ? 1080 : 723 } });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.stack));
      await page.goto(url + '?region=fujian&site=ningde&keep=ok#runtime');
      await page.waitForSelector('[data-operation-asset]');
      const scope = await page.evaluate(() => {
        const inventory = window.SecurityMonitoringDemo.inventory;
        const assets = inventory.sites.flatMap(site => inventory.getSiteAssets(site));
        const countTypes = types => assets.filter(asset => types.includes(asset.type)).length;
        return {
          total: assets.length,
          hosts: countTypes(['主机', '服务器', '网管服务器', '工作站', '终端', '网管终端']),
          networks: countTypes(['交换机', '路由器']),
          security: countTypes(['防火墙', '纵向加密装置', 'IDS', '入侵检测设备', '入侵检测系统', 'IPS', '入侵防御设备', '入侵防御系统', '堡垒机', '运维审计设备', '运维网关', '监测装置', '安全数据采集设备', '网络安全监测装置', '网络流量恶意代码监测采集装置']),
          transmission: countTypes(['网关网元']),
          regions: inventory.sites.map(site => inventory.getSiteLabel(site))
        };
      });
      const expectedKpis = [
        ['全省资产', scope.total + ' 台'],
        ['主机', scope.hosts + ' 台'],
        ['网络设备', scope.networks + ' 台'],
        ['安防设备', scope.security + ' 台'],
        ['传输网元设备', scope.transmission + ' 台']
      ];
      const location = new URL(page.url());
      equal(location.searchParams.has('site'), false, 'legacy regional scope is removed');
      equal(location.searchParams.get('keep'), 'ok', 'unrelated query parameters remain usable');
      equal(location.hash, '#runtime', 'hash is preserved');
      equal(await page.locator('#operation-list-title').innerText(), '工作站/服务器', 'entry opens the host metric view');
      equal(await page.locator('[data-site-select], [data-operation-search], [data-operation-view-hint], [data-operation-view="all"]').count(), 0, 'redundant controls and overview are removed');
      equal(await page.locator('[data-operation-asset]').count(), 20, 'default page size is 20');
      check((await page.locator('[data-operation-count]').innerText()).includes(scope.hosts + ' / ' + scope.hosts), 'host count covers the province');
      equal(await readKpis(page), expectedKpis, 'asset statistics use the five requested provincial scopes');
      equal(await page.locator('[data-operation-asset-nav] h4').allTextContents(), ['主机', '网络设备', '安防设备', '传输设备'], 'asset navigation uses the requested group names');
      equal((await page.locator('[data-operation-view="host"] span').innerText()), '工作站/服务器', 'host navigation uses the requested name');
      equal((await page.locator('[data-operation-view="monitoring"] span').innerText()), '监测装置', 'monitoring navigation uses the requested name');
      equal(Number(await page.locator('[data-operation-view="host"] strong').innerText()), scope.hosts, 'host card and navigation cover workstations, servers, and terminals');
      equal(Number(await page.locator('[data-operation-view="switch"] strong').innerText()) + Number(await page.locator('[data-operation-view="router"] strong').innerText()), scope.networks, 'network card matches the asset navigation');
      equal(Number(await page.locator('[data-operation-view="gateway"] strong').innerText()), scope.transmission, 'transmission card matches gateway network elements');
      const securityNavCount = await page.locator('[data-operation-view="firewall"] strong, [data-operation-view="encryption"] strong, [data-operation-view="ids"] strong, [data-operation-view="ips"] strong, [data-operation-view="bastion"] strong, [data-operation-view="monitoring"] strong, [data-operation-view="collector"] strong').allTextContents();
      equal(securityNavCount.reduce((sum, count) => sum + Number(count), 0), scope.security, 'security card matches the asset navigation');
      const fields = await page.locator('[data-operation-head] th').allTextContents();
      for (const field of ['所属区域', '在线状态', 'CPU使用率', '物理内存使用率']) {
        check(fields.includes(field), field + ' is visible on entry');
      }
      const aligned = await page.evaluate(() => {
        const title = document.querySelector('#operation-list-title').getBoundingClientRect();
        const filter = document.querySelector('[data-operation-filter]').getBoundingClientRect();
        return Math.abs(title.y + title.height / 2 - filter.y - filter.height / 2) < 1;
      });
      check(aligned, 'title aligns with filter actions');
      await checkHeaderFit(page);
      equal(await page.locator('.operation-time time span').evaluateAll(nodes => [...new Set(nodes.map(node => getComputedStyle(node).fontSize))]), ['14px'], 'date and time have the same body font size');

      // Replacing a focused, dirty number input can dispatch change during blur.
      const jump = page.locator('[data-operation-pagination="list"] [data-page-jump]');
      await jump.fill('999');
      await jump.press('Enter');
      equal(await page.locator('[data-operation-pagination="list"] .operation-current-page').innerText(), String(Math.ceil(scope.hosts / 20)), 'Enter commits a valid clamped page');
      await page.locator('[data-operation-reset]').click();
      await selectEnums(page, 2, [scope.regions[0], scope.regions[1]]);
      const selected = await page.locator('[data-operation-asset] td:nth-child(3)').allTextContents();
      check(selected.every(region => [scope.regions[0], scope.regions[1]].includes(region)), 'multi-select region filter stays scoped');
      equal(await readKpis(page), expectedKpis, 'table filters do not narrow provincial statistics');

      await page.locator('[data-operation-view="monitoring"]').click();
      equal(await page.locator('#operation-list-title').innerText(), '监测装置', 'monitoring list uses its navigation name');
      await page.locator('[data-operation-view="firewall"]').click();
      equal(await page.locator('#operation-list-title').innerText(), '防火墙', 'firewall title uses its short asset name');
      equal(await readKpis(page), expectedKpis, 'changing asset views does not narrow provincial statistics');
      const firewallFields = await page.locator('[data-operation-head] th').allTextContents();
      for (const field of ['应用运行状态', '主备', '应用CPU使用率', '应用内存使用率']) {
        check(firewallFields.includes(field), field + ' has a dedicated column');
      }
      for (const id of ['app.status', 'app.primary', 'app.cpu', 'app.memory']) {
        equal(await page.locator('[data-operation-metric="' + id + '"]').first().evaluate(node => node.closest('td').querySelectorAll('[data-operation-metric]').length), 1, id + ' occupies its own cell');
      }
      await checkHeaderFit(page);
      const atomic = await page.evaluate(() => Object.values(window.OperationMetricCatalog.tableColumns).flat().every(column => !column.ids || column.ids.length === 1));
      check(atomic, 'all asset templates give independent fields their own columns');
      const cards = page.locator('[data-operation-kpis] .monitor-kpi');
      const cardLayout = await cards.evaluateAll(nodes => nodes.map(card => {
        const heading = card.querySelector('.monitor-kpi__heading').getBoundingClientRect();
        const rate = card.querySelector('.monitor-kpi__rate').getBoundingClientRect();
        const track = card.querySelector('.monitor-kpi__track').getBoundingClientRect();
        return { width:card.getBoundingClientRect().width, aligned:Math.abs(rate.right - heading.right) < 0.5 && Math.abs(track.width - heading.width) < 0.5 && heading.width > 190 };
      }));
      check(cardLayout[0].width > cardLayout[1].width && cardLayout.every(card => card.aligned), 'summary is wider and each online rate and track span their card columns');
      const cardStatus = (scope, status) => page.locator(`[data-operation-kpi-scope="${scope}"][data-operation-kpi-status="${status}"]`);
      const rowIds = () => page.locator('[data-operation-asset]').evaluateAll(rows => rows.map(row => row.dataset.operationAsset));
      const onlineNetwork = cardStatus('network', 'online');
      await onlineNetwork.press('Space');
      equal(await onlineNetwork.getAttribute('aria-pressed'), 'true', 'keyboard selects a card status');
      equal(await page.locator('#operation-list-title').innerText(), '网络设备', 'card switches to the whole network group');
      const networkRows = await page.locator('[data-operation-asset]').evaluateAll(rows => rows.map(row => [row.cells[1].textContent, row.cells[3].textContent]));
      check(networkRows.length === 20 && networkRows.every(([type, status]) => ['交换机', '路由器'].includes(type) && status === '在线'), 'network results are paged and scoped to online network assets');
      const expectedIssues = await page.evaluate(() => Object.entries(window.OperationRuntimeSnapshot.records).filter(([, data]) => data.online?.value && data.metrics['asset.application']?.value).map(([id]) => id));
      const abnormal = cardStatus('all', 'abnormal');
      await abnormal.click();
      equal(await rowIds(), expectedIssues, 'abnormal card links to the current reported anomalies');
      equal(await abnormal.locator('strong').innerText(), String(expectedIssues.length), 'abnormal card count agrees with table scope');
      equal(await cardStatus('security', 'abnormal').count(), 0, 'security card omits the abnormal count');
      await page.locator('[data-operation-clear-kpi]').click();
      equal(await page.locator('#operation-list-title').innerText(), '防火墙', 'clearing the card restores the prior category');
      equal(await abnormal.getAttribute('aria-pressed'), 'false', 'clearing the card removes selection');

      const expectedGatewayStatuses = await page.evaluate(() => {
        const inventory = window.SecurityMonitoringDemo.inventory;
        const assets = inventory.sites.flatMap(site => inventory.getSiteAssets(site)).filter(asset => asset.type === '网关网元');
        const active = new Set(window.PlatformProvinceAlarms.list().filter(alarm => alarm.status !== '处置完成').flatMap(alarm => alarm.assetIds));
        window.OperationRuntimeSnapshot.records[assets[0].id].nmsSynced = true;
        window.dispatchEvent(new Event('operation-runtime-updated'));
        return assets.map((asset, index) => [asset.id, active.has(asset.id) ? '有告警' : '无告警', index === 0 ? '已同步' : '未同步']);
      });
      await page.locator('[data-operation-view="gateway"]').click();
      equal((await page.locator('[data-operation-head] th').allTextContents()).slice(4,6), ['告警状态', '网管同步状态'], 'gateway summary uses the two status columns');
      equal(await page.locator('[data-operation-asset]').evaluateAll(rows => rows.map(row => [row.dataset.operationAsset, row.cells[4].textContent, row.cells[5].textContent])), expectedGatewayStatuses.slice(0,20), 'gateway status cells use direct alarms and explicit synchronization');
      await selectEnums(page, 5, ['已同步']);
      equal(await rowIds(), [expectedGatewayStatuses[0][0]], 'synchronization filter matches the explicit positive state');
      await page.locator('[data-operation-reset]').click();
      const alarmStatus = expectedGatewayStatuses[0][1];
      await selectEnums(page, 4, [alarmStatus]);
      equal(await rowIds(), expectedGatewayStatuses.filter(row => row[1] === alarmStatus).map(row => row[0]).slice(0,20), 'alarm filter matches the displayed alarm status');
      await page.locator('[data-operation-view="firewall"]').click();
      if (width === 666) {
        await page.waitForFunction(() => getComputedStyle(document.querySelector('#prototype-canvas')).transform.includes('0.68'));
        check(await page.locator('[data-operation-scroll]').evaluate(node => node.scrollWidth > node.clientWidth), 'wide metrics scroll inside the scaled table');
      }

      // A monitoring asset can move between security subviews without changing the security total.
      await page.evaluate(() => {
        const inventory = window.SecurityMonitoringDemo.inventory;
        const asset = inventory.sites.flatMap(site => inventory.getSiteAssets(site)).find(item => item.type === '监测装置');
        const input = window.OperationRuntimeSnapshot.records[asset.id];
        window.operationKpiTestInput = { input, previousProfile: input.profile };
        input.profile = 'collector';
        window.dispatchEvent(new Event('operation-runtime-updated'));
      });
      equal(await readKpis(page), expectedKpis, 'security total stays stable when a device moves to the collector subview');
      equal(await page.locator('[data-operation-view="monitoring"] strong').innerText(), '0', 'monitoring subview releases the collector asset');
      equal(await page.locator('[data-operation-view="collector"] strong').innerText(), '1', 'collector subview receives the asset');
      await page.evaluate(() => {
        const { input, previousProfile } = window.operationKpiTestInput;
        if (previousProfile === undefined) delete input.profile;
        else input.profile = previousProfile;
        delete window.operationKpiTestInput;
        window.dispatchEvent(new Event('operation-runtime-updated'));
      });

      // Add a known workstation and an unclassified type to check live counts and fallback scope.
      const addedIds = await page.evaluate(() => {
        const inventory = window.SecurityMonitoringDemo.inventory;
        const site = inventory.sites.find(item => item.siteType === 'control');
        const template = inventory.controlAssets[0];
        inventory.controlAssets.push(
          { ...template, id: 'test-workstation-for-kpi', name: '统计测试工作站', type: '工作站', siteIds: [site.id] },
          { ...template, id: 'test-unknown-for-kpi', name: '统计测试未分类设备', type: '未分类设备', siteIds: [site.id] }
        );
        window.dispatchEvent(new Event('operation-runtime-updated'));
        return inventory.getSiteAssets(site).filter(asset => asset.templateId.endsWith('-for-kpi')).map(asset => asset.id);
      });
      equal(await readKpis(page), [
        ['全省资产', (scope.total + 2) + ' 台'],
        ['主机', (scope.hosts + 1) + ' 台'],
        ['网络设备', scope.networks + ' 台'],
        ['安防设备', scope.security + ' 台'],
        ['传输网元设备', scope.transmission + ' 台']
      ], 'workstation updates hosts while unknown assets affect only the total');
      equal(await page.locator('[data-operation-view="other"] strong').innerText(), '1', 'unknown assets remain in a separate fallback category');
      await cardStatus('all', 'unknown').click();
      equal(await rowIds(), addedIds, 'assets without current status link through the unknown count');
      await page.locator('[data-operation-view="other"]').click();
      check((await page.locator('[data-operation-rows]').innerText()).includes('统计测试未分类设备'), 'unclassified asset remains reachable');
      await context.close();
    }

    const shanghai = await browser.newPage({ viewport:{ width:1920, height:1080 } });
    shanghai.on('pageerror', error => errors.push(error.stack));
    await shanghai.goto(url + '?spec=1');
    await shanghai.waitForSelector('[data-operation-asset]');
    equal(await readKpis(shanghai), [
      ['全市资产', '96 台'], ['主机', '35 台'], ['网络设备', '21 台'], ['安防设备', '29 台'], ['传输网元设备', '11 台']
    ], 'Shanghai reclassification distributes all 96 assets across the cards');
    equal(await shanghai.locator('[data-operation-view="other"]').count(), 0, 'Shanghai has no uncategorized assets');
    await selectEnums(shanghai, 1, ['服务器']);
    const databases = shanghai.locator('[data-operation-asset*="-asset-platform-database"]');
    equal(await databases.count(), 2, 'both database servers appear in the server filter');
    equal(await databases.locator('td:nth-child(2)').allTextContents(), ['服务器', '服务器'], 'the shared inventory supplies the server type');
    equal(await databases.locator('[data-operation-metric="hardware.cpu"]').count(), 2, 'both database servers use host runtime metrics');

    await shanghai.locator('[data-operation-view="kvm"]').click();
    equal(await shanghai.locator('[data-operation-asset] td:nth-child(2)').allTextContents(), ['KVM'], 'the KVM has its own view and retains its type');
    check((await shanghai.locator('[data-operation-head] th').allTextContents()).includes('告警状态'), 'the KVM uses the common status table');
    await shanghai.locator('[data-operation-view="security"]').click();
    equal(await shanghai.locator('[data-operation-asset] td:nth-child(2)').allTextContents(), Array(8).fill('安全设备'), 'all eight security assets have a dedicated security view');

    await shanghai.locator('[data-operation-kpi-scope="host"][data-operation-kpi-status="online"]').click();
    equal(await shanghai.locator('[data-operation-count]').innerText(), '符合条件 34 / 35 台', 'the host card includes the KVM in its status filter');
    check((await shanghai.locator('[data-operation-head] th').allTextContents()).includes('告警状态'), 'a mixed host scope uses its common status fields');
    await shanghai.close();
    equal(errors, [], 'native pagination and render interactions have no browser errors');
    console.log(JSON.stringify({ checks, widths: [1920, 666], errors }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
