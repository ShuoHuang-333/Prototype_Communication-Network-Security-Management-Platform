// Offline regressions for alarm ownership, shared workflows, and full-result sorting.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let assertions = 0;
const check = (value, message) => { assertions++; assert.ok(value, message); };
const equal = (actual, expected, message) => { assertions++; assert.deepEqual(actual, expected, message); };
async function setup(file, saved = {}) {
  const win = new Window({ url: 'https://alarm-sorting.test/' + file + '?site=fuzhou', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  const errors = []; win.addEventListener('error', event => errors.push(String(event.error || event.message)));
  Object.entries(saved).forEach(([key, value]) => win.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)));
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, ''));
  await win.happyDOM.whenAsyncComplete();
  for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)) win.eval(fs.readFileSync(path.resolve(root, path.dirname(file), match[1].split('?')[0]), 'utf8'));
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  const $ = selector => win.document.querySelector(selector);
  const $$ = selector => Array.from(win.document.querySelectorAll(selector));
  const click = selector => { const node = typeof selector === 'string' ? $(selector) : selector; check(!!node, 'control available: ' + selector); node.focus(); node.click(); return node; };
  const change = (selector, value, type = 'change') => { const node = $(selector); node.value = value; node.dispatchEvent(new win.Event(type, { bubbles: true })); };
  const esc = () => win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return { win, errors, $, $$, click, change, esc };
}
const files = { baseline: 'pages/security-overview/baseline-security/baseline-security-monitoring.html', alarm: 'pages/security-overview/alarm-monitoring/alarm-monitoring.html', architecture: 'pages/security-overview/network-architecture/network-architecture-security-monitoring.html', operation: 'pages/security-overview/operation-security/operation-security-monitoring.html' };
const baseline = await setup(files.baseline);
let savedActions, chosenId;
try {
  const { win, $, $$, click, change, esc, errors } = baseline;
  const core = win.PlatformBaselineChecks;
  const fixture = (id, state, passed, failed, pending, type = '交换机', name = id) => ({ asset: { id, type, name }, state, passed, failed, pending, rate: passed + failed ? Math.round(passed / (passed + failed) * 1000) / 10 : null });
  const sample = [fixture('P0', 'pending', 0, 0, 8), fixture('F2', 'fail', 3, 1, 0), fixture('PASS', 'pass', 8, 0, 0), fixture('P1', 'pending', 1, 0, 1, '路由器'), fixture('F1', 'fail', 1, 1, 1)];
  const ids = mode => Array.from(core.sortRecords(sample, mode), record => record.asset.id);
  equal(ids('failed-desc'), ['F1', 'F2', 'P0', 'P1', 'PASS'], 'failed-count descending puts the most non-compliant assets first');
  equal(ids('failed-asc'), ['P0', 'P1', 'PASS', 'F1', 'F2'], 'failed-count ascending puts assets with fewer failures first');
  equal(ids('rate-asc'), ['F1', 'F2', 'PASS', 'P1', 'P0'], 'rate ascending treats unknown as missing rather than zero');
  equal(ids('rate-desc'), ['PASS', 'P1', 'F2', 'F1', 'P0'], 'rate descending keeps unknown last');
  equal(sample.map(record => record.asset.id), ['P0', 'F2', 'PASS', 'P1', 'F1'], 'sorting leaves the source snapshot intact');
  const rounded = [fixture('a', 'fail', 45649, 54351, 0), fixture('z', 'fail', 45641, 54359, 0)];
  equal(Array.from(core.sortRecords(rounded, 'rate-asc'), record => record.asset.id), ['z', 'a'], 'sorting uses the exact ratio even when displayed percentages tie');
  const numbered = [fixture('10', 'pass', 8, 0, 0, '网管终端', '终端 10'), fixture('2', 'pass', 8, 0, 0, '网管终端', '终端 2')];
  equal(Array.from(core.sortRecords(numbered, 'rate-asc'), record => record.asset.id), ['2', '10'], 'asset numbering uses natural numeric order for ties');
  const site = win.PlatformSiteInventory.sites[0];
  const records = win.PlatformSiteInventory.getSiteAssets(site).map(asset => core.checkAsset(asset, 0));
  equal(core.sortModes.map(mode => mode.label), ['合规率由低到高', '合规率由高到低', '不合格项由高到低', '不合格项由低到高'], 'the list exposes only the four requested sort modes');
  equal($$('[data-baseline-sort] option').map(option => option.textContent), core.sortModes.map(mode => mode.label), 'the visible selector matches the four requested sort modes');
  equal($$('[data-baseline-sort-field]').length, 0, 'table headers do not add extra hidden sort choices');
  check(!$('[data-baseline-sort-rule]'), 'the explanatory sort paragraph is removed from the page');
  for (const mode of core.sortModes) {
    change('[data-baseline-sort]', mode.id);
    equal($$('[data-baseline-rows] tr').map(row => row.dataset.baselineAssetId), Array.from(core.sortRecords(records, mode.id).slice(0, 20), record => record.asset.id), mode.label + ' applies before paging');
  }
  change('[data-baseline-sort]', 'failed-desc'); click('[data-baseline-next]');
  equal($('[data-baseline-page]').textContent, '2', 'baseline can page through the complete sorted set');
  change('[data-baseline-sort]', 'rate-desc'); equal($('[data-baseline-page]').textContent, '1', 'a new ordering resets page one');
  click('[data-baseline-open]'); const selectedSort = $('[data-baseline-sort]').value;
  const popupCount = () => $$('[role=dialog]').filter(node => !node.closest('[hidden]')).length;
  const basePopupCount = popupCount();
  click('[data-baseline-related]'); check(!!$('[data-unified-alarm-view]'), 'baseline detail opens the same asset alarm query');
  equal(popupCount(), basePopupCount, 'baseline popup switches content without opening another popup');
  check(!!$('[data-content-inline-pane]'), 'baseline related alarms have an in-popup return pane');
  esc(); check(!$('[data-baseline-detail]').hidden, 'closing asset alarms retains the baseline detail');
  esc(); equal($('[data-baseline-sort]').value, selectedSort, 'closing nested details retains sorting');
  click('[data-baseline-reset]'); equal($('[data-baseline-sort]').value, 'failed-desc', 'reset restores failed-count descending as the default ordering');
  const model = win.PlatformProvinceAlarms, all = model.list();
  equal(new Set(all.map(alert => alert.categoryCode)).size, 5, 'all five business categories have records');
  equal(new Set(all.map(alert => alert.id)).size, all.length, 'all records have unique global identifiers');
  check(all.every(alert => alert.assetIds.every(id => win.PlatformSiteInventory.sites.some(region => win.PlatformSiteInventory.getSiteAssets(region).some(asset => asset.id === id)))), 'every direct asset association resolves to an existing asset');
  const architecture = all.filter(alert => alert.categoryCode === 'architecture');
  equal(architecture.length, 3, 'each known architecture issue creates one alarm');
  check(architecture.every(alert => alert.assetIds.length === 0 && ['domain', 'boundary', 'path'].includes(alert.targetKind)), 'missing objects and paths do not fabricate asset associations');
  const expectedFails = records.reduce((count, record) => count + record.failed, 0);
  equal(model.list({ siteId: site.id, categoryCode: 'baseline' }).length, expectedFails, 'configuration alarms match failed items rather than pending items');
  const example = win.PlatformSiteInventory.getSiteAssets(site).find(asset => { const categories = win.PlatformProvinceAlarms.list({ assetId: asset.id }).map(alert => alert.categoryCode); return categories.includes('operation') && categories.includes('network_attack'); });
  const associated = model.list({ assetId: example.id });
  check(associated.some(alert => alert.categoryCode === 'operation') && associated.some(alert => alert.categoryCode === 'network_attack'), 'one asset can show alarms from different business categories together');
  chosenId = associated.find(alert => alert.status === '未确认').id;
  win.PlatformAlarmUI.openList({ assetId: example.id, siteId: site.id }, $('[data-run-baseline]'));
  const alarmPopupCount = popupCount();
  click('[data-unified-alert-action="confirm"][data-alert-id="' + chosenId + '"]');
  equal(popupCount(), alarmPopupCount, 'confirmation inside a popup does not add a dialog');
  click('[data-action-submit]');
  equal(model.get(chosenId).status, '处理中', 'asset alarm confirmation updates the shared record');
  click('[data-unified-alert-action="dispose"][data-alert-id="' + chosenId + '"]');
  equal(popupCount(), alarmPopupCount, 'disposition inside a popup does not add a dialog');
  const form = $('[data-alarm-action="dispose"] form');
  form.elements.status.value = '处置完成'; form.elements.note.value = '已完成核验与处理。';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  equal(model.get(chosenId).status, '处置完成', 'asset disposition completes the shared record');
  equal(model.list({ siteId: site.id }).find(alert => alert.id === chosenId).disposition, '已完成核验与处理。', 'regional query reuses the exact disposition record');
  savedActions = win.localStorage.getItem('communication-security-alarm-actions-v1');
  esc(); equal(errors, [], 'baseline and nested workflows run without errors');
} finally { await baseline.win.happyDOM.close(); }
const alarm = await setup(files.alarm, { 'communication-security-alarm-actions-v1': savedActions });
try {
  const { win, $, $$, click, change, esc, errors } = alarm;
  equal(win.PlatformProvinceAlarms.get(chosenId).status, '处置完成', 'a new page instance preserves workflow state by global alarm ID');
  function chooseCategory(code) {
    click('[data-alarm-table] [data-tcc-filter="5"]');
    const form=$('form.table-header-filter-panel');
    form.querySelectorAll('[name="choices"]').forEach(input=>{input.checked=input.value===win.PlatformProvinceAlarms.categoryLabel(code);});
    form.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  }
  const counts = [];
  for (const category of win.PlatformProvinceAlarms.categories) {
    chooseCategory(category.code);
    check($$('[data-alarm-rows] tr').every(row => win.PlatformProvinceAlarms.get(row.dataset.alarmId).categoryCode === category.code), category.label + ' filter preserves business ownership');
    counts.push(win.PlatformProvinceAlarms.list({ categoryCode: category.code }).length);
  }
  equal(counts.reduce((sum, value) => sum + value, 0), win.PlatformProvinceAlarms.list().length, 'category totals sum once across the platform');
  chooseCategory('architecture');
  const row = $('[data-alarm-rows] tr'); check(row.textContent.includes('域') || row.textContent.includes('边界'), 'central architecture rows identify their non-asset target');
  click(row.querySelector('[data-alarm-open]'));
  check($('[data-alarm-detail]').textContent.includes('规则编号') && $('[data-alarm-detail]').textContent.includes('对象类型'), 'central details disclose rule and target scope');
  esc(); check($('[data-alarm-conditions]').textContent.includes(win.PlatformProvinceAlarms.categoryLabel('architecture')), 'detail close retains the category filter');
  const backboneRecord = { id: 'check-1', assetId: 'backbone-router-core-a', CIID: 'H94-01', CHECKITEMNAME: '敏感服务运行情况', JUDGE: '经确认的适用判定条件', PARSE: '配置不符合核查要求', IP: '10.250.40.10', applicable: true, applicability: '已核验适用于当前路由器', ISCHECK: 2, CTIME: '2026-10-13 12:00:00' };
  const savedBackbone = { version: 1, baselines: [{ ...backboneRecord, id: 'not-applicable', assetId: 'backbone-router-core-b', applicable: false }, { ...backboneRecord, id: 'manual-review', assetId: 'backbone-router-fuzhou-pe-a', ISCHECK: 3 }, backboneRecord] };
  win.localStorage.setItem('network-backbone-topology-business-v1', JSON.stringify(savedBackbone));
  const backboneAlarms = win.PlatformProvinceAlarms.list({ siteId: 'backbone' });
  equal(backboneAlarms.length, 1, 'backbone alarms require confirmed applicability and a failed result');
  equal(backboneAlarms[0].assetIds[0], backboneRecord.assetId, 'backbone baseline alarm keeps the actual router identifier');
  equal(backboneAlarms[0].occurrenceCount, 1, 'first source revision is observed once');
  equal(win.PlatformProvinceAlarms.list({ siteId: 'backbone' })[0].occurrenceCount, 1, 'repeated views do not inflate discovery counts');
  savedBackbone.baselines.push({ ...backboneRecord, id: 'check-2', CTIME: '2026-10-13 12:05:00' });
  win.localStorage.setItem('network-backbone-topology-business-v1', JSON.stringify(savedBackbone));
  const updated = win.PlatformProvinceAlarms.list({ siteId: 'backbone' })[0];
  equal(updated.id, backboneAlarms[0].id, 'a persistent failure updates the original global alarm');
  equal(updated.occurrenceCount, 2, 'a new source revision increments discovery count once');
  equal(updated.occurredAt, '2026-10-13 12:00:00', 'aggregation retains the first known discovery time');
  equal(updated.lastOccurredAt, '2026-10-13 12:05:00', 'aggregation updates the latest discovery time');
  savedBackbone.baselines.push({ ...backboneRecord, id: 'check-3', ISCHECK: 1 });
  win.localStorage.setItem('network-backbone-topology-business-v1', JSON.stringify(savedBackbone));
  equal(win.PlatformProvinceAlarms.list({ siteId: 'backbone' }).length, 0, 'latest passing evidence removes the active failure without retaining stale results');
  equal(errors, [], 'central classification runs without errors');
} finally { await alarm.win.happyDOM.close(); }
const arch = await setup(files.architecture, { 'communication-security-alarm-actions-v1': savedActions });
try {
  const { win, $, $$, click, change, esc, errors } = arch;
  click('[data-open-site-id="ningde"][data-open-domain="service"]');
  check(!$('[data-topology-alert-open]') && !$('[data-topology-alert-drawer]'), 'regional alert drawer is removed');
  $('[data-topology-canvas]').dispatchEvent(new win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 400, clientY: 300 }));
  click('[data-topology-menu-action="spatial-profile"]'); click('[data-space-portrait-tab="alerts"]');
  const space = $('[data-space-portrait-content]');
  equal(Array.from(space.querySelectorAll('[data-portrait-alert-row]')).filter(row => !row.hidden).length, 20, 'space alarms default to 20');
  click(space.querySelector('[data-content-next]')); check(Number(space.querySelector('[data-content-page]').textContent) > 1, 'space paging reaches remaining alarms');
  change('[data-space-portrait-content] [data-unified-category]', 'architecture'); equal(space.querySelectorAll('[data-portrait-alert-row]').length, 1, 'space category filter isolates the location architecture issue');
  click(space.querySelector('[data-unified-alert-action="detail"]')); check($('.unified-alarm-detail').textContent.includes('安全域'), 'space opens shared details for a domain-scoped issue');
  esc(); click('[data-space-portrait-close="button"]');
  const asset = $('[data-device-id="ningde-asset-server-01"]');
  asset.dispatchEvent(new win.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 400, clientY: 300 }));
  click('[data-asset-menu-action="portrait"]'); click('[data-asset-portrait-tab="alerts"]');
  check($('[data-unified-related]').textContent.includes('缺乏日志审计服务器'), 'asset portrait separately exposes its domain architecture issue');
  check(!win.PlatformProvinceAlarms.list({ assetId: 'ningde-asset-server-01' }).some(alert => alert.categoryCode === 'architecture'), 'domain issue remains outside direct asset alarm counts');
  equal(errors, [], 'regional and portrait classification runs without errors');
} finally { await arch.win.happyDOM.close(); }
const operation = await setup(files.operation);
try {
  const { $, click, esc, win, errors } = operation;
  click('[data-operation-detail]'); click('[data-operation-related-alerts]');
  check(!!$('[data-unified-alarm-view]') && !!$('[data-content-inline-pane]') && !$('[data-content-inline-pane]').closest('[inert]'), 'runtime modal switches to an interactive asset alarm pane');
  equal(Array.from(win.document.querySelectorAll('[role=dialog]')).filter(node => !node.closest('[hidden]')).length, 1, 'runtime related alarm query uses the existing popup only');
  esc(); check(!$('[data-operation-modal]').hidden, 'closing alarm layer retains runtime detail');
  esc(); check($('[data-operation-modal]').hidden, 'second Escape returns to runtime list');
  equal(errors, [], 'runtime nested alarm queries run without errors');
} finally { await operation.win.happyDOM.close(); }
console.log(JSON.stringify({ assertions, verification: 'offline DOM and source rules only' }, null, 2));
