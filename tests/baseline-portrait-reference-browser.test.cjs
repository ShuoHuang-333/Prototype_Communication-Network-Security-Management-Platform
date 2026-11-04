// Reference fields and supported-scope behavior across real portrait variants.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = (process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766') + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const fields = ['序号','检查项名称','检查项类型','核查项状态','核查项简述','检查点结果','修复建议','检测方法'];
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    for (const width of [1920, 807]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1920 ? 1080 : 808 } });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      await page.locator('[data-open-site-id="fuzhou"]').first().click();
      await page.waitForFunction(() => NetworkTopology.getScene()?.siteId === 'fuzhou' && document.querySelector('[data-network-graph]')?.dataset.state === 'ready');
      const assets = await page.evaluate(() => PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(site => site.id === 'fuzhou')).map(asset => ({ id: asset.id, type: asset.type, supported: PlatformBaselineChecks.supportFor(asset).supported })));
      const modal = page.locator('[data-asset-portrait-modal]'), content = modal.locator('[data-asset-portrait-content]');
      async function open(id) {
        await page.locator('[data-topology-asset-layer] [data-device-id="' + id + '"]').press('Shift+F10');
        await page.locator('[data-asset-menu-action="portrait"]').click();
        await modal.locator('[data-asset-portrait-tab="vulnerability"]').click();
      }
      const spaceScope = await page.evaluate(() => {
        const site = PlatformSiteInventory.sites.find(site => site.id === 'fuzhou'), assets = PlatformSiteInventory.getSiteAssets(site);
        const snapshot = { assets, security: [] }, summary = PortraitVulnerability.summary(snapshot, site);
        const host = document.createElement('section'); host.innerHTML = PortraitVulnerability.render(snapshot, site);
        const none = PortraitVulnerability.summary({ assets: assets.filter(asset => !PlatformBaselineChecks.supportFor(asset).supported) }, site);
        return { all: assets.length, expected: assets.filter(asset => PlatformBaselineChecks.supportFor(asset).supported).length, included:summary.includedAssets, excluded:summary.excludedAssets, rowCount:summary.rows.length, rowSupported:summary.rows.every(row => PlatformBaselineChecks.supportFor(row.asset).supported), distribution:[...host.querySelectorAll('.pv-platform-count')].reduce((sum,node) => sum+Number(node.textContent),0), emptyCount:none.rows.length, emptyRate:none.rate };
      });
      eq(spaceScope.included, spaceScope.expected, width + ': space includes supported scope only');
      eq(spaceScope.excluded, spaceScope.all-spaceScope.expected, width + ': space states excluded count');
      eq(spaceScope.rowCount, spaceScope.expected, width + ': space list excludes unsupported rows');
      ok(spaceScope.rowSupported, width + ': space has no unsupported placeholder conclusions');
      eq(spaceScope.distribution, spaceScope.expected, width + ': distribution shares the supported denominator');
      eq(spaceScope.emptyCount, 0, width + ': unsupported-only space has no baseline records');
      eq(spaceScope.emptyRate, null, width + ': unsupported-only space has no compliance rate');
      const host = assets.find(asset => asset.type === '网管终端');
      await open(host.id);
      const table = content.locator('.pgd-baseline-table');
      eq(await table.locator('th').allTextContents(), fields, width + ': regular portrait reference fields');
      eq(await table.locator('[data-tcc-sort]').count(), 2, width + ': only requested name/status sorting');
      eq(await table.locator('[data-tcc-kind="enum"]').count(), 3, width + ': controlled name/type/status filters');
      eq(await table.locator('[data-tcc-kind="text"]').count(), 4, width + ': long descriptions use text search');
      eq(await content.locator('[data-pgd-size]').inputValue(), '20', width + ': default 20 rows');
      eq(await table.locator('[data-portrait-baseline-item]').count(), 8, width + ': shared applicable host checks');
      await table.locator('[data-tcc-sort="1"]').click();
      const actualNames = await table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.cells[1].textContent));
      eq(actualNames, actualNames.slice().sort((a,b) => a.localeCompare(b, 'zh-CN', { numeric: true })), width + ': name ascending order');
      await table.locator('[data-tcc-sort="3"]').click();
      const statuses = await table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.cells[3].textContent));
      eq(statuses, statuses.slice().sort((a,b) => ({ '不合格':0, '合格':1 }[a] - { '不合格':0, '合格':1 }[b])), width + ': status compares outcome rank');
      await table.locator('[data-tcc-filter="4"]').click();
      await modal.locator('.table-header-filter-panel [name="keyword"]').fill('no-match-for-this-check');
      await modal.locator('.table-header-filter-panel').getByRole('button', { name:'应用', exact:true }).click();
      eq(await table.locator('th').count(), 8, width + ': empty retains eight fields');
      eq(await table.locator('td[colspan]').getAttribute('colspan'), '8', width + ': empty spans eight');
      ok((await content.locator('.pgd-pagination').innerText()).includes('总共 0 条数据'), width + ': empty retains pagination');
      await content.locator('[data-pgd-baseline-reset]').click();
      await table.locator('[data-tcc-filter="1"]').click();
      await modal.locator('.table-header-filter-panel [data-tcc-option-search]').press('Escape');
      ok(await modal.isVisible(), width + ': Escape dismisses filter only');
      await content.locator('[data-pgd-assessment-tab="vulnerability"]').click();
      eq(await content.locator('.pgd-assessment-table th').allTextContents(), ['序号','漏洞编号','漏洞名称','漏洞简短描述','漏洞详细描述','危险级别','修复建议'], width + ': independent vulnerability schema');
      await content.locator('[data-pgd-assessment-tab="baseline"]').click();
      await modal.locator('[data-asset-portrait-close="button"]').click();
      for (const asset of [assets.find(asset => asset.type === '交换机' && asset.supported), assets.find(asset => asset.type === '交换机' && !asset.supported), assets.find(asset => asset.type === '网关网元')].filter(Boolean)) {
        await open(asset.id);
        eq(await content.locator('.pgd-baseline-table th').allTextContents(), fields, width + ': same fields for ' + asset.id);
        eq(await content.locator('[data-portrait-baseline-check]').isDisabled(), !asset.supported, width + ': support predicate gates ' + asset.id);
        eq(await content.locator('[data-portrait-baseline-item]').count(), asset.supported ? 8 : 0, width + ': unsupported does not get generated results');
        ok(await content.locator('[data-portrait-vulnerability-scan]').isEnabled(), width + ': vulnerability scan independent');
        await modal.locator('[data-asset-portrait-close="button"]').click();
      }
      await page.goto(url);
      await page.locator('[data-open-backbone-topology]').first().click();
      await page.waitForFunction(() => NetworkTopology.getScene()?.siteId === 'backbone' && document.querySelector('[data-network-graph]')?.dataset.state === 'ready');
      await open('backbone-router-core-a');
      eq(await content.locator('.pgd-baseline-table th').allTextContents(), fields, width + ': backbone router same empty schema');
      ok(await content.locator('[data-router-baseline-start]').isDisabled(), width + ': router cannot start baseline');
      eq(await content.locator('[data-portrait-baseline-item]').count(), 0, width + ': router has no fabricated H94 results');
      ok((await content.innerText()).includes('不支持路由器'), width + ': router unsupported reason');
      await content.locator('.pgd-baseline-table [data-tcc-sort="1"]').click();
      eq(await content.locator('.pgd-baseline-table th').count(), 8, width + ': router empty sorting remains functional');
      if (width === 1920) await page.screenshot({ path:path.join(__dirname, '../outputs/资产画像基线核查八列与支持范围.png') });
      // A large controlled fixture verifies complete-scope conditions before paging.
      await page.evaluate(() => {
        const host = document.querySelector('[data-asset-portrait-content]');
        const baselineItems = Array.from({ length:45 }, (_,index) => ({ id:'fixture-'+index, name:'检查项 '+String(44-index).padStart(2,'0'), group:'配置', status:index % 2 ? 'pass' : 'fail', expected:'配置要求', observation:'已核查配置', method:'独立测试夹具' }));
        host.innerHTML = PortraitGatewayDetail.renderAssessment([], { baselineItems });
        PortraitGatewayDetail.bind(host);
      });
      eq(await content.locator('[data-portrait-baseline-item]').count(), 20, width + ': large list first page 20');
      await content.locator('.pgd-baseline-table [data-tcc-sort="1"]').click();
      eq(await content.locator('.pgd-baseline-table tbody tr').first().locator('td').nth(1).innerText(), '检查项 00', width + ': sort uses rows beyond original first page');
      await content.locator('[data-pgd-page="2"]').click();
      eq(await content.locator('.pgd-baseline-table tbody tr').first().locator('td').first().innerText(), '21', width + ': sequence continues on page 2');
      await content.locator('.pgd-baseline-table [data-tcc-filter="3"]').click();
      await modal.locator('.table-header-filter-panel').getByLabel('不合格', { exact:true }).check();
      await modal.locator('.table-header-filter-panel').getByRole('button', { name:'应用', exact:true }).click();
      eq(await content.locator('.pgd-current-page').innerText(), '1', width + ': filter resets first page');
      ok((await content.locator('.pgd-pagination').innerText()).includes('总共 23 条数据'), width + ': status condition covers all 45 rows');
      await content.locator('[data-pgd-page="2"]').click();
      eq(await content.locator('[data-portrait-baseline-item]').count(), 3, width + ': filtered last page has remaining rows');
      ok((await content.locator('.pgd-baseline-table tbody tr').evaluateAll(rows => rows.map(row => row.cells[3].textContent))).every(value => value === '不合格'), width + ': filtered final page matches state');
      // Current enabled rules determine asset task units; no fixed eight-item claim.
      await page.goto(url);
      await page.locator('[data-open-site-id="fuzhou"]').first().click();
      await page.waitForFunction(() => NetworkTopology.getScene()?.siteId === 'fuzhou' && document.querySelector('[data-network-graph]')?.dataset.state === 'ready');
      await open(host.id);
      await page.evaluate(() => {
        const state = { rules: PlatformBaselineChecks.getRuleCatalog().map(rule => ({ ...rule, enabled:true })) };
        const selected = PlatformBaselineChecks.rulesFor(PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(site => site.id === 'fuzhou')).find(asset => asset.type === '网管终端')).slice(0, 2).map(rule => rule.id);
        state.rules.forEach(rule => { rule.enabled = selected.includes(rule.id); });
        localStorage.setItem('communication-security-baseline-governance-v1', JSON.stringify(state));
      });
      await content.locator('[data-portrait-baseline-check]').click();
      await modal.locator('[data-asset-baseline-submit]').click();
      eq(await page.evaluate(id => SecurityScanTasks.latest({ type:'baseline', scope:'asset', siteId:'fuzhou', assetId:id }).totalUnits, host.id), 2, width + ': asset task uses current applicable enabled item count');
      eq(errors, [], width + ': no browser runtime errors');
      await context.close();
    }
    console.log(JSON.stringify({ checks, scope:'Baseline reference schema across portrait variants', errors:0 }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
