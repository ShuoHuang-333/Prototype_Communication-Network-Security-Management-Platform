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
const win = new Window({url:'https://offline-runtime.test/?site=ningde',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
const errors=[];
win.addEventListener('error',event => errors.push(String(event.error || event.message)));
win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link\b[^>]*>/g,''));
await win.happyDOM.whenAsyncComplete();
for (const match of html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)) win.eval(fs.readFileSync(path.resolve(root,path.dirname(page),match[1]),'utf8'));
win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
const $=selector=>win.document.querySelector(selector), $$=selector=>Array.from(win.document.querySelectorAll(selector));
let checks=0;
const check=(condition,message)=>{checks++;assert.ok(condition,message);};
const eq=(actual,expected,message)=>{checks++;assert.deepEqual(actual,expected,message);};
function change(selector,value,event='change'){const node=$(selector);node.value=value;node.dispatchEvent(new win.Event(event,{bubbles:true}));}
const text=selector=>$(selector).textContent;
const type=value=>change('[data-operation-type]',value);
function close(){if(!$('[data-operation-modal]').hidden)$('[data-operation-close="button"]').click();}
function detail(){ $('[data-operation-rows] .operation-actions button').click(); }
function refresh(){win.dispatchEvent(new win.Event('operation-runtime-updated'));}
const snapshot=win.OperationRuntimeSnapshot;
const original=JSON.stringify(snapshot);
const inventory=win.SecurityMonitoringDemo.inventory;
const initialAssetCount=inventory.getSiteAssets(inventory.sites.find(s=>s.id==='ningde')).length;
const assetOf=t=>inventory.getSiteAssets(inventory.sites.find(s=>s.id==='ningde')).find(a=>a.type===t);
try {
  eq($$('[data-operation-asset]').length,20,'asset page defaults to 20');
  check(text('[data-operation-head]').includes('运行摘要'),'mixed list uses compact summary');
  $('[data-operation-pagination="list"] [data-page-step="1"]').click();
  eq($$('[data-operation-asset]').length,initialAssetCount-20,'second asset page has remaining inventory');
  change('[data-operation-pagination="list"] [data-page-jump]','999');
  eq(text('[data-operation-pagination="list"] .operation-current-page'),'2','jump clamps to last page');
  change('[data-operation-search]','不存在的资产','input');
  eq($$('[data-operation-asset]').length,0,'empty filter is retained');
  eq(text('[data-operation-pagination="list"] .operation-current-page'),'1','filter resets page');
  $('[data-operation-reset]').click();
  eq($$('[data-operation-asset]').length,20,'reset returns full first page');
  change('[data-operation-pagination="list"] [data-page-size]','50');
  eq($$('[data-operation-asset]').length,initialAssetCount,'size selection applies');
  change('[data-operation-pagination="list"] [data-page-size]','20');
  type('网管服务器');
  const hostHead=text('[data-operation-head]').replace('网管服务器','');
  check(hostHead.includes('CPU使用率') && hostHead.includes('物理内存使用率'),'host dedicated columns');
  type('网管终端'); eq(text('[data-operation-head]'),hostHead,'server and terminal have equivalent columns');
  type('纵向加密装置');
  check(text('[data-operation-head]').includes('隧道协商') && !text('[data-operation-head]').includes('CPU使用率'),'encryption has dedicated columns');
  const encryptionHead=text('[data-operation-head]');
  change('[data-operation-search]','不存在的纵密','input');eq(text('[data-operation-head]'),encryptionHead,'empty results retain type-specific headers');
  change('[data-operation-search]','','input');
  detail();
  eq($('[data-runtime-model]').dataset.runtimeModel,'51','encryption first shows application');
  for(const n of [51,71,72,73,74,75,104])check($(`[data-runtime-model="${n}"]`),'encryption runtime table '+n);
  for(const n of [4,5,8,21,22,24,26,29,30,31])check(!$(`[data-runtime-model="${n}"]`),'no invented encryption component '+n);
  for(const label of ['纵密应用','加密隧道','策略匹配','业务明密文','管理通信'])check(text('[data-operation-detail-nav]').includes(label),'business navigation '+label);
  $('[data-operation-detail-group="tunnel"]').click();
  eq($$('[data-runtime-model]').map(n=>n.dataset.runtimeModel),['72','72'],'tunnel group preserves both objects');
  check(text('[data-operation-detail-content]').includes('加密报文字节数'),'tunnel bytes remain available');
  win.document.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  check($('[data-operation-modal]').hidden,'Escape closes modal');
  check(!$('.page-content').inert,'closing restores background');
  for (const t of ['网关网元','运维审计设备','日志审计设备','安全数据采集设备','安全防护设备']) {
    if (!$$('[data-operation-type] option').some(option=>option.value===t)) continue;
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
  change('[data-site-select]',inventory.sites.find(site=>inventory.getSiteAssets(site).some(a=>a.type==='路由器')).id);
  type('路由器'); $('[data-operation-interfaces]').click();
  check(!text('.operation-interface-table thead').includes('丢包率'),'router does not inherit switch four rates');
  check(text('.operation-interface-table thead').includes('接收丢包数'),'router retains interface counters'); close();
  change('[data-site-select]','ningde');
  // Explicit snapshot edge cases: data absence, invalid values, unsupported, history and multiple owners.
  const encryption=assetOf('纵向加密装置'), host=assetOf('网管服务器'), gateway=assetOf('网关网元'), sw=assetOf('交换机');
  let rec=snapshot.records[encryption.id];
  rec.unsupported=['tunnel.encryptErrors'];refresh();type('纵向加密装置');
  check(text('[data-operation-rows]').includes('暂无当前计数'),'unsupported tunnel errors remain unavailable in summary');
  rec.unsupported=['traffic.plain']; refresh(); type('纵向加密装置'); detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'不支持','unsupported remains distinct in full detail');
  change('[data-operation-detail-state]','unsupported');
  check($$('[data-runtime-field]').every(n=>n.dataset.runtimeField==='74.PLAINTEXT_DATA_VOLUME'),'unsupported filter'); close();
  delete rec.unsupported;
  rec.metrics['traffic.plain'].value=null;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'暂无数据','explicit null cannot fall back to invented runtime');close();
  rec.metrics['traffic.plain'].value=0;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'0','zero remains valid');close();
  rec.metrics['traffic.plain'].value=0.5;refresh();detail();
  eq($('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"] dd').textContent,'暂无数据','fractional INT rejected');close();
  rec.metrics['traffic.plain']=[{value:10,objectId:'APP-A',objectName:'应用 A',collectedAt:'2026-10-01T00:00:00+08:00'},{value:20,objectId:'APP-B',objectName:'应用 B',collectedAt:'2026-10-01T00:00:00+08:00'}];
  rec.runtime[74]=rec.metrics['traffic.plain'].map(r=>({...r,values:{APP_ID:r.objectId,PLAINTEXT_DATA_VOLUME:r.value}}));
  refresh();
  check($('[data-operation-asset="'+encryption.id+'"] [data-operation-metric="traffic.plain"]').textContent.includes('个对象'),'multiple applications are not summed');
  detail();eq($$('[data-runtime-field="74.PLAINTEXT_DATA_VOLUME"]').map(n=>n.querySelector('dd').textContent),['10','20'],'multiple application detail stays independent');close();
  rec=snapshot.records[host.id];rec.metrics['hardware.cpu'].expiresAt='2020-01-01T00:00:00+08:00';refresh();type('网管服务器');
  check($('[data-operation-metric="hardware.cpu"]').textContent.includes('历史值'),'expired reading is labelled history');
  delete snapshot.records[gateway.id];refresh();type('网关网元');detail();
  check(text('[data-operation-detail-content]').includes('暂无数据'),'gateway with no snapshot has no readings');
  check(text('[data-operation-detail-overview]').includes('未知'),'gateway with no snapshot online unknown');close();
  snapshot.records[gateway.id]={runtime:{2:[{objectId:'BOARD-9',objectName:'已关联硬件 9',collectedAt:'2026-10-01T00:00:00+08:00',values:{HARDWARE_ID:'BOARD-9',TOTAL_CPU_RATE:17.25}}]}};
  refresh();detail();
  eq($('[data-runtime-field="2.TOTAL_CPU_RATE"] dd').textContent,'17.25 %','explicit gateway hardware evidence can expand inherited fields');
  check(!$('[data-runtime-model="4"]'),'one hardware object cannot invent CPU components');close();
  const switchRec=snapshot.records[sw.id];
  switchRec.metrics['interface.link'][0].value=3;refresh();type('交换机');
  check($('[data-operation-asset="'+sw.id+'"] .operation-status').textContent==='在线','interface DOWN does not imply asset offline');
  $('[data-operation-interfaces]').click();change('[data-operation-interface-state]','down');eq($$('.operation-interface-row').length,1,'DOWN filter');close();
  // Restore fixtures and check every region/type combination renders and remains scoped.
  win.OperationRuntimeSnapshot=JSON.parse(original);refresh();
  const siteCount=inventory.sites.length; let assetCount=0;
  for(const site of inventory.sites){
    change('[data-site-select]',site.id);const assets=inventory.getSiteAssets(site);assetCount+=assets.length;
    for(const t of new Set(assets.map(a=>a.type))){
      type(t);check($$('[data-operation-asset]').length>0,site.id+' '+t+' rows');detail();
      check($$('[data-runtime-model]').length>0,site.id+' '+t+' details');
      if (['网关网元','运维审计设备','日志审计设备','安全数据采集设备','安全防护设备'].includes(t)) eq($$('[data-runtime-model]').map(n=>n.dataset.runtimeModel),['104'],site.id+' '+t+' only evidenced asset state');
      close();
    }
  }
  eq(errors,[],'no runtime exceptions');
  console.log(JSON.stringify({passed:checks,sites:siteCount,assets:assetCount,verification:'offline DOM only'},null,2));
} finally { await win.happyDOM.close(); }
