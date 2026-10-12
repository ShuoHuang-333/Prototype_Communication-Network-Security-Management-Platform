// Offline DOM checks for all ready secondary functions. No browser rendering is implied.
// Run with HAPPY_DOM_PATH pointing to an existing happy-dom installation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'shared/navigation.config.js'), 'utf8'), config);
const ready = config.window.PlatformNavigation.navigation.flatMap(group => group.children).filter(item => item.ready);
let checks = 0;
const check = (condition, message) => { checks++; assert.ok(condition, message); };
const eq = (actual, expected, message) => { checks++; assert.deepEqual(actual, expected, message); };

async function setup(item) {
  const url = 'https://offline-interactions.test/' + item.href + '?site=fuzhou';
  const win = new Window({ url, settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  const errors = [];
  win.addEventListener('error', event => errors.push(String(event.error || event.message)));
  const html = fs.readFileSync(path.join(root, item.href), 'utf8');
  win.localStorage.setItem('security-monitoring-demo-scan-tasks-v1', JSON.stringify([{ id: 'completed-scan', type: 'vulnerability', scope: 'site', siteId: 'fuzhou', startedAt: 1, durationMs: 1000, totalUnits: 32, siteLabel: '福州主调' }]));
  win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, ''));
  await win.happyDOM.whenAsyncComplete();
  for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)) {
    const src = match[1].split('?')[0];
    win.eval(fs.readFileSync(path.resolve(root, path.dirname(item.href), src), 'utf8'));
  }
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  const $ = selector => win.document.querySelector(selector);
  const $$ = selector => Array.from(win.document.querySelectorAll(selector));
  const click = selector => { const node = typeof selector === 'string' ? $(selector) : selector; check(!!node, 'control exists: ' + selector); node.focus(); node.click(); return node; };
  const change = (selector, value, type = 'change') => { const node = $(selector); node.value = value; node.dispatchEvent(new win.Event(type, { bubbles: true })); };
  const esc = () => win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const visibleRows = selector => $$(selector).filter(row => !row.hidden);
  return { win, $, $$, click, change, esc, errors, url, visibleRows };
}

