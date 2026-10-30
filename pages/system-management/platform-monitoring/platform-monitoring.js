(function () {
  'use strict';
  const ui = window.SystemManagementUI, esc = ui.esc;
  const labels = { global:'全局监视', application:'应用监视', process:'进程监视', service:'服务监视', components:'基础组件监视' };
  const views = new Map();
  let activeView = 'global', filterMenu = null, filterTrigger = null;
  const definitions = {
    application: [
      {label:'序号',controls:false,width:60},
      {label:'应用ID',key:'appId',filterKind:'text',width:132},
      {label:'应用名称',key:'name',filterKind:'text',width:224},
      {label:'应用类型',key:'appType',filterKind:'enum',width:156},
      {label:'架构模式',key:'architectureMode',filterKind:'enum',width:156},
      {label:'运行状态',key:'status',filterKind:'enum',width:156},
      {label:'进程状态',key:'processStatus',controls:false,width:200},
      {label:'服务状态',key:'serviceStatus',controls:false,width:200},
      {label:'服务器状态',key:'serverStatus',controls:false,width:200},
      {label:'操作',controls:false,width:156}
    ],
    process: [
      {label:'序号',controls:false,width:56},
      {label:'进程名称',key:'processName',filterKind:'text',width:180},
      {label:'可执行文件',key:'executable',controls:false,width:190},
      {label:'进程状态',key:'processStatus',filterKind:'enum',width:136},
      {label:'架构模式',key:'architectureMode',filterKind:'enum',width:140},
      {label:'架构角色',key:'architectureRole',controls:false,width:140},
      {label:'CPU占用',key:'cpuPercent',filterKind:false,sortable:true,kind:'number',sortValue:row=>nonnegative(row.cpuPercent),render:row=>percent(row.cpuPercent),width:136},
      {label:'内存占用',key:'memoryPercent',filterKind:false,sortable:true,kind:'number',sortValue:row=>nonnegative(row.memoryPercent),render:row=>percent(row.memoryPercent),width:136},
      {label:'端口',key:'port',filterKind:'text',width:136},
      {label:'进程PID',key:'pid',filterKind:'text',width:136},
      {label:'运行时长',key:'uptimeSeconds',filterKind:false,sortable:true,kind:'number',sortValue:row=>nonnegative(row.uptimeSeconds),render:row=>duration(row.uptimeSeconds),width:136},
      {label:'服务名',key:'serviceName',filterKind:'text',width:150},
      {label:'所属应用',key:'applicationName',filterKind:'enum',width:168}
    ],
    service: [
      {label:'序号',controls:false,width:52},
      {label:'服务名称',key:'serviceName',filterKind:'text',width:270},
      {label:'运行状态',key:'status',filterKind:'enum',width:174},
      {label:'架构模式',key:'architectureMode',filterKind:'enum',width:156},
      {label:'进程名',key:'processName',filterKind:'text',width:374},
      {label:'进程状态',key:'processStatus',controls:false,width:208},
      {label:'所属应用',key:'applicationName',filterKind:'enum',width:176},
      {label:'服务器状态',key:'serverStatus',controls:false,width:230}
    ]
  };
  function nonnegative(value) { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null; }
  function percent(value) { return nonnegative(value) === null ? '未取得' : value + '%'; }
  function duration(value) {
    const seconds = nonnegative(value);
    if (seconds === null) return '未取得';
    const n = Math.floor(seconds), days = Math.floor(n / 86400), hours = Math.floor(n % 86400 / 3600), minutes = Math.floor(n % 3600 / 60);
    return (days ? days+'天 ' : '') + (hours ? hours+'小时 ' : '') + (minutes ? minutes+'分 ' : '') + n%60+'秒';
  }
  function display(value) { return value === null || value === undefined || value === '' ? '未取得' : String(value); }
  function emptyIllustration() {
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="85" rx="46" ry="9" fill="var(--color-border)"/><path d="m26 48 34-12 34 12-4 34-30 10-30-10z" fill="var(--color-primary)" opacity=".13"/><path d="m26 48 34 12v32L30 82z" fill="var(--color-primary)" opacity=".24"/><path d="m60 60 34-12-4 34-30 10z" fill="var(--color-primary)" opacity=".75"/><path d="m28 47-9 17 33 11 8-15 10 15 32-11-9-17-33 13z" fill="var(--color-primary)" opacity=".3"/><path d="m43 40 5-20q1-5 7-4l24 6q6 2 4 8l-5 20z" fill="var(--color-surface)" stroke="var(--color-border)" stroke-width="2"/><path d="m54 26 16 4m-18 3 12 3m-14 4 21 5" fill="none" stroke="var(--color-primary)" stroke-width="2" opacity=".5"/><path d="m27 26-5-5m5 11h-8m11-9v-8m65 7 3-3m-3 0 3 3" fill="none" stroke="var(--color-text-disabled)" stroke-width="2"/><circle cx="71" cy="6" r="1.5" fill="none" stroke="var(--color-text-disabled)"/><circle cx="106" cy="56" r="2" fill="none" stroke="var(--color-text-disabled)"/></svg>';
  }
  function glyph(name) {
    const content = {
      server:'<rect x="5" y="2" width="14" height="20" rx="1"/><path d="M8 6h8M8 10h8M8 15h2M14 15h2M8 18h2M14 18h2"/>',
      application:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      process:'<rect x="3" y="4" width="18" height="17" rx="1"/><path d="M3 9h18M6 6h1m3 0h1m3 0h1M7 13h2m3 0h6M7 17h2m3 0h6"/>',
      service:'<path d="m9 3-1 3-3 1-2 4 2 3 1 3 4 3 3-1 3-1 3-4-1-3-1-3-4-2z"/><circle cx="12" cy="11.5" r="3.5"/>',
      database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 10c0 4 16 4 16 0M4 15c0 4 16 4 16 0"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content[name]+'</svg>';
  }
  function serverGraphic() {
    return '<svg viewBox="0 0 130 72" fill="none" aria-hidden="true"><rect x="4" y="3" width="40" height="40" rx="2" fill="currentColor" opacity=".12"/><path d="m7 4 26 38M16 4l26 38M27 4l16 23M6 18l16 24" stroke="currentColor" opacity=".24" stroke-width="4"/><rect x="54" y="9" width="66" height="8" fill="currentColor" opacity=".38"/><rect x="54" y="37" width="66" height="4" fill="currentColor" opacity=".4"/><circle cx="15" cy="63" r="4.5" fill="currentColor" opacity=".3"/><circle cx="55" cy="63" r="4.5" fill="currentColor" opacity=".3"/><circle cx="95" cy="63" r="4.5" fill="currentColor" opacity=".3"/><path d="M24 63h19m20 0h19m21 0h17" stroke="currentColor" opacity=".4" stroke-width="4"/></svg>';
  }
  function renderGlobal() {
    const model = window.PlatformMonitoringData;
    document.querySelector('[data-monitor-panel="global"]').innerHTML = '<div class="pm-summary" aria-label="平台运行状态概览">'+model.summary.map(group=>'<div class="pm-summary-group"><div class="pm-summary-category">'+glyph(group.icon)+'<span>'+esc(group.label)+'</span></div>'+group.metrics.map(metric=>'<div class="pm-summary-metric"><strong>'+esc(metric.count)+'</strong><span>'+esc(metric.label)+'</span></div>').join('')+'</div>').join('')+'</div><div class="pm-matrix" aria-label="服务器与应用进程服务关系布局"><div class="pm-matrix-axis"><svg viewBox="0 0 256 98" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 256 98" fill="none" stroke="currentColor" stroke-dasharray="4 3"/></svg><span class="pm-axis-server">服务器</span><span class="pm-axis-objects">应用进程/服务</span></div>'+Array.from({length:9},()=>'<div class="pm-matrix-server" aria-hidden="true">'+serverGraphic()+'</div>').join('')+'</div>';
  }
  function badge(status) {
    const style = status === '正常' ? 'is-normal' : status === '异常' ? 'is-error' : status === '预警' ? 'is-warning' : '';
    return '<span class="pm-badge '+style+'">'+esc(status)+'</span>';
  }
  function brokerCard(row, message) {
    const utilization = message ? '<div class="pm-utilization">'+[['CPU','cpuPercent'],['内存','memoryPercent'],['硬盘','diskPercent']].map(([label,key])=>'<span'+(nonnegative(row[key])===null?' class="is-unknown"':'')+'>'+label+' <b>'+esc(percent(row[key]))+'</b></span>').join('')+'</div>' : '';
    return '<article class="pm-broker'+(message?' pm-message-broker':'')+'"><header><h4>'+esc(row.name)+'</h4><span>'+esc(row.address)+'</span></header><div class="pm-broker-statuses"><span>节点状态 '+badge(row.nodeStatus)+'</span>'+(!message?'<span>健康状态 '+badge(row.healthStatus)+'</span>':'')+'</div>'+utilization+'</article>';
  }
  function renderComponents() {
    const model = window.PlatformMonitoringData, db = model.database;
    const unknown = '<span class="pm-value-unknown">未取得</span>';
    document.querySelector('[data-monitor-panel="components"]').innerHTML = '<section class="pm-section pm-database-section" aria-label="数据库监视"><h2><span>数据库监视</span></h2><article class="pm-database-card"><header class="pm-database-heading">'+glyph('database')+'<span>数据库服务器</span><strong>'+esc(db.address)+'</strong>'+badge(db.role)+badge(db.status)+'</header><div class="pm-database-metrics"><div class="pm-database-response"><p><span class="pm-metric-label">平均响应时长</span><span class="pm-measured">'+esc(db.averageMs)+' ms</span></p><p><span>阈值 '+esc(db.thresholdMs)+' ms</span><span>读取 <span class="pm-measured">'+esc(db.readMs)+' ms</span></span><span>写入 <span class="pm-measured">'+esc(db.writeMs)+' ms</span></span></p></div><div class="pm-database-maximum"><span class="pm-metric-label">最大响应时长</span><span>'+esc(db.maximumMs)+' ms</span></div><div class="pm-meter-row" data-monitor-connections><div><span class="pm-metric-label">数据库连接数</span>'+unknown+'</div><div><div class="pm-meter-track" aria-label="数据库连接数未取得"></div><div class="pm-meter-values"><span>活跃： '+unknown+'</span><span>空闲： '+unknown+'</span></div></div></div><div class="pm-meter-row"><div><span class="pm-metric-label">表空间使用率</span><span>'+esc(db.tablespacePercent)+'%</span></div><div><div class="pm-meter-track" role="meter" aria-label="表空间使用率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+esc(db.tablespacePercent)+'"><span style="width:'+Number(db.tablespacePercent)+'%"></span></div><div class="pm-meter-values"><span>已用： <span class="pm-metric-label">'+esc(db.usedTablespace)+'</span></span><span>空闲： '+esc(db.freeTablespace)+'</span></div></div></div></div></article></section><section class="pm-section pm-service-bus-section" aria-label="服务总线监视"><h2><span>服务总线监视</span></h2><div class="pm-broker-grid">'+model.serviceBus.map(row=>brokerCard(row,false)).join('')+'</div></section><section class="pm-section pm-message-section" aria-label="消息总线监视"><h2><span>消息总线监视</span></h2><div class="pm-message-columns"><section class="pm-topic-area" aria-label="Topic监视"><h3>Topic监视</h3><div class="pm-topic-empty" aria-label="Topic列表为空"></div></section><section class="pm-cluster-area" aria-label="集群节点监视"><h3>集群节点监视</h3><div class="pm-broker-grid">'+model.messageBus.map(row=>brokerCard(row,true)).join('')+'</div></section></div></section>';
  }
  function readRows(view) {
    try { const result = window.PlatformMonitoringData.list(view); return Array.isArray(result) ? result.map(row=>({...row})) : []; }
    catch (_) { ui.notify('列表读取失败，请重试。'); return []; }
  }
  function createList(view) {
    const panel = document.querySelector('[data-monitor-panel="'+view+'"]');
    panel.innerHTML = '<div class="pm-toolbar"><button type="button" class="button-secondary" data-monitor-refresh="'+view+'">'+ui.icon('refresh')+'刷新</button><button type="button" class="button-secondary" data-monitor-reset="'+view+'">'+ui.icon('reset')+'重置</button><button type="button" class="button-secondary" data-monitor-filter="'+view+'" aria-expanded="false">'+ui.icon('filter')+'筛选</button></div><div class="pm-table-frame"><div class="pm-table-scroll" data-monitor-scroll="'+view+'"><table class="pm-table pm-table--'+view+'" data-monitor-table="'+view+'" aria-label="'+labels[view]+'列表"><colgroup>'+definitions[view].map(column=>'<col style="width:'+column.width+'px">').join('')+'</colgroup><tbody></tbody></table></div><div class="pm-empty-state" data-monitor-empty="'+view+'" role="status">'+emptyIllustration()+'<span>暂无数据</span></div></div><nav class="content-pagination sm-pagination pm-pagination" data-monitor-pagination="'+view+'" aria-label="'+labels[view]+'分页"></nav>';
    const state = { panel, table:panel.querySelector('table'), scroll:panel.querySelector('.pm-table-scroll'), columns:window.TableColumnControls.create(definitions[view]), page:1, size:20, rows:readRows(view) };
    views.set(view,state);
    state.columns.bind(state.table,()=>{state.page=1;renderList(view);state.scroll.scrollTop=0;});
    renderList(view);
  }
  function renderList(view) {
    const state = views.get(view), fields = definitions[view], result = state.columns.apply(state.rows);
    state.page = Math.max(1,Math.min(state.page,Math.ceil(result.length/state.size)||1));
    const current = result.slice((state.page-1)*state.size,state.page*state.size);
    state.table.querySelector('thead')?.remove();
    state.table.querySelector('colgroup').insertAdjacentHTML('afterend',state.columns.header());
    state.table.querySelector('tbody').innerHTML = current.length ? current.map((row,index)=>'<tr data-monitor-row="'+esc(row.id || view+'-'+index)+'">'+fields.map((field,column)=>'<td>'+(column===0?(state.page-1)*state.size+index+1:esc(field.render?field.render(row):field.key?display(row[field.key]):'—'))+'</td>').join('')+'</tr>').join('') : '<tr><td colspan="'+fields.length+'" class="pm-empty-cell"><span class="visually-hidden">暂无数据</span></td></tr>';
    state.panel.querySelector('[data-monitor-empty]').hidden = current.length > 0;
    ui.pager(state.panel.querySelector('[data-monitor-pagination]'),{total:result.length,page:state.page,size:state.size,onChange(nextPage,nextSize){state.page=nextPage;state.size=nextSize;renderList(view);state.scroll.scrollTop=0;}});
  }
  function closeFilterMenu(restore) {
    if (!filterMenu) return;
    window.TableFilterPopover.close(filterMenu); filterMenu.remove(); filterMenu = null;
    filterTrigger?.setAttribute('aria-expanded','false');
    if (restore) filterTrigger?.focus({preventScroll:true});
  }
  function openFilterMenu(view,trigger) {
    if (filterMenu && filterTrigger === trigger) { closeFilterMenu(true); return; }
    closeFilterMenu(false); views.get(view).columns.close(false); filterTrigger = trigger;
    const fields=definitions[view];
    filterMenu=document.createElement('section');filterMenu.className='table-header-filter-panel pm-filter-menu';
    filterMenu.innerHTML='<header class="table-header-filter-title"><strong>选择筛选字段</strong><button type="button" data-monitor-filter-close>关闭</button></header><div class="pm-filter-choices">'+fields.map((field,index)=>field.controls!==false&&field.filterKind!==false?'<button type="button" data-monitor-filter-field="'+index+'">'+(field.filterKind==='enum'?ui.icon('filter'):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>')+esc(field.label)+'</button>':'').join('')+'</div>';
    document.querySelector('main').appendChild(filterMenu);trigger.setAttribute('aria-expanded','true');
    filterMenu.addEventListener('click',event=>{
      if (event.target.closest('[data-monitor-filter-close]')) { closeFilterMenu(true); return; }
      const button=event.target.closest('[data-monitor-filter-field]');if(!button)return;
      const index=button.dataset.monitorFilterField;closeFilterMenu(false);
      const header=views.get(view).table.querySelector('[data-tcc-filter="'+index+'"]');header.scrollIntoView({block:'nearest',inline:'nearest'});header.click();
    });
    filterMenu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeFilterMenu(true);}});
    window.TableFilterPopover.open(filterMenu,trigger,{width:300,maxHeight:340});filterMenu.querySelector('button').focus({preventScroll:true});
  }
  function selectView(view,focus) {
    if (!Object.hasOwn(labels,view)) return;
    closeFilterMenu(false);views.forEach(state=>state.columns.close(false));
    activeView=view;
    document.querySelectorAll('[data-monitor-tab]').forEach(button=>{const selected=button.dataset.monitorTab===view;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;if(selected&&focus)button.focus({preventScroll:true});});
    document.querySelectorAll('[data-monitor-panel]').forEach(panel=>{panel.hidden=panel.dataset.monitorPanel!==view;});
  }
  document.querySelector('.pm-tabs').addEventListener('click',event=>{const button=event.target.closest('[data-monitor-tab]');if(button)selectView(button.dataset.monitorTab,false);});
  document.querySelector('.pm-tabs').addEventListener('keydown',event=>{
    const button=event.target.closest('[data-monitor-tab]');if(!button)return;
    const tabs=Object.keys(labels),index=tabs.indexOf(button.dataset.monitorTab);
    const next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:-1;
    if(next>=0){event.preventDefault();selectView(tabs[next],true);}
  });
  document.querySelector('main').addEventListener('click',event=>{
    const refresh=event.target.closest('[data-monitor-refresh]');
    if(refresh){const view=refresh.dataset.monitorRefresh;closeFilterMenu(false);views.get(view).columns.close(false);views.get(view).rows=readRows(view);renderList(view);ui.notify(labels[view]+'列表已刷新。');return;}
    const reset=event.target.closest('[data-monitor-reset]');
    if(reset){const view=reset.dataset.monitorReset,state=views.get(view);closeFilterMenu(false);state.columns.close(false);state.columns.reset();state.page=1;renderList(view);state.scroll.scrollTop=0;return;}
    const filter=event.target.closest('[data-monitor-filter]');if(filter)openFilterMenu(filter.dataset.monitorFilter,filter);
  });
  document.addEventListener('pointerdown',event=>{if(filterMenu&&!filterMenu.contains(event.target)&&!filterTrigger.contains(event.target))closeFilterMenu(false);},true);
  document.querySelector('[data-monitor-help]').addEventListener('click',()=>ui.notify('帮助暂不可用。'));
  renderGlobal();renderComponents();Object.keys(definitions).forEach(createList);selectView(activeView,false);
}());
