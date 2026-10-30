// Acceptance for the space overview's sidebar trend, taller topology and compact alarms.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bundled = '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (() => { try { return require.resolve('playwright'); } catch (_) { return bundled; } })());
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = process.env.CHROME_PATH || (fs.existsSync(macChrome) ? macChrome : undefined);
const url = (process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766') + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const alarmColumns = ['', '序号', '开始时间', '最新时间', '告警名称', '告警类型', '描述', '告警等级', '发起资产', '受影响资产', '上报设备', '采集设备', '区域', '安全区', '处置状态', '操作'];
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };

(async () => {
  const browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) });
  const errors = [];
  try {
    for (const viewport of [{ width: 1920, height: 1080 }, { width: 894, height: 808 }, { width: 776, height: 808 }]) {
      const page = await browser.newPage({ viewport });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
      // Observe the actual scoped record collection without regenerating asset models in the test.
      await page.evaluate(() => {
        const api = window.PortraitBehaviors;
        window.PortraitBehaviors = Object.freeze({ ...api, renderTrend(records, options) {
          window.__spaceOverviewBehaviorRecords = records;
          return api.renderTrend(records, options);
        } });
      });
      const modal = page.locator('[data-space-portrait-modal]');
      const content = modal.locator('[data-space-portrait-content]');
      const sidebar = modal.locator('[data-space-portrait-sidebar]');
      for (const siteId of ['ningde', 'fuzhou']) {
        const label = viewport.width + '/' + siteId;
        await page.locator('[data-open-site-id="' + siteId + '"]').first().click();
        await page.waitForFunction(id => NetworkTopology.getScene()?.siteId === id && document.querySelector('[data-network-graph]')?.dataset.state === 'ready', siteId);
        await page.locator('[data-topology-viewport]').press('Shift+F10');
        await page.locator('[data-topology-menu-action="spatial-profile"]').click();
        await sidebar.locator('.space-portrait-sidebar__behavior').waitFor({ state: 'visible' });

        const expected = await page.evaluate(id => {
          const site = PlatformSiteInventory.sites.find(item => item.id === id);
          const records = window.__spaceOverviewBehaviorRecords;
          const alerts = PlatformProvinceAlarms.list({ siteId: id }).filter(alert => {
            const template = PlatformSiteInventory.topology.templates.find(item => item.id === alert.assetTemplateId);
            return !template || site.siteType !== 'city' || template.domain !== 'platform' && template.id !== 'platform-firewall';
          });
          const summary = PortraitBehaviors.summarize(records);
          const chart = document.createElement('div');
          chart.innerHTML = PortraitBehaviors.renderTrend(records, { compact: true, width: 330 });
          return { behavior: [summary.total, summary.suspicious, summary.crossline].map(String), lines: Array.from(chart.querySelectorAll('polyline')).map(line => line.getAttribute('points')), total: alerts.length, titles: alerts.slice(0, 5).map(alert => alert.title) };
        }, siteId);
        eq(await content.locator('.space-portrait-overview__behavior').count(), 0, label + ': behavior panel is moved out of the central dashboard');
        eq(await sidebar.locator('.space-portrait-sidebar__behavior').count(), 1, label + ': exactly one behavior panel is in the sidebar');
        eq(await sidebar.locator('.space-portrait-sidebar__facts.is-secondary').count(), 0, label + ': duplicated behavior and alarm statistics are removed from overview');
        eq(await sidebar.locator('.space-portrait-sidebar__facts > div').count(), 8, label + ': eight asset facts are shown');
        eq(await sidebar.locator('.space-portrait-sidebar__facts dt').allTextContents(), ['空间资产', '已知设备', '未知设备', '主机设备', '安防设备', '交换机设备', '网关网元设备', '监测装置'], label + ': asset categories are ordered as requested');
        const typeCounts = await page.evaluate(id => { const site = PlatformSiteInventory.sites.find(item => item.id === id); const assets = PlatformSiteInventory.getSiteAssets(site); return ['交换机', '网关网元'].map(type => String(assets.filter(asset => asset.type === type).length)); }, siteId);
        eq(await sidebar.locator('.space-portrait-sidebar__facts > div').evaluateAll(nodes => [nodes[5].querySelector('dd').textContent, nodes[6].querySelector('dd').textContent]), typeCounts, label + ': switch and gateway counts use separate asset types');
        eq(await sidebar.locator('.space-portrait-stat-grid strong').allTextContents(), expected.behavior, label + ': moved metrics retain the same scoped behavior counts');
        eq(await sidebar.locator('.pb-trend-series polyline').evaluateAll(nodes => nodes.map(node => node.getAttribute('points'))), expected.lines, label + ': trend reuses the same records and curves');
        eq(await content.locator('.space-portrait-overview-alarm-total strong').innerText(), String(expected.total), label + ': alarm total remains scoped to this site');
        eq(await content.locator('.space-portrait-recent-alerts li > span:last-child').allTextContents(), expected.titles, label + ': five compact alarms match this site and source order');
        eq(await content.locator('.space-portrait-alert-summary').count(), 0, label + ': disposal and urgency metric cards are removed only from overview');
        eq(await content.locator('.space-portrait-control-body').innerHTML(), '', label + ': asset-control body is empty');
        eq(await content.locator('.space-portrait-overview > section > header h3').allTextContents(), ['网络空间图', '基线核查', '安全告警', '暴露面', '资产管控'], label + ': the remaining five central panels retain their roles');

        const geometry = await modal.evaluate(root => {
          const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
          const get = selector => rect(root.querySelector(selector));
          const sidebar = root.querySelector('.space-portrait-sidebar'), sidebarRect = rect(sidebar);
          const behavior = root.querySelector('.space-portrait-sidebar__behavior');
          const graph = root.querySelector('.space-portrait-sidebar__behavior .pb-trend svg');
          const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.right <= b.right + 1 && a.bottom <= b.bottom + 1;
          const outside = Array.from(root.querySelectorAll('.space-portrait-overview > section')).filter(node => !inside(rect(node), get('.space-portrait-overview'))).map(node => node.className);
          const alarmList = root.querySelector('.space-portrait-recent-alerts');
          return { sidebarWidth: getComputedStyle(sidebar).width, sidebarScroll: sidebar.scrollTop, sidebarFits: sidebar.scrollHeight <= sidebar.clientHeight + 1,
            behaviorVisible: inside(rect(behavior), sidebarRect), graphVisible: inside(rect(graph), sidebarRect), outside,
            map: get('.space-portrait-overview__map'), alerts: get('.space-portrait-overview__alerts'), risk: get('.space-portrait-overview__risk'), exposure: get('.space-portrait-overview__exposure'), control: get('.space-portrait-overview__control'),
            alarmsFit: alarmList.scrollHeight <= alarmList.clientHeight + 1,
            centralOverflow: root.querySelector('.space-portrait-content').scrollWidth > root.querySelector('.space-portrait-content').clientWidth + 1 };
        });
        ok(Number.parseFloat(geometry.sidebarWidth) > 300, label + ': sidebar is wider than the old 240px column');
        eq(geometry.sidebarScroll, 0, label + ': sidebar starts at the top');
        ok(geometry.sidebarFits && geometry.behaviorVisible && geometry.graphVisible, label + ': behavior chart is entirely visible on the initial sidebar screen');
        ok(geometry.map.h > geometry.alerts.h * 2, label + ': topology is substantially taller than the compact alarm strip');
        ok(geometry.alerts.y > geometry.map.bottom && geometry.risk.x > geometry.map.right, label + ': alarms are below the map and assessment is to its right');
        ok(geometry.exposure.y > geometry.risk.bottom && geometry.control.y > geometry.exposure.bottom, label + ': exposure and empty control remain in the right column');
        ok(geometry.alarmsFit, label + ': all five compact alarms fit in the strip');
        eq(geometry.outside, [], label + ': no central panel exceeds its grid');
        eq(geometry.centralOverflow, false, label + ': central layout does not introduce horizontal overflow');

        await modal.locator('[data-space-portrait-tab="assets"]').click();
        eq(await modal.locator('[data-space-page-size]').inputValue(), '20', label + ': asset list retains its default page size');
        eq(await sidebar.locator('.space-portrait-sidebar__behavior').count(), 0, label + ': overview chart is absent from other tabs');
        eq(await sidebar.evaluate(node => getComputedStyle(node).width), '240px', label + ': non-overview sidebar width remains unchanged');
        await modal.locator('[data-space-portrait-tab="alerts"]').click();
        eq(await content.locator('.unified-alarm-table thead th').allTextContents(), alarmColumns, label + ': full alarm tab retains all sixteen fixed columns');
        await modal.locator('[data-space-portrait-tab="vulnerability"]').click();
        eq(await modal.locator('[data-space-portrait-tab="vulnerability"]').innerText(), '基线核查', label + ': baseline tab title');
        eq(await modal.locator('.pv-table thead th').allTextContents(), ['序号', '设备名称', '设备IP', '设备类型', '核查结果', '不合规项', '合规率', '操作'], label + ': baseline columns');
        const baseline = await page.evaluate(id => {
          const site = PlatformSiteInventory.sites.find(item => item.id === id);
          const task = SecurityScanTasks.latest({ type: 'baseline', scope: 'site', siteId: id }, true);
          return PlatformSiteInventory.getSiteAssets(site).map(asset => PlatformBaselineChecks.checkAsset(asset, task ? task.id : 0));
        }, siteId);
        const shown = await modal.locator('[data-pv-rows] tr[data-pv-row]').first().locator('td').allTextContents();
        const record = baseline.find(item => item.asset.name === shown[1]);
        ok(record && shown[4] === ({fail: '存在不合规', pass: '全部合格', na: '无适用项'})[record.state] && shown[5] === String(record.failed), label + ': asset result matches shared baseline model');
        eq(await modal.locator('[data-pv-size]').inputValue(), '20', label + ': assessment keeps its default page size');
        await modal.locator('[data-space-portrait-tab="overview"]').click();
        eq(await sidebar.locator('.space-portrait-stat-grid strong').allTextContents(), expected.behavior, label + ': overview counts survive tab roundtrip');
        if (process.env.SPACE_OVERVIEW_SCREENSHOT && viewport.width === 1920 && siteId === 'ningde') await page.screenshot({ path: process.env.SPACE_OVERVIEW_SCREENSHOT });
        await page.keyboard.press('Escape');
        ok(await modal.isHidden(), label + ': Escape closes the portrait');
        await page.locator('[data-back-overview]').click();
      }

      // Exercise zero scoped alarms without mutating shared fixtures or browser storage.
      await page.evaluate(() => { const source = window.PlatformProvinceAlarms; window.PlatformProvinceAlarms = Object.freeze({ ...source, list(query) { return query?.siteId === 'ningde' ? [] : source.list(query); } }); });
      await page.locator('[data-open-site-id="ningde"]').first().click();
      await page.waitForFunction(() => NetworkTopology.getScene()?.siteId === 'ningde' && document.querySelector('[data-network-graph]')?.dataset.state === 'ready');
      await page.locator('[data-topology-viewport]').press('Shift+F10');
      await page.locator('[data-topology-menu-action="spatial-profile"]').click();
      eq(await content.locator('.space-portrait-overview-alarm-total strong').innerText(), '0', viewport.width + ': zero alarm count is preserved');
      eq(await content.locator('.space-portrait-recent-alerts').innerText(), '暂无安全告警', viewport.width + ': empty alarm scope remains empty');
      await page.close();
    }
    eq(errors, [], 'No browser runtime errors');
    console.log('Space portrait overview: ' + checks + ' checks passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
