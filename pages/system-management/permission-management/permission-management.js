/* Read-only permission views. No grant mutations, account writes or service calls. */
(function () {
  'use strict';
  const ui = window.SystemManagementUI, esc = ui.esc, data = window.PermissionManagementData;
  const usersModel = window.SystemManagementUsers;
  const panel = document.querySelector('[data-permission-panel]');
  const pageLabels = new Map(window.PlatformNavigation.navigation.flatMap(group => group.pageId && !group.children.length ? [group] : group.children).map(item => [item.pageId, item.label]));
  const state = { tab:'role', role:'system-admin', category:null, user:'user-1', application:'gateway', userSearch:'', applicationSearch:'', groups:new Set(['system','security','audit']) };
  let users = usersModel.list();
  if (!users.some(row => row.id === state.user)) state.user = null;
  const icon = name => {
    const paths = {
      globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5h14M5 17.5h14"/>',
      user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>',
      application:'<path d="m12 2 9 5v10l-9 5-9-5V7zM12 7l4 2v6l-4 2-4-2V9zM3 7l5 2m8 0 5-2M12 17v5"/>',
      down:'<path d="m6 9 6 6 6-6"/>',
      right:'<path d="m9 5 7 7-7 7"/>',
      search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
  };
  function readonlyCheck(label, checked, attributes) {
    return '<input class="permission-checkbox" type="checkbox" disabled aria-label="'+esc(label)+'"'+(checked?' checked':'')+(attributes?' '+attributes:'')+'>';
  }
  function unknownMark() { return '<span class="permission-unknown-mark" aria-label="权限状态未取得">—</span>'; }
  function empty(message) {
    return '<div class="permission-empty"><svg viewBox="0 0 84 72" fill="none" aria-hidden="true"><path d="m16 32 26-12 26 12v25L42 69 16 57z" fill="currentColor" opacity=".10"/><path d="m16 32 26 12 26-12M42 44v25M16 32v25l26 12 26-12V32M16 32l-9 9 26 12 9-9 9 9 26-12-9-9" stroke="currentColor" stroke-width="1.5"/><path d="M31 30V8h25v22M36 14h14m-14 6h10" stroke="currentColor" stroke-width="1.5"/></svg><p>'+esc(message)+'</p></div>';
  }
  function column(title, content, scrollId, extra) {
    return '<section class="permission-column"'+(extra?' '+extra:'')+'><h2 class="permission-column-title">'+esc(title)+'</h2><div class="permission-column-scroll" data-permission-scroll="'+scrollId+'">'+content+'</div></section>';
  }
  const connector = '<div class="permission-connector" aria-hidden="true"></div>';
  function roleList() {
    return '<div class="permission-selector-list">'+data.roleGroups.map(group => {
      const open = state.groups.has(group.id);
      return '<section class="permission-role-group" data-role-group-section="'+group.id+'"><button type="button" class="permission-role-heading" data-role-group="'+group.id+'" aria-expanded="'+open+'" aria-controls="permission-roles-'+group.id+'"><span class="permission-group-icon">'+icon('globe')+'</span><span>'+esc(group.label)+'</span>'+icon('down')+'</button><div class="permission-role-children" id="permission-roles-'+group.id+'"'+(open?'':' hidden')+'>'+group.roles.map(role => '<button type="button" class="permission-role-card'+(state.role===role.id?' is-selected':'')+'" data-role-id="'+role.id+'" aria-pressed="'+(state.role===role.id)+'"><span class="permission-role-badge">'+esc(group.badge)+'</span><span>'+esc(role.label)+'</span></button>').join('')+'</div></section>';
    }).join('')+'</div>';
  }
  function categoryList() {
    const known = state.role === 'system-admin';
    return '<div class="permission-function-list">'+data.categories.map(item => '<section class="permission-function-row'+(state.category===item.id?' is-selected':'')+'"><div class="permission-function-heading">'+(known?readonlyCheck(item.label+'功能权限，已授权',true,'data-permission-category-check="'+item.id+'"'):unknownMark())+'<button type="button" data-permission-category="'+item.id+'" aria-pressed="'+(state.category===item.id)+'">'+esc(item.label)+'</button></div><p>'+(known?'已授权该应用下全部现有及后续功能':'权限状态未取得')+'</p></section>').join('')+'</div>';
  }
  function functionDetails() {
    const category = data.categories.find(item => item.id === state.category);
    if (!category) return empty('请选择功能权限');
    const known = state.role === 'system-admin';
    return '<ul class="permission-tree" aria-label="'+esc(category.label)+'功能权限"><li class="permission-tree-root">'+esc(category.label)+'<ul class="permission-tree-leaves">'+category.pages.map(id => '<li class="permission-tree-leaf" data-permission-function="'+esc(id)+'">'+(known?readonlyCheck((pageLabels.get(id)||id)+'功能权限，已授权',true,'data-page-id="'+esc(id)+'"'):unknownMark())+'<span>'+esc(pageLabels.get(id)||id)+'</span>'+(known?'':'<span class="permission-tree-status">未取得</span>')+'</li>').join('')+'</ul></li></ul>';
  }
  function roleView() {
    const category = data.categories.find(item => item.id === state.category);
    const detailsTitle = category ? category.label+'功能权限' : '请选择功能权限';
    panel.dataset.permissionObjectKnown = String(state.role==='system-admin');
    return column('角色',roleList(),'role-list')+connector+column('功能权限',categoryList(),'category-list')+connector+column(detailsTitle,functionDetails(),'role-detail','data-permission-detail');
  }
  function selectedObject() {
    return state.tab === 'user' ? users.find(row => row.id === state.user) : data.applications.find(row => row.id === state.application);
  }
  function objectRows() {
    const kind = state.tab, keyword = state[kind+'Search'].trim().toLocaleLowerCase();
    const source = kind === 'user' ? users : data.applications;
    return source.filter(row => !keyword || (kind === 'user' ? row.account+' '+row.name : row.label+' '+row.description).toLocaleLowerCase().includes(keyword));
  }
  function objectList() {
    const kind = state.tab, source = objectRows();
    if (!source.length) return '<p class="permission-list-empty">未找到匹配'+(kind==='user'?'用户':'应用')+'</p>';
    return '<div class="permission-selector-list">'+source.map(row => {
      const label = kind === 'user' ? '账号: '+row.account : row.label;
      const description = kind === 'user' ? row.name : row.description;
      return '<button type="button" class="permission-object-card'+(state[kind]===row.id?' is-selected':'')+'" data-'+(kind==='user'?'user':'application')+'-id="'+esc(row.id)+'" aria-pressed="'+(state[kind]===row.id)+'"><span class="permission-object-icon'+(kind==='user'?' is-user':'')+'">'+icon(kind==='user'?'user':'application')+'</span><span class="permission-object-copy"><strong>'+esc(label)+'</strong><small>'+esc(description)+'</small></span></button>';
    }).join('')+'</div>';
  }
  function interfaces() {
    const kind = state.tab, selected = selectedObject();
    if (!selected) { panel.dataset.permissionObjectKnown='false'; return empty(kind==='user'?'请选择用户':'请选择应用'); }
    const known = kind === 'user' ? selected.id==='user-1' && selected.account==='admin' : selected.id==='gateway';
    panel.dataset.permissionObjectKnown=String(known);
    const modules = kind==='user' ? data.modules.slice(0,8) : data.modules;
    return '<div class="permission-interface-list" data-permission-interfaces aria-label="'+esc(kind==='user'?selected.account:selected.label)+'的接口权限">'+modules.map((item,index) => {
      const expanded = kind==='user' && item.id==='human-interaction';
      const checked = kind==='application' || index<7;
      let html = '<section class="permission-interface-module'+(expanded?' is-expanded':'')+'" data-permission-module="'+item.id+'"><div class="permission-interface-title">'+(known?readonlyCheck(item.label+'接口权限',checked,'data-permission-module-check="'+item.id+'"'):unknownMark())+'<span>'+esc(item.label)+'</span></div>';
      if (known && checked) html += '<p>已授权该模块下全部现有及后续接口</p>';
      else if (!known) html += '<p>权限状态未取得</p>';
      if (expanded) html += '<div class="permission-module-children"><div class="permission-plugin-label">'+(known?readonlyCheck('插件交互接口权限',false,'data-permission-plugin-interaction'):unknownMark())+'<span>插件交互:</span></div><div class="permission-endpoints">'+data.endpoints.map(endpoint => '<div class="permission-endpoint">'+(known?readonlyCheck(endpoint.id+'（'+endpoint.label+'）接口权限',false,'data-permission-endpoint="'+endpoint.id+'"'):unknownMark())+'<span>'+esc(endpoint.id)+'（'+esc(endpoint.label)+'）</span></div>').join('')+'</div></div>';
      return html+'</section>';
    }).join('')+'</div>';
  }
  function interfaceView() {
    const kind=state.tab, label=kind==='user'?'用户':'应用';
    const search='<div class="permission-search-bar"><label class="permission-search-label"><span class="visually-hidden">搜索'+label+'</span><input type="search" data-permission-search aria-label="搜索'+label+'" placeholder="搜索'+label+'" value="'+esc(state[kind+'Search'])+'">'+icon('search')+'</label><button type="button" class="permission-refresh" data-permission-refresh aria-label="刷新'+label+'列表" title="刷新">'+ui.icon('refresh')+'</button></div>';
    return '<section class="permission-column"><h2 class="permission-column-title">'+label+'</h2>'+search+'<div class="permission-column-scroll" data-permission-scroll="'+kind+'-list" data-permission-objects>'+objectList()+'</div></section>'+connector+column('接口权限',interfaces(),kind+'-interfaces','data-permission-detail');
  }
  function render(focusSelector) {
    const scroll = new Map([...panel.querySelectorAll('[data-permission-scroll]')].map(node => [node.dataset.permissionScroll,node.scrollTop]));
    panel.classList.toggle('is-interface',state.tab!=='role');
    panel.setAttribute('aria-labelledby','permission-tab-'+state.tab);
    panel.innerHTML = state.tab==='role' ? roleView() : interfaceView();
    panel.querySelectorAll('[data-permission-scroll]').forEach(node => { node.scrollTop=scroll.get(node.dataset.permissionScroll)||0; });
    if (focusSelector) panel.querySelector(focusSelector)?.focus({preventScroll:true});
  }
  function selectTab(kind, focus) {
    state.tab=kind;
    if (kind==='user') { users=usersModel.list(); if(!users.some(row=>row.id===state.user))state.user=null; }
    document.querySelectorAll('[data-permission-tab]').forEach(button => { const active=button.dataset.permissionTab===kind;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1; });
    render();
    if (focus) document.querySelector('[data-permission-tab="'+kind+'"]').focus({preventScroll:true});
  }
  document.querySelector('.permission-tabs').addEventListener('click',event => {
    const button=event.target.closest('[data-permission-tab]');if(button)selectTab(button.dataset.permissionTab,false);
  });
  document.querySelector('.permission-tabs').addEventListener('keydown',event => {
    const tabs=['role','user','application'], current=tabs.indexOf(state.tab);let next;
    if(event.key==='ArrowRight')next=(current+1)%3;
    else if(event.key==='ArrowLeft')next=(current+2)%3;
    else if(event.key==='Home')next=0;
    else if(event.key==='End')next=2;
    else return;
    event.preventDefault();selectTab(tabs[next],true);
  });
  panel.addEventListener('click',event => {
    const group=event.target.closest('[data-role-group]');
    if(group){const id=group.dataset.roleGroup;state.groups.has(id)?state.groups.delete(id):state.groups.add(id);render('[data-role-group="'+id+'"]');return;}
    const role=event.target.closest('[data-role-id]');
    if(role){state.role=role.dataset.roleId;state.category=null;render('[data-role-id="'+state.role+'"]');return;}
    const category=event.target.closest('[data-permission-category]');
    if(category){state.category=category.dataset.permissionCategory;render('[data-permission-category="'+state.category+'"]');return;}
    const user=event.target.closest('[data-user-id]');
    if(user){state.user=user.dataset.userId;render('[data-user-id="'+CSS.escape(state.user)+'"]');return;}
    const application=event.target.closest('[data-application-id]');
    if(application){state.application=application.dataset.applicationId;render('[data-application-id="'+state.application+'"]');return;}
    if(event.target.closest('[data-permission-refresh]')){
      if(state.tab==='user'){users=usersModel.list();if(!users.some(row=>row.id===state.user))state.user=null;}
      render('[data-permission-refresh]');ui.notify((state.tab==='user'?'用户':'应用')+'列表已刷新。');
    }
  });
  panel.addEventListener('input',event => {
    if(!event.target.matches('[data-permission-search]'))return;
    const kind=state.tab;state[kind+'Search']=event.target.value;
    if(!objectRows().some(row=>row.id===state[kind]))state[kind]=null;
    panel.querySelector('[data-permission-objects]').innerHTML=objectList();
    panel.querySelector('[data-permission-scroll="'+kind+'-interfaces"]').innerHTML=interfaces();
  });
  window.addEventListener('storage',event => {
    if(event.key!==null && event.key!==usersModel.storageKey)return;
    users=usersModel.list();if(!users.some(row=>row.id===state.user))state.user=null;
    if(state.tab==='user')render();
  });
  window.addEventListener('focus',() => {
    if(state.tab!=='user')return;
    const updated=usersModel.list();
    if(JSON.stringify(updated)===JSON.stringify(users))return;
    users=updated;if(!users.some(row=>row.id===state.user))state.user=null;render();
  });
  render();
}());
