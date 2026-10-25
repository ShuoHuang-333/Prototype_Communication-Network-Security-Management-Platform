// Focused DOM regression for the shared complete alarm list's column controls.
// HAPPY_DOM_PATH=/path/to/happy-dom/lib/index.js node tests/alarm-header-controls.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = new Window({ url: 'https://alarm-header.test/', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };
try {
  const data = Array.from({ length: 46 }, (_, index) => ({
    id: 'alarm-' + String(index + 1).padStart(2, '0'), siteId: 'site-a', assetIds: ['asset-a'], siteLabel: '当前区域',
    occurredAt: '2026-10-' + String(index % 20 + 1).padStart(2, '0') + ' ' + (index % 2 ? '23:59:59' : '00:00:00'),
    lastOccurredAt: index === 45 ? '未取得' : '2026-10-22 ' + String(index % 24).padStart(2, '0') + ':00:00',
    title: index % 2 ? '名称 B' : '名称 A', categoryCode: index % 3 ? 'c1' : 'c2', categoryLabel: index % 3 ? '类型一' : '类型二',
    description: '已有说明 ' + index + ' ' + ('较长内容 '.repeat(14)) + (index === 2 ? 'UPPERending' : '普通后缀'),
    severity: ['紧急', '重要', '一般'][index % 3], status: index % 2 ? '处置中' : '未确认',
    initiatingAsset: { id: 'source-' + index, name: index % 2 ? '主体 Beta' : '主体 Alpha', ip: '10.0.0.' + (index + 1) },
    affectedAsset: { id: 'target-' + index, name: '受影响终端', ip: '10.1.0.' + (index + 1) },
    reportingDevice: '二代监测装置高性能版'
  }));
  data.push({ ...data[0], id: 'out-of-scope', siteId: 'site-b', assetIds: ['asset-b'] });
  win.document.write('<body><main id="prototype-canvas"><section id="host"></section></main></body>');
  win.PlatformProvinceAlarms = {
    categories: [{ code: 'c1', label: '类型一' }, { code: 'c2', label: '类型二' }],
    list(query = {}) { return data.filter(row => (!query.siteId || row.siteId === query.siteId) && (!query.assetId || row.assetIds.includes(query.assetId))); },
    get(id) { return data.find(row => row.id === id); },
    relatedDomainIssues() { return []; },
    updateStatus(row, status) { row.status = status; }
  };
  for (const file of ['shared/content-layers.js', 'shared/table-filter-popover.js', 'shared/alarm-ui.js']) win.eval(fs.readFileSync(path.join(root, file), 'utf8'));
  const host = win.document.querySelector('#host'), api = win.PlatformAlarmUI;
  host.innerHTML = api.viewMarkup({ siteId: 'site-a', assetId: 'asset-a' });
  api.initViews(host);
  const $ = selector => host.querySelector(selector);
  const $$ = selector => Array.from(host.querySelectorAll(selector));
  const allRows = () => $$('[data-portrait-alert-row]');
  const visible = () => allRows().filter(row => !row.hidden);
  const allIds = () => allRows().map(row => row.dataset.portraitAlertRow);
  const click = selector => { const node = typeof selector === 'string' ? $(selector) : selector; assert.ok(node, 'Control exists: ' + selector); node.click(); };
  const change = (selector, value, type = 'change') => { const input = $(selector); input.value = value; input.dispatchEvent(new win.Event(type, { bubbles: true })); };
  const submit = () => $('[data-unified-filter-form]').dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  const filter = key => click('[data-unified-header-filter="' + key + '"]');
  const reset = () => click('[data-unified-reset]');
  function choose(values) { $$('[name="choices"]').forEach(input => { input.checked = values.includes(input.value); }); submit(); }
  function textFilter(key, text) { filter(key); change('[name="keyword"]', text, 'input'); submit(); }
  const headers = ['', '序号', '开始时间', '最新时间', '告警名称', '告警类型', '描述', '告警等级', '发起资产', '受影响资产', '上报设备', '采集设备', '区域', '安全区', '处置状态', '操作'];
  eq($$('thead th').map(th => th.textContent), headers, 'Interactive headers retain the complete 16 labels and their order');
  const staticHeader = win.document.createElement('table'); staticHeader.innerHTML = api.headerMarkup();
  eq(staticHeader.querySelectorAll('button').length, 0, 'Static header consumers receive no unbound controls');
  eq($$('[data-unified-header-filter]').length, 8, 'Only the eight requested columns gain filter controls');
  eq($$('[data-unified-header-sort]').length, 2, 'Both time columns expose working sorting');
  eq($('[data-content-size]').value, '20', 'Pagination starts with 20 rows');
  eq(visible().length, 20, 'First page contains 20 scoped records');
  eq(allRows().length, 46, 'The full result set is loaded before paging');
  ok(!allIds().includes('out-of-scope'), 'Filtering and sorting never expand the owning asset or space');
  eq(allIds().at(-1), 'alarm-46', 'Missing times remain last in default descending order');
  eq($('[data-unified-column="lastOccurredAt"]').getAttribute('aria-sort'), 'descending', 'Default sorting is announced on the time header');
  const expectedDescending = data.filter(row => row.siteId === 'site-a').sort((a, b) => {
    if (a.lastOccurredAt === '未取得') return 1;
    if (b.lastOccurredAt === '未取得') return -1;
    return b.lastOccurredAt.localeCompare(a.lastOccurredAt) || a.id.localeCompare(b.id);
  }).map(row => row.id);
  eq(allIds(), expectedDescending, 'Default time sorting applies to the complete set with stable ID ties');
  filter('title');
  const outsideNext = $('[data-content-next]');
  outsideNext.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  ok($('[data-unified-filter-panel]').hidden, 'Pointer down outside closes the alarm dropdown');
  eq(win.TableFilterPopover.isOpen($('[data-unified-filter-panel]')), false, 'Outside dismissal clears the shared popover state');
  outsideNext.click();
  eq($('[data-content-page]').textContent, '2', 'Outside dismissal does not swallow the intended pagination click');
  click('[data-content-prev]');
  click('[data-content-next]');
  eq($('[data-content-page]').textContent, '2', 'Page two can be reached');
  const firstOnPageTwo = visible()[0].dataset.portraitAlertRow;
  click('[data-unified-refresh]');
  eq($('[data-content-page]').textContent, '2', 'Refresh preserves a valid current page');
  eq(visible()[0].dataset.portraitAlertRow, firstOnPageTwo, 'Refresh preserves the selected ordering');
  click('[data-unified-select-page]');
  ok(!!$('[data-unified-select]:checked'), 'Current-page selection works with the new header controls');
  click('[data-unified-header-sort="lastOccurredAt"]');
  eq($('[data-content-page]').textContent, '1', 'Changing sort returns to page one');
  eq($$('[data-unified-select]:checked').length, 0, 'Changing sort clears row selection');
  eq(allIds().at(-1), 'alarm-46', 'Missing times stay last in ascending order too');
  eq($('[data-unified-column="lastOccurredAt"]').getAttribute('aria-sort'), 'ascending', 'Sorting updates aria-sort');

  filter('occurredAt');
  eq($('[data-unified-header-filter="occurredAt"]').getAttribute('aria-expanded'), 'true', 'Calendar trigger announces its expanded panel');
  eq($('[data-unified-filter-panel]').getAttribute('popover'), 'manual', 'Alarm column filters use the native manual popover');
  eq($('[data-unified-filter-panel]').style.position, 'fixed', 'Alarm dropdown positioning does not push the table layout');
  ok(win.TableFilterPopover.isOpen($('[data-unified-filter-panel]')), 'Opening an alarm filter registers it with the shared popover controller');
  ok($('[data-unified-filter-panel]').closest('[data-unified-alarm-view]'), 'Top-layer alarm filter retains its owning DOM path');
  change('[name="from"]', '2026-10-02'); change('[name="to"]', '2026-10-03');
  eq(allRows().length, 46, 'Editing a date draft does not immediately change records');
  submit();
  const expectedRange = data.filter(row => row.siteId === 'site-a' && row.occurredAt.slice(0, 10) >= '2026-10-02' && row.occurredAt.slice(0, 10) <= '2026-10-03');
  eq(allRows().length, expectedRange.length, 'Date range includes both boundary dates and all their times');
  ok(allRows().some(row => row.cells[2].textContent.endsWith('23:59:59')), 'End-of-day values on a chosen day remain in range');
  ok($('[data-unified-filter-panel]').hidden, 'Applying a filter closes the dropdown');
  eq(win.TableFilterPopover.isOpen($('[data-unified-filter-panel]')), false, 'Applying alarm filters clears the native popover state');
  ok($('[data-unified-header-filter="occurredAt"]').classList.contains('is-active'), 'Applied conditions highlight their header control');
  filter('occurredAt'); change('[name="from"]', '2026-10-10'); change('[name="to"]', '2026-10-03'); submit();
  ok(!!$('[data-unified-filter-error]').textContent, 'Reversed dates produce an inline validation message');
  eq(allRows().length, expectedRange.length, 'Invalid drafts preserve the last applied range');
  $('[data-unified-filter-panel]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok($('[data-unified-filter-panel]').hidden, 'Escape closes the filter panel');
  eq(win.document.activeElement, $('[data-unified-header-filter="occurredAt"]'), 'Closing a panel restores focus to its trigger');
  eq(win.TableFilterPopover.isOpen($('[data-unified-filter-panel]')), false, 'Escape clears the shared popover state while restoring trigger focus');
  eq($$('[role="dialog"]').length, 0, 'Column filters create no modal or nested dialog');

  reset();
  filter('severity'); choose(['紧急', '重要']);
  eq(allRows().length, data.filter(row => row.siteId === 'site-a' && ['紧急', '重要'].includes(row.severity)).length, 'Multiple values in one enum combine with OR');
  filter('categoryLabel'); choose(['类型一']);
  eq(allRows().length, data.filter(row => row.siteId === 'site-a' && ['紧急', '重要'].includes(row.severity) && row.categoryLabel === '类型一').length, 'Different column conditions combine with AND');
  eq($('[data-unified-category]').value, 'c1', 'A single category header filter synchronizes the legacy category hook');
  textFilter('initiatingAsset', 'alpha');
  ok(allRows().every(row => Number(row.dataset.portraitAlertRow.slice(-2)) % 2 === 1), 'Asset search checks available full names with case-insensitive matching');
  click('[data-unified-clear-filter="initiatingAsset"]');
  ok($('[data-unified-header-filter="categoryLabel"]').classList.contains('is-active'), 'Removing one filter keeps other columns applied');
  reset(); textFilter('description', 'upperENDING');
  eq(allIds(), ['alarm-03'], 'Description search matches the full original string, including its tail');
  click('[data-unified-refresh]');
  eq(allIds(), ['alarm-03'], 'Refresh retains applied search conditions');
  reset(); textFilter('affectedAsset', '10.1.0.46');
  eq(allIds(), ['alarm-46'], 'Affected-asset searches can match an existing IP');
  reset();
  filter('title');
  change('[data-unified-option-search]', '名称 B', 'input');
  eq($$('[data-unified-option]').filter(label => !label.hidden).map(label => label.textContent), ['名称 B'], 'Enum option search filters available choices');
  click('[data-unified-draft-all]'); submit();
  ok(allRows().every(row => row.cells[4].textContent === '名称 B'), 'Selecting the displayed enum choices applies their values');

  reset();
  change('[data-unified-category]', 'c2');
  ok(allRows().every(row => row.cells[5].textContent === '类型二'), 'Legacy category changes still apply a working header condition');
  change('[data-unified-search]', 'alarm-01', 'input');
  eq(allIds(), ['alarm-01'], 'The preserved legacy search hook remains functional');
  reset(); change('[data-content-size]', '50');
  eq(visible().length, 46, 'Page size changes use the existing pager');
  textFilter('description', '不可能匹配的值');
  eq(allRows().length, 0, 'Unmatched column searches yield an empty scoped result');
  eq($('td.monitor-empty').getAttribute('colspan'), '16', 'Empty results retain all 16 columns');
  eq($$('thead th').map(th => th.textContent), headers, 'Empty results retain the full header');
  ok($('[data-unified-select-page]').disabled, 'Empty results disable page selection');
  eq($('[data-content-page]').textContent, '1', 'Empty result pagination stays on page one');
  reset();
  eq($('[data-content-size]').value, '50', 'Reset preserves the user-selected page size');
  eq(allRows().length, 46, 'Reset clears only list conditions, preserving scope');
  eq($('[data-unified-column="lastOccurredAt"]').getAttribute('aria-sort'), 'descending', 'Reset restores the default time ordering');
  eq($$('[data-unified-header-filter].is-active').length, 0, 'Reset clears all active header filter markers');
  const layer = api.openList({ siteId: 'site-a', assetId: 'asset-a' }, $('[data-unified-filter]'));
  const layerFilter = layer.querySelector('[data-unified-header-filter="occurredAt"]');
  layerFilter.click();
  const layerPanel = layer.querySelector('[data-unified-filter-panel]');
  ok(win.TableFilterPopover.isOpen(layerPanel), 'Managed alarm lists open their filters through the shared native popover controller');
  eq(layerPanel.getAttribute('popover'), 'manual', 'Managed alarm filters use a popover without adding a nested modal');
  layerPanel.querySelector('input').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok(layerPanel.hidden, 'Escape closes an editor inside a managed alarm list');
  eq(win.TableFilterPopover.isOpen(layerPanel), false, 'Managed-list Escape closes its native popover before the owning dialog');
  ok(layer.isConnected && !layer.hidden, 'Closing the filter editor preserves its containing alarm dialog');
  eq(win.document.activeElement, layerFilter, 'Managed dialog filter closure restores the header trigger focus');
  eq(win.document.querySelectorAll('[role="dialog"]').length, 1, 'Filtering inside a managed list adds no second modal');
  layerFilter.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok(!layer.isConnected || layer.hidden, 'A second Escape closes the owning alarm dialog after its editor is gone');
  console.log(JSON.stringify({ checks, scope: 'Shared complete alarm header controls', errors: 0 }, null, 2));
} finally { win.happyDOM.abort(); }
