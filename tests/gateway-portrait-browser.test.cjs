// Live acceptance of the specialized gateway portrait and generic-asset isolation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const executablePath = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const url = (process.env.TOPOLOGY_BASE_URL || 'http://127.0.0.1:8766') + '/pages/security-overview/network-architecture/network-architecture-security-monitoring.html';
let checks = 0;
const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath });
  const errors = [];
  try {
    for (const width of [1920, 895, 860, 776, 668]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1920 ? 1080 : width === 860 ? 853 : 808 } });
      const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      await page.locator('[data-open-site-id="ningde"]').first().click();
      await page.waitForFunction(() => document.querySelector('[data-network-graph]')?.dataset.state === 'ready' && window.NetworkTopology.getScene()?.siteId === 'ningde');
      const ids = await page.evaluate(() => {
        const site = PlatformSiteInventory.sites.find(item => item.id === 'ningde');
        const assets = PlatformSiteInventory.getSiteAssets(site);
        return { gateway: assets.filter(asset => asset.type === '网关网元').map(asset => asset.id), host: assets.find(asset => asset.type === '网管终端').id };
      });
      async function open(id) {
        await page.locator('[data-topology-asset-layer] [data-device-id="' + id + '"]').press('Shift+F10');
        await page.locator('[data-asset-menu-action="portrait"]').click();
      }
      const modal = page.locator('[data-asset-portrait-modal]'), content = modal.locator('[data-asset-portrait-content]');
      await open(ids.gateway[0]);
      eq(await modal.locator('[data-asset-portrait-tabs] button').allTextContents(), ['概览', '资产模型', '安全告警', '基线核查', '物理连接', '性能分析'], width + ': six specialized tabs');
      ok(!/CPU|内存运行|磁盘运行|资产行为/.test(await modal.locator('[data-asset-portrait-sidebar]').innerText()), width + ': host resource and behavior panels removed');
      eq(await content.locator('.pgo-alert-total strong').innerText(), '6', width + ': default scoped week has six source alarms');
      eq(await content.locator('.pgo-alert-table th').count(), 7, width + ': overview preview has seven columns');
      eq(await content.locator('.pgo-alert-table [data-tcc-filter]').count(),7,width+': preview fields have filters');
      eq(await content.locator('.pgo-alert-table [data-tcc-sort]').count(),2,width+': only severity and time sort');
      eq(await content.locator('.pgo-alert-table [data-tcc-kind="enum"]').count(),4,width+': controlled alarm fields use enum filters');
      eq(await content.locator('.pgo-alert-table [data-tcc-kind="text"]').count(),2,width+': device names and descriptions use search');
      eq(await content.locator('.pgo-alert-table [data-tcc-kind="date"]').count(),1,width+': alarm time has a calendar condition');
      async function columnFilter(table,index,keyword,reset=false){
        await table.locator('[data-tcc-filter="'+index+'"]').click();
        const form=page.locator('form.table-header-filter-panel:visible').last();
        if(reset){await form.locator('[data-tcc-reset]').click();return;}
        if(await form.locator('[name="choices"]').count()){
          for(const option of await form.locator('[name="choices"]').all())await option.setChecked((await option.inputValue()).includes(keyword));
        }else await form.locator('[name="keyword"]').fill(keyword);
        await form.locator('[type="submit"]').click();
      }
      eq(await content.locator('.pgo-alert-table [data-tcc-sort="3"]').count(),0,width+': reason has no meaningless text sorting');
      await content.locator('.pgo-alert-table [data-tcc-sort="0"]').click();
      eq(await content.locator('.pgo-alert-table tbody tr').first().locator('.pgo-severity').innerText(),'提示告警',width+': ascending severity uses business rank');
      await content.locator('.pgo-alert-table [data-tcc-sort="0"]').click();
      eq(await content.locator('.pgo-alert-table tbody tr').first().locator('.pgo-severity').innerText(),'紧急告警',width+': descending severity prioritizes emergencies');
      await columnFilter(content.locator('.pgo-alert-table'),0,'紧急');
      eq(await content.locator('.pgo-alert-table tbody tr').count(),1,width+': preview severity filters records');
      await columnFilter(content.locator('.pgo-alert-table'),0,'',true);

      const overviewLayout = await content.evaluate(node => {
        const diagram=node.querySelector('.asset-portrait-panel--space'), alerts=node.querySelector('.pgo-alerts');
        const assessment=node.querySelector('.pao-assessment-scroll'), table=assessment.querySelector('table');
        const rowBottom=table.querySelector('tbody tr:last-child').getBoundingClientRect().bottom;
        const area=assessment.getBoundingClientRect(), scale=area.height/assessment.offsetHeight;
        const compactPanels=['.pgo-performance','.pgo-physical'].every(selector=>{
          const panel=node.querySelector(selector), bounds=panel.getBoundingClientRect();
          return panel.scrollHeight<=panel.clientHeight+1 && [...panel.querySelectorAll('.pgo-performance-card > div,.pgo-physical-cards > div')].every(item=>item.getBoundingClientRect().bottom<=bounds.bottom+1);
        });
        return {diagram:diagram.offsetHeight, alerts:alerts.offsetHeight, row:node.querySelector('.pgo-alert-table tbody tr').offsetHeight,
          assessmentFits:rowBottom<=area.bottom-(assessment.offsetHeight-assessment.clientHeight)*scale-8*scale+1,
          assessmentRows:table.querySelectorAll('tbody tr').length, compactPanels, overflow:node.scrollHeight-node.clientHeight};
      });
      ok(overviewLayout.diagram>=400 && overviewLayout.diagram>overviewLayout.alerts,width+': network space receives more height than the alert preview');
      ok(overviewLayout.alerts<=380 && overviewLayout.row<=46,width+': compact alert panel and rows');
      ok(overviewLayout.assessmentRows===3 && overviewLayout.assessmentFits,width+': all three assessment rows remain visible above the horizontal scrollbar');
      ok(overviewLayout.compactPanels && overviewLayout.overflow<=2,width+': compact indicators stay contained without outer scrolling');
      eq(await modal.locator('.pgo-sidebar-resources dl > div').count(), 10, width + ': all resource categories are present');
      await content.locator('[data-pgo-performance-period="15m"]').click();
      eq(await content.locator('.pgo-performance-value strong').nth(1).innerText(), '3', width + ': fifteen-minute overview value');
      await content.locator('[data-pgo-performance-period="24h"]').click();
      eq(await content.locator('.pgo-performance-value strong').nth(1).innerText(), '12', width + ': daily overview value');
      await content.locator('[data-pgo-period="month"]').click();
      eq(await content.locator('.pgo-alert-total strong').innerText(), '9', width + ': month overview value');
      await content.locator('[data-pgo-period="custom"]').click();
      await content.locator('[data-pgo-custom-form] [name="start"]').fill('2026-10-01');
      await content.locator('[data-pgo-custom-form] [name="end"]').fill('2026-10-02');
      await content.locator('[data-pgo-custom-form] button').click();
      eq(await content.locator('.pgo-alert-total strong').innerText(), '0', width + ': empty range remains empty');
      eq(await content.locator('.pgo-alert-table th').count(), 7, width + ': empty preview retains its header');
      await content.locator('[data-pgo-period="week"]').click();
      const bounds = await modal.evaluate(node => {
        const modalRect = node.querySelector('.asset-portrait-dialog').getBoundingClientRect();
        const canvas = document.querySelector('#prototype-canvas').getBoundingClientRect();
        const panes = Array.from(node.querySelectorAll('.asset-portrait-content, .pgo-alert-scroll')).map(item => ({ width: item.getBoundingClientRect().width, scroll: item.scrollWidth, client: item.clientWidth }));
        return { modal: { left: modalRect.left, right: modalRect.right }, canvas: { left: canvas.left, right: canvas.right }, panes };
      });
      ok(bounds.modal.left >= bounds.canvas.left && bounds.modal.right <= bounds.canvas.right + 1, width + ': portrait fits the design canvas');
      ok(bounds.panes[1].scroll > bounds.panes[1].client, width + ': wide preview scrolls within its container');
      if (width === 1920) {
        fs.mkdirSync(path.join(__dirname, '../outputs'), { recursive: true });
        await content.evaluate(node => { node.scrollTop = 0; });
        await page.screenshot({ path: path.join(__dirname, '../outputs/网关网元资产画像概览.png') });
      }
      await modal.locator('[data-asset-portrait-tab="model"]').click();
      const fieldLayout = await content.locator('#gateway-model-section-0').evaluate(node => {
        const fields = Array.from(node.querySelectorAll('.pgd-fields > div')).map(field => field.getBoundingClientRect().top);
        return { first:fields.slice(0,3), height:node.getBoundingClientRect().height / document.querySelector('#prototype-canvas').getBoundingClientRect().width * 1920 };
      });
      ok(fieldLayout.first.every(top => Math.abs(top - fieldLayout.first[0]) < 1), width + ': three asset fields share the same row');
      ok(fieldLayout.height < 180, width + ': basic information uses a compact card');
      if (width === 1920) await page.screenshot({ path:path.join(__dirname,'../outputs/网关网元资产模型紧凑布局.png') });
      eq(await content.locator('.pgd-slot').count(), 28, width + ': full slot structure');
      eq(await content.locator('.pgd-slot.is-empty').count(), 7, width + ': empty slot styling');
      await content.locator('[data-pgd-slot="0:2"]').click();
      eq(await content.locator('[data-pgd-port]').count(), 4, width + ': selected board ports');
      await content.locator('[data-pgd-port="0"]').click();
      ok((await content.locator('.pgd-port-detail').innerText()).includes('OL16-3-1'), width + ': selected port detail');
      eq(await page.locator('[role="dialog"]:visible').count(), 1, width + ': hardware detail uses one dialog');
      await modal.locator('[data-asset-portrait-tab="physical"]').click();
      eq(await content.locator('.pgd-physical-table tbody tr').count(), 8, width + ': connection scope');
      eq(await content.locator('.pgd-physical-table [data-tcc-sort]').count(),3,width+': only ports and speed sort');
      await columnFilter(content.locator('.pgd-physical-table'),1,'OL64');
      eq(await content.locator('.pgd-physical-table tbody tr').count(),3,width+': physical filter selects three optical ports');
      await columnFilter(content.locator('.pgd-physical-table'),1,'',true);

      eq(await content.locator('[data-pgd-size]').inputValue(), '20', width + ': physical default pagination');
      const physicalLayout = await content.evaluate(node => {
        const parent = node.getBoundingClientRect(), top = node.querySelector('.pgd-open-ports').getBoundingClientRect(), bottom = node.querySelector('.pgd-peer-panel').getBoundingClientRect();
        return { overflow:node.scrollHeight-node.clientHeight, contained:top.top >= parent.top && bottom.bottom <= parent.bottom + 1, order:top.bottom < bottom.top, peers:node.querySelectorAll('.pgd-peer-node circle').length };
      });
      ok(physicalLayout.overflow <= 2 && physicalLayout.contained && physicalLayout.order, width + ': physical table and topology fit above/below without page scrolling');
      eq(physicalLayout.peers,6,width + ': radial topology retains six peer relationships');
      ok(await modal.locator('[data-asset-portrait-sidebar] .pgd-physical-summary').isVisible(),width + ': physical statistics sit below the left identity');
      ok(await modal.locator('[data-asset-portrait-sidebar]').evaluate(node => node.scrollHeight <= node.clientHeight + 2 && node.querySelector('.pgd-physical-summary').getBoundingClientRect().bottom <= node.getBoundingClientRect().bottom + 1),width + ': physical identity and statistics fit the sidebar');
      if (width === 1920) await page.screenshot({ path:path.join(__dirname,'../outputs/网关网元物理连接上下布局.png') });
      await content.locator('[data-pgd-link]').first().click();
      ok(await content.locator('.pgd-link-detail').isVisible(), width + ': inline connection detail');
      await content.locator('[data-pgd-search-form] input').fill('no-such-connection');
      await content.locator('[data-pgd-search-form] button[type="submit"]').click();
      eq(await content.locator('.pgd-physical-table th').count(), 11, width + ': empty physical header');
      ok((await content.locator('.pgd-pagination').innerText()).includes('总共 0 条数据'), width + ': empty physical pagination');
      await modal.locator('[data-asset-portrait-tab="performance"]').click();
      const performanceLayout = await content.evaluate(node => {
        const parent = node.getBoundingClientRect(), selectors = ['.pgd-performance-hero','.pgd-optical-card','.pgd-trend-card','.pgd-events-card','.pgd-utilization-card','.pgd-performance-details'];
        const bounds = selectors.map(selector => { const r = node.querySelector(selector).getBoundingClientRect(); return {selector,left:r.left,top:r.top,right:r.right,bottom:r.bottom,height:r.height}; });
        return {overflow:node.scrollHeight-node.clientHeight,bounds,scale:document.querySelector('#prototype-canvas').getBoundingClientRect().width/1920,inside:bounds.every(r => r.top >= parent.top && r.bottom <= parent.bottom+1 && r.left >= parent.left && r.right <= parent.right+1)};
      });
      ok(performanceLayout.overflow <= 2 && performanceLayout.inside, width + ': all six performance areas fit the content region without page scrolling');
      ok(performanceLayout.bounds.every(r=>r.height/performanceLayout.scale>90),width + ': every performance area has usable height');
      ok(performanceLayout.bounds[1].left < performanceLayout.bounds[2].left && Math.abs(performanceLayout.bounds[1].top-performanceLayout.bounds[2].top)<1,width + ': power and trend charts are side by side');
      ok(await modal.locator('[data-asset-portrait-sidebar] .pgd-performance-config').isVisible(),width + ': collection configuration remains in the left sidebar');
      ok(await modal.locator('[data-asset-portrait-sidebar]').evaluate(node => node.scrollHeight <= node.clientHeight + 2 && node.querySelector('.pgd-performance-config').getBoundingClientRect().bottom <= node.getBoundingClientRect().bottom + 1),width + ': identity and collection configuration fit the sidebar');
      if (width === 1920) await page.screenshot({ path:path.join(__dirname,'../outputs/网关网元性能分析分区布局.png') });
      eq(await content.locator('.pgd-pm-table tbody tr').count(), 16, width + ': PM monitor scope');
      eq(await content.locator('.pgd-pm-table [data-tcc-sort]').count(),9,width+': monitor and numeric PM fields sort');
      eq(await content.locator('.pgd-pm-table [data-tcc-filter]').count(),4,width+': numeric PM fields do not receive keyword conditions');
      await content.locator('.pgd-pm-table [data-tcc-sort="4"]').click();
      eq((await content.locator('.pgd-pm-table tbody tr').first().locator('td').nth(4).innerText()).trim(),'9',width+': CV sorts numerically ascending');
      await content.locator('.pgd-pm-table [data-tcc-sort="4"]').click();
      eq((await content.locator('.pgd-pm-table tbody tr').first().locator('td').nth(4).innerText()).trim(),'4862',width+': CV sorts numerically descending');
      await columnFilter(content.locator('.pgd-pm-table'),1,'OL16-3-1');
      eq(await content.locator('.pgd-pm-table tbody tr').count(),2,width+': PM monitor filter narrows records before paging');
      await columnFilter(content.locator('.pgd-pm-table'),1,'',true);

      await modal.locator('[data-pgd-granularity="15m"]').click();
      eq(await content.locator('.pgd-pm-kpi strong').nth(1).innerText(), '3', width + ': PM interval switch');
      await modal.locator('[data-asset-portrait-tab="vulnerability"]').click();
      eq(await content.locator('.asset-portrait-radar__score').count(), 6, width + ': six explicit radar values');
      eq(await content.locator('.asset-portrait-radar__node title').count(), 6, width + ': six point tooltips');
      eq(await content.locator('[data-pgd-assessment-filter]').count(),5,width + ': assessment columns expose filtering controls');
      await content.locator('[data-pgd-assessment-filter="0"]').click();
      const assessmentForm = content.locator('[data-pgd-assessment-form]');
      for (const checkbox of await assessmentForm.locator('[name="choices"]').all()) await checkbox.uncheck();
      await assessmentForm.locator('[name="choices"][value="运行情况"]').check();
      await assessmentForm.locator('button[type="submit"]').click();
      eq(await content.locator('.pgd-assessment-table tbody tr').count(),2,width + ': assessment filters apply to the selected dimension');
      await content.locator('[data-pgd-assessment-filter="4"]').click();
      for (const checkbox of await assessmentForm.locator('[name="choices"]').all()) await checkbox.uncheck();
      await assessmentForm.locator('[name="choices"][value="合格"]').check();
      await assessmentForm.locator('button[type="submit"]').click();
      eq(await content.locator('.pgd-assessment-table tbody tr').count(),1,width + ': assessment filters combine across columns');
      await content.locator('[data-pgd-assessment-filter="1"]').click();
      await assessmentForm.locator('[name="keyword"]').fill('不存在的风险项');
      await assessmentForm.locator('button[type="submit"]').click();
      eq(await content.locator('.pgd-assessment-table th').count(),6,width + ': empty assessment retains its complete header');
      ok((await content.locator('.pgd-view--assessment .pgd-pagination').innerText()).includes('总共 0 条数据'),width + ': empty assessment retains zero-count pagination');
      await content.locator('[data-pgd-assessment-reset]').click();
      eq(await content.locator('.pgd-assessment-table tbody tr').count(),8,width + ': reset restores only this asset assessment rows');
      await modal.locator('[data-asset-portrait-tab="alerts"]').click();
      eq(await content.locator('.ptga-table th').allTextContents().then(values=>values.map(value=>value.trim())), ['', '告警级别', '告警对象类型', '告警设备名称', '告警原因', '告警类型', '告警产生时间', '告警消除时间', '持续时长', '告警描述'],width+': independent transmission field order');
      eq(await content.locator('[data-transmission-row]').count(),9,width+': full received transmission list');
      eq(await content.locator('[data-unified-alert-action]').count(),0,width+': no security workflow for received transmission');
      await content.locator('[data-gateway-alarm-tab="security"]').click();
      eq(await content.locator('.unified-alarm-table th').allTextContents().then(values => values.map(value => value.trim())), ['', '序号', '开始时间', '最新时间', '告警名称', '告警类型', '描述', '告警等级', '发起资产', '受影响资产', '上报设备', '采集设备', '区域', '安全区', '处置状态', '操作'], width + ': complete alarm fixed fields');
      eq(await content.locator('[data-portrait-alert-row]').count(), await page.evaluate(id=>PlatformProvinceAlarms.list({assetId:id,siteId:'ningde'}).length,ids.gateway[0]), width + ': security list matches current asset model');
      eq(await content.locator('.unified-alarm-result-count').isVisible(), false, width + ': removed result-count text');
      eq(await content.locator('.unified-alarm-sort-note').isVisible(), false, width + ': removed ordering text');
      const confirmButton = content.locator('[data-unified-alert-action="confirm"]:enabled').first();
      const alarmId = await confirmButton.getAttribute('data-alert-id');
      await confirmButton.click();
      await modal.locator('[data-action-submit]').click();
      eq(await page.locator('[role="dialog"]:visible').count(), 1, width + ': confirmation remains inline');
      if (width === 1920) {
        await content.locator('[data-portrait-alert-row="' + alarmId + '"] [data-unified-alert-action="detail"]').click();
        await modal.locator('[data-alarm-reason-form] [name="reasonCode"]').selectOption('1003');
        await modal.locator('[data-alarm-reason-form] button[type="submit"]').click();
        eq(await modal.locator('[data-alarm-reason-feedback]').innerText(), '已保存', 'Dedicated-source reason is saved through the real page adapter');
        await modal.locator('[data-alarm-detail-dispose]').click();
        await modal.locator('[data-alarm-detail-form] [name="status"]').selectOption('处置完成');
        await modal.locator('[data-alarm-detail-form] [name="note"]').fill('浏览器回归：核查完成');
        await modal.locator('[data-alarm-detail-form] button[type="submit"]').click();
        ok((await modal.locator('.alarm-process-steps').innerText()).includes('处置完成'), 'Dedicated-source disposition succeeds');
        await modal.locator('[data-content-inline-back]').click();
        await content.locator('[data-portrait-alert-row="' + alarmId + '"] [data-unified-alert-action="detail"]').click();
        eq(await modal.locator('[data-alarm-reason-form] [name="reasonCode"]').inputValue(), '1003', 'Reason persists when reopening the sourced alarm');
        eq(await modal.locator('[data-alarm-detail-dispose]').count(), 0, 'Completed sourced alarm no longer exposes disposition action');
        await modal.locator('[data-content-inline-back]').click();
      }
      await modal.locator('[data-asset-portrait-close="button"]').click();
      await open(ids.gateway[1]);
      eq(await modal.locator('[data-asset-portrait-tabs] button').allTextContents(), ['概览', '资产模型', '安全告警', '基线核查', '物理连接', '性能分析'], width + ': OTN element also uses specialized tabs');
      await modal.locator('[data-asset-portrait-close="button"]').click();
      await open(ids.host);
      ok(await modal.locator('[data-asset-portrait-tab="behavior"]').isVisible(), width + ': hosts retain asset behavior');
      ok(await modal.locator('[data-asset-portrait-tab="exposure"]').isVisible(), width + ': hosts retain exposure');
      eq(await modal.locator('[data-asset-portrait-tab="physical"]').count(), 0, width + ': host does not get a gateway connection tab');
      await context.close();
    }
    eq(errors, [], 'No browser runtime errors');
    console.log(JSON.stringify({ checks, widths: [1920, 895, 860, 776, 668], errors }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
