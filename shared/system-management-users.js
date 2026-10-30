/* Shared browser-local user records. No identity service or remote account writes. */
(function () {
  'use strict';
  const storageKey = 'platform-user-management-v1';
  const seed = [
    ['admin','测试总管','事务管理部','13888888888','局部系统管理A','10.200.101.96','', '2026-09-21 16:35:23','2026-10-26 14:51:00'],
    ['secadmin','总安全管理员','事务管理部','13888888888','总安全管理员','10.200.101.96','', '2026-09-21 16:32:11','2026-12-03 11:14:31'],
    ['sysadmin','总系统管理员','事务管理部','13888888888','总系统管理员','10.200.101.96','kdsec.p12.cer', '2026-09-21 14:49:28','2026-10-26 11:12:18'],
    ['empty','空空','虚空部门','10000000000','测试空权限角色','10.200.101.96','', '2026-09-21 11:18:33','2026-10-01 14:58:50'],
    ['测试审计2','审计2','审计部门','18300000000','局部审计管理员B','10.200.101.96','', '2026-09-21 08:36:11','2027-03-20 08:34:28'],
    ['audadmin','总审计管理员','事务管理部','13888888888','总审计管理员','10.200.101.96','', '2026-09-21 08:47:21','2027-02-21 11:14:31'],
    ['测试审计','审计员1','测试部','17903045678','局部审计管理员A','10.200.101.84','', '2026-09-03 08:57:09','2027-03-02 08:56:23'],
    ['lk','lk','运维班组','18877223345','总系统管理员','10.200.101.84','', '2026-09-11 10:19:25','2026-10-16 10:18:34'],
    ['yanglan','yanglan','研发','13245678909','总系统管理员','10.200.101.12','SM2 - 副本.cer', '2026-09-14 16:25:49','2026-10-13 10:29:55'],
    ['jjh','jingjiahui','erci','18888888888','总系统管理员','10.200.101.13','', '2026-09-11 10:48:23','2026-10-13 16:12:34'],
    ['yanglan1','yanglan1','研发','13345667899','局部系统管理员A','10.200.101.12','SM2 - 副本 - 副本.cer', '2026-09-08 10:58:31','2026-10-13 10:58:01'],
    ['kjchsecadmin','空间测绘安全员','研发','13323456789','局部安全管理员','10.200.101.12','', '2026-09-02 17:40:50','2026-12-11 17:33:06']
  ].map((item, index) => ({ id: 'user-' + (index + 1), account:item[0], name:item[1], department:item[2], phone:item[3], role:item[4], whitelist:'', loginIp:item[5], certificate:item[6], status:'正常', loginTime:item[7], expiresAt:item[8] }));
  const keys = ["account", "name", "department", "phone", "role", "whitelist", "loginIp", "certificate", "status", "loginTime", "expiresAt"];
  function validRecord(row) {
    return row && typeof row === 'object' && typeof row.id === 'string' && keys.every(key => typeof row[key] === 'string') && ['正常', '停用'].includes(row.status);
  }
  function initial() { return seed.map(row => ({ ...row })); }
  function list() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey));
      if (Array.isArray(saved) && saved.every(validRecord) && new Set(saved.map(row => row.id)).size === saved.length) return saved.map(row => ({ ...row }));
    } catch (_) { /* Storage denial or corrupt data keeps the reference records available. */ }
    return initial();
  }
  window.SystemManagementUsers = Object.freeze({ storageKey, initial, list });
}());
