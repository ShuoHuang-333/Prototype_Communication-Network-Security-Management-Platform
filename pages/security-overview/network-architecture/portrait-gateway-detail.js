/* Gateway portraits use the supplied managed-element model, PTP connections and
 * PM records. Expansion remains inside the enclosing portrait dialog. */
(function () {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const known = value => value == null || value === '' ? '未取得' : String(value);
  const pending = new Map(), bound = new WeakSet();
  let serial = 0;
  const array = value => Array.isArray(value) ? value : [];
  const num = value => value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
  const decimal = value => num(value) == null ? '未取得' : Number(value).toFixed(1);
  const ratio = (used, total) => num(used) != null && num(total) > 0 ? (Number(used) / Number(total) * 100).toFixed(1) + '%' : '未取得';
  function fields(items) {
    return '<dl class="pgd-fields">' + array(items).map(field => '<div><dt>' + esc(field.label) + (field.code ? '<small>' + esc(field.code) + '</small>' : '') + '</dt><dd>' + esc(known(field.value)) + '</dd></div>').join('') + '</dl>';
  }
  function card(title, content, extra, className) {
    return '<section class="asset-portrait-panel pgd-card ' + (className || '') + '"><header><h3>' + esc(title) + '</h3>' + (extra || '') + '</header>' + content + '</section>';
  }
  function empty(text) { return '<div class="pgd-empty">' + esc(text || '暂无记录') + '</div>'; }
  function status(value) {
    const text = known(value), tone = /越限|告警|故障/.test(text) ? 'error' : /预警|备用/.test(text) ? 'warning' : /正常|在用|在线|在位/.test(text) ? 'success' : 'muted';
    return '<span class="pgd-status pgd-status--' + tone + '">' + esc(text) + '</span>';
  }
  function metrics(items) {
    return '<div class="pgd-metrics">' + items.map(item => '<div><strong>' + esc(known(item.value)) + (item.unit ? '<small>' + esc(item.unit) + '</small>' : '') + '</strong><span>' + esc(item.label) + '</span></div>').join('') + '</div>';
  }
  function create(type, data) {
    const id = 'pgd-' + (++serial), state = { type, data: data || {}, assessmentTab: data?.initialTab || 'baseline', page: 1, size: 20, search: '', result: '', granularity: '24h', selectedLink: null, selectedSlot: null, selectedPort: null, filters: {}, filterField: null, trigger: null };
    pending.set(id, state);
    return '<div class="pgd-view pgd-view--' + type + '" data-pgd-view="' + id + '">' + content(state) + '</div>';
  }
  function sectionList(data) { return array(data.model?.sections || data.modelSections); }
  function modelContent(state) {
    const data = state.data, sections = sectionList(data), stat = data.hardware?.stat || {};
    const groups = sections.filter(section => !/硬件/.test(section.title));
    const navigation = groups.map(section => '<button type="button" data-pgd-anchor="' + esc(section.id) + '">' + esc(section.title) + '</button>');
    navigation.splice(Math.min(2, navigation.length), 0, '<button type="button" data-pgd-anchor="hardware">硬件信息</button>');
    const pieces = groups.map(section => '<div class="pgd-model-section" id="gateway-model-section-' + sections.indexOf(section) + '" data-pgd-section="' + esc(section.id) + '">' + card(section.title, fields(section.fields)) + '</div>');
    const hardwareIndex = sections.findIndex(section => /硬件/.test(section.title));
    const hardware = '<div class="pgd-model-section"' + (hardwareIndex >= 0 ? ' id="gateway-model-section-' + hardwareIndex + '"' : '') + ' data-pgd-section="hardware">' + card('硬件信息', metrics([
      { label: '机架', value: stat.racks }, { label: '子架', value: stat.shelves }, { label: '机槽', value: stat.slots }, { label: '在位机盘', value: stat.boards }, { label: '端口', value: stat.ports }, { label: '在用端口', value: stat.used }
    ]) + rackMarkup(data.hardware) + '<div class="pgd-hardware-detail" data-pgd-hardware-detail>' + hardwareDetail(state) + '</div>', '<span class="pgd-caption">选择机盘或端口查看详情</span>', 'pgd-hardware') + '</div>';
    pieces.splice(Math.min(2, pieces.length), 0, hardware);
    return '<nav class="pgd-model-index" aria-label="资产模型分区">' + navigation.join('') + '</nav><div class="pgd-model-sections">' + (pieces.join('') || empty('未取得资产模型')) + '</div>';
  }
  function rackMarkup(hardware) {
    const shelves = array(hardware?.shelves);
    if (!shelves.length) return empty('未取得机架与机盘记录');
    return '<div class="pgd-rack">' + shelves.map((shelf, shelfIndex) => '<div class="pgd-shelf"><header><strong>' + esc(shelf.name || '子架 ' + shelf.no) + '</strong><span>机架 1 · ' + esc(shelf.slotCount ?? array(shelf.slots).length) + ' 个槽位</span></header><div class="pgd-slot-grid">' + array(shelf.slots).map((slot, slotIndex) => {
      const vacant = /空槽/.test(slot.status || '') || slot.type === 'EMPTY' || !slot.name;
      const alarms = array(slot.alarmIds).length > 0 || array(slot.ports).some(port => array(port.alarmIds).length);
      return '<button type="button" class="pgd-slot' + (vacant ? ' is-empty' : '') + (alarms ? ' has-alarm' : '') + '" data-pgd-slot="' + shelfIndex + ':' + slotIndex + '" aria-label="' + esc(shelf.name + '，槽位 ' + (slot.no || slotIndex + 1) + '，' + (vacant ? '空槽' : known(slot.name))) + '"><span class="pgd-slot-number">SLOT ' + esc(slot.no || slotIndex + 1) + '</span><strong>' + esc(vacant ? '空槽' : known(slot.name)) + '</strong><span class="pgd-slot-led" aria-hidden="true"></span><small>' + esc(vacant ? '未安装机盘' : known(slot.type)) + '</small><span class="pgd-slot-portcount">' + (vacant ? '—' : array(slot.ports).length + ' 端口') + '</span></button>';
    }).join('') + '</div></div>').join('') + '<div class="pgd-rack-legend"><span><i></i>在位机盘</span><span><i class="is-alarm"></i>关联告警</span><span><i class="is-empty"></i>空槽</span></div></div>';
  }
  function hardwareDetail(state) {
    if (!state.selectedSlot) return '<div class="pgd-inline-placeholder">点击机盘查看板卡与端口信息</div>';
    const [shelfIndex, slotIndex] = state.selectedSlot, shelf = state.data.hardware?.shelves?.[shelfIndex], slot = shelf?.slots?.[slotIndex];
    if (!slot) return empty('未取得机盘记录');
    const ports = array(slot.ports), vacant = /空槽/.test(slot.status || '') || slot.type === 'EMPTY' || !slot.name;
    const summary = fields([{ label: '所在机框', value: shelf.name }, { label: '槽位', value: slot.no || slotIndex + 1 }, { label: '机盘名称', value: vacant ? '空槽' : slot.name }, { label: '机盘类型', value: slot.type }, { label: '状态', value: slot.status }, { label: '端口数量', value: ports.length }]);
    const port = ports[state.selectedPort];
    const buttons = ports.length ? '<div class="pgd-port-strip" role="group" aria-label="机盘端口">' + ports.map((item, index) => '<button type="button" data-pgd-port="' + index + '" class="' + (state.selectedPort === index ? 'is-active ' : '') + (item.status === '在用' ? 'is-used' : item.status === '备用' ? 'is-spare' : '') + '" aria-pressed="' + (state.selectedPort === index) + '" title="' + esc(known(item.name) + ' · ' + known(item.status)) + '"><i aria-hidden="true"></i><b>' + esc(item.no || index + 1) + '</b><span>' + esc(known(item.status)) + '</span></button>').join('') + '</div>' : empty(vacant ? '当前槽位未安装机盘' : '当前机盘无外置端口');
    const portDetail = port ? '<div class="pgd-port-detail"><h4>端口详情 · ' + esc(known(port.name)) + '</h4>' + fields([
      { label: '端口名称', value: port.name }, { label: '端口类型', value: port.kind }, { label: '连接速率', value: port.rate }, { label: '使用状态', value: port.status }, { label: '对端网元', value: port.peer }, { label: '对端端口', value: port.peerPort }, { label: '接收光功率', value: num(port.rx) == null ? null : decimal(port.rx) + ' dBm' }, { label: '发送光功率', value: num(port.tx) == null ? null : decimal(port.tx) + ' dBm' }, { label: 'VC-4 时隙', value: num(port.tsCap) > 0 ? port.tsUsed + ' / ' + port.tsCap : '不适用' }, { label: '关联告警', value: array(port.alarmIds).length }
    ]) + '</div>' : '';
    return '<header class="pgd-inline-heading"><h4>' + esc(vacant ? '空槽信息' : '机盘详情 · ' + known(slot.name)) + '</h4><button type="button" data-pgd-close-hardware>收起</button></header>' + summary + buttons + portDetail;
  }
  function pager(state, count, label) {
    const pages = Math.max(1, Math.ceil(count / state.size));
    state.page = Math.max(1, Math.min(pages, state.page));
    return '<footer class="pgd-pagination" aria-label="' + label + '分页"><span>总共 ' + count + ' 条数据</span><button type="button" data-pgd-page="' + (state.page - 1) + '" aria-label="上一页"' + (state.page <= 1 ? ' disabled' : '') + '>‹</button><span aria-current="page" class="pgd-current-page">' + state.page + '</span><button type="button" data-pgd-page="' + (state.page + 1) + '" aria-label="下一页"' + (state.page >= pages ? ' disabled' : '') + '>›</button><select data-pgd-size aria-label="每页条数">' + [20, 50, 100].map(size => '<option value="' + size + '"' + (state.size === size ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" min="1" max="' + pages + '" value="' + state.page + '" data-pgd-jump aria-label="跳至页码"' + (!count ? ' disabled' : '') + '></label><span>页</span></footer>';
  }
  function physicalRows(state) {
    const query = state.search.trim().toLocaleLowerCase();
    return array(state.data.physical?.links).filter(link => !query || [link.sourceId, link.id, link.name, link.aEnd, link.zEnd, link.zNE, link.rate].some(value => String(value || '').toLocaleLowerCase().includes(query)));
  }
  function columnController(state) {
    if (state.columns) return state.columns;
    const physical = ['本端端口号','所在板卡','所在设备','连接标识','连接名称','对端端口','对端所在板卡','对端所属设备','连接速率','连接方向'];
    const pm = ['监测点','所在板卡','对端网元','CV 误码块','ES 误块秒','SES','UAS 不可用秒','BBE','Rx (dBm)','Tx (dBm)','VC-4 利用率','评估结果'];
    const columns = (state.type === 'physical' ? physical : pm).map((label,index)=>({label,filterKind:state.type==='physical'?([1,6,8,9].includes(index)?'enum':'text'):([1,11].includes(index)?'enum':index>=3&&index<=10?false:'text'),sortable:state.type==='physical'?[0,5,8].includes(index):index===0||index>=3&&index<=10,sortValue:state.type==='physical'&&index===8?row=>{const m=/\(([\d.]+)([GM])\)/.exec(row.rate||'');return m?Number(m[1])*(m[2]==='G'?1000:1):null;}:undefined,kind:state.type==='physical'&&index===8?'number':state.type==='performance'&&index>=3&&index<=10?'number':'text',value:row=>{
      if(state.type==='physical')return [row.aEnd,row.board,(state.data.asset||state.data.identity)?.name,row.sourceId||row.id,row.name,row.zEnd,row.zBoard,row.zNE,row.rate,row.direction][index] ?? '未取得';
      const period=state.granularity==='15m'?0:1;
      return [row.point||row.name,row.board,row.peer,row.cv?.[period],row.es?.[period],row.ses?.[period],row.uas?.[period],row.bbe?.[period],row.rx,row.tx,row.tsCap>0?row.tsUsed/row.tsCap*100:null,{pass:'正常',fail:'越限',warn:'预警'}[row.result]][index];
    }}));
    state.columns=window.TableColumnControls.create([{label:'序号',controls:false},...columns]); return state.columns;
  }
  function baselineColumnController(state) {
    if (!state.baselineColumns) state.baselineColumns = window.TableColumnControls.create(window.PlatformBaselineChecks.getDetailColumnDefinitions());
    return state.baselineColumns;
  }
  function bindColumns(view,state){
    if(state.type==='physical'||state.type==='performance') columnController(state).bind(view.querySelector('.pgd-table'),()=>{state.page=1;repaintTable(view,state);});
    if(state.type==='assessment' && state.assessmentTab !== 'vulnerability') baselineColumnController(state).bind(view.querySelector('.pgd-assessment-table'),()=>{state.page=1;repaintTable(view,state);});
  }
  function physicalTable(state) {
    const rows = columnController(state).apply(physicalRows(state)), pagination = pager(state, rows.length, '物理连接'), start = (state.page - 1) * state.size;
    const physical = state.data.physical || {}, asset = state.data.asset || state.data.identity || {};
    const headings = ['序号', '本端端口号', '所在板卡', '所在设备', '连接标识', '连接名称', '对端端口', '对端所在板卡', '对端所属设备', '连接速率', '连接方向'];
    const body = rows.slice(start, start + state.size).map((link, index) => {
      const original = array(physical.links).indexOf(link), port = array(physical.ports).find(item => item.name === link.aEnd && (item.shelf == null || item.shelf === link.shelf));
      return '<tr><td>' + (start + index + 1) + '</td><td><button type="button" class="pgd-text-button" data-pgd-link="' + original + '">' + esc(known(link.aEnd)) + '</button>' + (/告警/.test(link.status) ? '<span class="pgd-port-alarm" title="端口存在关联告警">!</span>' : '') + '</td><td>' + esc(known(port?.board || port?.boardType || link.board || link.aBoard || (link.slot ? '槽位 ' + link.slot : null))) + '</td><td>' + esc(known(asset.name)) + '</td><td><button type="button" class="pgd-text-button" data-pgd-link="' + original + '">' + esc(known(link.sourceId || link.id)) + '</button></td><td>' + esc(known(link.name)) + '</td><td>' + esc(known(link.zEnd)) + '</td><td>' + esc(known(link.zBoard)) + '</td><td>' + esc(known(link.zNE)) + '</td><td>' + esc(known(link.rate)) + '</td><td>' + esc(known(link.direction)) + '</td></tr>';
    }).join('') || '<tr><td colspan="11">' + empty(state.search ? '没有符合搜索条件的物理连接' : '暂无物理连接记录') + '</td></tr>';
    return '<div class="pgd-table-scroll"><table class="pgd-table pgd-physical-table" aria-label="开放端口与物理连接"><colgroup><col style="width:48px"><col style="width:100px"><col style="width:125px"><col style="width:180px"><col style="width:95px"><col style="width:130px"><col style="width:100px"><col style="width:135px"><col style="width:180px"><col style="width:110px"><col style="width:100px"></colgroup>' + columnController(state).header() + '<tbody>' + body + '</tbody></table></div>' + pagination;
  }
  function renderPhysicalSidebar(data) {
    const physical = data.physical || {}, summary = physical.summary || {};
    return card('物理连接统计', '<dl class="pgd-sidebar-statistics">' + [
      ['物理连接', summary.totalLinks ?? array(physical.links).length], ['对端网元', summary.peerElements],
      ['在用光口', summary.usedOpticalPorts], ['备用光口', summary.standbyOpticalPorts]
    ].map(item => '<div><dt>' + item[0] + '</dt><dd>' + esc(known(item[1])) + '</dd></div>').join('') + '</dl>', '', 'pgd-physical-summary pgd-sidebar-card');
  }
  function physicalContent(state) {
    const physical = state.data.physical || {}, summary = physical.summary || {};
    const active = array(physical.links).filter(link => /告警/.test(link.status)).length;
    return card('开放端口', '<div class="pgd-toolbar"><form data-pgd-search-form role="search"><label>连接查询<input type="search" name="search" value="' + esc(state.search) + '" placeholder="端口、连接标识、连接名称" aria-label="搜索物理连接"></label><button type="submit">搜索</button><button type="button" data-pgd-reset>重置</button></form><span>选择端口或连接标识查看详情</span></div><div data-pgd-table>' + physicalTable(state) + '</div>', '<div class="pgd-port-head-tools"><span>对外拓扑连接 ' + array(physical.links).length + ' 条</span><span class="pgd-port-alert-count">端口告警 ' + active + '</span><button type="button" data-pgd-refresh>刷新</button></div>', 'pgd-open-ports') + card('对端拓扑', '<div class="pgd-peer-body">' + peerTopology(state.data) + '</div><section class="pgd-connection-detail" data-pgd-link-detail hidden></section>', '<span class="pgd-caption">对端网元 ' + esc(known(summary.peerElements)) + '</span>', 'pgd-peer-panel');
  }
  function peerTopology(data) {
    const physical = data.physical || {}, peers = array(physical.peers), links = array(physical.links), asset = data.asset || data.identity || {};
    if (!peers.length) return empty('未取得对端拓扑关系');
    const positions = [[180,180],[920,180],[330,66],[770,66],[330,294],[770,294]];
    const branches = peers.map((peer,index) => {
      const [x,y] = positions[index] || [100 + index * 90,294], related = links.filter(link => link.peerKey === peer.id);
      const rates = [...new Set(related.map(link => String(link.rate || '').split(' ')[0]))].filter(Boolean);
      const label = rates.join(' / ') + (related.length > 1 ? ' ×' + related.length + '（双链路）' : '');
      const name = peer.name && peer.name !== '未取得' ? peer.name : '对端网元 ' + (index + 1);
      const dx = x - 550, dy = y - 180, length = Math.hypot(dx,dy) || 1;
      const paths = related.map((link,linkIndex) => {
        const offset = (linkIndex - (related.length - 1) / 2) * 6;
        return '<path class="' + (/STM-64/.test(link.rate) ? 'is-stm64' : 'is-stm16') + '" d="M' + (550 - dy / length * offset).toFixed(1) + ' ' + (180 + dx / length * offset).toFixed(1) + 'L' + (x - dy / length * offset).toFixed(1) + ' ' + (y + dx / length * offset).toFixed(1) + '"/>';
      }).join('');
      const anchor = index === 0 ? 'end' : index === 1 ? 'start' : 'middle', textX = index === 0 ? x - 20 : index === 1 ? x + 20 : x, textY = y === 66 ? y - 31 : y === 294 ? y + 28 : y - 6;
      return paths + '<g class="pgd-peer-node"><circle cx="' + x + '" cy="' + y + '" r="9"/><text x="' + textX + '" y="' + textY + '" text-anchor="' + anchor + '">' + esc(name) + '</text><text class="pgd-peer-count" x="' + textX + '" y="' + (textY + 19) + '" text-anchor="' + anchor + '">' + esc(label || '未取得连接速率') + '</text><title>对端名称：' + esc(known(peer.name)) + '；' + related.length + ' 条物理连接</title></g>';
    }).join('');
    return '<div class="pgd-peer-topology"><svg viewBox="0 0 1100 360" role="img" aria-label="当前网元与' + peers.length + '个对端网元的放射状物理连接拓扑">' + branches + '<g class="pgd-peer-current"><rect x="425" y="141" width="250" height="78" rx="9"/><text x="550" y="173" text-anchor="middle">本网元</text><text x="550" y="199" text-anchor="middle">' + esc(known(asset.shortName || asset.name)) + '</text><title>' + esc(known(asset.name)) + '</title></g></svg><div class="pgd-peer-legend"><span><i class="is-stm64"></i>STM-64 光线路（' + links.filter(link => /STM-64/.test(link.rate)).length + ' 条）</span><span><i class="is-stm16"></i>STM-16 光线路（' + links.filter(link => /STM-16/.test(link.rate)).length + ' 条）</span><span>双线表示同一对端的两条连接</span></div></div>';
  }
  function physicalDetail(state) {
    const link = state.data.physical?.links?.[state.selectedLink];
    if (!link) return '';
    const asset = state.data.asset || state.data.identity || {};
    const path = '<div class="pgd-link-path"><div><span>本端设备</span><strong>' + esc(known(asset.name)) + '</strong><small>' + esc(known(link.aEnd)) + '</small></div><i aria-hidden="true">↔</i><div><span>光缆段</span><strong>' + esc(known(link.segment)) + '</strong><small>' + esc(known(link.txCore)) + ' 发 / ' + esc(known(link.rxCore)) + ' 收</small></div><i aria-hidden="true">↔</i><div><span>对端设备</span><strong>' + esc(known(link.zNE)) + '</strong><small>' + esc(known(link.zEnd)) + '</small></div></div>';
    return '<section class="pgd-link-detail"><header class="pgd-inline-heading"><h4>物理连接详情 · ' + esc(known(link.sourceId || link.id)) + '</h4><button type="button" data-pgd-close-link>收起</button></header>' + path + fields([
      { label: '连接标识', value: link.sourceId || link.id }, { label: '连接名称', value: link.name }, { label: '连接速率', value: link.rate }, { label: '连接方向', value: link.direction }, { label: '连接状态', value: link.status }, { label: '本端位置', value: link.shelf != null && link.slot != null ? '机架 1 / 子架 ' + link.shelf + ' / 槽位 ' + link.slot + ' / 端口 ' + link.portNo : null }, { label: '光缆', value: link.cable }, { label: '光缆段', value: link.segment }, { label: '纤芯总数', value: link.totalCores }, { label: '发送 / 接收纤芯', value: link.txCore != null && link.rxCore != null ? link.txCore + ' / ' + link.rxCore : null }, { label: '本端 ODF 成端', value: link.aOdf }, { label: '对端 ODF 成端', value: link.zOdf }
    ]) + '</section>';
  }
  function granularity(state) {
    return '<div class="pgd-segment" role="group" aria-label="性能统计粒度">' + [['15m', '15分钟'], ['24h', '24小时']].map(([value, label]) => '<button type="button" data-pgd-granularity="' + value + '" class="' + (state.granularity === value ? 'is-active' : '') + '" aria-pressed="' + (state.granularity === value) + '">' + label + '</button>').join('') + '</div>';
  }
  function performanceKpis(state) {
    return '<div class="pgd-performance-kpis">' + array(state.data.performance?.cards).map(item => {
      const fifteen = state.granularity === '15m', value = fifteen ? item.v15 : item.v24, warning = fifteen ? item.warning15 : item.warning24;
      return '<article class="pgd-pm-kpi' + (warning ? ' is-warning' : '') + '"><strong>' + esc(known(value)) + (item.unit ? '<small>' + esc(item.unit) + '</small>' : '') + '</strong><span>' + esc(known(item.label)) + '</span><p>' + esc(item.description || '') + '</p></article>';
    }).join('') + '</div>';
  }
  function performanceRules(data) {
    const rules = array(data.performance?.rules);
    return '<div class="pgd-performance-rules"><strong>统计规则</strong>' + rules.map((rule, index) => '<div><span><b>' + (index + 1) + '</b>' + esc(known(rule.label)) + ' <em>' + esc(rule.aggregation || '') + '</em></span><code>' + esc(rule.code || '') + '</code></div>').join('') + '</div>';
  }
  function renderPerformanceSidebar(data) {
    const performance = data.performance || {};
    return card('采集配置', fields([
      { label: '监测点总数', value: performance.monitorCount }, { label: '明细监测点', value: array(performance.details).length },
      { label: '采集对象', value: '物理终接点性能参数' }, { label: '统计时间', value: performance.snapshotTime },
      { label: '性能位置', value: '/rack=1/shelf=n/slot=n/port=n' }, { label: '越限事件', value: 'NT_TCA' }
    ]) + performanceRules(data), granularity({granularity:'24h'}), 'pgd-performance-config pgd-sidebar-card');
  }
  function performanceContent(state) {
    const performance = state.data.performance || {};
    const events = array(performance.events).map(event => '<article class="pgd-performance-event"><header><span class="pgd-status pgd-status--' + (/major|主要|重要/.test(event.severity) ? 'error' : 'warning') + '">' + esc(known(event.label)) + '</span><strong>' + esc(known(event.title)) + '</strong></header><p>' + esc(known(event.point)) + ' · ' + esc(known(event.current)) + '</p><footer><time>' + esc(known(event.time)) + '</time><span>' + esc(known(event.status)) + '</span></footer></article>').join('') || empty('暂无性能越限事件');
    return '<div class="pgd-performance-hero" data-pgd-kpis>' + performanceKpis(state) + '</div>' +
      card('光功率监测', opticalChart(performance.points), '<span class="pgd-caption">在用光口 ' + array(performance.points).length + ' · Rx / Tx</span>', 'pgd-optical-card') +
      card('24h 性能趋势', trendChart(performance.trend), '<span class="pgd-caption">15分钟粒度</span>', 'pgd-trend-card') +
      '<div class="pgd-performance-aside">' + card('性能越限事件', '<div class="pgd-performance-events">' + events + '</div>', '<span class="pgd-count">' + array(performance.events).length + '</span>', 'pgd-events-card') + card('端口时隙利用率', utilization(performance.points), '<span class="pgd-caption">VC-4</span>', 'pgd-utilization-card') + '</div>' +
      card('性能明细', '<div class="pgd-toolbar"><span data-pgd-table-caption>24小时 · RST 再生段 / MST 复用段</span><label>评估结果 <select data-pgd-result aria-label="筛选性能评估结果"><option value="">全部</option><option value="fail">越限</option><option value="warn">预警</option><option value="pass">正常</option></select></label></div><div data-pgd-table>' + performanceTable(state) + '</div>', '', 'pgd-performance-details');
  }
  function opticalChart(items) {
    const points = array(items).filter(point => num(point.rx) != null);
    if (!points.length) return empty('未取得光功率记录');
    const rows = points.map(point => {
      const rx = Number(point.rx), threshold = num(point.threshold ?? point.thr), margin = threshold == null ? null : rx - threshold, tone = margin != null && margin < 0 ? 'is-error' : margin != null && margin < 3 ? 'is-warning' : '';
      return '<div class="pgd-optical-row ' + tone + '"><span>' + esc(known(point.name)) + '</span><div class="pgd-optical-track"><i style="width:' + Math.max(0, Math.min(100, -rx / 36 * 100)) + '%"></i>' + (threshold == null ? '' : '<b style="left:' + Math.max(0, Math.min(100, -threshold / 36 * 100)) + '%" title="门限 ' + threshold + ' dBm"></b>') + '</div><strong>' + decimal(rx) + '</strong><small>' + decimal(point.tx) + '</small></div>';
    }).join('');
    return '<div class="pgd-optical"><div class="pgd-optical-heading"><span>在用光口</span><span>接收光功率 / 门限</span><span>Rx</span><span>Tx</span></div>' + rows + '<footer><span>单位 dBm</span><span><i></i>门限刻度</span><span class="pgd-optical-warning">橙：余量不足 3 dB</span><span class="pgd-optical-error">红：低于门限</span></footer></div>';
  }
  function trendChart(trend) {
    const records = Array.isArray(trend) ? trend : array(trend?.records), es = records.length ? records.map(item => Number(item.es) || 0) : array(trend?.es), ses = records.length ? records.map(item => Number(item.ses) || 0) : array(trend?.ses);
    if (!es.length) return empty('未取得性能趋势记录');
    const width = 650, height = 246, left = 40, right = 25, top = 24, bottom = 205, maximum = Math.max(4, ...es, ...ses), count = es.length;
    const x = index => left + (width - left - right) * index / Math.max(1, count - 1), y = value => bottom - (bottom - top) * Number(value) / maximum;
    let markup = [0, maximum / 2, maximum].map(value => '<line x1="' + left + '" y1="' + y(value) + '" x2="' + (width - right) + '" y2="' + y(value) + '"/><text x="' + (left - 10) + '" y="' + (y(value) + 4) + '" text-anchor="end">' + value + '</text>').join('');
    [ses, es].forEach((values, series) => { markup += '<polyline class="' + (series ? 'pgd-line-es' : 'pgd-line-ses') + '" points="' + values.map((value, index) => x(index).toFixed(1) + ',' + y(value).toFixed(1)).join(' ') + '"/>'; });
    es.forEach((value, index) => { if (Number(value) > 0) markup += '<circle class="pgd-trend-dot" cx="' + x(index) + '" cy="' + y(value) + '" r="3"><title>' + esc((records[index]?.time || '') + ' ES ' + value) + '</title></circle>'; });
    const labels = array(trend?.labels);
    [0, Math.floor(count / 2), count - 1].forEach((index, labelIndex) => { const label = labels[labelIndex] || records[index]?.time || ''; markup += '<text x="' + x(index) + '" y="229" text-anchor="' + (labelIndex === 0 ? 'start' : labelIndex === 2 ? 'end' : 'middle') + '">' + esc(label) + '</text>'; });
    return '<div class="pgd-trend"><svg viewBox="0 0 650 246" role="img" aria-label="24小时 ES 误块秒与 SES 严重误块秒趋势">' + markup + '</svg><div class="pgd-chart-legend"><span><i></i>ES 误块秒</span><span><i class="is-ses"></i>SES 严重误块秒</span></div></div>';
  }
  function utilization(items) {
    const points = array(items).filter(point => num(point.tsCap ?? point.cap) > 0).slice().sort((a, b) => Number(b.tsUsed ?? b.used) / Number(b.tsCap ?? b.cap) - Number(a.tsUsed ?? a.used) / Number(a.tsCap ?? a.cap));
    if (!points.length) return empty('未取得端口时隙占用记录');
    return '<div class="pgd-utilization">' + points.map(point => {
      const used = point.tsUsed ?? point.used, capacity = point.tsCap ?? point.cap, percent = Number(used) / Number(capacity) * 100;
      return '<div title="' + esc(known(point.name) + ' · VC-4 ' + used + ' / ' + capacity) + '"><span>' + esc(known(point.name)) + '</span><div class="pgd-util-track"><i class="' + (percent >= 65 ? 'is-error' : percent >= 55 ? 'is-warning' : '') + '" style="width:' + Math.max(0, Math.min(100, percent)) + '%"></i></div><strong>' + ratio(used, capacity) + '</strong><small>' + esc(used + ' / ' + capacity) + '</small></div>';
    }).join('') + '</div>';
  }
  function performanceTable(state) {
    const resultName = { fail: '越限', warn: '预警', pass: '正常' }, rows = columnController(state).apply(array(state.data.performance?.details).filter(row => !state.result || row.result === state.result)), pagination = pager(state, rows.length, '性能明细'), start = (state.page - 1) * state.size, index = state.granularity === '15m' ? 0 : 1;
    const headings = ['序号', '监测点', '所在板卡', '对端网元', 'CV 误码块', 'ES 误块秒', 'SES', 'UAS 不可用秒', 'BBE', 'Rx (dBm)', 'Tx (dBm)', 'VC-4 利用率', '评估结果'];
    const body = rows.slice(start, start + state.size).map((row, offset) => '<tr><td>' + (start + offset + 1) + '</td><td><span class="pgd-monitor-name">' + esc(known(row.point || row.name)) + '</span><span class="pgd-layer">' + esc(known(row.layer)) + '</span></td><td>' + esc(known(row.board)) + '</td><td>' + esc(known(row.peer)) + '</td>' + ['cv', 'es', 'ses', 'uas', 'bbe'].map(key => '<td class="pgd-numeric' + ((key === 'es' || key === 'ses') && Number(row[key]?.[index]) > 0 ? ' pgd-numeric--warning' : '') + '">' + esc(known(row[key]?.[index])) + '</td>').join('') + '<td class="pgd-numeric">' + decimal(row.rx) + '</td><td class="pgd-numeric">' + decimal(row.tx) + '</td><td class="pgd-numeric">' + ratio(row.tsUsed, row.tsCap) + '</td><td>' + status(resultName[row.result] || row.result) + '</td></tr>').join('') || '<tr><td colspan="13">' + empty(state.result ? '没有符合条件的性能记录' : '未取得性能明细') + '</td></tr>';
    return '<div class="pgd-table-scroll"><table class="pgd-table pgd-pm-table" aria-label="性能明细">' + columnController(state).header() + '<tbody>' + body + '</tbody></table></div>' + pagination;
  }
  const vulnerabilityColumns = [
    {label:'漏洞编号',kind:'text'}, {label:'漏洞名称',kind:'text'}, {label:'漏洞简短描述',kind:'text'},
    {label:'漏洞详细描述',kind:'text'}, {label:'危险级别',kind:'enum',choices:['低','中','高','未取得']}, {label:'修复建议',kind:'text'}
  ];
  const activeAssessmentColumns = () => vulnerabilityColumns;
  const activeAssessmentRows = state => array(state.data.vulnerabilities);
  function baselineAssessmentTable(state) {
    const core = window.PlatformBaselineChecks, controller = baselineColumnController(state);
    const rows = controller.apply(array(state.data.baselineItems)), pagination = pager(state, rows.length, '基线核查明细'), start = (state.page - 1) * state.size;
    const body = rows.slice(start, start + state.size).map((item, index) => '<tr data-portrait-baseline-item="' + esc(item.id || start + index) + '"><td>' + (start + index + 1) + '</td>' + core.detailCellValues(item).map((value, cell) => '<td>' + (cell === 2 ? '<span class="asset-portrait-result ' + (item.status === 'pass' ? 'is-pass' : item.status === 'fail' ? 'is-fail' : '') + '">' + esc(value) + '</span>' : esc(value)) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="8">' + empty(state.data.baselineUnsupportedReason || '当前条件下没有基线核查记录') + '</td></tr>';
    const chips = controller.conditions().map(condition => '<button type="button" data-pgd-baseline-remove="' + condition.index + '">' + esc(condition.label + '：' + condition.text) + ' ×</button>').join('');
    return '<div class="pgd-assessment-conditions"><span>核查项明细</span>' + chips + '<button type="button" data-pgd-baseline-reset>重置</button></div><div class="pgd-table-scroll"><table class="pgd-table asset-portrait-table pgd-assessment-table pgd-baseline-table" aria-label="基线核查明细"><colgroup>' + [56,200,130,145,260,260,260,260].map(width => '<col style="width:' + width + 'px">').join('') + '</colgroup>' + controller.header() + '<tbody>' + body + '</tbody></table></div>' + pagination;
  }
  function assessmentTable(state) {
    if (state.assessmentTab !== 'vulnerability') return baselineAssessmentTable(state);
    const columns = activeAssessmentColumns(state);
    const rows = activeAssessmentRows(state).filter(row => columns.every((column,index) => {
      const value = state.filters[index];
      return value == null || (column.kind === 'enum' ? value.includes(row[index] == null ? '未取得' : row[index]) : String(row[index] || '').toLowerCase().includes(value.toLowerCase()));
    }));
    const pagination = pager(state,rows.length,'评估明细'), start = (state.page - 1) * state.size;
    const icon = kind => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (kind === 'text' ? '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>' : '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>') + '</svg>';
    const headings = '<th scope="col">序号</th>' + columns.map((column,index) => '<th scope="col"><div class="table-header-cell"><span>' + column.label + '</span><button class="table-header-button' + (state.filters[index] != null ? ' is-active' : '') + '" type="button" data-pgd-assessment-filter="' + index + '" aria-label="' + (column.kind === 'text' ? '搜索' : '筛选') + column.label + '" aria-expanded="false">' + icon(column.kind) + '</button></div></th>').join('');
    const body = rows.slice(start,start + state.size).map((row,index) => '<tr><td>' + (start + index + 1) + '</td>' + row.map((value,i) => '<td>' + (state.assessmentTab !== 'vulnerability' && i === 4 ? value == null ? '<span class="asset-portrait-no-result" title="尚无核查结论" aria-label="尚无核查结论">—</span>' : '<span class="asset-portrait-result ' + (value === '合格' ? 'is-pass' : 'is-fail') + '">' + esc(value) + '</span>' : esc(value == null || value === '' ? '—' : value)) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + (columns.length + 1) + '">' + empty(state.assessmentTab === 'vulnerability' ? (state.data.scanCompleted ? '当前条件下没有漏洞扫描结果' : '暂无漏洞扫描结果') : '当前筛选条件下没有评估记录') + '</td></tr>';
    const chips = Object.keys(state.filters).map(key => '<button type="button" data-pgd-assessment-remove="' + key + '">' + columns[key].label + '：' + esc(Array.isArray(state.filters[key]) ? state.filters[key].join('、') : state.filters[key]) + ' ×</button>').join('');
    return '<div class="pgd-assessment-conditions"><span>按表头筛选</span>' + chips + (chips ? '<button type="button" data-pgd-assessment-reset>重置</button>' : '') + '</div><div class="pgd-table-scroll"><table class="pgd-table asset-portrait-table pgd-assessment-table"><thead><tr>' + headings + '</tr></thead><tbody>' + body + '</tbody></table></div>' + pagination;
  }
  function assessmentContent(state) {
    return '<nav class="pgd-assessment-tabs" aria-label="核查和扫描结果"><button type="button" data-pgd-assessment-tab="baseline">基线核查结果</button><button type="button" data-pgd-assessment-tab="vulnerability">漏洞扫描结果</button></nav><div data-pgd-table>' + assessmentTable(state) + '</div><form class="table-header-filter-panel pgd-assessment-filter" data-pgd-assessment-form hidden><header class="table-header-filter-title"><strong data-pgd-assessment-title></strong><button type="button" data-pgd-assessment-close aria-label="关闭评估筛选">×</button></header><div data-pgd-assessment-inputs></div><footer class="table-header-filter-actions"><button type="button" data-pgd-assessment-clear>清除此列</button><button type="submit">应用</button></footer></form>';
  }
  function content(state) { return state.type === 'model' ? modelContent(state) : state.type === 'physical' ? physicalContent(state) : state.type === 'assessment' ? assessmentContent(state) : performanceContent(state); }
  function repaintTable(view, state) {
    const host = view.querySelector('[data-pgd-table]');
    if (!host) return;
    const scroll = host.querySelector('.pgd-table-scroll')?.scrollLeft || 0;
    host.innerHTML = state.type === 'physical' ? physicalTable(state) : state.type === 'assessment' ? assessmentTable(state) : performanceTable(state);
    host.querySelector('.pgd-table-scroll').scrollLeft = scroll;
    bindColumns(view,state);
  }
  function repaintHardware(view, state) {
    view.querySelector('[data-pgd-hardware-detail]').innerHTML = hardwareDetail(state);
    view.querySelectorAll('[data-pgd-slot]').forEach(button => button.classList.toggle('is-active', button.dataset.pgdSlot === state.selectedSlot?.join(':')));
  }
  function bind(container) {
    container.querySelectorAll('[data-pgd-view]').forEach(view => {
      if (bound.has(view)) return;
      const state = pending.get(view.dataset.pgdView); if (!state) return;
      pending.delete(view.dataset.pgdView); bound.add(view);
      if (state.type === 'assessment') { state.assessmentTab = state.data.initialTab || 'baseline'; view.querySelectorAll('[data-pgd-assessment-tab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pgdAssessmentTab === state.assessmentTab))); }
      bindColumns(view,state);
      const sidebar = view.closest('[data-asset-portrait-modal]')?.querySelector('[data-asset-portrait-sidebar]');
      function changePeriod(target) {
        state.granularity = target.dataset.pgdGranularity; state.page = 1;
        [view,sidebar].filter(Boolean).forEach(root => root.querySelectorAll('[data-pgd-granularity]').forEach(button => {
          const active = button.dataset.pgdGranularity === state.granularity; button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
        }));
        view.querySelector('[data-pgd-kpis]').innerHTML = performanceKpis(state);
        view.querySelector('[data-pgd-table-caption]').textContent = (state.granularity === '15m' ? '15分钟' : '24小时') + ' · RST 再生段 / MST 复用段';
        repaintTable(view,state);
      }
      if (state.type === 'performance' && sidebar) sidebar.addEventListener('click',event => { const button = event.target.closest('[data-pgd-granularity]'); if (button) changePeriod(button); });
      function closeAssessment(restore = true) {
        const form = view.querySelector('[data-pgd-assessment-form]');
        if (!form || form.hidden) return;
        window.TableFilterPopover?.close(form); form.hidden = true;
        view.querySelectorAll('[data-pgd-assessment-filter]').forEach(button => button.setAttribute('aria-expanded','false'));
        if (restore) view.querySelector('[data-pgd-assessment-filter="' + state.filterField + '"]')?.focus({preventScroll:true});
      }
      view.addEventListener('click', event => {
        const target = event.target.closest('button'); if (!target) return;
        if (target.hasAttribute('data-pgd-assessment-tab')) {
          closeAssessment(false); state.baselineColumns?.close(false); state.assessmentTab = target.dataset.pgdAssessmentTab; state.filters = {}; state.page = 1;
          view.querySelectorAll('[data-pgd-assessment-tab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pgdAssessmentTab === state.assessmentTab)));
          repaintTable(view,state); return;
        }
        if (target.hasAttribute('data-pgd-baseline-remove')) { baselineColumnController(state).setFilter(Number(target.dataset.pgdBaselineRemove), undefined); state.page = 1; repaintTable(view, state); return; }
        if (target.hasAttribute('data-pgd-baseline-reset')) { baselineColumnController(state).reset(); state.page = 1; repaintTable(view, state); return; }
        if (target.hasAttribute('data-pgd-assessment-filter')) {
          const index = Number(target.dataset.pgdAssessmentFilter), column = activeAssessmentColumns(state)[index], form = view.querySelector('[data-pgd-assessment-form]');
          if (!form.hidden && state.filterField === index) { closeAssessment(); return; }
          closeAssessment(false); state.filterField = index; state.trigger = target;
          form.querySelector('[data-pgd-assessment-title]').textContent = column.label;
          form.querySelector('[data-pgd-assessment-inputs]').innerHTML = column.kind === 'text' ? '<label class="pgd-assessment-keyword">关键词<input type="search" name="keyword" aria-label="' + column.label + '关键词" value="' + esc(state.filters[index] || '') + '"></label>' : '<fieldset><legend>' + column.label + '（可多选）</legend>' + (column.choices || [...new Set(activeAssessmentRows(state).map(row => row[index] == null ? '未取得' : row[index]))]).map(value => '<label><input type="checkbox" name="choices" value="' + esc(value) + '"' + (!state.filters[index] || state.filters[index].includes(value) ? ' checked' : '') + '>' + esc(value) + '</label>').join('') + '</fieldset>';
          form.hidden = false; target.setAttribute('aria-expanded','true');
          window.TableFilterPopover?.open(form,target,{width:290,maxHeight:360});
          form.querySelector('input')?.focus({preventScroll:true}); return;
        }
        if (target.hasAttribute('data-pgd-assessment-close')) { closeAssessment(); return; }
        if (target.hasAttribute('data-pgd-assessment-clear')) { delete state.filters[state.filterField]; state.page = 1; closeAssessment(false); repaintTable(view,state); return; }
        if (target.hasAttribute('data-pgd-assessment-remove')) { delete state.filters[target.dataset.pgdAssessmentRemove]; state.page = 1; repaintTable(view,state); return; }
        if (target.hasAttribute('data-pgd-assessment-reset')) { state.filters = {}; state.assessmentSort=null; state.page = 1; repaintTable(view,state); return; }
        if (target.hasAttribute('data-pgd-anchor')) {
          const section = Array.from(view.querySelectorAll('[data-pgd-section]')).find(item => item.dataset.pgdSection === target.dataset.pgdAnchor);
          section?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
        }
        if (target.hasAttribute('data-pgd-slot')) { state.selectedSlot = target.dataset.pgdSlot.split(':').map(Number); state.selectedPort = null; repaintHardware(view, state); return; }
        if (target.hasAttribute('data-pgd-port')) { state.selectedPort = Number(target.dataset.pgdPort); repaintHardware(view, state); view.querySelector('[data-pgd-port="' + state.selectedPort + '"]')?.focus({ preventScroll: true }); return; }
        if (target.hasAttribute('data-pgd-close-hardware')) { state.selectedSlot = null; state.selectedPort = null; repaintHardware(view, state); return; }
        if (target.hasAttribute('data-pgd-link')) { state.selectedLink = Number(target.dataset.pgdLink); const pane = view.querySelector('[data-pgd-link-detail]'); pane.hidden = false; pane.innerHTML = physicalDetail(state); view.querySelector('.pgd-peer-body').hidden = true; pane.querySelector('button')?.focus({preventScroll:true}); return; }
        if (target.hasAttribute('data-pgd-close-link')) { state.selectedLink = null; view.querySelector('[data-pgd-link-detail]').hidden = true; view.querySelector('.pgd-peer-body').hidden = false; return; }
        if (target.hasAttribute('data-pgd-page')) { state.page = Number(target.dataset.pgdPage); repaintTable(view, state); return; }
        if (target.hasAttribute('data-pgd-reset')) { state.columns?.reset(); state.search = ''; state.page = 1; view.querySelector('[data-pgd-search-form]').elements.search.value = ''; repaintTable(view, state); return; }
        if (target.hasAttribute('data-pgd-refresh')) { repaintTable(view,state); return; }
        if (target.hasAttribute('data-pgd-granularity')) {
          changePeriod(target);
        }
      });
      view.addEventListener('change', event => {
        const input = event.target;
        if (input.hasAttribute('data-pgd-size')) { state.size = Number(input.value); state.page = 1; repaintTable(view, state); }
        if (input.hasAttribute('data-pgd-jump')) { state.page = Number(input.value) || 1; repaintTable(view, state); }
        if (input.hasAttribute('data-pgd-result')) { state.result = input.value; state.page = 1; repaintTable(view, state); }
      });
      view.addEventListener('submit', event => {
        if (event.target.matches('[data-pgd-assessment-form]')) {
          event.preventDefault(); const form = event.target, column = activeAssessmentColumns(state)[state.filterField];
          const value = column.kind === 'text' ? form.elements.keyword.value.trim() : Array.from(form.querySelectorAll('[name="choices"]:checked'),input => input.value);
          if (column.kind === 'text' && !value) delete state.filters[state.filterField]; else state.filters[state.filterField] = value;
          state.page = 1; closeAssessment(false); repaintTable(view,state); return;
        }
        if (!event.target.matches('[data-pgd-search-form]')) return;
        event.preventDefault(); state.search = event.target.elements.search.value; state.page = 1; repaintTable(view, state);
      });
      view.addEventListener('keydown',event => {
        if (event.key === 'Escape' && !view.querySelector('[data-pgd-assessment-form]')?.hidden && state.type === 'assessment') { event.preventDefault(); event.stopPropagation(); closeAssessment(); }
        if (event.key === 'Enter' && event.target.matches('[data-pgd-jump]')) { event.preventDefault(); state.page = Number(event.target.value) || 1; repaintTable(view,state); }
      });
      if (state.type === 'assessment') {
        const outside = event => {
          if (!view.isConnected) { view.ownerDocument.removeEventListener('pointerdown',outside,true); return; }
          const form = view.querySelector('[data-pgd-assessment-form]');
          if (!form.hidden && !form.contains(event.target) && !event.target.closest('[data-pgd-assessment-filter]')) closeAssessment(false);
        };
        view.ownerDocument.addEventListener('pointerdown',outside,true);
      }
    });
  }
  window.PortraitGatewayDetail = Object.freeze({ renderModel: data => create('model', data), renderPhysical: data => create('physical', data), renderPerformance: data => create('performance', data), renderAssessment: (rows, options = {}) => create('assessment',{...options,baselineItems:array(options.baselineItems),rows:array(rows)}), renderPhysicalSidebar, renderPerformanceSidebar, bind });
}());
