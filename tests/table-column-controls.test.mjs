import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_PATH||'happy-dom');
const w=new Window({url:'http://columns.test'});let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
try{
 w.document.write('<main><table></table></main>');
 for(const file of ['shared/table-filter-popover.js','shared/table-column-controls.js'])w.eval(fs.readFileSync(file,'utf8'));
 const rows=Array.from({length:85},(_,i)=>({id:i,name:'设备'+i,value:i===84?null:i}));
 const ctrl=w.TableColumnControls.create([{label:'名称',key:'name'},{label:'数值',key:'value',kind:'number',sortable:true}]);
 let table=w.document.querySelector('table');let result;
 function render(){result=ctrl.apply(rows);table.innerHTML=ctrl.header()+'<tbody>'+result.slice(0,20).map(r=>'<tr><td>'+r.name+'</td><td>'+r.value+'</td></tr>').join('')+'</tbody>';ctrl.bind(table,render);}
 render();eq(result.length,85);eq(table.querySelectorAll('[data-tcc-sort]').length,1);
 table.querySelector('[data-tcc-sort="1"]').click();eq(result[0].value,0);eq(result.at(-1).value,null);
 table.querySelector('[data-tcc-sort="1"]').click();eq(result[0].value,83);eq(result.at(-1).value,null);
 table.querySelector('[data-tcc-filter="0"]').click();let form=w.document.querySelector('form');form.elements.keyword.value='设备8';form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));eq(result.map(r=>r.id),[83,82,81,80,8,84]);
 table.querySelector('[data-tcc-filter="1"]').click();form=w.document.querySelector('form');form.elements.keyword.value='82';form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));eq(result.map(r=>r.id),[82]);
 table.querySelector('[data-tcc-filter="1"]').click();form=w.document.querySelector('form');form.querySelector('[data-tcc-reset]').click();eq(result.length,85);eq(result[0].id,0);
 table.querySelector('[data-tcc-filter="0"]').click();form=w.document.querySelector('form');form.elements.keyword.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));eq(w.document.querySelector('form'),null);
 // Semantic controls: a large scoped result, multi-select OR, cross-field AND,
 // literal substring search, inclusive dates, invalid ranges and empty selection.
 const replacement=w.document.createElement('table');table.replaceWith(replacement);table=replacement;
 const semantic=w.TableColumnControls.create([
   {label:'类别',key:'category',filterKind:'enum'},
   {label:'说明',key:'text',filterKind:'text'},
   {label:'时间',key:'time',filterKind:'date',sortable:true},
   {label:'数值',key:'amount',kind:'number',filterKind:false,sortable:true}
 ]);
 const scoped=Array.from({length:85},(_,i)=>({category:i===84?'仅末页':i%2?'A':'B',text:i===84?' Tail KEYword ':'common '+i,time:i===84?'未取得':i===0?'2026-10-01 00:00:00':i===1?'2026-10-01 23:59:59':'2026-10-02 00:00:00',amount:i}));
 function show(){result=semantic.apply(scoped);table.innerHTML=semantic.header()+'<tbody></tbody>';semantic.bind(table,show);}
 show();eq(table.querySelectorAll('[data-tcc-kind="enum"]').length,1);eq(table.querySelectorAll('[data-tcc-kind="text"]').length,1);eq(table.querySelectorAll('[data-tcc-kind="date"]').length,1);eq(table.querySelectorAll('[data-tcc-filter]').length,3);
 const open=i=>{table.querySelector('[data-tcc-filter="'+i+'"]').click();return w.document.querySelector('form');};
 const submit=f=>f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 form=open(0);eq([...form.querySelectorAll('[name="choices"]')].map(i=>i.value).includes('仅末页'),true);
 form.querySelector('[data-tcc-option-search]').value='末页';form.querySelector('[data-tcc-option-search]').dispatchEvent(new w.Event('input',{bubbles:true}));eq([...form.querySelectorAll('[data-tcc-option]')].filter(i=>!i.hidden).length,1);
 form.querySelectorAll('[name="choices"]').forEach(i=>{i.checked=['A','仅末页'].includes(i.value);});submit(form);eq(result.length,43);
 form=open(1);form.elements.keyword.value='  KEYword  ';submit(form);eq(result.length,1);eq(result[0].category,'仅末页');
 form=open(0);form.querySelector('[data-tcc-clear]').click();eq(result.length,1);
 form=open(1);form.querySelector('[data-tcc-reset]').click();eq(result.length,85);
 form=open(0);submit(form);eq(result.length,85);form=open(1);form.elements.keyword.value='完全不存在';submit(form);eq(result.length,0);form=open(1);form.querySelector('[data-tcc-clear]').click();eq(result.length,85);
 form=open(2);form.elements.from.value='2026-10-01';form.elements.to.value='2026-10-01';submit(form);eq(result.length,2);eq(result[1].time,'2026-10-01 23:59:59');
 form=open(2);form.elements.from.value='2026-10-03';form.elements.to.value='2026-10-01';submit(form);eq(w.document.querySelector('form'),form);eq(result.length,2);eq(form.querySelector('[data-tcc-error]').textContent.includes('开始日期不能晚于'),true);
 form.querySelector('[data-tcc-reset]').click();eq(result.length,85);
 const toolbar=w.document.createElement('button');toolbar.textContent='筛选';table.before(toolbar);semantic.bindToolbar(toolbar,table,show);
 toolbar.click();eq(w.document.querySelectorAll('[data-tcc-field]').length,3);
 w.document.querySelector('[data-tcc-field="0"]').click();form=w.document.querySelector('form');eq(form.querySelectorAll('[data-tcc-back]').length,1);
 form.querySelectorAll('[name="choices"]').forEach(input=>input.checked=input.value==='A');submit(form);eq(result.length,42);eq(Array.from(semantic.getFilter(0)),['A']);
 const copied=semantic.getFilter(0);copied.push('B');eq(Array.from(semantic.getFilter(0)),['A']);eq(semantic.conditions()[0].text,'A');
 toolbar.click();eq(w.document.querySelector('[data-tcc-field="0"]').classList.contains('is-active'),true);
 w.document.querySelector('[data-tcc-field="1"]').click();w.document.querySelector('[data-tcc-back]').click();eq(w.document.querySelectorAll('[data-tcc-menu]').length,1);
 w.document.querySelector('[data-tcc-field="1"]').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));eq(w.document.activeElement,toolbar);
 semantic.setFilter(0,null);eq(semantic.apply(scoped).length,85);
 const defaults=w.TableColumnControls.create([{label:'数值',key:'amount',kind:'number',filterKind:false,sortable:true}],{defaultSort:{index:0,direction:'desc'}});
 eq(defaults.apply(scoped)[0].amount,84);defaults.setFilter(0,'10');defaults.reset();eq(defaults.apply(scoped)[0].amount,84);
 const grouped=[{id:1,roles:['Master','Backup']},{id:2,roles:['Master']},{id:3,roles:['未取得']}];
 const multi=w.TableColumnControls.create([{label:'主备角色',filterKind:'enum',enumValues:row=>row.roles}]);
 multi.setFilter(0,['Backup']);eq(multi.apply(grouped).map(row=>row.id),[1]);
 multi.setFilter(0,['Backup','未取得']);eq(multi.apply(grouped).map(row=>row.id),[1,3]);
 multi.reset();multi.apply(grouped);
 const multiTable=w.document.createElement('table');w.document.querySelector('main').appendChild(multiTable);multiTable.innerHTML=multi.header();multi.bind(multiTable,()=>{});
 multiTable.querySelector('[data-tcc-filter]').click();form=w.document.querySelector('form');
 eq([...form.querySelectorAll('[name="choices"]')].map(input=>input.value).sort(),['Backup','Master','未取得'].sort());
 multi.close(false);
 console.log(JSON.stringify({checks,scope:'Shared column filter/sort, full result before pagination, numeric and missing values',errors:0}));
}finally{w.happyDOM.abort();}
