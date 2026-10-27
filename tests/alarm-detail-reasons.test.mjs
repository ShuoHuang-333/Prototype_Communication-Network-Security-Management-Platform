// Focused regression for the supplied B.27 dictionary and in-dialog alarm workflows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const storageKey = 'communication-security-alarm-actions-v1';
const dictionary = [['1001', '渗透测试'], ['1002', '运维检修'], ['1003', '软硬件缺陷'], ['1004', '运维操作不规范'], ['1005', '系统加固不到位或配置不当'], ['1006', '安防策略配置不当'], ['1007', '设备异常'], ['1008', '网络攻击'], ['1999', '其他']];
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
function setup(saved) {
  const win = new Window({ url: 'http://alarm-details.test/' });
  if (saved) win.localStorage.setItem(storageKey, saved);
  win.document.write('<main id="prototype-canvas"><button id="outside">告警详情</button><div class="asset-portrait-modal" data-asset-portrait-modal hidden><section role="dialog" aria-modal="true"><header>资产画像</header><button id="inside">查看告警</button></section></div></main>');
  for (const file of ['shared/site-inventory-demo.js', 'pages/security-overview/monitoring-demo.js', 'shared/baseline-checks.js', 'shared/attack-events.js', 'shared/province-alerts-demo.js', 'shared/content-layers.js', 'shared/alarm-ui.js']) win.eval(fs.readFileSync(path.join(root, file), 'utf8'));
  return win;
}
const win = setup();
try {
  const model = win.PlatformProvinceAlarms, ui = win.PlatformAlarmUI, doc = win.document;
  const rows = model.list();
  eq(Array.from(model.reasonDictionary, item => [item.code, item.name]), dictionary, 'Only the nine supplied code/name pairs are defined');
  ok(model.reasonDictionary.every(item => item.description === ''), 'Blank source descriptions remain blank');
  ok(Object.isFrozen(model.reasonDictionary) && model.reasonDictionary.every(Object.isFrozen), 'The shared dictionary cannot be extended by a consumer');
  ok(rows.every(row => row.reasonCode === '1999' && row.reasonLabel === '其他'), 'Missing analysis never derives a cause from business category or rule name');
  const alert = rows.find(row => row.status === '未确认' && row.categoryCode === 'network_attack');
  ok(alert, 'Existing network-attack alarm is available');
  for (const code of ['', '1009', '1001,1008', ['1001', '1008'], ['1001'], '<script>']) {
    eq(model.updateReason(alert, code, '无效原因'), false, 'Unknown or multiple causes are rejected: ' + code);
    eq(model.get(alert.id).reasonCode, '1999', 'Invalid input leaves the saved cause unchanged');
  }
  eq(model.updateReason(alert, '1002', '  已核对检修计划  '), true, 'An authorized single dictionary cause can be selected');
  eq(model.get(alert.id).reasonNote, '已核对检修计划', 'Cause notes are stored separately');
  eq(model.get(alert.id).status, '未确认', 'Editing the cause does not implicitly confirm an alarm');
  eq(model.updateStatus(alert, '处置中'), true, 'Confirmation succeeds');
  eq(model.get(alert.id).reasonCode, '1002', 'Confirmation preserves the cause-only edit');
  eq(model.updateStatus(alert, '处置完成', '已核查并处置'), true, 'Disposition succeeds');
  eq(model.get(alert.id).reasonNote, '已核对检修计划', 'Disposition preserves the cause note');
  eq(model.get(alert.id).actionHistory.length, 3, 'Actual cause, confirmation and disposition actions each retain a timestamp');
  const fresh = setup(win.localStorage.getItem(storageKey));
  try {
    const restored = fresh.PlatformProvinceAlarms.get(alert.id);
    eq([restored.reasonCode, restored.reasonLabel, restored.reasonNote, restored.status], ['1002', '运维检修', '已核对检修计划', '处置完成'], 'Another page instance restores cause and workflow by the same alarm ID');
  } finally { fresh.happyDOM.abort(); fresh.close(); }
  const corrupted = setup(JSON.stringify({ [alert.id]: { reasonCode: '不在字典中', reasonLabel: '任意名称', reasonNote: '历史备注', status: '处置中' } }));
  try {
    const restored = corrupted.PlatformProvinceAlarms.get(alert.id);
    eq([restored.reasonCode, restored.reasonLabel], ['1999', '其他'], 'Legacy invalid persisted values cannot escape the dictionary');
  } finally { corrupted.happyDOM.abort(); corrupted.close(); }

  const next = rows.find(row => row.id !== alert.id && row.status === '未确认');
  const portrait = doc.querySelector('[data-asset-portrait-modal]');
  win.PlatformContentLayers.open(portrait, { trigger: doc.querySelector('#outside') });
  const pane = ui.openDetail(next.id, doc.querySelector('#inside'));
  const $ = selector => pane.querySelector(selector);
  const click = selector => { $(selector).focus(); $(selector).click(); };
  const submit = selector => $(selector).dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  eq(doc.querySelectorAll('[role="dialog"]').length, 1, 'An alarm opened from a portrait uses the existing dialog');
  ok(pane.hasAttribute('data-content-inline-pane'), 'Details replace content inside the parent dialog');
  eq(Array.from($('[name="reasonCode"]').options, item => item.value), dictionary.map(item => item[0]), 'The UI exposes exactly one single-select dictionary');
  eq($('[name="reasonCode"]').multiple, false, 'The cause control does not allow multiple selections');
  ok(!pane.textContent.includes('攻击拓扑'), 'The new detail layout does not add attack topology');
  eq($('[role="switch"]').disabled, true, 'Unavailable push operation cannot imply successful delivery');
  model.updateReason(next, '1007', '另一视图已更新');
  eq([$('[name="reasonCode"]').value, $('[name="reasonNote"]').value], ['1007', '另一视图已更新'], 'A clean cause editor follows changes from other views');
  model.updateReason(next, '1999', '');
  ok($('[data-alarm-analysis-assets]') && $('[data-alarm-detail-timeline]'), 'Asset analysis and event timeline are available');
  const analysis = $('[data-alarm-analysis-assets]');
  ok(analysis.textContent.includes('从空间行为中') && analysis.textContent.includes('通过') && analysis.textContent.includes('生成当前安全事件'), 'Asset analysis retains the supplied reference summary');
  ok(analysis.textContent.includes('可疑行为') && analysis.textContent.includes('安全事件') && analysis.textContent.includes('无告警分析数据'), 'Reference groups and the centered empty state are present');
  eq(analysis.querySelectorAll('dl').length, 0, 'Asset analysis does not add field-detail cards');
  ok(!analysis.textContent.includes('判定证据') && !analysis.textContent.includes('告警信息'), 'Unrequested evidence and alarm-information sections are absent');
  eq(Array.from(analysis.querySelectorAll('.alarm-analysis-summary strong'), item => item.textContent), ['—', '—', '—'], 'Unavailable analysis totals remain unknown rather than borrowed alarm counts');
  $('[name="reasonNote"]').value = '展开时保留的原因备注';
  click('[data-alarm-analysis-expand]');
  ok($('[data-alarm-detail-view]').classList.contains('is-analysis-expanded'), 'Analysis expands within the existing dialog');
  eq(doc.querySelectorAll('[role="dialog"]').length, 1, 'Expanded analysis does not open another dialog');
  $('[data-content-inline-back]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  ok(!$('.is-analysis-expanded') && pane.isConnected, 'Escape restores the analysis area before closing the detail');
  eq($('[name="reasonNote"]').value, '展开时保留的原因备注', 'Restoring analysis retains unsaved notes');
  click('[data-alarm-analysis-expand]');
  click('[data-alarm-analysis-reset]');
  eq($('[data-alarm-analysis-expand]').getAttribute('aria-pressed'), 'false', 'The restore control resets the analysis view');
  $('[name="reasonNote"]').value = '';
  click('[data-alarm-detail-tab="behaviors"]');
  ok(!$('[data-alarm-analysis-behaviors]').hidden && $('[data-alarm-analysis-assets]').hidden, 'Behavior and asset views switch within the detail');
  ok($('[data-alarm-analysis-behaviors]').textContent.includes('暂无关联行为记录'), 'Missing alarm/behavior links remain empty');
  click('[data-alarm-detail-sidebar="advice"]');
  ok(!$('[data-alarm-detail-advice]').hidden, 'Disposition advice switches in place');
  $('[name="reasonCode"]').value = '1005';
  $('[name="reasonNote"]').value = '未保存的原因备注';
  click('[data-alarm-detail-confirm]');
  eq([model.get(next.id).status, model.get(next.id).reasonCode], ['处置中', '1999'], 'Confirmation does not silently save a draft cause');
  eq([$('[name="reasonCode"]').value, $('[name="reasonNote"]').value], ['1005', '未保存的原因备注'], 'Confirmation preserves unsaved cause fields in the current detail');
  eq($('[data-alarm-detail-tab="behaviors"]').getAttribute('aria-selected'), 'true', 'Workflow updates retain the selected analysis tab');
  submit('[data-alarm-reason-form]');
  eq([model.get(next.id).reasonCode, model.get(next.id).reasonNote], ['1005', '未保存的原因备注'], 'Cause form saves the canonical cause and note');
  eq($('[data-alarm-reason-feedback]').textContent, '已保存', 'Cause save has inline feedback');
  click('[data-alarm-detail-dispose]');
  ok(!$('[data-alarm-detail-form]').hidden, 'Disposition edits within the process card');
  submit('[data-alarm-detail-form]');
  eq(model.get(next.id).status, '处置中', 'Whitespace or empty dispositions cannot complete the workflow');
  ok($('[data-action-error]').textContent.includes('请填写'), 'Missing disposition is explained inline');
  $('[data-alarm-detail-form] [name="status"]').value = '处置完成';
  $('[data-alarm-detail-form] [name="note"]').value = '已核查完成';
  submit('[data-alarm-detail-form]');
  eq(model.get(next.id).status, '处置完成', 'Inline disposition completes the shared alarm');
  eq(model.get(next.id).reasonCode, '1005', 'The final cause survives completion');
  eq(doc.querySelectorAll('[role="dialog"]').length, 1, 'Confirm, cause editing and disposition never add another modal');
  eq(ui.detailMarkup({ ...next, asset: null, assetIds: [], attackEvent: null }).includes('暂无相关资产'), true, 'Empty relationships never borrow regional assets');
  const tab = $('[data-alarm-detail-tab="behaviors"]');
  tab.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  eq($('[data-alarm-detail-tab="assets"]').getAttribute('aria-selected'), 'true', 'Arrow keys switch analysis tabs');
  click('[data-content-inline-back]');
  ok(!pane.isConnected && !portrait.hidden, 'Returning restores the parent portrait');
  eq(doc.activeElement.id, 'inside', 'Returning restores the triggering control');
  console.log(JSON.stringify({ checks, categories: model.categories.length, alarmsValidated: rows.length }));
} finally { win.happyDOM.abort(); win.close(); }
