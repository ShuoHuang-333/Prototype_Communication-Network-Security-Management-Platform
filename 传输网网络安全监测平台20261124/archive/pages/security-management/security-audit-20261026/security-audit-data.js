/* Static interaction fixtures, not collected telemetry. Field/dictionary provenance and
 * prototype-only assessment rules are documented in docs/security-audit.md. */
(function () {
  'use strict';
  const inventory = window.PlatformSiteInventory;
  const categories = { hardware: '物理硬件类', system: '系统软件类', network: '网络通信类', application: '业务应用类', connection: '连接行为类', composite: '复合行为类' };
  const catalog = {
    SESSION_LOGIN: { name: '会话登录', code: '0x021a', table: '表186', actions: ['登录', '登录中'] },
    SESSION_LOGOUT: { name: '会话退出', code: '0x021b', table: '表187', actions: ['退出', '阻断'] },
    SESSION_OPER: { name: '会话操作', code: '0x021c', table: '表188', actions: ['会话操作'] },
    FILE_CHANGE: { name: '文件变更', code: '0x0214', table: '表180', actions: { 1: '文件链接变更', 2: '文件权限变更', 4: '文件所属用户变更', 8: '文件所属用户组变更', 16: '文件hash变更' } },
    PROC_START_STOP: { name: '进程启停', code: '0x0218', table: '表184', actions: ['启动', '停止', '阻断'] },
    FILE_ACCESS: { name: '文件访问', code: '0x0216', table: '表182', actions: ['文件访问'] },
    USER_ADD_DEL: { name: '用户增删', code: '0x0205', table: '表165', actions: ['新增', '删除'] },
    SERV_START_STOP: { name: '服务启停', code: '0x0212', table: '表178', actions: ['启动', '停止'] },
    PERI_CONNECT_UNPLUG: { name: '外设接入拔出', code: '0x0107', table: '表158', actions: ['接入', '拔出'] },
    NET_ACCESS: { name: '网络访问', code: '0x0503', table: '表205', actions: ['通信建立', '通信发现', '通信持续', '通信断开', '通信超时', '阻断'] },
    NODE_ONLINE_OFFLINE: { name: '空间节点在离线', code: '0x0502', table: '表204', actions: ['上线', '下线'] }
  };
  Object.values(catalog).forEach(model => { model.category = model.code.startsWith('0x01') ? 'hardware' : model.code.startsWith('0x02') ? 'system' : 'connection'; });
  const referenceEnd = '2026-10-02';
  function dateAt(days) { return new Date(Date.parse(referenceEnd + 'T00:00:00+08:00') - days * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }); }
  const isHost = asset => ['服务器', '终端'].includes(asset.category);
  function forSite(site) {
    const assets = inventory.getSiteAssets(site);
    const hosts = assets.filter(isHost).slice(0, 4);
    const records = [];
    const ipFor = asset => '10.' + (30 + inventory.sites.indexOf(site)) + '.10.' + (10 + assets.indexOf(asset));
    let serial = 0;
    function add(asset, day, time, model, values = {}) {
      const event = Object.assign({
        id: site.id + '-audit-' + String(++serial).padStart(4, '0'), assetId: asset.id,
        time: dateAt(day) + 'T' + time + '+08:00', model, type: 0, result: 0, labels: [],
        source: 1, sourceName: '主机监测', actor: null, session: null, process: null,
        target: '—', content: '', details: {},
      }, values);
      records.push(event);
      return event;
    }
    [0, 1, 2, 3, 5, 6, 9, 12, 18, 26].forEach(day => {
      hosts.forEach((asset, i) => {
        const user = i % 2 === 0 ? 'root' : 'nceadmin';
        const h = String(9 + i).padStart(2, '0');
        const loginType = ['SSH登录', 'Xmanager登录', '本机登录'][(day + i) % 3];
        const loginWay = { 'SSH登录': 'SSH', 'Xmanager登录': 'Xmanager', '本机登录': '本机终端' }[loginType];
        const siteIdx = inventory.sites.indexOf(site);
        const active = day === 0;
        const end = active ? null : dateAt(day) + 'T' + h + ':25:00+08:00';
        const session = { id: site.id + '-session-' + day + '-' + i, user, assetId: asset.id, loginType,
          // 本机登录为本机终端访问，源IP 与主机IP 一致
          sourceIp: loginType === '本机登录' ? ipFor(asset) : '10.' + (30 + siteIdx) + '.20.' + (21 + i), sourcePort: 51000 + day * 10 + i,
          destIp: ipFor(asset), destPort: 22, method: { 'SSH登录': 'SSH', 'Xmanager登录': 'Xstart', '本机登录': 'Console' }[loginType], methodCode: 5, tty: loginType === '本机登录' ? 'tty1' : 'pts/' + i,
          login: dateAt(day) + 'T' + h + ':10:00+08:00', end };
        // SSH 多跳：接入节点 → 跳板节点（0~2 个）→ 目标主机；非 SSH 单段直达
        const jumpN = loginType === 'SSH登录' ? [1, 2, 0, 1][i] : 0;
        const chain = [session.sourceIp];
        for (let j = 1; j <= jumpN; j++) chain.push('10.' + (30 + siteIdx) + '.20.' + (60 + i * 3 + j));
        chain.push(ipFor(asset));
        session.hops = chain.slice(0, -1).map((src, j) => ({ src, dst: chain[j + 1], user,
          login: dateAt(day) + 'T' + h + ':' + String(10 + j).padStart(2, '0') + ':00+08:00',
          end: active ? null : j === chain.length - 2 ? end : dateAt(day) + 'T' + h + ':' + String(15 + j).padStart(2, '0') + ':00+08:00' }));
        // Xmanager：一次访问可打开多个终端（终端1/7/11）；本机登录只有本机一个终端
        if (loginType === 'Xmanager登录' || loginType === '本机登录') {
          const seed = (day * 31 + i * 17 + 5) % 89;
          const tNos = loginType === '本机登录' ? [1] : [1, 7, 11].slice(0, 2 + (seed % 2));
          const XM_CMDS = [['ls -vl', '/home/nceadm'], ['cd ..', '/home'], ['cat agent.conf', '/opt/nce/conf'], ['pwd', '/opt/nce'], ['date', '/root'], ['df -h', '/root'], ['free -m', '/root'], ['who', '/root']];
          session.terminals = tNos.map((no, t) => ({
            name: '终端' + no,
            cmds: Array.from({ length: 4 + (seed + t * 7) % 3 }, (x, c) => {
              const tpl = XM_CMDS[(seed + t * 5 + c * 3) % XM_CMDS.length];
              return { cmd: tpl[0], path: tpl[1], time: dateAt(day) + 'T' + h + ':' + String(12 + c).padStart(2, '0') + ':' + String((seed + c * 11) % 60).padStart(2, '0') + '+08:00' };
            })
          }));
        }
        const actor = { user, assetId: asset.id, basis: '会话登录用户' };
        add(asset, day, h + ':10:00', 'SESSION_LOGIN', { actor, session, target: loginWay + ' 会话', content: user + ' 通过 ' + loginWay + ' 登录主机' });
        const suspicious = i === 0 && [0, 3, 9].includes(day);
        const command = suspicious ? 'cat /etc/shadow' : i % 2 ? 'systemctl status nce-agent' : 'df -h';
        add(asset, day, h + ':12:08', 'SESSION_OPER', { actor: { ...actor, basis: '会话操作用户' }, session,
          target: command, content: command, result: suspicious ? 1 : 0, details: { '操作指令': command, '操作目录': '/var/log', '操作终端': session.tty, '操作用户': user },
          labels: suspicious ? [{ S: 'RL', L: 'T0701-008', R: 'audit-sensitive-read-v1' }] : [],
          assessment: suspicious ? '操作指令为 cat /etc/shadow，命中敏感凭据文件读取线索；需核对作业授权与操作目的，不能仅凭此记录判定凭据已泄露。' : null });
        if (suspicious) add(asset, day, h + ':12:09', 'FILE_ACCESS', { actor: { ...actor, basis: '进程关联会话' }, session,
          process: { id: session.id + '-process', name: 'cat', pid: '2418', user, sessionId: session.id },
          target: '/etc/shadow', content: '进程 cat 访问 /etc/shadow', result: 1, labels: [], details: { '文件路径': '/etc/shadow', '进程名': 'cat', '进程PID': '2418' } });
        if (i === 1 && day % 3 === 0) add(asset, day, h + ':18:30', 'USER_ADD_DEL', { actor: { ...actor, basis: '进程关联会话' }, session,
          process: { id: session.id + '-process', name: 'useradd', pid: '3521', user, sessionId: session.id },
          target: 'backupops', content: '新增主机账户 backupops', labels: undefined, details: { '目标用户名': 'backupops', '发起进程': 'useradd' } });
        if (i === 2 && day === 1) add(asset, day, h + ':18:30', 'FILE_CHANGE', { actor: { ...actor, basis: '进程关联会话' }, session, type: 2,
          process: { id: session.id + '-process', name: 'chmod', pid: '3524', user, sessionId: session.id },
          target: '/opt/nce/conf/agent.conf', content: 'agent.conf 文件权限变更：644 → 640',
          details: { '文件路径': '/opt/nce/conf/agent.conf', '变更前权限': '644', '行为发生时文件权限': '640' } });
        if (i === 3 && day === 2) add(asset, day, h + ':18:30', 'PROC_START_STOP', { actor: { ...actor, basis: '进程关联会话' }, session,
          process: { id: session.id + '-process', name: 'bash', pid: '3527', user, sessionId: session.id },
          target: 'nce-health-check', content: '启动 nce-health-check 进程',
          details: { '目标进程名': 'nce-health-check', '目标进程PID': '3530', '发起进程': 'bash' } });
        if (!active) add(asset, day, h + ':25:00', 'SESSION_LOGOUT', { actor, session, target: loginWay + ' 会话', content: user + ' 退出 ' + loginWay + ' 会话' });
      });
      // Asset-only records deliberately lack an operator: ownership is never fabricated.
      add(hosts[0], day, '14:20:10', 'SERV_START_STOP', { target: 'nce-agent', content: 'nce-agent 服务启动', details: { '服务名称': 'nce-agent' }, labels: day === 0 ? undefined : [] });
      if (day % 3 === 0) add(hosts[2], day, '15:05:26', 'PERI_CONNECT_UNPLUG', { target: 'USB 存储设备', content: 'USB 存储设备接入', labels: undefined, details: { '外设协议': 'Mass Storage', '接口': 'USB' } });
      const device = assets.find(a => a.category === '交换设备');
      add(device, day, '16:12:20', 'NET_ACCESS', { source: 0x400, sourceName: '流量采集', target: hosts[0].name,
        relatedAssetIds: [hosts[0].id], content: ipFor(device) + ':49152 → ' + ipFor(hosts[0]) + ':161 / UDP',
        details: { '源IP': ipFor(device), '源端口': '49152', '目的IP': ipFor(hosts[0]), '目的端口': '161', '传输层协议': 'UDP', '应用层协议': 'SNMP' } });
      if (day === 2) add(device, day, '16:15:00', 'NODE_ONLINE_OFFLINE', { source: 0x40, sourceName: '网络安全监测装置', type: 1, target: device.name, content: '空间节点下线', result: 2, labels: undefined });
    });
    return { assets, records, ipFor };
  }
  const analysisState = event => Array.isArray(event.labels) ? (event.labels.length ? 'matched' : 'unmatched') : null;
  const matchedLabels = event => Array.isArray(event.labels) ? event.labels.flatMap(label => String(label.L || '').split(',').map(code => code.trim()).filter(Boolean).map(code => ({ ...label, L: code }))) : [];
  window.SecurityAuditData = Object.freeze({ categories, catalog, labels: window.SecurityAuditLabels, labelSources: { BL: '基线分析', RL: '规则分析', AI: '智能检测' }, referenceEnd, forSite, isHost, analysisState, matchedLabels, dateAt });
}());
