/* 安全审计独立使用的站点和会话记录。 */
(function () {
  'use strict';
  const sites = [
    {"id": "fuzhou", "name": "福州", "role": "主调", "siteType": "control"},
    {"id": "ningde", "name": "宁德", "role": "备调", "siteType": "control"},
    {"id": "fuzhou-city", "name": "福州", "role": "地市", "siteType": "city"},
    {"id": "ningde-city", "name": "宁德", "role": "地市", "siteType": "city"},
    {"id": "xiamen", "name": "厦门", "role": "地市", "siteType": "city"},
    {"id": "putian", "name": "莆田", "role": "地市", "siteType": "city"},
    {"id": "sanming", "name": "三明", "role": "地市", "siteType": "city"},
    {"id": "quanzhou", "name": "泉州", "role": "地市", "siteType": "city"},
    {"id": "zhangzhou", "name": "漳州", "role": "地市", "siteType": "city"},
    {"id": "nanping", "name": "南平", "role": "地市", "siteType": "city"},
    {"id": "longyan", "name": "龙岩", "role": "地市", "siteType": "city"}
  ];

  const controlHosts = [
    {"templateId": "server-01", "name": "网管服务器 01", "address": 10},
    {"templateId": "server-02", "name": "网管服务器 02", "address": 11},
    {"templateId": "server-03", "name": "网管服务器 03", "address": 12},
    {"templateId": "server-04", "name": "网管服务器 04", "address": 13}
  ];
  const cityHosts = [
    {"templateId": "terminal-01", "name": "运维终端 01", "address": 10},
    {"templateId": "terminal-02", "name": "运维终端 02", "address": 11},
    {"templateId": "terminal-03", "name": "运维终端 03", "address": 12},
    {"templateId": "terminal-04", "name": "运维终端 04", "address": 13}
  ];

  function getSiteLabel(site) { return site.name + (site.siteType === "control" ? site.role : "市公司"); }

  const referenceEnd = '2026-10-02';
  function dateAt(days) { return new Date(Date.parse(referenceEnd + 'T00:00:00+08:00') - days * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }); }
  function forSite(site) {
    const templates = site.siteType === 'city' ? cityHosts : controlHosts;
    const label = getSiteLabel(site);
    const hosts = templates.map(template => ({
      id: site.id + '-asset-' + template.templateId,
      site: label,
      name: label + ' · ' + template.name,
      address: template.address
    }));
    const sessions = [];
    const siteIndex = sites.indexOf(site);
    const ipFor = asset => '10.' + (30 + siteIndex) + '.10.' + asset.address;
    [0, 1, 2, 3, 5, 6, 9, 12, 18, 26].forEach(day => {
      hosts.forEach((asset, i) => {
        const user = i % 2 === 0 ? 'root' : 'nceadmin';
        const h = String(9 + i).padStart(2, '0');
        const loginType = ['SSH登录', 'Xmanager登录', '本机登录'][(day + i) % 3];
        const active = day === 0;
        const end = active ? null : dateAt(day) + 'T' + h + ':25:00+08:00';
        const session = { id: site.id + '-session-' + day + '-' + i, user, assetId: asset.id, loginType,
          // 本机登录为本机终端访问，源IP 与主机IP 一致
          sourceIp: loginType === '本机登录' ? ipFor(asset) : '10.' + (30 + siteIndex) + '.20.' + (21 + i), sourcePort: 51000 + day * 10 + i,
          destIp: ipFor(asset), destPort: 22, method: { 'SSH登录': 'SSH', 'Xmanager登录': 'Xstart', '本机登录': 'Console' }[loginType], methodCode: 5, tty: loginType === '本机登录' ? 'tty1' : 'pts/' + i,
          login: dateAt(day) + 'T' + h + ':10:00+08:00', end };
        // SSH 多跳：接入节点 → 跳板节点（0~2 个）→ 目标主机；非 SSH 单段直达
        const jumpN = loginType === 'SSH登录' ? [1, 2, 0, 1][i] : 0;
        const chain = [session.sourceIp];
        for (let j = 1; j <= jumpN; j++) chain.push('10.' + (30 + siteIndex) + '.20.' + (60 + i * 3 + j));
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
        sessions.push(session);
      });
    });
    return { assets: hosts, sessions, ipFor };
  }
  window.SecurityAuditData = Object.freeze({ sites, getSiteLabel, referenceEnd, forSite, dateAt });
}());
