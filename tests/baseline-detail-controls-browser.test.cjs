// Baseline item controls operate on this asset's rules, not province-wide items.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const url=(process.env.BASELINE_BASE_URL || 'http://127.0.0.1:8766')+'/pages/security-overview/baseline-security/baseline-security-monitoring.html';
let checks=0;const errors=[];const eq=(a,b,s)=>{assert.deepEqual(a,b,s);checks++;},ok=(a,s)=>{assert.ok(a,s);checks++;};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const width of [1920,807]){
  const context=await browser.newContext({viewport:{width,height:width===1920?1080:808}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  await page.locator('[data-baseline-open]').first().waitFor();
  eq(await page.locator('[data-baseline-headers] th').nth(5).innerText(),'不合规项','renamed asset count');
  eq(await page.locator('[data-baseline-asset-id] td').nth(4).innerText(),'存在不合规','renamed aggregate state');
  if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/基线高频项影响占比.png')});
  await page.locator('[data-baseline-open]').first().click();
  const modal=page.locator('[data-baseline-detail]'),table=modal.locator('.monitor-table--baseline-items');
  const results=modal.locator('#baseline-detail-results-panel');
  const rows=()=>table.locator('tbody tr:not([hidden])').evaluateAll(nodes=>nodes.filter(row=>row.cells.length===8).map(row=>[...row.cells].map(cell=>cell.textContent)));
  const corpus=await rows();eq(corpus.length,8,'eight applicable items');
  eq(await table.locator('[data-tcc-sort]').count(),2,'item name and status support sorting');
  eq(await table.locator('[data-tcc-kind="enum"]').count(),3,'dimension, rule catalogue and result use enums');
  eq(await table.locator('[data-tcc-kind="text"]').count(),4,'four narrative fields use text search');
  eq(await modal.locator('[data-baseline-item-filter]').count(),0,'duplicate dropdown removed');
  async function open(index){await table.locator('[data-tcc-filter="'+index+'"]').click();return modal.locator('.table-header-filter-panel');}
  async function applyEnum(index,values){const form=await open(index);for(const value of values)await form.getByLabel(value,{exact:true}).check();await form.getByRole('button',{name:'应用',exact:true}).click();}
  await applyEnum(3,['不合格']);
  eq((await rows()).map(r=>r[1]),corpus.filter(r=>r[3]==='不合格').map(r=>r[1]),'enum result matches exact outcome');
  eq(await modal.locator('[data-baseline-detail-filter="fail"]').getAttribute('aria-pressed'),'true','summary metric shares result condition');
  const keyword=corpus.find(r=>r[3]==='不合格')[5];let form=await open(5);await form.locator('[name="keyword"]').fill('  '+keyword+'  ');await form.getByRole('button',{name:'应用',exact:true}).click();
  eq((await rows()).map(r=>r[1]),corpus.filter(r=>r[3]==='不合格' && r[5].includes(keyword)).map(r=>r[1]),'text search intersects result enum');
  form=await open(1);eq((await form.locator('[name="choices"]').evaluateAll(nodes=>nodes.map(n=>n.value))).sort(),corpus.map(r=>r[1]).sort(),'rule choices use full asset scope after other filters');
  const bounds=await form.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;});ok(bounds,'popover remains within viewport');
  await page.keyboard.press('Escape');eq(await modal.isVisible(),true,'Escape closes dropdown only');ok(await table.locator('[data-tcc-filter="1"]').evaluate(n=>n===document.activeElement),'Escape restores trigger focus');
  await modal.locator('[data-baseline-detail-filter="pass"]').click();eq(await rows(),[],'summary changes same result condition while preserving text search');
  eq(await table.locator('th').count(),8,'empty table preserves all fields');eq(await results.locator('[data-content-total]').innerText(),'总共 0 条数据','empty table retains pagination');
  eq(await modal.locator('[data-baseline-detail-remove]').count(),2,'both active conditions remain visible');
  await modal.locator('[data-baseline-detail-remove="5"]').click();eq((await rows()).map(r=>r[1]),corpus.filter(r=>r[3]==='合格').map(r=>r[1]),'clear one column retains result');
  form=await open(3);eq(await form.locator('[name="choices"]:checked').evaluateAll(nodes=>nodes.map(n=>n.value)),['合格'],'header restores metric-selected enum');await page.keyboard.press('Escape');
  await results.locator('[data-content-size]').selectOption('50');await modal.locator('[data-baseline-items-reset]').click();eq(await rows(),corpus,'reset restores complete asset scope');eq(await results.locator('[data-content-size]').inputValue(),'50','reset retains chosen page size');
  await applyEnum(2,[corpus[0][2]]);eq((await rows()).map(r=>r[1]),corpus.filter(r=>r[2]===corpus[0][2]).map(r=>r[1]),'dimension enum uses exact match');
  await modal.locator('[data-baseline-items-reset]').click();
  if(width===1920)await page.screenshot({path:path.join(__dirname,'../outputs/基线核查明细表头操作.png')});
  await modal.locator('[data-baseline-detail-close]').click();await page.locator('[data-baseline-open]').nth(1).click();eq(await modal.locator('[data-baseline-detail-remove]').count(),0,'another asset does not inherit prior conditions');
  eq(await page.locator('[role="dialog"]:visible').count(),1,'single detail modal');await context.close();
 }eq(errors,[],'no runtime errors');console.log(JSON.stringify({checks,widths:[1920,807],errors},null,2));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
