// Scope and navigation regressions for topology findings and per-asset check history.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.env.BASELINE_BASE_URL || 'http://127.0.0.1:8766';
let checks = 0;
function eq(actual, expected, label) { assert.deepEqual(actual, expected, label); checks += 1; }
function ok(value, label) { assert.ok(value, label); checks += 1; }

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    for (const width of [1920, 666]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1920 ? 1080 : 724 } });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html');
      const originalUrl = page.url();
      const province = await page.evaluate(() => PlatformSiteInventory.sites.flatMap(site => site.issues.map(issue => issue.title)));
      const drawer = page.locator('[data-overview-issues-drawer]');
      await page.locator('[data-open-site-id="ningde"]').first().click();
      for (const siteId of ['ningde', 'sanming', 'nanping']) {
        await page.locator('[data-topology-site-select]').selectOption(siteId);
        const expected = await page.evaluate(id => {
          const site = PlatformSiteInventory.sites.find(item => item.id === id);
          return { label: PlatformSiteInventory.getSiteLabel(site), issues: site.issues.map(issue => ({ title: issue.title, description: issue.description })) };
        }, siteId);
        await page.locator('[data-detail-status]').click();
        eq(await drawer.locator('[data-issues-scope]').innerText(), expected.label, 'drawer labels current location');
        eq(await drawer.locator('[data-overview-issue-count]').innerText(), String(expected.issues.length), 'drawer count uses current site');
        eq(await drawer.locator('.issue-card__title').allTextContents(), expected.issues.map(issue => issue.title), 'only current site issue titles');
        eq(await drawer.locator('.issue-card__description').allTextContents(), expected.issues.map(issue => issue.description), 'descriptions match overview source');
        eq(await drawer.locator('[data-issue-site-id], .issue-card__action').count(), 0, 'lowest topology has no further drilldown');
        if (!expected.issues.length) ok(await drawer.locator('.compliance-empty').isVisible(), 'zero findings retain empty state');
        await page.keyboard.press('Escape');
        ok(await drawer.isHidden(), 'Escape closes drawer');
        ok(await page.locator('[data-detail-status]').evaluate(node => node === document.activeElement), 'drawer close restores current-site trigger');
        eq(await page.locator('[data-topology-site-select]').inputValue(), siteId, 'opening findings retains selected topology');
      }
      await page.locator('[data-back-overview]').click();
      await page.locator('[data-overview-issues-open]').click();
      eq(await drawer.locator('.issue-card__title').allTextContents(), province, 'overview retains province-wide scope');
      eq(await drawer.locator('button.issue-card').count(), province.length, 'overview findings still offer topology drilldown');
      await drawer.locator('button[data-overview-issues-close]').click();
      eq(page.url(), originalUrl, 'topology findings stay on page');

      await page.goto(base + '/pages/security-overview/baseline-security/baseline-security-monitoring.html');
      const assetId = 'fuzhou-asset-ai-server';
      const snapshot = await page.evaluate(id => {
        const site = PlatformSiteInventory.sites.find(item => item.id === 'fuzhou');
        const assets = PlatformSiteInventory.getSiteAssets(site);
        const asset = assets.find(item => item.id === id);
        const tasks = Array.from({ length: 23 }, (_, index) => {
          const result = PlatformBaselineChecks.checkAsset(asset, index);
          result.items[0].observation = '历史检查点 ' + index;
          return {
            id: 'H-' + index, name: '资产历史核查 ' + index,
            siteLabel: asset.site, dispatchedAt: new Date(Date.UTC(2026, 9, index + 1)).toISOString(),
            targetAssetIds: [id], deviceResults: [{ assetId: id, status: ['success', 'failed', 'running'][index % 3], result }]
          };
        });
        tasks.push({ id: 'LEGACY', siteLabel: asset.site, receipts: [{ targetAssetIds: [id], dispatchedAt: '2026-09-01T08:00:00+08:00' }] });
        tasks.push({ id: 'OTHER-ASSET', targetAssetIds: [assets[0].id], deviceResults: [{ assetId: assets[0].id, status: 'success', result: PlatformBaselineChecks.checkAsset(assets[0], 0) }] });
        localStorage.setItem(PlatformBaselineTaskUI.storageKey, JSON.stringify(tasks));
        return tasks.find(task => task.id === 'H-21').deviceResults[0].result.items.map(item => PlatformBaselineChecks.detailCellValues(item));
      }, assetId);
      await page.reload();
      await page.locator('[data-baseline-open="' + assetId + '"]').click();
      const detail = page.locator('[data-baseline-detail]');
      eq(await detail.locator('[data-baseline-identity] dt').allTextContents(), ['资产IP', '型号', '所属节点', '所属安全域'], 'requested identity field order');
      eq(await detail.locator('[data-baseline-identity] dd').first().innerText(), '未取得', 'missing IP stays unavailable');
      eq(await detail.locator('[data-baseline-detail-state]').count(), 0, 'summary status removed');
      await detail.locator('[data-baseline-detail-tab="history"]').click();
      const history = detail.locator('#baseline-detail-history-panel');
      const table = history.locator('table');
      const shown = table.locator('tbody tr:not([data-content-empty]):visible');
      eq(await history.locator('[data-content-total]').innerText(), '总共 24 条数据', 'history includes only explicit asset targets');
      eq(await shown.count(), 20, 'history defaults to twenty rows');
      eq(await history.locator('[data-content-size]').inputValue(), '20', 'default history page size');
      ok(!(await table.innerText()).includes('OTHER-ASSET'), 'other asset history excluded');
      await history.locator('[data-content-next]').click();
      eq(await shown.count(), 4, 'history pagination reaches remaining records');
      const legacy = shown.filter({ hasText: 'LEGACY' });
      ok((await legacy.innerText()).includes('核查中'), 'legacy acknowledgements do not invent success');
      await legacy.locator('[data-baseline-history-result]').click();
      await detail.locator('.baseline-history-result [data-content-inline-back]').click();
      eq(await history.locator('[data-content-page]').innerText(), '2', 'history detail return retains pagination');
      await history.locator('[data-content-prev]').click();
      const success = shown.filter({ hasText: 'H-21' });
      const resultButton = success.locator('[data-baseline-history-result]');
      await resultButton.click();
      const inline = detail.locator('.baseline-history-result');
      eq(await page.locator('[role="dialog"]:visible').count(), 1, 'history result uses the same dialog');
      eq(await inline.locator('tbody tr:not([data-content-empty])').evaluateAll(rows => rows.map(row => Array.from(row.cells).slice(1).map(cell => cell.textContent))), snapshot, 'history displays the stored task snapshot');
      await inline.locator('[data-tcc-filter="3"]').click();
      await detail.locator('.table-header-filter-panel').getByLabel('合格', { exact: true }).check();
      await detail.getByRole('button', { name: '应用', exact: true }).click();
      ok((await inline.locator('tbody tr:visible td:nth-child(4)').allTextContents()).every(value => value === '合格'), 'history details reuse result filtering');
      await page.keyboard.press('Escape');
      ok(await history.isVisible(), 'Escape restores historical list');
      ok(await resultButton.evaluate(node => node === document.activeElement), 'return restores historical row focus');
      const failed = shown.filter({ hasText: 'H-22' });
      await failed.locator('[data-baseline-history-result]').click();
      eq(await inline.locator('th').count(), 8, 'failed history retains all result columns');
      ok((await inline.locator('tbody').innerText()).includes('本次设备核查失败'), 'failed snapshot has its own empty state');
      eq(await inline.locator('.baseline-history-metrics dd').allTextContents(), ['核查失败', '—', '—', '—', '—'], 'failed result never borrows supplied stale counts');
      await inline.locator('[data-content-inline-back]').click();
      await history.locator('[data-tcc-filter="1"]').click();
      await detail.locator('[name="keyword"]').fill('no such task');
      await detail.getByRole('button', { name: '应用', exact: true }).click();
      eq(await table.locator('th').count(), 9, 'empty history keeps headers');
      eq(await history.locator('[data-content-total]').innerText(), '总共 0 条数据', 'empty history keeps pagination');
      await history.locator('[data-baseline-history-reset]').click();
      eq(await history.locator('[data-content-total]').innerText(), '总共 24 条数据', 'history reset clears search');
      await detail.locator('[data-baseline-detail-tab="results"]').click();
      ok(await detail.locator('#baseline-detail-results-panel').isVisible(), 'current result remains accessible');
      await detail.locator('button[data-baseline-back]').click();
      await page.locator('[data-baseline-header-filter="search"]').click();
      await page.locator('[data-baseline-filter-keyword]').fill('宁德');
      await page.locator('[data-baseline-filter-panel] button[type="submit"]').click();
      await page.locator('[data-baseline-open]').first().click();
      await detail.locator('[data-baseline-detail-tab="history"]').click();
      ok((await history.innerText()).includes('暂无历史核查记录'), 'asset with no recorded history stays empty');
      eq(errors, [], 'no browser runtime errors');
      await context.close();
    }
    console.log(JSON.stringify({ checks, widths: [1920, 666] }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
