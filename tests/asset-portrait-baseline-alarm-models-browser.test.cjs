// Acceptance for binary baseline outcomes and gateway transmission/security scopes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url=(process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766')+'/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
const fields=['','序号','开始时间','最新时间','告警名称','告警类型','描述','告警等级','发起资产','受影响资产','上报设备','采集设备','区域','安全区','处置状态','操作'];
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
    const rows=model==='transmission'?PortraitGatewayData.get(asset).alarms.map(row=>({...row,severity:row.sourceSeverity})):PlatformProvinceAlarms.list({assetId:id,siteId:'ningde'});
    const end=rows.map(row=>(row.lastOccurredAt||row.occurredAt).slice(0,10)).sort().at(-1);
    const start=end?new Date(Date.parse(end+'T12:00:00Z')-6*86400000).toISOString().slice(0,10):'';
    const current=rows.filter(row=>!end || row.occurredAt.slice(0,10)>=start && row.occurredAt.slice(0,10)<=end);
    return {ids:rows.map(row=>row.id).sort(),current:current.length,categoryLabels:[...new Set(current.map(row=>row.categoryLabel))].sort(),statuses:['未确认','处置中','处置完成'].map(status=>current.filter(row=>row.status===status).length)};
   },{id:gateway.id,model});}
   async function validate(model){
    const data=await expected(model);
    eq(await content.locator('[data-gateway-alarm-model]').getAttribute('data-gateway-alarm-model'),model,width+': selected alarm model');
    eq(await content.locator('.unified-alarm-table th').allTextContents().then(values=>values.map(value=>value.trim())),fields,width+': fixed model field order');
    eq((await content.locator('[data-portrait-alert-row]').evaluateAll(rows=>rows.map(row=>row.dataset.portraitAlertRow))).sort(),data.ids,width+': records match only the selected scoped source');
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
   await content.locator('[data-unified-header-filter="severity"]').click();
   const nativeLevels=await content.locator('[name="choices"]').evaluateAll(nodes=>nodes.map(node=>node.value));
   ok(nativeLevels.includes('主要告警') && !nativeLevels.includes('重要'),width+': native severity filter uses native values');
   await content.locator('[data-unified-filter-close]').click();
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/网关网元传输告警标签.png')});
   await content.locator('[data-unified-select-page]').check();
   await content.locator('[data-gateway-alarm-tab="security"]').click();const security=await validate('security');
   ok(security.ids.every(id=>!native.ids.includes(id)),width+': security and transmission records do not overlap');
   eq(await content.locator('[data-unified-select]:checked').count(),0,width+': selection cannot cross models');
   eq(await content.locator('.pc-trend .pc-chart-legend span').allTextContents(),['紧急','重要','一般','告知'],width+': security uses the common four levels');
   await content.locator('[data-unified-refresh]').click();await validate('security');
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/网关网元安全告警标签.png')});
   await content.locator('[data-gateway-alarm-tab="security"]').press('ArrowLeft');await validate('transmission');
   // Confirming a transmission alarm must not cause the summary to fetch security records.
   const confirmation=content.locator('[data-unified-alert-action="confirm"]:enabled').first();
   await confirmation.click();await modal.locator('[data-action-submit]').click();await validate('transmission');
   await content.locator('[data-gateway-alarm-tab="security"]').click();const after=await validate('security');eq(after.ids,security.ids,width+': native confirmation preserves security records');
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
    if(width===1920 && asset.type==='网关网元')await page.screenshot({path:path.join(__dirname,'../outputs/资产画像基线核查结果.png')});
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
