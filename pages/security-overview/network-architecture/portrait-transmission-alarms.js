/* Received transmission alarms have their own fields and lifecycle. They never
 * enter PlatformAlarmUI, the security alarm action store, or its reason dictionary. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pending = new Map(); let serial = 0;
  const classes = {'紧急告警':'critical','主要告警':'major','次要告警':'minor','提示告警':'notice','未确定告警':'unknown','清除告警':'cleared'};
  const rank = {'紧急告警':4,'主要告警':3,'次要告警':2,'提示告警':1};
  const stamp = value => value ? Date.parse(value.replace(' ','T') + '+08:00') : NaN;
  function duration(row, snapshotTime) {
    const seconds = (stamp(row.clearedAt || snapshotTime) - stamp(row.occurredAt)) / 1000;
    return Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : null;
  }
  function durationText(seconds) {
    if (seconds === null) return '未取得';
    const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600), minutes = Math.floor(seconds % 3600 / 60);
    return (days ? days + '天 ' : '') + (hours || days ? hours + '小时 ' : '') + minutes + '分 ' + seconds % 60 + '秒';
  }
  function columns(snapshotTime) {
    return [
      {label:'',controls:false},
      {label:'告警级别',key:'sourceSeverity',filterKind:'enum',sortable:true,kind:'number',sortValue:row=>rank[row.sourceSeverity] ?? null},
      {label:'告警对象类型',key:'objectType',filterKind:'enum'},
      {label:'告警设备名称',key:'deviceName',filterKind:'text'},
      {label:'告警原因',key:'reason',filterKind:'enum'},
      {label:'告警类型',key:'categoryLabel',filterKind:'enum'},
      {label:'告警产生时间',key:'occurredAt',filterKind:'date',sortable:true},
      {label:'告警消除时间',key:'clearedAt',filterKind:'date',sortable:true},
      {label:'持续时长',filterKind:false,sortable:true,kind:'number',value:row=>duration(row,snapshotTime)},
      {label:'告警描述',key:'description',filterKind:'text'}
    ];
  }
  function render(data, options = {}) {
    const id = 'transmission-' + (++serial), state = {
      getRecords:options.getRecords || (()=>data.alarms), snapshotTime:data.source.snapshotTime, selected:new Set(),
      columns:window.TableColumnControls.create(columns(data.source.snapshotTime), {defaultSort:{index:6,direction:'desc'}})
    };
    pending.set(id,state);
    const paths = {refresh:'<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',reset:'<path d="M4 8a8 8 0 1 1-1 7M4 3v5h5"/>',filter:'<path d="M3 4h18l-7 8v6l-4 2v-8z"/>'};
    return '<section class="portrait-transmission-alarms" data-transmission-alarms="'+id+'" aria-label="传输网元告警列表">'+
      '<div class="unified-alarm-toolbar"><div class="unified-alarm-toolbar__bulk"><span data-transmission-selected>已选择 0 条告警</span></div><div class="unified-alarm-toolbar__actions">'+
      [['refresh','刷新'],['reset','重置'],['filter','筛选']].map(([key,label])=>'<button type="button" class="unified-alarm-tool" data-transmission-'+key+(key==='filter'?' aria-expanded="false"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+paths[key]+'</svg>'+label+'</button>').join('')+'</div></div>'+
      '<div class="ptga-conditions" data-transmission-conditions aria-live="polite" hidden></div><div class="asset-portrait-table-wrap"><table class="asset-portrait-table ptga-table"><colgroup>'+[44,136,174,250,210,170,218,218,190,420].map(width=>'<col style="width:'+width+'px">').join('')+'</colgroup><thead></thead><tbody></tbody></table></div></section>';
  }
  function bind(container) {
    container.querySelectorAll('[data-transmission-alarms]').forEach(root=>{
      const state=pending.get(root.dataset.transmissionAlarms);if(!state)return;pending.delete(root.dataset.transmissionAlarms);
      const table=root.querySelector('table'),filter=root.querySelector('[data-transmission-filter]');let pager;
      function syncSelection() {
        const boxes=[...table.querySelectorAll('tbody tr:not([hidden]) [data-transmission-select]')],all=table.querySelector('[data-transmission-select-page]');
        if(all){all.checked=boxes.length>0 && boxes.every(box=>box.checked);all.indeterminate=!all.checked && boxes.some(box=>box.checked);all.disabled=boxes.length===0;}
        root.querySelector('[data-transmission-selected]').textContent='已选择 '+state.selected.size+' 条告警';
      }
      function update(resetPage=false) {
        const rows=state.columns.apply(state.getRecords()),valid=new Set(rows.map(row=>row.id)),scroll=root.querySelector('.asset-portrait-table-wrap');
        state.selected.forEach(id=>{if(!valid.has(id))state.selected.delete(id);});
        table.querySelector('thead').innerHTML=state.columns.header().replace(/^<thead>|<\/thead>$/g,'');
        table.querySelector('th').innerHTML='<input type="checkbox" data-transmission-select-page aria-label="选择本页传输告警">';
        table.querySelector('tbody').innerHTML=rows.map(row=>{
          const title=row.clearedAt?'从告警产生到消除':'截至 '+state.snapshotTime+'，告警未消除';
          return '<tr data-transmission-row="'+esc(row.id)+'"><td><input type="checkbox" data-transmission-select="'+esc(row.id)+'" aria-label="选择'+esc(row.reason)+'"'+(state.selected.has(row.id)?' checked':'')+'></td>'+
            '<td><span class="pgo-severity pgo-severity--'+(classes[row.sourceSeverity]||'unknown')+'">'+esc(row.sourceSeverity)+'</span></td>'+
            '<td>'+esc(row.objectType)+'</td><td title="'+esc(row.deviceName+' · '+row.position)+'"><span class="ptga-clamp">'+esc(row.deviceName)+'</span><small>'+esc(row.position)+'</small></td>'+
            '<td><span>'+esc(row.reason)+'</span><small>'+esc(row.probableCause)+'</small></td><td>'+esc(row.categoryLabel)+'</td><td><time>'+esc(row.occurredAt)+'</time></td>'+
            '<td><time title="'+(row.clearedAt?'告警消除时间':'未消除')+'">'+esc(row.clearedAt||'—')+'</time></td><td title="'+esc(title)+'">'+durationText(duration(row,state.snapshotTime))+(row.clearedAt?'':'<small>未消除</small>')+'</td>'+
            '<td><span class="ptga-description" tabindex="0" title="'+esc(row.description)+'">'+esc(row.description)+'</span></td></tr>';
        }).join('') || '<tr><td class="monitor-empty" colspan="10">当前条件下没有传输告警</td></tr>';
        const conditions=state.columns.conditions(),host=root.querySelector('[data-transmission-conditions]');
        host.hidden=!conditions.length;host.innerHTML=conditions.map(c=>'<button type="button" data-transmission-remove="'+c.index+'" title="清除'+esc(c.label)+'条件">'+esc(c.label+'：'+c.text)+' <span aria-hidden="true">×</span></button>').join('');
        filter.classList.toggle('is-active',conditions.length>0);
        pager=window.PlatformContentLayers.paginate(table,{label:'传输告警分页'});pager.update(resetPage);
        if(resetPage)scroll.scrollTop=0;syncSelection();
      }
      const changed=()=>update(true);
      update();state.columns.bind(table,changed);state.columns.bindToolbar(filter,table,changed);
      root.addEventListener('change',event=>{
        if(event.target.matches('[data-transmission-select-page]'))table.querySelectorAll('tbody tr:not([hidden]) [data-transmission-select]').forEach(box=>{box.checked=event.target.checked;box.checked?state.selected.add(box.dataset.transmissionSelect):state.selected.delete(box.dataset.transmissionSelect);});
        if(event.target.matches('[data-transmission-select]'))event.target.checked?state.selected.add(event.target.dataset.transmissionSelect):state.selected.delete(event.target.dataset.transmissionSelect);
        syncSelection();
      });
      root.addEventListener('click',event=>{
        const button=event.target.closest('button');if(!button)return;
        if(button.hasAttribute('data-transmission-reset')){state.columns.close(false);state.columns.reset();state.selected.clear();changed();root.querySelector('.asset-portrait-table-wrap').scrollLeft=0;}
        if(button.hasAttribute('data-transmission-refresh')){state.columns.close(false);update();root.dispatchEvent(new CustomEvent('transmission-alarms-refreshed',{bubbles:true}));}
        if(button.hasAttribute('data-transmission-remove')){const index=Number(button.dataset.transmissionRemove);state.columns.setFilter(index,undefined);state.columns.close(false);changed();table.querySelector('[data-tcc-filter="'+index+'"]').focus({preventScroll:true});}
        syncSelection();
      });
    });
  }
  window.PortraitTransmissionAlarms=Object.freeze({render,bind,duration});
})();
