// Focused DOM regressions for the independent asset overview composition.
// HAPPY_DOM_PATH=/path/to/happy-dom/lib/index.js node tests/asset-portrait-overview.test.mjs
// Data and interaction checks run offline; browser rendering is verified separately.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = new Window({ url: 'https://asset-overview.test/', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };

try {
  win.document.write('<body><main id="prototype-canvas"><div data-asset-portrait-modal><section role="dialog" aria-modal="true"><article id="host"></article></section></div></main></body>');
  for (const file of ['shared/content-layers.js', 'shared/table-filter-popover.js', 'pages/security-overview/network-architecture/portrait-asset-overview.js']) {
    win.eval(fs.readFileSync(path.join(root, file), 'utf8'));
  }

  const alerts = Array.from({ length: 20 }, (_, index) => ({
    id: 'a-' + index,
    title: '当前资产告警 ' + index,
    severity: ['紧急', '重要', '一般', '告知'][index % 4],
    status: ['未确认', '处置中', '处置完成'][index % 3],
    occurredAt: '2026-10-' + String(index + 1).padStart(2, '0') + ' 00:00:00',
    lastOccurredAt: '2026-10-' + String(index + 1).padStart(2, '0') + ' 23:59:59'
  }));
  const originalAlerts = JSON.stringify(alerts);
  const rows = [
    ['合格先', '无', '要求0', '既有分析0', '合格'],
    ['待核1', '风险1', '要求1', '既有分析1', '待核验'],
    ['合格后', '无', '要求2', '既有分析2', '合格'],
    ['待核2', '风险2', '要求3', '既有分析3', '待核验'],
    ['待核3', '风险3', '要求4', '既有分析4', '待核验']
  ];
  const options = {
    spaceMarkup: '<section class="asset-portrait-panel asset-portrait-panel--space">既有网络空间图</section>',
    vulnerabilityRadar: '<div class="asset-portrait-radar"><svg viewBox="0 0 320 210"><polygon points="160,40 210,130 100,130"/></svg></div>',
    score: 86,
    dimensions: ['系统配置', '运行情况', '安全防护', '口令强度', '自主可控', '漏洞风险'].map((label, index) => [label, 92 - index]),
    rows,
    alerts,
    exposure: { ports: 3, reachable: 2, peripherals: 0, protocols: 3 }
  };
  const host = win.document.querySelector('#host');
  const api = win.PortraitAssetOverview;
  host.innerHTML = api.render(options);
  api.bind(host);
  const $ = selector => host.querySelector(selector);
  const $$ = selector => Array.from(host.querySelectorAll(selector));
  const click = selector => { const control = $(selector); assert.ok(control, 'Control exists: ' + selector); control.click(); };
  const submitCustom = () => $('[data-pao-custom-form]').dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));

  eq($('.pao-alert-total strong').textContent, '7', 'The week is anchored at the latest record rather than the host clock');
  eq($$('.pao-latest-alerts li').length, 5, 'Five latest matching alerts are displayed');
  eq($$('.pao-latest-alerts time').map(node => node.textContent), alerts.slice(15).reverse().map(alert => alert.lastOccurredAt), 'Latest alerts sort by their recorded latest time');
  eq($$('.pao-alert-statuses strong').map(node => Number(node.textContent)), [2, 3, 2], 'All three status totals derive from the selected records');
  eq($('.pao-radar-score strong').textContent, '86', 'The supplied aggregate score is preserved');
  eq($$('.pao-dimension text').map(node => node.textContent), ['92分', '91分', '90分', '89分', '88分', '87分'], 'Dimension tiles show scores with explicit units');
  eq($$('.pao-assessment-table tbody tr').map(row => row.cells[0].textContent), ['待核1', '待核2', '待核3'], 'The assessment summary prioritizes supplied rows requiring review');
  eq($$('.pao-assessment-table tbody tr').map(row => row.cells[2].textContent), ['既有分析1', '既有分析3', '既有分析4'], 'Summary analyses come directly from supplied rows');
  eq($$('.pao-assessment-table th').map(node => node.textContent), ['评估项', '风险项', '安全风险分析'], 'The summary retains its reference three-column structure');
  eq($('.pao-control-body').textContent, '', 'The asset-control body is genuinely empty');
  eq($('.pao-control-body').children.length, 0, 'The asset-control body has no placeholder cards');
  eq($('.pao-exposure-metric--peripherals strong').textContent, '0', 'Zero exposure metrics stay zero');
  eq($$('[data-asset-portrait-tab="alerts"]').length, 1, 'View-all retains the existing tab-switching hook');

  click('[data-pao-period="month"]');
  eq($('.pao-alert-total strong').textContent, '20', 'Month filtering uses only the supplied scoped alarm collection');
  eq($('.asset-portrait-panel--space').textContent, '既有网络空间图', 'Alarm filtering leaves the topology panel untouched');
  click('[data-pao-period="custom"]');
  ok(win.TableFilterPopover.isOpen($('[data-pao-custom-form]')), 'Custom dates open through the shared compact popover controller');
  $('[data-pao-custom-form]').elements.start.value = '2026-10-02';
  $('[data-pao-custom-form]').elements.end.value = '2026-10-03';
  submitCustom();
  eq($('.pao-alert-total strong').textContent, '2', 'Custom dates include both complete boundary days');
  ok($('[data-pao-custom-form]').hidden, 'Applying a custom range closes the popover');

  click('[data-pao-period="custom"]');
  $('[data-pao-custom-form]').elements.start.value = '2026-10-04';
  $('[data-pao-custom-form]').elements.end.value = '2026-10-03';
  submitCustom();
  ok(!!$('[data-pao-date-error]').textContent, 'Invalid date drafts show an inline error');
  eq($('.pao-alert-total strong').textContent, '2', 'Invalid drafts preserve the applied count');
  $('[data-pao-custom-form]').elements.start.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok($('[data-pao-custom-form]').hidden, 'Escape closes the custom date editor');
  eq(win.document.activeElement, $('[data-pao-period="custom"]'), 'Closing dates restores the trigger focus');
  click('[data-pao-period="custom"]');
  $('[data-pao-period="week"]').dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
  $('[data-pao-period="week"]').click();
  eq($('.pao-alert-total strong').textContent, '7', 'Outside dismissal preserves the intended period-button click');
  eq(JSON.stringify(alerts), originalAlerts, 'Filtering and sorting never mutate the supplied source records');

  const other = win.document.createElement('article');
  win.document.body.appendChild(other);
  other.innerHTML = api.render({
    ...options,
    assessmentMarkup: '<section class="asset-portrait-panel">既有路由器安全评估</section>',
    alerts: [],
    exposure: { ports: '未取得', reachable: '未取得', peripherals: '未取得', protocols: '未取得' }
  });
  api.bind(other);
  eq(other.querySelectorAll('.pao-radar').length, 0, 'Router assessment markup bypasses the generic radar scores');
  ok(other.querySelector('.pao-assessment-override').textContent.includes('既有路由器安全评估'), 'Router assessment markup is preserved');
  eq(other.querySelector('.pao-alert-total strong').textContent, '0', 'Zero scoped alerts remain zero');
  eq(other.querySelectorAll('.pao-no-alerts').length, 1, 'Zero alerts have a business empty state');
  eq(other.querySelectorAll('.pao-exposure-metric strong').length, 4, 'Unknown router exposure retains four explicit fields');
  ok(Array.from(other.querySelectorAll('.pao-exposure-metric strong')).every(node => node.textContent === '未取得'), 'Missing router metrics are not replaced by numeric zero');
  console.log(JSON.stringify({ checks, scope: 'Asset portrait overview module', errors: 0 }, null, 2));
} finally { win.happyDOM.abort(); }
