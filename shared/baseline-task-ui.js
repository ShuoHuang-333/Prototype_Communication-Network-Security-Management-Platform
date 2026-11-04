/* Local task reference records and read-only dispatch views. No backend dispatch is performed. */
(function () {
  'use strict';
  const key = 'communication-security-baseline-dispatch-v1';
  const esc = value => window.SecurityMonitoringDemo.escapeHtml(String(value ?? '—'));
  const layers = window.PlatformContentLayers;
  const labels = {success:'下发成功',failed:'下发失败',pending:'待下发',waiting:'等待回执',unknown:'未取得'};
  let drawer, detail, taskColumns, receiptColumns, tasks = [], active, trigger;
  const stateOf = receipt => Object.hasOwn(labels, receipt.status) ? receipt.status : 'unknown';
  const time = value => {
    const stamp = value == null || value === '' ? NaN : new Date(value).getTime();
    return Number.isFinite(stamp) ? new Date(stamp).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).replaceAll('/','-') : '未取得';
  };
  function referenceTasks() {
    const inventory = window.PlatformSiteInventory;
    const collector = inventory.reportingDevice;
    const site = inventory.sites.find(item => item.id === 'fuzhou');
    if (!collector || !site) return [];
    const targets = inventory.getSiteAssets(site).filter(asset => window.PlatformBaselineChecks.supportFor(asset).supported).map(asset => asset.id);
    return [
      {id:'BL-20261102-0800',name:'福州节点基线核查',createdAt:'2026-11-02T08:00:00+08:00',status:'success',receiptAt:'2026-11-02T08:00:03+08:00'},
      {id:'BL-20261102-0900',name:'福州节点基线核查',createdAt:'2026-11-02T09:00:00+08:00',status:'failed',reason:'超过本次下发等待时限，未收到任务接收回执。'},
      {id:'BL-20261102-0930',name:'福州节点基线核查',createdAt:'2026-11-02T09:30:00+08:00',status:'waiting'}
    ].map(item => ({id:item.id,name:item.name,source:'local-reference',siteLabel:inventory.getSiteLabel(site),targetAssetIds:targets,createdAt:item.createdAt,receipts:[{collectorId:collector.id,collectorName:collector.name,siteLabel:inventory.getSiteLabel(site),targetAssetIds:targets,status:item.status,dispatchedAt:item.createdAt,receiptAt:item.receiptAt,reason:item.reason}]}));
  }
  function readTasks() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { /* read-only fallback */ }
    const list = (Array.isArray(saved) ? saved : referenceTasks()).filter(item => item && typeof item === 'object').map(item => ({...item,receipts:Array.isArray(item.receipts)?item.receipts.filter(row=>row&&typeof row==='object'):[]}));
    const seen = new Set(list.map(item=>item.id));
    (window.SecurityScanTasks?.list({type:'baseline'},false)||[]).forEach(task => {
      if (seen.has(task.id)) return;
      list.push({id:task.id,name:task.assetName || '节点基线核查',createdAt:task.startedAt,siteLabel:task.siteLabel || '未取得',targetAssetIds:task.assetId ? [task.assetId] : undefined,receipts:Array.isArray(task.receipts)?task.receipts:[]});
    });
    return list.sort((a,b)=>(new Date(b.createdAt).getTime()||0)-(new Date(a.createdAt).getTime()||0));
  }
  const counts = task => (task.receipts || []).reduce((all,row)=>{all[stateOf(row)]++;return all;},{success:0,failed:0,pending:0,waiting:0,unknown:0});
  function dispatchLabel(task) {
    const rows = task.receipts || [], c = counts(task);
    if (c.failed) return c.failed === rows.length ? '全部下发失败' : '部分下发失败';
    if (!rows.length || c.unknown) return '回执未取得';
    if (c.waiting) return '等待回执';
    if (c.pending) return '待下发';
    return '全部下发成功';
  }
  function tag(status,text) { return '<span class="baseline-task-status baseline-task-status--'+status+'">'+esc(text || labels[status] || status)+'</span>'; }
  function targetCount(task) {return Array.isArray(task.targetAssetIds) ? new Set(task.targetAssetIds).size : null;}
  const number = value => value == null ? '未取得' : value + ' 台';
  function dispatchTime(task) {
    if (task.dispatchedAt != null && task.dispatchedAt !== '') return task.dispatchedAt;
    const times = task.receipts.map(row => row.dispatchedAt).filter(value => value != null && value !== '' && Number.isFinite(new Date(value).getTime()));
    return times.sort((a,b) => new Date(a).getTime() - new Date(b).getTime())[0];
  }
  function makeLayer(className,body) {
    const layer = document.createElement('div');layer.className=className;layer.hidden=true;layer.innerHTML=body;
    document.querySelector('main').appendChild(layer);return layer;
  }
  function closeDrawer() {taskColumns?.close(false);if(detail&&!detail.hidden)closeDetail();layers.close(drawer);}
  function closeDetail() {receiptColumns?.close(false);layers.close(detail);}
  function init() {
    if(drawer)return;
    drawer=makeLayer('content-layer content-layer--drawer baseline-task-layer','<div class="content-layer__backdrop" data-task-close></div><section class="content-drawer baseline-task-drawer" role="dialog" aria-modal="true" aria-labelledby="baseline-task-title"><header class="content-dialog__header"><div><h3 id="baseline-task-title">核查任务</h3><p>按采集装置查看任务下发情况</p></div><button type="button" class="content-dialog__close" data-task-close aria-label="关闭核查任务">×</button></header><div class="content-dialog__body baseline-task-body"><div class="baseline-task-summary" data-task-summary></div><div class="baseline-task-toolbar"><p>下发成功表示采集装置已接收任务，核查结果以执行回执为准。</p><button type="button" class="button-secondary" data-task-reset>重置</button><button type="button" class="button-secondary" data-task-refresh>刷新</button></div><div data-task-conditions class="baseline-active-conditions" hidden></div><div class="monitor-table-scroll"><table class="monitor-table baseline-task-table"><thead></thead><tbody></tbody></table></div></div></section>');
    detail=makeLayer('content-layer baseline-task-detail-layer','<div class="content-layer__backdrop" data-task-detail-close></div><section class="content-dialog baseline-task-detail" role="dialog" aria-modal="true" aria-labelledby="baseline-task-detail-title"><header class="content-dialog__header"><h3 id="baseline-task-detail-title">核查任务详情</h3><button type="button" class="content-dialog__close" data-task-detail-close aria-label="关闭任务详情">×</button></header><div class="content-dialog__body"><dl class="monitor-dl" data-task-meta></dl><div class="baseline-task-summary" data-task-detail-summary></div><div class="monitor-table-scroll"><table class="monitor-table baseline-task-table baseline-task-receipt"><thead></thead><tbody></tbody></table></div></div></section>');
    taskColumns=window.TableColumnControls.create([
      {label:'序号',controls:false},{label:'任务名称／编号',value:t=>t.name+' '+t.id,filterKind:'text'},
      {label:'下发时间',value:t=>time(dispatchTime(t)),filterKind:'date',sortable:true},
      {label:'核查范围',key:'siteLabel',filterKind:'enum'},
      {label:'目标设备数',value:targetCount,filterKind:false,sortable:true,kind:'number'},
      {label:'采集装置数',value:t=>t.receipts.length||null,filterKind:false,sortable:true,kind:'number'},
      {label:'下发情况',value:dispatchLabel,filterKind:'enum'},{label:'操作',controls:false}
    ], {defaultSort:{index:2,direction:'desc'}});
    receiptColumns=window.TableColumnControls.create([
      {label:'序号',controls:false},{label:'所属节点',key:'siteLabel',filterKind:'enum'},
      {label:'采集装置',value:r=>r.collectorName||r.collectorId||'未取得',filterKind:'enum'},
      {label:'目标设备数',value:targetCount,filterKind:false,sortable:true,kind:'number'},
      {label:'下发时间',value:r=>time(r.dispatchedAt),filterKind:'date',sortable:true},
      {label:'下发状态',value:r=>labels[stateOf(r)],filterKind:'enum'},
      {label:'失败原因／返回码',value:r=>r.reason||r.errorCode||'未返回原因',filterKind:'text'},
      {label:'回执时间',value:r=>time(r.receiptAt),filterKind:'date',sortable:true}
    ]);
    drawer.querySelectorAll('[data-task-close]').forEach(node=>node.addEventListener('click',closeDrawer));
    detail.querySelectorAll('[data-task-detail-close]').forEach(node=>node.addEventListener('click',closeDetail));
    drawer.querySelector('[data-task-reset]').addEventListener('click',()=>{taskColumns.reset();renderTasks();});
    drawer.querySelector('[data-task-refresh]').addEventListener('click',()=>{tasks=readTasks();renderTasks(false);});
    drawer.addEventListener('click',event=>{
      const summary=event.target.closest('[data-task-state]');
      if(summary){taskColumns.setFilter(6,summary.dataset.taskState==='failed'?['部分下发失败','全部下发失败']:summary.dataset.taskState==='waiting'?['等待回执']:undefined);renderTasks();}
      const button=event.target.closest('[data-task-detail]');if(button)openDetail(button.dataset.taskDetail,button);
      const condition=event.target.closest('[data-task-remove]');if(condition){taskColumns.setFilter(Number(condition.dataset.taskRemove),undefined);renderTasks();}
    });
  }
  function renderTasks(reset=true) {
    const table=drawer.querySelector('table'),shown=taskColumns.apply(tasks);
    drawer.querySelector('[data-task-summary]').innerHTML=[['','全部任务',tasks.length],['failed','存在下发失败',tasks.filter(t=>counts(t).failed>0).length],['waiting','等待回执',tasks.filter(t=>dispatchLabel(t)==='等待回执').length]].map(([state,label,count])=>'<button type="button" class="baseline-task-summary__item" data-task-state="'+state+'"><span>'+label+'</span><strong>'+count+'</strong></button>').join('');
    table.querySelector('thead').innerHTML=taskColumns.header().replace(/^<thead>|<\/thead>$/g,'');
    table.querySelector('tbody').innerHTML=shown.length?shown.map((task,index)=>{
      const c=counts(task),status=dispatchLabel(task),style=c.failed?'failed':status==='全部下发成功'?'success':'waiting';
      return '<tr data-baseline-task-id="'+esc(task.id)+'"><td>'+(index+1)+'</td><td><strong>'+esc(task.name||'基线核查')+'</strong><small>'+esc(task.id)+'</small></td><td>'+esc(time(dispatchTime(task)))+'</td><td>'+esc(task.siteLabel||'未取得')+'</td><td>'+number(targetCount(task))+'</td><td>'+number(task.receipts.length||null)+'</td><td>'+tag(style,status)+(task.receipts.length?'<small>成功 '+c.success+' · 失败 '+c.failed+' · 待下发 '+c.pending+' · 待回执 '+c.waiting+(c.unknown?' · 未取得 '+c.unknown:'')+'</small>':'')+'</td><td><button type="button" class="monitor-link" data-task-detail="'+esc(task.id)+'">查看详情</button></td></tr>';
    }).join(''):'<tr><td colspan="8" class="monitor-empty">当前条件下没有核查任务</td></tr>';
    const host=drawer.querySelector('[data-task-conditions]'),conditions=taskColumns.conditions();host.hidden=!conditions.length;host.innerHTML=conditions.map(c=>'<button type="button" data-task-remove="'+c.index+'">'+esc(c.label+'：'+c.text)+' ×</button>').join('');
    taskColumns.bind(table,renderTasks);layers.paginate(table,{label:'核查任务分页'}).update(reset===true);
  }
  function openDetail(id,button) {
    active=tasks.find(item=>item.id===id);if(!active)return;receiptColumns.reset();
    const count=counts(active);
    detail.querySelector('[data-task-meta]').innerHTML=[['任务编号',active.id],['任务名称',active.name],['核查范围',active.siteLabel],['目标设备数',number(targetCount(active))],['创建时间',time(active.createdAt)],['下发时间',time(dispatchTime(active))]].map(([label,value])=>'<dt>'+label+'</dt><dd>'+esc(value)+'</dd>').join('');
    detail.querySelector('[data-task-detail-summary]').innerHTML=Object.entries(labels).filter(([key])=>key!=='unknown'||count.unknown).map(([key,label])=>'<div class="baseline-task-summary__item"><span>'+label+'</span><strong>'+count[key]+'</strong><small>台采集装置</small></div>').join('');
    renderReceipts();layers.open(detail,{trigger:button,onClose:closeDetail});
  }
  function renderReceipts() {
    const table=detail.querySelector('table'),rows=receiptColumns.apply(active.receipts);
    table.querySelector('thead').innerHTML=receiptColumns.header().replace(/^<thead>|<\/thead>$/g,'');
    table.querySelector('tbody').innerHTML=rows.length?rows.map((row,index)=>'<tr><td>'+(index+1)+'</td><td>'+esc(row.siteLabel||'未取得')+'</td><td>'+esc(row.collectorName||row.collectorId||'未取得')+'</td><td>'+number(targetCount(row))+'</td><td>'+esc(time(row.dispatchedAt))+'</td><td>'+tag(stateOf(row))+'</td><td><span>'+esc(stateOf(row)==='failed'?(row.reason||'未返回原因'):'—')+'</span>'+(row.errorCode?'<small>'+esc(row.errorCode)+'</small>':'')+'</td><td>'+esc(time(row.receiptAt))+'</td></tr>').join(''):'<tr><td colspan="8" class="monitor-empty">'+(active.receipts.length?'当前条件下没有下发记录':'尚未取得采集装置下发回执')+'</td></tr>';
    receiptColumns.bind(table,renderReceipts);layers.paginate(table,{label:'采集装置下发记录分页'}).update(true);
  }
  function open(button) {init();trigger=button;tasks=readTasks();taskColumns.reset();renderTasks();layers.open(drawer,{trigger,onClose:closeDrawer});}
  document.addEventListener('DOMContentLoaded',()=>document.querySelector('[data-baseline-tasks-open]')?.addEventListener('click',event=>open(event.currentTarget)));
  window.PlatformBaselineTaskUI=Object.freeze({open,readTasks,dispatchLabel,storageKey:key});
}());
