const assert=require('node:assert/strict');
const {chromium}=require('/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});let checks=0;const errors=[];
 const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8766/pages/security-overview/alarm-monitoring/alarm-monitoring.html');await page.locator('[data-alarm-rows] tr').first().waitFor();
  const table=page.locator('[data-alarm-table]');
  eq(await table.locator('[data-tcc-filter]').count(),13);
  eq(await table.locator('[data-tcc-kind="enum"]').count(),8);
  eq(await table.locator('[data-tcc-kind="text"]').count(),3);
  eq(await table.locator('[data-tcc-kind="date"]').count(),2);
  await table.locator('[data-tcc-sort="3"]').click();eq(await table.locator('th').nth(3).getAttribute('aria-sort'),'ascending');
  await table.locator('[data-tcc-filter="4"]').click();let form=page.locator('form.table-header-filter-panel:visible').last();
  eq(await form.locator('[name="choices"]').count()>0,true);
  const option=form.locator('[name="choices"]').first(),name=await option.inputValue();await option.check();
  await form.locator('[data-tcc-option-search]').fill('绝不会存在的告警名称');eq(await form.locator('[data-tcc-option]:visible').count(),0);
  await form.locator('[type="submit"]').click();
  const records=page.locator('[data-alarm-rows] tr:has(td:nth-child(16))');eq(await records.count()>0,true);
  for(const row of await records.all())assert.equal(await row.locator('td').nth(4).innerText(),name);checks++;
  await page.locator('[data-alarm-reset]').click();
  await table.locator('[data-tcc-filter="6"]').click();form=page.locator('form.table-header-filter-panel:visible').last();
  eq(await form.locator('[name="keyword"]').count(),1);await form.locator('[name="keyword"]').fill('不存在的描述');await form.locator('[type="submit"]').click();
  eq((await page.locator('[data-alarm-rows]').innerText()).includes('没有'),true);eq(await table.locator('th').count(),16);
  await page.locator('[data-alarm-reset]').click();
  const day=(await records.first().locator('td').nth(2).innerText()).slice(0,10);
  await table.locator('[data-tcc-filter="2"]').click();form=page.locator('form.table-header-filter-panel:visible').last();
  await form.locator('[name="from"]').fill(day);await form.locator('[name="to"]').fill(day);await form.locator('[type="submit"]').click();
  eq(await records.count()>0,true);for(const row of await records.all())assert.ok((await row.locator('td').nth(2).innerText()).startsWith(day));checks++;
  await page.locator('[data-alarm-reset]').click();
  const alarmHeaders = await table.locator('th').allTextContents();
  const alarmColumnWidths = await table.locator('col').evaluateAll(columns => columns.map(column => column.style.width));
  await page.goto('http://127.0.0.1:8766/pages/security-overview/network-attack/network-attack-monitoring.html');await page.locator('[data-attack-rows] tr').first().waitFor();
  const attackTable = page.locator('[data-attack-table]');
  const attackRows = attackTable.locator('tr:has([data-attack-select])');
  eq(await attackTable.locator('th').allTextContents(), alarmHeaders);
  eq(await attackTable.locator('col').evaluateAll(columns => columns.map(column => column.style.width)), alarmColumnWidths);
  eq(await page.locator('.attack-list-card > .monitor-filters').count(), 0);
  eq(await attackTable.locator('[data-tcc-sort]').count(), 3);
  eq(await page.locator('.attack-list-card [data-content-size]').inputValue(), '20');
  const expectedIds = await page.evaluate(() => PlatformProvinceAlarms.list({
    siteId: document.querySelector('[data-site-select]').value, categoryCode: 'network_attack'
  }).map(alarm => alarm.id));
  eq(await attackTable.locator('[data-attack-select]').evaluateAll(inputs => inputs.map(input => input.dataset.attackSelect)), expectedIds);
  eq([...new Set(await attackRows.locator('td:nth-child(6)').allTextContents())], ['网络攻击']);
  const selectPage = attackTable.locator('[data-attack-select-page]');
  await selectPage.check();
  eq(await attackRows.locator('input:checked').count(), await attackRows.count());
  eq(await page.locator('[data-attack-batch-confirm]').isEnabled(), true);
  await selectPage.uncheck();
  const detailButton = attackRows.first().getByRole('button', { name: '查看告警详情' });
  await detailButton.click();
  eq(await page.locator('[data-attack-detail]').isVisible(), true);
  eq(await page.locator('[role="dialog"]:visible').count(), 1);
  await page.keyboard.press('Escape');
  eq(await detailButton.evaluate(button => button === document.activeElement), true);

  await attackTable.locator('[data-tcc-filter="4"]').click();
  form = page.locator('form.table-header-filter-panel:visible').last();
  const attackTitle = await form.locator('[name="choices"]').first().inputValue();
  await form.locator('[name="choices"]').first().check();
  await form.locator('[type="submit"]').click();
  eq([...new Set(await attackRows.locator('td:nth-child(5)').allTextContents())], [attackTitle]);
  await attackTable.locator('[data-tcc-filter="9"]').click();
  form = page.locator('form.table-header-filter-panel:visible').last();
  await form.locator('[name="keyword"]').fill('不存在的资产');
  await form.locator('[type="submit"]').click();
  eq(await attackTable.locator('td[colspan]').getAttribute('colspan'), '16');
  eq(await page.locator('.attack-list-card [data-content-total]').innerText(), '总共 0 条数据');
  eq(await selectPage.isDisabled(), true);
  await attackTable.locator('[data-tcc-filter="9"]').click();
  await form.locator('[data-tcc-reset]').click();
  eq(await attackRows.count(), expectedIds.length);
  const siteSelect = page.locator('[data-site-select]');
  for (const site of await siteSelect.locator('option').evaluateAll(options => options.map(option => option.value))) {
    await siteSelect.selectOption(site);
    const scopedIds = await page.evaluate(siteId => PlatformProvinceAlarms.list({ siteId, categoryCode: 'network_attack' }).map(alarm => alarm.id), site);
    eq(await attackTable.locator('[data-attack-select]').evaluateAll(inputs => inputs.map(input => input.dataset.attackSelect)), scopedIds);
  }
  eq(errors,[]);
  console.log(JSON.stringify({checks,errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
