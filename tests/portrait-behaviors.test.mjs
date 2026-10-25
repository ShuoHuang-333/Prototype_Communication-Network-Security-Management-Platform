// Offline DOM regression for the shared asset/space behavior model and its controls.
// Run: HAPPY_DOM_PATH=/path/to/happy-dom/lib/index.js node tests/portrait-behaviors.test.mjs
// This checks data and DOM behavior; browser rendering is verified separately.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = fs.readFileSync(path.join(root, 'pages/security-overview/network-architecture/portrait-behaviors.js'), 'utf8');
const dataScript = fs.readFileSync(path.join(root, 'pages/security-overview/network-architecture/portrait-behavior-data.js'), 'utf8');
const riskScript = fs.readFileSync(path.join(root, 'pages/security-overview/network-architecture/portrait-behavior-risk.js'), 'utf8');
const popoverScript = fs.readFileSync(path.join(root, 'shared/table-filter-popover.js'), 'utf8');
const contentLayersScript = fs.readFileSync(path.join(root, 'shared/content-layers.js'), 'utf8');
const reporter = '二代监测装置高性能版';
const columns = ['序号', '开始时间', '行为类别', '行为说明', '风险标签', '主体资产', '客体资产', 'ID', '上报设备', '行为名称', '动作类型', '行为结果'];
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const plain = value => JSON.parse(JSON.stringify(value));

