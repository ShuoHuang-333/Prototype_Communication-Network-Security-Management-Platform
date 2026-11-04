// Dependency-free business regressions for baseline eligibility and detail fields.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const window = { localStorage: { getItem: () => null }, addEventListener() {} };
const document = { addEventListener() {} };
const context = vm.createContext({ window, document });
for (const file of ['shared/site-inventory-demo.js', 'pages/security-overview/monitoring-demo.js', 'shared/baseline-checks.js', 'shared/table-column-controls.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const core = window.PlatformBaselineChecks;
const accepted = [
  { id: 'host', type: '网管服务器' },
  { id: 'terminal', type: '网管终端' },
  { id: 'audit-host', type: '服务器', name: '数据库审计服务器' },
  { id: 'audit-type', type: '数据库审计服务器' },
  { id: 'firewall', type: '防火墙' },
  { id: 'encryption', type: '纵向加密装置' },
  { id: 'switch-alias', type: '交换机', vendor: 'Huawei Technologies Co., Ltd.', model: 's5735-l24t4s-a1 接入交换机' },
  { id: 'switch-device-info', type: '交换机', deviceInfo: { vendor: '华为', model: 'S5735-L24T4S-A1' } }
];
const rejected = [
  { id: 'db-type', type: '数据库服务器' },
  { id: 'db-qualified-type', type: '网管数据库服务器' },
  { id: 'db-role', type: '服务器', assetRole: 'database-server' },
  { id: 'db-category', type: '服务器', baselineCategory: 'database' },
  { id: 'db-flag', type: '服务器', isDatabaseServer: true },
  { id: 'db-roles', type: '服务器', roles: ['database_server'] },
  { id: 'router', type: '路由器', vendor: '华为', model: 'S5735-L24T4S-A1' },
  { id: 'unknown-switch', type: '交换机' },
  { id: 'other-model', type: '交换机', vendor: '华为', model: 'OTHER-MODEL' },
  { id: 'other-vendor', type: '交换机', vendor: '其他厂商', model: 'S5735-L24T4S-A1' },
  { id: 'vendor-near-match', type: '交换机', vendor: '华为兼容', model: 'S5735-L24T4S-A1' },
  { id: 'gateway', type: '网关网元' },
  { id: 'monitor', type: '监测装置' }
];
for (const asset of accepted) {
  assert.equal(core.supportFor(asset).supported, true, asset.id + ' is eligible');
  assert.ok(core.rulesFor(asset).length > 0, asset.id + ' has applicable checks');
}
for (const asset of rejected) {
  assert.equal(core.supportFor(asset).supported, false, asset.id + ' is excluded');
  assert.equal(core.rulesFor(asset).length, 0, asset.id + ' cannot inherit generic rules');
  const result = core.checkAsset(asset, 0);
  assert.equal(result.items.length, 0, asset.id + ' has no manufactured conclusion');
  assert.equal(result.rate, null);
  assert.equal(result.passed, 0);
  assert.equal(result.failed, 0);
  assert.equal(result.support.supported, false);
}
assert.equal(core.supportFor(null).supported, false);
const inventory = window.PlatformSiteInventory;
const assets = inventory.sites.flatMap(site => inventory.getSiteAssets(site));
const selectedTemplates = new Set(['operations-switch', 'service-access-01', 'service-access-02', 'platform-switch']);
for (const asset of assets.filter(asset => asset.type === '交换机')) {
  assert.equal(core.supportFor(asset).supported, selectedTemplates.has(asset.templateId), asset.id + ' follows explicit identity configuration');
}
for (const asset of assets.filter(asset => asset.templateId === 'database-audit-server')) {
  assert.equal(core.supportFor(asset).category, 'host', 'an audit server is not a database server');
}
const defs = core.getDetailColumnDefinitions();
assert.deepEqual(Array.from(defs, column => column.label), ['序号', '检查项名称', '检查项类型', '核查项状态', '核查项简述', '检查点结果', '修复建议', '检测方法']);
assert.deepEqual(Array.from(defs).flatMap((column, index) => column.sortable ? [index] : []), [1, 3]);
assert.deepEqual(Array.from(core.detailCellValues({ name: '检查1', group: '身份鉴别', status: 'fail', expected: '应启用', observation: '未启用' })), ['检查1', '身份鉴别', '不合格', '应启用', '未启用', '未取得', '未取得']);
assert.deepEqual(Array.from(core.detailCellValues({ name: '检查2', status: 'pass', summary: '简述', expected: '旧要求', checkpointResult: '结果', observation: '旧结果', remediation: '建议', method: '只读核验' })), ['检查2', '未取得', '合格', '简述', '结果', '建议', '只读核验']);
assert.equal(core.detailStatusLabel({ status: 'pending' }), '—');
let click;
const table = { dataset: {}, addEventListener(type, listener) { if (type === 'click') click = listener; } };
const controls = window.TableColumnControls.create(defs);
controls.bind(table, () => {});
const sort = index => click({ target: { closest: () => ({ dataset: { tccSort: String(index) }, hasAttribute: name => name === 'data-tcc-sort' }) }, preventDefault() {}, stopPropagation() {} });
const rows = [{ id: 'missing', name: '检查10' }, { id: 'pass', name: '检查2', status: 'pass' }, { id: 'fail', name: '检查1', status: 'fail' }, { id: 'tie', name: '检查1', status: 'fail' }];
const ids = () => Array.from(controls.apply(rows), row => row.id);
sort(1); assert.deepEqual(ids(), ['fail', 'tie', 'pass', 'missing']);
sort(1); assert.deepEqual(ids(), ['missing', 'pass', 'fail', 'tie']);
sort(3); assert.deepEqual(ids(), ['fail', 'tie', 'pass', 'missing']);
sort(3); assert.deepEqual(ids(), ['pass', 'fail', 'tie', 'missing']);
controls.setFilter(3, ['不合格']); assert.deepEqual(ids(), ['fail', 'tie']);
controls.setFilter(4, '应启用'); assert.deepEqual(ids(), []);
controls.reset(); assert.equal(ids().length, rows.length);
assert.deepEqual(rows.map(row => row.id), ['missing', 'pass', 'fail', 'tie']);
console.log('Baseline support, explicit switch identity, database/audit separation and shared detail sorting checks passed.');
