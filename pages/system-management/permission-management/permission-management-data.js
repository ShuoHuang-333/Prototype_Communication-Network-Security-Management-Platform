/* Reference-screen states and the approved first-pass function grouping.
 * This is a read-only view model, not an authorization policy or an access check.
 */
(function () {
  'use strict';
  const roleGroups = [
    { id:'system', label:'系统管理类', badge:'系统', roles:[{id:'empty-role',label:'测试空权限角色'},{id:'local-system',label:'局部系统管理A'},{id:'system-admin',label:'总系统管理员'}] },
    { id:'security', label:'安全管理类', badge:'安全', roles:[{id:'local-security',label:'局部安全管理A'},{id:'security-admin',label:'总安全管理员'}] },
    { id:'audit', label:'审计管理类', badge:'审计', roles:[{id:'local-audit-b',label:'局部审计管理员B'},{id:'local-audit-a',label:'局部审计管理员A'},{id:'audit-admin',label:'总审计管理员'}] }
  ];
  const categories = [
    {id:'space-mapping',label:'空间测绘',pages:['security-overview.network-architecture','resource-management.asset-management']},
    {id:'threat-awareness',label:'威胁感知',pages:['security-overview.network-attack','security-overview.alarm-monitoring','situation-analysis.network-attack-trend']},
    {id:'defense-monitoring',label:'防线监控',pages:['security-overview.baseline-security','security-overview.operation-security','security-overview.operation-management-security','situation-analysis.operation-security-trend']},
    {id:'weakness-assessment',label:'弱点评估',pages:['situation-analysis.compliance-analysis','security-management.security-check','security-management.hidden-danger-inspection','resource-management.baseline-management']},
    {id:'attack-blocking',label:'攻击阻断',pages:['security-disposal.security-rectification','security-disposal.attack-traceback','security-disposal.attack-blocking','security-disposal.joint-defense']},
    {id:'behavior-audit',label:'行为审计',pages:['security-management.security-audit','situation-analysis.operation-management-anomaly']},
    {id:'platform-management',label:'平台管理',pages:['system-management.user-management','system-management.parameter-management','system-management.permission-management','system-management.platform-monitoring','system-management.platform-audit']}
  ];
  const applications = [
    {id:'gateway',label:'网关机应用',description:'负责与装置通信和行为模型的分发、打标签等功能'},
    {id:'base',label:'底座应用',description:'底座基础能力'},
    {id:'cascade',label:'级联应用',description:'服务网关机上的级联应用'},
    {id:'vertical',label:'纵向应用',description:'负责纵向管控等功能'},
    {id:'behavior-storage',label:'行为入库应用',description:'行为入库写入分布式数据库'},
    {id:'space-mapping',label:'空间测绘应用',description:'空间测绘应用'},
    {id:'defense-monitoring',label:'防线监控应用',description:'防线监控应用'},
    {id:'data-model-base',label:'数据模型底座应用',description:'数据模型底座应用'},
    {id:'defense-plugin',label:'DefenseMonitorPlugin',description:'防线监控'}
  ];
  const modules = [
    {id:'plugin-engine',label:'公共服务-插件引擎'},
    {id:'permission-service',label:'公共服务-权限服务'},
    {id:'facility-control',label:'公共服务-设施管控服务'},
    {id:'data-service',label:'公共服务-数据服务'},
    {id:'security-component',label:'基础组件-安全组件'},
    {id:'log-component',label:'基础组件-日志组件'},
    {id:'communication-component',label:'基础组件-通信组件'},
    {id:'human-interaction',label:'人机交互'},
    {id:'enhanced-transfer',label:'增强传输'}
  ];
  const endpoints = [
    {id:'pluginClientCall',label:'短连接业务通信'},
    {id:'pluginServerDestroy',label:'服务端销毁'},
    {id:'pluginServerInit',label:'服务端启动'},
    {id:'pluginServerRecv',label:'服务端接收'},
    {id:'pluginServerSend',label:'服务端发送'}
  ];
  window.PermissionManagementData = Object.freeze({roleGroups,categories,applications,modules,endpoints});
}());
