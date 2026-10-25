// Browser acceptance for the shared portrait sidebar and exposure header popovers.
// PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome TOPOLOGY_BASE_URL=http://127.0.0.1:8766 node tests/asset-portrait-sidebar-exposure-browser.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bundledPlaywright = '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (() => { try { return require.resolve('playwright'); } catch (_) { return bundledPlaywright; } })());
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = process.env.CHROME_PATH || (fs.existsSync(macChrome) ? macChrome : undefined);
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const portColumns = ['序号', '端口号', '服务名称', '脆弱性评估'];
const peripheralColumns = ['序号', '接口类型', '接口名称', '接入设备名', '接入设备类型', '接入状态'];

(async () => {
  const browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    const modal = page.locator('[data-asset-portrait-modal]');
    const sidebar = page.locator('[data-asset-portrait-sidebar]');
    const content = page.locator('[data-asset-portrait-content]');
    const ready = site => page.waitForFunction(id => document.querySelector('[data-network-graph]')?.dataset.state === 'ready' && window.NetworkTopology.getScene()?.siteId === id, site);
    await page.locator('[data-open-site-id="ningde"]').first().click(); await ready('ningde');
    async function tab(name) {
      await page.locator('[data-asset-portrait-tabs] [data-asset-portrait-tab="' + name + '"]').click();
      await page.waitForFunction(name => document.querySelector('[data-asset-portrait-modal]')?.dataset.activeTab === name, name);
      await sidebar.evaluate(node => { node.scrollTop = 0; });
    }
    async function openAsset(id) {
      await page.locator('[data-topology-asset-layer] [data-device-id="' + id + '"]').press('Shift+F10');
      await page.locator('[data-asset-menu-action="portrait"]').click();
      await tab('overview');
      await page.locator('.asset-portrait-dialog').evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
    }
    async function sidebarFields() {
      return sidebar.locator('.portrait-asset-profile__facts').evaluate(node => Object.fromEntries(Array.from(node.querySelectorAll('dt')).map(dt => [dt.textContent.trim(), dt.nextElementSibling.textContent.trim()])));
    }
    async function checkOverview(label) {
      eq(await sidebar.evaluate(node => node.offsetWidth), 440, label + ': overview sidebar is widened to 440 design pixels');
      const positions = await sidebar.evaluate(node => {
        const bounds = node.getBoundingClientRect(), icon = node.querySelector('.asset-portrait-identity__icon').getBoundingClientRect(), facts = node.querySelector('.portrait-asset-profile__facts').getBoundingClientRect();
        const svg = node.querySelector('.portrait-sidebar-behavior .pb-trend svg');
        const curves = Array.from(svg?.querySelectorAll('polyline') || []).map(line => { const r = line.getBoundingClientRect(); return { height:r.height, inBounds:r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1 }; });
        return { parallel:facts.left >= icon.right - 1 && facts.top < icon.bottom, curves, scrollWidth:node.scrollWidth, clientWidth:node.clientWidth };
      });
      ok(positions.parallel, label + ': overview places identity graphic and facts side by side');
      ok(positions.curves.some(curve => curve.height > 1 && curve.inBounds), label + ': real behavior curve remains visible on the first screen');
      ok(positions.scrollWidth <= positions.clientWidth + 1, label + ': sidebar content does not overflow horizontally');
      eq(await sidebar.locator('.asset-portrait-health').count(), 1, label + ': resource utilization appears in overview');
      eq(await sidebar.locator('.portrait-availability strong').allTextContents(), ['未取得', '未取得', '未取得'], label + ': availability rate and durations are not fabricated from a single online status');
      eq(await content.locator('.pao-control-body').evaluate(node => node.innerHTML.trim()), '', label + ': asset control stays blank as requested');
      ok(await content.locator('[data-pao-view]').evaluate(node => node.scrollWidth <= node.clientWidth + 1), label + ': wider sidebar does not force the dashboard outside its container');
    }
    async function checkDetailSidebar(name, expectedProfile) {
      await tab(name);
      eq(await sidebar.evaluate(node => node.offsetWidth), 280, name + ': detail tabs share the wider 280-pixel sidebar');
      eq(await sidebar.locator('.asset-portrait-health').count(), 0, name + ': CPU, memory and disk panel is removed');
      eq(await sidebar.locator('.portrait-availability').count(), 0, name + ': overview availability tiles are absent');
      eq(await sidebar.locator('.portrait-asset-profile').innerText(), expectedProfile, name + ': profile fields and labels stay consistent across detail tabs');
      const stacked = await sidebar.evaluate(node => {
        const icon = node.querySelector('.asset-portrait-identity__icon').getBoundingClientRect(), facts = node.querySelector('.portrait-asset-profile__facts').getBoundingClientRect();
        return facts.top >= icon.bottom - 1;
      });
      ok(stacked, name + ': asset graphic is above the same fact list');
    }
    await openAsset('ningde-asset-operations-bastion');
    await checkOverview('bastion');
    const facts = await sidebarFields();
    eq(facts['资产 IP'] || facts['资产IP'], '10.21.10.20', 'Sidebar retains the exact current asset IP');
    eq(facts['系统版本'], '未取得', 'Bastion application version is not misrepresented as its operating-system version');
    eq(facts['系统架构'], '未取得', 'Missing processor architecture stays unknown');
    const status = await sidebar.locator('.portrait-asset-state-list').innerText();
    ok(status.includes('在线') && status.includes('在运') && !status.includes('告警'), 'Online and commissioning states use their explicit fields independently of alert status');
    await tab('behavior');
    const detailProfile = await sidebar.locator('.portrait-asset-profile').innerText();
    for (const name of ['behavior', 'alerts', 'vulnerability', 'exposure']) await checkDetailSidebar(name, detailProfile);
    eq(await sidebar.locator('.portrait-exposure-summary').count(), 1, 'Exposure sidebar adds its dedicated summary');
    ok((await sidebar.locator('.portrait-exposure-summary').innerText()).includes('未取得'), 'Exposure summary retains unknown total and reachability');

    const view = content.locator('[data-pae-view]');
    const portTable = view.locator('[data-pae-table="ports"]');
    const peripherals = view.locator('[data-pae-table="peripherals"]');
    async function headerNames(table) {
      return table.locator('thead th').evaluateAll(nodes => nodes.map(node => (node.querySelector('.table-header-cell > span')?.textContent || node.textContent).trim()));
    }
    eq(await headerNames(portTable), portColumns, 'Port table follows the reference and removes listening address');
    eq(await headerNames(peripherals), peripheralColumns, 'Peripheral table keeps the six reference columns even when empty');
    eq(await portTable.locator('select').inputValue(), '20', 'Ports retain the 20-row default');
    eq(await peripherals.locator('select').inputValue(), '20', 'Empty peripherals retain the 20-row default');
    eq(await view.locator('[data-pae-reachability] > header strong').allTextContents(), ['未取得', '未取得'], 'Inside/outside reachability counts do not reuse subnet or upstream topology context');
    ok(!(await view.locator('[data-pae-reachability]').allTextContents()).join('').includes('受访问控制策略保护'), 'Unproven reachability assurance is absent');
    const popup = view.locator('[data-pae-filter-panel]');
    async function openFilter(key) {
      const button = view.locator('[data-pae-filter-open="' + key + '"]');
      await button.click();
      ok(await popup.evaluate(node => node.matches(':popover-open')), key + ': header control opens a native compact popover');
      const box = await popup.boundingBox(), size = page.viewportSize();
      ok(box && box.width <= 301 && box.height <= 341 && box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width + 1 && box.y + box.height <= size.height + 1, key + ': popup remains compact and inside the visible viewport');
      return button;
    }
    async function search(key, query) {
      await openFilter(key);
      await popup.locator('[data-pae-filter-text]').fill(query);
      await popup.locator('button[type="submit"]').click();
    }
    await search('ports:port', '22');
    eq(await portTable.locator('tbody tr').count(), 1, 'Port search filters the current asset records');
    ok((await portTable.locator('tbody').innerText()).includes('SSH'), 'Port 22 query returns its associated service');
    await view.locator('[data-pae-reset="ports"]').click();
    await search('ports:service', 'no-such-service');
    eq(await headerNames(portTable), portColumns, 'An empty filtered result preserves the complete port header');
    ok((await portTable.innerText()).includes('总共 0 条数据'), 'An empty filtered result retains pagination with zero total');
    await view.locator('[data-pae-reset="ports"]').click();
    eq(await portTable.locator('tbody tr').count(), 2, 'Reset restores exactly the current asset ports');
    for (const key of ['ports:risk', 'peripherals:interfaceType', 'peripherals:interfaceName', 'peripherals:deviceName', 'peripherals:deviceType', 'peripherals:status']) {
      const button = await openFilter(key);
      const dialogs = await page.locator('[role="dialog"]:visible').count();
      await page.keyboard.press('Escape');
      ok(await modal.isVisible(), key + ': Escape keeps the owning portrait open');
      ok(await popup.isHidden(), key + ': Escape closes the filter');
      eq(await button.evaluate(node => node === document.activeElement), true, key + ': Escape returns focus to the header icon');
      eq(await page.locator('[role="dialog"]:visible').count(), dialogs, key + ': the filter introduces no nested modal');
    }
    await openFilter('ports:service');
    await view.locator('[data-pae-refresh="ports"]').click();
    ok(await popup.isHidden(), 'Clicking outside a filter closes its popover');
    eq(await portTable.locator('tbody tr').count(), 2, 'Refresh preserves the current asset records');
    for (const width of [895, 776]) {
      await page.setViewportSize({ width, height:808 });
      await openFilter('peripherals:status');
      await page.keyboard.press('Escape');
      await openFilter('ports:port');
      await page.keyboard.press('Escape');
      await tab('overview');
      await checkOverview('viewport ' + width);
      await tab('exposure');
      eq(await headerNames(peripherals), peripheralColumns, 'Viewport ' + width + ': empty peripheral header remains complete');
    }
    await page.setViewportSize({ width:1920, height:1080 });
    await tab('behavior');
    ok(await content.locator('.pb-tile').evaluateAll(nodes => nodes.length > 0 && nodes.every(node => ['none', '""'].includes(getComputedStyle(node, '::after').content))), 'Behavior category blocks no longer render decorative corner rings');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await openAsset('ningde-asset-terminal-01');
    ok((await sidebarFields())['系统版本'].includes('V20.1050'), 'A workstation displays its explicitly scoped host-software version');
    await page.locator('[data-asset-portrait-close="button"]').click();
    await page.locator('[data-topology-site-select]').selectOption('backbone'); await ready('backbone');
    await openAsset('backbone-router-core-a');
    ok((await sidebar.locator('.portrait-asset-state-list').innerText()).includes('未取得'), 'Backbone router does not inherit city online/commissioning fixtures');
    for (const name of ['behavior', 'alerts', 'vulnerability', 'exposure']) {
      await tab(name);
      eq(await sidebar.locator('.asset-portrait-health').count(), 0, 'Backbone ' + name + ': health panel stays absent');
      eq(await sidebar.evaluate(node => node.offsetWidth), 280, 'Backbone ' + name + ': sidebar uses the shared detail width');
    }
    eq(errors, [], 'Updated portrait pages produce no browser runtime errors');
    console.log(JSON.stringify({ checks, viewports:[1920,895,776], errors }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
