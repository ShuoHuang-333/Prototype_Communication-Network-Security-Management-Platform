// Offline DOM regression. No browser renderer or native-focus acceptance is implied.
// Run: HAPPY_DOM_PATH=/path/to/happy-dom/lib/index.js node tests/operation-security-runtime.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_PATH || 'happy-dom');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const page = 'pages/security-overview/operation-security/operation-security-monitoring.html';
const html = fs.readFileSync(path.join(root,page),'utf8');
const win = new Window({url:'https://offline-runtime.test/?region=fujian&site=ningde',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
const errors=[];
win.addEventListener('error',event => errors.push(String(event.error || event.message)));
win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link\b[^>]*>/g,''));
await win.happyDOM.whenAsyncComplete();
for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)) win.eval(fs.readFileSync(path.resolve(root,path.dirname(page),match[1].split('?')[0]),'utf8'));
win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
const $=selector=>win.document.querySelector(selector), $$=selector=>Array.from(win.document.querySelectorAll(selector));
let checks=0;
const check=(condition,message)=>{checks++;assert.ok(condition,message);};
const eq=(actual,expected,message)=>{checks++;assert.deepEqual(actual,expected,message);};
function change(selector,value,event='change'){const node=$(selector);node.value=value;node.dispatchEvent(new win.Event(event,{bubbles:true}));}
const text=selector=>$(selector).textContent;
function enumFilter(selector,values) {
  $(selector).click();
  for (const checkbox of $$('[name="choices"]')) checkbox.checked=values.includes(checkbox.value);
  $('.table-header-filter-panel').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
}
function type(value,siteId='ningde') {
  $('[data-operation-view="'+win.OperationMetricCatalog.assetViewFor(value)+'"]').click();
  $('[data-operation-reset]').click();
  enumFilter('[data-operation-head] [data-tcc-filter="1"]',[value]);
  if(siteId) enumFilter('[data-operation-head] [data-tcc-filter="2"]',[inventory.getSiteLabel(inventory.sites.find(site=>site.id===siteId))]);
}
function search(value) {
  $('[data-operation-head] [data-tcc-filter="0"]').click();
  $('.table-header-filter-panel').elements.keyword.value=value;
  $('.table-header-filter-panel').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
}
function close(){if(!$('[data-operation-modal]').hidden)$('[data-operation-close="button"]').click();}
function detail(){ $('[data-operation-rows] .operation-actions button').click(); }
function refresh(){win.dispatchEvent(new win.Event('operation-runtime-updated'));}
const snapshot=win.OperationRuntimeSnapshot;
const original=JSON.stringify(snapshot);
const inventory=win.SecurityMonitoringDemo.inventory;
const provinceAssets=inventory.sites.flatMap(site=>inventory.getSiteAssets(site));
const initialAssetCount=provinceAssets.filter(asset=>win.OperationMetricCatalog.assetViewFor(asset.type)==='host').length;
const assetOf=t=>inventory.getSiteAssets(inventory.sites.find(s=>s.id==='ningde')).find(a=>a.type===t);
try {
  eq($$('[data-operation-asset]').length,20,'asset page defaults to 20');
  check(text('[data-operation-head]').includes('CPU使用率') && text('[data-operation-head]').includes('物理内存使用率'),'entry opens host metrics directly');
  check(text('[data-operation-head]').includes('所属区域') && text('[data-operation-head]').includes('在线状态'),'metrics include region and online status');
  check($$('[data-operation-rows] [data-operation-metric]').length>0,'entry contains runtime values');
  eq(text('#operation-list-title'),'工作站/服务器','short category heading');
  eq($$('[data-operation-view="all"], [data-site-select], [data-operation-search], [data-operation-view-hint]').length,0,'redundant overview, region switch, query and subtitle are removed');
  check(text('[data-operation-kpis]').includes(provinceAssets.length+' 台'),'KPI covers all province assets');
  check(!new URL(win.location.href).searchParams.has('site'),'legacy site parameter is removed');
  check(Object.values(win.OperationMetricCatalog.tableColumns).flat().every(column=>!column.ids||column.ids.length===1),'every scalar metric has a dedicated column');
  $('[data-operation-pagination="list"] [data-page-step="1"]').click();
  eq($$('[data-operation-asset]').length,Math.min(20,initialAssetCount-20),'second asset page reads province host inventory');
  change('[data-operation-pagination="list"] [data-page-jump]','999');
  eq(text('[data-operation-pagination="list"] .operation-current-page'),String(Math.ceil(initialAssetCount/20)),'jump clamps to last page');
  search('不存在的资产');
  eq($$('[data-operation-asset]').length,0,'empty filter is retained');
  eq(text('[data-operation-pagination="list"] .operation-current-page'),'1','filter resets page');
  $('[data-operation-reset]').click();
  eq($$('[data-operation-asset]').length,20,'reset returns full first page');
  change('[data-operation-pagination="list"] [data-page-size]','50');
  eq($$('[data-operation-asset]').length,Math.min(50,initialAssetCount),'size selection applies');
  change('[data-operation-pagination="list"] [data-page-size]','20');
  type('网管服务器');
  const hostHead=text('[data-operation-head]').replace('网管服务器','');
  check(hostHead.includes('CPU使用率') && hostHead.includes('物理内存使用率'),'host dedicated columns');
  type('网管终端'); eq(text('[data-operation-head]'),hostHead,'server and terminal have equivalent columns');
  type('服务器');eq(text('[data-operation-head]'),hostHead,'ordinary servers use the same host fields');
  check($$('[data-operation-rows] [data-operation-metric="hardware.cpu"]').every(n=>!n.textContent.includes('未取得')),'server aliases reach the host snapshot');
  $('[data-operation-view="host"]').click();
  $('[data-operation-reset]').click();
  eq($$('[data-operation-asset]').length,Math.min(20,initialAssetCount),'host category unifies province servers and terminals');
  check(text('[data-operation-count]').includes(String(initialAssetCount)),'host count uses complete province scope');
  type('防火墙');
  for(const id of ['app.status','app.primary','app.cpu','app.memory']) eq($('[data-operation-metric="'+id+'"]').closest('td').querySelectorAll('[data-operation-metric]').length,1,id+' has its own cell');
  check(text('[data-operation-head]').includes('主备') && !text('[data-operation-head]').includes('主备角色'),'role column follows the source field name');
  type('IDS');
  check(text('[data-operation-head]').includes('设备CPU使用率'),'IDS uses hardware CPU with explicit device label');
  detail();check($('[data-runtime-model="51"]') && $('[data-runtime-model="2"]'),'IDS aliases reach application and hardware objects');
  check(!$('[data-runtime-field="104.ASSET_ID"]') && !$('[data-runtime-field="2.HARDWARE_ID"]'),'detail excludes identity fields from runtime cards');close();
  type('纵向加密装置');
  check(text('[data-operation-head]').includes('隧道协商') && !text('[data-operation-head]').includes('CPU使用率'),'encryption has dedicated columns');
  const encryptionHead=text('[data-operation-head]');
  search('不存在的纵密');eq(text('[data-operation-head]'),encryptionHead,'empty results retain type-specific headers');
  search('');
  detail();
  eq($('[data-runtime-model]').dataset.runtimeModel,'51','encryption first shows application');
  for(const n of [51,71,72,73,74,75,104])check($(`[data-runtime-model="${n}"]`),'encryption runtime table '+n);
  for(const n of [4,5,8,21,22,24,26,29,30,31])check(!$(`[data-runtime-model="${n}"]`),'no invented encryption component '+n);
  for(const label of ['纵密应用','加密隧道','策略匹配','业务明密文','管理通信'])check(text('[data-operation-detail-nav]').includes(label),'business navigation '+label);
  $('[data-operation-detail-group="tunnel"]').click();
  eq($$('[data-runtime-model]').map(n=>n.dataset.runtimeModel),['72','72'],'tunnel group preserves both objects');
  check(text('[data-operation-detail-content]').includes('加密报文字节数'),'tunnel bytes remain available');
  win.document.activeElement.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  check($('[data-operation-modal]').hidden,'Escape closes modal');
  check(!$('.page-content').inert,'closing restores background');
  for (const t of ['网关网元','运维审计设备','日志审计设备','安全数据采集设备','安全防护设备']) {
    if (!inventory.getSiteAssets(inventory.sites.find(s=>s.id==='ningde')).some(asset=>asset.type===t)) continue;
    type(t); detail();
    eq($$('[data-runtime-model]').map(n=>n.dataset.runtimeModel),['104'],'unmapped '+t+' only asset evidence');
    check(!text('[data-operation-detail-content]').includes('CPU'),'unmapped '+t+' no fabricated CPU'); close();
  }
  type('交换机'); $('[data-operation-interfaces]').click();
  eq($$('.operation-interface-row').length,20,'interface page defaults to 20');
  check(text('[data-operation-detail-count]').includes('48'),'all 48 interfaces are counted');
  $('[data-operation-pagination="interfaces"] [data-page-step="1"]').click();
  eq($('.operation-interface-row').dataset.operationInterface,'GE1/0/21','interface page two starts at 21');
  $('[data-operation-pagination="interfaces"] [data-page-step="1"]').click();
  eq($$('.operation-interface-row').length,8,'last interface page has 8');
  change('[data-operation-detail-search]','GE1/0/48','input');
  eq($$('.operation-interface-row').length,1,'search reaches last interface across pages');
  eq($('.operation-interface-row').dataset.operationInterface,'GE1/0/48','search preserves object identity');
  $('[data-operation-detail-reset]').click();
  eq($$('.operation-interface-row').length,20,'interface reset resets pagination');
  check(text('.operation-interface-table thead').includes('丢包率'),'switch retains four-rate fields'); close();
  type('路由器'); $('[data-operation-interfaces]').click();
  check(!text('.operation-interface-table thead').includes('丢包率'),'router does not inherit switch four rates');
  check(text('.operation-interface-table thead').includes('接收丢包数'),'router retains interface counters'); close();
  // Explicit snapshot edge cases: data absence, invalid values, unsupported, history and multiple owners.
  const encryption=assetOf('纵向加密装置'), host=assetOf('网管服务器'), gateway=assetOf('网关网元'), sw=assetOf('交换机');
  let rec=snapshot.records[encryption.id];
  rec.unsupported=['tunnel.encryptErrors'];refresh();type('纵向加密装置');
  check(text('[data-operation-rows]').includes('暂无当前计数'),'unsupported tunnel errors remain unavailable in summary');
  rec.unsupported=['traffic.plain']; refresh(); type('纵向加密装置'); detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'不支持','unsupported remains distinct in full detail');
  enumFilter('[data-operation-detail-state-button]',['不支持']);
  check($$('[data-runtime-field]').every(n=>n.dataset.runtimeField==='74.PLAINTEXT_DATA_VOLUME'),'unsupported filter'); close();
  delete rec.unsupported;
  rec.metrics['traffic.plain'].value=null;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'未取得','explicit null cannot fall back to invented runtime');close();
  rec.metrics['traffic.plain'].value=0;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'0','zero remains valid');close();
  rec.metrics['traffic.plain'].value=0.5;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'未取得','fractional INT rejected');close();
  rec.metrics['traffic.plain']=[{value:10,objectId:'APP-A',objectName:'应用 A',collectedAt:'2026-10-01T00:00:00+08:00'},{value:20,objectId:'APP-B',objectName:'应用 B',collectedAt:'2026-10-01T00:00:00+08:00'}];
  rec.runtime[74]=rec.metrics['traffic.plain'].map(r=>({...r,values:{APP_ID:r.objectId,PLAINTEXT_DATA_VOLUME:r.value}}));
  refresh();
  check($('[data-operation-asset="'+encryption.id+'"] [data-operation-metric="traffic.plain"]').textContent.includes('个应用'),'multiple applications are not summed');
  detail();eq($$('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"]').map(n=>n.querySelector('dd').textContent),['10','20'],'multiple application detail stays independent');close();
  rec=snapshot.records[host.id];rec.metrics['hardware.cpu'].expiresAt='2020-01-01T00:00:00+08:00';refresh();type('网管服务器');
  check($('[data-operation-metric="hardware.cpu"]').textContent.includes('历史值'),'expired reading is labelled history');
  delete snapshot.records[gateway.id];refresh();type('网关网元');detail();
  check(text('[data-operation-detail-content]').includes('未取得'),'gateway with no snapshot has no readings');
  check(text('[data-operation-detail-overview]').includes('未知'),'gateway with no snapshot online unknown');close();
  snapshot.records[gateway.id]={runtime:{2:[{objectId:'BOARD-9',objectName:'已关联硬件 9',collectedAt:'2026-10-01T00:00:00+08:00',values:{HARDWARE_ID:'BOARD-9',TOTAL_CPU_RATE:17.25}}]}};
  refresh();detail();
  eq($('[data-runtime-field="2.TOTAL_CPU_RATE"] dd').textContent,'17.25 %','explicit gateway hardware evidence can expand inherited fields');
  check(!$('[data-runtime-model="4"]'),'one hardware object cannot invent CPU components');close();
  const switchRec=snapshot.records[sw.id];
  switchRec.metrics['interface.link'][0].value=3;refresh();type('交换机');
  check($('[data-operation-asset="'+sw.id+'"] .operation-status').textContent==='在线','interface DOWN does not imply asset offline');
  $('[data-operation-interfaces]').click();enumFilter('.operation-interface-table [data-tcc-filter="1"]',['DOWN']);eq($$('.operation-interface-row').length,1,'DOWN filter');close();
  const router=assetOf('路由器');
  delete snapshot.records[router.id].metrics['vrrp.role'];
  snapshot.records[router.id].runtime[49]=[1,2].map((role,index)=>({objectId:'VRRP-'+index,objectName:'VRRP组 '+index,collectedAt:'2026-10-01T00:00:00+08:00',values:{INTERFACE_ID:'GE1/0/'+(index+1),MASTER_STATUS:role}}));
  refresh();type('路由器');enumFilter('[data-operation-head] [data-tcc-filter="7"]',['Backup']);
  check($$('[data-operation-asset]').some(row=>row.dataset.operationAsset===router.id),'VRRP role filter matches any associated group of the asset');
  const bastion=assetOf('堡垒机');
  snapshot.records[bastion.id]={profile:'bastion',runtime:{
    51:[{objectId:'APP-SASH',objectName:'运维应用',collectedAt:'2026-10-01T00:00:00+08:00',values:{APP_ID:'APP-SASH',RUNNING_STATUS:1,APP_ERR:0}}],
    89:[{objectId:'USER-A',objectName:'运维用户',parentId:'APP-SASH',collectedAt:'2026-10-01T00:00:00+08:00',values:{USER_NAME:'operator-a',MULTI_LOGIN_STATUS:false}}]
  }};
  refresh();type('堡垒机');
  check(text('[data-operation-head]').includes('用户多点登录'),'explicit bastion profile exposes SASH fields');
  detail();check($('[data-runtime-field="89.MULTI_LOGIN_STATUS"]'),'bastion user runtime is retained');
  eq($('[data-runtime-field="89.MULTI_LOGIN_STATUS"] dd').textContent,'未见异常','false remains a valid user status');
  check(text('[data-runtime-model="89"]').includes('operator-a'),'username remains visible as context');
  check(!$('[data-runtime-field="89.USER_NAME"]'),'username is excluded from the metric grid');close();
  const monitoring=inventory.getSiteAssets(inventory.sites.find(s=>s.id==='fuzhou')).find(a=>a.type==='监测装置');
  snapshot.records[monitoring.id]={profile:'monitoring',runtime:{
    51:[{objectId:'DCD-APP',objectName:'监测应用',collectedAt:'2026-10-01T00:00:00+08:00',values:{APP_ID:'DCD-APP',RUNNING_STATUS:1,APP_ERR:0}}],
    64:[{objectId:'DCD-APP',objectName:'监测应用',collectedAt:'2026-10-01T00:00:00+08:00',values:{ASSET_REGISTER:1}}],
    66:[{objectId:'LINK-A',objectName:'注册链路',collectedAt:'2026-10-01T00:00:00+08:00',values:{REGISTER_STATUS:'5',MESSAGE_IP:'192.0.2.1'}}]
  }};
  refresh();type('监测装置','fuzhou');
  check(text('[data-operation-head]').includes('注册认证链路'),'explicit monitoring profile exposes registration');
  detail();eq($('[data-runtime-field="66.REGISTER_STATUS"] dd').textContent,'主链路正常','registration retains string enum');
  check(!$('[data-runtime-field="66.MESSAGE_IP"]'),'registration address stays out of metrics');close();
  snapshot.records[monitoring.id]={profile:'collector',runtime:{
    51:[{objectId:'ACC-APP',objectName:'采集应用',collectedAt:'2026-10-01T00:00:00+08:00',values:{APP_ID:'ACC-APP',RUNNING_STATUS:1,APP_ERR:0,CPU_USAGE_RATE:2.5,MEM_USAGE_RATE:5.5}}]
  }};
  refresh();$('[data-operation-view="collector"]').click();
  check(text('[data-operation-head]').includes('采集应用') && !text('[data-operation-head]').includes('注册认证链路'),'collector has its own homogeneous view');
  eq($$('[data-operation-asset]').length,1,'collector remains reachable after profile update');
  eq(win.OperationRuntimeModels.models[13].fields.find(f=>f.field==='LINK_NEGOTIATED_SPEED').unit,'Mbit/s','peripheral speed uses the source unit');
  // Restore fixtures and check every region/type combination renders and remains scoped.
  win.OperationRuntimeSnapshot=JSON.parse(original);refresh();
  const siteCount=inventory.sites.length; let assetCount=0;
  for(const site of inventory.sites){
    const assets=inventory.getSiteAssets(site);assetCount+=assets.length;
    for(const t of new Set(assets.map(a=>a.type))){
      type(t,site.id);check($$('[data-operation-asset]').length>0,site.id+' '+t+' rows');
      check($$('[data-operation-asset]').every(row=>row.dataset.operationAsset.startsWith(site.id+'-asset-')),site.id+' '+t+' region filter stays scoped');detail();
      check($$('[data-runtime-model]').length>0,site.id+' '+t+' details');
      if (['网关网元','运维审计设备','日志审计设备','安全数据采集设备','安全防护设备'].includes(t)) eq($$('[data-runtime-model]').map(n=>n.dataset.runtimeModel),['104'],site.id+' '+t+' only evidenced asset state');
      close();
    }
  }
  eq(errors,[],'no runtime exceptions');
  console.log(JSON.stringify({passed:checks,sites:siteCount,assets:assetCount,verification:'offline DOM only'},null,2));
} finally { await win.happyDOM.close(); }
