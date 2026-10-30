// UI integration checks use isolated browser storage and test-only response fixtures.
// They do not exercise a collection service or grant real permissions.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:8766';
let checks = 0;
const eq = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };
const fields = {
  application: ['序号','应用ID','应用名称','应用类型','架构模式','运行状态','进程状态','服务状态','服务器状态','操作'],
  process: ['序号','进程名称','可执行文件','进程状态','架构模式','架构角色','CPU占用','内存占用','端口','进程PID','运行时长','服务名','所属应用'],
  service: ['序号','服务名称','运行状态','架构模式','进程名','进程状态','所属应用','服务器状态']
};
const categories = {
  'space-mapping': ['security-overview.network-architecture','resource-management.asset-management'],
  'threat-awareness': ['security-overview.network-attack','security-overview.alarm-monitoring','situation-analysis.network-attack-trend'],
  'defense-monitoring': ['security-overview.baseline-security','security-overview.operation-security','security-overview.operation-management-security','situation-analysis.operation-security-trend'],
  'weakness-assessment': ['situation-analysis.compliance-analysis','security-management.security-check','security-management.hidden-danger-inspection','resource-management.baseline-management'],
  'attack-blocking': ['security-disposal.security-rectification','security-disposal.attack-traceback','security-disposal.attack-blocking','security-disposal.joint-defense'],
  'behavior-audit': ['security-management.security-audit','situation-analysis.operation-management-anomaly'],
  'platform-management': ['system-management.user-management','system-management.parameter-management','system-management.permission-management','system-management.platform-monitoring','system-management.platform-audit']
};
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  const errors = [], responses = [];
  try {
    const context = await browser.newContext({viewport:{width:1920,height:1080}});
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => { if (response.status() >= 400) responses.push(response.url()); });
    const enter = async id => {
      await page.locator('[data-primary-toggle="system-management"]').click();
      const link = page.locator('[data-primary-menu="system-management"] a[data-function-page="system-management.'+id+'"]');
      eq(await link.count(),1,'Actual menu entry exists for '+id);
      await link.click();
      await page.waitForURL('**/'+id+'.html');
      eq(new URL(page.url()).pathname,'/pages/system-management/'+id+'/'+id+'.html');
    };
    const monitorPanel = name => page.locator('[data-monitor-panel="'+name+'"]');
    const switchMonitor = async name => {
      await page.locator('[data-monitor-tab="'+name+'"]').click();
      eq(await page.locator('[data-monitor-tab="'+name+'"]').getAttribute('aria-selected'),'true');
      eq(await monitorPanel(name).isVisible(),true);
    };
    const permissionPanel = () => page.locator('[role="tabpanel"]:visible');
    const switchPermission = async name => {
      await page.locator('[data-permission-tab="'+name+'"]').click();
      eq(await page.locator('[data-permission-tab="'+name+'"]').getAttribute('aria-selected'),'true');
    };
    const openFilter = async (panel, index) => {
      await panel.locator('[data-tcc-filter="'+index+'"]').click();
      return page.locator('form.table-header-filter-panel:visible');
    };
    const apply = async form => form.locator('[type="submit"]').click();
    const assertNoDevelopmentCopy = async () => ok(!/原型数据|原型演示|演示数据|模拟数据|示例数据|入口已预留|后续接入/.test(await page.locator('main').innerText()));
    await page.goto(base+'/index.html');
    await enter('platform-monitoring');
    eq(await page.locator('[data-monitor-tab]').allTextContents(),['全局监视','应用监视','进程监视','服务监视','基础组件监视']);
    eq(await page.locator('[data-monitor-tab="global"]').getAttribute('aria-selected'),'true');
    eq(await monitorPanel('global').locator('.pm-summary-group').count(),4);
    eq(await monitorPanel('global').locator('.pm-summary-metric strong').allTextContents(),Array(10).fill('0'));
    eq(await monitorPanel('global').locator('.pm-matrix-server').count(),9);
    eq(await monitorPanel('global').locator('.pm-matrix-server').allTextContents(),Array(9).fill(''));
    const mainBounds=await page.locator('main').boundingBox();
    eq(Math.round(mainBounds.width),1640);
    eq(Math.round(mainBounds.x),140);
    for (const name of ['application','process','service']) {
      await switchMonitor(name);
      const panel=monitorPanel(name);
      eq(await panel.locator('th').allTextContents(),fields[name]);
      eq(await panel.locator('.pm-empty-state').isVisible(),true);
      ok((await panel.innerText()).includes('暂无数据'));
      ok((await panel.locator('.content-pagination').innerText()).includes('总共 0 条数据'));
      eq(await panel.locator('.content-pagination select').inputValue(),'20');
      eq(await panel.locator('[data-sm-prev]').isDisabled(),true);
      eq(await panel.locator('[data-sm-next]').isDisabled(),true);
    }
    await switchMonitor('process');
    eq(await monitorPanel('process').locator('.pm-table-scroll').evaluate(e=>e.scrollWidth>e.clientWidth),true);
    await switchMonitor('service');
    eq(await monitorPanel('application').locator('[data-tcc-kind="text"]').count(),2);
    eq(await monitorPanel('application').locator('[data-tcc-kind="enum"]').count(),3);
    eq(await monitorPanel('process').locator('[data-tcc-kind="text"]').count(),4);
    eq(await monitorPanel('process').locator('[data-tcc-kind="enum"]').count(),3);
    eq(await monitorPanel('process').locator('[data-tcc-sort]').count(),3);
    eq(await monitorPanel('service').locator('[data-tcc-kind="text"]').count(),2);
    eq(await monitorPanel('service').locator('[data-tcc-kind="enum"]').count(),3);
    const emptyFilter=await openFilter(monitorPanel('service'),2);
    eq(await emptyFilter.locator('[name="choices"]').count(),0);
    ok((await emptyFilter.innerText()).includes('没有可选值'));
    await page.keyboard.press('Escape');
    eq(await monitorPanel('service').locator('[data-tcc-filter="2"]').getAttribute('aria-expanded'),'false');
    await switchMonitor('components');
    const componentText=await monitorPanel('components').innerText();
    for (const text of ['数据库监视','服务总线监视','消息总线监视','Topic监视','集群节点监视','10.200.102.180','10.200.102.182:2479','10.200.102.183:2479','10.200.102.184:2479','10.200.102.180:9094','10.200.102.181:9094','10.200.102.185:9094','80.4%','12357','3012']) ok(componentText.includes(text),text);
    eq(await monitorPanel('components').locator('.pm-broker').count(),6);
    eq(await monitorPanel('components').locator('.pm-badge.is-error').count(),2);
    eq(await monitorPanel('components').locator('.pm-value-unknown').count(),3);
    eq(await monitorPanel('components').locator('.pm-utilization .is-unknown').count(),2);
    ok(!componentText.includes('-1%'));
    await assertNoDevelopmentCopy();

    await enter('permission-management');
    eq(await page.locator('[data-permission-tab]').allTextContents(),['角色权限','用户接口权限','应用接口权限']);
    eq(await page.locator('[data-permission-tab="role"]').getAttribute('aria-selected'),'true');
    ok((await page.locator('main').innerText()).includes('当前账户角色：局部系统管理A'));
    ok((await page.locator('main').innerText()).includes('只读'));
    eq(await page.locator('[data-role-id]').count(),8);
    eq(await page.locator('[data-permission-category]').count(),7);
    const accountStorageBefore=await page.evaluate(()=>localStorage.getItem(window.SystemManagementUsers.storageKey));
    await page.locator('[data-role-group="system"]').click();
    eq(await page.locator('[data-role-group="system"]').getAttribute('aria-expanded'),'false');
    eq(await page.locator('[data-role-id="system-admin"]').isVisible(),false);
    await page.locator('[data-role-group="system"]').click();
    eq(await page.locator('[data-role-id="system-admin"]').isVisible(),true);
    ok((await permissionPanel().innerText()).includes('请选择功能权限'));
    const permissionUrl=page.url(), allPageIds=[];
    for (const [category, ids] of Object.entries(categories)) {
      await page.locator('[data-permission-category="'+category+'"]').click();
      const nodes=permissionPanel().locator('input[data-page-id]');
      eq(await nodes.evaluateAll(inputs=>inputs.map(e=>e.dataset.pageId)),ids);
      eq(await nodes.evaluateAll(inputs=>inputs.every(e=>e.disabled&&e.checked)),true);
      allPageIds.push(...ids);
      eq(page.url(),permissionUrl);
    }
    eq(allPageIds.length,24);
    eq(new Set(allPageIds).size,24);
    await page.locator('[data-role-id="empty-role"]').click();
    ok((await permissionPanel().innerText()).includes('未取得'));
    eq(await permissionPanel().locator('input[type="checkbox"]').count(),0);
    await page.locator('[data-permission-category="platform-management"]').click();
    ok((await permissionPanel().innerText()).includes('未取得'));
    eq(await permissionPanel().locator('input[data-page-id]').count(),0);
    ok((await page.locator('main').innerText()).includes('当前账户角色：局部系统管理A'));
    await switchPermission('user');
    eq(await page.locator('[data-user-id]').count(),12);
    eq(await permissionPanel().locator('input[data-permission-module-check]:checked').count(),7);
    eq(await permissionPanel().locator('input[data-permission-endpoint]').count(),5);
    eq(await permissionPanel().locator('input[data-permission-endpoint]:checked').count(),0);
    eq(await permissionPanel().locator('input[type="checkbox"]').evaluateAll(nodes=>nodes.every(e=>e.disabled)),true);
    eq(await permissionPanel().locator('input[data-permission-endpoint]').evaluateAll(nodes=>nodes.map(e=>e.dataset.permissionEndpoint)),['pluginClientCall','pluginServerDestroy','pluginServerInit','pluginServerRecv','pluginServerSend']);
    const endpointPositions=await permissionPanel().locator('.permission-endpoint').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().top));
    eq(new Set(endpointPositions.slice(0,4)).size,1);
    ok(endpointPositions[4]>endpointPositions[0],'Endpoint layout is four items then one item');
    await page.locator('[data-permission-search]').fill('  SECADMIN  ');
    eq(await page.locator('[data-user-id]:visible').count(),2); // secadmin and kjchsecadmin are literal substring matches.
    await page.locator('[data-user-id="user-2"]').click();
    ok((await permissionPanel().innerText()).includes('未取得'));
    eq(await permissionPanel().locator('input[type="checkbox"]').count(),0);
    await page.locator('[data-permission-search]').fill('没有此用户');
    eq(await page.locator('[data-user-id]:visible').count(),0);
    await page.locator('[data-permission-search]').fill('');
    await page.locator('[data-user-id="user-1"]').click();
    eq(await permissionPanel().locator('input[data-permission-module-check]:checked').count(),7);
    await switchPermission('application');
    eq(await page.locator('[data-application-id]').count(),9);
    eq(await permissionPanel().locator('input[data-permission-module-check]:checked').count(),9);
    eq(await permissionPanel().locator('input[type="checkbox"]').evaluateAll(nodes=>nodes.every(e=>e.disabled)),true);
    await page.locator('[data-permission-search]').fill('DefenseMonitorPlugin');
    eq(await page.locator('[data-application-id]:visible').count(),1);
    await page.locator('[data-application-id="defense-plugin"]').click();
    ok((await permissionPanel().innerText()).includes('未取得'));
    eq(await permissionPanel().locator('input[type="checkbox"]').count(),0);
    eq(await page.evaluate(()=>localStorage.getItem(window.SystemManagementUsers.storageKey)),accountStorageBefore,'Permission browsing never writes account state');
    await assertNoDevelopmentCopy();

    // Same persisted account changes must appear in both user-facing views.
    await page.evaluate(()=>{
      const rows=window.SystemManagementUsers.list();
      rows[0].name='统一来源检查';
      rows.push({...rows[0],id:'qa-shared-user',account:'qa-shared-user',name:'共享用户检查'});
      localStorage.setItem(window.SystemManagementUsers.storageKey,JSON.stringify(rows));
    });
    await switchPermission('user');
    await page.locator('[data-permission-search]').fill('');
    await page.locator('[data-permission-refresh]').click();
    eq(await page.locator('[data-user-id]').count(),13);
    ok((await page.locator('[data-user-id="user-1"]').innerText()).includes('统一来源检查'));
    ok((await page.locator('[data-user-id="qa-shared-user"]').innerText()).includes('共享用户检查'));
    await enter('user-management');
    eq(await page.locator('[data-user-row]').count(),13);
    ok((await page.locator('[data-user-row="user-1"]').innerText()).includes('统一来源检查'));
    await enter('permission-management');
    await switchPermission('user');
    eq(await page.locator('[data-user-id]').count(),13);
    await page.evaluate(()=>localStorage.setItem(window.SystemManagementUsers.storageKey,'[]'));
    await page.locator('[data-permission-refresh]').click();
    eq(await page.locator('[data-user-id]').count(),0);
    ok((await permissionPanel().innerText()).includes('未找到匹配用户'));
    await page.evaluate(()=>localStorage.removeItem(window.SystemManagementUsers.storageKey));
    await page.reload();
    await page.setViewportSize({width:1000,height:650});
    await page.waitForFunction(()=>document.getElementById('prototype-canvas').style.transform==='scale(0.68)');
    ok(await page.locator('#prototype-viewport').evaluate(e=>e.scrollWidth>e.clientWidth&&e.scrollHeight>e.clientHeight));
    const tabsBefore=page.url();await page.locator('[data-permission-tab="role"]').press('ArrowRight');
    eq(page.url(),tabsBefore);
    eq(await page.locator('[data-permission-tab="user"]').getAttribute('aria-selected'),'true');
    await page.setViewportSize({width:1920,height:1080});
    await context.close();

    // Exercise complete scopes before paging without putting invented monitoring
    // records into production fixtures or the user's browser profile.
    const fixtureContext=await browser.newContext({viewport:{width:1920,height:1080}});
    const fixturePage=await fixtureContext.newPage();
    fixturePage.on('pageerror',e=>errors.push(e.message));
    fixturePage.on('response',r=>{if(r.status()>=400)responses.push(r.url());});
    const fixtures={
      application:Array.from({length:45},(_,i)=>({id:'qa-app-'+i,appId:'APP-'+String(i).padStart(2,'0'),name:'检查应用'+i,appType:i===44?'末页类型':i%2?'类型乙':'类型甲',architectureMode:i%3?'单机':'主备',status:i%2?'停止':'正常',processStatus:'正常',serviceStatus:'正常',serverStatus:'正常'})),
      process:Array.from({length:45},(_,i)=>({id:'qa-process-'+i,processName:'检查进程'+i,executable:'/opt/check-'+i,processStatus:'正常',architectureMode:'主备',architectureRole:'主',cpuPercent:i===44?null:i,memoryPercent:100-i,port:String(8000+i),pid:String(3000+i),uptimeSeconds:i===42?2:i===43?10:1000+i,serviceName:'检查服务'+i,applicationName:i===44?'末页应用':'应用甲'})),
      service:Array.from({length:45},(_,i)=>({id:'qa-service-'+i,serviceName:'检查服务'+i,status:i%2?'停止':'正常',architectureMode:'主备',processName:'进程'+i,processStatus:'正常',applicationName:i===44?'末页应用':'应用甲',serverStatus:'正常'}))
    };
    await fixtureContext.route('**/platform-monitoring-data.js*',async route=>{
      const response=await route.fetch();
      const body=await response.text();
      await route.fulfill({response,body:body+'\nwindow.PlatformMonitoringData=Object.freeze({...window.PlatformMonitoringData,list(view){const rows='+JSON.stringify(fixtures)+';return (rows[view]||[]).map(row=>({...row}));}});'});
    });
    await fixturePage.goto(base+'/pages/system-management/platform-monitoring/platform-monitoring.html');
    const fp=name=>fixturePage.locator('[data-monitor-panel="'+name+'"]');
    const ft=async name=>fixturePage.locator('[data-monitor-tab="'+name+'"]').click();
    const ff=async(name,index)=>{await fp(name).locator('[data-tcc-filter="'+index+'"]').click();return fixturePage.locator('form.table-header-filter-panel:visible');};
    const reset=async name=>fixturePage.locator('[data-monitor-reset="'+name+'"]').click();
    await ft('application');
    eq(await fp('application').locator('[data-monitor-row]').count(),20);
    ok((await fp('application').locator('.content-pagination').innerText()).includes('总共 45 条数据'));
    await fp('application').locator('[data-sm-next]').click();
    eq(await fp('application').locator('[data-monitor-row]').first().locator('td').first().innerText(),'21');
    await fp('application').locator('.content-pagination input').fill('999');
    await fp('application').locator('.content-pagination input').press('Enter');
    eq(await fp('application').locator('[data-monitor-row]').count(),5);
    eq(await fp('application').locator('.content-pagination [aria-current="page"]').innerText(),'3');
    let form=await ff('application',3);
    eq(await form.locator('[name="choices"][value="末页类型"]').count(),1);
    await form.locator('[name="choices"][value="末页类型"]').check();await apply(form);
    eq(await fp('application').locator('[data-monitor-row]').count(),1);
    eq(await fp('application').locator('[data-monitor-row]').first().locator('td').nth(1).innerText(),'APP-44');
    eq(await fp('application').locator('.content-pagination [aria-current="page"]').innerText(),'1');
    await ft('process');await ft('application');
    eq(await fp('application').locator('[data-monitor-row]').count(),1);
    await reset('application');
    form=await ff('application',1);await form.locator('[name="keyword"]').fill('  app-44  ');await apply(form);
    eq(await fp('application').locator('[data-monitor-row]').count(),1);
    form=await ff('application',2);await form.locator('[name="keyword"]').fill('不存在');await apply(form);
    eq(await fp('application').locator('[data-monitor-row]').count(),0);
    eq(await fp('application').locator('th').count(),10);
    eq(await fp('application').locator('.pm-empty-state').isVisible(),true);
    await reset('application');
    await fixturePage.locator('[data-monitor-filter="application"]').click();
    await fixturePage.locator('[data-monitor-filter-field="1"]').click();
    eq(await fixturePage.locator('form.table-header-filter-panel:visible [name="keyword"]').count(),1);
    await fixturePage.keyboard.press('Escape');
    await ft('process');
    eq(await fp('process').locator('[data-monitor-row]').count(),20);
    await fp('process').locator('[data-tcc-sort="6"]').click();
    eq(await fp('process').locator('[data-monitor-row]').first().locator('td').nth(6).innerText(),'0%');
    await fp('process').locator('[data-tcc-sort="6"]').click();
    eq(await fp('process').locator('[data-monitor-row]').first().locator('td').nth(6).innerText(),'43%');
    await fp('process').locator('.content-pagination input').fill('3');await fp('process').locator('.content-pagination input').press('Enter');
    eq(await fp('process').locator('[data-monitor-row]').last().locator('td').nth(6).innerText(),'未取得');
    await fp('process').locator('[data-tcc-sort="10"]').click();
    eq(await fp('process').locator('[data-monitor-row]').first().locator('td').nth(10).innerText(),'2秒');
    form=await ff('process',12);await form.locator('[name="choices"][value="末页应用"]').check();await apply(form);
    eq(await fp('process').locator('[data-monitor-row]').count(),1);
    eq(await fp('process').locator('[data-monitor-row]').first().locator('td').nth(1).innerText(),'检查进程44');
    await reset('process');
    await fixturePage.locator('[data-monitor-refresh="process"]').click();
    eq(await fp('process').locator('[data-monitor-row]').count(),20);
    await fixturePage.setViewportSize({width:1000,height:650});
    await fixturePage.waitForFunction(()=>document.getElementById('prototype-canvas').style.transform==='scale(0.68)');
    eq(await fp('process').locator('.pm-table-scroll').evaluate(e=>e.scrollWidth>e.clientWidth),true);
    ok(await fixturePage.locator('#prototype-viewport').evaluate(e=>e.scrollWidth>e.clientWidth&&e.scrollHeight>e.clientHeight));
    await fixturePage.setViewportSize({width:1920,height:1080});
    await ft('service');
    form=await ff('service',6);await form.locator('[name="choices"][value="末页应用"]').check();await apply(form);
    eq(await fp('service').locator('[data-monitor-row]').count(),1);
    eq(await fp('service').locator('[data-monitor-row]').first().locator('td').nth(1).innerText(),'检查服务44');
    await reset('service');
    form=await ff('service',1);await form.locator('[name="keyword"]').fill('不存在');await apply(form);
    eq(await fp('service').locator('th').count(),8);
    eq(await fp('service').locator('.pm-empty-state').isVisible(),true);
    eq(await fp('service').locator('.content-pagination select').inputValue(),'20');
    await fixtureContext.close();
    eq(errors,[],'Runtime errors');
    eq(responses,[],'HTTP failures');
    console.log(JSON.stringify({checks,errors,responses,scope:'Platform monitoring and read-only permissions, shared users and real menu navigation'}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
