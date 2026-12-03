/* 新安全审计：行为审计（主机 → 链路 → 链路分段）+ 人员审计占位
 * 数据复用 SecurityAuditData（站点确定性样例），SSH/Xmanager/本机会话含分段 hops。 */
(function () {
  'use strict';
  const inv = window.PlatformSiteInventory;
  const SD = window.SecurityAuditData;
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = SD.referenceEnd;
  const fmtTime = (iso) => (iso ? iso.slice(0, 10) + ' ' + iso.slice(11, 19) : '');
  const shortName = (full) => { const i = String(full).indexOf(' · '); return i > -1 ? String(full).slice(i + 3) : String(full); };
  // 墙钟时间平移（会话时间带 +08:00，直接在字面墙钟上加分钟，避免 UTC 偏移）
  const wallAdd = (iso, mins) => new Date(Date.parse(iso.slice(0, 19) + 'Z') + mins * 60000).toISOString().slice(0, 19).replace('T', ' ');

  const state = {
    site: inv.sites[0], login: 'SSH登录', start: '', end: BASE,
    hostSort: { key: 'last', dir: 'desc' }, linkSort: { key: 'end', dir: 'desc' },
    expandHost: '', expandLink: '', drawerOpen: false,
    // 人员审计
    psite: inv.sites[0], plogin: 'SSH登录', pstart: '', pend: BASE,
    pSort: { key: 'start', dir: 'desc' }, pExpand: '',
    pCols: { user: true, host: true, start: true, end: true, chain: true }
  };

  function dataset(site) { return SD.forSite(site || state.site); }
  function inRange(iso) { const d = String(iso).slice(0, 10); return d >= state.start && d <= state.end; }

  /* 站点内会话索引：行为审计/人员审计共用，供抽屉与回放按会话 id 取回会话与所属主机 */
  const indexCache = new Map();
  function sessionIndex(site) {
    if (indexCache.has(site.id)) return indexCache.get(site.id);
    const ds = SD.forSite(site);
    const map = new Map();
    ds.records.forEach((e) => {
      const s = e.session;
      if (!s || map.has(s.id)) return;
      const asset = ds.assets.find((a) => a.id === s.assetId);
      if (asset) map.set(s.id, { s, asset, site, ds });
    });
    indexCache.set(site.id, map);
    return map;
  }
  function sessionById(id) {
    const hit = sessionIndex(state.site).get(id);
    if (hit) return hit;
    return state.psite.id === state.site.id ? null : (sessionIndex(state.psite).get(id) || null);
  }

  function collectSessions(ds, assetId) {
    const map = new Map();
    ds.records.forEach((e) => {
      const s = e.session;
      if (!s || s.assetId !== assetId || s.loginType !== state.login) return;
      if (!inRange(s.login)) return;
      if (!map.has(s.id)) map.set(s.id, s);
    });
    return [...map.values()];
  }

  function hostRows() {
    const ds = dataset();
    const ipQuery = String($('sa2-host-ip').value || '').trim();
    return ds.assets.filter(SD.isHost).map((a) => {
      const sessions = collectSessions(ds, a.id);
      return { asset: a, ip: ds.ipFor(a), region: inv.getSiteLabel(state.site), sessions, last: sessions.reduce((m, s) => (s.login > m ? s.login : m), '') };
    }).filter((h) => h.sessions.length)
      .filter((h) => !ipQuery || h.ip.includes(ipQuery)); // 主机IP查询条件：包含匹配
  }

  function sortRows(rows, sort, keys) {
    const dir = sort.dir === 'asc' ? 1 : -1;
    return rows.slice().sort((a, b) => {
      const va = keys[sort.key](a), vb = keys[sort.key](b);
      return va === vb ? 0 : (va < vb ? -dir : dir);
    });
  }

  const HOST_KEYS = { name: (h) => h.asset.name, ip: (h) => h.ip, region: (h) => h.region, last: (h) => h.last };
  const LINK_KEYS = { start: (s) => s.login, end: (s) => (s.end || '9999-12-31T23:59:59') };

  function sortBtn(kind, key, label, sort) {
    const on = sort.key === key;
    return '<th aria-sort="' + (on ? (sort.dir === 'desc' ? 'descending' : 'ascending') : 'none') + '"><button class="audit-sort' + (on ? ' is-active' : '') + '" data-' + kind + 'sort="' + key + '" title="按' + label + '排序">' + label + (on ? '<span class="audit-sort-arrow">' + (sort.dir === 'desc' ? '↓' : '↑') + '</span>' : '') + '</button></th>';
  }

  function chainText(s) {
    const hops = s.hops && s.hops.length ? s.hops : [{ src: s.sourceIp, dst: s.destIp, user: s.user }];
    const parts = [esc(hops[0].src)];
    hops.forEach((hp) => parts.push(esc(hp.dst) + (hp.user && hp.user !== '—' ? '(' + esc(hp.user) + ')' : '')));
    return parts.join(' &gt;&gt;&gt; ');
  }

  function renderHosts() {
    const rows = sortRows(hostRows(), state.hostSort, HOST_KEYS);
    $('sa2-host-title').textContent = state.login + '行为';
    $('sa2-host-count').textContent = rows.length + ' 台主机';
    const head = '<tr><th aria-label="展开"></th>' + sortBtn('h', 'name', '主机名', state.hostSort) + sortBtn('h', 'ip', '主机IP', state.hostSort) + sortBtn('h', 'region', '区域', state.hostSort) + sortBtn('h', 'last', '最新一次登录时间', state.hostSort) + '</tr>';
    const body = rows.length ? rows.map((h) => {
      const open = state.expandHost === h.asset.id;
      return '<tr class="sa2-host-main"><td><button class="audit-expand" data-host="' + esc(h.asset.id) + '" aria-expanded="' + open + '" aria-label="' + (open ? '收起' : '展开') + '链路信息列表">' + (open ? '−' : '＋') + '</button></td><td>' + esc(shortName(h.asset.name)) + '</td><td>' + esc(h.ip) + '</td><td>' + esc(h.region) + '</td><td class="audit-time">' + esc(fmtTime(h.last)) + '</td></tr>' + (open ? linkTable(h) : '');
    }).join('') : '<tr><td colspan="5" class="sa2-none">当前条件下无' + esc(state.login) + '行为记录</td></tr>';
    $('sa2-host-body').innerHTML = '<table class="audit-table sa2-host-table"><colgroup><col style="width:48px"><col><col><col><col></colgroup><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  }

  function linkTable(h) {
    if (state.login === '本机登录') return localLinkTable(h); // 本机：源与目的同为本机，只列本机IP
    if (state.login === 'Xmanager登录') return xmLinkTable(h);
    const rows = sortRows(h.sessions, state.linkSort, LINK_KEYS);
    const body = rows.map((s) => {
      const open = state.expandLink === s.id;
      return '<tr class="sa2-link-main"><td><button class="audit-expand" data-link="' + esc(s.id) + '" aria-expanded="' + open + '" aria-label="' + (open ? '收起' : '展开') + '链路分段信息">' + (open ? '−' : '＋') + '</button></td><td class="audit-time">' + esc(fmtTime(s.login)) + '</td><td class="audit-time">' + (s.end ? esc(fmtTime(s.end)) : '<span class="audit-chain-active">链路连接中</span>') + '</td><td>' + chainText(s) + '</td></tr>' + (open ? segTable(s) : '');
    }).join('');
    const lhead = '<tr><th aria-label="展开"></th>' + sortBtn('l', 'start', '开始时间', state.linkSort) + sortBtn('l', 'end', '结束时间', state.linkSort) + '<th>链路信息</th></tr>';
    return '<tr class="sa2-expand-row"><td colspan="5"><div class="sa2-link-wrap"><table class="audit-table sa2-link-table"><colgroup><col style="width:48px"><col style="width:195px"><col style="width:195px"><col></colgroup><thead>' + lhead + '</thead><tbody>' + (rows.length ? body : '<tr><td colspan="4" class="sa2-none">该主机在查询范围内无' + esc(state.login) + '会话</td></tr>') + '</tbody></table></div></td></tr>';
  }

  /* 本机 模式链路列表：本机登录的源与目的同为该主机，只列本机IP，无源IP/目的IP 两列 */
  function localLinkTable(h) {
    const rows = sortRows(h.sessions, state.linkSort, LINK_KEYS);
    const body = rows.map((s) => '<tr class="sa2-link-main"><td>' + esc(s.user) + '</td><td>' + esc(s.destIp) + '</td><td class="audit-time">' + esc(fmtTime(s.login)) + '</td><td class="audit-time">' + (s.end ? esc(fmtTime(s.end)) : '<span class="audit-chain-active">链路连接中</span>') + '</td><td><button class="audit-link" data-ops="' + esc(s.id) + '">操作记录</button></td></tr>').join('');
    const lhead = '<tr><th>用户名</th><th>本机IP</th>' + sortBtn('l', 'start', '开始时间', state.linkSort) + sortBtn('l', 'end', '结束时间', state.linkSort) + '<th>操作</th></tr>';
    return '<tr class="sa2-expand-row"><td colspan="5"><div class="sa2-link-wrap"><table class="audit-table sa2-link-table"><colgroup><col style="width:110px"><col style="width:200px"><col style="width:190px"><col style="width:195px"><col></colgroup><thead>' + lhead + '</thead><tbody>' + (rows.length ? body : '<tr><td colspan="5" class="sa2-none">该主机在查询范围内无本机登录会话</td></tr>') + '</tbody></table></div></td></tr>';
  }

  /* Xmanager 模式链路列表：用户名/源IP/目的IP/开始/结束/操作，无分段展开，行内直接操作记录 */
  function xmLinkTable(h) {
    const rows = sortRows(h.sessions, state.linkSort, LINK_KEYS);
    const body = rows.map((s) => '<tr class="sa2-link-main"><td>' + esc(s.user) + '</td><td>' + esc(s.sourceIp) + '</td><td>' + esc(s.destIp) + '</td><td class="audit-time">' + esc(fmtTime(s.login)) + '</td><td class="audit-time">' + (s.end ? esc(fmtTime(s.end)) : '<span class="audit-chain-active">链路连接中</span>') + '</td><td><button class="audit-link" data-ops="' + esc(s.id) + '">操作记录</button></td></tr>').join('');
    const lhead = '<tr><th>用户名</th><th>源IP</th><th>目的IP</th>' + sortBtn('l', 'start', '开始时间', state.linkSort) + sortBtn('l', 'end', '结束时间', state.linkSort) + '<th>操作</th></tr>';
    return '<tr class="sa2-expand-row"><td colspan="5"><div class="sa2-link-wrap"><table class="audit-table sa2-link-table"><colgroup><col style="width:110px"><col style="width:170px"><col style="width:170px"><col style="width:190px"><col style="width:195px"><col></colgroup><thead>' + lhead + '</thead><tbody>' + (rows.length ? body : '<tr><td colspan="6" class="sa2-none">该主机在查询范围内无Xmanager会话</td></tr>') + '</tbody></table></div></td></tr>';
  }

  function segTable(s, colspan) {
    const hops = s.hops && s.hops.length ? s.hops : [{ src: s.sourceIp, dst: s.destIp, user: s.user, login: s.login, end: s.end }];
    const rows = hops.map((hp, i) => '<tr><td>' + esc(hp.src) + '</td><td>' + esc(hp.dst) + '</td><td class="audit-time">' + esc(fmtTime(hp.login || s.login)) + '</td><td class="audit-time">' + (hp.end ? esc(fmtTime(hp.end)) : '<span class="audit-chain-active">链路连接中</span>') + '</td><td>' + esc(hp.user || s.user) + '</td><td><button class="audit-link" data-ops="' + esc(s.id) + '">操作记录</button></td></tr>').join('');
    return '<tr class="sa2-expand-row"><td colspan="' + (colspan || 4) + '"><div class="sa2-seg-wrap"><table class="audit-table sa2-seg-table"><colgroup><col style="width:200px"><col style="width:200px"><col style="width:190px"><col style="width:195px"><col style="width:110px"><col></colgroup><thead><tr><th>源IP</th><th>目的IP</th><th>开始时间</th><th>结束时间</th><th>系统用户</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table></div></td></tr>';
  }

  /* ---------- 人员审计（用户维度）：SSH登录用户列表 → 链路具体行为 ---------- */
  /* SSH登录：用户名/主机名/开始/结束/链路信息（IP >>> IP(用户) 单条路径），点击＋展开链路具体行为；
     Xmanager登录：与参考界面一致 —— 用户名/源IP/目的IP/开始/结束/链路信息（源 >>> 目的(用户)）/操作，行内操作记录，无分段展开；
     本机登录：与行为审计本机链路列表一致 —— 用户名/本机IP/开始/结束/操作（本机IP与主机IP一致），行内操作记录，无分段展开 */
  const P_BASE = [
    { key: 'user', label: '用户名', width: 110, sort: 'user' },
    { key: 'host', label: '主机名', width: 210, sort: 'host' }
  ];
  const P_TIME = [
    { key: 'start', label: '开始时间', width: 190, sort: 'start' },
    { key: 'end', label: '结束时间', width: 195, sort: 'end' }
  ];
  const P_CHAIN = { key: 'chain', label: '链路信息', width: 0, pick: 'chain' };
  const P_PICKS = ['user', 'host', 'start', 'end', 'chain'];
  function pIsXm() { return state.plogin === 'Xmanager登录'; }
  function pIsLocal() { return state.plogin === '本机登录'; }
  function pInline() { return pIsXm() || pIsLocal(); }
  function pColDefs() {
    let all;
    if (pIsXm()) {
      all = [P_BASE[0],
             { key: 'src', label: '源IP', width: 150 },
             { key: 'dst', label: '目的IP', width: 150 }]
            .concat(P_TIME, [P_CHAIN], [{ key: 'op', label: '操作', width: 110 }]);
    } else if (pIsLocal()) {
      all = [P_BASE[0],
             { key: 'local', label: '本机IP', width: 200 }]
            .concat(P_TIME, [{ key: 'op', label: '操作', width: 110 }]);
    } else {
      all = P_BASE.concat(P_TIME, [P_CHAIN]);
    }
    return all.filter((c) => state.pCols[c.pick || c.key] !== false);
  }
  const P_KEYS = {
    user: (r) => r.user, host: (r) => r.host,
    start: (r) => r.s.login, end: (r) => (r.s.end || '9999-12-31T23:59:59')
  };

  function pInRange(iso) { const d = String(iso).slice(0, 10); return d >= state.pstart && d <= state.pend; }

  function personRows() {
    const ds = dataset(state.psite);
    const uq = String($('sa2-p-user').value || '').trim().toLowerCase();
    const seen = new Set();
    const rows = [];
    ds.records.forEach((e) => {
      const s = e.session;
      if (!s || s.loginType !== state.plogin || seen.has(s.id)) return;
      if (!pInRange(s.login)) return;
      if (uq && String(s.user).toLowerCase().indexOf(uq) === -1) return; // 用户名查询条件：包含匹配
      const asset = ds.assets.find((a) => a.id === s.assetId);
      if (!asset) return;
      seen.add(s.id);
      rows.push({ s, asset, host: shortName(asset.name), user: s.user });
    });
    return rows;
  }

  function renderPersonnel() {
    const xm = pIsXm();
    const inline = pInline();
    const rows = sortRows(personRows(), state.pSort, P_KEYS);
    const cols = pColDefs();
    const colspan = cols.length + (inline ? 0 : 1);
    $('sa2-person-title').textContent = state.plogin + '用户列表';
    $('sa2-person-count').textContent = rows.length + ' 条链路';
    $('sa2-person-hint').textContent = pIsLocal()
      ? '默认按最新一次登录时间倒序；本机IP与主机IP一致，行内「操作记录」查看本机终端操作'
      : xm
        ? '默认按最新一次登录时间倒序；点击列头切换排序，行内「操作记录」查看终端操作'
        : '默认按最新一次登录时间倒序；点击列头切换排序，点击＋展开链路具体行为';
    // 属性列选择面板：Xmanager 无主机名列，本机模式无主机名与链路信息列，隐藏对应勾选框
    const panel = $('sa2-colpanel');
    const hostPick = panel.querySelector('input[data-pcol="host"]');
    if (hostPick) hostPick.parentNode.style.display = xm || pIsLocal() ? 'none' : '';
    const chainPick = panel.querySelector('input[data-pcol="chain"]');
    if (chainPick) chainPick.parentNode.style.display = pIsLocal() ? 'none' : '';
    const cg = '<colgroup>' + (inline ? '' : '<col style="width:48px">') + cols.map((c) => '<col' + (c.width ? ' style="width:' + c.width + 'px"' : '') + '>').join('') + '</colgroup>';
    const head = '<tr>' + (inline ? '' : '<th aria-label="展开"></th>') + cols.map((c) => (c.sort ? sortBtn('p', c.sort, c.label, state.pSort) : '<th>' + c.label + '</th>')).join('') + '</tr>';
    const body = rows.length ? rows.map((r) => {
      const open = state.pExpand === r.s.id;
      const cells = cols.map((c) => {
        if (c.key === 'user') return '<td>' + esc(r.user) + '</td>';
        if (c.key === 'host') return '<td>' + esc(r.host) + '</td>';
        if (c.key === 'start') return '<td class="audit-time">' + esc(fmtTime(r.s.login)) + '</td>';
        if (c.key === 'end') return '<td class="audit-time">' + (r.s.end ? esc(fmtTime(r.s.end)) : '<span class="audit-chain-active">链路连接中</span>') + '</td>';
        if (c.key === 'src') return '<td>' + esc(r.s.sourceIp) + '</td>';
        if (c.key === 'dst') return '<td>' + esc(r.s.destIp) + '</td>';
        if (c.key === 'local') return '<td>' + esc(r.s.sourceIp) + '</td>';
        if (c.key === 'op') return '<td><button class="audit-link" data-ops="' + esc(r.s.id) + '">操作记录</button></td>';
        return '<td class="sa2-chain-cell">' + chainText(r.s) + '</td>';
      }).join('');
      const lead = inline ? '' : '<td><button class="audit-expand" data-pexpand="' + esc(r.s.id) + '" aria-expanded="' + open + '" aria-label="' + (open ? '收起' : '展开') + '链路具体行为列表">' + (open ? '−' : '＋') + '</button></td>';
      return '<tr class="sa2-person-main">' + lead + cells + '</tr>' + (!inline && open ? segTable(r.s, colspan) : '');
    }).join('') : '<tr><td colspan="' + colspan + '" class="sa2-none">当前条件下无' + esc(state.plogin) + '用户行为记录</td></tr>';
    $('sa2-person-body').innerHTML = '<table class="audit-table sa2-person-table">' + cg + '<thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  }

  /* ---------- 主机详细信息抽屉 ---------- */
  const CMD_POOL = [
    ['cat /etc/passwd', '/root'],
    ['systemctl status nce-agent', '/opt/nce/bin'],
    ['df -h', '/root'],
    ['ls -l /var/log', '/var/log'],
    ['tail -n 20 /var/log/messages', '/var/log'],
    ['cd /opt/nce/conf && ls', '/opt/nce/conf'],
    ['who', '/root'],
    ['free -m', '/root']
  ];
  const seedOf = (str) => { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function commandsFor(s) {
    const seed = seedOf(s.id);
    const count = 4 + (seed % 2);
    const cmds = [];
    for (let k = 0; k < count; k++) {
      const last = k === count - 1;
      const tpl = last ? ['exit', '/root'] : CMD_POOL[(seed + k * 3) % CMD_POOL.length];
      cmds.push({ cmd: tpl[0], path: tpl[1], time: wallAdd(s.login, 2 + k * 3) });
    }
    return cmds;
  }

  /* ---------- Shell 操作回放 ---------- */
  const OUT_POOL = {
    'cat /etc/passwd': ['root:x:0:0:root:/root:/bin/bash', 'bin:x:1:1:bin:/bin:/sbin/nologin', 'nceadm:x:1000:1000:NCE Oper User:/home/nceadm:/bin/bash'],
    'systemctl status nce-agent': ['\u25cf nce-agent.service - NCE Monitor Agent', '   Loaded: loaded (/usr/lib/systemd/system/nce-agent.service; enabled)', '   Active: active (running) since Thu 2026-09-24 09:12:05 CST', ' Main PID: 2317 (nce-agent)'],
    'df -h': ['Filesystem      Size  Used Avail Use% Mounted on', '/dev/sda2        99G   37G   57G  40% /', 'tmpfs            16G     0   16G   0% /dev/shm'],
    'ls -l /var/log': ['total 512', '-rw------- 1 root root   18K Oct  1 03:34 messages', '-rw------- 1 root root   42K Oct  1 03:34 secure', 'drwxr-xr-x 2 root root  4.0K Sep 24 09:12 audit'],
    'tail -n 20 /var/log/messages': ['Oct  1 03:34:01 p2000 systemd: Starting Daily Cleanup of Temporary Directories...', 'Oct  1 03:34:02 p2000 nce-agent: \u94fe\u8def\u540c\u6b65\u5b8c\u6210\uff0c\u4e0a\u4f20 128 \u6761\u8bb0\u5f55', 'Oct  1 03:34:05 p2000 sshd: Accepted publickey for nceadm from 10.30.20.24'],
    'cd /opt/nce/conf && ls': ['agent.conf  log4j.properties  quota.conf  ssl.properties'],
    'who': ['nceadm   pts/0        2026-10-02 12:10 (10.30.20.24)'],
    'free -m': ['              total        used        free      shared', 'Mem:          32108       9876      22232        312', 'Swap:          8063          0       8063'],
    'ls -vl': ['total 24', 'drwxr-xr-x 4 nceadm nceadm 4096 Oct  1 03:34 conf', '-rw-r--r-- 1 nceadm nceadm  512 Oct  1 03:34 readme.txt'],
    'cd ..': [],
    'cat agent.conf': ['agent.enable=true', 'agent.interval=30', 'server.addr=10.30.10.9:8443'],
    'pwd': ['/opt/nce'],
    'date': ['2026\u5e74 10\u6708 02\u65e5 \u661f\u671f\u4e94 12:13:25 CST']
  };
  // GBK 解码失真模拟：将 CJK 字符按固定散列映射到 Latin 补充区乱码字符
  const garble = (t) => String(t).replace(/[\u4e00-\u9fff\uff0c\uff1a\uff01\u3001\u3002]/g, (c) => String.fromCharCode(0xc0 + (c.charCodeAt(0) % 0x1f)));
  const applyEnc = (t, enc) => (enc === 'GBK' ? garble(t) : t);

  state.replay = { run: false, token: 0, sessionId: '', lines: [], shown: 0 };

  function replayTag() { return 'p2000-' + String(state.replay.ip || '').replace(/\./g, '-'); }

  /* 会话级回显：同一命令的输出按会话/序号确定性变化，并带入该会话的用户、主机与时间，
     使回放内容与抽屉操作记录（同一份会话日志）一一对应 —— 回放的是"那一次"的执行结果 */
  function outFor(cmd, s, k) {
    const seed = seedOf(s.id + '#' + k);
    const user = s.user || 'root';
    if (cmd === 'who') return [user + '    ' + (s.tty || 'pts/0') + '    ' + fmtTime(s.login) + ' (' + (s.sourceIp || '—') + ')'];
    if (cmd === 'date') return [fmtTime(s.login) + ' CST'];
    const pool = (OUT_POOL[cmd] || []).slice();
    if (cmd === 'cat /etc/passwd' && s.user && s.user !== 'root') pool.push(user + ':x:1001:1001::/home/' + user + ':/bin/bash');
    if (cmd === 'df -h' && pool[1]) pool[1] = pool[1].replace(/(\d+G\s+\d+G\s+)\d+G/, '$1' + (30 + seed % 25) + 'G');
    if (cmd === 'free -m' && pool[1]) pool[1] = pool[1].replace(/\b9876\b/, String(9000 + seed % 2500));
    return pool;
  }
  function buildReplayLines(host, s, cmds) {
    const lines = [
      { type: 'out', text: 'Last login: ' + fmtTime(s.login) + ' from ' + s.sourceIp },
      { type: 'dim', text: '欢迎使用链路审计操作回放终端，本次会话操作将被完整记录。' }
    ];
    cmds.forEach((c, i) => {
      const last = i === cmds.length - 1;
      lines.push({ type: 'dim', text: '# ' + fmtTime(c.time) }); // 该命令的会话记录时间，与抽屉操作时间列对应
      lines.push({ type: 'cmd', text: c.cmd, path: c.path, last });
      outFor(c.cmd, s, i).forEach((o) => lines.push({ type: 'out', text: o }));
      if (last) { lines.push({ type: 'dim', text: 'logout' }); lines.push({ type: 'dim', text: 'Connection to ' + replayTag() + ' closed.' }); }
    });
    return lines;
  }

  /* Xmanager/本机：回放当前选中终端的历史操作 */
  function currentXmTerminal(s) {
    return s.terminals && s.terminals.length ? (s.terminals[state.xmTerm] || s.terminals[0]) : null;
  }

  function buildXmReplayLines(host, s) {
    const cur = currentXmTerminal(s);
    const mode = (s.loginType || state.replay.loginType) === '本机登录' ? '本机终端' : 'Xmanager';
    const lines = [
      { type: 'out', text: 'Last login: ' + fmtTime(s.login) + ' from ' + s.sourceIp },
      { type: 'dim', text: mode + ' ' + cur.name + ' 会话操作回放，本次访问操作将被完整记录。' }
    ];
    cur.cmds.forEach((c, i) => {
      const last = i === cur.cmds.length - 1;
      lines.push({ type: 'dim', text: '# ' + fmtTime(c.time) }); // 该命令的会话记录时间，与抽屉操作时间列对应
      lines.push({ type: 'cmd', text: c.cmd, path: c.path, last });
      outFor(c.cmd, s, i).forEach((o) => lines.push({ type: 'out', text: o }));
      if (last) { lines.push({ type: 'dim', text: 'logout' }); lines.push({ type: 'dim', text: 'Connection to ' + replayTag() + ' closed.' }); }
    });
    return lines;
  }

  function promptHtml(host, line) {
    return '<span class="sa2-re-prompt">[nceadm@' + esc(replayTag()) + (line.path && line.path !== '/root' ? ' ' + esc(line.path) : ' ~') + ']$</span> <span class="sa2-re-cmd">' + applyEnc(line.text, $('sa2-replay-encoding').value) + '</span>';
  }

  function lineHtml(host, line) {
    if (line.type === 'cmd') return '<span class="sa2-re-line">' + promptHtml(host, line) + '</span>';
    const cls = line.type === 'dim' ? 'sa2-re-dim' : 'sa2-re-out';
    return '<span class="sa2-re-line ' + cls + '">' + applyEnc(line.text, $('sa2-replay-encoding').value) + '</span>';
  }

  function repaintReplay() {
    const host = state.replay.host;
    $('sa2-replay-screen').innerHTML = state.replay.lines.slice(0, state.replay.shown).map((l) => lineHtml(host, l)).join('');
    $('sa2-replay-screen').scrollTop = $('sa2-replay-screen').scrollHeight;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function runReplay() {
    const st = state.replay;
    const token = ++st.token; // 令牌中断旧轮回放
    st.run = true;
    st.shown = 0;
    repaintReplay();
    for (let i = 0; i < st.lines.length; i++) {
      if (st.token !== token) return;
      st.shown = i + 1;
      repaintReplay();
      const sp = Math.max(1, Number($('sa2-replay-speed').value) || 1);
      const d = 640 / sp;
      await sleep(st.lines[i].type === 'cmd' ? d * 2 : d);
    }
    if (st.token === token) $('sa2-replay-status').textContent = '回放结束 · 共 ' + st.lines.length + ' 行 · 编码格式 ' + $('sa2-replay-encoding').value + ' · 回放速度 ' + $('sa2-replay-speed').value;
  }

  function syncEncSpeed(fromId, toId) {
    $(toId).value = $(fromId).value;
  }

  function openReplay() {
    const st = state.replay;
    const host = st.host, s = findSession(st.sessionId);
    if (!host || !s) return;
    // 挂到 body 顶层：画布 transform 缩放环境下与右侧抽屉存在合成层级冲突，脱离后恒在最上层
    const layer = $('sa2-replay-layer');
    if (layer.parentElement !== document.body) document.body.appendChild(layer);
    // 抽屉保留，回放窗在抽屉左侧剩余区域居中，便于与操作记录比对
    const drawer = document.querySelector('#sa2-drawer-layer .audit-drawer');
    const drawerLeft = drawer ? drawer.getBoundingClientRect().left : 0;
    const avail = Math.max(640, Math.min(window.innerWidth, drawerLeft || window.innerWidth));
    layer.style.paddingRight = Math.max(0, window.innerWidth - avail) + 'px';
    syncEncSpeed('sa2-drawer-encoding', 'sa2-replay-encoding');
    syncEncSpeed('sa2-drawer-speed', 'sa2-replay-speed');
    const xm = state.replay.xm && currentXmTerminal(s);
    st.lines = xm ? buildXmReplayLines(host, s) : buildReplayLines(host, s, commandsFor(s));
    $('sa2-replay-title').textContent = '操作回放 · ' + shortName(host.name) + (xm ? ' · ' + xm.name : '');
    $('sa2-replay-meta').textContent = '会话 ' + s.id + ' · ' + s.sourceIp + ' >>> ' + s.destIp + ' · ' + fmtTime(s.login) + (s.end ? ' ~ ' + fmtTime(s.end) : '') + (xm ? ' · 回放终端：' + xm.name : '');
    $('sa2-replay-status').textContent = '正在回放…';
    $('sa2-replay-layer').hidden = false;
    $('sa2-replay-screen').focus();
    runReplay();
  }

  function closeReplay() {
    state.replay.token++;
    state.replay.run = false;
    $('sa2-replay-layer').hidden = true;
    $('sa2-replay-layer').style.paddingRight = '';
  }

  function opsTableHtml(cmds) {
    return '<table class="audit-table audit-ops-table"><colgroup><col><col style="width:200px"><col style="width:180px"></colgroup><thead><tr><th>操作命令</th><th>操作时间</th><th>操作路径</th></tr></thead><tbody>' + cmds.map((c) => '<tr><td>' + esc(c.cmd) + '</td><td>' + esc(c.time) + '</td><td>' + esc(c.path) + '</td></tr>').join('') + '</tbody></table>';
  }

  /* Xmanager/本机 模式抽屉：左侧终端列表 + 右侧当前终端操作命令（操作时间倒序，时间格式化为 YYYY-MM-DD HH:MM:SS） */
  function renderXmDrawer(s) {
    const terms = s.terminals;
    const cur = currentXmTerminal(s);
    const cmds = cur.cmds.slice().sort((a, b) => (a.time < b.time ? 1 : -1)) // 操作时间倒序
      .map((c) => ({ cmd: c.cmd, path: c.path, time: fmtTime(c.time) }));
    $('sa2-drawer-body').innerHTML = '<div class="sa2-xm-layout"><div class="sa2-xm-terms" role="tablist" aria-label="终端列表">' + terms.map((t, i) => '<button class="sa2-xm-term' + (i === state.xmTerm ? ' is-active' : '') + '" data-xterm="' + i + '" aria-pressed="' + (i === state.xmTerm) + '">' + esc(t.name) + '</button>').join('') + '</div><div class="sa2-xm-grid">' + opsTableHtml(cmds) + '</div></div>';
    $('sa2-drawer-count').textContent = '第 1 到第 ' + cmds.length + ' 条，共 ' + cmds.length + ' 条 · 当前终端：' + cur.name;
  }

  function openDrawer(sessionId) {
    const rec = sessionById(sessionId);
    if (!rec) return;
    const s = rec.s, host = rec.asset, lt = s.loginType || state.login;
    state.replay.sessionId = sessionId;
    state.replay.host = host;
    state.replay.loginType = lt;
    state.replay.ip = rec.ds.ipFor(host);
    state.xmTerm = 0;
    state.replay.xm = lt !== 'SSH登录' && Array.isArray(s.terminals) && s.terminals.length > 0;
    $('sa2-drawer-title').textContent = (lt === '本机登录' ? '本机详细信息 · ' : '主机详细信息 · ') + shortName(host.name);
    if (state.replay.xm) renderXmDrawer(s);
    else {
      const cmds = commandsFor(s).slice().sort((a, b) => (a.time < b.time ? 1 : -1)); // 操作时间倒序
      $('sa2-drawer-body').innerHTML = opsTableHtml(cmds);
      $('sa2-drawer-count').textContent = '第 1 到第 ' + cmds.length + ' 条，共 ' + cmds.length + ' 条';
    }
    $('sa2-drawer-layer').hidden = false;
    state.drawerOpen = true;
    $('sa2-drawer-close').focus();
  }
  function findSession(sessionId) {
    const rec = sessionById(sessionId);
    return rec ? rec.s : null;
  }
  function closeDrawer() {
    closeReplay();
    $('sa2-drawer-layer').hidden = true;
    state.drawerOpen = false;
    $('sa2-notice').classList.remove('is-drawer');
  }

  let noticeTimer = 0;
  function notify(msg) {
    const n = $('sa2-notice');
    n.textContent = msg;
    // 抽屉打开时居中于抽屉左侧剩余区域，避免提示被抽屉遮挡
    n.classList.toggle('is-drawer', !!state.drawerOpen);
    n.classList.add('is-visible');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => n.classList.remove('is-visible'), 2200);
  }

  /* ---------- 查询条件 ---------- */
  function applyQuery() {
    const start = $('sa2-start').value, end = $('sa2-end').value;
    const err = $('sa2-query-error');
    if (!start || !end || start > end) {
      err.textContent = !start || !end ? '请选择开始日期与结束日期' : '开始日期不能晚于结束日期';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    state.start = start; state.end = end;
    state.expandHost = ''; state.expandLink = '';
    renderHosts();
  }
  function setDefaultRange() { $('sa2-start').value = SD.dateAt(1); $('sa2-end').value = BASE; } // 默认前一天 ~ 当天

  /* ---------- 人员审计查询条件 ---------- */
  function applyPQuery() {
    const start = $('sa2-p-start').value, end = $('sa2-p-end').value;
    const err = $('sa2-p-query-error');
    if (!start || !end || start > end) {
      err.textContent = !start || !end ? '请选择开始日期与结束日期' : '开始日期不能晚于结束日期';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    state.pstart = start; state.pend = end;
    state.pExpand = '';
    renderPersonnel();
  }
  function setDefaultPRange() { $('sa2-p-start').value = SD.dateAt(1); $('sa2-p-end').value = BASE; }

  function switchTab(tab) {
    const behavior = tab === 'behavior';
    $('sa2-behavior').hidden = !behavior;
    $('sa2-personnel').hidden = behavior;
    $('sa2-tab-behavior').setAttribute('aria-selected', String(behavior));
    $('sa2-tab-personnel').setAttribute('aria-selected', String(!behavior));
    $('sa2-tab-behavior').tabIndex = behavior ? 0 : -1;
    $('sa2-tab-personnel').tabIndex = behavior ? -1 : 0;
    $('sa2-tab-note').textContent = behavior ? '按主机查看各登录方式的访问链路与操作行为。' : '按用户查看登录访问链路与链路具体行为。';
    closeColPanel();
  }

  /* 属性列显示选择（列表右上角方块按钮） */
  function closeColPanel() {
    const p = $('sa2-colpanel');
    if (p.hidden) return;
    p.hidden = true;
    $('sa2-colbtn').setAttribute('aria-expanded', 'false');
  }

  function toggleSort(sort, key) {
    if (sort.key === key) sort.dir = sort.dir === 'desc' ? 'asc' : 'desc';
    else { sort.key = key; sort.dir = 'desc'; }
  }

  /* ---------- 事件绑定 ---------- */
  $('sa2-site').innerHTML = inv.sites.map((s, i) => '<option value="' + i + '">' + esc(inv.getSiteLabel(s)) + '</option>').join('');
  setDefaultRange();
  applyQuery();

  $('sa2-p-site').innerHTML = inv.sites.map((s, i) => '<option value="' + i + '">' + esc(inv.getSiteLabel(s)) + '</option>').join('');
  setDefaultPRange();
  applyPQuery();

  $('sa2-query-form').addEventListener('submit', (e) => { e.preventDefault(); applyQuery(); });
  $('sa2-reset').addEventListener('click', () => { $('sa2-site').value = '0'; $('sa2-login').value = 'SSH登录'; $('sa2-host-ip').value = ''; state.site = inv.sites[0]; state.login = 'SSH登录'; state.hostSort = { key: 'last', dir: 'desc' }; state.linkSort = { key: 'end', dir: 'desc' }; setDefaultRange(); applyQuery(); });
  $('sa2-login').addEventListener('change', (e) => { state.login = e.target.value; state.expandHost = ''; state.expandLink = ''; $('sa2-host-title').textContent = state.login + '行为'; renderHosts(); });
  $('sa2-site').addEventListener('change', (e) => { state.site = inv.sites[Number(e.target.value)]; state.expandHost = ''; state.expandLink = ''; renderHosts(); });

  $('sa2-p-query-form').addEventListener('submit', (e) => { e.preventDefault(); applyPQuery(); });
  $('sa2-p-reset').addEventListener('click', () => { $('sa2-p-site').value = '0'; $('sa2-p-login').value = 'SSH登录'; $('sa2-p-user').value = ''; state.psite = inv.sites[0]; state.plogin = 'SSH登录'; state.pSort = { key: 'start', dir: 'desc' }; state.pExpand = ''; state.pCols = { user: true, host: true, start: true, end: true, chain: true }; document.querySelectorAll('#sa2-colpanel input[data-pcol]').forEach((cb) => { cb.checked = true; }); setDefaultPRange(); applyPQuery(); });
  $('sa2-p-login').addEventListener('change', (e) => { state.plogin = e.target.value; state.pExpand = ''; renderPersonnel(); });
  $('sa2-p-site').addEventListener('change', (e) => { state.psite = inv.sites[Number(e.target.value)]; state.pExpand = ''; renderPersonnel(); });

  $('sa2-colbtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const p = $('sa2-colpanel');
    p.hidden = !p.hidden;
    $('sa2-colbtn').setAttribute('aria-expanded', String(!p.hidden));
  });
  $('sa2-colpanel').addEventListener('click', (e) => e.stopPropagation());
  $('sa2-colpanel').addEventListener('change', (e) => {
    const cb = e.target.closest('input[data-pcol]');
    if (!cb) return;
    const on = P_PICKS.filter((k) => state.pCols[k]).length;
    if (!cb.checked && on <= 1) { cb.checked = true; notify('至少保留一个显示属性'); return; }
    state.pCols[cb.dataset.pcol] = cb.checked;
    renderPersonnel();
  });
  document.addEventListener('click', closeColPanel);

  $('sa2-tab-behavior').addEventListener('click', () => switchTab('behavior'));
  $('sa2-tab-personnel').addEventListener('click', () => switchTab('personnel'));

  $('sa2-host-body').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.hsort) { toggleSort(state.hostSort, b.dataset.hsort); renderHosts(); return; }
    if (b.dataset.lsort) { toggleSort(state.linkSort, b.dataset.lsort); renderHosts(); return; }
    if (b.dataset.host) { state.expandHost = state.expandHost === b.dataset.host ? '' : b.dataset.host; state.expandLink = ''; renderHosts(); return; }
    if (b.dataset.link) { state.expandLink = state.expandLink === b.dataset.link ? '' : b.dataset.link; renderHosts(); return; }
    if (b.dataset.ops) { openDrawer(b.dataset.ops); return; }
  });

  $('sa2-person-body').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.psort) { toggleSort(state.pSort, b.dataset.psort); renderPersonnel(); return; }
    if (b.dataset.pexpand) { state.pExpand = state.pExpand === b.dataset.pexpand ? '' : b.dataset.pexpand; renderPersonnel(); return; }
    if (b.dataset.ops) { openDrawer(b.dataset.ops); return; }
  });

  $('sa2-drawer-close').addEventListener('click', closeDrawer);
  $('sa2-drawer-layer').addEventListener('click', (e) => { if (e.target === $('sa2-drawer-layer')) closeDrawer(); });
  $('sa2-drawer-body').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-xterm]');
    if (!b) return;
    const s = state.replay.sessionId ? findSession(state.replay.sessionId) : null;
    if (!s || !state.replay.xm) return;
    state.xmTerm = Number(b.dataset.xterm);
    renderXmDrawer(s); // 切换终端显示对应操作命令；再次点击操作回放即回放该终端
  });
  $('sa2-drawer-replay').addEventListener('click', () => {
    const s = state.replay.sessionId ? findSession(state.replay.sessionId) : null;
    if (!s) return;
    if (!s.end) { notify('链路连接中，无法查看操作回放！'); return; }
    openReplay();
  });
  $('sa2-replay-close').addEventListener('click', closeReplay);
  $('sa2-replay-layer').addEventListener('click', (e) => { if (e.target === $('sa2-replay-layer')) closeReplay(); });
  $('sa2-replay-again').addEventListener('click', () => runReplay());
  $('sa2-replay-speed').addEventListener('change', () => { syncEncSpeed('sa2-replay-speed', 'sa2-drawer-speed'); });
  $('sa2-drawer-speed').addEventListener('change', () => { syncEncSpeed('sa2-drawer-speed', 'sa2-replay-speed'); });
  $('sa2-replay-encoding').addEventListener('change', () => { syncEncSpeed('sa2-replay-encoding', 'sa2-drawer-encoding'); if (state.replay.shown) repaintReplay(); });
  $('sa2-drawer-encoding').addEventListener('change', () => { syncEncSpeed('sa2-drawer-encoding', 'sa2-replay-encoding'); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('sa2-replay-layer').hidden) closeReplay();
    else if (state.drawerOpen) closeDrawer();
  });
}());
