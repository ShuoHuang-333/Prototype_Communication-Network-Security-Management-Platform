/* Portrait summaries read the same scoped front-end alarm records as the table.
 * No chart invents observations, historical comparisons, or collector identities. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const colors = ['var(--color-chart-green)', 'var(--color-chart-blue)', 'var(--color-chart-orange)', 'var(--color-chart-purple)', 'var(--color-chart-red)'];
  const severities = ['紧急', '重要', '一般', '告知'];
  const levelColors = ['var(--color-error)', 'var(--color-warning)', 'var(--color-chart-blue)', 'var(--color-chart-green)'];
  const dateOf = value => /^\d{4}-\d{2}-\d{2}/.exec(String(value || ''))?.[0] || '';
  const day = (date, delta) => { const value = new Date(date + 'T12:00:00'); value.setDate(value.getDate() + delta); return [value.getFullYear(), String(value.getMonth()+1).padStart(2,'0'), String(value.getDate()).padStart(2,'0')].join('-'); };
  function initialRange(records) {
    const dates = records.map(row => dateOf(row.lastOccurredAt || row.occurredAt)).filter(Boolean).sort();
    const now = new Date(), end = dates.at(-1) || [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    return { period:'week', start:day(end,-6), end, dimension:'severity' };
  }
  function rangeControl(state, grouping) {
    const dimension = grouping ? '<select data-pc-dimension aria-label="告警趋势统计维度"><option value="severity"'+(state.dimension==='severity'?' selected':'')+'>按告警等级</option><option value="category"'+(state.dimension==='category'?' selected':'')+'>按告警类型</option></select>' : '';
    return '<div class="pc-period"><time>'+esc(state.start.replaceAll('-','/'))+'—'+esc(state.end.replaceAll('-','/'))+'</time><div>'+[['week','近一周'],['month','近一月'],['custom','自定义']].map(([value,label]) => '<button type="button" data-pc-period="'+value+'" aria-pressed="'+(state.period===value)+'" class="'+(state.period===value?'is-active':'')+'">'+label+'</button>').join('')+dimension+'</div></div>'+(state.period==='custom'?'<div class="pc-custom-range"><label>开始日期 <input type="date" data-pc-date="start" value="'+state.start+'"></label><label>结束日期 <input type="date" data-pc-date="end" value="'+state.end+'"></label><span data-pc-error role="status"></span></div>':'');
  }
  function panel(title,content,cls) { return '<section class="pc-card '+(cls||'')+'"><header><h3>'+title+'</h3></header>'+content+'</section>'; }
  function lineChart(dates, series, compact) {
    const width=600, height=compact?142:166, left=40, top=14, bottom=height-30, right=584;
    const rawMaximum=Math.max(1,...series.flatMap(item=>item.values)), step=Math.max(1,Math.ceil(rawMaximum/4)), maximum=step*4;
    const ticks=Array.from({length:5},(_,i)=>{const y=top+(bottom-top)*i/4;return '<line x1="'+left+'" x2="'+right+'" y1="'+y+'" y2="'+y+'" stroke="var(--color-divider)" stroke-dasharray="3 4"/><text x="32" y="'+(y+4)+'" text-anchor="end">'+Math.ceil(maximum*(4-i)/4)+'</text>';}).join('');
    const labels=dates.map((date,i)=>'<text x="'+(left+(right-left)*i/Math.max(1,dates.length-1))+'" y="'+(height-10)+'" text-anchor="middle">'+esc(date.slice(5))+'</text>').join('');
    const paths=series.map(item=>'<polyline points="'+item.values.map((value,i)=>(left+(right-left)*i/Math.max(1,dates.length-1))+','+(bottom-(bottom-top)*value/maximum)).join(' ')+'" fill="none" stroke="'+item.color+'" stroke-width="2.2"/>'+item.values.map((value,i)=>'<circle cx="'+(left+(right-left)*i/Math.max(1,dates.length-1))+'" cy="'+(bottom-(bottom-top)*value/maximum)+'" r="3" fill="var(--color-surface)" stroke="'+item.color+'"><title>'+esc(item.label+' '+dates[i]+'：'+value)+'</title></circle>').join('')).join('');
    return '<svg class="pc-line-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="按记录统计的告警趋势">'+ticks+labels+paths+'</svg>';
  }
  function content(records,state,options = {}) {
    const alerts=records.filter(row=>{const value=dateOf(row.occurredAt);return !value || value>=state.start&&value<=state.end;});
    const levels=options.severities || severities, palette=options.levelColors || levelColors;
    const count=label=>alerts.filter(row=>row.severity===label).length;
    const metrics=options.statusMetrics || ['未确认','处置中','处置完成'].map(label=>({label,count:rows=>rows.filter(row=>row.status===label).length}));
    const summary=rangeControl(state)+'<div class="pc-total"><div><span>告警总数</span><strong>'+alerts.length+'</strong></div><dl>'+(options.summaryLevels || ['紧急','重要']).map(label=>'<div><dt>'+esc(label)+'</dt><dd>'+count(label)+'</dd></div>').join('')+'</dl></div><div class="pc-statuses" style="grid-template-columns:repeat('+metrics.length+',minmax(0,1fr))">'+metrics.map(metric=>'<div><span>'+esc(metric.label)+'</span><strong>'+metric.count(alerts)+'</strong></div>').join('')+'</div>';
    const groups=new Map(); alerts.forEach(row=>{const label=row.categoryLabel||'未取得';groups.set(label,(groups.get(label)||0)+1);});
    const categories=Array.from(groups,([label,count])=>({label,count}));
    let offset=0;const slices=categories.map((item,i)=>{const start=offset;offset+=item.count/Math.max(1,alerts.length)*100;return colors[i%colors.length]+' '+start+'% '+offset+'%';});
    const donut=alerts.length?'<div class="pc-distribution-body"><div class="pc-donut" style="background:conic-gradient('+slices.join(',')+')"><div><strong>'+alerts.length+'</strong><span>告警总数</span></div></div><ul>'+categories.map((item,i)=>'<li><i style="background:'+colors[i%colors.length]+'"></i><span>'+esc(item.label)+'</span><b>'+item.count+'</b><small>'+Math.round(item.count/alerts.length*100)+'%</small></li>').join('')+'</ul></div>':'<div class="pc-empty"><svg viewBox="0 0 80 56" aria-hidden="true"><path d="M10 44h60M20 39V27h9v12m7 0V12h9v27m7 0V20h9v19" fill="none" stroke="currentColor" stroke-width="3"/></svg><span>暂无统计数据</span></div>';
    const dates=Array.from(new Set(Array.from({length:7},(_,index)=>day(state.start,Math.round((new Date(state.end+'T12:00:00')-new Date(state.start+'T12:00:00'))/86400000*index/6)))));
    const dimension=state.dimension==='category'?'categoryLabel':'severity';
    const legend=dimension==='severity'?levels:categories.map(item=>item.label);
    const series=legend.map((label,index)=>({label,color:dimension==='severity'?palette[index%palette.length]:colors[index%colors.length],values:dates.map((date,i)=>alerts.filter(row=>row[dimension]===label&&dateOf(row.occurredAt)>=date&&(i===dates.length-1?dateOf(row.occurredAt)<=state.end:dateOf(row.occurredAt)<dates[i+1])).length)}));
    const trend=rangeControl(state,true)+'<div class="pc-chart-legend">'+series.map(item=>'<span><i style="background:'+item.color+'"></i>'+esc(item.label)+'</span>').join('')+'</div>'+(alerts.some(row=>dateOf(row.occurredAt))?lineChart(dates,series,false):'<div class="pc-empty"><svg viewBox="0 0 80 56" aria-hidden="true"><path d="M9 44h62M16 35l14-13 13 7 20-18" fill="none" stroke="currentColor" stroke-width="3"/></svg><span>暂无统计数据</span></div>');
    return panel('告警统计',summary,'pc-summary')+panel('告警类型分布',rangeControl(state)+donut,'pc-distribution')+panel('告警趋势',trend,'pc-trend');
  }
  function alarmSummary(records,options = {}) {const state=initialRange(records);return '<div class="portrait-alarm-summary">'+content(records,state,options)+'</div>';}
  function bindAlarmSummary(container,records,options = {}) {
    container.querySelectorAll('.portrait-alarm-summary').forEach(root=>{
      if(root.dataset.bound)return; root.dataset.bound='true';if(options.getRecords)records=options.getRecords();let state=initialRange(records);
      root.addEventListener('click',event=>{const button=event.target.closest('[data-pc-period]');if(!button)return;state.period=button.dataset.pcPeriod;if(state.period!=='custom')state.start=day(state.end,state.period==='month'?-29:-6);root.innerHTML=content(records,state,options);});
      const view = root.closest('.portrait-alert-view')?.querySelector('[data-unified-alarm-view]');
      const query = view ? { siteId:view.dataset.siteId, assetId:view.dataset.assetId } : null;
      const refresh = () => { if(!root.isConnected){window.removeEventListener('platform-alarms-changed',refresh);return;} if(options.getRecords)records=options.getRecords();else if(query)records=window.PlatformProvinceAlarms.list(query);root.innerHTML=content(records,state,options); };
      window.addEventListener('platform-alarms-changed',refresh);
      root.closest('.portrait-alert-view')?.addEventListener('transmission-alarms-refreshed',refresh);
      root.addEventListener('change',event=>{const grouping=event.target.closest('[data-pc-dimension]');if(grouping){state.dimension=grouping.value;root.innerHTML=content(records,state,options);return;}const input=event.target.closest('[data-pc-date]');if(!input)return;const next={...state,[input.dataset.pcDate]:input.value};if(!next.start||!next.end||next.start>next.end){root.querySelectorAll('[data-pc-error]').forEach(node=>node.textContent='开始日期不能晚于结束日期');return;}state=next;root.innerHTML=content(records,state,options);});
    });
  }
  window.PortraitCharts={alarmSummary,bindAlarmSummary,lineChart};
})();