function setup() {
  const win = new Window({ url: 'https://portrait.test/', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  win.document.write('<body><main id="portrait-test"></main></body>');
  win.eval(contentLayersScript);
  win.eval(popoverScript);
  win.eval(dataScript);
  win.eval(riskScript);
  win.eval(script);
  const host = win.document.querySelector('#portrait-test');
  const api = win.PortraitBehaviors;
  api.bind(host);
  const $ = selector => host.querySelector(selector);
  const $$ = selector => Array.from(host.querySelectorAll(selector));
  function render(records, options = {}) { host.innerHTML = api.render(records, options); }
  function change(selector, value) { const control = $(selector); control.value = String(value); control.dispatchEvent(new win.Event('change', { bubbles: true })); }
  return { win, host, api, $, $$, render, change };
}

function record(id, overrides = {}) {
  return Object.assign({
    recordId: id, CODE: '0x0503', TIME: '2026-10-22 10:00:00',
    SUB: { GID: 'asset-a', IP: '10.0.0.1' }, OBJ: { GID: 'asset-b', IP: '10.0.0.2' },
    subjectAssetId: 'asset-a', objectAssetId: 'asset-b', subjectName: '主体资产 A', objectName: '客体资产 B',
    TYPE: 0, RET: { ER: 0 }, SOURCE: 1024, EXT: {}, collectorName: reporter,
    description: '原有行为说明保持不变。'
  }, overrides);
}

// The frontend scenario keeps the existing descriptions and explicit topology scope.
{
  const { win, api, render, $$ } = setup();
  try {
    const assets = [
      { id: 'a', name: '资产 A', ip: '10.0.0.1' },
      { id: 'b', name: '资产 B', ip: '10.0.0.2' },
      { id: 'missing', missing: true, name: '未配置资产' }
    ];
    const records = api.getRecords(assets, [
      { source: 'a', target: 'b' },
      { source: 'a', target: 'missing' },
      { source: 'a', target: 'b', kind: 'monitor' }
    ], { id: 'city' });
    const oldDescriptions = {
      'PB-city-01-1': '通信发现成功；源 IP：10.0.0.1；目的 IP：10.0.0.2。',
      'PB-city-01-2': '通信建立成功；源 IP：10.0.0.1；目的 IP：10.0.0.2。',
      'PB-city-01-3': '通信持续成功；源 IP：10.0.0.1；目的 IP：10.0.0.2。'
    };
    for (const [id, expected] of Object.entries(oldDescriptions)) eq(records.find(item => (item.legacyRecordId || item.recordId) === id)?.description, expected, 'Existing network description is preserved: ' + id);
    ok(records.every(item => item.recordId && item.recordId !== String(item.CODE)), 'Behavior CODE is never used as the record ID');
    eq(new Set(records.map(item => item.recordId)).size, records.length, 'Generated record IDs remain unique across behavior models');
    ok(records.every(item => item.subjectAssetId !== 'missing' && item.objectAssetId !== 'missing'), 'Missing topology assets do not acquire behavior records');
    ok(records.every(item => /^\d{1,20}$/.test(item.recordId)), 'Generated record IDs use the required decimal digit format');
    ok(records.some(item => !Object.hasOwn(item.RET, 'LBL')), 'Unanalyzed generated records retain absent LBL');
    ok(records.some(item => Array.isArray(item.RET.LBL) && item.RET.LBL.length === 0), 'Explicit analyzed records retain empty LBL');
    ok(records.every(item => !Object.hasOwn(item, 'securityAnalysis')), 'Fixed label fixtures do not invent a project suspicious-analysis verdict');
    const fixedStats = api.summarize(records);
    eq(fixedStats.suspicious, 0, 'Fixed front-end label fixtures do not imply suspicious verdicts');
    eq(fixedStats.defenseStages.find(stage => stage.key === 'T01').count, 1, 'Fixed data retains the confirmed asset-offline defense-related count');
    ok(fixedStats.defenseStages.filter(stage => stage.key !== 'T01').every(stage => stage.count === 0), 'Fixed data does not invent attack-stage evidence');
    render(records);
    ok($$('.pb-table tbody tr').length > 0, 'Explicit network links yield visible behavior records');
    ok($$('.pb-table tbody tr').every(row => row.cells[8]?.textContent === reporter), 'Every generated behavior displays the configured reporting device');
    const types = api.summarize(records).byType;
    ok(types.some(item => item.label === '网络访问'), 'Network records aggregate under the CODE-defined behavior name');
    ok(types.every(item => !['通信建立', '通信发现', '通信持续'].includes(item.label)), 'Action labels are not behavior chart categories');
  } finally { win.happyDOM.abort(); }
}

// Model name, action and result are distinct columns; chart clicks filter by A.3 category.
{
  const { win, render, $, $$ } = setup();
  try {
    const records = [
      record('network-success', { TYPE: 0 }),
      record('network-failed', { TYPE: 1, RET: { ER: 1 } }),
      record('network-unknown', { CODE: 0x0503, TYPE: 2, RET: { ER: 2 } }),
      record('network-blocked', { TYPE: 5, RET: {} }),
      record('session-login', { CODE: '0x021a', TYPE: undefined })
    ];
    render(records);
    eq($$('.pb-table th').map(node => node.textContent), columns, 'Behavior table uses the user-confirmed category and description column order');
    const networkRow = $$('.pb-table tbody tr').find(row => row.cells[7].textContent === 'network-failed');
    eq(networkRow.cells[3].textContent, '未取得', 'Behavior description shows EXT availability instead of legacy prose');
    ok(!networkRow.cells[3].textContent.includes('原有行为说明'), 'Legacy description cannot leak into the EXT description column');
    eq(networkRow.cells[9].textContent, '网络访问', 'Behavior name comes from CODE');
    eq(networkRow.cells[10].textContent, '通信发现', 'Action type uses the model-specific TYPE mapping');
    eq(networkRow.cells[11].textContent, '失败', 'Behavior result comes from RET.ER');
    const unknownRow = $$('.pb-table tbody tr').find(row => row.cells[7].textContent === 'network-unknown');
    eq(unknownRow.cells[9].textContent, '网络访问', 'Numeric CODE maps to the same behavior name');
    eq(unknownRow.cells[11].textContent, '未知', 'Unknown result remains distinct from failure and missing data');
    const blockedRow = $$('.pb-table tbody tr').find(row => row.cells[7].textContent === 'network-blocked');
    eq(blockedRow.cells[10].textContent, '阻断', 'TYPE 5 uses the exact Appendix A.3 network-action name');
    eq(blockedRow.cells[11].textContent, '未取得', 'Missing result is not converted to unknown or success');
    const categories = $$('[data-portrait-behavior-category]');
    eq(categories.map(node => node.dataset.portraitBehaviorCategory).sort(), ['系统软件类', '连接行为'], 'Behavior chart groups by the exact A.3 categories');
    eq(categories.find(node => node.dataset.portraitBehaviorCategory === '连接行为').querySelector('strong').textContent, '4', 'Different network actions share one chart count');
    $('[data-portrait-behavior-category="连接行为"]').click();
    eq($$('.pb-table tbody tr').length, 4, 'Clicking a model category filters all its actions');
    ok($$('.pb-table tbody tr').every(row => row.cells[9].textContent === '网络访问'), 'Chart selection and behavior-name column use the same mapping');
    $('[data-portrait-behavior-reset]').click();
    eq($$('.pb-table tbody tr').length, 5, 'Reset restores records of other behavior models');
  } finally { win.happyDOM.abort(); }
}

// Wire-format values normalize without allowing unknown action codes to acquire a known meaning.
{
  const { win, api, render, $, $$ } = setup();
  try {
    const serializedResult = record('serialized-result', { RET: '{"ER":1,"LBL":[]}' });
    const codeVariants = [record('decimal-code', { CODE: '1283' }), record('unpadded-code', { CODE: '0x503' })];
    const records = [
      serializedResult, ...codeVariants,
      record('missing-type', { TYPE: undefined }),
      record('null-type', { TYPE: null }),
      record('empty-type', { TYPE: '' }),
      record('unsupported-type', { TYPE: 99 }),
      record('malformed-type', { TYPE: 'invalid' }),
      record('interface-combined', { CODE: '0x0303', TYPE: 0x03 }),
      record('interface-unknown-bit', { CODE: '0x0303', TYPE: 0x80 }),
      record('interface-mixed-unknown-bit', { CODE: '0x0303', TYPE: 0x81 }),
      record('interface-large-mask', { CODE: '0x0303', TYPE: 2 ** 32 }),
      record('interface-large-mask-low-bits', { CODE: '0x0303', TYPE: 2 ** 32 + 3 }),
      record('interface-fractional-mask', { CODE: '0x0303', TYPE: 3.5 })
    ];
    render(records);
    const row = id => $$('.pb-table tbody tr').find(node => node.cells[7].textContent === id);
    eq(row('serialized-result').cells[11].textContent, '失败', 'JSON-serialized RET preserves the result code');
    eq(api.summarize([serializedResult]).analyzed, 1, 'JSON-serialized empty LBL counts as analyzed');
    eq(api.summarize([serializedResult]).suspicious, 0, 'JSON-serialized empty LBL does not invent a suspicious match');
    $('[data-portrait-behavior-detail="serialized-result"]').click();
    ok($('.pb-detail').textContent.includes('已分析，未匹配安全标签'), 'Record details parse serialized RET for label state');
    for (const id of ['decimal-code', 'unpadded-code']) eq(row(id).cells[9].textContent, '网络访问', 'Wire-format CODE normalizes to its model: ' + id);
    eq(plain(api.summarize(codeVariants).byType), [{ label: '网络访问', count: 2 }], 'Alternate CODE representations aggregate into one behavior category');
    for (const id of ['missing-type', 'null-type', 'empty-type']) eq(row(id).cells[10].textContent, '未取得', 'Missing TYPE does not default to action zero: ' + id);
    eq(row('unsupported-type').cells[10].textContent, '未定义（99）', 'Unsupported enum value remains explicit');
    eq(row('malformed-type').cells[10].textContent, '未定义（invalid）', 'Malformed enum text does not map to a known action');
    eq(row('interface-combined').cells[10].textContent, 'IP修改、IP增加', 'Known network-interface bitmask combines the exact A.3 action names');
    for (const [id, value] of [
      ['interface-unknown-bit', 128], ['interface-mixed-unknown-bit', 129],
      ['interface-large-mask', 4294967296], ['interface-large-mask-low-bits', 4294967299],
      ['interface-fractional-mask', 3.5]
    ]) eq(row(id).cells[10].textContent, '未定义（' + value + '）', 'Invalid bitmask never collapses to known low bits: ' + id);
  } finally { win.happyDOM.abort(); }
}

// Pagination stays at 20 by default, preserves all 12 fields and supports controls.
{
  const { win, render, $, $$, change } = setup();
  try {
    const records = Array.from({ length: 27 }, (_, index) => record('page-' + index, { TIME: '2026-10-22 10:' + String(index).padStart(2, '0') + ':00' }));
    render(records);
    eq($$('.pb-table tbody tr').length, 20, 'Behavior list defaults to 20 records per page');
    eq($('[data-portrait-behavior-size]').value, '20', 'Page-size control defaults to 20');
    eq(Array.from($('.pb-pagination').children).map(node => node.tagName), ['SPAN', 'BUTTON', 'SPAN', 'BUTTON', 'SELECT', 'LABEL'], 'Pagination follows total, previous, page, next, size, jump order');
    eq($('.pb-pagination > span').textContent, '总共 27 条数据', 'Pagination reports the current scope total');
    eq($('[aria-label="上一页"]').disabled, true, 'Previous-page button is disabled on the first page');
    $('[aria-label="下一页"]').click();
    eq($('.pb-current-page').textContent, '2', 'Next-page button updates the current page');
    eq($$('.pb-table tbody tr').length, 7, 'Final page shows only remaining records');
    eq($('.pb-table tbody tr td').textContent, '21', 'Row numbers remain continuous across pages');
    ok($$('.pb-table tbody tr').every(row => row.cells.length === 12), 'Every paginated record retains all 12 columns');
    change('[data-portrait-behavior-jump]', 999);
    eq($('.pb-current-page').textContent, '2', 'Jump beyond the last page is clamped');
    change('[data-portrait-behavior-jump]', 1);
    eq($('.pb-current-page').textContent, '1', 'Jump can return to the first page');
    change('[data-portrait-behavior-size]', 50);
    eq($$('.pb-table tbody tr').length, 27, 'Page-size selection applies without dropping behavior records');
    eq($('.pb-current-page').textContent, '1', 'Changing page size resets to page one');
  } finally { win.happyDOM.abort(); }
}

// Asset and space views share records but asset scope requires explicit subject/object evidence.
{
  const { win, api, render, $$ } = setup();
  try {
    const records = [
      record('as-subject'),
      record('as-object', { subjectAssetId: 'other', objectAssetId: 'asset-a', SUB: { GID: 'other' }, OBJ: { GID: 'asset-a' } }),
      record('via-gid', { subjectAssetId: undefined, objectAssetId: undefined, SUB: { GID: 'global-a' }, OBJ: { GID: 'other' } }),
      record('unrelated-same-name', { subjectAssetId: 'other', objectAssetId: 'another', SUB: { GID: 'other' }, OBJ: { GID: 'another' }, subjectName: 'asset-a' })
    ];
    const current = { id: 'asset-a', gid: 'global-a' };
    eq(plain(api.fromAsset(records, current).map(item => item.recordId)), ['as-subject', 'as-object', 'via-gid'], 'Asset membership uses subject/object IDs and GIDs, never names or shared space');
    render(records, { scope: 'asset', scopeId: current });
    eq($$('.pb-table tbody tr').map(row => row.cells[7].textContent).sort(), ['as-object', 'as-subject', 'via-gid'], 'Asset table renders only explicitly associated records');
    render(records, { scope: 'space' });
    eq($$('.pb-table tbody tr').length, records.length, 'Space view aggregates the same supplied record collection');
    render(records, { scope: 'asset', scopeId: 'no-such-asset' });
    eq($$('.pb-table th').map(node => node.textContent), columns, 'Empty asset scope preserves all behavior headers');
    eq($$('.pb-table tbody td').length, 1, 'Empty asset scope has one clear empty-state cell');
    eq($$('.pb-table tbody td')[0].getAttribute('colspan'), '12', 'Empty state spans the complete behavior schema');
    ok($$('.pb-pagination').length === 1, 'Empty asset scope retains pagination');
    ok($$('.pb-pagination')[0].textContent.includes('总共 0 条数据'), 'Empty asset scope is not filled by unrelated records');
  } finally { win.happyDOM.abort(); }
}

// Label evidence and occurrence-time bounds are not inferred from unrelated fields.
{
  const { win, api, render, $, $$ } = setup();
  try {
    const records = [
      record('label-absent', { RET: { ER: 0 } }),
      record('label-empty', { RET: { ER: 0, LBL: [] } }),
      record('label-hit', { RET: { ER: 0, LBL: [{ L: 'T0201-000' }] }, securityAnalysis: { verdict: 'suspicious', basis: '明确的关联分析依据' } })
    ];
    const stats = api.summarize(records);
    eq(stats.analyzed, 2, 'Present empty LBL counts as analyzed');
    eq(stats.unanalysed, 1, 'Absent LBL remains unanalyzed');
    eq(stats.suspicious, 1, 'Only an explicit project analysis verdict with a nonempty basis contributes to suspicious behavior');
    eq(stats.crossline, 0, 'Crossline behaviors are not invented without a configured rule');
    render(records);
    $('[data-portrait-behavior-detail="label-absent"]').click();
    ok($('.pb-detail').textContent.includes('未经标签分析'), 'Record details preserve absent-label semantics');
    $('[data-portrait-behavior-detail="label-empty"]').click();
    ok($('.pb-detail').textContent.includes('已分析，未匹配安全标签'), 'Record details distinguish analyzed empty labels');
    eq($$('.pb-detail').length, 1, 'Switching record details reuses the existing inline detail area');
    const grouped = [
      record('first-event', { aggregateId: 'group-1', TIME: '2026-10-22 09:00:00', EXT: { BEGIN: '2026-10-01 00:00:00', END: '2026-10-31 23:59:59' } }),
      record('last-event', { aggregateId: 'group-1', TIME: '2026-10-22 11:00:00' })
    ];
    render(grouped);
    eq($$('.pb-table tbody tr').length, 1, 'Events sharing an explicit aggregate ID render as one record group');
    eq($('.pb-table tbody tr').cells[1].textContent, '2026-10-22 09:00:00', 'Start time comes from the earliest occurrence');
    eq($('.pb-table tbody tr').cells[2].textContent, '连接行为', 'Category replaces latest time in the visible table');
    $('[data-portrait-behavior-detail="group-1"]').click();
    ok($('.pb-detail').textContent.includes('2026-10-22 11:00:00'), 'Latest occurrence remains available in record details');
  } finally { win.happyDOM.abort(); }
}

// A.3 categories are separate from behavior names, including undefined codes and composite behavior.
{
  const { win, api, render, $, $$ } = setup();
  try {
    const cases = [
      ['hardware', '0x0101', '物理硬件类'], ['software', '0x021c', '系统软件类'],
      ['network', '0x0303', '网络通信类'], ['application', '0x0401', '业务应用类'],
      ['connection', '0x0503', '连接行为'], ['composite', '0x1001', '复合行为'],
      ['undefined', '0x010a', '未取得']
    ];
    render(cases.map(([id, CODE]) => record(id, { CODE })));
    for (const [id, , expected] of cases) eq($('[data-pb-record="' + id + '"]').cells[2].textContent, expected, 'Exact category mapping: ' + id);
    eq($('.pb-types-card h3').textContent, '行为类别', 'Category chart uses the requested title');
    eq($$('[data-portrait-behavior-category]').map(node => node.dataset.portraitBehaviorCategory).sort(), cases.map(item => item[2]).sort(), 'Chart and table share the six standard categories plus explicit missing state');
    ok($$('.pb-tile.is-compact').length > 0, 'Small category rectangles use compact presentation');
    ok($$('.pb-tile.is-compact').every(node => node.querySelector('span').textContent && node.querySelector('strong').textContent && node.title.includes(node.querySelector('span').textContent)), 'Compact category rectangles retain full names, counts and hover text');
    ok($('[data-pb-record="undefined"]').cells[9].textContent.startsWith('未定义行为'), 'Undefined CODE cannot claim a known behavior name');
    eq(api.summarize(cases.map(([id, CODE]) => record(id, { CODE }))).byCategory.length, 7, 'Category summary does not silently merge undefined codes into a standard category');
  } finally { win.happyDOM.abort(); }
}

// Header popovers combine columns with AND, preserve bitmask context and remain in asset scope.
{
  const { win, render, $, $$, change } = setup();
  try {
    const records = [
      record('ip-and-mac', { CODE: '0x0303', TYPE: 9, TIME: '2026-10-22 09:00:00', subjectName: '核心交换机', SUB: { GID: 'asset-a', IP: '10.1.0.9', MAC: '00:11:22:33:44:55' }, OBJ: undefined, objectAssetId: undefined, objectName: undefined, EXT: { PREVA: { IP: '10.1.0.8', MAC: '00:11:22:33:44:54' } } }),
      record('mac-only', { CODE: '0x0303', TYPE: 8, TIME: '2026-10-21 12:00:00' }),
      record('process', { CODE: '0x0218', TYPE: 0, TIME: '2026-10-20 10:00:00' }),
      record('same-a', { CODE: '0x0218', TYPE: 0, TIME: '2026-10-20 10:00:00' }),
      record('application', { CODE: '0x0401', TYPE: 0, TIME: '2026-10-19 10:00:00', RET: { ER: 1 } }),
      record('operation', { CODE: '0x021c', TYPE: 0, TIME: '2026-10-22 11:00:00', SUB: { SGID: 'asset-a', DGID: 'asset-b' }, OBJ: undefined, objectAssetId: undefined, objectName: undefined, EXT: { OPPATH: '/usr/bin', OPCMD: 'show route <detail>', OPTTY: 'pts/1', OPUSER: 'operator' } }),
      record('network-late', { TIME: '2026-10-22 23:59:59', objectName: '目的交换机', OBJ: { GID: 'asset-b', IP: '10.2.0.8', MAC: '00:AA:BB:CC:DD:EE' } }),
      record('unknown-time', { TIME: '未取得' }),
      record('outside-scope', { subjectAssetId: 'other', objectAssetId: 'another', SUB: { GID: 'other', IP: '10.1.0.9' }, OBJ: { GID: 'another' } })
    ];
    render(records, { scope: 'asset', scopeId: 'asset-a' });
    const ids = () => $$('[data-pb-record]').map(node => node.dataset.pbRecord);
    const open = field => $('[data-pb-filter-open="' + field + '"]').click();
    const apply = () => $('[data-pb-filter-apply]').click();
    function select(field, values) { open(field); $$('[data-pb-filter-value]').forEach(node => { node.checked = values.includes(node.value); }); apply(); }
    function search(field, value) { open(field); $('[data-pb-filter-text]').value = value; apply(); }
    eq(ids().length, 8, 'Asset scope excludes unrelated records before any table filter');
    eq(ids().at(-1), 'unknown-time', 'Missing start time stays last in descending order');
    $('[data-pb-sort]').click();
    eq(ids()[0], 'application', 'Start-time sort supports ascending order');
    eq(ids().at(-1), 'unknown-time', 'Missing start time stays last in ascending order');
    eq(ids().filter(id => ['process', 'same-a'].includes(id)), ['process', 'same-a'], 'Equal start times use a stable record-ID tie break');
    $('[data-pb-sort]').click();
    eq($$('.pb-table-toolbar-actions > button').map(node => node.textContent), ['刷新', '重置', '筛选'], 'Toolbar follows refresh, reset, filter order');
    ok($('[data-pb-filter-open="start"] svg rect'), 'Date header uses a calendar icon');
    eq($('.pb-table th[aria-sort] .table-header-actions').firstElementChild.dataset.pbFilterOpen, 'start', 'Calendar filter precedes the time-sort arrows');
    ok($('[data-pb-filter-open="subject"] svg circle'), 'Text header uses a search icon');
    ok(!$('[data-pb-filter-open="category"] svg circle') && !$('[data-pb-filter-open="category"] svg rect'), 'Enum header uses a funnel icon');
    open('category');
    open('name');
    eq($$('.table-header-filter-panel').length, 1, 'Only one header filter panel is open');
    eq($('.table-header-filter-panel').getAttribute('popover'), 'manual', 'Header filters use a native top-layer popover');
    eq($('.table-header-filter-panel').style.position, 'fixed', 'Filter popover is removed from normal layout flow');
    ok(win.TableFilterPopover.isOpen($('.table-header-filter-panel')), 'Filter popover opens through the shared controller');
    eq($('[data-pb-filter-open="category"]').getAttribute('aria-expanded'), 'false', 'Switching panels closes the previous header state');
    $('[data-pb-filter-close]').click();
    select('category', ['网络通信类', '连接行为']);
    eq(ids().sort(), ['ip-and-mac', 'mac-only', 'network-late', 'unknown-time'].sort(), 'Multiple selected categories use OR within the same field');
    select('name', ['网络接口变更']);
    eq(ids().sort(), ['ip-and-mac', 'mac-only'], 'Different filtered fields combine with AND');
    open('action');
    ok($$('[data-pb-filter-value]').some(node => node.value === '0x0303:1'), 'Action option retains its behavior CODE and TYPE context');
    $$('[data-pb-filter-value]').forEach(node => { node.checked = node.value === '0x0303:1'; });
    apply();
    eq(ids(), ['ip-and-mac'], 'Selecting IP修改 matches its known component in TYPE 9');
    eq($$('[data-pb-condition]').length, 3, 'Active conditions are visible for all filtered columns');
    $('[data-portrait-behavior-refresh]').click();
    eq(ids(), ['ip-and-mac'], 'Refresh preserves active filters');
    $('[data-pb-condition="action"]').click();
    eq(ids().sort(), ['ip-and-mac', 'mac-only'], 'Active-condition button clears only its own column');
    $('[data-portrait-behavior-category="连接行为"]').click();
    eq(ids(), [], 'Chart category selection combines with existing header conditions');
    eq($('.pb-table tbody td').getAttribute('colspan'), '12', 'Conflicting filters preserve the complete empty table');
    $('[data-portrait-behavior-reset]').click();
    eq(ids().length, 8, 'Reset restores only the current asset scope');
    ok(!ids().includes('outside-scope'), 'Reset cannot expand the asset scope');
    select('action', ['0x0218:0']);
    eq(ids().sort(), ['process', 'same-a'], 'Same-named actions in different behavior models retain independent CODE and TYPE context');
    $('[data-portrait-behavior-reset]').click();
    search('description', 'show route');
    eq(ids(), ['operation'], 'Behavior-description search uses model EXT fields');
    const description = $('.pb-description-cell');
    ok(description.textContent.includes('操作指令：show route <detail>'), 'Description maps the session-operation extension with the standard field label');
    eq(description.title, description.textContent, 'Truncated description retains the full native hover text');
    eq(description.getAttribute('aria-label'), description.textContent, 'Full description is available to assistive technology');
    eq(description.getAttribute('tabindex'), '0', 'Description can receive keyboard focus');
    $('[data-portrait-behavior-reset]').click();
    search('subject', '10.1.0.9');
    eq(ids(), ['ip-and-mac'], 'Subject search finds provided IP even when the display favors an asset name');
    eq($('.pb-asset-name').textContent, '核心交换机', 'Search does not replace the displayed asset name');
    $('[data-pb-condition="subject"]').click();
    search('subject', '00:11:22:33:44:55');
    eq(ids(), ['ip-and-mac'], 'Subject search includes explicitly supplied MAC');
    $('[data-portrait-behavior-reset]').click();
    search('subject', 'asset-a');
    eq(ids().length, 8, 'Subject search includes explicitly supplied GID and SGID even when a name is displayed');
    $('[data-portrait-behavior-reset]').click();
    search('object', '10.2.0.8');
    eq(ids(), ['network-late'], 'Object search includes explicitly supplied IP');
    $('[data-portrait-behavior-reset]').click();
    search('id', 'operation');
    eq(ids(), ['operation'], 'Record-ID search uses the unique record key');
    open('report');
    ok($('[data-pb-filter-options-search]'), 'Reporting device uses a searchable enum dropdown');
    $$('[data-pb-filter-value]').forEach(node => { node.checked = node.value === reporter; });
    apply();
    eq(ids(), ['operation'], 'Reporting-device text filter combines with other fields');
    $('[data-portrait-behavior-reset]').click();
    open('start');
    eq($('[data-pb-filter-from]').type, 'date', 'Start-time range uses calendar-date inputs');
    $('[data-pb-filter-from]').value = '2026-10-22';
    $('[data-pb-filter-to]').value = '2026-10-22';
    apply();
    eq(ids().sort(), ['ip-and-mac', 'network-late', 'operation'].sort(), 'Date range includes the selected final day through 23:59:59 and excludes missing times');
    open('start');
    $('[data-pb-filter-from]').value = '2026-10-23';
    $('[data-pb-filter-to]').value = '2026-10-22';
    apply();
    ok($('[data-pb-filter-message]').textContent.includes('不能早于'), 'Invalid date range remains open with an actionable message');
    $('[data-pb-filter-clear]').click();
    open('subject');
    $('[data-pb-filter-open="subject"]').focus();
    let parentEsc = 0;
    win.document.addEventListener('keydown', () => { parentEsc++; });
    $('[data-pb-filter-open="subject"]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    eq($$('.table-header-filter-panel').length, 0, 'Escape on a header closes its open filter panel');
    eq(parentEsc, 0, 'Closing a header filter with Escape does not bubble to the portrait modal');
    render(Array.from({ length: 27 }, (_, index) => record('page-sort-' + index, { TIME: '2026-10-22 10:' + String(index).padStart(2, '0') + ':00' })));
    $('[aria-label="下一页"]').click();
    $('[data-pb-sort]').click();
    eq($('.pb-current-page').textContent, '1', 'Changing sort returns to page one');
    change('[data-portrait-behavior-size]', 50);
    search('id', 'page-sort-2');
    $('[data-portrait-behavior-reset]').click();
    eq($('[data-portrait-behavior-size]').value, '50', 'Reset preserves the selected page size');
    eq($('.pb-table th[aria-sort]').getAttribute('aria-sort'), 'descending', 'Reset restores default descending start-time order');
    render([record('many-actions', { CODE: '0x0201', TYPE: 0x5ff })]);
    open('action');
    ok($$('[data-pb-filter-value]').length > 8, 'A multi-bit system behavior offers its separate action choices');
    const optionSearch = $('[data-pb-filter-options-search]');
    ok(optionSearch, 'Long enum lists provide an option search');
    optionSearch.value = '时区';
    optionSearch.dispatchEvent(new win.Event('input', { bubbles: true }));
    eq($$('[data-pb-filter-option]').filter(node => !node.hidden).length, 1, 'Option search narrows a long enum list without opening another panel');
  } finally { win.happyDOM.abort(); }
}

// Risk labels retain the three source states and expose dictionary names/codes without severity inference.
{
  const { win, api, render, $, $$ } = setup();
  try {
    const records = [
      record('risk-absent'),
      record('risk-empty', { RET: { ER: 0, LBL: [] } }),
      record('risk-hit', { RET: { ER: 0, LBL: [{ S: 'RL', L: 'T0103-006', R: 'rule-offline' }] } }),
      record('risk-multiple', { RET: JSON.stringify({ ER: 0, LBL: [{ S: 'BL', L: 'T0803-000,T0801-000,T0201-000', R: 'rule-multiple' }] }), securityAnalysis: { verdict: 'suspicious', basis: '用户提供的关联分析结论' } }),
      record('risk-unknown', { RET: { ER: 0, LBL: [{ S: 'RL', L: 'T9999-999', R: 'rule-unknown' }] } }),
      record('risk-incomplete', { RET: { ER: 0, LBL: [{}] } }),
      record('risk-invalid', { RET: { ER: 0, LBL: {} } })
    ];
    render(records);
    eq($('[data-pb-record="risk-absent"]').cells[4].textContent, '未分析', 'Missing labels remain unanalyzed in the risk column');
    eq($('[data-pb-record="risk-empty"]').cells[4].textContent, '已分析未匹配', 'An empty label collection is a distinct analyzed state');
    eq($('[data-pb-record="risk-hit"]').cells[4].textContent, 'T0103-006', 'Matched risk tag shows only its code');
    const hint = $('[data-pb-record="risk-hit"] .pb-risk-tag').title;
    ok(hint.includes('规则分析（RL）') && hint.includes('rule-offline'), 'Risk hover text retains the original rule and human-readable source');
    eq($$('[data-pb-record="risk-multiple"] .pb-risk-tag').length, 3, 'Comma-separated C.2 codes become separate visible risk tags');
    eq($('[data-pb-record="risk-unknown"]').cells[4].textContent, 'T9999-999', 'Unknown labels retain only the supplied code');
    eq($('[data-pb-record="risk-incomplete"]').cells[4].textContent, '未取得', 'Incomplete nonempty labels cannot collapse into the unmatched state');
    eq($('[data-pb-record="risk-invalid"]').cells[4].textContent, '未分析', 'A malformed non-array label value is not treated as analyzed empty');
    const stats = api.summarize([records[3]]);
    eq(stats.defenseStages.find(stage => stage.key === 'T08').count, 1, 'Multiple codes in one tactic count the behavior once for that tactic');
    eq(stats.defenseStages.find(stage => stage.key === 'T02').count, 1, 'Comma-separated labels contribute to each explicit tactic');
    eq(stats.suspicious, 1, 'Several matching labels still represent one behavior record');
    $('[data-pb-filter-open="risk"]').click();
    const search = $('[data-pb-filter-options-search]');
    ok(search, 'Risk-label dropdown offers search for codes');
    search.value = 'T0103-006';
    search.dispatchEvent(new win.Event('input', { bubbles: true }));
    eq($$('[data-pb-filter-option]').filter(option => !option.hidden).length, 1, 'Risk option search finds an exact code');
    $$('[data-pb-filter-value]').forEach(input => { input.checked = input.value === 'label:T0103-006'; });
    $('[data-pb-filter-apply]').click();
    eq($$('[data-pb-record]').map(row => row.dataset.pbRecord), ['risk-hit'], 'Selecting a risk-label code filters the corresponding record');
    $('[data-pb-condition="risk"]').click();
    $('[data-pb-filter-open="risk"]').click();
    $$('[data-pb-filter-value]').forEach(input => { input.checked = input.value === 'status:unmatched'; });
    $('[data-pb-filter-apply]').click();
    eq($$('[data-pb-record]').map(row => row.dataset.pbRecord), ['risk-empty'], 'Unmatched status filter does not include missing or malformed labels');
  } finally { win.happyDOM.abort(); }
}

// Compact dropdowns stay in the owning view, support a field menu, and close without consuming table actions.
{
  const { win, host, render, $, $$ } = setup();
  try {
    render([record('dropdown-record')]);
    ok(!$('.pb-sort-note'), 'The redundant sort-order sentence is absent');
    $('[data-portrait-behavior-filter]').click();
    eq($$('[data-pb-filter-field]').length, 11, 'Toolbar filter opens a menu containing all filterable fields');
    ok($('[data-pb-filter-menu]'), 'Toolbar starts with a field menu instead of a hard-coded category filter');
    $('[data-pb-filter-field="name"]').click();
    eq($('.pb-filter-popover').dataset.pbFilterForm, 'name', 'A field menu choice edits that field in the same compact dropdown');
    ok($('[data-pb-filter-options-search]'), 'Behavior-name dropdown is a searchable list even with one option');
    $('[data-pb-filter-back]').click();
    ok($('[data-pb-filter-menu]'), 'Back returns to the field menu without opening another surface');
    $('[data-pb-filter-close]').click();
    eq(win.document.activeElement, $('[data-portrait-behavior-filter]'), 'Closing a toolbar dropdown restores focus to its anchor');
    $('[data-pb-filter-open="report"]').click();
    ok($('[data-pb-filter-options-search]'), 'Reporting-device dropdown offers option search');
    eq($$('[data-pb-filter-value]').map(input => input.value), [reporter], 'Reporting-device options reflect the fixed configured device');
    const rowButton = $('[data-portrait-behavior-detail="dropdown-record"]');
    rowButton.dispatchEvent(new win.PointerEvent('pointerdown', { bubbles: true }));
    eq($$('.pb-filter-popover').length, 0, 'Click outside closes only the dropdown');
    rowButton.click();
    ok($('.pb-detail'), 'The outside click can still activate its intended record action');
    $('[data-pb-filter-open="name"]').click();
    const panel = $('.pb-filter-popover');
    ok(host.contains(panel) && panel.closest('[data-pb-view]'), 'Top-layer dropdown preserves the owning DOM path for delegated handlers');
    eq(panel.style.position, 'fixed', 'Dropdown positioning does not insert height into the table layout');
    eq(panel.getAttribute('popover'), 'manual', 'Dropdown uses the native popover top layer');
  } finally { win.happyDOM.abort(); }
}

// The shared positioner clamps to viewport/dialog bounds and flips above a low anchor.
{
  const { win } = setup();
  try {
    const doc = win.document, boundary = doc.createElement('section'), anchor = doc.createElement('button'), panel = doc.createElement('form');
    boundary.setAttribute('role', 'dialog'); boundary.append(anchor, panel); doc.body.append(boundary);
    const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
    boundary.getBoundingClientRect = () => rect(100, 80, 680, 580);
    anchor.getBoundingClientRect = () => rect(744, 610, 24, 24);
    panel.getBoundingClientRect = () => rect(0, 0, 300, 220);
    win.TableFilterPopover.open(panel, anchor);
    eq(panel.dataset.popoverPlacement, 'top', 'A low column anchor opens its dropdown above');
    ok(Number.parseFloat(panel.style.left) >= 106 && Number.parseFloat(panel.style.left) + 300 <= 774, 'Dropdown stays inside the visible dialog horizontally');
    ok(Number.parseFloat(panel.style.top) >= 86 && Number.parseFloat(panel.style.top) + 220 <= 654, 'Dropdown stays inside the visible dialog vertically');
    anchor.getBoundingClientRect = () => rect(744, 110, 24, 24);
    win.TableFilterPopover.position(panel, anchor);
    eq(panel.dataset.popoverPlacement, 'bottom', 'A high anchor opens its dropdown below');
    win.TableFilterPopover.close(panel);
    eq(win.TableFilterPopover.isOpen(panel), false, 'Shared controller clears its open state on close');
  } finally { win.happyDOM.abort(); }
}

// The production content-layer capture handler yields to the toolbar's field-menu Escape first.
{
  const { win, host, render, $, $$ } = setup();
  try {
    render([record('managed-menu-record')]);
    const trigger = win.document.createElement('button');
    trigger.textContent = '打开画像'; win.document.body.appendChild(trigger);
    const layer = win.document.createElement('div');
    layer.hidden = true;
    layer.innerHTML = '<section role="dialog" aria-modal="true" aria-label="资产画像"><button type="button">关闭画像</button></section>';
    layer.querySelector('[role="dialog"]').appendChild(host);
    win.document.body.appendChild(layer);
    win.PlatformContentLayers.open(layer, { trigger });
    eq(layer.hidden, false, 'Regression fixture uses a real managed parent modal');
    $('[data-portrait-behavior-filter]').click();
    const panel = $('[data-pb-filter-menu]');
    ok(panel && win.TableFilterPopover.isOpen(panel), 'Managed parent opens the toolbar field menu as a native popover');
    $('[data-pb-filter-field]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    eq($$('[data-pb-filter-menu]').length, 0, 'Escape closes the toolbar field menu before the document capture handler closes its parent');
    eq(win.TableFilterPopover.isOpen(panel), false, 'Managed toolbar Escape clears the shared native popover state');
    eq(layer.hidden, false, 'Toolbar-menu Escape preserves the managed parent modal');
    eq(win.document.activeElement, $('[data-portrait-behavior-filter]'), 'Toolbar-menu Escape returns focus to its toolbar anchor');
    eq(win.document.querySelectorAll('[role="dialog"]').length, 1, 'A toolbar field menu does not create a nested modal');
    $('[data-portrait-behavior-filter]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    eq(layer.hidden, true, 'A subsequent Escape can close the managed parent once its toolbar menu is gone');
    eq(win.document.activeElement, trigger, 'Closing the managed parent restores its original trigger focus');
  } finally { win.happyDOM.abort(); }
}

// D.1 labels describe evidence; suspicious verdicts require separate, explicit project analysis metadata.
{
  const { win, api, render, $, $$ } = setup();
  try {
    const offline = record('defense-label-only', { RET: { ER: 0, LBL: [{ S: 'RL', L: 'T0103-006,T0103-000', R: 'offline-rule' }] } });
    const readOnly = record('read-only-labels', { RET: { ER: 0, LBL: [{ S: 'RL', L: 'T0803-000,T0801-000', R: 'query-rule' }] } });
    const labelOnly = api.summarize([offline, readOnly]);
    eq(labelOnly.suspicious, 0, 'Asset-offline and read-only-query labels alone do not become suspicious behaviors');
    eq(labelOnly.defenseStages.find(stage => stage.key === 'T01').count, 1, 'Confirmed safety-defense labels independently count their record once');
    eq(labelOnly.defenseStages.find(stage => stage.key === 'T08').count, 0, 'Discovery labels without an explicit suspicious verdict do not imply an attack stage');
    render([offline, readOnly]);
    eq($('.pb-trend-metrics > div:nth-child(2) strong').textContent, '0', 'Suspicious-behavior UI retains a zero without analysis evidence');
    eq($('.pb-defense-alert strong').textContent, '1', 'Defense-related UI still shows its independently confirmed label count');
    ok($$('.pb-defense-step strong').every(node => node.textContent === '0'), 'Attack-stage UI does not promote benign labels into stage counts');
    const unknown = record('unknown-stage-codes', { RET: { ER: 0, LBL: [{ L: 'T0899-999,T0803' }] }, securityAnalysis: { verdict: 'suspicious', basis: '明确的独立研判依据' } });
    const unknownStats = api.summarize([unknown]);
    eq(unknownStats.suspicious, 1, 'An explicit project verdict remains independent from label dictionary availability');
    ok(unknownStats.defenseStages.every(stage => stage.count === 0), 'Undefined label codes and partial prefixes cannot infer a tactic, even with a suspicious verdict');
    for (const basis of ['', '  \n  ', null, {}]) {
      const stats = api.summarize([record('missing-basis', { RET: readOnly.RET, securityAnalysis: { verdict: 'suspicious', basis } })]);
      eq(stats.suspicious, 0, 'An absent, blank or non-text analysis basis cannot support a suspicious count');
      eq(stats.defenseStages.find(stage => stage.key === 'T08').count, 0, 'A missing usable analysis basis cannot support an attack-stage count');
    }
    const benign = api.summarize([record('explicit-benign', { RET: readOnly.RET, securityAnalysis: { verdict: 'benign', basis: '已核实的只读运维查询' } })]);
    eq(benign.suspicious, 0, 'A different explicit verdict does not become suspicious because labels exist');
    eq(benign.defenseStages.find(stage => stage.key === 'T08').count, 0, 'A benign analysis verdict does not enable attack-stage aggregation');
    const judged = api.summarize([record('confirmed-suspicious', { RET: readOnly.RET, securityAnalysis: { verdict: 'suspicious', basis: '明确的关联分析依据' } })]);
    eq(judged.suspicious, 1, 'A suspicious verdict with a substantive basis counts one behavior');
    eq(judged.defenseStages.find(stage => stage.key === 'T08').count, 1, 'Confirmed D.1 discovery labels contribute once when the record has explicit suspicious analysis');
    render([unknown]);
    eq($$('[data-pb-risk-code]').map(node => node.textContent), ['T0899-999', 'T0803'], 'Unknown risk labels display only their supplied codes');
    ok($$('[data-pb-risk-code]').every(node => node.title.includes('标签名称：未取得')), 'Unknown risk hover text also explicitly preserves the missing name');
  } finally { win.happyDOM.abort(); }
}

console.log('Shared portrait behaviors: ' + checks + ' checks passed.');
