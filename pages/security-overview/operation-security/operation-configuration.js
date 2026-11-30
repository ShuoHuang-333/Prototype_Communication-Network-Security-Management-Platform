(function () {
  'use strict';
  const demo = window.SecurityMonitoringDemo;
  const inventory = demo.inventory;
  const esc = demo.escapeHtml;
  const storageKey = 'operation-encryption-config-v1';
  const panel = document.querySelector('[data-operation-config]');
  const drawer = document.querySelector('[data-config-drawer]');
  const page = document.querySelector('.operation-monitor-page');
  let returnFocus = null;
  const state = { device:'', tunnel:'', editing:null, page:{tunnel:1,policy:1}, size:{tunnel:20,policy:20} };
  let data;
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); data = saved && typeof saved === 'object' ? saved : {}; } catch (_) { data = {}; }
  const fieldSets = {
    tunnel: [
      ['id','隧道ID','text',true], ['description','隧道描述','text'], ['localIp','本地设备协商 IP','text'], ['remoteIp','远程设备协商 IP','text',true], ['remoteMask','远程设备子网掩码','text'], ['standbyIp','远程设备备用协商 IP','text'], ['standbyMask','远程备用设备子网掩码','text'],
      ['timeout','协商超时（秒，10–600）','number'], ['retry','协商重试次数（2–15）','number'], ['mtu','路径 MTU（字节，100–1500）','number'], ['replay','抗重播窗口大小（包，8–255）','number'], ['lifetime','硬生存周期（千包）','number'], ['padding','填充字节（十六进制）','text'],
      ['enabled','启用状态','select',true,[['1','启用'],['0','关闭']]], ['mode','隧道模式','select',true,[['0','密通模式'],['1','选择性加密模式'],['2','明通模式']]],
      ['smooth','平滑换钥及 HMAC 校验','select',true,[['2','启用'],['1','不启用']]], ['remotePolicy','自动生成远程管理策略','select',true,[['0','不自动生成'],['1','自动生成']]],
      ['time','重新协商时间阈值（小时）','number'], ['packets','重新协商包数阈值','number']
    ],
    policy: [
      ['id','策略编号','number',true], ['portId','端口策略标识（2位字母或数字）','text'], ['description','策略描述','text'], ['sourceStart','本地源起始 IP','text'], ['sourceEnd','本地源终止 IP','text'], ['destStart','远程目的起始 IP','text'], ['destEnd','远程目的终止 IP','text'],
      ['sourcePort','源端口起始值','number'], ['sourceMax','源端口最大值','number'], ['destPort','目的端口起始值','number'], ['destMax','目的端口最大值','number'],
      ['direction','方向','select',true,[['0','双向'],['1','正向'],['2','反向']]], ['business','业务类型','select',true,[['0','业务类'],['1','管理类']]],
      ['protocol','协议','select',true,[['0','全部'],['1','ICMP'],['2','TCP'],['3','UDP'],['5','253&254']]],
      ['handle','处理方式','select',true,[['0','加密（密通）'],['1','明文（明通）'],['2','选择性加密'],['discard','丢弃']]], ['appProtocol','应用协议','text'], ['nat','NAT 模式','select',false,[['','未设置'],['none','不启用'],['internal','内网 NAT'],['external','外网 NAT'],['both','内外网 NAT']]], ['enabled','启用状态','select',true,[['1','启用'],['0','关闭']]]
    ]
  };
  function devices() { return inventory.sites.flatMap(region => inventory.getSiteAssets(region)).filter(x => x.type === '纵向加密装置'); }
  function referenceConfiguration(device) {
    const common = { remoteMask:'255.255.255.0', standbyMask:'', enabled:'1', smooth:'2', remotePolicy:'0', timeout:'30', retry:'5', mtu:'1500', replay:'128', lifetime:'5000000', padding:'00', time:'1', packets:'10000000' };
    const tunnels = [
      { ...common, id:'T01', description:'业务通信隧道', localIp:'192.0.2.10', remoteIp:'198.51.100.10', standbyIp:'198.51.100.11', mode:'0' },
      { ...common, id:'T02', description:'管理通信隧道', localIp:'192.0.2.10', remoteIp:'203.0.113.10', standbyIp:'', mode:'1' }
    ];
    const base = { direction:'0', enabled:'1', nat:'none', handle:'0', sourcePort:'1', sourceMax:'65535' };
    const policies = [
      { ...base, tunnel:'T01', id:'1', portId:'01', description:'业务访问', sourceStart:'192.0.2.32', sourceEnd:'192.0.2.63', destStart:'198.51.100.32', destEnd:'198.51.100.63', destPort:'2404', destMax:'2404', business:'0', protocol:'2', appProtocol:'104' },
      { ...base, tunnel:'T01', id:'2', portId:'02', description:'状态查询', sourceStart:'192.0.2.64', sourceEnd:'192.0.2.79', destStart:'198.51.100.64', destEnd:'198.51.100.79', destPort:'161', destMax:'161', business:'0', protocol:'3', appProtocol:'' },
      { ...base, tunnel:'T02', id:'1', portId:'01', description:'管理访问', sourceStart:'192.0.2.80', sourceEnd:'192.0.2.95', destStart:'203.0.113.32', destEnd:'203.0.113.47', destPort:'443', destMax:'443', business:'1', protocol:'2', appProtocol:'' }
    ];
    if (inventory.region === 'shanghai') {
      const peers = devices().filter(asset => asset.id !== device.id);
      tunnels.forEach((tunnel, index) => {
        tunnel.localIp = device.ip;
        tunnel.remoteIp = peers[index]?.ip || '';
        tunnel.standbyIp = index === 0 ? peers[2]?.ip || '' : '';
      });
    }
    return { tunnels, policies };
  }
  function deviceData() {
    if (!state.device) return { tunnels:[], policies:[] };
    const device = devices().find(item => item.id === state.device);
    const key = device.siteId + ':' + state.device;
    if (!data[key] || (!data[key].tunnels.length && !data[key].policies.length)) {
      data[key] = referenceConfiguration(device);
      try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch (_) { /* 后续保存时提示存储错误 */ }
    }
    return data[key];
  }
  function options(values, selected) { return values.map(([v,l]) => '<option value="'+esc(v)+'"'+(String(selected)===v?' selected':'')+'>'+esc(l)+'</option>').join(''); }
  function label(kind, field, value) { const item=fieldSets[kind].find(x=>x[0]===field); return item && item[4] ? (item[4].find(x=>x[0]===String(value))||[])[1] || '—' : value || '—'; }
  function form() {
    if (!state.editing) return '';
    const {kind, index} = state.editing; const rows = kind === 'tunnel' ? deviceData().tunnels : deviceData().policies;
    const row = index === null ? (kind === 'policy' ? {sourcePort:'1',sourceMax:'65535',destPort:'1',destMax:'65535'} : {}) : rows[index]; if (!row) return '';
    return '<div class="config-drawer-backdrop" data-config-dismiss></div><section class="config-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="config-drawer-title"><header class="config-drawer-header"><h3 id="config-drawer-title">'+(index===null?'新增':'编辑')+(kind==='tunnel'?'隧道':'策略')+'</h3><button type="button" data-config-cancel aria-label="关闭配置抽屉">×</button></header><form class="config-form" data-config-form><div class="config-drawer-body"><div class="config-fields">'+fieldSets[kind].map(([key,title,type,required,values])=>'<label>'+esc(title)+(required?' *':'')+(type==='select'?'<select name="'+key+'">'+options(values,row[key]===undefined?values[0][0]:row[key])+'</select>':'<input name="'+key+'" type="'+type+'" value="'+esc(String(row[key] ?? ''))+'"'+(required?' required':'')+(key==='id'&&kind==='tunnel'?' maxlength="4"':'')+'>')+'</label>').join('')+'</div>'+ (kind === 'tunnel' ? '<div class="config-certificate">对端证书 <button type="button" data-config-certificate>选择证书</button> <span data-config-certificate-status role="status"></span></div>' : '') + '<div class="config-error" data-config-error role="alert"></div></div><div class="config-actions"><button type="button" data-config-cancel>取消</button><button class="config-primary" type="submit">保存</button></div></form></section>';
  }
  function pagination(kind,total) {
    const pages=Math.max(1,Math.ceil(total/state.size[kind])); state.page[kind]=Math.min(state.page[kind],pages);
    return '<div class="config-pagination">总共 '+total+' 条数据 <button type="button" data-config-page="'+kind+'" data-page="'+(state.page[kind]-1)+'" aria-label="上一页"'+(state.page[kind]===1?' disabled':'')+'>‹</button><span>'+state.page[kind]+'</span><button type="button" data-config-page="'+kind+'" data-page="'+(state.page[kind]+1)+'" aria-label="下一页"'+(state.page[kind]===pages?' disabled':'')+'>›</button><select data-config-size="'+kind+'" aria-label="条数/页">'+options([['20','20条/页'],['50','50条/页'],['100','100条/页']],String(state.size[kind]))+'</select><label>跳至 <input type="number" min="1" max="'+pages+'" value="'+state.page[kind]+'" data-config-jump="'+kind+'" aria-label="跳至页码"> 页</label></div>';
  }
  function render() {
    const available=devices(); if (!available.some(x=>x.id===state.device)) { state.device=available[0]?.id || ''; state.tunnel=''; state.editing=null; }
    const store=deviceData(); if (!store.tunnels.some(x=>x.id===state.tunnel)) state.tunnel=store.tunnels[0]?.id || ''; 
    const tunnels=store.tunnels; const policies=store.policies.map((x,i)=>({...x,_index:i})).filter(x=>x.tunnel===state.tunnel);
    const slice=(rows,kind)=>rows.slice((state.page[kind]-1)*state.size[kind],state.page[kind]*state.size[kind]);
    const scrollTop=panel.scrollTop;
    panel.innerHTML='<div class="config-toolbar"><label>纵向加密装置 <select data-config-device aria-label="纵向加密装置">'+(available.length?options(available.map(x=>[x.id,x.name]),state.device):'<option>当前范围暂无纵向加密装置</option>')+'</select></label><button class="config-primary" type="button" data-config-add="tunnel"'+(!state.device?' disabled':'')+'>新增隧道</button></div><section class="config-section"><h3>隧道配置</h3><div class="config-table-wrap"><table><thead><tr><th>隧道ID</th><th>本端装置IP</th><th>对端装置IP</th><th>启用状态</th><th>隧道模式</th><th>平滑换钥及 HMAC 校验</th><th>操作</th></tr></thead><tbody>'+ (tunnels.length?slice(tunnels,'tunnel').map(row=>'<tr><td>'+esc(row.id)+'</td><td>'+esc(row.localIp||'—')+'</td><td>'+esc(row.remoteIp||'—')+'</td><td>'+label('tunnel','enabled',row.enabled)+'</td><td>'+label('tunnel','mode',row.mode)+'</td><td>'+label('tunnel','smooth',row.smooth)+'</td><td><button type="button" data-config-select="'+esc(row.id)+'">'+(state.tunnel===row.id?'已选择':'查看策略')+'</button> <button type="button" data-config-edit="tunnel" data-index="'+tunnels.indexOf(row)+'">编辑</button></td></tr>').join(''):'<tr><td colspan="7" class="config-empty">暂无隧道配置</td></tr>')+'</tbody></table></div>'+pagination('tunnel',tunnels.length)+'</section><section class="config-section"><div class="config-toolbar"><h3>策略配置'+(state.tunnel?' · 隧道 '+esc(state.tunnel):'')+'</h3><button class="config-primary" type="button" data-config-add="policy"'+(!state.tunnel?' disabled':'')+'>新增策略</button></div><div class="config-table-wrap"><table><thead><tr><th>策略编号</th><th>源IP范围</th><th>目的IP范围</th><th>方向</th><th>业务类型</th><th>协议</th><th>处理方式</th><th>启用状态</th><th>操作</th></tr></thead><tbody>'+(policies.length?slice(policies,'policy').map(row=>'<tr><td>'+esc(row.id)+'</td><td>'+esc(row.sourceStart||'—')+' 至 '+esc(row.sourceEnd||'—')+'</td><td>'+esc(row.destStart||'—')+' 至 '+esc(row.destEnd||'—')+'</td><td>'+label('policy','direction',row.direction)+'</td><td>'+label('policy','business',row.business)+'</td><td>'+label('policy','protocol',row.protocol)+'</td><td>'+label('policy','handle',row.handle)+'</td><td>'+label('policy','enabled',row.enabled)+'</td><td><button type="button" data-config-edit="policy" data-index="'+row._index+'">编辑</button></td></tr>').join(''):'<tr><td colspan="9" class="config-empty">'+(state.tunnel?'暂无策略配置':'请选择隧道查看策略')+'</td></tr>')+'</tbody></table></div>'+pagination('policy',policies.length)+'</section>';
    panel.scrollTop=scrollTop;
    drawer.hidden=!state.editing;
    drawer.innerHTML=state.editing ? form() : '';
    Array.from(page.children).filter(child=>child!==drawer).forEach(child=>{ child.inert=Boolean(state.editing); });
  }
  function closeDrawer() { state.editing=null; render(); if(returnFocus) { const target=panel.querySelector(returnFocus); if(target) target.focus({preventScroll:true}); } returnFocus=null; }
  document.querySelectorAll('[data-operation-tab]').forEach(button=>button.addEventListener('click',()=>{ document.querySelectorAll('[data-operation-tab]').forEach(x=>x.setAttribute('aria-selected',String(x===button))); const view=button.dataset.operationTab; panel.hidden=view!=='configuration'; document.querySelector('[data-operation-runtime-panel]').hidden=view!=='runtime'; document.querySelector('[data-operation-redundancy]').hidden=view!=='redundancy'; if(view==='configuration') render(); }));
  page.addEventListener('click',event=>{if(event.target.hasAttribute('data-config-dismiss')) { closeDrawer(); return; } const el=event.target.closest('button');if(!el)return;
    if(el.hasAttribute('data-config-certificate')){drawer.querySelector('[data-config-certificate-status]').textContent='暂不可用';}
    else if(el.dataset.configAdd){returnFocus='[data-config-add="'+el.dataset.configAdd+'"]';state.editing={kind:el.dataset.configAdd,index:null};render();drawer.querySelector('input,select').focus();}
    else if(el.dataset.configEdit){returnFocus='[data-config-edit="'+el.dataset.configEdit+'"][data-index="'+el.dataset.index+'"]';state.editing={kind:el.dataset.configEdit,index:Number(el.dataset.index)};render();drawer.querySelector('input,select').focus();}
    else if(el.hasAttribute('data-config-cancel')){closeDrawer();}
    else if(el.dataset.configSelect){state.tunnel=el.dataset.configSelect;state.editing=null;state.page.policy=1;render();}
    else if(el.dataset.configPage){state.page[el.dataset.configPage]=Number(el.dataset.page);render();}
  });
  panel.addEventListener('change',event=>{const el=event.target;if(el.matches('[data-config-device]')){state.device=el.value;state.tunnel='';state.editing=null;state.page={tunnel:1,policy:1};render();}else if(el.dataset.configSize){state.size[el.dataset.configSize]=Number(el.value);state.page[el.dataset.configSize]=1;render();}else if(el.dataset.configJump){state.page[el.dataset.configJump]=Math.max(1,Math.min(Number(el.max),Number(el.value)||1));render();}});
  drawer.addEventListener('submit',event=>{event.preventDefault(); const kind=state.editing.kind, index=state.editing.index, values=Object.fromEntries(new FormData(event.target)); const error=drawer.querySelector('[data-config-error]'); const store=deviceData(); const rows=kind==='tunnel'?store.tunnels:store.policies;
    const fail=message=>{error.textContent=message;};
    if(kind==='tunnel' && !/^[A-Za-z0-9_-]{1,4}$/.test(values.id)) return fail('隧道ID须为 1 至 4 位字母、数字、下划线或连字符。');
    if(kind==='policy' && values.portId && !/^[A-Za-z0-9]{2}$/.test(values.portId)) return fail('端口策略标识须为两位字母或数字。');
    if(kind==='policy' && (!/^\d+$/.test(values.id)||!Number.isSafeInteger(Number(values.id)))) return fail('策略编号须为非负整数。');
    if(rows.some((row,i)=>i!==index && String(row.id)===values.id && (kind==='tunnel'||row.tunnel===state.tunnel))) return fail('该编号已存在。');
    for(const key of ['localIp','remoteIp','remoteMask','standbyIp','standbyMask','sourceStart','sourceEnd','destStart','destEnd']) {const v=values[key];if(v && !/^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(v)) return fail('请输入有效的 IPv4 地址。');}
    for(const key of ['sourcePort','sourceMax','destPort','destMax']) {const v=values[key];if(v!==undefined && v!=='' && (!/^\d+$/.test(v)||Number(v)<1||Number(v)>65535)) return fail('端口须为 1 至 65535 的整数。');}
    for(const [a,b] of [['sourcePort','sourceMax'],['destPort','destMax']]) if(values[a]!=='' && values[b]!=='' && Number(values[a])>Number(values[b])) return fail('端口起始值不能大于最大值。');
    for (const [key,min,max,title] of [['timeout',10,600,'协商超时'],['retry',2,15,'协商重试次数'],['mtu',100,1500,'路径 MTU'],['replay',8,255,'抗重播窗口大小'],['lifetime',200,4294967295,'硬生存周期']]) { const v=values[key]; if(v && (!/^\d+$/.test(v)||Number(v)<min||Number(v)>max)) return fail(title+'须为 '+min+' 至 '+max+' 的整数。'); }
    if(values.padding && !/^[0-9a-fA-F]{1,2}$/.test(values.padding)) return fail('填充字节须为一至两位十六进制数字。');
    for(const [a,b] of [['sourceStart','sourceEnd'],['destStart','destEnd']]) { if(values[a] && values[b]) { const number = ip => ip.split('.').reduce((n,x)=>n*256+Number(x),0); if(number(values[a])>number(values[b])) return fail('IP 起始地址不能大于终止地址。'); } }
    if(values.time && (!/^\d+$/.test(values.time)||Number(values.time)<1||Number(values.time)>24)) return fail('重新协商时间阈值须为 1 至 24 小时。');
    if(values.packets && (!/^\d+$/.test(values.packets)||Number(values.packets)<10000||Number(values.packets)>1000000000)) return fail('重新协商包数阈值须为 10000 至 1000000000。');
    if(kind==='policy') values.tunnel=state.tunnel;
    const old=index===null?null:rows[index]; if(index===null) rows.push(values); else rows[index]=values;
    if(kind==='tunnel' && old && old.id!==values.id){store.policies.forEach(row=>{if(row.tunnel===old.id)row.tunnel=values.id;});if(state.tunnel===old.id)state.tunnel=values.id;}
    try {localStorage.setItem(storageKey,JSON.stringify(data));} catch (_) {if(index===null)rows.pop();else rows[index]=old;return fail('保存失败，请检查浏览器存储空间。');}
    closeDrawer();
  });
  drawer.addEventListener('keydown',event=>{ if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeDrawer();return;} if(event.key==='Tab'){ const nodes=Array.from(drawer.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')); if(!nodes.length)return; const first=nodes[0], last=nodes[nodes.length-1]; if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();} else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();} } });
})();
