(function () {
  'use strict';

  const sourceCodes = [
    [0x000001, '主机监测'], [0x000002, '交换机'], [0x000004, '路由器'],
    [0x000008, '隔离装置'], [0x000010, '纵向加密'], [0x000020, '防火墙'],
    [0x000040, '网络安全监测装置'], [0x000080, '网安平台'], [0x000100, '运维网关'],
    [0x000200, '资产探测'], [0x000400, '流量采集'], [0x000800, '插件'],
    [0x001000, '数据库'], [0x002000, '恶意代码监测'], [0x004000, '入侵检测'],
    [0x008000, '服务器密码机（卡）'], [0x010000, '可信验证']
  ];
  const dataSource = value => {
    const mask = Number(value);
    const known = sourceCodes.filter(([bit]) => (mask & bit) !== 0).map(([, label]) => label);
    return known.length ? known.join('、') + '（0x' + mask.toString(16).padStart(6, '0') + '）' : value;
  };
  const typeLabels = { 1: '防火墙策略', 2: '纵向加密策略', 3: '隔离设备策略', 4: '交换机策略', 5: '路由器策略', 99: '其他' };
  const directions = { 1: '双向', 2: '入', 3: '出' };
  const actions = { 1: '丢弃', 2: '拒绝', 3: '接受', 4: 'NAT', 5: '隧道' };
  const enabled = { 1: '启用', 2: '禁用' };
  const appStatus = { 1: '启用', 2: '停用' };
  const dates = [
    ['DATA_CREATE_TIME', '数据生成时间'], ['DATA_UPDATE_TIME', '数据更新时间']
  ];
  const appKeys = [['APP_ID', '应用软件标识'], ['ID', '策略标识']];

  // Part 2 tables 48 and 85–87, with enum values scoped to their own model.
  const models = {
    acl: {
      label: '网络访问控制策略',
      fields: [
        ['ACCESS_CONTROL_LIST_ID', '访问控制策略标识'], ['INTERFACE_ID', '接口标识'],
        ['SEQUENCE_NUMBER', '策略编号'], ['TYPE', '策略类型', typeLabels],
        ['SOURCE_MAC', '源MAC组'], ['DEST_MAC', '目的MAC组'], ['FRAME_TYPE', '帧类型协议号'],
        ['SOURCE_BEGIN_IP', '源起始IP'], ['SOURCE_END_IP', '源终止IP'],
        ['DEST_BEGIN_IP', '目的起始IP'], ['DEST_END_IP', '目的终止IP'],
        ['PROTOCOL', '协议'], ['SOURCE_PORT', '源端口范围'], ['DEST_PORT', '目的端口范围'],
        ['DIRECTION', '传输方向', directions], ['ACTION', '动作', actions],
        ['SOURCE_NAT_IP', '源转换IP地址'], ['DEST_NAT_IP', '目的转换IP地址'],
        ['SOURCE_NAT_PORT', '源转换端口'], ['DEST_NAT_PORT', '目的转换端口'], ['NAT_PROTOCOL', '转换协议类型'],
        ['DESCRIPTION', '描述'], ['ENABLE_STATUS', '启用状态', enabled], ['EFFECTIVE_TIME', '生效时间段'],
        ['POLICY', '原始策略'], ...dates, ['DATA_SOURCE', '数据来源', dataSource]
      ],
      columns: ['ACCESS_CONTROL_LIST_ID', 'INTERFACE_ID', 'TYPE', 'sourceRange', 'destRange', 'PROTOCOL', 'ACTION', 'ENABLE_STATUS', 'DATA_UPDATE_TIME']
    },
    application: {
      label: '应用策略',
      fields: [
        ...appKeys, ['POLICY_NAME', '策略名'], ['SOURCE_GROUP_NAME', '源地址组清单'],
        ['TARGET_GROUP_NAME', '目的地址组清单'], ['SERVICE_GROUP_NAME', '服务组清单'],
        ['ACTION', '动作'], ['STATUS', '状态', appStatus], ...dates
      ],
      columns: ['ID', 'APP_ID', 'POLICY_NAME', 'SOURCE_GROUP_NAME', 'TARGET_GROUP_NAME', 'SERVICE_GROUP_NAME', 'ACTION', 'STATUS', 'DATA_UPDATE_TIME']
    },
    address: {
      label: '策略地址组',
      fields: [
        ...appKeys, ['GROUP_NAME', '地址组名字'], ['REMARK', '描述'], ['ADDRESS_INFO', '地址组详情'], ...dates
      ],
      columns: ['ID', 'APP_ID', 'GROUP_NAME', 'ADDRESS_INFO', 'REMARK', 'DATA_UPDATE_TIME']
    },
    service: {
      label: '策略服务组',
      fields: [
        ...appKeys, ['GROUP_NAME', '服务组名字'], ['REMARK', '描述'], ['SERVICE_INFO', '服务组详情'], ...dates
      ],
      columns: ['ID', 'APP_ID', 'GROUP_NAME', 'SERVICE_INFO', 'REMARK', 'DATA_UPDATE_TIME']
    }
  };

  function firewallSnapshot(appId) {
    const timestamps = { DATA_CREATE_TIME: '2026-11-30 09:00:00', DATA_UPDATE_TIME: '2026-11-30 09:45:00' };
    const app = { APP_ID: appId, ...timestamps };
    return {
      acl: [
        {
          ...timestamps, ACCESS_CONTROL_LIST_ID: 'ACL-001', INTERFACE_ID: 'GE0/0/1', SEQUENCE_NUMBER: 10, TYPE: 1,
          FRAME_TYPE: '0x0800', SOURCE_BEGIN_IP: '192.0.2.16', SOURCE_END_IP: '192.0.2.31',
          DEST_BEGIN_IP: '198.51.100.20', DEST_END_IP: '198.51.100.20', PROTOCOL: 'TCP',
          SOURCE_PORT: '1024-65535', DEST_PORT: '443', DIRECTION: 2, ACTION: 3, ENABLE_STATUS: 1,
          DESCRIPTION: '管理段访问管理服务', POLICY: 'TCP 192.0.2.16–192.0.2.31 → 198.51.100.20:443 / 接受',
          DATA_SOURCE: 0x000020
        },
        {
          ...timestamps, ACCESS_CONTROL_LIST_ID: 'ACL-002', INTERFACE_ID: 'GE0/0/2', SEQUENCE_NUMBER: 20, TYPE: 1,
          SOURCE_BEGIN_IP: '192.0.2.32', SOURCE_END_IP: '192.0.2.47',
          DEST_BEGIN_IP: '203.0.113.48', DEST_END_IP: '203.0.113.63', PROTOCOL: 'TCP',
          DEST_PORT: '8443', DIRECTION: 3, ACTION: 4, ENABLE_STATUS: 1, SOURCE_NAT_IP: '198.51.100.33',
          NAT_PROTOCOL: 'StaticNAT', DESCRIPTION: '应用访问地址转换',
          POLICY: 'TCP 192.0.2.32–192.0.2.47 → 203.0.113.48–203.0.113.63:8443 / 源地址转换',
          DATA_SOURCE: 0x000060
        }
      ],
      application: [
        { ...app, ID: 1, POLICY_NAME: '管理服务访问', SOURCE_GROUP_NAME: '管理网段', TARGET_GROUP_NAME: '管理服务', SERVICE_GROUP_NAME: 'HTTPS', ACTION: 'permit', STATUS: 1 },
        { ...app, ID: 2, POLICY_NAME: '管理网段跨区限制', SOURCE_GROUP_NAME: '管理网段', TARGET_GROUP_NAME: '业务网段', SERVICE_GROUP_NAME: 'HTTPS', ACTION: 'deny', STATUS: 2 }
      ],
      address: [
        { ...app, ID: 1, GROUP_NAME: '管理网段', REMARK: '本端管理地址', ADDRESS_INFO: '192.0.2.16-192.0.2.31' },
        { ...app, ID: 2, GROUP_NAME: '管理服务', REMARK: '管理服务地址', ADDRESS_INFO: '198.51.100.20/32' },
        { ...app, ID: 3, GROUP_NAME: '业务网段', REMARK: '业务访问地址', ADDRESS_INFO: '203.0.113.48/28' }
      ],
      service: [
        { ...app, ID: 1, GROUP_NAME: 'HTTPS', REMARK: '管理服务端口', SERVICE_INFO: 'tcp,1024,65535,443,443;' }
      ]
    };
  }

  // The page-local snapshot is keyed by asset ID.
  const snapshots = {
    'shanghai-ict-asset-operations-firewall': firewallSnapshot('SHFW0001'),
    'fuzhou-asset-operations-firewall': firewallSnapshot('FJFW0001')
  };
  window.OperationPolicyModels = Object.freeze({ models, snapshots });
}());
