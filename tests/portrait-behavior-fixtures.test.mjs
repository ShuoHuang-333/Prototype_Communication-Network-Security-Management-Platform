// Fixed frontend behavior fixture checks; no device collection or rule engine is exercised.
// Run: node tests/portrait-behavior-fixtures.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const dataScript = read('pages/security-overview/network-architecture/portrait-behavior-data.js');
const riskScript = read('pages/security-overview/network-architecture/portrait-behavior-risk.js');
const inventoryScript = read('shared/site-inventory-demo.js');
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks++; };
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const plain = value => JSON.parse(JSON.stringify(value));

function load(script) {
  const context = vm.createContext({ window: {} });
  for (const source of [inventoryScript, script, riskScript]) vm.runInContext(source, context);
  return context.window;
}
const production = load(dataScript);
// Disable only label curation in the reference run: every event/identity generator stays identical.
const call = '    curateRiskFixtures(records);';
eq(dataScript.split(call).length - 1, 1, 'There is one isolated label-curation call');
const beforeCuration = load(dataScript.replace(call, '    // Label curation intentionally disabled for identity invariants.'));
const byTime = (a, b) => b.TIME.localeCompare(a.TIME) || a.recordId.localeCompare(b.recordId);
const describe = record => production.PortraitBehaviorRisk.describe(record);
const matched = record => describe(record).status === 'matched';
const fixtureTable = {
  'T0103-006': { name: '资产离线', code: '0x0502', source: 'RL' },
  'T0803-000': { name: '发现系统网络配置', code: '0x021c', command: 'ip addr show', source: 'RL' },
  'T0801-000': { name: '发现系统服务', code: '0x021c', command: 'systemctl status network', source: 'RL' },
  'T0203-001': { name: '网络访问（越基线）', code: '0x0503', source: 'BL' }
};
let total = 0;
const reports = [];
for (const [siteIndex, site] of production.PlatformSiteInventory.sites.entries()) {
  // Same template order/scope as getTopologyAssets(); provide fixed identity/address inputs.
  const assets = production.PlatformSiteInventory.getSiteAssets(site)
    .filter(asset => !asset.templateId.startsWith('wan-router-'))
    .map((asset, index) => ({ ...asset,
      networkInfo: { managementIp: `10.${20 + siteIndex}.30.${10 + index}` },
      deviceInfo: { assetId: '7302' + String(siteIndex * 100 + index).padStart(14, '0') }
    }));
  const links = production.PlatformSiteInventory.getSiteLinks(site);
  const rows = production.PortraitBehaviorData.getRecords(assets, links, site).sort(byTime);
  const reference = beforeCuration.PortraitBehaviorData.getRecords(assets, links, site).sort(byTime);
  const knownAssets = new Set(assets.map(asset => asset.id));
  const preserved = row => {
    const copy = plain(row);
    delete copy.RET.LBL;
    delete copy._riskFixture;
    return copy;
  };
  eq(plain(rows.map(preserved)), plain(reference.map(preserved)), `${site.id}: label fixtures preserve count, IDs, TIME, TYPE, ER, endpoints and other model data`);
  eq(plain(rows), plain(production.PortraitBehaviorData.getRecords(assets, links, site).sort(byTime)), `${site.id}: repeated reads stay deterministic`);
  ok(rows.some(row => describe(row).status === 'unanalyzed'), `${site.id}: unanalyzed records remain`);
  eq(rows.filter(row => describe(row).status === 'unmatched').length, 4, `${site.id}: four explicit analyzed/unmatched records remain`);
  ok(rows.filter(matched).length < rows.length / 4, `${site.id}: label curation stays a small subset`);
  ok(rows.every(row => !Object.hasOwn(row, 'securityAnalysis')), `${site.id}: labels do not manufacture suspicious/attack verdicts`);
  ok(rows.filter(matched).every(row => row._riskFixture?.sourceBasis), `${site.id}: each matched record documents its fixed configuration basis`);
  ok(rows.filter(matched).every(row => row.RET.LBL.every(label => {
    const fixture = fixtureTable[label.L];
    if (!fixture || row.CODE !== fixture.code || label.S !== fixture.source) return false;
    if (production.PortraitBehaviorRisk.dictionary[label.L]?.[0] !== fixture.name) return false;
    if (fixture.command && row.EXT.OPCMD !== fixture.command) return false;
    if (label.L === 'T0103-006' && row.TYPE !== 1) return false;
    return label.S === 'BL' ? !Object.hasOwn(label, 'R') : /^[0-9a-f]{32}$/.test(label.R);
  })), `${site.id}: curated labels keep the exact D.1 event basis and C.2 source/rule structure`);
  const baselines = rows.filter(row => row.RET.LBL?.some(label => label.S === 'BL'));
  eq(baselines.length, 4, `${site.id}: only four explicit access-baseline cases are configured`);
  eq(new Set(baselines.map(row => `${row.subjectAssetId}/${row.objectAssetId}`)).size, 4, `${site.id}: baseline cases use different observed endpoint pairs`);
  ok(baselines.every(row => {
    const baseline = row._riskFixture.baseline;
    return baseline.sourceAssetId === row.subjectAssetId &&
      baseline.source.GID === row.SUB.GID && baseline.source.IP === row.SUB.IP &&
      baseline.actualObject.assetId === row.objectAssetId &&
      baseline.actualObject.GID === row.OBJ.GID && baseline.actualObject.IP === row.OBJ.IP &&
      baseline.allowedObjects.length > 0 && baseline.allowedObjects.every(object =>
        knownAssets.has(object.assetId) && object.assetId !== row.objectAssetId && object.assetId !== row.subjectAssetId);
  }), `${site.id}: baseline metadata preserves this exact source/observed destination and a different known allowed destination`);
  const first5 = rows.slice(0, 5).filter(matched).length;
  const first20 = rows.slice(0, 20).filter(matched).length;
  if (site.id === 'ningde' || site.siteType === 'city') {
    ok(first5 >= 2, `${site.id}: at least two matched records are visible among the first five`);
    ok(first20 >= 6, `${site.id}: at least six matched records are visible on the default first page`);
    ok(new Set(rows.slice(0, 20).flatMap(row => describe(row).labels.map(label => label.name))).size >= 3, `${site.id}: the default first page includes multiple exact label names`);
  }
  reports.push({ site: site.id, records: rows.length, first5, first20 });
  total += rows.length;
}

// No alternate destination means there is no basis for manufacturing a deviation case.
const tinyAssets = [{ id: 'a', ip: '10.0.0.1' }, { id: 'b', ip: '10.0.0.2' }];
const tinyRows = production.PortraitBehaviorData.getRecords(tinyAssets, [{ source: 'a', target: 'b' }], 'tiny');
ok(tinyRows.filter(row => row.CODE === '0x0503').every(row => !row.RET.LBL?.some(label => label.L === 'T0203-001')), 'Two-endpoint input does not invent an alternate allowed target');
console.log(JSON.stringify({ checks, records: total, sites: reports }, null, 2));
