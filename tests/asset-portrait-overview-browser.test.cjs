// Browser acceptance for the asset-overview composition and first-screen sidebar trend.
// PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome TOPOLOGY_BASE_URL=http://127.0.0.1:8766 node tests/asset-portrait-overview-browser.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bundledPlaywright = '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (() => { try { return require.resolve('playwright'); } catch (_) { return bundledPlaywright; } })());
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = process.env.CHROME_PATH || (fs.existsSync(macChrome) ? macChrome : undefined);
const base = process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766';
const url = base + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const alarmColumns = ['', '序号', '开始时间', '最新时间', '告警名称', '告警类型', '描述', '告警等级', '发起资产', '受影响资产', '上报设备', '采集设备', '区域', '安全区', '处置状态', '操作'];
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const plusDays = (day, delta) => new Date(Date.parse(day + 'T12:00:00Z') + delta * 86400000).toISOString().slice(0, 10);
function timeOf(alert) { return [alert.lastOccurredAt, alert.occurredAt].find(value => /^\d{4}-\d{2}-\d{2}/.test(value || '') && Number.isFinite(Date.parse(value.replace(' ', 'T')))) || ''; }
function expectedRange(alerts, start, end) {
  return alerts.filter(alert => { const day = timeOf(alert).slice(0, 10); return day && day >= start && day <= end; }).sort((a, b) => timeOf(b).localeCompare(timeOf(a)) || a.id.localeCompare(b.id));
}
(async () => {
  const browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) });
  const errors = [], assetsChecked = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    const modal = page.locator('[data-asset-portrait-modal]');
    const content = page.locator('[data-asset-portrait-content]');
    const overview = content.locator('[data-pao-view]');
    const ready = site => page.waitForFunction(id => document.querySelector('[data-network-graph]')?.dataset.state === 'ready' && window.NetworkTopology.getScene()?.siteId === id, site);
    await page.locator('[data-open-site-id="ningde"]').first().click(); await ready('ningde');
    const targetIds = await page.evaluate(() => {
      const site = PlatformSiteInventory.sites.find(item => item.id === 'ningde');
      const assets = PlatformSiteInventory.getSiteAssets(site);
      return { bastion: assets.find(asset => asset.type === '堡垒机')?.id, zeroSwitch: assets.find(asset => asset.type === '交换机' && PlatformProvinceAlarms.list({ assetId: asset.id }).length === 0)?.id };
    });
    eq(targetIds.bastion, 'ningde-asset-operations-bastion', 'Bastion identity is taken from the actual inventory');
    ok(targetIds.zeroSwitch, 'Inventory contains a switch with no explicitly associated alarms');
    async function openAsset(id) {
      await page.locator('[data-topology-asset-layer] [data-device-id="' + id + '"]').press('Shift+F10');
      await page.locator('[data-asset-menu-action="portrait"]').click();
      await page.locator('[data-asset-portrait-tab="overview"]').click();
      await overview.waitFor({ state: 'visible' });
      await page.locator('[data-asset-portrait-sidebar]').evaluate(node => { node.scrollTop = 0; });
      assetsChecked.push(id);
    }
    async function closeAsset() { await page.locator('[data-asset-portrait-close="button"]').click(); }
    async function sourceAlerts(id) { return page.evaluate(id => PlatformProvinceAlarms.list({ assetId: id }).map(alert => ({ id: alert.id, title: alert.title, status: alert.status, occurredAt: alert.occurredAt, lastOccurredAt: alert.lastOccurredAt, assetIds: alert.assetIds })), id); }
    async function compareCounts(expected, label) {
      eq(Number(await overview.locator('.pao-alert-total strong').innerText()), expected.length, label + ': total matches the same asset and date window');
      const actual = await overview.locator('.pao-alert-statuses > div').evaluateAll(nodes => Object.fromEntries(nodes.map(node => [node.querySelector('span').textContent, Number(node.querySelector('strong').textContent)])));
      eq(actual, Object.fromEntries(['未确认', '处置中', '处置完成'].map(status => [status, expected.filter(alert => (alert.status === '处理中' ? '处置中' : alert.status) === status).length])), label + ': all three disposal statuses retain their meanings');
      eq(await overview.locator('.pao-alarm-name').evaluateAll(nodes => nodes.map(node => node.title)), expected.slice(0, 5).map(alert => alert.title), label + ': recent alarms come only from the current scoped records');
      eq(await overview.locator('.pao-latest-alerts li time').allTextContents(), expected.slice(0, 5).map(timeOf), label + ': recent alarm dates use the same latest-time evidence as sorting and filtering');
    }
    async function checkSidebar(label, checkFont = true) {
      const geometry = await page.locator('[data-asset-portrait-sidebar]').evaluate(sidebar => {
        const bounds = sidebar.getBoundingClientRect(), svg = sidebar.querySelector('.portrait-sidebar-behavior .pb-trend svg');
        const lines = svg ? Array.from(svg.querySelectorAll('polyline')).map(line => { const r = line.getBoundingClientRect(); return { width: r.width, height: r.height, visibleHeight: Math.max(0, Math.min(r.bottom, bounds.bottom) - Math.max(r.top, bounds.top)) }; }) : [];
        const fontSizes = svg ? Array.from(svg.querySelectorAll('text')).map(text => { const ctm = text.getScreenCTM(); return Number.parseFloat(getComputedStyle(text).fontSize) * Math.hypot(ctm.a, ctm.b); }) : [];
        return { scrollTop: sidebar.scrollTop, lines, fontSizes };
      });
      eq(geometry.scrollTop, 0, label + ': sidebar remains at its initial scroll position');
      ok(geometry.lines.some(line => line.width > 20 && line.height > 1 && line.visibleHeight >= line.height - 1), label + ': an actual non-flat behavior curve is visible on the first screen');
      if (checkFont) ok(geometry.fontSizes.length > 0 && Math.min(...geometry.fontSizes) >= 10, label + ': effective SVG text remains at least 10 CSS px on the 1920 design canvas');
    }
    async function checkComposition(label, router = false) {
      eq(await overview.locator('.asset-portrait-panel').count(), 5, label + ': overview contains exactly the five requested panels');
      eq(await overview.locator('.asset-portrait-panel > header h3').allTextContents(), ['网络空间图', '安全告警', router ? '安全评估' : '基线核查', '暴露面', '资产管控'], label + ': all five panel roles remain explicit');
      eq(await overview.locator('.pao-control-body').evaluate(node => node.innerHTML.trim()), '', label + ': asset-control body is truly empty');
      eq(await overview.locator('.pao-control-body').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(255, 255, 255)', label + ': empty asset-control body remains white');
      ok(await overview.locator('.asset-portrait-panel').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).backgroundColor === 'rgb(255, 255, 255)')), label + ': overview cards retain the platform white surface');
      ok(await overview.evaluate(node => node.scrollWidth <= node.clientWidth + 1), label + ': overview does not create a horizontal overflow outside its own cards');
      if (!router) {
        eq(await overview.locator('.pao-baseline-summary span').allTextContents(), ['基线项合规率', '适用项', '合格项', '不合规项'], label + ': baseline summary uses item counts');
        eq(await overview.locator('.pao-assessment-table th').allTextContents(), ['核查维度', '基线项', '当前配置'], label + ': baseline item fields');
      }
      eq(await overview.locator('.pao-exposure-metric--protocols strong').innerText(), '未取得', label + ': missing application-protocol evidence is preserved');
    }
    async function customRange(start, end) {
      await overview.locator('[data-pao-period="custom"]').click();
      const form = overview.locator('[data-pao-custom-form]');
      await form.locator('[name="start"]').fill(start); await form.locator('[name="end"]').fill(end);
      await form.locator('button[type="submit"]').click();
    }
    for (const id of [targetIds.bastion, 'ningde-asset-terminal-01']) {
      await openAsset(id); await checkComposition(id); await checkSidebar(id);
      const baselineExpected = await page.evaluate(assetId => { const site = PlatformSiteInventory.sites.find(item => item.id === 'ningde'); const asset = PlatformSiteInventory.getSiteAssets(site).find(item => item.id === assetId); const task = SecurityScanTasks.latest({type:'baseline',scope:'site',siteId:site.id}, true); const r = PlatformBaselineChecks.checkAsset(asset, task ? task.id : 0); return [r.rate == null ? '—' : r.rate.toFixed(1) + '%', String(r.items.length), String(r.passed), String(r.failed)]; }, id);
      eq(await overview.locator('.pao-baseline-summary strong').allTextContents(), baselineExpected, id + ': summary matches this asset baseline results');
      let alerts = await sourceAlerts(id);
      const anchor = alerts.map(timeOf).filter(Boolean).sort().at(-1)?.slice(0, 10);
      ok(alerts.every(alert => alert.assetIds.includes(id)), id + ': source query has explicit asset association');
      if (anchor) {
        await compareCounts(expectedRange(alerts, plusDays(anchor, -6), anchor), id + ': initial week');
        if (id === 'ningde-asset-terminal-01') {
          const pending = expectedRange(alerts, plusDays(anchor, -6), anchor).find(alert => alert.status === '未确认');
          ok(pending, 'Isolated browser context has a scoped unconfirmed alarm for the status workflow');
          ok(await page.evaluate(alarmId => PlatformProvinceAlarms.updateStatus(PlatformProvinceAlarms.get(alarmId), '处置中'), pending.id), 'Explicitly confirming an isolated alarm succeeds');
          alerts = await sourceAlerts(id);
          await compareCounts(expectedRange(alerts, plusDays(anchor, -6), anchor), id + ': confirmed status synchronization');
          eq(alerts.find(alert => alert.id === pending.id).status, '处置中', 'Overview confirmation reflects the shared disposal state');
          ok(await page.evaluate(alarmId => PlatformProvinceAlarms.updateStatus(PlatformProvinceAlarms.get(alarmId), '处置完成', '浏览器回归完成核验'), pending.id), 'Explicitly completing the isolated alarm succeeds');
          alerts = await sourceAlerts(id);
          await compareCounts(expectedRange(alerts, plusDays(anchor, -6), anchor), id + ': completed status synchronization');
          const completed = alerts.find(alert => alert.id === pending.id);
          eq(completed.status, '处置完成', 'Overview completion reflects the shared disposal state');
          eq([completed.occurredAt, completed.lastOccurredAt], [pending.occurredAt, pending.lastOccurredAt], 'Disposal changes do not rewrite the fixed occurrence-time evidence');
        }
        await overview.locator('[data-pao-period="month"]').click();
        await compareCounts(expectedRange(alerts, plusDays(anchor, -29), anchor), id + ': month');
      } else await compareCounts([], id + ': no dated alerts');
      await overview.locator('[data-pao-period="custom"]').click();
      const form = overview.locator('[data-pao-custom-form]');
      ok(await form.evaluate(node => node.matches(':popover-open')), id + ': custom range is a native popover');
      const dialogCount = await page.locator('[role="dialog"]:visible').count();
      await page.keyboard.press('Escape');
      ok(await modal.isVisible(), id + ': date-popover Escape preserves the portrait');
      ok(await form.isHidden(), id + ': date-popover Escape closes the editor');
      eq(await page.evaluate(() => document.activeElement?.dataset.paoPeriod), 'custom', id + ': Escape returns focus to the custom-range anchor');
      eq(await page.locator('[role="dialog"]:visible').count(), dialogCount, id + ': custom range adds no nested modal');
      if (anchor) {
        await customRange(anchor, anchor);
        await compareCounts(expectedRange(alerts, anchor, anchor), id + ': inclusive single day');
      }
      await customRange('2099-01-01', '2099-01-01');
      await compareCounts([], id + ': zero-result range');
      ok(await overview.locator('.pao-no-alerts').isVisible(), id + ': zero-result overview keeps an explicit empty state');
      await overview.locator('[data-asset-portrait-tab="alerts"]').click();
      const full = content.locator('[data-unified-alarm-view]');
      eq(await full.locator('thead th').evaluateAll(nodes => nodes.map(node => node.querySelector('.table-header-cell > span')?.textContent || node.textContent)), alarmColumns, id + ': full alarm list retains all sixteen columns');
      eq(await full.locator('[data-content-size]').inputValue(), '20', id + ': full alarm list retains the 20-row default');
      eq((await full.locator('[data-portrait-alert-row]').evaluateAll(nodes => nodes.map(node => node.dataset.portraitAlertRow))).sort(), alerts.map(alert => alert.id).sort(), id + ': opening all alarms preserves asset scope and does not inherit a zero overview date range');
      await closeAsset();
    }
    await openAsset(targetIds.zeroSwitch); await checkComposition('zero-alarm switch'); await checkSidebar('zero-alarm switch');
    eq((await sourceAlerts(targetIds.zeroSwitch)).length, 0, 'Chosen switch has no source alarms');
    await compareCounts([], 'zero-alarm switch');
    ok(await overview.locator('.pao-no-alerts').isVisible(), 'Zero-alarm switch does not borrow alarms from other assets');
    for (const width of [895, 776]) {
      await page.setViewportSize({ width, height: 808 });
      await checkComposition('viewport ' + width); await checkSidebar('viewport ' + width, false);
      for (const selector of ['.pao-vulnerability', '.pao-exposure', '.pao-control']) {
        await overview.locator(selector).scrollIntoViewIfNeeded();
        const rectangle = await overview.locator(selector).boundingBox();
        ok(rectangle && rectangle.width > 0 && rectangle.height > 0, 'Viewport ' + width + ': right-side panel remains reachable ' + selector);
        ok(rectangle.x >= -1 && rectangle.y >= -1 && rectangle.x + rectangle.width <= width + 1 && rectangle.y + rectangle.height <= 809, 'Viewport ' + width + ': the scrolled right-side panel is actually visible ' + selector);
      }
      await overview.locator('[data-pao-period="custom"]').click();
      const popup = overview.locator('[data-pao-custom-form]'), box = await popup.boundingBox();
      ok(box && box.width <= 301 && box.height <= 341 && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= 809, 'Viewport ' + width + ': compact date popup stays in the visible viewport');
      await page.keyboard.press('Escape');
      ok(await modal.isVisible(), 'Viewport ' + width + ': Escape retains the asset portrait');
    }
    await page.setViewportSize({ width: 1920, height: 1080 }); await closeAsset();
    await page.locator('[data-topology-site-select]').selectOption('backbone'); await ready('backbone');
    await openAsset('backbone-router-core-a'); await checkComposition('backbone router', true); await checkSidebar('backbone router');
    ok((await overview.locator('.pao-assessment-override').innerText()).includes('漏洞扫描结果'), 'Backbone assessment preserves the existing result boundary');
    eq(await overview.locator('.pao-exposure-metric strong').allTextContents(), ['未取得', '未取得', '未取得', '未取得'], 'Backbone exposure remains unknown instead of borrowing generic fixture values');
    eq(errors, [], 'Browser acceptance produces no runtime errors');
    console.log(JSON.stringify({ checks, assetsChecked, viewports: [1920, 895, 776], errors }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
