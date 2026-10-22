// Browser acceptance for the user-provided asset alarm field order and workflows.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const columns = ['', '序号', '开始时间', '最新时间', '告警名称', '告警类型', '描述', '告警级别', '发起资产', '受影响资产', '上报设备', '采集设备', '区域', '安全区', '处置状态', '操作'];
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const ok = (value, message) => { assert.ok(value, message); checks++; };
(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    // Exercise the router's persisted manual baseline path in this isolated context.
    await context.addInitScript(() => localStorage.setItem('network-backbone-topology-business-v1', JSON.stringify({ baselines: [{
      id: 'baseline-field-order-check', assetId: 'backbone-router-core-a', CIID: 'H94-01', applicable: true, ISCHECK: 2,
      IP: '10.250.40.10', CHECKITEMNAME: '管理访问配置', PARSE: '访问配置核查不合格', CTIME: '2026-10-19 09:00:00'
    }] })));
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.locator('[data-open-site-id="fuzhou"]').first().click();
    const ready = async site => page.waitForFunction(id => document.querySelector('[data-network-graph]').dataset.state === 'ready' && NetworkTopology.getScene()?.siteId === id, site);
    await ready('fuzhou');
    const openAsset = async id => {
      await page.locator('[data-topology-asset-layer] [data-device-id="' + id + '"]').press('Shift+F10');
      await page.locator('[data-asset-menu-action="portrait"]').click();
      await page.locator('[data-asset-portrait-tab="alerts"]').click();
      await page.waitForFunction(id => document.querySelector('[data-asset-portrait-content] [data-unified-alarm-view]')?.dataset.assetId === id, id);
    };
    const panel = page.locator('[data-asset-portrait-content] [data-unified-alarm-view]');
    const checkTable = async id => {
      eq(await panel.locator('thead th').allTextContents(), columns, 'Asset alarm field order: ' + id);
      eq(await panel.locator('[data-content-size]').inputValue(), '20', 'Default page size is 20');
      ok(await panel.locator('.unified-alarm-table-wrap').evaluate(node => node.scrollWidth > node.clientWidth), 'Complete field set is horizontally scrollable');
      eq(await panel.locator('tbody tr[data-portrait-alert-row]').evaluateAll(rows => rows.every(row => row.cells.length === 16)), true, 'Each record has the complete field set');
      const empty = panel.locator('.monitor-empty');
      if (await empty.count()) eq(await empty.getAttribute('colspan'), '16', 'Empty state spans all fields');
    };
    const assets = await page.evaluate(() => Array.from(new Map(NetworkTopology.getScene().nodes.filter(node => !node.missing).map(node => [node.type, { id: node.id, type: node.type }])).values()));
    for (const asset of assets) {
      await openAsset(asset.id); await checkTable(asset.id);
      await page.locator('[data-asset-portrait-close="button"]').click();
    }
    await openAsset('fuzhou-asset-terminal-01');
    const row = panel.locator('[data-portrait-alert-row="fuzhou-attack-01"]');
    const values = await row.locator('td').allTextContents();
    eq(values[9], '10.20.20.10', 'Affected asset uses the existing management address');
    eq([values[8], values[10], values[11], values[13]], ['未取得', '未取得', '未取得', '未取得'], 'Unknown source, reporting, collecting, and security zone roles remain unknown');
    eq(values[12], '福州主调', 'Region retains its source label');
    await panel.locator('[data-unified-select-page]').check();
    ok(await panel.locator('[data-unified-select]').evaluateAll(nodes => nodes.every(node => node.checked)), 'Page selection selects all visible records');
    ok(await panel.locator('[data-unified-confirm]').isEnabled(), 'Page selection enables batch confirmation');
    await panel.locator('[data-unified-reset]').click();
    eq(await panel.locator('[data-unified-select]:checked').count(), 0, 'Reset clears selection');
    await panel.locator('[data-unified-search]').fill('不存在的告警记录');
    eq(await panel.locator('.monitor-empty').getAttribute('colspan'), '16', 'Filtered empty state spans all fields');
    ok(await panel.locator('[data-unified-select-page]').isDisabled(), 'Empty results disable page selection');
    await panel.locator('[data-unified-reset]').click();
    await row.locator('[data-unified-alert-action="confirm"]').click();
    eq(await page.locator('[role="dialog"]:visible').count(), 2, 'Confirmation opens above the preserved asset drawer');
    await page.locator('[data-action-submit]').click();
    await page.waitForFunction(() => PlatformProvinceAlarms.get('fuzhou-attack-01').status === '处理中');
    eq((await row.locator('td').allTextContents())[14], '处理中', 'Confirmation refreshes the dedicated status column');
    await row.locator('[data-unified-alert-action="detail"]').click();
    eq(await page.locator('[role="dialog"]:visible').count(), 2, 'Alarm details preserve the asset drawer');
    await page.keyboard.press('Escape');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await page.locator('[data-topology-site-select]').selectOption('backbone'); await ready('backbone');
    await openAsset('backbone-router-core-a'); await checkTable('backbone-router-core-a');
    eq((await panel.locator('tbody [data-portrait-alert-row]').first().locator('td').allTextContents())[9], '10.250.40.10', 'Router alarms use the router management address');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.locator('[data-topology-site-select]').selectOption('fuzhou'); await ready('fuzhou');
    await openAsset('fuzhou-asset-terminal-01'); await checkTable('minimum-scale');
    const wrap = panel.locator('.unified-alarm-table-wrap');
    await wrap.evaluate(node => { node.scrollLeft = node.scrollWidth; });
    ok(await panel.locator('th').last().isVisible(), 'Rightmost fields and actions remain reachable at minimum scale');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.locator('[data-topology-site-select]').selectOption('ningde'); await ready('ningde');
    await openAsset('ningde-asset-gateway-sdh-02'); await checkTable('ningde-gateway');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await page.locator('[data-topology-site-select]').selectOption('fuzhou'); await ready('fuzhou');
    eq(await page.locator('[data-current-domain-label], [data-topology-alert-open], [data-topology-alert-drawer]').count(), 0, 'Removed topology header features stay absent');
    await page.locator('[data-network-graph]').click({ button: 'right', position: { x: 20, y: 20 } });
    await page.locator('[data-topology-menu-action="spatial-profile"]').click();
    await page.locator('[data-space-portrait-tab="alerts"]').click();
    const space = page.locator('[data-space-portrait-content] [data-unified-alarm-view]');
    eq(await space.locator('thead th').allTextContents(), columns, 'Space and asset portraits use the same alarm fields');
    eq(await space.locator('[data-content-size]').inputValue(), '20', 'Space alarm pagination defaults to 20');
    eq(await space.locator('[data-portrait-alert-row]:visible').count(), 20, 'Space view displays the first 20 alarms');
    eq((await space.locator('[data-portrait-alert-row="fuzhou-attack-01"] td').allTextContents())[14], '处理中', 'Space view sees the status confirmed from the asset portrait');
    const firstId = await space.locator('[data-portrait-alert-row]:visible').first().getAttribute('data-portrait-alert-row');
    await space.locator('[data-content-next]').click();
    ok(await space.locator('[data-portrait-alert-row]:visible').first().getAttribute('data-portrait-alert-row') !== firstId, 'Space pagination changes the records');
    await space.locator('[data-unified-select-page]').check();
    eq(await space.locator('tr:not([hidden]) [data-unified-select]:checked').count(), 20, 'Space page selection applies to the current page');
    await space.locator('[data-unified-category]').selectOption('network_attack');
    eq(await space.locator('[data-portrait-alert-row]').count(), 2, 'Space filter uses the common alarm model');
    eq(await space.locator('[data-content-page]').textContent(), '1', 'Filtering resets to page one');
    await space.locator('[data-unified-reset]').click();
    eq(await space.locator('[data-unified-select]:checked').count(), 0, 'Space reset clears selected alarms');
    await space.locator('[data-unified-alert-action="detail"]').first().click();
    eq(await page.locator('[role="dialog"]:visible').count(), 1, 'Space alarm detail uses the existing dialog');
    ok(await page.locator('.unified-alarm-detail').isVisible(), 'Shared alarm details open from space portrait');
    await page.keyboard.press('Escape');
    ok(await page.locator('[data-space-portrait-modal]').isVisible(), 'Closing alarm details retains space portrait');
    eq(errors, [], 'No browser runtime errors');
    console.log(JSON.stringify({ checks, assetTypes: assets.map(asset => asset.type).concat('路由器'), errors: errors.length }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
