/* Screenshot-derived records and browser-local interactions; no authentication or account provisioning. */
(function () {
  'use strict';
  const ui = window.SystemManagementUI;
  const esc = ui.esc;
  const storageKey = window.SystemManagementUsers.storageKey;
  const seed = window.SystemManagementUsers.initial();
  const fields = [
    {label:'',controls:false}, {label:'序号',controls:false},
    {label:'账号',key:'account',filterKind:'text',sortable:true},
    {label:'姓名',key:'name',filterKind:'text'},
    {label:'部门',key:'department',filterKind:'text'},
    {label:'联系方式',key:'phone',filterKind:'text'},
    {label:'角色',key:'role',filterKind:'enum'},
    {label:'IP白名单',key:'whitelist',filterKind:'text',value:row=>row.whitelist || '不限制'},
    {label:'最近登录IP',key:'loginIp',filterKind:'text'},
    {label:'用户证书',key:'certificate',filterKind:'text',value:row=>row.certificate || '-'},
    {label:'状态',key:'status',filterKind:'enum'},
    {label:'最近登录时间',key:'loginTime',filterKind:'date',sortable:true},
    {label:'密码过期时间',key:'expiresAt',filterKind:'date',sortable:true},
    {label:'操作',controls:false}
  ];
  const columns = window.TableColumnControls.create(fields);
  const table = document.querySelector('[data-user-table]');
  const selected = new Set();
  let records = loadRecords(), page = 1, size = 20, current = [], filterMenu = null, menuTrigger = null, menuOutside = null;

  function loadRecords() { return window.SystemManagementUsers.list(); }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(records)); return true; }
    catch (_) { ui.notify('当前浏览器无法保存修改，刷新后修改将丢失。'); return false; }
  }
  function statusMarkup(value) {
    return '<span class="sm-status' + (value === '停用' ? ' is-disabled' : '') + '"><i aria-hidden="true"></i>' + esc(value) + '</span>';
  }
  function timeMarkup(value) {
    if (!value) return '-';
    const parts = value.split(' ');
    return '<span class="um-time"><span>'+esc(parts[0])+'</span><span>'+esc(parts[1] || '')+'</span></span>';
  }
  function actionButton(action, label, icon, id, extra) {
    return '<button type="button" class="sm-icon-button '+(extra || '')+'" data-user-action="'+action+'" data-user-id="'+esc(id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+ui.icon(icon)+'</button>';
  }
  function render() {
    closeFilterMenu(false);
    const result = columns.apply(records);
    const pages = Math.max(1, Math.ceil(result.length / size));
    page = Math.max(1, Math.min(page, pages));
    current = result.slice((page - 1) * size, page * size);
    const oldHead = table.querySelector('thead');
    if (oldHead) oldHead.remove();
    table.querySelector('colgroup').insertAdjacentHTML('afterend', columns.header().replace('<th scope="col"></th>', '<th scope="col"><input type="checkbox" data-user-select-page aria-label="选择当前页用户"></th>'));
    table.querySelector('tbody').innerHTML = current.length ? current.map((row, index) => '<tr'+(selected.has(row.id)?' class="is-selected"':'')+' data-user-row="'+esc(row.id)+'">' +
      '<td><input type="checkbox" data-user-select="'+esc(row.id)+'" aria-label="选择用户 '+esc(row.account)+'"'+(selected.has(row.id)?' checked':'')+'></td>'+
      '<td>'+((page-1)*size+index+1)+'</td><td>'+esc(row.account)+'</td><td>'+esc(row.name)+'</td><td>'+esc(row.department || '-')+'</td><td>'+esc(row.phone || '-')+'</td><td>'+esc(row.role)+'</td><td>'+esc(row.whitelist || '不限制')+'</td><td>'+esc(row.loginIp || '-')+'</td><td>'+esc(row.certificate || '-')+'</td><td>'+statusMarkup(row.status)+'</td><td>'+timeMarkup(row.loginTime)+'</td><td>'+timeMarkup(row.expiresAt)+'</td>'+
      '<td><div class="um-actions">'+actionButton('view','查看用户 '+row.account,'eye',row.id)+actionButton('delete','删除用户 '+row.account,'trash',row.id,'um-delete')+actionButton('edit','编辑用户 '+row.account,'edit',row.id)+
      '<button type="button" class="sm-icon-button um-disabled-action" data-user-unavailable aria-label="暂不可用" title="暂不可用"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="5" width="14" height="14"/><rect x="9" y="9" width="6" height="6"/></svg></button></div></td></tr>').join('') :
      '<tr><td colspan="14" class="sm-empty">当前条件下没有用户</td></tr>';
    columns.bind(table, () => { page=1; selected.clear(); render(); document.querySelector('[data-user-scroll]').scrollTop=0; });
    ui.pager(document.querySelector('[data-user-pagination]'), {total:result.length,page,size,onChange(nextPage,nextSize){page=nextPage;size=nextSize;selected.clear();render();document.querySelector('[data-user-scroll]').scrollTop=0;}});
    syncSelection();
  }
  function syncSelection() {
    const selectPage = table.querySelector('[data-user-select-page]');
    const count = current.filter(row=>selected.has(row.id)).length;
    selectPage.checked = current.length > 0 && count === current.length;
    selectPage.indeterminate = count > 0 && count < current.length;
    selectPage.disabled = !current.length;
    document.querySelector('[data-user-selection]').textContent = selected.size ? '已选择 '+selected.size+' 项' : '';
    document.querySelectorAll('[data-user-batch]').forEach(button => {
      const action=button.dataset.userBatch;
      button.disabled = action === 'delete' ? !selected.size : !records.some(row=>selected.has(row.id) && row.status !== (action === 'enable' ? '正常' : '停用'));
    });
    table.querySelectorAll('[data-user-row]').forEach(row=>row.classList.toggle('is-selected',selected.has(row.dataset.userRow)));
  }
  function focusAfterMutation(trigger) {
    const replacement = trigger?.dataset.userAction ? Array.from(table.querySelectorAll('[data-user-action]')).find(button => button.dataset.userId === trigger.dataset.userId && button.dataset.userAction === trigger.dataset.userAction) : trigger;
    const target = replacement?.isConnected && !replacement.disabled ? replacement : document.querySelector('[data-user-create]');
    target.focus({preventScroll:true});
  }
  function formField(label, name, value, options) {
    options = options || {};
    const required = options.required ? ' required' : '';
    const attrs = ' name="'+name+'" aria-label="'+esc(label)+'"'+required+(options.maxLength?' maxlength="'+options.maxLength+'"':'')+(options.type==='datetime-local'?' step="1"':'');
    const input = options.select ? '<select'+attrs+'>'+options.select.map(item=>'<option value="'+esc(item)+'"'+(item===value?' selected':'')+'>'+esc(item)+'</option>').join('')+'</select>' : options.multiline ? '<textarea'+attrs+' rows="2">'+esc(value || '')+'</textarea>' : '<input type="'+(options.type || 'text')+'"'+attrs+' value="'+esc(value || '')+'"'+(options.readonly?' readonly':'')+'>';
    return '<label class="sm-field'+(options.wide?' um-field-wide':'')+'"><span>'+esc(label)+(options.required?' <span aria-hidden="true">*</span>':'')+'</span>'+input+(options.hint?'<small>'+esc(options.hint)+'</small>':'')+'</label>';
  }
  function editUser(row, trigger) {
    columns.close(false);closeFilterMenu(false);
    const isNew = !row;
    const item = row || {account:'',name:'',department:'',phone:'',role:'',whitelist:'',certificate:'',expiresAt:'',status:'正常'};
    const roles = [...new Set(['请选择',...seed.map(r=>r.role),...records.map(r=>r.role)])];
    const html = '<div class="sm-form">'+
      formField('账号','account',item.account,{required:true,maxLength:40,readonly:!isNew})+
      formField('姓名','name',item.name,{required:true,maxLength:40})+
      formField('部门','department',item.department,{maxLength:80})+
      formField('联系方式','phone',item.phone,{type:'tel',maxLength:32})+
      formField('角色','role',item.role || '请选择',{required:true,select:roles})+
      formField('状态','status',item.status,{select:['正常','停用']})+
      formField('用户证书','certificate',item.certificate,{maxLength:120})+
      formField('密码过期时间','expiresAt',item.expiresAt ? item.expiresAt.replace(' ','T') : '',{type:'datetime-local'})+
      formField('IP白名单','whitelist',item.whitelist,{multiline:true,wide:true,maxLength:1000,hint:'多个 IP 地址用逗号分隔；留空表示不限制。'})+
      '<p class="sm-form-error um-field-wide" data-user-form-error role="alert"></p></div>';
    ui.modal({title:isNew?'新建用户':'编辑用户',html,trigger,width:860,submitLabel:'保存',onSubmit(form,api){
      const values = Object.fromEntries(new FormData(form));
      Object.keys(values).forEach(key=>values[key]=String(values[key]).trim());
      let error='',invalid='';
      if (!values.account) {error='请输入账号。';invalid='account';}
      else if (records.some(other=>other.id!==item.id && other.account.toLocaleLowerCase()===values.account.toLocaleLowerCase())) {error='该账号已存在，请更换账号。';invalid='account';}
      else if (!values.name) {error='请输入姓名。';invalid='name';}
      else if (!values.role || values.role==='请选择') {error='请选择角色。';invalid='role';}
      else if (values.phone && !/^[+\d()\-\s]{3,32}$/.test(values.phone)) {error='联系方式只能包含数字、加号、括号、空格或短横线。';invalid='phone';}
      else if (values.whitelist && !values.whitelist.split(/[,，\s]+/).filter(Boolean).every(validIp)) {error='IP白名单请输入有效的 IPv4 地址，多个地址用逗号分隔。';invalid='whitelist';}
      if (error) {form.querySelector('[data-user-form-error]').textContent=error;form.elements.namedItem(invalid)?.focus();return;}
      const updated = {...item,...values,expiresAt:values.expiresAt ? values.expiresAt.replace('T',' ')+(values.expiresAt.length===16?':00':'') : ''};
      if (isNew) {updated.id='user-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);updated.loginIp='';updated.loginTime='';records.unshift(updated);}
      else records=records.map(other=>other.id===item.id?updated:other);
      const saved=persist();selected.clear();render();api.close();focusAfterMutation(trigger);if(saved)ui.notify(isNew?'用户已新增。':'用户信息已保存。');
    }});
  }
  function validIp(value) {
    const parts=value.split('.');return parts.length===4 && parts.every(part=>/^\d{1,3}$/.test(part) && Number(part)>=0 && Number(part)<=255);
  }
  function viewUser(row, trigger) {
    columns.close(false);closeFilterMenu(false);
    const html = '<dl class="um-details">'+fields.filter(f=>f.key).map(field=>'<div><dt>'+esc(field.label)+'</dt><dd>'+(field.key==='status'?statusMarkup(row.status):esc(field.key==='whitelist'?row.whitelist || '不限制':row[field.key] || '-'))+'</dd></div>').join('')+'</dl>';
    ui.modal({title:'用户详情',html,trigger,width:980});
  }
  function confirmAction(action, targets, trigger) {
    if (!targets.length) return;
    columns.close(false);closeFilterMenu(false);
    const verb = {delete:'删除',enable:'启用',disable:'停用'}[action];
    const applicable=action==='delete'?targets:targets.filter(row=>row.status!==(action==='enable'?'正常':'停用'));
    if(!applicable.length){ui.notify('所选用户已处于目标状态。');return;}
    ui.modal({title:verb+'用户',trigger,width:600,danger:action==='delete',submitLabel:verb,html:'<p>确定'+verb+'以下 '+applicable.length+' 个用户？'+(action==='delete'?'删除后将从用户列表中移除。':'')+'</p><div class="um-confirm-list">'+applicable.map(row=>esc(row.account)+'（'+esc(row.name)+'）').join('<br>')+'</div>',onSubmit(_form,api){
      const ids=new Set(applicable.map(row=>row.id));
      records=action==='delete'?records.filter(row=>!ids.has(row.id)):records.map(row=>ids.has(row.id)?{...row,status:action==='enable'?'正常':'停用'}:row);
      const saved=persist();selected.clear();render();api.close();focusAfterMutation(trigger);if(saved)ui.notify('已'+verb+' '+applicable.length+' 个用户。');
    }});
  }
  function closeFilterMenu(restore) {
    if(!filterMenu)return;
    window.TableFilterPopover.close(filterMenu);filterMenu.remove();filterMenu=null;
    menuTrigger?.setAttribute('aria-expanded','false');
    if(menuOutside){document.removeEventListener('pointerdown',menuOutside,true);menuOutside=null;}
    if(restore)menuTrigger?.focus({preventScroll:true});
  }
  function openFilterMenu(trigger) {
    if(filterMenu){closeFilterMenu(true);return;}
    columns.close(false);menuTrigger=trigger;filterMenu=document.createElement('section');filterMenu.className='table-header-filter-panel um-filter-menu';
    filterMenu.innerHTML='<header class="table-header-filter-title"><strong>筛选字段</strong><button type="button" data-user-menu-close>关闭</button></header><div class="um-filter-list">'+fields.map((f,i)=>f.key?'<button type="button" data-user-filter-field="'+i+'">'+esc(f.label)+'</button>':'').join('')+'</div>';
    document.querySelector('main').appendChild(filterMenu);trigger.setAttribute('aria-expanded','true');
    filterMenu.addEventListener('click',event=>{
      if(event.target.closest('[data-user-menu-close]')){closeFilterMenu(true);return;}
      const option=event.target.closest('[data-user-filter-field]');if(!option)return;
      const index=option.dataset.userFilterField;closeFilterMenu(false);
      const headerButton=table.querySelector('[data-tcc-filter="'+index+'"]');
      headerButton?.scrollIntoView({block:'nearest',inline:'nearest'});headerButton?.click();
    });
    filterMenu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeFilterMenu(true);}});
    menuOutside=event=>{if(filterMenu && !filterMenu.contains(event.target) && !trigger.contains(event.target))closeFilterMenu(false);};
    document.addEventListener('pointerdown',menuOutside,true);
    window.TableFilterPopover.open(filterMenu,trigger,{width:340,maxHeight:420});filterMenu.querySelector('button')?.focus({preventScroll:true});
  }
  function decorateToolbar() {
    const icons = [['[data-user-create]','plus'],['[data-user-batch="delete"]','trash'],['[data-user-batch="enable"]','enable'],['[data-user-batch="disable"]','disable'],['[data-user-refresh]','refresh'],['[data-user-reset]','reset'],['[data-user-filter]','filter']];
    icons.forEach(([selector,icon])=>{const button=document.querySelector(selector);button.insertAdjacentHTML('afterbegin',ui.icon(icon));});
  }
  table.addEventListener('change',event=>{
    if(event.target.matches('[data-user-select-page]')) current.forEach(row=>event.target.checked?selected.add(row.id):selected.delete(row.id));
    else if(event.target.matches('[data-user-select]')) event.target.checked?selected.add(event.target.dataset.userSelect):selected.delete(event.target.dataset.userSelect);
    else return;
    table.querySelectorAll('[data-user-select]').forEach(input=>{input.checked=selected.has(input.dataset.userSelect);});syncSelection();
  });
  table.addEventListener('click',event=>{
    if(event.target.closest('[data-user-unavailable]')){ui.notify('此操作暂不可用。');return;}
    const button=event.target.closest('[data-user-action]');if(!button)return;
    const row=records.find(record=>record.id===button.dataset.userId);if(!row)return;
    if(button.dataset.userAction==='view')viewUser(row,button);
    else if(button.dataset.userAction==='edit')editUser(row,button);
    else if(button.dataset.userAction==='delete')confirmAction('delete',[row],button);
  });
  document.querySelector('[data-user-create]').addEventListener('click',event=>editUser(null,event.currentTarget));
  document.querySelectorAll('[data-user-batch]').forEach(button=>button.addEventListener('click',()=>confirmAction(button.dataset.userBatch,records.filter(row=>selected.has(row.id)),button)));
  document.querySelector('[data-user-refresh]').addEventListener('click',()=>{columns.close(false);records=loadRecords();selected.clear();render();ui.notify('用户列表已刷新。');});
  document.querySelector('[data-user-reset]').addEventListener('click',()=>{columns.close(false);columns.reset();page=1;selected.clear();render();document.querySelector('[data-user-scroll]').scrollTop=0;});
  document.querySelector('[data-user-filter]').addEventListener('click',event=>openFilterMenu(event.currentTarget));
  window.addEventListener('storage',event=>{if(event.key===storageKey){records=loadRecords();selected.clear();render();}});
  decorateToolbar();render();
}());
