// HAPPY_DOM_PATH=/path/to/happy-dom/lib/index.js node tests/gateway-portrait.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = new Window({ url: 'http://gateway-portrait.test/' });
let checks = 0;
const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const ok = (a, label) => { assert.ok(a, label); checks++; };
const load = file => win.eval(fs.readFileSync(path.join(root, file), 'utf8'));
const modulePath = 'pages/security-overview/network-architecture/';
try {
  win.document.write('<main id="prototype-canvas"><div data-asset-portrait-modal><section role="dialog"><aside data-asset-portrait-sidebar></aside><article id="host"></article></section></div></main>');
  for (const file of ['shared/site-inventory-demo.js', 'pages/security-overview/monitoring-demo.js', 'shared/baseline-checks.js', 'shared/attack-events.js', 'shared/province-alerts-demo.js', 'shared/content-layers.js', 'shared/table-filter-popover.js', 'shared/alarm-ui.js', 'shared/table-column-controls.js']) load(file);
  for (const file of ['portrait-gateway-data.js', 'portrait-gateway-overview.js', 'portrait-gateway-detail.js']) load(modulePath + file);
  const api = win.PortraitGatewayData, overview = win.PortraitGatewayOverview, detail = win.PortraitGatewayDetail;
  const device = { id: 'gateway-a', name: '当前站点 · SDH网元', type: '网关网元', domain: 'gateway', siteId: 'site-a', site: '当前站点', networkInfo: { managementIp: '10.9.8.7' }, deviceInfo: { vendor: '华为', model: '当前设备型号' } };
  const other = { ...device, id: 'gateway-b', name: '另一台网元' };
  const data = api.get(device), second = api.get(other), host = win.document.querySelector('#host');
  eq(api.isGateway({ type: '交换机', domain: 'gateway' }), false, 'Gateway domain alone does not turn switches into network elements');
  eq(api.isGateway({ type: '路由器', domain: 'gateway' }), false, 'Routers keep their own portrait');
  eq(api.isGateway({ type: '网管服务器' }), false, 'Management servers keep host behavior');
  eq(api.isGateway({ type: '网管网元' }), true, 'Both user spellings select the network-element model');
  eq(data.identity.name, device.name, 'Current identity is retained');
  eq(data.identity.ip, '10.9.8.7', 'Management IP is the current asset address');
  eq(data.identity.vendor, '华为', 'Reference vendor is not copied into current identity');
  eq(data.identity.model, '当前设备型号', 'Current model is retained');
  eq(data.identity.version, '未取得', 'Unknown current software version stays unknown');
  eq(data.identity.securityZone, '未取得', 'Security domain does not become security zone');
  const slots = data.hardware.shelves.flatMap(shelf => shelf.slots), ports = slots.flatMap(slot => slot.ports);
  eq(slots.length, 28, 'The reference has 28 slots');
  eq(slots.filter(slot => slot.type === 'EMPTY').length, 7, 'Seven reference slots are empty');
  eq(ports.length, data.hardware.stat.ports, 'Port totals agree with hardware records');
  eq(ports.filter(port => port.status === '在用').length, data.hardware.stat.used, 'Used-port total agrees with hardware records');
  eq(data.physical.links.length, 8, 'Eight physical connections are retained');
  eq(data.physical.peers.length, 6, 'Distinct peer relationships are retained despite missing names');
  eq(new Set(data.physical.links.map(link => link.peerKey)).size, 6, 'Peer count is based on relationship keys');
  ok(data.physical.links.every(link => ports.some(port => port.id === data.physical.ports.find(item => item.linkId === link.id)?.id)), 'Every physical connection has a real local fixture port');
  eq(data.physical.ports.reduce((sum, port) => sum + port.tsUsed, 0), 128, 'Used VC-4 summary agrees with the eight optical ports');
  eq(data.physical.ports.reduce((sum, port) => sum + port.tsCap, 0), 272, 'VC-4 capacity agrees with optical-port detail');
  eq(data.performance.details.length, 16, 'Each used optical port has RST/MST detail');
  eq(data.performance.trend.records.length, 96, '24 hours contain 96 fifteen-minute periods');
  for (const [index, period] of ['v15', 'v24'].entries()) {
    eq(Number(data.performance.cards.find(card => card.key === 'es')[period]), Math.max(...data.performance.details.map(row => row.es[index])), 'ES KPI equals the worst configured monitor for ' + period);
    eq(Number(data.performance.cards.find(card => card.key === 'uas')[period]), data.performance.details.reduce((sum, row) => sum + row.uas[index], 0), 'UAS KPI sums configured monitor detail for ' + period);
  }
  eq(Number(data.performance.cards.find(card => card.key === 'rx').v24), Math.min(...data.performance.points.map(point => point.rx)), 'Rx minimum agrees with optical data');
  eq(data.alarms.length, 9, 'All nine source alarms are retained');
  ok(data.alarms.every(alert => alert.assetIds.length === 1 && alert.assetIds[0] === device.id), 'Every alarm belongs only to the current asset');
  ok(second.alarms.every(alert => !data.alarms.some(first => first.id === alert.id)), 'Different elements have isolated alarm IDs');
  eq(data.alarms.find(alert => alert.sourceSeverity === '未确定告警').severity, '未取得', 'Indeterminate source level is not assigned an invented standard level');
  const provinceCount = win.PlatformProvinceAlarms.list().length;
  function show(markup, bind) { host.innerHTML = markup; win.document.querySelector('[data-asset-portrait-sidebar]').innerHTML = markup.includes('pgd-view--performance') ? detail.renderPerformanceSidebar(data) : ''; bind(host); }
  show(overview.render({ data, spaceMarkup: '<section>当前网络空间图</section>' }), overview.bind);
  eq(host.querySelector('.pgo-alert-total strong').textContent, '6', 'Default anchored week contains six alarms');
  eq(host.querySelector('.pgo-alert-table').querySelectorAll('th').length, 7, 'Overview uses the requested seven-column preview');
  ok(!/CPU|内存运行|磁盘运行|资产行为|暴露面|资产管控/.test(host.textContent + overview.renderSidebar(data)), 'Gateway overview omits generic host panels');
  host.querySelector('[data-pgo-period="month"]').click();
  eq(host.querySelector('.pgo-alert-total strong').textContent, '9', 'Month includes all nine configured alarms');
  host.querySelector('[data-pgo-period="custom"]').click();
  let form = host.querySelector('[data-pgo-custom-form]');
  form.elements.start.value = '2026-10-01'; form.elements.end.value = '2026-10-02';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  eq(host.querySelector('.pgo-alert-total strong').textContent, '0', 'Custom empty range preserves a zero total');
  eq(host.querySelectorAll('.pgo-alert-table th').length, 7, 'Empty overview retains its header');
  host.querySelector('[data-pgo-performance-period="15m"]').click();
  eq(host.querySelectorAll('.pgo-performance-value strong')[1].textContent, '3', 'Overview performance changes to 15-minute values');
  show(detail.renderModel(data), detail.bind);
  eq(host.querySelectorAll('.pgd-slot').length, 28, 'Model renders all physical slots');
  eq(host.querySelectorAll('.pgd-slot.is-empty').length, 7, 'Model renders empty slots as empty');
  host.querySelector('[data-pgd-slot="0:2"]').click();
  ok(host.querySelectorAll('[data-pgd-port]').length === 4, 'Board drilldown shows its own four ports');
  host.querySelector('[data-pgd-port="0"]').click();
  ok(host.querySelector('.pgd-port-detail').textContent.includes('OL16-3-1'), 'Port drilldown shows the selected port');
  eq(win.document.querySelectorAll('[role="dialog"]').length, 1, 'Hardware drilldown never adds a second dialog');
  show(detail.renderPhysical(data), detail.bind);
  eq(host.querySelectorAll('.pgd-physical-table tbody tr').length, 8, 'Physical table contains the current eight links');
  eq(host.querySelector('[data-pgd-size]').value, '20', 'Physical table defaults to 20 rows');
  host.querySelector('[data-pgd-link]').click();
  ok(host.querySelector('.pgd-link-detail'), 'Connection details expand inside the current view');
  form = host.querySelector('[data-pgd-search-form]'); form.elements.search.value = 'does-not-exist';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  eq(host.querySelectorAll('.pgd-physical-table th').length, 11, 'Empty physical table retains every header');
  ok(host.querySelector('.pgd-pagination').textContent.includes('总共 0 条数据'), 'Empty physical table retains pagination');
  show(detail.renderPerformance(data), detail.bind);
  eq(host.querySelectorAll('.pgd-pm-table tbody tr').length, 16, 'PM table exposes all available monitor records');
  eq(host.querySelector('[data-pgd-size]').value, '20', 'PM table defaults to 20 rows');
  win.document.querySelector('[data-pgd-granularity="15m"]').click();
  eq(host.querySelectorAll('.pgd-pm-kpi strong')[1].textContent, '3', 'PM KPIs switch to 15-minute values');
  ok(host.querySelector('.pgd-pm-table tbody tr').textContent.includes('61'), 'PM detail switches with the KPI to the same fifteen-minute interval');
  ok(!/辽阳|中兴|ZXMP|NetNumen/.test(host.textContent), 'Reference identity is absent from displayed PM content');
  const assessmentRows = [
    ['系统配置','策略配置不合规','必检项','未发现不合规策略','合格'],
    ['运行情况','设备运行异常','非必检','已核验设备发生运行故障','不合格'],
    ['运行情况','设备发生离线','必检项','设备当前处于在线状态','合格'],
    ['漏洞风险','存在安全漏洞','必检项','关联告警待核验','待核验']
  ];
  show(detail.renderAssessment(assessmentRows),detail.bind);
  eq([...new Set([...host.querySelectorAll('.asset-portrait-result')].map(node=>node.textContent))].sort(),['不合格','合格'],'Assessment outcomes are binary');
  eq(host.querySelectorAll('.asset-portrait-no-result').length,1,'Unknown evidence stays without a fabricated conclusion');
  eq(host.querySelectorAll('[data-pgd-assessment-filter]').length,5,'Every business assessment column has a filter');
  eq(host.querySelector('[data-pgd-size]').value,'20','Assessment defaults to 20 rows');
  host.querySelector('[data-pgd-assessment-filter="0"]').click();
  let assessmentForm = host.querySelector('[data-pgd-assessment-form]');
  assessmentForm.querySelectorAll('[name="choices"]').forEach(input=>{input.checked=input.value==='运行情况';});
  assessmentForm.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  eq(host.querySelectorAll('.pgd-assessment-table tbody tr').length,2,'Dimension filter selects only the supplied running rows');
  host.querySelector('[data-pgd-assessment-filter="4"]').click();
  eq([...assessmentForm.querySelectorAll('[name="choices"]')].map(input=>input.value),['合格','不合格'],'Only the two result enums are offered');
  assessmentForm.querySelectorAll('[name="choices"]').forEach(input=>{input.checked=input.value==='不合格';});
  assessmentForm.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  eq(host.querySelectorAll('.pgd-assessment-table tbody tr').length,1,'Dimension and result conditions intersect');
  host.querySelector('[data-pgd-assessment-filter="1"]').click();
  assessmentForm.elements.keyword.value='没有这条风险';
  assessmentForm.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  eq(host.querySelectorAll('.pgd-assessment-table th').length,6,'Empty filtered assessment retains its six columns');
  ok(host.querySelector('.pgd-pagination').textContent.includes('总共 0 条数据'),'Empty assessment retains zero-count pagination');
  eq(host.querySelector('[data-pgd-jump]').disabled,true,'Zero-result page jump is disabled');
  host.querySelector('[data-pgd-assessment-reset]').click();
  eq(host.querySelectorAll('.pgd-assessment-table tbody tr').length,4,'Reset restores this supplied asset scope');
  host.querySelector('[data-pgd-assessment-filter="1"]').click();
  assessmentForm.querySelector('input').dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
  eq(assessmentForm.hidden,true,'Escape closes assessment filter without creating another dialog');
  eq(win.document.querySelectorAll('[role="dialog"]').length,1,'Assessment filter preserves the single portrait dialog');
  let reasonSaves = 0;
  const alarmSource = {
    list: () => api.get(device).alarms,
    get: id => api.getAlarm(id),
    updateStatus: win.PlatformProvinceAlarms.updateStatus,
    updateReason(alert, code, note) { reasonSaves++; alert.reasonCode = code; alert.reasonNote = note; return true; }
  };
  show(win.PlatformAlarmUI.viewMarkup({ assetId: device.id, siteId: device.siteId }), node => win.PlatformAlarmUI.initViews(node, { alarmSource }));
  eq(host.querySelectorAll('.unified-alarm-table th').length, 16, 'Dedicated source retains complete fixed alarm columns');
  eq(host.querySelectorAll('[data-portrait-alert-row]').length, 9, 'Complete list uses the supplied element source');
  eq(win.PlatformProvinceAlarms.list().length, provinceCount, 'Portrait fixtures never enter province totals');
  const unconfirmed = data.alarms.find(alert => alert.status === '未确认');
  const row = Array.from(host.querySelectorAll('[data-portrait-alert-row]')).find(item => item.dataset.portraitAlertRow === unconfirmed.id);
  row.querySelector('[data-unified-alert-action="confirm"]').click();
  win.document.querySelector('[data-action-submit]').click();
  eq(api.getAlarm(unconfirmed.id).status, '处置中', 'Dedicated-source confirmation updates the intended alarm');
  eq(win.document.querySelectorAll('[role="dialog"]').length, 1, 'Alarm confirmation remains inside the existing dialog');
  const updatedRow = Array.from(host.querySelectorAll('[data-portrait-alert-row]')).find(item => item.dataset.portraitAlertRow === unconfirmed.id);
  updatedRow.querySelector('[data-unified-alert-action="detail"]').click();
  form = win.document.querySelector('[data-alarm-reason-form]'); form.elements.reasonCode.value = '1003';
  form.dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
  eq(reasonSaves, 1, 'Detail cause editor calls the scoped source');
  eq(second.alarms.find(alert => alert.code === unconfirmed.code).status, '未确认', 'Confirming one element does not change another element');
  console.log(JSON.stringify({ checks, scope: 'Gateway element data, views and scoped alarm workflows', errors: 0 }, null, 2));
} finally { win.happyDOM.abort(); }
