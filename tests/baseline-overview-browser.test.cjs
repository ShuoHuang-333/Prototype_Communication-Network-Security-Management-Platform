// Real-browser regression for the province baseline overview and its shared result model.
// BASELINE_BASE_URL=http://127.0.0.1:8766 node tests/baseline-overview-browser.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bundledPlaywright = '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (() => { try { return require.resolve('playwright'); } catch (_) { return bundledPlaywright; } })());
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = process.env.CHROME_PATH || (fs.existsSync(macChrome) ? macChrome : undefined);
const base = process.env.BASELINE_BASE_URL || process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/baseline-security/baseline-security-monitoring.html?site=ningde';
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) });
  const errors = [], layouts = [], visitedNodes = [];
  try {
    // Storage mutations below are confined to this isolated browser context.
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(error.message));
    const ready = async () => page.waitForFunction(() => window.PlatformBaselineChecks && document.querySelectorAll('[data-baseline-asset-id]').length === 20 && document.querySelectorAll('[data-node-filter]').length === 10);
    await page.goto(url); await ready();
    const initialGovernance = await page.evaluate(() => PlatformBaselineGovernance.read());

    async function source() {
      return page.evaluate(() => {
        const records = PlatformSiteInventory.sites.flatMap(site => {
          const task = SecurityScanTasks.latest({ type: 'baseline', scope: 'site', siteId: site.id }, true);
          return PlatformSiteInventory.getSiteAssets(site).map(asset => PlatformBaselineChecks.checkAsset(asset, task ? task.id : 0));
        });
        const issues = new Map();
        let passed = 0, failed = 0, passAssets = 0, failAssets = 0, naAssets = 0;
        for (const record of records) {
          passed += record.passed; failed += record.failed;
          if (record.state === 'pass') passAssets++;
          else if (record.state === 'fail') failAssets++;
          else naAssets++;
          for (const item of record.items.filter(item => item.status === 'fail')) {
            const issue = issues.get(item.id) || { id: item.id, name: item.name, assets: new Set(), sites: new Set(), occurrences: 0 };
            issue.assets.add(record.asset.id); issue.sites.add(record.asset.siteId); issue.occurrences++;
            issues.set(item.id, issue);
          }
        }
        const top = [...issues.values()].map(issue => ({ id: issue.id, name: issue.name, assets: issue.assets.size, sites: issue.sites.size, occurrences: issue.occurrences }))
          .sort((a, b) => b.assets - a.assets || a.id.localeCompare(b.id, 'zh-CN', { numeric: true })).slice(0, 3);
        return {
          assets: records.length, passed, failed, items: records.reduce((sum, record) => sum + record.items.length, 0), passAssets, failAssets, naAssets, top,
          sites: PlatformSiteInventory.sites.map(site => ({ id: site.id, label: PlatformSiteInventory.getSiteLabel(site) })),
          recordStates: [...new Set(records.map(record => record.state))], itemStates: [...new Set(records.flatMap(record => record.items.map(item => item.status)))],
          nonzeroPending: records.some(record => record.pending !== 0),
          rows: records.map(record => ({ id: record.asset.id, site: record.asset.siteId, type: record.asset.type, name: record.asset.name, state: record.state })),
          sortedByMode: Object.fromEntries(PlatformBaselineChecks.sortModes.map(mode => [mode.id, PlatformBaselineChecks.sortRecords(records, mode.id).map(record => record.asset.id)])),
          sortedIds: Object.fromEntries(PlatformSiteInventory.sites.map(site => [site.id, PlatformBaselineChecks.sortRecords(records.filter(record => record.asset.siteId === site.id), 'failed-desc').map(record => record.asset.id)]))
        };
      });
    }

    async function assertCommonIssues(label, expected = null) {
      const summary = expected || await source();
      const actual = await page.locator('[data-common-issue-id]').evaluateAll(rows => rows.map(row => ({
        id: row.dataset.commonIssueId,
        name: row.querySelector('.baseline-common-issues__label > span').textContent,
        assets: Number.parseInt(row.querySelector(':scope > strong').textContent, 10)
      })));
      eq(actual, summary.top.map(({ id, name, assets }) => ({ id, name, assets })), label + ': the top three rules count distinct affected assets');
      ok(actual.every(issue => issue.assets <= summary.assets), label + ': issue counts remain within the explicit province scope');
      eq(await page.locator('.baseline-common-issues__label small').count(), 0, label + ': affected-node subtitles are removed');
      const shares = await page.locator('[data-common-issue-id]').evaluateAll(rows => rows.map(row => ({value:Number.parseFloat(row.style.getPropertyValue('--affected-share')),text:row.querySelector('.baseline-common-issues__share').textContent,title:row.title})));
      shares.forEach((row,i) => {ok(Math.abs(row.value-summary.top[i].assets/summary.assets*100)<1e-8,label+': bar width uses province denominator');eq(row.text,(summary.top[i].assets/summary.assets*100).toFixed(1)+'%',label+': visible ratio follows same formula');ok(row.title.includes('全省 '+summary.assets+' 台资产'),label+': tooltip names denominator');});
      return summary;
    }

    const panel = page.locator('[data-baseline-filter-panel]');
    const rowIds = () => page.locator('[data-baseline-asset-id]').evaluateAll(rows => rows.map(row => row.dataset.baselineAssetId));
    async function filter(field, values) {
      await page.locator('[data-baseline-header-filter="' + field + '"]').click();
      if (field === 'search') await panel.locator('[data-baseline-filter-keyword]').fill(values);
      else {
        const options = panel.locator('[data-baseline-option]');
        for (let index = 0; index < await options.count(); index++) {
          const option = options.nth(index);
          await option.setChecked(values.includes(await option.getAttribute('value')));
        }
      }
      await panel.locator('button[type="submit"]').click();
    }

    async function assertNoPending(label) {
      const text = await page.locator('main').textContent();
      ok(!text.includes('待核查'), label + ': visible and hidden baseline panels contain no pending-check copy');
      const auxiliary = await page.locator('main [aria-label], main [title]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('aria-label'), node.getAttribute('title')].join(' ')).join('\n'));
      ok(!auxiliary.includes('待核查'), label + ': accessibility names and tooltips contain no pending-check copy');
      eq(await page.locator('main option[value="pending"], main [data-baseline-detail-filter="pending"]').count(), 0, label + ': filters and detail counters contain no pending-check choice');
      ok(!/NaN|Infinity/.test(text), label + ': page text contains no invalid numbers');
      ok(await page.locator('main [style]').evaluateAll(nodes => nodes.every(node => !/NaN|Infinity/.test(node.getAttribute('style')))), label + ': inline chart geometry contains no invalid numbers');
    }

    async function assertLayout(viewport) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.waitForFunction(() => Number.parseFloat(getComputedStyle(document.querySelector('#prototype-canvas')).width) === 1920);
      const layout = await page.evaluate(() => {
        const canvas = document.querySelector('#prototype-canvas');
        const scale = new DOMMatrixReadOnly(getComputedStyle(canvas).transform).a;
        const grid = document.querySelector('.baseline-overview__grid').getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll('.baseline-overview__grid > article')).map(card => {
          const bounds = card.getBoundingClientRect();
          return { x: (bounds.left - grid.left) / scale, y: (bounds.top - grid.top) / scale, width: bounds.width / scale, height: bounds.height / scale };
        });
        const header = document.querySelector('.baseline-overview-card--compliance > header').getBoundingClientRect();
        const donut = document.querySelector('[data-compliance-donut]').getBoundingClientRect();
        const chart = document.querySelector('[data-node-chart]');
        const rows = Array.from(chart.querySelectorAll('[data-node-filter]')).map(row => ({ x: row.offsetLeft, y: row.offsetTop }));
        return { scale, viewportWidth: window.innerWidth, canvasWidth: Number.parseFloat(getComputedStyle(canvas).width), cards, titleToDonutGap: (donut.top - header.bottom) / scale, chart: { scrollHeight: chart.scrollHeight, clientHeight: chart.clientHeight, overflowY: getComputedStyle(chart).overflowY, rows } };
      });
      eq(layout.viewportWidth, viewport.width, viewport.width + ': the requested browser viewport is active');
      eq(layout.canvasWidth, 1920, viewport.width + ': the design canvas remains 1920 pixels wide');
      eq(layout.cards.length, 4, viewport.width + ': all four cards remain in the grid');
      ok(layout.cards.every(card => Math.abs(card.y) < 0.1), viewport.width + ': cards retain one horizontal row');
      ok(layout.cards.slice(1).every((card, index) => card.x > layout.cards[index].x + layout.cards[index].width), viewport.width + ': cards do not overlap');
      ok(layout.titleToDonutGap >= 15.9, viewport.width + ': the title and ring have at least 16 design pixels of separation');
      eq(layout.chart.overflowY, 'auto', viewport.width + ': node scrolling is internal to its card');
      ok(layout.chart.scrollHeight > layout.chart.clientHeight, viewport.width + ': all ten nodes fit in a genuinely scrollable list');
      ok(layout.chart.rows.every((row, index, rows) => Math.abs(row.x - rows[0].x) < 1 && (!index || row.y > rows[index - 1].y)), viewport.width + ': the node list has one column');
      if (layouts.length) {
        layout.cards.forEach((card, index) => Object.keys(card).forEach(field => ok(Math.abs(card[field] - layouts[0].cards[index][field]) < 0.2, viewport.width + ': card ' + index + ' keeps its design ' + field)));
      }
      layouts.push({ viewport, ...layout });
    }

    eq(await page.locator('.baseline-overview__grid > article > header h3').allTextContents(), ['全省基线合规率', '资产核查分布', '节点合规率对比', '高频不合格基线项'], 'The four cards retain distinct business roles');
    eq(await page.locator('#baseline-overview-title').innerText(), '全省核查情况', 'The obsolete node subtitle is removed');
    eq(await page.locator('#baseline-overview-title span').count(), 0, 'The old subtitle element is removed');
    eq(await page.locator('[data-baseline-page-size]').inputValue(), '20', 'Asset results default to 20 rows per page');
    eq(await page.locator('[data-rule-page-size]').inputValue(), '20', 'Rule results default to 20 rows per page');
    eq(await page.locator('[data-baseline-asset-id]').count(), 20, 'The initial province asset page contains 20 records');
    let summary = await assertCommonIssues('Initial overview');
    eq({ assets: summary.assets, passAssets: summary.passAssets, failAssets: summary.failAssets, naAssets: summary.naAssets, passed: summary.passed, failed: summary.failed, items: summary.items }, { assets: 213, passAssets: 65, failAssets: 148, naAssets: 0, passed: 1326, failed: 378, items: 1704 }, 'The two-state default records match the agreed totals');
    eq(summary.passAssets + summary.failAssets, summary.assets, 'Asset classifications sum to the full inventory');
    eq(summary.passed + summary.failed, summary.items, 'Item classifications sum to all applicable items');
    eq(summary.itemStates.sort(), ['fail', 'pass'], 'Generated item outcomes contain only pass and fail');
    eq(summary.nonzeroPending, false, 'The compatibility pending property remains zero');
    eq(await page.locator('[data-compliance-donut] strong').innerText(), '77.8%', 'The ring displays the recomputed item compliance');
    eq(await page.locator('[data-overview-item-total]').innerText(), '1,704 项', 'The ring denominator is the full applicable-item total');
    eq(await page.locator('[data-compliance-legend] strong').allTextContents(), ['1,326 项', '378 项'], 'The compliance legend uses the same item totals');
    eq(await page.locator('[data-asset-legend] strong').allTextContents(), ['65 台', '148 台'], 'The original asset distribution now has exactly two matching categories');
    ok((await page.locator('[data-asset-stacked]').getAttribute('aria-label')).includes('148 台'), 'The asset chart accessibility label is synchronized');
    await assertNoPending('Initial page');
    await assertLayout({ width: 1920, height: 1080 });
    await assertLayout({ width: 776, height: 808 });

    eq(await page.locator('.baseline-result-filters').count(), 0, 'The separate search/filter strip is removed');
    eq(await page.locator('[data-baseline-headers] th').allTextContents(), ['序号', '所属节点', '设备类型', '设备名称', '核查结果', '不合规项', '基线合规率', '操作'], 'All eight fields retain their names and order');
    eq(await page.locator('[data-baseline-header-filter]').count(), 4, 'The four searchable/filterable columns have working header controls');
    await page.locator('[data-baseline-header-filter="site"]').click();
    await panel.locator('[data-baseline-option-search]').fill('宁德');
    eq(await panel.locator('.baseline-filter-options label:visible').count(), 1, 'Enum choices can be searched inside the column dropdown');
    const popoverBounds = await panel.evaluate(node => {
      const bounds = node.getBoundingClientRect();
      return { within: bounds.left >= 0 && bounds.top >= 0 && bounds.right <= innerWidth && bounds.bottom <= innerHeight, width: bounds.width, height: bounds.height };
    });
    ok(popoverBounds.within && popoverBounds.width <= 300 && popoverBounds.height <= 340, 'The narrow-window dropdown stays within the viewport and the shared 300×340 limits');
    await panel.locator('[data-baseline-option-search]').fill('不存在的公司');
    ok(await panel.locator('[data-baseline-no-options]').isVisible(), 'The enum dropdown has a normal zero-match state');
    await page.keyboard.press('Escape');
    ok(await panel.isHidden(), 'Escape closes the column dropdown');
    ok(await page.locator('[data-baseline-header-filter="site"]').evaluate(node => node === document.activeElement), 'Escape returns focus to the exact header trigger');

    const initialNodes = await page.locator('[data-node-filter]').evaluateAll(rows => rows.map(row => ({ id: row.dataset.nodeFilter, rate: Number.parseFloat(row.querySelector('strong').textContent) })));
    ok(initialNodes.every((node, index) => !index || node.rate >= initialNodes[index - 1].rate), 'Node comparison defaults to ascending compliance');
    const beforeNodeSort = await rowIds();
    await page.locator('[data-node-sort]').click();
    eq(await page.locator('[data-node-sort-label]').innerText(), '高→低', 'The node sort button visibly switches to descending');
    eq(await page.locator('[data-node-filter]').evaluateAll(rows => rows.map(row => row.dataset.nodeFilter)), initialNodes.map(node => node.id).reverse(), 'The node comparison really reverses the complete ranking');
    eq(await rowIds(), beforeNodeSort, 'Node-card ordering does not alter the asset table');
    await page.locator('[data-node-sort]').click();
    eq(await page.locator('[data-node-sort-label]').innerText(), '低→高', 'The same button switches back to ascending');

    for (const site of summary.sites) {
      const row = page.locator('[data-node-filter="' + site.id + '"]');
      await row.scrollIntoViewIfNeeded();
      const within = await row.evaluate(node => {
        const row = node.getBoundingClientRect(), chart = node.parentElement.getBoundingClientRect();
        return { inside: row.top >= chart.top - 1 && row.bottom <= chart.bottom + 1, scrollTop: node.parentElement.scrollTop };
      });
      ok(within.inside, site.label + ': the node can be revealed within its own scrolling card');
      await row.click();
      ok((await page.locator('[data-baseline-remove-filter="site"]').innerText()).includes(site.label), site.label + ': clicking its bar updates the shared column-filter summary');
      eq(await page.locator('[data-node-filter="' + site.id + '"]').getAttribute('aria-pressed'), 'true', site.label + ': the chosen node remains selected');
      eq(await page.locator('[data-baseline-asset-id]').evaluateAll(rows => rows.map(row => row.dataset.baselineAssetId)), summary.sortedIds[site.id].slice(0, 20), site.label + ': rows come only from the selected node, without borrowing records to fill the page');
      eq(await page.locator('[data-baseline-total]').innerText(), '总共 ' + summary.sortedIds[site.id].length + ' 条数据', site.label + ': pagination counts only the selected node');
      await assertCommonIssues(site.label + ' list filter preserves the explicitly province-wide cards', summary);
      visitedNodes.push({ id: site.id, label: site.label, scrollTop: within.scrollTop });
    }
    ok(visitedNodes.some(node => node.scrollTop > 0), 'Revealing the full node set actually scrolls the list');
    eq(visitedNodes.length, 10, 'Every company in the inventory is reachable');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.locator('[data-baseline-reset]').click();
    const sourceRows = new Map(summary.rows.map(row => [row.id, row]));
    const expectedFiltered = (predicate, mode = 'failed-desc') => summary.sortedByMode[mode].filter(id => predicate(sourceRows.get(id))).slice(0, 20);
    await page.locator('[data-baseline-next]').click();
    await page.locator('[data-baseline-header-sort="failed"]').click();
    eq(await page.locator('[data-baseline-page]').innerText(), '1', 'A column sort resets the list to its first page');
    eq(await rowIds(), summary.sortedByMode['failed-asc'].slice(0, 20), 'The failed-count header sorts the entire result set before pagination');
    eq(await page.locator('[data-baseline-sort-column="failed"]').getAttribute('aria-sort'), 'ascending', 'The active column exposes its ascending direction');
    await page.locator('[data-baseline-header-sort="rate"]').click();
    eq(await rowIds(), summary.sortedByMode['rate-asc'].slice(0, 20), 'The compliance header activates its ascending order');
    await page.locator('[data-baseline-header-sort="rate"]').click();
    eq(await rowIds(), summary.sortedByMode['rate-desc'].slice(0, 20), 'The compliance header toggles to descending');
    eq(await page.locator('[data-baseline-headers] th[aria-sort]:not([aria-sort="none"])').count(), 1, 'Only one table sort column is active at a time');
    await page.locator('[data-baseline-reset]').click();
    await filter('site', ['ningde', 'quanzhou']);
    eq(await rowIds(), expectedFiltered(row => ['ningde', 'quanzhou'].includes(row.site)), 'Multiple companies in one field form a union');
    await filter('type', ['交换机', '网关网元']);
    await filter('state', ['fail']);
    const combined = row => ['ningde', 'quanzhou'].includes(row.site) && ['交换机', '网关网元'].includes(row.type) && row.state === 'fail';
    eq(await rowIds(), expectedFiltered(combined), 'Different column conditions intersect without expanding the asset scope');
    await filter('search', '  otN  ');
    eq(await rowIds(), expectedFiltered(row => combined(row) && row.name.toLowerCase().includes('otn')), 'Device-name search trims whitespace and ignores English case');
    await page.locator('[data-baseline-remove-filter="search"]').click();
    eq(await rowIds(), expectedFiltered(combined), 'Removing the name condition preserves the other column filters');
    await page.locator('[data-baseline-header-filter="site"]').click();
    eq(await panel.locator('[data-baseline-option]:checked').evaluateAll(options => options.map(option => option.value)), ['ningde', 'quanzhou'], 'The header dropdown restores the applied multi-selection');
    await panel.locator('[data-baseline-option][value="ningde"]').uncheck();
    await page.keyboard.press('Escape');
    eq(await rowIds(), expectedFiltered(combined), 'Discarding a dropdown edit preserves the applied filter');
    await page.locator('[data-baseline-header-filter="site"]').click();
    await page.locator('[data-baseline-header-filter="type"]').click();
    eq(await page.locator('[data-baseline-header-filter][aria-expanded="true"]').count(), 1, 'Only one column editor can be open');
    await page.locator('#baseline-list-title').click();
    ok(await panel.isHidden(), 'Clicking outside closes the dropdown');
    await page.locator('[data-baseline-header-filter="state"]').click();
    await panel.locator('[data-baseline-filter-clear]').click();
    eq(await page.locator('[data-baseline-remove-filter="state"]').count(), 0, 'Clear removes only the edited field condition');
    eq(await rowIds(), expectedFiltered(row => ['ningde', 'quanzhou'].includes(row.site) && ['交换机', '网关网元'].includes(row.type)), 'Clearing one field retains the other field selections');
    await page.locator('[data-baseline-page-size]').selectOption('50');
    await page.locator('[data-baseline-reset]').click();
    eq(await page.locator('[data-baseline-page-size]').inputValue(), '50', 'Reset preserves the selected page size');
    eq(await page.locator('[data-baseline-conditions]').isVisible(), false, 'Reset removes the filter summary strip completely');
    eq(await page.locator('[data-baseline-sort-column="failed"]').getAttribute('aria-sort'), 'descending', 'Reset restores the agreed failed-count descending default');
    await page.locator('[data-baseline-page-size]').selectOption('20');
    await filter('search', '不存在的资产-范围核验');
    eq(await page.locator('[data-baseline-asset-id]').count(), 0, 'A zero-result search remains empty');
    ok(await page.locator('[data-baseline-rows] .monitor-empty').isVisible(), 'A zero-result search keeps an explicit empty state');
    eq(await page.locator('[data-baseline-total]').innerText(), '总共 0 条数据', 'The empty search retains its zero-count pagination');
    await page.locator('[data-baseline-reset]').click();
    await page.locator('[data-baseline-open]').first().click();
    ok(await page.locator('[data-baseline-detail]').isVisible(), 'Asset detail opens inside the existing page');
    await assertNoPending('Asset detail');
    await page.locator('button[data-baseline-back]').click();

    const initialTop = summary.top.map(issue => ({ id: issue.id, assets: issue.assets, sites: issue.sites }));
    const toggledRule = summary.top[0].id;
    await page.locator('[data-baseline-view="rules"]').click();
    await page.locator('[data-rule-search]').fill(toggledRule);
    await page.locator('[data-rule-row="' + toggledRule + '"] [data-rule-action="toggle"]').click();
    summary = await assertCommonIssues('After stopping a rule');
    ok(!summary.top.some(issue => issue.id === toggledRule), 'A disabled rule disappears from the high-frequency findings');
    await page.reload(); await ready();
    await assertCommonIssues('Disabled rule survives page refresh', summary);
    await page.locator('[data-baseline-view="rules"]').click();
    await page.locator('[data-rule-search]').fill(toggledRule);
    await page.locator('[data-rule-row="' + toggledRule + '"] [data-rule-action="toggle"]').click();
    summary = await assertCommonIssues('After restarting the rule');
    eq(summary.top.map(issue => ({ id: issue.id, assets: issue.assets, sites: issue.sites })), initialTop, 'Restarting the rule restores the original dynamic ranking');
    await page.reload(); await ready();
    await assertCommonIssues('Reenabled rule survives page refresh', summary);

    // Duplicate rule IDs deliberately stress distinct-asset counting in this isolated context.
    await page.evaluate(() => {
      const state = PlatformBaselineGovernance.read();
      const repeated = state.rules.find(rule => rule.id === 'C04');
      state.rules.push(...Array.from({ length: 23 }, () => ({ ...repeated })));
      PlatformBaselineGovernance.write(state);
    });
    await page.reload(); await ready();
    const duplicateSummary = await assertCommonIssues('Repeated rule records');
    const repeated = duplicateSummary.top.find(issue => issue.id === 'C04');
    ok(repeated && repeated.occurrences > repeated.assets, 'The duplicate fixture contains repeated failing hits for the same assets');
    eq(repeated.assets, 213, 'Repeated hits are deduplicated to the 213 inventory assets');
    await page.evaluate(state => PlatformBaselineGovernance.write(state), initialGovernance);
    await page.reload(); await ready();

    await page.locator('[data-baseline-view="rules"]').click();
    await page.locator('[data-rule-page-size]').selectOption('100');
    await page.locator('[data-rule-state]').selectOption('enabled');
    while (await page.locator('[data-rule-action="toggle"]').count()) await page.locator('[data-rule-action="toggle"]').first().click();
    await page.locator('[data-baseline-view="baseline"]').click();
    const empty = await assertCommonIssues('All applicable rules disabled');
    eq({ assets: empty.assets, passAssets: empty.passAssets, failAssets: empty.failAssets, naAssets: empty.naAssets, items: empty.items, passed: empty.passed, failed: empty.failed }, { assets: 213, passAssets: 0, failAssets: 0, naAssets: 213, items: 0, passed: 0, failed: 0 }, 'No applicable rules does not misclassify any asset as compliant');
    eq(empty.recordStates, ['na'], 'All assets explicitly retain the no-applicable-item state');
    eq(await page.locator('[data-compliance-donut] strong').innerText(), '—', 'An empty denominator displays no percentage');
    eq(await page.locator('[data-common-issues]').innerText(), '暂无适用基线项', 'The fourth card has an honest empty state');
    ok((await page.locator('[data-asset-not-applicable]').innerText()).includes('213 台资产无适用基线项'), 'The asset card accounts for assets without applicable rules');
    eq(await page.locator('[data-baseline-asset-id]').evaluateAll(rows => [...new Set(rows.map(row => row.dataset.baselineResult))]), ['na'], 'The result table does not imply all assets passed');
    await assertNoPending('No applicable rules');
    await page.locator('[data-baseline-open]').first().click();
    ok(await page.locator('[data-baseline-detail]').isVisible(), 'A no-applicable-item asset detail still opens');
    ok(/^(无适用项|未配置适用项)$/.test(await page.locator('[data-baseline-detail-state]').innerText()), 'Detail uses the honest neutral state');
    ok((await page.locator('[data-baseline-items] .monitor-empty').innerText()).includes('没有已启用的适用基线项'), 'Detail preserves the normal item-table empty state');
    eq(await page.locator('[data-baseline-item-count]').innerText(), '显示 0 / 0 项', 'Detail keeps zero item counts');
    await assertNoPending('Empty asset detail');
    eq(errors, [], 'All browser workflows finish without page errors');
    console.log(JSON.stringify({ checks, viewports: layouts.map(layout => ({ viewport: layout.viewport, scale: layout.scale, titleToDonutGap: layout.titleToDonutGap })), visitedNodes: visitedNodes.length, errors, verification: 'Real Chromium browser with isolated local storage; frontend records only' }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