for (const item of ready) {
  const app = await setup(item);
  const { win, $, $$, click, change, esc, errors, url, visibleRows } = app;
  try {
    check(!!win.PlatformContentLayers, item.label + ' has shared in-page interactions');
    check(!!$('#app-header [data-primary-toggle]'), item.label + ' retains top navigation');
    eq(errors, [], item.label + ' initializes without errors');
    if (item.id === 'network-architecture') {
      check(!$('.page-heading'), 'annotation 1 removes duplicated architecture heading');
      check($('[data-overview-resource-stats]').parentElement.matches('main'), 'annotation 2 puts totals above workspace');
      const totals = $('[data-overview-resource-stats]').textContent;
      click('[data-architecture-zoom-in]');
      const architectureTransform = $('[data-architecture-canvas]').style.transform;
      $('[data-architecture-viewport]').scrollTop = 113;
      const city = click('.site-card--city');
      check(!$('[data-overview-view]').hidden, 'drilldown keeps the workspace mounted');
      check(!$$('[data-overview-scene]').some(panel => !panel.hidden), 'overview panels yield to the selected topology');
      check($('[data-topology-detail-view]').closest('.overview-main-layout'), 'topology uses the same workspace columns');
      eq($('[data-overview-resource-stats]').textContent, totals, 'drilldown retains province totals');
      check($('[data-detail-context-title]').textContent.includes(city.dataset.siteId === 'xiamen' ? '厦门' : city.querySelector('strong')?.textContent || ''), 'title identifies selected city');
      const firstId = $('[data-open-alert-id]')?.dataset.openAlertId;
      const another = Array.from($('[data-topology-site-select]').options).find(option => option.value !== city.dataset.siteId && option.value !== 'backbone');
      change('[data-topology-site-select]', another.value);
      eq($('[data-topology-site-select]').value, another.value, 'location can switch while drilled down');
      check($('[data-detail-context-title]').textContent.includes(another.textContent), 'location switch updates topology title');
      check($('[data-open-alert-id]')?.dataset.openAlertId !== firstId, 'location switch updates right-side alerts');
      for (const option of Array.from($('[data-topology-site-select]').options)) {
        change('[data-topology-site-select]', option.value);
        eq($$('.detail-inspector > section').length, 1, option.textContent + ' uses a single alert section');
        check(!$('.detail-inspector .device-inspector'), option.textContent + ' has no asset information sidebar');
        const alerts = $('[data-detail-alert-list]').innerHTML;
        click('[data-topology-asset-layer] [data-device-id]');
        eq($('[data-detail-alert-list]').innerHTML, alerts, option.textContent + ' asset selection preserves location alerts');
      }
      change('[data-topology-site-select]', another.value);
      const assetTrigger = $('[data-topology-asset-layer] [data-device-id]');
      assetTrigger.dispatchEvent(new win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 400, clientY: 300 }));
      click('[data-asset-menu-action="node-info"]');
      check(!$('.content-layer').hidden, 'site node information remains available as a modal');
      esc();
      const alertTrigger = click('[data-open-alert-id]');
      check(!$('.content-layer').hidden, 'architecture alert detail opens as modal');
      const popupClose = $('.content-layer button[data-content-dismiss]');
      popupClose.focus();
      win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
      eq(win.document.activeElement, popupClose, 'alert modal owns keyboard focus above topology');
      esc(); eq(win.document.activeElement, alertTrigger, 'alert close restores right-side row focus');
      check(!$('[data-topology-detail-view]').hidden, 'closing alert does not leave drilldown');
      $('[data-topology-canvas]').dispatchEvent(new win.MouseEvent('contextmenu', { bubbles: true, clientX: 400, clientY: 300 }));
      click('[data-topology-menu-action="spatial-profile"]');
      click('[data-space-portrait-tab="assets"]');
      eq($$('[data-space-open-asset-id]').length, 20, 'space asset list defaults to 20 rows');
      click('[data-space-assets-page="next"]');
      const spaceRows = $('[data-space-portrait-content]').innerHTML;
      const spaceTrigger = click('[data-space-open-asset-id]');
      check(!$('[data-space-portrait-modal]').hidden, 'space catalog stays mounted behind asset detail');
      eq($('[data-asset-portrait-modal]').dataset.presentation, 'modal', 'space list asset details use modal presentation');
      check($('[data-space-portrait-modal]').inert, 'space drawer disabled during asset detail');
      esc(); check(!$('[data-space-portrait-modal]').inert, 'space drawer restored after asset detail');
      eq($('[data-space-portrait-content]').innerHTML, spaceRows, 'space page and filters survive asset detail');
      eq(win.document.activeElement, spaceTrigger, 'asset detail returns to space list row');
      click('[data-space-portrait-close="button"]');
      click('[data-back-overview]');
      eq($('[data-architecture-canvas]').style.transform, architectureTransform, 'return retains architecture zoom');
      eq($('[data-architecture-viewport]').scrollTop, 113, 'return retains architecture scroll');
      eq(win.document.activeElement, city, 'return restores city focus');
    } else if (item.id === 'baseline-security') {
      check($('[data-run-baseline]').closest('.monitor-task-toolbar'), 'annotation 4 places actions alongside progress');
      check($('[data-show-baseline-view]').closest('.baseline-list-card .monitor-card-head'), 'annotation 5 places result tabs in the table heading');
      eq($$('[data-baseline-rows] tr').length, 20, 'baseline defaults to 20 rows');
      click('[data-baseline-next]');
      const page = $('[data-baseline-page]').textContent;
      const rows = $('[data-baseline-rows]').innerHTML;
      const trigger = click('[data-baseline-open]');
      check(!$('[data-baseline-detail]').hidden, 'baseline detail opens');
      check(!$('[data-baseline-list]').hidden, 'baseline modal leaves list visible');
      check(!!$('[data-baseline-detail] [role="dialog"][aria-modal="true"]'), 'baseline detail has modal semantics');
      check($('.baseline-results').inert, 'baseline modal disables underlying results');
      const child = win.PlatformContentLayers.showDetail('关联记录', '<p>当前资产记录</p>', $('button[data-baseline-back]'));
      esc(); check(!child.isConnected, 'Escape closes only the nested detail');
      check(!$('[data-baseline-detail]').hidden, 'parent modal stays open');
      esc(); eq(win.document.activeElement, trigger, 'baseline close restores list row focus');
      eq($('[data-baseline-page]').textContent, page, 'baseline page survives modal');
      eq($('[data-baseline-rows]').innerHTML, rows, 'baseline rows survive modal');
      check(!$('.baseline-results').inert, 'background restored after modal');
      click('[data-show-vulnerability-view]');
      eq(visibleRows('[data-vulnerability-rows] tr').length, 20, 'vulnerability defaults to 20 rows');
      click('[data-vulnerability-list] [data-content-next]');
      const vulnerabilityRows = visibleRows('[data-vulnerability-rows] tr').map(row => row.textContent);
      const vulnerabilityTrigger = click(visibleRows('[data-vulnerability-rows] tr')[0].querySelector('[data-vulnerability-open]'));
      check(!$('[data-vulnerability-drawer]').hidden, 'vulnerability result opens in centered layer');
      esc(); eq(win.document.activeElement, vulnerabilityTrigger, 'vulnerability close restores row focus');
      eq(visibleRows('[data-vulnerability-rows] tr').map(row => row.textContent), vulnerabilityRows, 'vulnerability page survives modal');
      const fixture = win.PlatformContentLayers.showDetail('关联资产', '<table><thead><tr><th>对象</th></tr></thead><tbody>' + Array.from({ length: 41 }, (_, index) => '<tr><td>资产-' + String(index + 1).padStart(2, '0') + '</td></tr>').join('') + '</tbody></table>', vulnerabilityTrigger);
      const table = fixture.querySelector('table');
      eq(Array.from(table.querySelectorAll('tbody tr')).filter(row => !row.hidden).length, 20, 'shared popup table defaults to 20');
      fixture.querySelector('[data-content-next]').click();
      check(!table.querySelectorAll('tbody tr')[20].hidden, 'shared popup pager advances to row 21');
      const pager = win.PlatformContentLayers.paginate(table);
      eq(pager.search('资产-41'), 1, 'shared search reaches rows outside current page');
      check(!table.querySelectorAll('tbody tr')[40].hidden, 'matched last row is visible');
      eq(pager.search('不存在'), 0, 'shared search retains empty result');
      check(!table.querySelector('[data-content-empty]').hidden, 'empty search shows a business empty state');
      pager.search(''); fixture.querySelector('[data-content-jump]').value = '999';
      fixture.querySelector('[data-content-jump]').dispatchEvent(new win.Event('change', { bubbles: true }));
      eq(fixture.querySelector('[data-content-page]').textContent, '3', 'shared page jump clamps to last page');
      esc();
      click('[data-vulnerability-list] [data-show-baseline-view]');
      check(!$('[data-baseline-list]').hidden, 'visible vulnerability table tab returns to baseline results');
      eq($('[data-baseline-list] [data-show-baseline-view]').getAttribute('aria-pressed'), 'true', 'table result tabs stay synchronized');
    } else if (item.id === 'network-attack') {
      change('[data-attack-search]', '登录', 'input');
      const list = $('[data-attack-rows]').innerHTML;
      const trigger = click('[data-attack-open]');
      check(!$('[data-attack-list]').hidden, 'attack modal retains event list');
      check(!!$('[data-attack-detail] [role="dialog"][aria-modal="true"]'), 'attack details have modal semantics');
      click('[data-attack-tab="behavior"]');
      check($('[data-attack-analysis]').textContent.includes('行为证据'), 'attack evidence still works inside modal');
      esc(); eq(win.document.activeElement, trigger, 'attack close restores list focus');
      eq($('[data-attack-search]').value, '登录', 'attack search survives modal');
      eq($('[data-attack-rows]').innerHTML, list, 'attack list survives modal');
      const updated = click('[data-attack-open]').dataset.attackOpen;
      click('[data-attack-progress]'); esc();
      eq(win.document.activeElement.dataset.attackOpen, updated, 'status update restores focus to rerendered list row');
      check($('[data-attack-rows]').textContent.includes('处理中'), 'event status update remains reflected in original list');
    } else if (item.id === 'alarm-monitoring') {
      eq($$('[data-alarm-rows] tr').length, 20, 'alarms default to 20 rows');
      const order = Array.from($('[data-alarm-pagination]').children).map(node => node.tagName);
      eq(order, ['SPAN', 'BUTTON', 'SPAN', 'BUTTON', 'SELECT', 'LABEL'], 'alarms follow required pager order');
      click('[data-alarm-page="next"]');
      const list = $('[data-alarm-rows]').innerHTML;
      const trigger = click('[data-alarm-open]');
      check(!!$('[data-alarm-drawer] [role="dialog"]'), 'alarm opens in a dialog');
      esc(); eq(win.document.activeElement, trigger, 'alarm close restores row focus');
      eq($('[data-alarm-rows]').innerHTML, list, 'alarm page survives modal');
      change('[data-alarm-page-size]', '50'); eq($('[data-alarm-page-size]').value, '50', 'alarm size selection works');
      change('[data-alarm-jump]', '999'); check(Number($('[data-alarm-jump]').value) < 999, 'alarm jump clamps to last page');
    } else if (item.id === 'operation-security') {
      const trigger = click('[data-operation-detail]');
      check(!$('[data-operation-modal]').hidden, 'runtime detail retains modal');
      check(!$('.page-content').hidden, 'runtime list stays mounted');
      esc(); eq(win.document.activeElement, trigger, 'runtime close restores row focus');
    } else if (item.id === 'security-audit') {
      const trigger = click('[data-detail]');
      check(!$('[id="audit-modal-layer"]').hidden, 'audit evidence retains modal');
      esc(); eq(win.document.activeElement, trigger, 'audit close restores row focus');
      const insights = click('#audit-toggle-insights');
      check(!$('#audit-insights').hidden && $('#audit-insights').classList.contains('content-layer--drawer'), 'audit analysis opens as drawer');
      esc(); eq(win.document.activeElement, insights, 'audit drawer close restores entry focus');
      click('#audit-toggle-insights');
      click('[data-day]'); check($('#audit-insights').hidden, 'chart drill returns to filtered in-page table');
      check(!$('#audit-background').inert, 'audit drill releases background');
    } else {
      const definitions = click('[data-action="definitions"]');
      const drawer = $('.sa-overlay:not([hidden])');
      check(drawer.classList.contains('sa-overlay--drawer'), item.label + ' opens subfunction as drawer');
      esc(); eq(win.document.activeElement, definitions, item.label + ' drawer close restores entry');
      const detailAction = item.id === 'compliance-analysis' ? 'risk-detail' : item.id === 'network-attack-trend' ? 'event-detail' : 'object-detail';
      const row = click('[data-table-body] [data-action="' + detailAction + '"]');
      const modal = $('.sa-overlay:not([hidden])');
      check(!modal.classList.contains('sa-overlay--drawer'), item.label + ' list evidence is modal');
      esc(); eq(win.document.activeElement, row, item.label + ' modal close restores row');
      if (item.id === 'operation-security-trend') {
        click('[data-action="objects"]');
        const objects = $('.sa-overlay:not([hidden])');
        check(objects.classList.contains('sa-overlay--drawer'), 'object catalog is a subfunction drawer');
        const objectRows = objects.querySelectorAll('tbody tr:not([hidden])');
        check(objectRows.length <= 20, 'drawer catalog defaults to 20 rows');
        const objectTrigger = click(objectRows[0].querySelector('[data-action="object-detail"]'));
        const layers = $$('.sa-overlay:not([hidden])');
        eq(layers.length, 2, 'object evidence modal opens above preserved catalog drawer');
        check(objects.inert, 'catalog disabled while evidence modal is open');
        esc(); check(!objects.hidden && !objects.inert, 'catalog restored after evidence close');
        eq(win.document.activeElement, objectTrigger, 'nested evidence returns to catalog row');
        esc();
      }
    }
    eq(win.location.href, url, item.label + ' content interactions keep the current URL');
    eq(errors, [], item.label + ' completes interactions without runtime errors');
  } finally { await win.happyDOM.close(); }
}
console.log(JSON.stringify({ passed: checks, secondaryFunctions: ready.length, verification: 'offline DOM only' }, null, 2));
