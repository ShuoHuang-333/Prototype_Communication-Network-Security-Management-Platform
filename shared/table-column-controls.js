/* Column operations follow field semantics; apply to the full scope before pagination. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    enum:'<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
    text:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    date:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    sort:'<path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/>'
  };
  const textValue = v => v == null || v === '' ? '未取得' : String(v);
  // Validate calendar dates without browser-specific Date.parse normalization.
  function calendarDay(value) {
    const m=/^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])/.exec(String(value ?? ''));
    if(!m)return null;
    const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
    return d.getUTCFullYear()===+m[1] && d.getUTCMonth()===+m[2]-1 && d.getUTCDate()===+m[3] ? m[0].slice(0,10) : null;
  }
  function create(columns, options = {}) {
    const filters = {}; const defaultSort=options.defaultSort && columns[options.defaultSort.index]?.sortable===true ? {...options.defaultSort} : null;
    let sort = defaultSort && {...defaultSort}, form = null, trigger = null, cleanup = null, source = [];
    const value = (column,row,index) => column.value ? column.value(row,index) : row[column.key];
    const enumValues = (column,row,index) => column.enumValues ? column.enumValues(row,index).map(textValue) : [textValue(value(column,row,index))];
    const filterKind = column => column.filterKind === false ? false : column.filterKind || 'text';
    const missing = v => v == null || v === '' || ['未取得','—','——'].includes(String(v));
    function apply(rows) {
      source=rows;
      const selected = rows.map((row,index)=>({row,index})).filter(({row,index})=>columns.every((c,i)=>{
        if(!Object.hasOwn(filters,i))return true;
        const raw=value(c,row,index), filter=filters[i], kind=filterKind(c);
        if(kind==='enum')return enumValues(c,row,index).some(item=>filter.includes(item));
        if(kind==='date'){const day=calendarDay(raw);return day!=null&&(!filter.from||day>=filter.from)&&(!filter.to||day<=filter.to);}
        return textValue(c.searchValue?c.searchValue(row):raw).toLocaleLowerCase().includes(filter.toLocaleLowerCase());
      }));
      if(sort) selected.sort((a,b)=>{
        const c=columns[sort.index];
        const sortableValue=item=>{const raw=c.sortValue?c.sortValue(item.row):value(c,item.row,item.index);if(filterKind(c)!=='date')return raw;if(!calendarDay(raw))return null;const stamp=Date.parse(String(raw).replace(' ','T'));return Number.isFinite(stamp)?stamp:null;};
        const x=sortableValue(a), y=sortableValue(b);
        if(missing(x) || missing(y)) return missing(x)===missing(y) ? a.index-b.index : missing(x)?1:-1;
        const order = c.kind==='number'||filterKind(c)==='date' ? Number(x)-Number(y) : String(x).localeCompare(String(y),'zh-CN',{numeric:true});
        return (Number.isFinite(order)?order:0)*(sort.direction==='asc'?1:-1) || a.index-b.index;
      });
      return selected.map(item=>item.row);
    }
    function header() {
      return '<thead><tr>'+columns.map((c,i)=>{
        if(c.controls===false) return '<th scope="col">'+esc(c.label)+'</th>';
        const kind=filterKind(c), actions=[...(kind?['filter']:[]),...(c.sortable===true?['sort']:[])];
        const buttons=actions.map(action=>{
          const label=(action==='filter'?(kind==='text'?'搜索':kind==='date'?'日期范围':'筛选'):sort?.index===i&&sort.direction==='asc'?'按降序排列':'按升序排列')+c.label;
          return '<button type="button" class="table-header-button'+((action==='filter'?Object.hasOwn(filters,i):sort?.index===i)?' is-active':'')+'" data-tcc-'+action+'="'+i+'"'+(action==='filter'?' data-tcc-kind="'+kind+'" aria-expanded="false"':'')+' aria-label="'+esc(label)+'" title="'+esc(label)+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+paths[action==='filter'?kind:'sort']+'</svg></button>';
        }).join('');
        return '<th scope="col"'+(c.sortable===true?' aria-sort="'+(sort?.index===i?(sort.direction==='asc'?'ascending':'descending'):'none')+'"':'')+'><div class="table-header-cell"><span>'+esc(c.label)+'</span><div class="table-header-actions">'+buttons+'</div></div></th>';
      }).join('')+'</tr></thead>';
    }
    function close(restore=true) { if(!form)return; window.TableFilterPopover?.close(form);form.remove();form=null;trigger?.setAttribute('aria-expanded','false');if(restore)trigger?.focus({preventScroll:true});cleanup?.();cleanup=null; }
    function openEditor(table,index,button,onChange,fromToolbar=false) {
        if(trigger===button&&form){close();return;} close(false);trigger=button;
        const column=columns[index],kind=filterKind(column),active=filters[index];
        if(!kind)return;
        form=table.ownerDocument.createElement('form');form.className='table-header-filter-panel';
        let inputs;
        if(kind==='enum') {
          // Options come from the owning data scope, never just the current page.
          const choices=[...new Set(source.flatMap((row,i)=>enumValues(column,row,i)))].sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}));
          inputs='<label class="table-header-filter-fields">搜索选项<input type="search" data-tcc-option-search aria-label="搜索'+esc(column.label)+'选项"></label><fieldset class="table-header-filter-options"><legend>'+esc(column.label)+'（可多选）</legend>'+choices.map(choice=>'<label data-tcc-option><input type="checkbox" name="choices" value="'+esc(choice)+'"'+(active?.includes(choice)?' checked':'')+'><span>'+esc(choice)+'</span></label>').join('')+(choices.length?'':'<p>当前范围没有可选值</p>')+'</fieldset>';
        } else if(kind==='date') {
          inputs='<div class="table-header-filter-fields"><label>开始日期<input type="date" name="from" value="'+esc(active?.from||'')+'"></label><label>结束日期<input type="date" name="to" value="'+esc(active?.to||'')+'"></label></div>';
        } else {
          inputs='<label class="table-header-filter-fields">关键词<input type="search" name="keyword" value="'+esc(active||'')+'" aria-label="'+esc(column.label)+'关键词"></label>';
        }
        form.innerHTML='<header class="table-header-filter-title">'+(fromToolbar?'<button type="button" data-tcc-back aria-label="返回筛选字段">‹</button>':'')+'<strong>'+(kind==='text'?'搜索':'筛选')+esc(column.label)+'</strong><button type="button" data-tcc-close>关闭</button></header>'+inputs+'<span role="status" data-tcc-error></span><footer class="table-header-filter-actions"><button type="button" data-tcc-clear>清除此列</button><button type="button" data-tcc-reset>重置全部</button><button type="submit">应用</button></footer>';
        (table.closest('[role="dialog"],main')||table.parentElement).appendChild(form);button.setAttribute('aria-expanded','true');
        const local=form;
        local.addEventListener('input',event=>{
          if(!event.target.hasAttribute('data-tcc-option-search'))return;
          const keyword=event.target.value.trim().toLocaleLowerCase();
          local.querySelectorAll('[data-tcc-option]').forEach(option=>{option.hidden=!option.textContent.toLocaleLowerCase().includes(keyword);});
        });
        local.addEventListener('submit',event=>{
          event.preventDefault();let next;
          if(kind==='enum'){next=[...local.querySelectorAll('[name="choices"]:checked')].map(input=>input.value);if(!next.length)next=undefined;}
          else if(kind==='date'){
            const from=local.elements.from.value,to=local.elements.to.value;
            if((from&&!calendarDay(from))||(to&&!calendarDay(to))||(from&&to&&from>to)){local.querySelector('[data-tcc-error]').textContent='请输入有效日期，开始日期不能晚于结束日期。';return;}
            if(from||to)next={from,to};
          } else next=local.elements.keyword.value.trim()||undefined;
          setFilter(index,next);
          close(false);onChange();
        });
        local.addEventListener('click',event=>{if(event.target.closest('[data-tcc-back]')){openMenu(table,button,onChange);return;}if(event.target.closest('[data-tcc-close]'))close();if(event.target.closest('[data-tcc-clear]')){delete filters[index];close(false);onChange();}if(event.target.closest('[data-tcc-reset]')){reset();close(false);onChange();}});
        local.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}});
        const outside=event=>{if(!table.isConnected){close(false);return;}if(!local.contains(event.target)&&!button.contains(event.target))close(false);};
        table.ownerDocument.addEventListener('pointerdown',outside,true);cleanup=()=>table.ownerDocument.removeEventListener('pointerdown',outside,true);
        window.TableFilterPopover?.open(local,button,{width:300,maxHeight:340});local.querySelector('input')?.focus({preventScroll:true});
    }
    function openMenu(table,button,onChange) {
      close(false);trigger=button;
      form=table.ownerDocument.createElement('form');form.className='table-header-filter-panel';form.setAttribute('data-tcc-menu','');
      form.innerHTML='<header class="table-header-filter-title"><strong>筛选字段</strong><button type="button" data-tcc-close aria-label="关闭筛选菜单">关闭</button></header><div class="table-header-filter-menu">'+columns.map((column,index)=>column.controls!==false&&filterKind(column)?'<button type="button" data-tcc-field="'+index+'" class="'+(Object.hasOwn(filters,index)?'is-active':'')+'"><span>'+esc(column.label)+'</span><span aria-hidden="true">'+(Object.hasOwn(filters,index)?'●':'›')+'</span></button>':'').join('')+'</div>';
      (table.closest('[role="dialog"],main')||table.parentElement).appendChild(form);button.setAttribute('aria-expanded','true');
      const local=form;
      local.addEventListener('submit',event=>event.preventDefault());
      local.addEventListener('click',event=>{
        const field=event.target.closest('[data-tcc-field]');
        if(field){close(false);openEditor(table,Number(field.dataset.tccField),button,onChange,true);return;}
        if(event.target.closest('[data-tcc-close]'))close();
      });
      local.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}});
      const outside=event=>{if(!table.isConnected){close(false);return;}if(!local.contains(event.target)&&!button.contains(event.target))close(false);};
      table.ownerDocument.addEventListener('pointerdown',outside,true);cleanup=()=>table.ownerDocument.removeEventListener('pointerdown',outside,true);
      window.TableFilterPopover?.open(local,button,{width:260,maxHeight:340});local.querySelector('[data-tcc-field]')?.focus({preventScroll:true});
    }
    function bind(table,onChange) {
      if(!table || table.dataset.tccBound)return;close(false);table.dataset.tccBound='true';
      table.addEventListener('click',event=>{
        const button=event.target.closest('[data-tcc-filter],[data-tcc-sort]');if(!button)return;
        event.preventDefault();event.stopPropagation();
        if(button.hasAttribute('data-tcc-sort')){const index=Number(button.dataset.tccSort);if(columns[index]?.sortable!==true)return;sort={index,direction:sort?.index===index&&sort.direction==='asc'?'desc':'asc'};close(false);onChange();return;}
        openEditor(table,Number(button.dataset.tccFilter),button,onChange);
      });
    }
    function bindToolbar(button,table,onChange) {
      if(!button||button.dataset.tccToolbarBound)return;button.dataset.tccToolbarBound='true';
      button.addEventListener('click',()=>{if(trigger===button&&form){close();return;}openMenu(table,button,onChange);});
    }
    function setFilter(index,next) {
      if(!columns[index]||columns[index].controls===false||!filterKind(columns[index]))return;
      if(next==null||next===''||Array.isArray(next)&&!next.length)delete filters[index];
      else filters[index]=Array.isArray(next)?next.slice():typeof next==='object'?{...next}:String(next).trim();
    }
    function getFilter(index) {const v=filters[index];return Array.isArray(v)?v.slice():v&&typeof v==='object'?{...v}:v;}
    function conditions(){return Object.keys(filters).map(key=>{const index=Number(key),value=getFilter(index);return {index,label:columns[index].label,value,text:Array.isArray(value)?value.join('、'):typeof value==='object'?(value.from||'不限')+' — '+(value.to||'不限'):value};});}
    function reset(){Object.keys(filters).forEach(key=>delete filters[key]);sort=defaultSort && {...defaultSort};}
    return {apply,header,bind,bindToolbar,setFilter,getFilter,conditions,reset,close};
  }
  window.TableColumnControls=Object.freeze({create});
}());
