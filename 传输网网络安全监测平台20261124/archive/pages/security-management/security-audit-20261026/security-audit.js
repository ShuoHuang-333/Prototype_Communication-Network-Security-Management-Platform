(function () {
  'use strict';
  const data = window.SecurityAuditData;
  const inventory = window.PlatformSiteInventory;
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const resultNames = ['成功', '失败', '未知'];
  const analysisNames = { matched: '已匹配标签', unmatched: '未匹配标签' };
  const labelName = code => data.labels[code]?.name || '未找到标签名称';
  const labelStateText = event => analysisNames[data.analysisState(event)] || '—';
  const state = { mode: 'asset', selected: '', page: 1, pageSize: 20, objectQuery: '', eventQuery: '', sort: 'desc', sortKey: 'end', sortDir: 'desc', expandId: '', filters: {} };
  let dataset, site, modalEvent, restoreFocus, noticeTimer;
  const assetFor = id => dataset.assets.find(a => a.id === id);
  const shortName = id => assetFor(id)?.name.split(' · ').slice(1).join(' · ') || id;
  const accountKey = record => record.actor ? record.actor.assetId + '::' + record.actor.user : '';
  const formatTime = time => time.slice(0, 19).replace('T', ' ');
  const analysisPill = e => data.analysisState(e) === 'matched' ? '<button class="audit-pill matched audit-label-button" data-label-detail="' + escape(e.id) + '" aria-label="查看 ' + escape(formatTime(e.time)) + ' 匹配的标签" title="查看匹配标签">已匹配标签</button>' : '<span class="audit-pill"' + (data.analysisState(e) === null ? ' title="行为结果未提供安全标签集合，不能判断标签匹配情况"' : '') + '>' + labelStateText(e) + '</span>';
  const resultPill = e => '<span class="audit-pill ' + (e.result === 0 ? 'success' : e.result === 1 ? 'fail' : '') + '">' + resultNames[e.result] + '</span>';
  const empty = (title, note = '') => '<div class="audit-empty">' + escape(title) + (note ? '<small>' + escape(note) + '</small>' : '') + '</div>';
  function notify(text) { $('audit-notice').textContent = text; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { $('audit-notice').textContent = ''; }, 4000); }
  function withinTime(e) { const day = e.time.slice(0, 10); return day >= state.filters.start && day <= state.filters.end; }
  function baseRecords() {
    return dataset.records.filter(e => withinTime(e) &&
      (state.mode === 'asset' || (e.actor && data.isHost(assetFor(e.actor.assetId)))) &&
      (!state.filters.login || (e.session && e.session.loginType === state.filters.login)));
  }
  function involves(e, id) { return e.assetId === id || (e.relatedAssetIds || []).includes(id); }
  function scopedRecords() { return baseRecords().filter(e => !state.selected || (state.mode === 'asset' ? involves(e, state.selected) : accountKey(e) === state.selected)); }
  function sortKeyOf(e) {
    if (state.sortKey === 'start') return e.session ? (e.session.login || e.time) : e.time;
    return e.session ? (e.session.end || '9999-12-31T23:59:59') : e.time;
  }
  function linkIps(e) {
    const s = e.session;
    if (s) return [s.sourceIp, s.destIp, ...(s.hops || []).flatMap(h => [h.src, h.dst])].filter(Boolean);
    const d = e.details || {};
    return [d['源IP'], d['目的IP']].filter(Boolean);
  }
  function visibleRecords() {
    const rows = scopedRecords().filter(e =>
      (!state.eventQuery || linkIps(e).some(ip => ip.toLowerCase().includes(state.eventQuery))));
    if (state.mode === 'asset') {
      const dir = state.sortDir === 'asc' ? 1 : -1;
      return rows.sort((a, b) => {
        const ka = sortKeyOf(a), kb = sortKeyOf(b);
        return ka === kb ? a.id.localeCompare(b.id) : ka < kb ? -dir : dir;
      });
    }
    return rows.sort((a, b) => (state.sort === 'desc' ? -1 : 1) * a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
  }
  function objects() {
    if (state.mode === 'asset') return dataset.assets.map(a => ({ key: a.id, name: shortName(a.id), sub: a.type, match: a.name + (dataset.ipFor(a) || ''), asset: a }));
    const map = new Map();
    dataset.records.filter(e => e.actor && data.isHost(assetFor(e.actor.assetId))).forEach(e => {
      map.set(accountKey(e), { key: accountKey(e), name: e.actor.user, sub: shortName(e.actor.assetId), match: e.actor.user + assetFor(e.actor.assetId).name, asset: assetFor(e.actor.assetId) });
    });
    return [...map.values()];
  }
  function renderObjects() {
    const rows = baseRecords();
    const all = objects();
    const filtered = all.filter(o => o.match.toLowerCase().includes(state.objectQuery));
    $('audit-objects-title').textContent = state.mode === 'asset' ? '审计资产' : '主机账户';
    $('audit-object-count').textContent = all.length + (state.mode === 'asset' ? ' 项资产' : ' 个账户');
    $('audit-search-label').textContent = state.mode === 'asset' ? '查找资产' : '查找账户 / 所属主机';
    $('audit-object-search').placeholder = state.mode === 'asset' ? '设备名称 / IP' : '账户名 / 主机名';
    $('audit-object-footer').textContent = state.mode === 'asset' ? '保留无记录资产；无记录不代表无风险。' : '账户按所属主机区分，不合并同名账户，不推定实名人员。';
    $('audit-search-note').textContent = state.mode === 'asset' ? '资产记录数随查询条件联动' : '仅列出有账户归属证据的主机操作';
    function objectButton(key, name, sub, count, raw) { return '<button class="audit-object ' + (state.selected === key ? 'is-selected' : '') + '" data-object="' + escape(key) + '" aria-pressed="' + (state.selected === key) + '"><span class="audit-object-name"><b>' + escape(name) + '</b><span class="audit-object-count">' + count + '</span></span><small>' + (raw ? sub : escape(sub)) + '</small></button>'; }
    $('audit-object-list').innerHTML = objectButton('', state.mode === 'asset' ? '全部资产' : '全部主机账户', inventory.getSiteLabel(site) + ' · 当前查询范围', rows.length) +
      (filtered.map(o => {
        const events = rows.filter(e => state.mode === 'asset' ? involves(e, o.key) : accountKey(e) === o.key);
        if (state.mode !== 'asset') { const matched = events.filter(e => data.analysisState(e) === 'matched').length; return objectButton(o.key, o.name, o.sub + (matched ? ' · ' + matched + ' 条已匹配标签' : !events.length ? ' · 当前条件无记录' : ''), events.length); }
        const logins = events.filter(e => e.session).map(e => e.session.login).sort();
        const sub = '<small>设备IP ' + escape(dataset.ipFor(o.asset)) + '</small><small>最新登录 ' + (logins.length ? escape(formatTime(logins[logins.length - 1])) : '暂无登录记录') + '</small>';
        return objectButton(o.key, o.name, sub, events.length, true);
      }).join('') || empty('未找到匹配对象', '请调整设备名称或 IP 关键词'));
  }
  function renderHistory() {
    const rows = visibleRecords();
    const pageSize = state.pageSize;
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    state.page = Math.min(state.page, pages);
    const pageRows = rows.slice((state.page - 1) * pageSize, state.page * pageSize);
    $('audit-row-count').textContent = rows.length + ' 条';
    function actorText(e) { return e.actor ? escape(e.actor.user) + '<small>' + escape(e.actor.basis) + '</small>' : '未关联账户<small>仅追溯资产行为</small>'; }
    function linkOf(e) {
      const s = e.session;
      if (s) {
        const hops = (s.hops && s.hops.length ? s.hops : [{ src: s.sourceIp, dst: s.destIp, user: s.user || '—', login: s.login || e.time, end: s.end }]);
        return { src: s.sourceIp, dst: s.destIp, user: s.user || '—', start: formatTime(s.login || e.time), end: s.end ? formatTime(s.end) : '链路连接中', active: !s.end, hops };
      }
      const d = e.details || {};
      if (d['源IP'] || d['目的IP']) return { src: d['源IP'] || '—', dst: d['目的IP'] || '—', user: '—', start: formatTime(e.time), end: '—' };
      return null;
    }
    function chainText(e) {
      const link = linkOf(e);
      if (!link) return '<span class="audit-chain-none">—（本地行为，无网络链路）</span>';
      if (!link.hops) return escape(link.src) + ' &gt;&gt;&gt; ' + escape(link.dst);
      const parts = [escape(link.hops[0].src)];
      link.hops.forEach(h => parts.push(escape(h.dst) + (h.user && h.user !== '—' ? '(' + escape(h.user) + ')' : '')));
      return parts.join(' &gt;&gt;&gt; ');
    }
    function expandRowHtml(e) {
      const link = linkOf(e);
      if (!link || !link.hops) return '<tr class="audit-expand-row"' + (state.expandId === e.id ? '' : ' hidden') + '><td colspan="4"><span class="audit-chain-none">该行为未关联登录会话，无链路分段信息。</span></td></tr>';
      const hopField = (label, value) => '<div class="audit-hop-field"><span>' + label + '</span><b>' + value + '</b></div>';
      const items = link.hops.map((h, i) =>
        '<div class="audit-hop-item">' +
        '<span class="audit-hop-idx">第 ' + (i + 1) + ' 段</span>' +
        hopField('源IP', escape(h.src)) +
        hopField('目的IP', escape(h.dst)) +
        hopField('开始时间', escape(formatTime(h.login || link.start))) +
        hopField('结束时间', h.end ? escape(formatTime(h.end)) : '<span class="audit-chain-active">链路连接中</span>') +
        hopField('登录用户', escape(h.user || '—')) +
        '<div class="audit-hop-action">' + (e.session ? '<button class="audit-link" data-ops="' + e.id + '">操作记录</button>' : '—') + '</div>' +
        '</div>').join('');
      return '<tr class="audit-expand-row"' + (state.expandId === e.id ? '' : ' hidden') + '><td colspan="4"><div class="audit-hop-list">' + items + '</div></td></tr>';
    }
    if (!rows.length) $('audit-history-body').innerHTML = empty('当前条件下无行为记录', '可放宽日期、标签匹配或内容检索条件；无记录不代表未发生行为。');
    else if (state.mode === 'asset') {
      const sortTh = (key, label) => {
        const on = state.sortKey === key;
        return '<th aria-sort="' + (on ? (state.sortDir === 'desc' ? 'descending' : 'ascending') : 'none') + '"><button class="audit-sort' + (on ? ' is-active' : '') + '" data-sort="' + key + '" title="按' + label + (on ? (state.sortDir === 'desc' ? '降序' : '升序') : '') + '排序">' + label + (on ? '<span class="audit-sort-arrow">' + (state.sortDir === 'desc' ? '↓' : '↑') + '</span>' : '') + '</button></th>';
      };
      $('audit-history-body').innerHTML = '<table class="audit-table audit-link-table"><colgroup><col style="width:48px"><col style="width:200px"><col style="width:210px"><col></colgroup><thead><tr><th aria-label="展开"></th>' + sortTh('start', '开始时间') + sortTh('end', '结束时间') + '<th>链路信息</th></tr></thead><tbody>' + pageRows.map(e => {
        const link = linkOf(e);
        return '<tr class="audit-link-main"><td><button class="audit-expand" data-expand="' + e.id + '" aria-expanded="' + (state.expandId === e.id) + '" aria-label="' + (state.expandId === e.id ? '收起' : '展开') + '链路信息">' + (state.expandId === e.id ? '−' : '＋') + '</button></td><td class="audit-time">' + escape(link?.start || formatTime(e.time)) + '</td><td class="audit-time">' + (link?.active ? '<span class="audit-chain-active">链路连接中</span>' : escape(link ? link.end : '—')) + '</td><td>' + chainText(e) + '</td></tr>' + expandRowHtml(e);
      }).join('') + '</tbody></table>';
    }
    else $('audit-history-body').innerHTML = '<table class="audit-table"><colgroup><col style="width:154px"><col style="width:198px"><col style="width:132px"><col style="width:144px"><col><col style="width:80px"><col style="width:112px"><col style="width:64px"></colgroup><thead><tr><th>发生时间</th><th>所属资产</th><th>操作账户</th><th>行为类型 / 具体行为</th><th>行为内容 / 作用对象</th><th>结果</th><th>标签匹配</th><th>操作</th></tr></thead><tbody>' + pageRows.map(e => '<tr><td>' + e.time.slice(0, 10) + '<small>' + e.time.slice(11, 19) + '</small></td><td>' + escape(shortName(e.assetId)) + '<small>' + escape(assetFor(e.assetId).type) + '</small></td><td>' + actorText(e) + '</td><td>' + data.categories[data.catalog[e.model].category] + '<small>' + data.catalog[e.model].name + ' · ' + data.catalog[e.model].actions[e.type] + '</small></td><td>' + escape(e.content) + '</td><td>' + resultPill(e) + '</td><td>' + analysisPill(e) + '</td><td><button class="audit-link" data-detail="' + e.id + '" aria-label="查看 ' + escape(formatTime(e.time) + ' ' + e.content) + '">详情</button></td></tr>').join('') + '</tbody></table>';
    $('audit-page-info').textContent = '总共 ' + rows.length + ' 条数据';
    $('audit-page-number').textContent = state.page;
    $('audit-page-number').setAttribute('aria-label', '第 ' + state.page + ' 页，共 ' + pages + ' 页');
    $('audit-page-number').title = '第 ' + state.page + ' 页，共 ' + pages + ' 页';
    $('audit-page-jump').max = pages;
    $('audit-page-jump').value = state.page;
    $('audit-page-jump').disabled = !rows.length;
    $('audit-prev').disabled = state.page <= 1;
    $('audit-next').disabled = state.page >= pages;
    $('audit-export').disabled = !rows.length;
    $('audit-history-body').scrollTop = 0;
  }
  function render() { renderObjects(); renderHistory(); }
  function jumpToPage() {
    const pages = Math.max(1, Math.ceil(visibleRecords().length / state.pageSize));
    const page = Number($('audit-page-jump').value);
    if (!Number.isSafeInteger(page) || page < 1 || page > pages) {
      $('audit-page-jump').value = state.page;
      notify('请输入 1 至 ' + pages + ' 之间的整数页码。');
      return;
    }
    state.page = page;
    renderHistory();
  }
  function resetDrill() { state.page = 1; state.expandId = ''; }
  function applyQuery() {
    const start = $('audit-start').value, end = $('audit-end').value;
    let error = '';
    if (!start || !end) error = '请选择完整的开始日期和结束日期。';
    else if (start > end) error = '开始日期不能晚于结束日期，请调整后查询。';
    else if ((Date.parse(end) - Date.parse(start)) / 86400000 > 30) error = '单次查询范围最多31天，请缩小日期范围。';
    $('audit-query-error').hidden = !error; $('audit-query-error').textContent = error;
    if (error) return;
    const nextSite = inventory.sites.find(s => s.id === $('audit-site').value);
    if (site !== nextSite) { site = nextSite; dataset = data.forSite(site); state.selected = ''; state.objectQuery = ''; $('audit-object-search').value = ''; }
    state.filters = { start, end, login: $('audit-login').value };
    resetDrill(); render();
  }
  function setRange(days) {
    $('audit-start').value = data.dateAt(days - 1); $('audit-end').value = data.referenceEnd;
    document.querySelectorAll('[data-days]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.days) === days));
  }
  function switchMode(mode) {
    state.mode = mode; state.selected = ''; state.objectQuery = ''; state.eventQuery = '';
    $('audit-object-search').value = ''; $('audit-event-search').value = ''; resetDrill();
    document.querySelectorAll('[data-mode]').forEach(b => { b.setAttribute('aria-selected', b.dataset.mode === mode); b.tabIndex = b.dataset.mode === mode ? 0 : -1; });
    $('audit-workspace').setAttribute('aria-labelledby', mode + '-tab');
    $('audit-tab-note').textContent = mode === 'asset' ? '查看资产发生的变更、通信与会话行为。' : '以主机账户追溯操作；保留登录用户与操作用户的区别。';
    render();
  }
  function closeDetail() {
    $('audit-modal-layer').hidden = true; $('audit-background').inert = false; modalEvent = null;
    if (restoreFocus?.isConnected) restoreFocus.focus(); else document.querySelector('[data-mode][aria-selected="true"]').focus();
  }
  let drawerEvent = null;
  function shiftTime(iso, sec) {
    const m = iso.slice(0, 19).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/);
    if (!m) return formatTime(iso);
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) + sec * 1000).toISOString().slice(0, 19).replace('T', ' ');
  }
  function openOpsDrawer(id) {
    const e = dataset.records.find(row => row.id === id); if (!e || !e.session) return;
    drawerEvent = e;
    const s = e.session;
    $('audit-drawer-title').textContent = '主机详细信息 · ' + shortName(e.assetId);
    const base = s.user === 'root' ? '/root' : '/home/' + s.user;
    const real = dataset.records.filter(r => r.session && r.session.id === s.id && r.model === 'SESSION_OPER')
      .map(r => ({ cmd: r.details['操作指令'] || r.content, time: formatTime(r.time), path: r.details['操作目录'] || base }));
    const tpl = [
      { cmd: 'cat /etc/passwd', offset: 60, path: base },
      { cmd: 'ls -l /var/log', offset: 120, path: base },
      { cmd: 'cd ' + base, offset: 180, path: base },
      { cmd: 'exit', offset: null, path: base },
    ].map(t => ({ cmd: t.cmd, time: t.offset === null ? formatTime(s.end || s.login) : shiftTime(s.login, t.offset), path: t.path }));
    const rows = [...real, ...tpl].sort((a, b) => b.time.localeCompare(a.time));
    $('audit-drawer-body').innerHTML = '<table class="audit-table audit-ops-table"><colgroup><col><col style="width:280px"><col style="width:260px"></colgroup><thead><tr><th>操作命令</th><th>操作时间</th><th>操作路径</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td>' + escape(r.cmd) + '</td><td>' + escape(r.time) + '</td><td>' + escape(r.path) + '</td></tr>').join('') + '</tbody></table>';
    $('audit-drawer-count').textContent = '第 1 到第 ' + rows.length + ' 条，共 ' + rows.length + ' 条';
    $('audit-drawer-layer').hidden = false;
  }
  function closeOpsDrawer() { $('audit-drawer-layer').hidden = true; drawerEvent = null; }
  function showDetail(id) {
    const e = dataset.records.find(row => row.id === id); if (!e) return;
    if ($('audit-modal-layer').hidden) restoreFocus = document.activeElement;
    modalEvent = e;
    $('audit-detail-title').textContent = data.catalog[e.model].name + ' · ' + formatTime(e.time);
    const fields = [ ['所属资产', assetFor(e.assetId).name], ['资产标识', e.assetId], ['行为类型', data.categories[data.catalog[e.model].category]], ['具体行为', data.catalog[e.model].name], ['动作', data.catalog[e.model].actions[e.type]], ['操作账户', e.actor?.user || '未关联账户'], ['账户归属依据', e.actor?.basis || '无会话或进程关联证据'], ['执行结果', resultNames[e.result]], ['行为数据来源', e.sourceName], ['标签匹配', labelStateText(e)], ['时间口径', '北京时间（UTC+08:00）'] ];
    if (e.session) fields.push(['登录用户', e.session.user], ['会话标识', e.session.id], ['登录方式', e.session.method], ['来源地址', e.session.sourceIp + ':' + e.session.sourcePort], ['目的地址', e.session.destIp + ':' + e.session.destPort], ['操作终端', e.session.tty]);
    const assessment = data.analysisState(e) === 'matched' ? e.assessment || '行为结果包含安全标签，具体定义见下方标签信息；标签匹配与执行结果相互独立。' : data.analysisState(e) === null ? '行为结果未提供安全标签集合，不能将其归为未匹配标签，也不能据此判断是否安全。' : '安全标签集合为空，表示经分析后未匹配任何安全标签。未匹配标签不等同于已确认安全。';
    const evidence = [e.content, ...Object.entries(e.details).map(([key, value]) => key + '：' + value)];
    if (e.process) evidence.push('关联路径：进程 ' + e.process.name + '（PID ' + e.process.pid + '） → 会话 ' + e.process.sessionId + ' → 登录账户 ' + e.session.user);
    const labels = data.matchedLabels(e);
    const labelTable = labels.length ? '<table class="audit-table audit-label-table"><colgroup><col style="width:132px"><col style="width:242px"><col style="width:84px"><col style="width:180px"><col style="width:96px"><col></colgroup><thead><tr><th>标签编码</th><th>标签名称</th><th>战术</th><th>技术</th><th>标签来源</th><th>分析规则ID</th></tr></thead><tbody>' + labels.map(label => { const definition = data.labels[label.L]; return '<tr><td>' + escape(label.L) + '</td><td>' + escape(labelName(label.L)) + '</td><td>' + escape(definition?.tactic || '—') + '</td><td>' + escape(definition?.technique || '—') + '<small>' + escape(definition?.techniqueCode || '') + '</small></td><td>' + escape(data.labelSources[label.S] || label.S || '—') + '</td><td>' + escape(label.S === 'RL' ? label.R || '—' : '—') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="audit-eyebrow">' + (data.analysisState(e) === 'unmatched' ? '未匹配任何安全标签。' : '未提供安全标签集合。') + '</p>';
    $('audit-detail').innerHTML = '<dl class="audit-detail-grid">' + fields.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + escape(value) + '</dd></div>').join('') + '</dl><h3>行为内容</h3><pre class="audit-evidence">' + escape(evidence.join('\n')) + '</pre><h3>匹配标签</h3>' + labelTable + '<h3>分析依据</h3><div class="audit-assessment"><p>' + escape(assessment) + '</p></div>';
    $('audit-background').inert = true; $('audit-modal-layer').hidden = false; $('audit-close').focus();
  }
  function exportRecords() {
    const rows = visibleRecords();
    const cells = value => '"' + (/^[=+@\-\t\r]/.test(String(value ?? '')) ? "'" : '') + String(value ?? '').replaceAll('"', '""') + '"';
    const contents = [['发生时间（北京时间）', '所属区域', '所属资产', '资产标识', '操作账户', '账户归属依据', '行为类型', '具体行为', '动作', '行为内容', '执行结果', '标签匹配', '匹配标签', '数据来源', '会话标识'], ...rows.map(e => [formatTime(e.time), inventory.getSiteLabel(site), assetFor(e.assetId).name, e.assetId, e.actor?.user || '未关联账户', e.actor?.basis || '', data.categories[data.catalog[e.model].category], data.catalog[e.model].name, data.catalog[e.model].actions[e.type], e.content, resultNames[e.result], labelStateText(e), data.matchedLabels(e).map(label => label.L + ' ' + labelName(label.L)).join('；'), e.sourceName, e.session?.id || ''])].map(row => row.map(cells).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + contents], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = '安全审计20261026-' + state.mode + '-' + state.filters.start + '-' + state.filters.end + '.csv'; document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); notify('已生成 ' + rows.length + ' 条明细的导出文件，请查看浏览器下载');
  }
  function scaleCanvas() { const viewport = $('prototype-viewport'); const scale = Math.max(.68, Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080)); $('prototype-stage').style.width = Math.round(1920 * scale) + 'px'; $('prototype-stage').style.height = Math.round(1080 * scale) + 'px'; $('prototype-canvas').style.transform = 'scale(' + scale + ')'; }
  $('audit-site').innerHTML = inventory.sites.map(s => '<option value="' + s.id + '">' + inventory.getSiteLabel(s) + '</option>').join('');
  const requestedSite = new URLSearchParams(location.search).get('site'); if (inventory.sites.some(s => s.id === requestedSite)) $('audit-site').value = requestedSite;
  $('audit-query-form').addEventListener('submit', e => { e.preventDefault(); applyQuery(); });
  $('audit-site').addEventListener('change', applyQuery);
  ['audit-start', 'audit-end'].forEach(id => $(id).addEventListener('change', () => document.querySelectorAll('[data-days]').forEach(b => b.classList.remove('is-active'))));
  $('audit-reset').addEventListener('click', () => { ['audit-login', 'audit-event-search', 'audit-object-search'].forEach(id => { $(id).value = ''; }); state.selected = ''; state.objectQuery = ''; state.eventQuery = ''; state.sort = 'desc'; state.sortKey = 'end'; state.sortDir = 'desc'; setRange(7); applyQuery(); });
  $('audit-object-search').addEventListener('input', e => { state.objectQuery = e.target.value.trim().toLowerCase(); renderObjects(); });
  $('audit-event-search').addEventListener('input', e => { state.eventQuery = e.target.value.trim().toLowerCase(); state.page = 1; renderHistory(); });
  $('audit-page-size').addEventListener('change', e => { state.pageSize = Number(e.target.value); state.page = 1; renderHistory(); });
  $('audit-page-jump').addEventListener('change', jumpToPage);
  $('audit-page-jump').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); jumpToPage(); } });
  $('audit-prev').addEventListener('click', () => { state.page--; renderHistory(); }); $('audit-next').addEventListener('click', () => { state.page++; renderHistory(); });
  $('audit-export').addEventListener('click', exportRecords); $('audit-close').addEventListener('click', closeDetail);
  $('audit-drawer-close').addEventListener('click', closeOpsDrawer);
  $('audit-drawer-layer').addEventListener('click', e => { if (e.target === $('audit-drawer-layer')) closeOpsDrawer(); });
  $('audit-drawer-replay').addEventListener('click', () => notify('操作回放：编码格式 ' + $('audit-drawer-enc').value + ' · 回放速度 ' + $('audit-drawer-speed').value));
  $('audit-modal-layer').addEventListener('click', e => { if (e.target === $('audit-modal-layer')) closeDetail(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.days) { setRange(Number(b.dataset.days)); applyQuery(); }
    if (b.dataset.mode) switchMode(b.dataset.mode);
    if (b.hasAttribute('data-object')) { state.selected = b.dataset.object; resetDrill(); render(); }
    if (b.dataset.expand) { state.expandId = state.expandId === b.dataset.expand ? '' : b.dataset.expand; renderHistory(); return; }
    if (b.dataset.sort) {
      if (state.sortKey === b.dataset.sort) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      else { state.sortKey = b.dataset.sort; state.sortDir = 'desc'; }
      state.page = 1; renderHistory(); return;
    }
    if (b.dataset.ops) { openOpsDrawer(b.dataset.ops); return; }
    if (b.dataset.detail || b.dataset.labelDetail) showDetail(b.dataset.detail || b.dataset.labelDetail);
  });
  document.addEventListener('keydown', e => {
    if (drawerEvent) {
      if (e.key === 'Escape') { e.preventDefault(); closeOpsDrawer(); }
      return;
    }
    if (modalEvent) {
      if (e.key === 'Escape') { e.preventDefault(); closeDetail(); }
      if (e.key === 'Tab') { const nodes = [...document.querySelectorAll('.audit-modal button:not(:disabled), .audit-modal [href]')]; const first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    } else if (e.target && e.target.matches && e.target.matches('[data-mode]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const mode = e.key === 'Home' ? 'asset' : e.key === 'End' ? 'account' : state.mode === 'asset' ? 'account' : 'asset'; switchMode(mode); $(mode + '-tab').focus(); }
  });
  window.addEventListener('resize', scaleCanvas); window.addEventListener('load', scaleCanvas);
  setRange(7); applyQuery(); scaleCanvas();
}());
