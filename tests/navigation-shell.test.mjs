// Shared navigation behavior; run with HAPPY_DOM_PATH pointing to happy-dom/lib/index.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
// Every entry page must request the same versioned menu configuration, so a
// cached pre-feature configuration cannot keep new entries unavailable.
{
  const files = ['index.html', ...fs.readdirSync(path.join(root, 'pages'), { recursive: true }).filter(file => file.endsWith('.html')).map(file => path.join('pages', file))];
  let expectedConfig;
  for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const src = /<script\b[^>]*src="[^"]*shared\/(navigation\.config\.js[^"\s]*)"/.exec(html)?.[1];
    ok(src && /^navigation\.config\.js\?v=[A-Za-z0-9-]+$/.test(src), file + ' requests versioned navigation configuration');
    expectedConfig ||= src;
    eq(src, expectedConfig, file + ' uses the shared menu configuration version');
  }
}
const scripts = ['shared/navigation.config.js', 'shared/navigation-shell.js'];
const pageId = 'security-overview.network-architecture';
const key = 'platform-open-functions-v1:/';
async function setup({ saved = [], denyStorage = false } = {}) {
  const win = new Window({ url: 'https://navigation.test/pages/security-overview/network-architecture/network-architecture-security-monitoring.html', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  win.document.write('<body data-page-id="' + pageId + '"><header id="app-header"></header></body>');
  Object.defineProperty(win.document, 'currentScript', { configurable: true, value: { src: 'https://navigation.test/shared/navigation-shell.js' } });
  win.sessionStorage.setItem(key, JSON.stringify(saved));
  if (denyStorage) {
    win.sessionStorage.getItem = () => { throw new Error('denied'); };
    win.sessionStorage.setItem = () => { throw new Error('denied'); };
  }
  const records = [
    { id: 'urgent-a', title: '<端口异常>', severity: '紧急', status: '未确认', siteLabel: '福州', targetName: '设备 A', lastOccurredAt: '2026-10-22 08:00:00' },
    { id: 'urgent-b', title: '链路抖动', severity: '紧急', status: '处理中', siteLabel: '宁德', targetName: '设备 B', lastOccurredAt: '2026-10-22 07:00:00' },
    { id: 'completed', title: '已完成', severity: '紧急', status: '处置完成', lastOccurredAt: '2026-10-22 09:00:00' },
    { id: 'important', title: '重要告警', severity: '重要', status: '未确认', lastOccurredAt: '2026-10-22 09:00:00' }
  ];
  for (const name of ['PlatformSiteInventory', 'SecurityScanTasks', 'SecurityMonitoringDemo', 'PlatformBaselineChecks', 'PlatformAttackEvents']) win[name] = {};
  win.PlatformProvinceAlarms = { list: () => records };
  const timeouts = new Map(), intervals = []; let serial = 0;
  win.setTimeout = (callback, delay) => { timeouts.set(++serial, { callback, delay }); return serial; };
  win.clearTimeout = id => timeouts.delete(id);
  win.setInterval = (callback, delay) => { intervals.push({ callback, delay }); return ++serial; };
  scripts.forEach(file => win.eval(fs.readFileSync(path.join(root, file), 'utf8')));
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  await Promise.resolve(); await Promise.resolve();
  const $ = selector => win.document.querySelector(selector);
  return { win, $, records, timeouts, intervals };
}
{
  const { win, $, records, timeouts, intervals } = await setup({ saved: ['invalid', 'security-overview.operation-security', 'security-overview.operation-security'] });
  try {
    eq($('.primary-menu--left').querySelectorAll('[data-primary-menu]').length, 4, 'Four primary functions sit left of title');
    eq($('.primary-menu--right').querySelectorAll('[data-primary-menu]').length, 2, 'Two primary functions sit right of title');
    eq(win.document.querySelectorAll('.primary-menu-icon svg').length, 6, 'All primary icons use SVG');
    for (const [group, route] of [['resource-management', 'asset-management'], ['system-management', 'organization-management']]) {
      const menu = $('[data-primary-menu="' + group + '"]');
      const direct = new URL(menu.querySelector('a.primary-menu-button').href);
      eq(decodeURI(direct.pathname), '/传输网网络安全监测平台20261124/index.html', 'Management link uses the linked prototype');
      eq(direct.hash, '#/' + route, 'Management link selects the requested view');
      ok(menu.querySelector('[data-primary-toggle]'), 'Management link retains a secondary-menu toggle');
    }
    eq(win.document.querySelectorAll('.function-tab').length, 2, 'Stored tabs deduplicate and discard unknown functions');
    eq($('[data-function-tabs] [aria-current="page"]').dataset.functionPage, pageId, 'Current secondary function is selected');
    eq($('[data-header-clock]').textContent, '2026-10-22 08:16:46', 'Header timestamp stays fixed');
    eq($('[data-header-alarm]').dataset.headerAlarmId, 'urgent-a', 'Most recent unfinished urgent alarm comes first');
    eq($('[data-header-alarm-position]'), null, 'Header does not display the alarm rotation position');
    ok($('[data-header-alarm-text]').textContent.includes('<端口异常>'), 'Alarm text is rendered as text');
    eq($('[data-header-alarm-text]').children.length, 0, 'Alarm text cannot inject markup');
    const [firstTimer, hold] = [...timeouts.entries()].find(([, timer]) => timer.delay === 30650);
    ok(hold, '650ms entrance is followed by 30 seconds of holding');
    intervals.find(item => item.delay === 5000).callback();
    ok(timeouts.has(firstTimer), 'Source refresh does not restart the current hold');
    timeouts.delete(firstTimer); hold.callback();
    eq($('[data-header-alarm]').dataset.headerAlarmId, 'urgent-b', 'Next urgent alarm appears after the hold');
    records[1].status = '处置完成';
    win.dispatchEvent(new win.CustomEvent('platform-alarms-changed'));
    eq($('[data-header-alarm]').dataset.headerAlarmId, 'urgent-a', 'Completed alarm immediately leaves rotation');
    records[0].status = '处置完成';
    win.dispatchEvent(new win.CustomEvent('platform-alarms-changed'));
    eq($('[data-header-alarm-text]').textContent, '暂无未完成的紧急告警', 'Empty urgent queue has a business state');
    eq([...timeouts.values()].filter(timer => timer.delay === 30650).length, 0, 'Empty queue has no rotation timer');
    const toggle = $('[data-primary-toggle]'); toggle.click();
    eq(toggle.getAttribute('aria-expanded'), 'true', 'Primary function opens its dropdown');
    win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape' }));
    eq(toggle.getAttribute('aria-expanded'), 'false', 'Escape closes primary dropdown');
    $('[data-close-function="security-overview.operation-security"]').click();
    eq(win.document.querySelectorAll('.function-tab').length, 1, 'Inactive function can be closed');
    eq(JSON.parse(win.sessionStorage.getItem(key)), [pageId], 'Closed tab is removed from session state');
    $('[data-close-function="' + pageId + '"]').click();
    eq(win.location.pathname, '/index.html', 'Closing the final function returns home');
  } finally { win.happyDOM.abort(); }
}
{
  const { win, $ } = await setup({ denyStorage: true });
  try { ok($('[data-function-tabs] [aria-current="page"]'), 'Navigation works when session storage is denied'); }
  finally { win.happyDOM.abort(); }
}
// Verify the real alarm page consumes its link, locates the correct page and opens one detail layer.
{
  const relative = 'pages/security-overview/alarm-monitoring/alarm-monitoring.html';
  const win = new Window({ url: 'https://navigation.test/' + relative + '?region=fujian&alarmId=ALM-NANPING-002', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  const html = fs.readFileSync(path.join(root, relative), 'utf8');
  const errors = []; win.addEventListener('error', event => errors.push(event.message));
  win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, ''));
  Object.defineProperty(win.document, 'currentScript', { configurable: true, value: { src: 'https://navigation.test/shared/navigation-shell.js' } });
  try {
    for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)) win.eval(fs.readFileSync(path.resolve(root, path.dirname(relative), match[1].split('?')[0]), 'utf8'));
    win.document.dispatchEvent(new win.Event('DOMContentLoaded')); await Promise.resolve(); await Promise.resolve();
    const layer = win.document.querySelector('[data-alarm-drawer]');
    eq(layer.hidden, false, 'Alarm deep link opens the detail modal');
    eq(layer.dataset.unifiedAlarmDetail, 'ALM-NANPING-002', 'The modal uses the clicked unique alarm ID');
    ok(win.document.querySelector('[data-alarm-rows] [data-alarm-id="ALM-NANPING-002"]'), 'Deep-linked record appears on the located list page');
    eq(win.location.search, '?region=fujian', 'Consumed alarmId parameter is removed, preserving the region');
    win.PlatformContentLayers.close(layer);
    win.dispatchEvent(new win.CustomEvent('platform-open-alarm', { detail: { id: 'ALM-FUZHOU-002' } }));
    eq(layer.dataset.unifiedAlarmDetail, 'ALM-FUZHOU-002', 'Same-page notification selects a new alarm');
    eq(win.document.querySelectorAll('[role="dialog"]').length, 1, 'Same-page notification reuses one detail modal');
    eq(errors, [], 'Alarm page initializes and locates records without errors');
  } finally { win.happyDOM.abort(); }
}
console.log('Shared navigation: ' + checks + ' checks passed.');
