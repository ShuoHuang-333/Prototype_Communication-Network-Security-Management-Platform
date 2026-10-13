(function(){
'use strict';
const D=window.MaintenanceData, key='maintenance-review-v1', empty=()=>({ticketReviews:{},links:{},cases:[],history:[]});
let saved=empty(), storageError='';
function read(){try{const raw=localStorage.getItem(key);if(!raw)return empty();const x=JSON.parse(raw);if(!Array.isArray(x.cases)||!Array.isArray(x.history)||!x.ticketReviews||!x.links)throw Error();return x;}catch{storageError='本地记录读取失败，本次使用初始记录';return empty();}}
saved=read();
const e=v=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const person=id=>D.people.find(p=>p.id===id),asset=id=>D.assets.find(a=>a.id===id);
const ticket=id=>{const t=D.tickets.find(t=>t.id===id);return t?{...t,...saved.ticketReviews[id]}:null;};
const event=id=>D.events.find(x=>x.id===id);
const date=t=>t?t.replace('T',' ').replace('+08:00',''):'未取得';
const rules=[
{id:'OM-01',name:'作业时间',description:'实际操作时间必须处于票面起止时间内（含边界）。会话登录早于开工、空闲连接超时仅作线索，不等同于实际作业越时。',needs:'明确票据关联、有效作业时间、操作时间及可信时钟'},
{id:'OM-02',name:'作业人员',description:'实名关联的操作人员必须属于票面作业人员。共享账号或身份映射缺失时待核实。',needs:'人员唯一标识、堡垒机用户与人员的有效映射'},
{id:'OM-03',name:'地点与对象',description:'按资产台账核对目标资产与票面地点、作业对象。来源IP不能直接证明人员的物理位置。',needs:'票面地点到资产的人工确认映射、目标资产标识'},
{id:'OM-04',name:'任务动作',description:'将确认过的步骤动作与结构化操作动作比对。仅关键词相似、图形录像或输入命令不能独立证明任务执行一致或成功。',needs:'已确认的步骤动作、动作日志及语义映射'},
{id:'OM-05',name:'步骤顺序',description:'只有票据明确要求先后顺序且操作证据完整时才核查顺序；缺少日志不判定漏做。',needs:'明确先后约束、步骤映射、完整的日志时间线'}
];
const linkedTicket=ev=>saved.links[ev.sessionId]?.ticketId||ev.ticketId;
function checks(ev){
 const t=ticket(linkedTicket(ev));
 const r=(rule,state,reason)=>({rule,state,reason});
 if(!t)return rules.slice(0,4).map(x=>r(x.id,'unknown','未关联工作票，需核实票据同步范围及关联关系'));
 const out=[];let begin=Date.parse(t.start),end=Date.parse(t.end),at=Date.parse(ev.time);
 if(!Number.isFinite(begin)||!Number.isFinite(end)||end<begin||!Number.isFinite(at)||!ev.clockTrusted)out.push(r('OM-01','unknown','时间字段或时钟可信状态不足，无法判定'));
 else if(at<begin||at>end){const mins=Math.ceil(Math.abs(at<(begin)?at-begin:at-end)/60000);out.push(r('OM-01','fail',`${at<begin?'提前':'超时'}作业 ${mins} 分钟；规定 ${date(t.start)} 至 ${date(t.end)}`));}
 else out.push(r('OM-01','pass','操作发生于规定作业时段内'));
 if(!ev.personId||!person(ev.personId)||!t.personIds?.length)out.push(r('OM-02','unknown','账号与实名人员的关联证据不足'));
 else out.push(r('OM-02',t.personIds.includes(ev.personId)?'pass':'fail',t.personIds.includes(ev.personId)?'操作人员属于票面人员':'操作人员不在票面人员清单内'));
 if(!t.mappingConfirmed||!t.assetId||!asset(ev.assetId))out.push(r('OM-03','unknown','票面地点/对象映射尚未确认'));
 else out.push(r('OM-03',t.assetId===ev.assetId?'pass':'fail',t.assetId===ev.assetId?'实际目标与票面对象一致':'实际目标资产与票面对象不一致'));
 const step=t.steps.find(s=>s.id===ev.stepId);
 if(!ev.semanticConfirmed||!step||!ev.action)out.push(r('OM-04','unknown','缺少可确认的业务动作或步骤映射'));
 else out.push(r('OM-04',step.action===ev.action?'pass':'fail',step.action===ev.action?'操作动作与对应步骤一致':'实际动作超出对应步骤约定'));
 if(!t.orderRequired)out.push(r('OM-05','na','票面未明确先后约束，本项不适用'));
 else {
  const all=ticketEvents(t.id);
  const complete=t.sequenceEvidenceComplete===true&&all.every(x=>x.clockTrusted&&x.semanticConfirmed&&Number.isFinite(Date.parse(x.time)))&&t.steps.every(s=>all.some(x=>x.stepId===s.id));
  if(!complete)out.push(r('OM-05','unknown','顺序核查所需的完整日志或步骤映射不足'));
  else {const times=t.steps.map(s=>Math.min(...all.filter(x=>x.stepId===s.id).map(x=>Date.parse(x.time))));const ordered=times.every((v,i)=>i===0||v>=times[i-1]);out.push(r('OM-05',ordered?'pass':'fail',ordered?'执行顺序与票面约束一致':'完整操作记录的先后顺序与票面约束不一致'));}
 }
 return out;
}
function verdict(ev){const list=checks(ev);return list.some(x=>x.state==='fail')?'fail':list.some(x=>x.state==='unknown')?'unknown':'pass';}
function ticketEvents(id){return D.events.filter(x=>linkedTicket(x)===id);}
function ticketState(id){const a=ticketEvents(id);return !a.length?'unknown':a.some(x=>verdict(x)==='fail')?'fail':a.some(x=>verdict(x)==='unknown')||ticket(id).steps.some(s=>!a.some(x=>x.stepId===s.id))?'unknown':'pass';}
function write(next){try{localStorage.setItem(key,JSON.stringify(next));saved=next;window.dispatchEvent(new Event('maintenance-updated'));return true;}catch{toast('保存失败：浏览器存储不可用，请导出已有记录后重试');return false;}}
function mutate(fn){const next=JSON.parse(JSON.stringify(saved));fn(next);return write(next);}
const now=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'});
function caseFor(id){return saved.cases.find(c=>c.eventId===id);}
function createCase(id,owner,note){if(caseFor(id))return caseFor(id);const ev=event(id);if(!ev)return null;const c={id:'HC-'+id,eventId:id,ticketId:linkedTicket(ev)||null,state:'待处理',owner,note,created:now(),ruleVersion:'v0.1',ticketSnapshot:ticket(linkedTicket(ev)),sourceSnapshot:JSON.parse(JSON.stringify(ev)),evidence:checks(ev),history:[{time:now(),actor:owner,action:'创建核查',note}]};return mutate(s=>s.cases.push(c))?c:null;}
function advanceCase(id,action,actor,note,evidence){const current=saved.cases.find(c=>c.id===id);if(!current)return false;
 if(action==='submit'&&current.state!=='待处理'||['close','return'].includes(action)&&current.state!=='待复核')return false;
 if(action==='close'&&current.handler===actor){toast('复核人不能与处置人相同');return false;}
 return mutate(s=>{const c=s.cases.find(c=>c.id===id);c.state=action==='submit'?'待复核':action==='close'?'已关闭':'待处理';if(action==='submit'){c.handler=actor;c.handling=note;c.receipt=evidence;}if(action==='close'){c.reviewer=actor;c.closed=now();}c.history.push({time:now(),actor,action:action==='submit'?'提交复核':action==='close'?'复核关闭':'退回处理',note,evidence});});}
function reviewTicket(id,values,actor,reason){return mutate(s=>{s.ticketReviews[id]={...(s.ticketReviews[id]||{}),...values};s.history.push({type:'票据复核',id,actor,reason,time:now(),before:ticket(id),after:values});});}
function linkSession(sid,tid,actor,reason){return mutate(s=>{s.links[sid]={ticketId:tid,actor,reason,time:now()};s.history.push({type:'会话关联',id:sid,ticketId:tid,actor,reason,time:now()});});}
function badge(state,label){const names={fail:'不合规',pass:'比对一致',unknown:'待核实',na:'不适用'};return `<span class="om-badge ${e(state)}">${e(label||names[state]||state)}</span>`;}
function button(action,label,id='',cls='om-link'){return `<button type="button" class="${cls}" data-action="${e(action)}" data-id="${e(id)}">${e(label)}</button>`;}
function table(head,rows){return `<div class="om-table-wrap"><table class="om-table"><thead><tr>${head.map(h=>`<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${head.length}" class="om-empty">当前条件下暂无记录</td></tr>`}</tbody></table></div>`;}
const pagers={};
function paged(name,head,rows){const p=pagers[name]||(pagers[name]={page:1,size:20});const max=Math.max(1,Math.ceil(rows.length/p.size));p.page=Math.min(p.page,max);return table(head,rows.slice((p.page-1)*p.size,p.page*p.size))+pagination(name,rows.length);}
function pagination(name,total){const p=pagers[name]||(pagers[name]={page:1,size:20}),max=Math.max(1,Math.ceil(total/p.size));return `<footer class="om-pagination" data-pager="${e(name)}"><span>总共 ${total} 条数据</span><button aria-label="上一页" data-page-step="-1" ${p.page===1?'disabled':''}>‹</button><b>${p.page}</b><button aria-label="下一页" data-page-step="1" ${p.page>=max?'disabled':''}>›</button><select aria-label="每页条数" data-page-size>${[20,50,100].map(n=>`<option ${p.size===n?'selected':''} value="${n}">${n}条/页</option>`).join('')}</select><label>跳至 <input aria-label="跳转页码" type="number" min="1" max="${max}" value="${p.page}" data-page-jump> 页</label></footer>`;}
function resetPagers(){Object.values(pagers).forEach(p=>p.page=1);}
function toast(msg){let el=document.getElementById('om-toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,4200);}
let lastFocus=null,modalRender=null;
function modal(title,html){const layer=document.getElementById('om-layer');if(layer.hidden)lastFocus=document.activeElement;document.getElementById('om-background').inert=true;document.getElementById('om-dialog-title').textContent=title;document.getElementById('om-dialog-body').innerHTML=html;document.getElementById('om-dialog-body').scrollTop=0;layer.hidden=false;document.getElementById('om-close').focus();}
function close(){document.getElementById('om-layer').hidden=true;document.getElementById('om-background').inert=false;modalRender=null;if(lastFocus?.isConnected)lastFocus.focus();else document.querySelector('main button')?.focus();}
function facts(items){return `<dl class="om-facts">${items.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;}
function eventDetail(id){const ev=event(id);if(!ev)return;const t=ticket(linkedTicket(ev)),c=caseFor(id);modalRender=()=>eventDetail(id);modal('操作证据 · '+id,`<div class="om-dialog-banner">${badge(verdict(ev))}<span>依据：作业核查规则 v0.1（待审定）</span>${c?button('case','查看核查单',c.id):button('create-case','发起核查',id,'om-btn primary')}</div>${facts([['发生时间',e(date(ev.time))],['人员 / 运维账号',e((person(ev.personId)?.name||'实名待确认')+' / '+ev.account)],['目标资产',e(asset(ev.assetId)?.name)],['来源 / 原始记录',e(ev.source+' / '+ev.sourceRecord)],['关联票号',e(t?.id||'未关联')],['会话',button('session',ev.sessionId,ev.sessionId)],['操作内容',e(ev.content)],['执行结果',e(ev.result)]])}<h3>逐项比对</h3>${table(['规则','结果','判断依据'],checks(ev).map(x=>[e(rules.find(r=>r.id===x.rule).name),badge(x.state),`<span class="${x.state==='fail'?'om-fail':''}">${e(x.reason)}</span>`]))}<h3>原始记录</h3><pre>${e(JSON.stringify(ev.raw,null,2))}</pre><p class="om-note">命令已记录不等于执行成功；合规结论与执行结果分别保留。缺少动作日志时无法判断网管业务结果。</p>`);}
function sessionDetail(id){const s=D.sessions.find(x=>x.id===id);if(!s)return;const evs=D.events.filter(x=>x.sessionId===id),tid=saved.links[id]?.ticketId||s.ticketId;modalRender=()=>sessionDetail(id);modal('会话详情 · '+id,`${facts([['会话状态（记录值）',e(s.state)],['连接协议',e(s.protocol)],['人员 / 运维账号',e((person(s.personId)?.name||'实名待确认')+' / '+s.account)],['目标账号',e(s.targetAccount)],['来源 IP',e(s.sourceIP)],['目标资产',e(asset(s.assetId)?.name)],['连接时间',e(s.start+' 至 '+(s.end||'未结束'))],['关联工作票',e(tid||'未关联')]])}<div class="om-actions">${button('link-session','关联工作票',id,'om-btn')}${button('unavailable','查看录像',id,'om-btn')}${button('unavailable','实时监看',id,'om-btn')}${button('unavailable','申请阻断',id,'om-btn')}</div><p class="om-note">录像状态：未取得。会话连接时间仅用于辅助核查，作业时间以实际操作记录为准。</p>${paged('session-events',['操作时间','类型','操作内容','比对结果','操作'],evs.map(x=>[e(date(x.time)),e(typeName(x.kind)),e(x.content),badge(verdict(x)),button('event','证据详情',x.id)]))}`);}
const typeName=k=>({command:'字符命令',file:'文件传输',nms:'网管动作',graphical:'图形操作'}[k]||k);
function rulesDetail(){modal('作业核查规则 · v0.1（待审定）',`<p class="om-note">以下为建议规则，需由业务管理部门审定后用于正式判定。“比对一致”只覆盖已取得证据的核查项，不代表整项作业全面合规。</p>${rules.map(r=>`<section class="om-rule"><h3>${e(r.id+' '+r.name)}</h3><p>${e(r.description)}</p><small>证据前提：${e(r.needs)}</small></section>`).join('')}`);}
function personOptions(){return D.people.map(p=>`<option value="${p.name}">${p.name}</option>`).join('');}
function caseDialog(id){const c=saved.cases.find(x=>x.id===id);if(!c)return;modalRender=()=>caseDialog(id);modal('核查处置 · '+id,`<div class="om-dialog-banner">${badge(c.state)}<span>负责人：${e(c.owner)}</span>${button('event','查看原始操作',c.eventId)}</div><div class="om-process"><span>1 发现差异</span><span>2 核查处理</span><span>3 独立复核</span><span>4 归档关闭</span></div>${facts([['创建时间',e(c.created)],['核查规则版本',e(c.ruleVersion||'v0.1')],['创建时关联票号',e(c.ticketId||'未关联')],['当前关联票号',e(linkedTicket(event(c.eventId))||'未关联')],['核查说明',e(c.note)],['处置结论',e(c.handling||'待填写')],['处置证据',e(c.receipt||'待补充')]])}<h3>创建时的比对证据</h3>${table(['规则','结论','依据'],c.evidence.map(x=>[e(x.rule),badge(x.state),e(x.reason)]))}${c.state!=='已关闭'?`<form id="om-case-form" data-case="${e(id)}"><div class="om-form-grid"><label>${c.state==='待处理'?'处置人':'复核人'}<select name="actor">${personOptions()}</select></label><label>操作<select name="transition">${c.state==='待处理'?'<option value="submit">提交复核</option>':'<option value="close">复核通过并关闭</option><option value="return">退回处理</option>'}</select></label><label class="wide">${c.state==='待处理'?'处置结论':'复核意见'}<textarea name="note" required maxlength="1000"></textarea></label><label class="wide">证据编号 / 核查记录<input name="evidence" required maxlength="300"></label></div><p class="om-form-error" role="alert"></p><div class="om-form-footer">${button('close','取消','','om-btn')}<button class="om-btn primary" type="submit">保存</button></div></form>`:''}<h3>处置留痕</h3><ol class="om-timeline">${c.history.map(h=>`<li><strong>${e(h.action)} · ${e(h.actor)}</strong><time>${e(h.time)}</time><p>${e(h.note)}</p>${h.evidence?`<small>证据：${e(h.evidence)}</small>`:''}</li>`).join('')}</ol>`);}
function createDialog(id){const c=caseFor(id);if(c){caseDialog(c.id);return;}modal('发起核查 · '+id,`<p class="om-note">核查单保留当前比对依据；补充票据关联或修正解析后，原始操作与历史证据仍可追溯。</p><form id="om-create-form" data-event="${e(id)}"><div class="om-form-grid"><label>负责人<select name="owner">${personOptions()}</select></label><label class="wide">核查说明<textarea name="note" required maxlength="1000"></textarea></label></div><p class="om-form-error" role="alert"></p><div class="om-form-footer">${button('close','取消','','om-btn')}<button type="submit" class="om-btn primary">创建核查单</button></div></form>`);}
function linkDialog(id){modal('关联工作票 · '+id,`<form id="om-link-form" data-session="${e(id)}"><div class="om-form-grid"><label class="wide">工作票<select name="ticket">${D.tickets.map(t=>`<option value="${t.id}">${e(t.id+' · '+t.title)}</option>`).join('')}</select></label><label>确认人<select name="actor">${personOptions()}</select></label><label class="wide">关联依据<textarea name="reason" required maxlength="500"></textarea></label></div><p class="om-note">仅时间重合不能证明属于同一作业。请核实人员、任务和目标后确认关联。</p><p class="om-form-error" role="alert"></p><div class="om-form-footer">${button('close','取消','','om-btn')}<button class="om-btn primary">确认关联</button></div></form>`);}
function exportRows(rows,name){const csv='\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x??'').replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已导出当前筛选范围');}
function scale(){const vp=document.getElementById('prototype-viewport'),s=Math.max(.68,Math.min(vp.clientWidth/1920,vp.clientHeight/1080));document.getElementById('prototype-stage').style.cssText=`width:${1920*s}px;height:${1080*s}px`;document.getElementById('prototype-canvas').style.transform=`scale(${s})`;}
function init(render,handler){window.addEventListener('resize',scale);scale();if(storageError)toast(storageError);
 document.addEventListener('click',ev=>{const step=ev.target.closest('[data-page-step]');if(step){const p=pagers[step.closest('[data-pager]').dataset.pager];p.page=Math.max(1,p.page+Number(step.dataset.pageStep));if(!document.getElementById('om-layer').hidden&&modalRender)modalRender();else render();return;}
 const b=ev.target.closest('[data-action]');if(!b)return;const id=b.dataset.id,action=b.dataset.action;
 const common={event:()=>eventDetail(id),session:()=>sessionDetail(id),rules:rulesDetail,close,unavailable:()=>toast('暂不可用'),case:()=>caseDialog(id),'create-case':()=>createDialog(id),'link-session':()=>linkDialog(id)};
 if(common[action])common[action]();else handler?.(action,id,b);
 });
 document.addEventListener('change',ev=>{const wrap=ev.target.closest('[data-pager]');if(!wrap)return;const p=pagers[wrap.dataset.pager];if(ev.target.matches('[data-page-size]')){p.size=Number(ev.target.value);p.page=1;}else if(ev.target.matches('[data-page-jump]'))p.page=Math.max(1,Math.min(Number(ev.target.max),Math.floor(Number(ev.target.value)||1)));else return;if(!document.getElementById('om-layer').hidden&&modalRender)modalRender();else render();});
 document.addEventListener('submit',ev=>{const form=ev.target;if(!['om-case-form','om-create-form','om-link-form'].includes(form.id))return;ev.preventDefault();const f=Object.fromEntries(new FormData(form));if(Object.values(f).some(x=>!String(x).trim())){form.querySelector('.om-form-error').textContent='请完整填写内容，不能只输入空格';return;}
 if(form.id==='om-create-form'){const c=createCase(form.dataset.event,f.owner,f.note.trim());if(c)caseDialog(c.id);}
 if(form.id==='om-case-form'){const c=saved.cases.find(c=>c.id===form.dataset.case);if(f.transition==='close'&&c.handler===f.actor){form.querySelector('.om-form-error').textContent='复核人不能与处置人相同';return;}if(advanceCase(c.id,f.transition,f.actor,f.note.trim(),f.evidence.trim()))caseDialog(c.id);}
 if(form.id==='om-link-form'&&linkSession(form.dataset.session,f.ticket,f.actor,f.reason.trim()))sessionDetail(form.dataset.session);
 });
 document.addEventListener('keydown',ev=>{if(document.getElementById('om-layer').hidden)return;if(ev.key==='Escape'){ev.preventDefault();close();}if(ev.key==='Tab'){const all=[...document.querySelectorAll('#om-layer button,#om-layer input,#om-layer select,#om-layer textarea')].filter(x=>!x.disabled&&x.getClientRects().length);const first=all[0],last=all.at(-1);if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus();}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();}}});
 window.addEventListener('maintenance-updated',render);window.addEventListener('storage',ev=>{if(ev.key===key){saved=read();render();if(modalRender)modalRender();}});render();
}
window.OM={D,e,person,asset,ticket,event,date,rules,linkedTicket,checks,verdict,ticketEvents,ticketState,caseFor,createCase,advanceCase,reviewTicket,linkSession,badge,button,table,paged,pagination,pagers,resetPagers,toast,modal,close,facts,eventDetail,sessionDetail,typeName,rulesDetail,caseDialog,personOptions,exportRows,init,get saved(){return saved;}};
})();
