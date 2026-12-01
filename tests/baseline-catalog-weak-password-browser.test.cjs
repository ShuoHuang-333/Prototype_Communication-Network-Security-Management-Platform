// Cross-page catalog state and independent weak-password result interactions.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8766';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  const baseline = await context.newPage(), param = await context.newPage();
  for (const page of [baseline, param]) {
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  }
  try {
    await baseline.goto(base + '/pages/security-overview/baseline-security/baseline-security-monitoring.html?region=fujian');
    await param.goto(base + '/pages/system-management/parameter-management/parameter-management.html?region=fujian');
    assert.deepEqual(await baseline.locator('.baseline-view-tabs [role=tab]').allTextContents(), ['配置核查结果', '漏洞扫描结果', '弱口令扫描结果', '纵向核查结果']);
    assert.equal(await param.locator('[data-parameter-row]').count(), 5);
    assert.deepEqual(await param.locator('[data-parameter-view]').allTextContents(), ['参数管理', '全部核查项', '漏洞库']);
    assert.equal(await param.locator('[data-parameter-view="rules"]').innerText(), '全部核查项');

    const vulnerabilityTab = baseline.locator('[data-baseline-view="vulnerability"]');
    const vulnerabilityPanel = baseline.locator('[data-baseline-panel="vulnerability"]');
    const vulnerabilityRows = vulnerabilityPanel.locator('[data-vulnerability-rows] tr:visible');
    const vulnerabilityDetail = baseline.locator('[data-vulnerability-drawer]');
    await vulnerabilityTab.click();
    assert.equal(await vulnerabilityPanel.locator('[data-content-total]').innerText(), '总共 10 条数据');
    assert.equal(await vulnerabilityPanel.locator('[data-content-size]').inputValue(), '20');
    const hostTypes = rows => rows.locator('td:nth-child(3)').evaluateAll(cells =>
      cells.length > 0 && cells.every(cell => PlatformBaselineChecks.supportFor({ type: cell.textContent }).category === 'host'));
    assert.ok(await hostTypes(vulnerabilityRows));
    for (const [state, status] of [['found', '发现问题'], ['clear', '未发现问题']]) {
      await vulnerabilityPanel.locator('[data-vulnerability-state]').selectOption(state);
      assert.equal(await vulnerabilityPanel.locator('[data-content-page]').innerText(), '1');
      const states = await vulnerabilityRows.locator('td:nth-child(6)').allTextContents();
      assert.ok(states.length && states.every(value => value === status));
      const trigger = vulnerabilityRows.first().locator('[data-vulnerability-open]');
      await trigger.click();
      assert.match(await vulnerabilityDetail.innerText(), /测试批次/);
      assert.equal((await vulnerabilityDetail.locator('.vulnerability-finding').count()) > 0, state === 'found');
      await baseline.keyboard.press('Escape');
      assert.ok(await trigger.evaluate(node => node === document.activeElement));
    }
    await vulnerabilityPanel.locator('[data-vulnerability-reset]').click();
    await vulnerabilityPanel.locator('[data-vulnerability-site]').selectOption('sanming');
    assert.equal(await vulnerabilityRows.count(), 3);
    await vulnerabilityPanel.locator('[data-vulnerability-search]').fill('纵向加密');
    assert.equal(await vulnerabilityPanel.locator('[data-content-total]').innerText(), '总共 0 条数据');
    await vulnerabilityPanel.locator('[data-vulnerability-search]').fill('没有匹配的设备');
    assert.equal(await vulnerabilityPanel.locator('[data-content-total]').innerText(), '总共 0 条数据');
    const completedCount = await baseline.evaluate(() => {
      const storageKey = 'security-monitoring-demo-scan-tasks-v1';
      if (localStorage.getItem(storageKey) !== null) throw new Error('Fixtures must not create tasks');
      localStorage.setItem(storageKey, JSON.stringify([
        { id: 'completed-test-scan', type: 'vulnerability', scope: 'site', siteId: 'fuzhou', startedAt: 1, durationMs: 1000, totalUnits: 36 }
      ]));
      return PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(site => site.id === 'fuzhou'))
        .filter(asset => PlatformBaselineChecks.supportFor(asset).category === 'host').length;
    });
    await baseline.reload();
    await vulnerabilityTab.click();
    await vulnerabilityPanel.locator('[data-vulnerability-site]').selectOption('fuzhou');
    assert.equal(await vulnerabilityPanel.locator('[data-content-total]').innerText(), '总共 ' + completedCount + ' 条数据');
    assert.ok(await hostTypes(vulnerabilityRows));
    await vulnerabilityRows.first().locator('[data-vulnerability-open]').click();
    assert.match(await vulnerabilityDetail.innerText(), /扫描完成/);
    await baseline.keyboard.press('Escape');

    await baseline.locator('[data-baseline-view="weak-password"]').click();
    assert.deepEqual(await baseline.locator('[data-weak-table] th').allTextContents(), ['序号', '所属节点', '设备类型', '设备名称', '核查结果', '操作']);
    assert.equal(await baseline.locator('[data-weak-row]:visible').count(), 2);
    assert.ok(await hostTypes(baseline.locator('[data-weak-row]:visible')));
    assert.equal(await baseline.locator('[aria-label="弱口令扫描结果分页"] select').inputValue(), '20');
    await baseline.locator('[data-weak-open="weak-test-01"]').click();
    const dialog = baseline.locator('[data-weak-detail] [role="dialog"]');
    assert.equal(await dialog.isVisible(), true);
    assert.deepEqual(await dialog.locator('[data-weak-detail-table] th').allTextContents(), ['用户名', '密码', '描述']);
    assert.deepEqual(await dialog.locator('[data-weak-detail-table] tbody tr:visible td').allTextContents(), ['abc', '123456', '口令过于简单']);
    assert.equal(await dialog.locator('[data-weak-detail-ip]').innerText(), '192.0.2.11');
    const bounds = await dialog.boundingBox(), canvas = await baseline.locator('main').boundingBox();
    assert.ok(bounds.x >= canvas.x && bounds.y >= canvas.y && bounds.x + bounds.width <= canvas.x + canvas.width && bounds.y + bounds.height <= canvas.y + canvas.height);
    await baseline.screenshot({ path: '/tmp/弱口令详情.png' });
    await dialog.locator('[data-tcc-filter="0"]').click();
    const detailFilter = dialog.locator('form.table-header-filter-panel:visible');
    await detailFilter.locator('[name=keyword]').fill('不存在的账户');
    await detailFilter.locator('[type=submit]').click();
    assert.match(await dialog.innerText(), /当前条件下没有匹配的弱口令/);
    assert.equal(await dialog.locator('[aria-label="弱口令详情分页"] [data-content-total]').innerText(), '总共 0 条数据');
    await baseline.keyboard.press('Escape');
    assert.equal(await baseline.evaluate(() => document.activeElement.dataset.weakOpen), 'weak-test-01');
    await baseline.locator('[data-weak-open="weak-test-02"]').click();
    assert.match(await dialog.innerText(), /无弱口令/);
    assert.match(await dialog.innerText(), /未发现弱口令/);
    await baseline.keyboard.press('Escape');
    await baseline.locator('[data-weak-table] [data-tcc-filter="4"]').click();
    const filter = baseline.locator('form.table-header-filter-panel:visible');
    await filter.locator('input[value="存在弱口令"]').check();
    await filter.locator('[type=submit]').click();
    assert.equal(await baseline.locator('[data-weak-row]:visible').count(), 1);
    assert.equal(await baseline.locator('[data-weak-row]:visible').getAttribute('data-weak-row'), 'weak-test-01');
    await baseline.locator('[data-weak-reset]').click();
    assert.equal(await baseline.locator('[data-weak-row]:visible').count(), 2);
    await baseline.locator('[data-weak-table] [data-tcc-filter="3"]').click();
    const missingFilter = baseline.locator('form.table-header-filter-panel:visible');
    await missingFilter.locator('[name=keyword]').fill('没有匹配的设备');
    await missingFilter.locator('[type=submit]').click();
    assert.equal(await baseline.locator('[data-weak-table] th').count(), 6);
    assert.equal(await baseline.locator('[aria-label="弱口令扫描结果分页"] [data-content-total]').innerText(), '总共 0 条数据');
    await baseline.locator('[data-weak-reset]').click();
    await baseline.screenshot({ path: '/tmp/弱口令结果.png' });

    await baseline.locator('[data-baseline-view="vertical"]').click();
    const vertical = baseline.locator('[data-baseline-panel="vertical"]');
    assert.ok(await vertical.isVisible());
    assert.deepEqual(await vertical.locator('th').allTextContents(), await baseline.locator('[data-baseline-headers] th').allTextContents());
    assert.deepEqual([...new Set(await vertical.locator('tbody td:nth-child(3)').allTextContents())], ['纵向加密装置']);
    assert.equal(await vertical.locator('[data-content-size]').inputValue(), '20');
    const report = baseline.locator('[data-vertical-detail]');
    const affected = vertical.locator('[data-vertical-open]').first();
    await affected.click();
    assert.equal(await baseline.locator('[role="dialog"]:visible').count(), 1);
    assert.equal(await report.locator('h3').innerText(), '纵向加密认证装置策略核查详情');
    assert.deepEqual(await report.locator('h4').allTextContents(), ['问题隧道', '问题策略', '问题隧道及关联策略']);
    assert.equal(await report.locator('table[aria-label="问题策略"] tbody tr:visible').count(), 4);
    assert.match(await report.innerText(), /端口范围过大 2 条/);
    await baseline.keyboard.press('Escape');
    assert.ok(await affected.evaluate(node => node === document.activeElement));
    await vertical.locator('[data-tcc-filter="4"]').click();
    const verticalFilter = baseline.locator('form.table-header-filter-panel:visible');
    await verticalFilter.locator('input[value="未取得"]').check();
    await verticalFilter.locator('button[type=submit]').click();
    await vertical.locator('[data-vertical-open]:visible').first().click();
    assert.match(await report.innerText(), /尚未取得该设备的纵向核查报表/);
    await baseline.keyboard.press('Escape');
    await vertical.locator('[data-vertical-reset]').click();

    await param.locator('[data-parameter-view="rules"]').click();
    assert.equal(await param.locator('[data-parameter-panel="rules"]').isVisible(), true);
    assert.deepEqual(await param.locator('.baseline-rule-table th').allTextContents(), ['规则编号','核查维度','规则名称','适用类型','版本','状态','操作']);
    assert.equal(await param.locator('[data-rule-page-size]').inputValue(), '20');
    assert.ok((await param.locator('[data-rule-row]').count()) > 0);
    await param.screenshot({ path: '/tmp/参数管理-基线规则库.png' });
    await baseline.locator('[data-baseline-view="baseline"]').click();
    await baseline.locator('[data-baseline-open]').first().click();
    assert.equal(await baseline.locator('#baseline-detail-title').innerText(), '配置核查详情');
    assert.ok(await baseline.locator('.baseline-detail-top').evaluate(node => node.offsetHeight < 180));
    const detailCount = await baseline.locator('[data-baseline-items] tr:visible').count();
    assert.equal(detailCount, 8);
    const originalTotal = await baseline.locator('[data-compliance-legend]').textContent();
    await param.locator('[data-rule-search]').fill('C01');
    await param.locator('[data-rule-row="C01"] [data-rule-action="toggle"]').click();
    assert.equal(await param.locator('[data-rule-row="C01"] [data-rule-action="toggle"]').innerText(), '启用');
    await baseline.waitForFunction(original => document.querySelector('[data-compliance-legend]').textContent !== original, originalTotal);
    assert.equal(await baseline.locator('[data-baseline-items] tr:visible').count(), detailCount - 1);
    await baseline.locator('[data-baseline-detail-close]').click();
    await baseline.locator('[data-schedule-open]').click();
    await baseline.locator('[data-schedule-form] button[type="submit"]').click();
    await baseline.locator('[data-schedule-confirm-save]').click();
    await baseline.getByText('自动核查计划已保存', { exact: true }).waitFor();
    assert.equal(await baseline.evaluate(() => JSON.parse(localStorage.getItem('communication-security-baseline-governance-v1')).rules.find(rule => rule.id === 'C01').enabled), false);
    await param.reload();
    await param.locator('[data-parameter-view="rules"]').click();
    await param.locator('[data-rule-search]').fill('C01');
    assert.equal(await param.locator('[data-rule-row="C01"] [data-rule-action="toggle"]').innerText(), '启用');
    await param.locator('[data-rule-row="C01"] [data-rule-action="toggle"]').click();
    await baseline.waitForFunction(original => document.querySelector('[data-compliance-legend]').textContent === original, originalTotal);

    await param.locator('[data-parameter-view="vulnerability-library"]').click();
    assert.equal(await param.locator('[data-parameter-panel="vulnerability-library"]').isVisible(), true);
    assert.deepEqual(await param.locator('[data-vuln-library-table] th').allTextContents(), ['CVE编号','漏洞名称','级别','CVSS得分','软件名称','漏洞描述','解决办法','漏洞公开时间','漏洞更新时间']);
    assert.equal(await param.locator('[data-vuln-library-rows] tr:visible').count(), 6);
    assert.equal(await param.locator('[aria-label="漏洞库分页"] select').inputValue(), '20');
    await param.locator('[data-vuln-library-table] [data-tcc-filter="2"]').click();
    const vulnFilter = param.locator('form.table-header-filter-panel:visible');
    await vulnFilter.locator('input[value="高危"]').check();
    await vulnFilter.locator('[type=submit]').click();
    assert.equal(await param.locator('[data-vuln-library-rows] tr:visible').count(), 2);
    await param.locator('[data-vuln-library-reset]').click();
    assert.equal(await param.locator('[data-vuln-library-rows] tr:visible').count(), 6);
    await param.locator('[data-vuln-library-update]').click();
    assert.match(await param.locator('[data-vuln-update-status]').innerText(), /外部漏洞源同步暂不可用/);
    await param.screenshot({ path: '/tmp/参数管理-漏洞库.png' });
    await param.locator('[data-parameter-view="gateway"]').click();
    assert.equal(await param.locator('[data-parameter-row]').count(), 5);
    assert.deepEqual(errors, []);
    console.log('PASS: four scoped result tabs, vertical report, weak-password details, both catalogs, and cross-page rule persistence.');
  } finally { await context.close(); await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
