// Acceptance for binary baseline outcomes and gateway transmission/security scopes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url=(process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766')+'/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const fields=['','序号','开始时间','最新时间','告警名称','告警类型','描述','告警等级','发起资产','受影响资产','上报设备','采集设备','区域','安全区','处置状态','操作'];
const nativeFields=['','告警级别','告警对象类型','告警设备名称','告警原因','告警类型','告警产生时间','告警消除时间','持续时长','告警描述'];
let checks=0;const errors=[];
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const ok=(value,label)=>{assert.ok(value,label);checks++;};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath});
 try{
  fs.mkdirSync(path.join(__dirname,'../outputs'),{recursive:true});
  for(const width of [1920,807]){
   const context=await browser.newContext({viewport:{width,height:width===1920?1080:808}});
   // Preserve an undecided router record as well as completed pass/fail records.
   await context.addInitScript(()=>localStorage.setItem('network-backbone-topology-business-v1',JSON.stringify({version:1,baselines:[1,2,3].map((result,index)=>({id:'binary-'+result,assetId:'backbone-router-core-a',CIID:'H94-0'+(index+1),ISCHECK:String(result),CTIME:'2026-10-27 08:00:00',PARSE:'已有人工核查记录',CHECKITEMNAME:'已有核查项',applicability:'人工核验',applicable:result!==3}))})));
   const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(url);
   await page.locator('[data-open-site-id="ningde"]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-network-graph]')?.dataset.state==='ready' && NetworkTopology.getScene()?.siteId==='ningde');
   const assets=await page.evaluate(()=>{const visible=new Set(NetworkTopology.getScene().nodes.filter(node=>!node.missing).map(node=>node.id));return PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(site=>site.id==='ningde')).filter(asset=>visible.has(asset.id)).map(asset=>({id:asset.id,type:asset.type}));});
   const gateway=assets.find(asset=>asset.type==='网关网元');
   const modal=page.locator('[data-asset-portrait-modal]'),content=modal.locator('[data-asset-portrait-content]');
   async function open(id){await page.locator('[data-topology-asset-layer] [data-device-id="'+id+'"]').press('Shift+F10');await page.locator('[data-asset-menu-action="portrait"]').click();}
   async function expected(model){return page.evaluate(({id,model})=>{
    const site=PlatformSiteInventory.sites.find(site=>site.id==='ningde'),asset=PlatformSiteInventory.getSiteAssets(site).find(asset=>asset.id===id);
    const rows=model==='transmission'?PortraitGatewayData.get(asset).alarms:PlatformProvinceAlarms.list({assetId:id,siteId:'ningde'});
    const end=rows.map(row=>(row.lastOccurredAt||row.occurredAt).slice(0,10)).sort().at(-1);
    const start=end?new Date(Date.parse(end+'T12:00:00Z')-6*86400000).toISOString().slice(0,10):'';
    const current=rows.filter(row=>!end || row.occurredAt.slice(0,10)>=start && row.occurredAt.slice(0,10)<=end);
    return {ids:rows.map(row=>row.id).sort(),current:current.length,categoryLabels:[...new Set(current.map(row=>row.categoryLabel))].sort(),statuses:model==='transmission'?[current.filter(row=>!row.clearedAt).length,current.filter(row=>!!row.clearedAt).length]:['未确认','处置中','处置完成'].map(status=>current.filter(row=>row.status===status).length)};
   },{id:gateway.id,model});}
   async function validate(model){
    const data=await expected(model);
    eq(await content.locator('[data-gateway-alarm-model]').getAttribute('data-gateway-alarm-model'),model,width+': selected alarm model');
    eq(await content.locator(model==='transmission'?'.ptga-table th':'.unified-alarm-table th').allTextContents().then(values=>values.map(value=>value.trim())),model==='transmission'?nativeFields:fields,width+': fixed model field order');
    eq((await content.locator(model==='transmission'?'[data-transmission-row]':'[data-portrait-alert-row]').evaluateAll(rows=>rows.map(row=>row.dataset.transmissionRow || row.dataset.portraitAlertRow))).sort(),data.ids,width+': records match only the selected scoped source');
    eq(Number(await content.locator('.pc-summary .pc-total strong').innerText()),data.current,width+': total follows the selected records');
    eq(await content.locator('.portrait-alarm-summary > section > header h3').allTextContents(),['告警统计','告警类型分布','告警趋势'],width+': metric titles remain unchanged');
    eq((await content.locator('.pc-distribution-body li span').allTextContents()).sort(),data.categoryLabels,width+': distribution follows the model categories');
    eq((await content.locator('.pc-statuses strong').allTextContents()).map(Number),data.statuses,width+': status metrics follow the selected source');
    eq(await content.locator('[data-content-size]').inputValue(),'20',width+': fixed default page size');
    eq(await page.locator('[role="dialog"]:visible').count(),1,width+': model switching stays within the portrait');
    ok(await content.evaluate(node=>node.scrollHeight<=node.clientHeight+2 && node.querySelector('.content-pagination').getBoundingClientRect().bottom<=node.getBoundingClientRect().bottom+1),width+': model tabs and pagination fit inside the portrait');
    return data;
   }
   await open(gateway.id);await modal.locator('[data-asset-portrait-tab="alerts"]').click();
   eq(await content.locator('[data-gateway-alarm-tab]').allTextContents(),['传输网元告警','安全告警'],width+': gateway has exactly two alarm subtabs');
   const native=await validate('transmission');
   eq(await content.locator('.pc-trend .pc-chart-legend span').allTextContents(),['紧急告警','主要告警','次要告警','提示告警','未确定告警','清除告警'],width+': native levels remain intact');
   eq(await content.locator('[data-gateway-alarm-tab="transmission"]').getAttribute('aria-selected'),'true',width+': native model is the default');
   await content.locator('[data-tcc-filter="1"]').click();
   const nativeLevels=await modal.locator('[name="choices"]').evaluateAll(nodes=>nodes.map(node=>node.value));
   ok(nativeLevels.includes('主要告警') && !nativeLevels.includes('重要'),width+': native severity filter uses native values');
   await modal.locator('[data-tcc-close]').click();
   const nativeTable=content.locator('.ptga-table');
   eq(await nativeTable.locator('[data-tcc-kind="enum"]').count(),4,width+': level, object type, cause, type use enum filters');
   eq(await nativeTable.locator('[data-tcc-kind="text"]').count(),2,width+': device and description use search');
   eq(await nativeTable.locator('[data-tcc-kind="date"]').count(),2,width+': raise and clearance use date ranges');
   await nativeTable.locator('[data-tcc-filter="9"]').click();
   let nativeEditor=modal.locator('.table-header-filter-panel');
   await nativeEditor.locator('[name="keyword"]').fill('  B2  ');await nativeEditor.getByRole('button',{name:'应用',exact:true}).click();
   eq(await content.locator('[data-transmission-row]').count(),1,width+': native description searches complete text');
   await content.locator('[data-transmission-filter]').click();
   await modal.locator('[data-tcc-field="4"]').click();
   nativeEditor=modal.locator('.table-header-filter-panel');
   eq(await nativeEditor.locator('[name="choices"]').count(),9,width+': native cause options come from all current-element alarms');
   await nativeEditor.getByLabel('B2 误码过量',{exact:true}).check();await nativeEditor.getByRole('button',{name:'应用',exact:true}).click();
   eq(await content.locator('[data-transmission-remove]').count(),2,width+': toolbar and headers share conditions');
   await content.locator('[data-content-size]').selectOption('50');await content.locator('[data-transmission-refresh]').click();
   eq(await content.locator('[data-transmission-row]').count(),1,width+': refresh retains native filters');
   eq(await content.locator('[data-content-size]').inputValue(),'50',width+': refresh retains native page size');
   await content.locator('[data-transmission-remove="9"]').click();eq(await content.locator('[data-transmission-row]').count(),1,width+': individual clear preserves cause condition');
   await content.locator('[data-transmission-reset]').click();eq(await content.locator('[data-content-size]').inputValue(),'50',width+': native reset retains selected page size');
   await content.locator('[data-content-size]').selectOption('20');await validate('transmission');
   await nativeTable.locator('[data-tcc-sort="8"]').click();
   const durationOrder=await content.locator('[data-transmission-row]').evaluateAll(rows=>rows.map(row=>row.dataset.transmissionRow));
   eq(durationOrder,await page.evaluate(id=>{const asset=PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(s=>s.id==='ningde')).find(a=>a.id===id),data=PortraitGatewayData.get(asset);return data.alarms.slice().sort((a,b)=>PortraitTransmissionAlarms.duration(a,data.source.snapshotTime)-PortraitTransmissionAlarms.duration(b,data.source.snapshotTime)).map(row=>row.id);},gateway.id),width+': duration sorts seconds rather than formatted strings');
   await content.locator('[data-transmission-reset]').click();
   await nativeTable.locator('[data-tcc-filter="7"]').click();nativeEditor=modal.locator('.table-header-filter-panel');
   await nativeEditor.locator('[name="from"]').fill('2026-09-22');await nativeEditor.locator('[name="to"]').fill('2026-09-22');await nativeEditor.getByRole('button',{name:'应用',exact:true}).click();
   eq(await content.locator('[data-transmission-row]').count(),1,width+': clearance range uses clearance, not raise or latest time');
   ok((await content.locator('[data-transmission-row]').innerText()).includes('FAN_FAIL'),width+': correct cleared alarm selected');
   await content.locator('[data-transmission-reset]').click();
   await nativeTable.locator('[data-tcc-filter="9"]').click();nativeEditor=modal.locator('.table-header-filter-panel');await nativeEditor.locator('[name="keyword"]').fill('missing-native-record');await nativeEditor.getByRole('button',{name:'应用',exact:true}).click();
   eq(await content.locator('[data-content-total]').innerText(),'总共 0 条数据',width+': native empty result keeps paginator');eq(await nativeTable.locator('th').count(),10,width+': native empty result retains all ten fields');
   await content.locator('[data-transmission-reset]').click();
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/网关网元传输告警独立模型.png')});
   await content.locator('[data-transmission-select-page]').check();
   await content.locator('[data-gateway-alarm-tab="security"]').click();const security=await validate('security');
   ok(security.ids.every(id=>!native.ids.includes(id)),width+': security and transmission records do not overlap');
   eq(await content.locator('[data-unified-select]:checked').count(),0,width+': selection cannot cross models');
   eq(await content.locator('.pc-trend .pc-chart-legend span').allTextContents(),['紧急','重要','一般','告知'],width+': security uses the common four levels');
   await content.locator('[data-unified-refresh]').click();await validate('security');
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/网关网元安全告警统一模型.png')});
   await content.locator('[data-gateway-alarm-tab="security"]').press('ArrowLeft');await validate('transmission');
   eq(await content.locator('[data-unified-alarm-view]').count(),0,width+': native model never uses the security alarm renderer');
   eq(await content.locator('[data-unified-alert-action]').count(),0,width+': native model does not expose security confirmation/disposition');
   eq(await content.locator('.ptga-table [data-tcc-sort]').count(),4,width+': only severity, two times and numeric duration can sort');
   eq(await content.locator('.ptga-table [data-tcc-filter]').count(),8,width+': native filters match field semantics');
   const originalNative=await content.locator('[data-transmission-row]').allTextContents();
   await content.locator('[data-transmission-refresh]').click();await validate('transmission');
   eq(await content.locator('[data-transmission-row]').allTextContents(),originalNative,width+': refresh preserves received fields');
   await content.locator('[data-gateway-alarm-tab="security"]').click();
   const confirmation=content.locator('[data-unified-alert-action="confirm"]:enabled').first();
   if(await confirmation.count()) {await confirmation.click();await modal.locator('[data-action-submit]').click();}
   await validate('security');
   await content.locator('[data-gateway-alarm-tab="transmission"]').click();await validate('transmission');
   eq(await content.locator('[data-transmission-row]').allTextContents(),originalNative,width+': security disposition never changes transmission records');
   await modal.locator('[data-asset-portrait-close="button"]').click();
   const types=[...new Map(assets.map(asset=>[asset.type,asset])).values()];ok(types.length>=8,width+': baseline acceptance covers the available asset families');
   for(const asset of types){
    await open(asset.id);
    eq(await modal.locator('[data-asset-portrait-tab="vulnerability"]').innerText(),'基线核查',width+': baseline title for '+asset.type);
    ok(!(await modal.locator('[data-asset-portrait-tabs]').innerText()).includes('脆弱性分析'),width+': old title removed for '+asset.type);
    await modal.locator('[data-asset-portrait-tab="vulnerability"]').click();
    eq(await content.locator('[data-portrait-baseline-check]').innerText(),'核查当前资产',width+': check action for '+asset.type);
    const results=await content.locator('.pgd-assessment-table .asset-portrait-result').allTextContents();
    ok(results.every(value=>['合格','不合格'].includes(value)),width+': binary results for '+asset.type);
    await content.locator('[data-pgd-assessment-filter="4"]').click();
    eq(await content.locator('[data-pgd-assessment-form] [name="choices"]').evaluateAll(nodes=>nodes.map(node=>node.value)),['合格','不合格'],width+': binary result filter for '+asset.type);
    await content.locator('[data-pgd-assessment-close]').click();
    if(asset.type==='网管终端') {
     eq(await content.locator('[data-asset-baseline-time]').innerText(),'核查时间：—',width+': no completed baseline time');
     await content.locator('[data-pgd-assessment-tab="vulnerability"]').click();
     eq(await content.locator('.pgd-assessment-table th').allTextContents(),['序号','漏洞编号','漏洞名称','漏洞简短描述','漏洞详细描述','危险级别','修复建议'],width+': vulnerability columns');
     eq(await content.locator('[data-pgd-size]').inputValue(),'20',width+': vulnerability pagination');
     ok((await content.locator('.pgd-assessment-table tbody').innerText()).includes('暂无漏洞扫描结果'),width+': empty before scan');
     await content.locator('[data-portrait-vulnerability-scan]').click();
     ok((await modal.locator('[data-asset-baseline-confirm-message]').innerText()).includes('漏洞扫描'),width+': scoped scan confirmation');
     await modal.locator('[data-asset-baseline-submit]').click();
     await page.waitForFunction(id=>{const task=SecurityScanTasks.latest({type:'vulnerability',scope:'asset',siteId:'ningde',assetId:id},true);return !!task && document.querySelector('[data-asset-scan-time]')?.textContent.includes('2026');},asset.id,{timeout:7000});
     eq(await content.locator('[data-pgd-assessment-tab="vulnerability"]').getAttribute('aria-pressed'),'true',width+': selected result remains after completion');
     eq(await content.locator('.pgd-assessment-table th').count(),7,width+': columns remain after completion');
     const expectedScan=await page.evaluate(id=>{const asset=PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites.find(s=>s.id==='ningde')).find(a=>a.id===id);const task=SecurityScanTasks.latest({type:'vulnerability',scope:'asset',siteId:'ningde',assetId:id},true);return PlatformBaselineChecks.scanAsset(asset,task.id).findings.map(f=>f.id);},asset.id);
     const scanIds=await content.locator('.pgd-assessment-table tbody tr').evaluateAll(rows=>rows.filter(row=>row.cells.length===7).map(row=>row.cells[1].textContent));
     eq(scanIds,expectedScan,width+': scan results come from current asset');
     await content.locator('[data-pgd-assessment-filter="4"]').click();
     eq(await content.locator('[data-pgd-assessment-form] [name="choices"]').evaluateAll(nodes=>nodes.map(node=>node.value)),['低','中','高','未取得'],width+': level filter');
     await content.locator('[data-pgd-assessment-close]').click();
     await content.locator('[data-pgd-assessment-filter="0"]').click();
     await content.locator('[data-pgd-assessment-form] [name="keyword"]').fill('not-found');
     await content.locator('[data-pgd-assessment-form]').evaluate(form=>form.requestSubmit());
     eq(await content.locator('.pgd-assessment-table tbody td[colspan]').getAttribute('colspan'),'7',width+': searched empty retains columns');
     await content.locator('[data-pgd-assessment-tab="baseline"]').click();
    }
    if(width===1920 && asset.type==='网关网元')await page.screenshot({path:path.join(__dirname,'../outputs/资产画像基线核查结果校正.png')});
    if(asset.type!=='网关网元'){
     await modal.locator('[data-asset-portrait-tab="alerts"]').click();
     eq(await content.locator('[data-gateway-alarm-tab]').count(),0,width+': ordinary asset alert flow is unchanged');
    }
    await modal.locator('[data-asset-portrait-close="button"]').click();
   }
   await page.goto(url);await page.locator('[data-open-backbone-topology]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-network-graph]')?.dataset.state==='ready' && NetworkTopology.getScene()?.siteId==='backbone');
   await open('backbone-router-core-a');
   eq(await modal.locator('[data-asset-portrait-tab="vulnerability"]').innerText(),'基线核查',width+': backbone router title is consistent');
   await modal.locator('[data-asset-portrait-tab="vulnerability"]').click();
   eq(await content.locator('[data-router-baseline-start]').innerText(),'核查当前资产',width+': router check action is consistent');
   eq(await content.locator('[data-business-table="router-baseline"] tbody tr').evaluateAll(rows=>rows.slice(0,3).map(row=>row.cells[4].textContent)),['合格','不合格','—'],width+': router review status is not a third outcome');
   await content.locator('[data-router-rule="H94-03"]').click();
   const editor=page.locator('[data-business-baseline-form]:visible');
   eq(await editor.locator('[name="ISCHECK"] option').evaluateAll(nodes=>nodes.filter(node=>node.value).map(node=>node.textContent)),['合格','不合格'],width+': router editor has only binary outcome values');
   eq(await editor.locator('[data-business-baseline-state]').inputValue(),'需人工确认',width+': pending router state stays separate');
   eq(await page.locator('[role="dialog"]:visible').count(),1,width+': router editor does not add a modal');
   await editor.locator('[name="ISCHECK"]').selectOption('1');
   eq(await editor.locator('[data-business-baseline-state]').inputValue(),'已形成结论',width+': a selected outcome updates check state');
   await editor.locator('[name="applicable"]').check();
   await page.locator('[data-business-baseline-save]:visible').click();
   eq(await content.locator('[data-business-table="router-baseline"] tbody tr').nth(2).locator('td').nth(4).innerText(),'合格',width+': router save persists the binary result');
   eq(await page.locator('[role="dialog"]:visible').count(),1,width+': router returns to its original portrait');
   await content.locator('[data-router-rule="H94-03"]').click();
   await page.locator('[data-content-inline-back]:visible').click();
   eq(await content.locator('[data-router-baseline-start]').count(),1,width+': returning from the editor restores baseline content');
   await content.locator('[data-router-rule="H94-03"]').click();
   await page.locator('[data-content-inline-back]:visible').press('Escape');
   eq(await content.locator('[data-router-baseline-start]').count(),1,width+': Escape returns without closing the portrait');
   await context.close();
  }
  eq(errors,[],'No browser runtime errors');console.log(JSON.stringify({checks,widths:[1920,807],errors},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
