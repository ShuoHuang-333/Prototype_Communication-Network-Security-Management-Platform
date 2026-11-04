// Requirement-based acceptance: configured support scope, reference fields and collector dispatch.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};const ok=(a,m)=>{assert.ok(a,m);checks++;};
const base=process.env.BASELINE_BASE_URL||'http://127.0.0.1:8766';
const fields=['序号','检查项名称','检查项类型','核查项状态','核查项简述','检查点结果','修复建议','检测方法'];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
for(const width of [1920,807]){
const context=await browser.newContext({viewport:{width,height:width===1920?1080:808}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(base+'/pages/security-overview/baseline-security/baseline-security-monitoring.html');await page.waitForSelector('[data-baseline-open]');
eq(await page.locator('.monitor-breadcrumb').count(),0,'breadcrumb removed');
const scope=await page.evaluate(()=>{
const assets=PlatformSiteInventory.sites.flatMap(site=>PlatformSiteInventory.getSiteAssets(site)),core=PlatformBaselineChecks,eligible=assets.filter(asset=>core.supportFor(asset).supported);
return {total:eligible.length,types:eligible.map(asset=>asset.type),switches:assets.filter(a=>a.type==='交换机').length,eligibleSwitches:eligible.filter(a=>a.type==='交换机').length,db:core.checkAsset({id:'db-test',type:'服务器',role:'database'},0),router:core.checkAsset({id:'r-test',type:'路由器'},0),badSwitch:core.supportFor({id:'bad-switch',type:'交换机',vendor:'华为',model:'S0000'}),audit:core.supportFor({id:'audit',type:'服务器',templateId:'database-audit-server'})};});
eq(scope.total,96,'configured eligible asset count');ok(!scope.types.includes('路由器')&&!scope.types.includes('网关网元'),'unsupported types excluded');ok(scope.eligibleSwitches>0&&scope.eligibleSwitches<scope.switches,'switch support is partial');eq(scope.db.items.length,0,'DB server gets no verdict');eq(scope.router.rate,null,'router has no compliance denominator');eq(scope.badSwitch.supported,false,'nonallowlisted model excluded');eq(scope.audit.supported,true,'DB audit server remains host');
ok((await page.locator('[data-overview-checked]').innerText()).includes('96'),'overview denominator uses supported scope');
eq(await page.locator('[data-baseline-object-category]').count(),4,'four supported categories');
await page.locator('[data-baseline-object-category="switch"]').click();ok((await page.locator('[data-baseline-rows]').innerText()).includes('交换机'),'scope shortcut filters asset list');await page.locator('[data-baseline-reset]').click();
await page.locator('[data-baseline-open]').first().click();const detail=page.locator('[data-baseline-detail]'),table=detail.locator('.monitor-table--baseline-items');
eq(await table.locator('th').allTextContents(),fields,'reference field order');eq(await table.locator('[data-tcc-sort]').count(),2,'name and status sort');
for(const column of [1,3]){await table.locator('[data-tcc-sort="'+column+'"]').click();eq(await table.locator('th').nth(column).getAttribute('aria-sort'),'ascending','ascending sort state');await table.locator('[data-tcc-sort="'+column+'"]').click();eq(await table.locator('th').nth(column).getAttribute('aria-sort'),'descending','descending sort state');}
await table.locator('[data-tcc-filter="4"]').click();await detail.locator('[name="keyword"]').fill('no-check-matches');await detail.getByRole('button',{name:'应用',exact:true}).click();eq(await table.locator('td[colspan]').getAttribute('colspan'),'8','eight-column empty state');ok((await detail.locator('.content-pagination').innerText()).includes('总共 0 条数据'),'empty retains pagination');await page.keyboard.press('Escape');
await page.locator('[data-baseline-tasks-open]').click();const drawer=page.locator('.baseline-task-layer'),taskDetail=page.locator('.baseline-task-detail-layer');eq(await drawer.locator('[data-baseline-task-id]').count(),3,'reference dispatch batches visible');
await drawer.locator('[data-task-state="failed"]').click();eq(await drawer.locator('[data-baseline-task-id]:visible').count(),1,'failure shortcut includes failed task');await drawer.locator('[data-task-detail]').first().click();ok((await taskDetail.innerText()).includes('二代监测装置高性能版'),'dispatch target is collector');ok((await taskDetail.innerText()).includes('超过本次下发等待时限'),'failure reason accessible');eq(await taskDetail.locator('[data-content-size]').inputValue(),'20','receipt default page size');
await taskDetail.locator('[data-tcc-filter="5"]').click();await page.keyboard.press('Escape');ok(await taskDetail.isVisible(),'Escape closes filter only');await page.keyboard.press('Escape');ok(await drawer.isVisible()&&!await taskDetail.isVisible(),'detail returns to drawer');await page.keyboard.press('Escape');ok(await page.locator('[data-baseline-tasks-open]').evaluate(el=>el===document.activeElement),'focus restored to task button');
eq(await page.evaluate(()=>PlatformBaselineTaskUI.dispatchLabel({receipts:[{status:'failed'},{status:'unrecognized'}]})),'部分下发失败','known failure remains visible with unknown acknowledgements');
// A known received batch with mixed collector acknowledgements, 25 targets and no elapsed-time inference.
await page.evaluate(()=>localStorage.setItem(PlatformBaselineTaskUI.storageKey,JSON.stringify(Array.from({length:25},(_,i)=>({id:'T-'+i,name:'任务 '+i,createdAt:'2026-11-01T08:'+String(i).padStart(2,'0')+':00+08:00',siteLabel:'福州',targetAssetIds:Array.from({length:25},(_,j)=>'A-'+j),receipts:Array.from({length:25},(_,j)=>({collectorId:'C-'+j,collectorName:'采集装置 '+j,siteLabel:'福州',targetAssetIds:['A-'+j],status:j===0?'failed':j===24?'unrecognized':'success',reason:j===0?'<script>unsafe</script>':'',dispatchedAt:'2026-11-01T08:00:00+08:00'}))})))));
await page.locator('[data-baseline-tasks-open]').click();eq(await drawer.locator('[data-baseline-task-id]:visible').count(),20,'task pagination at 20');await drawer.locator('[data-content-next]').click();eq(await drawer.locator('[data-baseline-task-id]:visible').count(),5,'second page count');eq(await drawer.locator('[data-baseline-task-id]:visible td:first-child').first().innerText(),'21','serial continues on page2');
await drawer.locator('[data-task-detail]:visible').first().click();eq(await taskDetail.locator('tbody tr:visible').count(),20,'receipt pagination at 20');ok((await taskDetail.innerText()).includes('<script>unsafe</script>'),'failure text escaped');eq(await taskDetail.locator('script').count(),0,'no inserted executable markup');await taskDetail.locator('[data-content-next]').click();eq(await taskDetail.locator('tbody tr:visible').count(),5,'receipt page2');
const bounds=await taskDetail.locator('[role="dialog"]').boundingBox(),main=await page.locator('main').boundingBox();ok(bounds.width<=main.width+1&&bounds.height<=main.height+1,'task detail bounded by content area');await page.keyboard.press('Escape');await page.keyboard.press('Escape');
await page.evaluate(()=>localStorage.setItem(PlatformBaselineTaskUI.storageKey,'[]'));await page.locator('[data-baseline-tasks-open]').click();eq(await drawer.locator('th').count(),8,'empty task header retained');ok((await drawer.innerText()).includes('当前条件下没有核查任务'),'empty task state');eq(await drawer.locator('[data-content-size]').inputValue(),'20','empty task pager retained');
await page.keyboard.press('Escape');
await page.evaluate(()=>SecurityScanTasks.start({type:'baseline',scope:'site',siteId:'fuzhou',siteLabel:'福州',totalUnits:8,unitLabel:'项'}));
await page.locator('[data-baseline-tasks-open]').click();
eq(await drawer.locator('[data-baseline-task-id] td').nth(4).innerText(),'未取得','legacy unknown target count is not zero');
eq(await drawer.locator('[data-baseline-task-id] td').nth(2).innerText(),'未取得','creation time does not imply dispatch time');
ok((await drawer.locator('[data-baseline-task-id]').innerText()).includes('回执未取得'),'elapsed task does not imply dispatch success');
eq(errors,[],'no runtime errors');await context.close();
}
console.log('baseline scope/task browser: '+checks+' checks passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
