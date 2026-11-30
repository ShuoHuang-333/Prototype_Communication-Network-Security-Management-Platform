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
      await page.goto(base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html?region=fujian');
      const originalUrl = page.url();
      const province = await page.evaluate(() => PlatformSiteInventory.sites.flatMap(site => site.issues.map(issue => issue.title)));
      const drawer = page.locator('[data-overview-issues-drawer]');
      const topology = page.locator('[data-topology-detail-view]');
      const dismissDrawer = async trigger => {
        await page.keyboard.press('Escape');
        ok(await drawer.isHidden(), 'Escape closes drawer');
        ok(await trigger.evaluate(node => node === document.activeElement), 'drawer close restores trigger focus');
      };
      const overviewTrigger = page.locator('[data-overview-issues-open]');
      await overviewTrigger.click();
      eq(await drawer.locator('.issue-card__title').allTextContents(), province, 'overview retains province-wide scope');
      eq(await drawer.locator('article.issue-card').count(), province.length, 'overview issues are read-only');
      await dismissDrawer(overviewTrigger);

      await page.locator('[data-open-site-id="ningde"]').first().click();
      const topologyTrigger = page.locator('[data-detail-status]');
      await topologyTrigger.click();
      eq(await drawer.locator('.issue-card__title').allTextContents(), province, 'province topology retains province-wide scope');
      eq(await drawer.locator('article.issue-card').count(), province.length, 'topology issues are read-only');
      await dismissDrawer(topologyTrigger);
      ok(await topology.isVisible(), 'opening findings retains the topology');
      eq(await page.locator('[data-detail-context-title]').innerText(), '福建省通信网拓扑', 'opening findings retains the province topology');
      eq(page.url(), originalUrl, 'topology findings stay on page');

      const manualAssetId = 'fuzhou-asset-terminal-01';
      await page.waitForFunction(() => document.querySelector('[data-network-graph]').dataset.state === 'ready');
      await page.locator('[data-device-id="' + manualAssetId + '"]').press('Shift+F10');
      await page.locator('[data-asset-menu-action="security-evaluation"]').click();
      await page.locator('[data-portrait-baseline-check]').click();
      await page.locator('[data-asset-baseline-submit]').click();
      await page.waitForFunction(assetId => SecurityScanTasks.latest({ type: 'baseline', scope: 'asset', assetId }), manualAssetId);
      const manualTask = await page.evaluate(assetId => SecurityScanTasks.latest({ type: 'baseline', scope: 'asset', assetId }), manualAssetId);
      ok(manualTask?.id, 'manual asset check records a task number');

      await page.goto(base + '/pages/security-overview/baseline-security/baseline-security-monitoring.html?region=fujian');
      await page.locator('[data-baseline-tasks-open]').click();
      const manualRow = page.locator('[data-baseline-task-id="' + manualTask.id + '"]');
      const taskCells = await manualRow.locator('td').allTextContents();
      eq(taskCells.slice(1, 5), [manualTask.id, new Date(manualTask.dispatchedAt).toLocaleString('zh-CN', {
        timeZone: 'Asia/Shanghai', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).replaceAll('/', '-'), manualTask.assetName, '1 台'], 'manual task preserves its number, dispatch time, asset name and single target');
      await page.keyboard.press('Escape');
      await page.waitForFunction(id => PlatformBaselineTaskUI.readTasks().find(task => task.id === id)?.deviceResults[0]?.status === 'success', manualTask.id);
      await page.locator('[data-baseline-tasks-open]').click();
      eq(await manualRow.locator('.baseline-task-status').innerText(), '核查成功', 'manual task retains its explicit result');
      await page.keyboard.press('Escape');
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
        const { items, passed, failed, rate } = tasks.find(task => task.id === 'H-21').deviceResults[0].result;
        return {
          metrics: [String(items.length), String(passed), String(failed), rate.toFixed(1) + '%'],
          items: items.map(item => PlatformBaselineChecks.detailCellValues(item))
        };
      }, assetId);
      await page.reload();
      const assetName = await page.evaluate(id => PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites[0]).find(asset => asset.id === id).name, assetId);
      await page.locator('[data-baseline-header-filter="search"]').click();
      await page.locator('[data-baseline-filter-keyword]').fill(assetName);
      await page.locator('[data-baseline-filter-panel] button[type="submit"]').click();
      await page.locator('[data-baseline-open="' + assetId + '"]').click();
      const detail = page.locator('[data-baseline-detail]');
      eq(await detail.locator('[data-baseline-identity] dt').allTextContents(), ['资产IP', '型号', '所属节点', '所属安全域'], 'requested identity field order');
      eq(await detail.locator('[data-baseline-identity] dd').first().innerText(), '未取得', 'missing IP stays unavailable');
      eq(await detail.locator('[data-baseline-detail-state]').count(), 0, 'summary status removed');
      await detail.locator('[data-baseline-detail-tab="history"]').click();
      const history = detail.locator('#baseline-detail-history-panel');
      const table = history.locator('table');
      const shown = table.locator('tbody tr:not([data-content-empty]):visible');
      const headings = ['序号', '任务编号', '下发时间', '执行状态', '核查项数', '合格项数', '不合格项数', '合规率'];
      eq(await table.locator('thead th').allTextContents(), headings, 'history contains only the eight data columns');
      eq(await table.locator('tbody button, tbody a').count(), 0, 'history rows are read-only');
      const alignment = await table.evaluate(table => {
        const row = table.querySelector('tbody tr:not([hidden])');
        function textBox(element) {
          const range = new Range();
          range.selectNodeContents(element);
          return range.getBoundingClientRect();
        }
        return Array.from(table.tHead.rows[0].cells).flatMap((heading, index) => {
          const cell = row.cells[index];
          const title = heading.querySelector('.table-header-cell > span') || heading;
          const headerBox = textBox(title);
          const valueBox = cell.firstElementChild?.getBoundingClientRect() || textBox(cell);
          const offset = index === 0
            ? (headerBox.left + headerBox.right - valueBox.left - valueBox.right) / 2
            : headerBox.left - valueBox.left;
          return Math.abs(offset) > 1 ? [title.textContent] : [];
        });
      });
      eq(alignment, [], 'data and column labels share a horizontal anchor');
      eq(await history.locator('[data-content-total]').innerText(), '总共 24 条数据', 'history includes only explicit asset targets');
      eq(await shown.count(), 20, 'history defaults to twenty rows');
      eq(await history.locator('[data-content-size]').inputValue(), '20', 'default history page size');
      ok(!(await table.innerText()).includes('OTHER-ASSET'), 'other asset history excluded');
      await history.locator('[data-content-next]').click();
      eq(await shown.count(), 4, 'history pagination reaches remaining records');
      const legacy = shown.filter({ hasText: 'LEGACY' });
      ok((await legacy.innerText()).includes('核查中'), 'legacy acknowledgements do not invent success');
      await history.locator('[data-content-prev]').click();
      const success = shown.filter({ hasText: 'H-21' });
      eq(await success.locator('td:nth-child(n+5)').allTextContents(), snapshot.metrics, 'history displays numbers from the stored task snapshot');
      const failed = shown.filter({ hasText: 'H-22' });
      eq(await failed.locator('td:nth-child(n+4)').allTextContents(), ['核查失败', '—', '—', '—', '—'], 'failed history keeps its execution state and missing metrics');
      await history.locator('[data-tcc-filter="1"]').click();
      await detail.locator('[name="keyword"]').fill('no such task');
      await detail.getByRole('button', { name: '应用', exact: true }).click();
      eq(await table.locator('th').allTextContents(), headings, 'empty history keeps all eight headers');
      eq(await table.locator('td.monitor-empty').getAttribute('colspan'), '8', 'empty row spans the history table');
      eq(await history.locator('[data-content-total]').innerText(), '总共 0 条数据', 'empty history keeps pagination');
      await history.locator('[data-baseline-history-reset]').click();
      eq(await history.locator('[data-content-total]').innerText(), '总共 24 条数据', 'history reset clears search');
      await detail.locator('[data-baseline-detail-tab="results"]').click();
      ok(await detail.locator('#baseline-detail-results-panel').isVisible(), 'current result remains accessible');
      await detail.locator('[data-baseline-detail-close]').click();
      await page.locator('[data-baseline-tasks-open]').click();
      await page.locator('[data-baseline-task-id="H-21"] [data-task-detail]').click();
      await page.locator('.baseline-task-detail [data-task-result]').click();
      eq(await detail.locator('[data-baseline-items] tr:not([data-content-empty])').evaluateAll(rows => rows.map(row => Array.from(row.cells).slice(1).map(cell => cell.textContent))), snapshot.items, 'per-task device details still show the original snapshot');
      await detail.locator('[data-baseline-detail-close]').click();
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
