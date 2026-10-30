(function () {
  "use strict";

  // These records and operations are local to this static page. See the handoff
  // document for source tables, fixture provenance, and integration boundaries.
  const STORAGE_KEY = "network-backbone-topology-business-v1";
  const RULE_NOTE = "规范中没有路由器核查项，本页参照第5部分表H.94的交换机核查项设计；核查前需确认对当前路由器的适用性。";
  const RULES = [
    { id: "H94-01", name: "敏感服务运行情况", requirement: "判断ftp，http服务是否开启", judge: "输出结果不包含关键字enable，核查通过" },
    { id: "H94-02", name: "SNMP版本", requirement: "检查SNMP版本", judge: "结果包含关键字v2或v3，核查通过" },
    { id: "H94-03", name: "通信控制配置", requirement: "检查SNMP通信配置", judge: "输出结果不包含关键字public与private，核查通过" },
    { id: "H94-04", name: "日志配置", requirement: "检查日志模块配置", judge: "输出结果包含关键字enable，核查通过" },
    { id: "H94-05", name: "SNMP AGENT配置", requirement: "检查SNMP AGENT模块配置", judge: "输出结果不包含关键字public与private，核查通过" },
    { id: "H94-06", name: "设备版本", requirement: "检查设备版本", judge: "输出结果不包含11或12或13，核查通过" },
    { id: "H94-07", name: "远程控制服务配置", requirement: "检查远程服务配置是否开启telnet", judge: "输出结果不包含关键字telnet与all，核查通过" },
    { id: "H94-08", name: "管理员地址配置", requirement: "检查管理员地址配置", judge: "输出结果包含关键字acl，核查通过" },
    { id: "H94-09", name: "NTP服务配置", requirement: "检查NTP服务配置", judge: "输出结果包含关键字unicast-server，核查通过" },
    { id: "H94-10", name: "密码保存配置", requirement: "检查密码是否加密存储", judge: "输出结果包含关键字password cipher或cipher，核查通过" },
    { id: "H94-11", name: "密码强度", requirement: "检查是否开启密码安全性校验", judge: "输出结果不包含关键字password simple，核查通过" },
    { id: "H94-12", name: "登录超时配置", requirement: "检查用户登录超时设置", judge: "输出结果不包含关键字idle-timeout 0 0，核查通过" }
  ];
  const RESULT_LABELS = { 1: "合格", 2: "不合格" };
  const STAGES = ["资产属性", "空间节点", "连接关系", "安全关联"];
  let bridge;
  let state = readState();
  let operation = null;
  let inlineOperationHost = null;
  let portraitDeviceId = "";
  let modelTab = "base";
  let networkTab = "interfaces";
  let riskTab = "baseline";
  let exposureTab = "service";
  const tableStates = new Map();
  const NETWORK_TABLES = {
    interfaces: { label: "网络接口", source: "表41、123", columns: [["接口标识", "INTERFACE_ID"], ["物理网口标识", "ETHERNET_ID"], ["接口名", "INTERFACE_NAME"], ["接口分类", "CLASS"], ["IPv4地址清单", "IP"], ["IPv6地址清单", "IPV6"], ["MAC地址", "MAC"], ["功能分类", "TYPE"], ["启用状态", "LINK_STATUS"], ["协商速率", "SPEED"], ["最大传输单元", "MTU"], ["授权状态", "AUTHORIZATION_STATUS"], ["流控自动协商", "AUTONEGOTIATE"], ["接收PAUSE帧", "RX_PAUSE"], ["发送PAUSE帧", "TX_PAUSE"], ["VLAN清单", "VLAN_LIST"], ["绑定模式", "BOND_MODE"], ["绑定接口名", "BOND_INTERFACE"], ["逻辑接口名", "LOGICAL_INTERFACE"], ["接口索引", "IF_INDEX"], ["MAC绑定标志", "MACBINDFLAG"], ["绑定MAC清单", "MACBIND"], ["数据生成时间", "DATA_CREATE_TIME"], ["数据更新时间", "DATA_UPDATE_TIME"], ["数据来源", "DATA_SOURCE"]] },
    routes: { label: "路由", source: "表43", columns: [["路由标识", "ROUTE_ID"], ["接口标识", "INTERFACE_ID"], ["目标网络", "DEST_NETWORK"], ["掩码位数", "DEST_MASK"], ["下一跳", "NEXT_HOP_ADDRESS"], ["类型", "TYPE"], ["度量值", "METRIC"], ["路由协议", "ROUTE_PROTOCOL_TYPE"]] },
    neighbors: { label: "邻居", source: "表45", columns: [["邻居标识", "NEIGHBOR_ID"], ["本机接口", "INTERFACE_ID"], ["邻居接口", "NEIGHBOR_IF_ID"], ["邻居设备IP", "NEIGH_IP"], ["系统名称", "SYSTEM_NAME"], ["网口标识", "PORT_ID"], ["刷新时间", "UPDATE_TIME"]] },
    vlan: { label: "VLAN", source: "表46", columns: [["VLAN标识", "VLAN_ID"], ["类型", "VLAN_TYPE"], ["网关IP", "IP"], ["掩码位数", "MASK"], ["描述", "DESCRIPTION"], ["接口清单", "NET_IF_LIST"]] },
    acl: { label: "ACL", source: "表48", columns: [["策略标识", "ACCESS_CONTROL_LIST_ID"], ["关联接口", "INTERFACE_ID"], ["策略序号", "SEQUENCE_NUMBER"], ["源IP范围", "SOURCE_BEGIN_IP / SOURCE_END_IP"], ["目的IP范围", "DEST_BEGIN_IP / DEST_END_IP"], ["协议", "PROTOCOL"], ["源端口", "SOURCE_PORT"], ["目的端口", "DEST_PORT"], ["方向", "DIRECTION"], ["动作", "ACTION"], ["启用状态", "ENABLE_STATUS"], ["原始策略", "POLICY"]] },
    vrrp: { label: "VRRP", source: "表49", columns: [["关联接口", "INTERFACE_ID"], ["组标识", "VRRP_ID"], ["虚拟IP", "VRRP_IP"], ["掩码位数", "VRRP_MASK"], ["主备状态", "MASTER_STATUS"]] },
    arp: { label: "地址学习", source: "表44、124", columns: [["关联接口", "INTERFACE_ID"], ["IP地址", "IP"], ["MAC地址", "MAC"], ["ARP类型", "ARP_TYPE"], ["VLAN标识", "VLAN_ID"]] },
    listening: { label: "网络监听", source: "表47", columns: [["监听标识", "LISTEN_PORT_ID"], ["服务名", "PROCESS_NAME"], ["监听IP", "IP"], ["端口", "PORT"], ["传输协议", "TRANSPORT_PROTOCOL"], ["最高层协议", "PROTOCOL"], ["协议版本", "PROTOCOL_VERSION"]] },
    runtime: { label: "接口运行", source: "表42", columns: [["关联接口", "INTERFACE_ID"], ["接收字节数", "IN_BYTES"], ["发送字节数", "OUT_BYTES"], ["接收错包数", "IN_ERR"], ["发送错包数", "OUT_ERR"], ["接收丢包数", "IN_DROP"], ["发送丢包数", "OUT_DROP"], ["更新时间", "DATA_UPDATE_TIME"]] }
  };
  const EXPOSURE_TABLES = {
    peripheral: { label: "外设接口", source: "表214", columns: [["接口标识", "PERIPHERAL_INTERFACE_ID"], ["接口名称", "INTERFACE_NAME"], ["类型", "TYPE"], ["启用状态", "ENABLE_STATUS"], ["封堵状态", "BLOCK_STATUS"]] },
    network: { label: "网络层", source: "表215", columns: [["IP地址", "IP"], ["MAC地址", "MAC"], ["网络类型", "NET_TYPE"], ["安全区", "SECURITY_AREA"]] },
    service: { label: "服务端口", source: "表216", columns: [["监听端口", "PORT"], ["IP类型", "IP_TYPE"], ["监听地址", "IP"], ["协议", "PROTOCOL"], ["对端起始IP", "BEGIN_IP"], ["对端终止IP", "END_IP"], ["对端端口范围", "DEST_PORT"], ["传输方向", "DIRECTION"]] },
    user: { label: "远程登录用户", source: "表217", columns: [["用户名", "USER_NAME"], ["登录方式", "LOGIN_METHOD"], ["用户类型", "USER_TYPE"], ["远程登录许可", "REMOTE_AVAILABLE"]] },
    region: { label: "区域", source: "表218", columns: [["区域名称", "REGIONAL_NAME"], ["监听端口", "PORT"], ["监听IP", "IP"], ["协议", "PROTOCOL"], ["暴露类型", "SURFACE_TYPE"], ["对端起始IP", "BEGIN_IP"], ["对端终止IP", "END_IP"], ["对端端口范围", "DEST_PORT"], ["方向", "DIRECTION"], ["对端区域", "RMT_STATION_ID"], ["对端安全区", "REMOTE_SECURITY_AREA"]] }
  };

  function escape(value) {
    return String(value == null ? "—" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function readState() {
    const empty = { version: 1, confirmations: {}, baselines: [], logs: [], snapshots: [], mappings: {} };
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || saved.version !== 1) return empty;
      if (saved.confirmations && typeof saved.confirmations === "object" && !Array.isArray(saved.confirmations)) empty.confirmations = saved.confirmations;
      if (saved.mappings && typeof saved.mappings === "object" && !Array.isArray(saved.mappings)) empty.mappings = saved.mappings;
      empty.baselines = (Array.isArray(saved.baselines) ? saved.baselines : []).filter(function (record) {
        return record && typeof record.assetId === "string" && RULES.some(function (rule) { return rule.id === record.CIID; }) && ["1", "2", "3"].includes(String(record.ISCHECK));
      });
      empty.logs = (Array.isArray(saved.logs) ? saved.logs : []).filter(function (record) {
        const delta = record && record.details && record.details.delta;
        const validDelta = !delta || [delta.nodes, delta.links].every(function (part) { return part && [part.added, part.removed, part.changed].every(Array.isArray); });
        return record && typeof record.id === "string" && typeof record.kind === "string" && typeof record.summary === "string" && Array.isArray(record.assetIds) && validDelta;
      });
      empty.snapshots = (Array.isArray(saved.snapshots) ? saved.snapshots : []).filter(function (record) {
        return record && record.topologyId === "backbone" && Array.isArray(record.assets) && Array.isArray(record.logicalLinks) && typeof record.name === "string";
      });
    } catch (_) { /* Invalid or unavailable storage never disables the page. */ }
    return empty;
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent("platform-alarms-source-changed"));
      return true;
    } catch (_) {
      return false;
    }
  }

  function timestamp() { return new Date().toISOString(); }
  function displayTime(value) {
    if (!value) return "未取得";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "未取得";
    return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(date).replace(/\//g, "-");
  }
  function id() { return String(Date.now()) + "-" + Math.random().toString(36).slice(2, 9); }
  function assets() { return bridge.getAssets(); }
  function deviceById(assetId) { return assets().find(function (device) { return device.id === assetId; }); }
  function links() { return bridge.getLinks(); }
  function confirmationKey(kind, itemId) { return "backbone:" + kind + ":" + itemId; }
  function confirmed(kind, itemId) { return !!state.confirmations[confirmationKey(kind, itemId)]; }
  function addLog(kind, summary, details, assetIds) {
    const record = { id: id(), topologyId: "backbone", kind: kind, summary: summary, time: timestamp(), assetIds: assetIds || [], details: details || {} };
    state.logs.push(record);
    return record;
  }
  function latestBaseline(device, ruleId) {
    return state.baselines.slice().reverse().find(function (record) { return record.assetId === device.id && record.CIID === ruleId; });
  }
  function baselineSummary(device) {
    const records = RULES.map(function (rule) { return latestBaseline(device, rule.id); }).filter(Boolean);
    const pass = records.filter(function (record) { return String(record.ISCHECK) === "1"; }).length;
    const fail = records.filter(function (record) { return String(record.ISCHECK) === "2"; }).length;
    const review = records.length - pass - fail;
    return { pass: pass, fail: fail, review: review, pending: RULES.length - records.length, checked: pass + fail, rate: pass + fail ? (pass / (pass + fail) * 100).toFixed(1) + "%" : "—" };
  }
  function badge(label, tone) { return '<span class="topology-business-badge is-' + (tone || "neutral") + '">' + escape(label) + '</span>'; }
  function resultBadge(record) {
    const result = record && RESULT_LABELS[String(record.ISCHECK)];
    return result ? badge(result, String(record.ISCHECK) === "1" ? "success" : "danger") : '<span class="asset-portrait-no-result" title="' + (record ? '需人工确认，尚无核查结论' : '尚未核查') + '">—</span>';
  }
  function panel(title, body, note, extra) {
    return '<section class="topology-business-panel ' + (extra || "") + '"><header><h3>' + escape(title) + '</h3>' + (note ? '<span>' + escape(note) + '</span>' : '') + '</header>' + body + '</section>';
  }
  function notice(text) { return '<p class="topology-business-notice">' + escape(text) + '</p>'; }
  function empty(title, detail) { return '<div class="topology-business-empty"><span aria-hidden="true">—</span><strong>' + escape(title) + '</strong><p>' + escape(detail) + '</p></div>'; }
  function metrics(items) {
    return '<div class="topology-business-metrics">' + items.map(function (item) {
      return '<article><span>' + escape(item[0]) + '</span><strong>' + escape(item[1]) + '</strong><small>' + escape(item[2] || "") + '</small></article>';
    }).join("") + '</div>';
  }
  function fields(items) {
    return '<dl class="topology-business-fields">' + items.map(function (item) {
      return '<div><dt>' + escape(item[0]) + (item[1] ? '<small>' + escape(item[1]) + '</small>' : '') + '</dt><dd>' + escape(item[2] == null ? "未取得" : item[2]) + '</dd></div>';
    }).join("") + '</dl>';
  }
  function subnav(items, active, data) {
    return '<nav class="topology-business-subnav" aria-label="详情分类">' + items.map(function (item) {
      return '<button type="button" ' + data + '="' + escape(item[0]) + '" aria-pressed="' + (item[0] === active) + '" class="' + (item[0] === active ? "is-active" : "") + '">' + escape(item[1]) + '</button>';
    }).join("") + '</nav>';
  }

  function table(key, columns, rows, emptyText, renderRow) {
    if (!tableStates.has(key)) tableStates.set(key, { page: 1, size: 20 });
    const paging = tableStates.get(key);
    const pages = Math.max(1, Math.ceil(rows.length / paging.size));
    paging.page = Math.max(1, Math.min(pages, Math.trunc(paging.page) || 1));
    const start = (paging.page - 1) * paging.size;
    const pageRows = rows.slice(start, start + paging.size);
    const body = pageRows.length ? pageRows.map(function (row, index) {
      return '<tr>' + (renderRow ? renderRow(row, start + index) : row.map(function (cell) { return '<td>' + escape(cell) + '</td>'; }).join("")) + '</tr>';
    }).join("") : '<tr><td colspan="' + columns.length + '">' + empty("暂无记录", emptyText || "尚未取得当前对象的记录。") + '</td></tr>';
    return '<section class="topology-business-table-section" data-business-table="' + escape(key) + '"><div class="topology-business-table-wrap"><table class="topology-business-table"><thead><tr>' + columns.map(function (column) {
      return '<th scope="col">' + escape(Array.isArray(column) ? column[0] : column) + (Array.isArray(column) ? '<small>' + escape(column[1]) + '</small>' : '') + '</th>';
    }).join("") + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="topology-business-pagination"><span>总共 ' + rows.length + ' 条数据</span><button type="button" data-business-page="' + (paging.page - 1) + '" aria-label="上一页"' + (paging.page === 1 ? ' disabled' : '') + '>‹</button><button type="button" class="is-current" aria-current="page">' + paging.page + '</button><button type="button" data-business-page="' + (paging.page + 1) + '" aria-label="下一页"' + (paging.page === pages ? ' disabled' : '') + '>›</button><select data-business-page-size aria-label="条数/页">' + [20, 50, 100].map(function (size) { return '<option value="' + size + '"' + (paging.size === size ? ' selected' : '') + '>' + size + '条/页</option>'; }).join("") + '</select><span>跳至</span><input type="number" min="1" max="' + pages + '" value="' + paging.page + '" data-business-page-jump aria-label="跳至页码"><span>页</span></div></section>';
  }

  function createRouterModel(device) {
    const modelFields = function (items) { return items.map(function (item) { return { label: item[0], code: item[1], value: item[2] == null ? "未取得" : item[2] }; }); };
    return {
      key: "router", typeCode: "7201", standardType: "路由器", sourceModel: "路由器（ROUTE_ASSET）",
      sample: { updated: "未取得" }, views: [{ key: "detail", label: "资产详情" }, { key: "route", label: "路由配置" }, { key: "acl", label: "访问控制策略" }],
      routeRows: [], aclRows: [], vlanRows: [], physicalPortRows: [],
      detailSections: [
        { title: "基础资产", model: "ASSET · 表103", fields: modelFields([["资产标识", "ASSET_ID", device.deviceInfo.assetId], ["设备名称", "DEVICE_NAME", device.name], ["资产类型", "ASSET_TYPE", "路由器（7201）"], ["设备序列号", "DEVICE_SN"], ["资产注册状态", "CONFIRMED_ASSETS"], ["自主可控", "IS_LOCALIZATION"], ["采集方式", "DATA_ACQUISITION"], ["网络功能", "NET_FUNC"], ["采集更新时间", "DATA_UPDATE_TIME"], ["采集来源", "DATA_SOURCE"]]) },
        { title: "管理信息", model: "管理表 · 表105", fields: modelFields([["资产全称", "FULL_NAME", device.name], ["资产简称", "SHORT_NAME", device.plane], ["区域名称", "REGIONAL_NAME", device.city], ["机构名称", "DISPATCH_NAME"], ["厂商", "ASSET_BRAND", device.deviceInfo.vendor], ["型号", "ASSET_MODEL", device.deviceInfo.model], ["投运状态", "STATUS"], ["运行方式", "CLASS"], ["重要性等级", "IMPORTANCE_LEVEL"], ["网络类型", "NET_TYPE"], ["安全区", "SECURITY_AREA"]]) },
        { title: "资产运行状态", model: "ASSET_STATUS · 表104", fields: modelFields([["在线状态", "ONLINE_STATUS"], ["硬件异常", "HARDWARE_ERR"], ["软件异常", "SOFTWARE_ERR"], ["网络异常", "NETWORK_ERR"], ["应用异常", "APP_ERR"], ["更新时间", "DATA_UPDATE_TIME"]]) },
        { title: "硬件属性", model: "ROUTE_HARDWARE → HARDWARE · 表121、1", fields: modelFields([["硬件标识", "HARDWARE_ID"], ["品牌", "BRAND"], ["型号", "MODEL"], ["版本", "VERSION"], ["序列号", "SERIAL_NUM"], ["处理器", "CPU"], ["内存", "MEMORY"], ["磁盘", "DISK"], ["网卡", "NETWORK_CARD"], ["物理网口", "ETHERNET"], ["电源", "POWER"]]) },
        { title: "硬件运行状态", model: "HARDWARE_STATUS · 表2", fields: modelFields([["关联硬件", "HARDWARE_ID"], ["总CPU使用率", "TOTAL_CPU_RATE"], ["总内存使用率", "TOTAL_MEM_RATE"], ["总磁盘使用率", "TOTAL_DISK_RATE"], ["物理网口异常", "ETH_ERR"], ["更新时间", "DATA_UPDATE_TIME"]]) },
        { title: "系统软件", model: "SOFTWARE · 表20", fields: modelFields([["软件标识", "SOFTWARE_ID"], ["品牌", "BRAND"], ["型号", "MODEL"], ["版本", "VERSION"], ["用户", "USER"], ["会话", "SESSION"], ["更新时间", "DATA_UPDATE_TIME"]]) },
        { title: "网络对象", model: "ROUTE_NETWORK → NETWORK · 表122、38", fields: modelFields([["网络标识", "NETWORK_ID"], ["协议指纹", "FINGERPRINT"], ["采集更新时间", "DATA_UPDATE_TIME"], ["采集来源", "DATA_SOURCE"]]) },
        { title: "路由器应用", model: "ROUTE_APPLICATION → APPLICATION · 表61、50", fields: modelFields([["应用标识", "APP_ID"], ["名称", "NAME"], ["品牌", "BRAND"], ["版本", "VERSION"], ["应用类型", "TYPE"], ["应用子类型", "SUB_TYPE"], ["启动时间", "START_TIME"], ["投运状态", "STATUS"], ["消息通信IP-A", "MESSAGE_IP_A"], ["消息通信IP-B", "MESSAGE_IP_B"], ["应用版本校验结果", "VERSION_CHECK"]]) },
        { title: "应用运行状态", model: "APP_RUNNING_STATUS · 表51", fields: modelFields([["关联应用", "APP_ID"], ["运行状态", "RUNNING_STATUS"], ["CPU使用率", "CPU_USAGE_RATE"], ["内存使用率", "MEM_USAGE_RATE"], ["磁盘使用率", "DISK_USAGE_RATE"], ["运行时长", "RUNTIME"], ["应用异常", "APP_ERR"], ["更新时间", "UPDATE_TIME"]]) }
      ]
    };
  }

  function nodeRecord(device) {
    return { assetId: device.deviceInfo.assetId, id: 1, ip: device.networkInfo.managementIp, mask: 24, mac: null, interfaceId: null, status: null, areaId: null, source: "当前资产记录" };
  }
  function getSnapshot(name) {
    return {
      topologyId: "backbone", name: name || "传输网管网路由器拓扑", savedAt: timestamp(),
      view: bridge.getView(),
      assets: assets().map(function (device) { return { id: device.id, assetId: device.deviceInfo.assetId, name: device.name, type: device.type, city: device.city, plane: device.plane, rect: device.rect.slice(), node: nodeRecord(device), confirmation: state.confirmations[confirmationKey("node", device.id)] || null }; }),
      logicalLinks: links().map(function (link) { return Object.assign({}, link, { confirmation: state.confirmations[confirmationKey("link", link.id)] || null }); })
    };
  }
  function selectedLinks(assetIds) { return links().filter(function (link) { return assetIds.includes(link.sourceId) || assetIds.includes(link.targetId); }); }

  function renderInspector(device) {
    const items = [["资产编号", "", device.deviceInfo.assetId], ["所属位置", "", device.site], ["路由器角色", "", device.routerRole], ["承载平面", "", device.plane], ["管理IP", "", device.networkInfo.managementIp], ["在线状态", "", "未知"], ["节点确认", "", confirmed("node", device.id) ? "已确认" : "待确认"], ["资产注册状态", "", "未取得"], ["采集时间", "", "未取得"]];
    return '<div class="topology-business-inspector"><div class="device-summary"><span class="device-summary__icon">路</span><span class="device-summary__copy"><strong>' + escape(device.name) + '</strong><span>' + escape(device.type) + '</span></span></div>' + fields(items) +
      '<div class="topology-business-actions"><button type="button" data-router-open="overview" data-router-id="' + escape(device.id) + '">资产画像</button><button type="button" data-router-open="model" data-router-id="' + escape(device.id) + '">资产模型</button><button type="button" data-router-open="routes" data-router-id="' + escape(device.id) + '">路由配置</button><button type="button" data-router-open="acl" data-router-id="' + escape(device.id) + '">访问控制策略</button><button type="button" data-router-open="vulnerability" data-router-id="' + escape(device.id) + '">安全评估</button></div></div>';
  }
  function renderSidebar(device) {
    return '<div class="topology-business-identity"><img src="assets/router-backbone-node-generated-v1.png" alt=""><h3>' + escape(device.name) + '</h3><span>' + escape(device.type) + '</span>' + badge(confirmed("node", device.id) ? "节点已确认" : "节点待确认", confirmed("node", device.id) ? "success" : "warning") + '</div>' +
      fields([["资产编号", "", device.deviceInfo.assetId], ["管理IP", "", device.networkInfo.managementIp], ["区域", "", device.city], ["承载平面", "", device.plane], ["路由器角色", "", device.routerRole], ["在线状态", "", "未知"], ["投运状态", "", "未取得"], ["资产注册状态", "", "未取得"], ["采集更新时间", "", "未取得"]]) +
      '<div class="topology-business-actions"><button type="button" data-router-operation="mapping" data-router-id="' + escape(device.id) + '">资产测绘</button><button type="button" data-router-operation="node-info" data-router-id="' + escape(device.id) + '">节点信息</button><button type="button" data-router-operation="node-confirm" data-router-id="' + escape(device.id) + '">节点确认</button></div>';
  }
  function renderOverview(device) {
    const summary = baselineSummary(device);
    const related = selectedLinks([device.id]);
    const relationRows = related.map(function (link) {
      const peer = deviceById(link.sourceId === device.id ? link.targetId : link.sourceId);
      return [link.label, peer ? peer.name : "未取得", "逻辑连线", "未取得", confirmed("link", link.id) ? "已确认" : "待确认"];
    });
    return '<div class="topology-business-router-view">' + metrics([["资产角色", device.routerRole, device.plane], ["关联连线", related.length, "当前拓扑记录"], ["基线已核查", summary.checked + " / " + RULES.length, "按项核验"], ["不合规项", summary.fail || (summary.checked ? "0" : "—"), summary.checked ? "仅统计已有核查结果" : "尚无核查结果"]]) +
      '<div class="topology-business-grid">' + panel("空间关系", table("router-relations", ["连接名称", "关联资产", "关系类型", "两端接口", "确认状态"], relationRows, "暂无关联连线记录。"), "连接证据") +
      panel("安全评估", notice(RULE_NOTE) + fields([["已核查项目合规率", "", summary.rate], ["待核查", "", summary.pending + " 项"], ["需人工确认", "", summary.review + " 项"], ["漏洞扫描结果", "", "未取得"], ["弱口令扫描结果", "", "未取得"]]) + '<div class="topology-business-actions"><button type="button" data-router-open="vulnerability" data-router-id="' + escape(device.id) + '">查看核查与证据</button></div>') +
      panel("运行状态", fields([["在线状态", "ONLINE_STATUS"], ["总CPU使用率", "TOTAL_CPU_RATE"], ["总内存使用率", "TOTAL_MEM_RATE"], ["网络异常", "NETWORK_ERR"]])) +
      panel("暴露面", metrics([["外设接口", "—", "未取得"], ["服务端口", "—", "未取得"], ["远程登录用户", "—", "未取得"], ["区域暴露", "—", "未取得"]]) + '<div class="topology-business-actions"><button type="button" data-router-open="exposure" data-router-id="' + escape(device.id) + '">查看五类暴露面</button></div>') + '</div></div>';
  }
  function renderModel(device) {
    const model = device.assetModel;
    const indexMap = { base: [0, 1, 2], hardware: [3, 4], software: [5], network: [6], application: [7, 8] };
    const blocks = indexMap[modelTab].map(function (index) {
      const section = model.detailSections[index];
      return panel(section.title, fields(section.fields.map(function (field) { return [field.label, field.code, field.value]; })), section.model);
    }).join("");
    let network = "";
    if (modelTab === "network") {
      const current = NETWORK_TABLES[networkTab];
      network = subnav(Object.keys(NETWORK_TABLES).map(function (key) { return [key, NETWORK_TABLES[key].label]; }), networkTab, "data-router-network-tab") +
        panel(current.label, table("router-network-" + networkTab, current.columns, [], "尚未取得当前路由器的" + current.label + "记录。"), current.source) +
        notice(networkTab === "runtime" ? "接口运行状态按接口标识关联累计字节、错包和丢包计数；尚无统计窗口时不计算实时速率。" : "接口与地址可以一对多；路由、邻居、VLAN、ACL和VRRP均按对象记录关联接口。");
    }
    return subnav([["base", "基础与管理"], ["hardware", "硬件"], ["software", "系统软件"], ["network", "网络"], ["application", "应用"]], modelTab, "data-router-model-tab") +
      notice("路由器继承基础资产，并包含一份硬件、系统软件、网络和应用对象；组件标识需要结合资产标识进行关联。") + '<div class="topology-business-grid">' + blocks + '</div>' + network;
  }
  function renderRisk(device) {
    const summary = baselineSummary(device);
    const tabs = subnav([["baseline", "基线核查"], ["vulnerabilities", "漏洞"], ["passwords", "弱口令"], ["history", "核查历史"]], riskTab, "data-router-risk-tab");
    let content;
    if (riskTab === "baseline") {
      content = panel("核查项与证据", table("router-baseline", ["序号", "核查项", "配置要求", "判定依据", "评估结果", "核查时间", "操作"], RULES, "", function (rule, index) {
        const record = latestBaseline(device, rule.id);
        return '<td>' + (index + 1) + '</td><td><strong>' + escape(rule.name) + '</strong><small>' + escape(rule.id) + '</small></td><td>' + escape(rule.requirement) + '</td><td>' + escape(rule.judge) + '</td><td>' + resultBadge(record) + '</td><td>' + escape(record ? displayTime(record.CTIME) : "未核查") + '</td><td><button type="button" class="topology-business-link" data-router-rule="' + escape(rule.id) + '">核查 / 查看证据</button></td>';
      }), "参照交换机 · H.94");
    } else if (riskTab === "vulnerabilities") {
      content = panel("漏洞明细", table("router-vulnerabilities", [["CVE编号", "CVETAG"], ["漏洞名称", "NODENAME"], ["影响版本", "VERSION"], ["服务 / 端口", "SERVICE_NAME / PORT"], ["危险级别", "RISKLEVEL"], ["CVSS得分", "CVSSSCORE"], ["修复建议", "REPAIRADVICE"], ["修复状态", "REPAIR_STATUS"], ["扫描时间", "FINDTIME"]], [], "尚未取得漏洞扫描结果，无法判断当前资产是否存在漏洞。"), "表211");
    } else if (riskTab === "passwords") {
      content = panel("弱口令明细", table("router-passwords", [["用户名", "NAME"], ["备注", "DESCRIPTION"], ["扫描时间", "CTIME"]], [], "尚未取得弱口令扫描结果。"), "表213");
    } else {
      const records = state.baselines.filter(function (record) { return record.assetId === device.id; }).slice().reverse();
      content = panel("核查历史", table("router-baseline-history", ["核查项", "核查结果", "核查时间", "结果来源", "操作"], records, "当前资产尚无核查历史。", function (record) {
        return '<td>' + escape(record.CHECKITEMNAME) + '</td><td>' + resultBadge(record) + '</td><td>' + escape(displayTime(record.CTIME)) + '</td><td>人工核验</td><td><button type="button" class="topology-business-link" data-router-evidence="' + escape(record.id) + '">查看证据</button></td>';
      }));
    }
    return '<div class="topology-business-router-view">' + notice(RULE_NOTE) + metrics([["核查项总数", RULES.length, "交换机核查项"], ["已核查", summary.checked, "合规与不合规"], ["不合规", summary.fail || (summary.checked ? "0" : "—"), "已有核查记录"], ["已核查项目合规率", summary.rate, "合规 /（合规＋不合规）"]]) +
      '<div class="topology-business-toolbar"><span>待核查 ' + summary.pending + ' 项 · 需人工确认 ' + summary.review + ' 项</span><div><button type="button" data-router-baseline-start>核查当前资产</button><button type="button" data-router-export-baseline>导出核查记录</button></div></div>' + tabs + content + '</div>';
  }
  function renderExposure(device) {
    const current = EXPOSURE_TABLES[exposureTab];
    return '<div class="topology-business-router-view">' + metrics([["服务端口暴露", "—", "待取得结果"], ["外设接口暴露", "—", "待取得结果"], ["远程登录用户", "—", "待取得结果"], ["区域暴露", "—", "待取得结果"]]) +
      notice("网络连接、服务监听和访问可达分别展示。已有拓扑连线不代表端口已对外开放；暂无评估结果时不判定为零风险。") +
      subnav(Object.keys(EXPOSURE_TABLES).map(function (key) { return [key, EXPOSURE_TABLES[key].label]; }), exposureTab, "data-router-exposure-tab") +
      panel(current.label + "暴露面", table("router-exposure-" + exposureTab, current.columns, [], "尚未取得" + current.label + "暴露面结果。"), current.source) +
      '<div class="topology-business-grid">' + panel("资产地址记录", fields([["管理IP", "", device.networkInfo.managementIp], ["MAC地址", ""], ["网络类型", "NET_TYPE"], ["安全区", "SECURITY_AREA"]])) +
      panel("可达关系与访问证据", table("router-reachability", ["源资产 / IP", "目标资产 / IP", "协议", "可达端口", "时效", "证据来源"], [], "尚未取得网络连通、可达路径或资产访问记录。"), "表146–150") + '</div></div>';
  }
  function renderActivity(device, tab) {
    const logs = state.logs.filter(function (record) { return record.assetIds.includes(device.id); }).slice().reverse();
    if (tab === "alerts") return window.PlatformAlarmUI.viewMarkup({ siteId: "backbone", assetId: device.id, relatedDomain: "backbone" });
    return '<div class="topology-business-grid">' + panel("空间行为", empty("尚未取得空间行为", "登录、配置变更、网络访问等行为需关联行为记录及原始报文。"), "表151–209") +
      panel("当前资产操作记录", table("router-activity", ["操作时间", "操作类型", "操作说明"], logs.map(function (record) { return [displayTime(record.time), record.kind, record.summary]; }), "尚无该资产的测绘、确认或核查操作。"), "按资产关联") + '</div>';
  }
  function renderPortrait(device, tab) {
    portraitDeviceId = device.id;
    const modal = document.querySelector("[data-asset-portrait-modal]");
    modal.classList.add("is-router-portrait");
    document.querySelector("[data-asset-portrait-sidebar]").innerHTML = renderSidebar(device);
    const content = document.querySelector("[data-asset-portrait-content]");
    if (tab === "model") content.innerHTML = renderModel(device);
    else if (tab === "vulnerability") content.innerHTML = renderRisk(device);
    else if (tab === "exposure") content.innerHTML = renderExposure(device);
    else if (tab === "behavior" || tab === "alerts") content.innerHTML = renderActivity(device, tab);
    else content.innerHTML = renderOverview(device);
  }
  function beginPortrait(device) {
    portraitDeviceId = device.id;
    modelTab = "base"; networkTab = "interfaces"; riskTab = "baseline"; exposureTab = "service";
    tableStates.clear();
  }

  function operationHost() { return inlineOperationHost?.isConnected ? inlineOperationHost : document.querySelector("[data-topology-business-modal]"); }
  function focusBookmark(source) {
    const element = source || document.activeElement;
    if (!element || element === document.body) return null;
    const attribute = Array.from(element.attributes).find(function (item) { return item.name.startsWith("data-"); });
    const parentTable = element.closest("[data-business-table]");
    return { element: element, attribute: attribute && attribute.name, value: attribute && attribute.value, table: parentTable && parentTable.dataset.businessTable };
  }
  function restoreBookmark(bookmark) {
    if (!bookmark) return;
    let target = bookmark.element;
    if (!target.isConnected && bookmark.attribute) {
      target = Array.from(document.querySelectorAll("[" + bookmark.attribute + "]")).find(function (element) {
        const parentTable = element.closest("[data-business-table]");
        return element.getAttribute(bookmark.attribute) === bookmark.value && (!bookmark.table || (parentTable && parentTable.dataset.businessTable === bookmark.table));
      });
      if (!target && bookmark.table) {
        const parentTable = Array.from(document.querySelectorAll("[data-business-table]")).find(function (element) { return element.dataset.businessTable === bookmark.table; });
        target = parentTable && parentTable.querySelector("[aria-current='page']");
      }
    }
    if (target && !target.closest("[hidden], [inert]") && !target.disabled) { target.focus({ preventScroll: true }); return true; }
    return false;
  }
  function setBackgroundInert(value) {
    document.querySelectorAll("[data-topology-detail-view], [data-overview-view], .page-heading, #app-header").forEach(function (element) { element.inert = value; });
  }
  function clearOperationTables() {
    // The portrait stays mounted behind a child dialog; keep its paging state.
    Array.from(tableStates.keys()).forEach(function (key) { if (!key.startsWith("router-")) tableStates.delete(key); });
  }
  function focusableElements(root) {
    return Array.from(root.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']")).filter(function (element) { return !element.closest("[hidden], [inert]"); });
  }
  function openOperation(kind, assetId, trigger, options) {
    if (!bridge.isBackbone()) return;
    closeOperation(false);
    operation = Object.assign({ kind: kind, assetId: assetId || "", returnTarget: trigger || document.activeElement, tab: "nodes", search: "", status: "pending", selected: new Set(), stage: 0, completed: false, startedAt: null }, options || {});
    operation.returnBookmark = focusBookmark(operation.returnTarget);
    if (kind === "baseline" && operation.returnTarget?.closest('[data-asset-portrait-modal] [role="dialog"]')) {
      const pane = window.PlatformContentLayers.openInline(operation.evidenceId ? "核查证据" : "核查当前资产",
        '<div class="topology-inline-baseline"><strong data-topology-business-title hidden></strong><p data-topology-business-context></p><div data-topology-business-content></div><p data-topology-business-status role="status"></p><footer data-topology-business-footer></footer></div>', operation.returnTarget);
      if (pane) {
        inlineOperationHost = pane;
        const observer = new MutationObserver(function () {
          if (pane.isConnected) return;
          if (inlineOperationHost === pane) { inlineOperationHost = null; operation = null; }
          observer.disconnect();
        });
        observer.observe(pane.parentElement, { childList:true });
        renderOperation();
        return;
      }
    }
    operationHost().dataset.presentation = operation.evidenceId || kind === 'node-info' ? 'modal' : 'drawer';
    if (kind === "confirm") {
      if (assetId) {
        if (!confirmed("node", assetId)) operation.selected.add("node:" + assetId);
      } else if (options && options.all) {
        assets().forEach(function (device) { if (!confirmed("node", device.id)) operation.selected.add("node:" + device.id); });
        links().forEach(function (link) { if (!confirmed("link", link.id)) operation.selected.add("link:" + link.id); });
      }
    }
    clearOperationTables();
    operationHost().hidden = false;
    operationHost().querySelector("[data-topology-business-status]").textContent = "";
    setBackgroundInert(true);
    document.querySelector("[data-asset-portrait-modal]").inert = true;
    renderOperation();
    operationHost().querySelector("[data-topology-business-close='button']").focus({ preventScroll: true });
  }
  function closeOperation(restoreFocus) {
    const host = operationHost();
    if (!host || host.hidden) return;
    const old = operation;
    if (host === inlineOperationHost) {
      inlineOperationHost = null;
      operation = null;
      window.PlatformContentLayers.closeInline(host, false);
      if (restoreFocus !== false && !(old && restoreBookmark(old.returnBookmark))) document.querySelector('[data-asset-portrait-close="button"]')?.focus({ preventScroll:true });
      return;
    }
    if (old && old.kind === "mapping" && old.startedAt && !old.completed) {
      addLog("测绘取消", "测绘在第 " + old.stage + " 步后取消", { stage: old.stage, label: old.label, stages: STAGES.slice(0, old.stage) }, old.assetIds);
      persist();
    }
    host.hidden = true;
    host.querySelector("[data-topology-business-content]").innerHTML = "";
    operation = null;
    const portrait = document.querySelector("[data-asset-portrait-modal]");
    portrait.inert = false;
    setBackgroundInert(!portrait.hidden);
    if (restoreFocus !== false && !(old && restoreBookmark(old.returnBookmark))) {
      const target = portrait.hidden ? document.querySelector("[data-topology-viewport]") : portrait.querySelector("[data-asset-portrait-close='button']");
      if (target) target.focus({ preventScroll: true });
    }
  }
  function operationStatus(message) {
    const host = operationHost().querySelector("[data-topology-business-status]");
    host.textContent = message;
    host.classList.toggle("is-error", /失败|未完成|请填写|请确认|请输入|请先|无法/.test(message));
    host.classList.toggle("is-warning", /仅在当前页面有效/.test(message));
  }

  function openMapping(action, assetId, trigger) {
    const names = { remap: "重新测绘", "map-all": "全部测绘", "map-step": "分步测绘", mapping: "资产测绘" };
    openOperation("mapping", assetId, trigger, { label: names[action], mode: action, assetIds: assetId ? [assetId] : assets().map(function (device) { return device.id; }) });
  }
  function mappingDelta(current, previous) {
    const compare = function (now, before) {
      const oldMap = new Map((before || []).map(function (item) { return [item.id, item]; }));
      const nowIds = new Set(now.map(function (item) { return item.id; }));
      return {
        added: now.filter(function (item) { return !oldMap.has(item.id); }).map(function (item) { return item.id; }),
        removed: (before || []).filter(function (item) { return !nowIds.has(item.id); }).map(function (item) { return item.id; }),
        changed: now.filter(function (item) {
          const old = oldMap.get(item.id);
          if (!old) return false;
          const strip = function (value) { const copy = Object.assign({}, value); delete copy.confirmation; return copy; };
          return JSON.stringify(strip(item)) !== JSON.stringify(strip(old));
        }).map(function (item) { return item.id; })
      };
    };
    return { nodes: compare(current.assets, previous && previous.assets), links: compare(current.logicalLinks, previous && previous.logicalLinks) };
  }
  function renderMapping() {
    const targets = operation.assetIds.map(deviceById).filter(Boolean);
    const related = selectedLinks(operation.assetIds);
    const steps = '<ol class="topology-business-steps">' + STAGES.map(function (stage, index) {
      return '<li class="' + (index < operation.stage ? "is-done" : index === operation.stage ? "is-current" : "") + '"><b>' + (index < operation.stage ? "✓" : index + 1) + '</b><span>' + stage + '</span><small>' + (index < operation.stage ? "已整理" : "待执行") + '</small></li>';
    }).join("") + '</ol>';
    const rows = targets.map(function (device) { return [device.name, device.networkInfo.managementIp, device.city, device.plane, confirmed("node", device.id) ? "已确认" : "待确认", "资产记录"]; });
    const results = operation.completed ? notice("本次测绘已完成：已整理当前资产、地址和拓扑连接记录。接口、运行状态及安全评估结果仍需取得对应记录。") +
      metrics([["资产节点新增", operation.delta.nodes.added.length, "相对上次同范围测绘"], ["资产节点移除", operation.delta.nodes.removed.length, "记录变更"], ["连线新增", operation.delta.links.added.length, "逻辑连接记录"], ["连线移除", operation.delta.links.removed.length, "记录变更"]]) : "";
    return notice(operation.mode === "remap" ? "根据当前资产与连接记录重新整理拓扑，并与上次同范围测绘比较节点和连线的变更。" : "按资产属性、空间节点、连接关系、安全关联的顺序整理当前记录。") +
      metrics([["测绘资产", targets.length, operation.assetId ? "当前资产" : "全部路由器，含筛选外资产"], ["关联连线", related.length, "逻辑连接记录"], ["已执行步骤", operation.stage + " / 4", operation.completed ? "已完成" : "待执行"], ["采集更新时间", "—", "尚未取得采集结果"]]) + steps + results +
      panel("测绘范围", table("mapping-targets", ["资产名称", "管理IP", "所属区域", "平面", "节点确认", "记录来源"], rows)) +
      panel("安全关联", fields([["基线核查", "", "按核查项关联当前资产"], ["漏洞与弱口令", "", "扫描结果未取得"], ["暴露面", "", "五类暴露面结果未取得"], ["连接证据", "", "逻辑连线，两端物理接口未取得"]]));
  }
  function runMappingStep() {
    if (!operation || operation.kind !== "mapping" || operation.completed) return;
    if (!operation.startedAt) operation.startedAt = timestamp();
    const stop = operation.mode === "map-step" ? operation.stage + 1 : STAGES.length;
    try {
      while (operation.stage < stop) {
        const targets = operation.assetIds.map(deviceById).filter(Boolean);
        if (!operation.artifacts) operation.artifacts = {};
        if (operation.stage === 0) {
          if (targets.length !== operation.assetIds.length || new Set(targets.map(function (device) { return device.deviceInfo.assetId; })).size !== targets.length) throw new Error("资产标识缺失或重复，请核对资产记录。");
          operation.artifacts.assets = getSnapshot().assets.filter(function (device) { return operation.assetIds.includes(device.id); });
        } else if (operation.stage === 1) {
          operation.artifacts.nodes = targets.map(nodeRecord);
          if (operation.artifacts.nodes.some(function (node) { return !node.ip && !node.mac; })) throw new Error("节点IP与MAC不能同时为空，请补充节点地址。");
        } else if (operation.stage === 2) {
          const knownIds = new Set(assets().map(function (device) { return device.id; }));
          operation.artifacts.links = selectedLinks(operation.assetIds);
          if (operation.artifacts.links.some(function (link) { return !knownIds.has(link.sourceId) || !knownIds.has(link.targetId); })) throw new Error("连接端点未关联资产，请核对连接记录。");
        } else {
          operation.artifacts.securityAssociations = targets.map(function (device) { return { assetId: device.id, baseline: baselineSummary(device), vulnerability: "unavailable", weakPassword: "unavailable", exposure: "unavailable" }; });
        }
        operation.stage += 1;
      }
    } catch (error) {
      renderOperation(); operationStatus("测绘未完成：" + error.message); return;
    }
    if (operation.stage === STAGES.length) {
      const scopeKey = operation.assetId || "all";
      const complete = getSnapshot();
      complete.assets = operation.artifacts.assets;
      complete.logicalLinks = operation.artifacts.links;
      complete.securityAssociations = operation.artifacts.securityAssociations;
      operation.delta = mappingDelta(complete, state.mappings[scopeKey]);
      operation.completed = true;
      state.mappings[scopeKey] = complete;
      addLog(operation.label, "整理 " + complete.assets.length + " 个资产节点、" + complete.logicalLinks.length + " 条逻辑连线", { startedAt: operation.startedAt, stages: STAGES, delta: operation.delta, scope: scopeKey, source: "当前资产与拓扑连接记录" }, operation.assetIds);
      const saved = persist();
      if (!operation.assetId) bridge.rebuild();
      renderOperation();
      operationStatus(saved ? "测绘结果与日志已保存。" : "浏览器存储不可用，本次结果仅在当前页面有效。请导出测绘日志。" );
      bridge.refresh();
      return;
    }
    renderOperation();
    operationHost().querySelector("[data-business-mapping-next]").focus({ preventScroll: true });
  }
  function confirmRows() {
    const rows = operation.tab === "nodes" ? assets().filter(function (device) { return !operation.assetId || device.id === operation.assetId; }).map(function (device) {
      return { kind: "node", id: device.id, name: device.name, info: device.networkInfo.managementIp, detail: device.city + " / " + device.plane };
    }) : (operation.assetId ? [] : links()).map(function (link) {
      const source = deviceById(link.sourceId); const target = deviceById(link.targetId);
      return { kind: "link", id: link.id, name: link.label, info: (source ? source.name : "—") + " → " + (target ? target.name : "—"), detail: "逻辑连线；两端接口未取得" };
    });
    return rows.filter(function (row) {
      return (operation.status === "all" || (operation.status === "confirmed" ? confirmed(row.kind, row.id) : !confirmed(row.kind, row.id))) && (row.name + row.info + row.detail).toLowerCase().includes(operation.search.toLowerCase());
    });
  }
  function renderConfirmation() {
    const rows = confirmRows();
    const selectedNodes = Array.from(operation.selected).filter(function (key) { return key.startsWith("node:"); }).length;
    const selectedLinksCount = operation.selected.size - selectedNodes;
    return notice("确认当前拓扑中的资产节点或逻辑连线，记录确认时间。资产注册状态、在线状态和安全核查结果需分别核验。") +
      metrics([["资产节点", operation.assetId ? 1 : assets().length, "当前范围"], ["逻辑连线", operation.assetId ? "—" : links().length, "当前范围"], ["已选节点", selectedNodes, "跨页保留选择"], ["已选连线", selectedLinksCount, "跨页保留选择"]]) +
      (operation.assetId ? "" : subnav([["nodes", "资产节点"], ["links", "逻辑连线"]], operation.tab, "data-business-confirm-tab")) +
      '<div class="topology-business-toolbar"><label>名称 / IP<input data-business-search value="' + escape(operation.search) + '" placeholder="输入名称或IP"></label><label>确认状态<select data-business-confirm-status><option value="pending"' + (operation.status === "pending" ? " selected" : "") + '>待确认</option><option value="confirmed"' + (operation.status === "confirmed" ? " selected" : "") + '>已确认</option><option value="all"' + (operation.status === "all" ? " selected" : "") + '>全部</option></select></label><button type="button" data-business-query>查询</button><button type="button" data-business-reset>重置</button><button type="button" data-business-select-page>选择本页待确认项</button></div>' +
      table("confirmation-" + operation.tab, ["选择", "名称", "地址 / 连接关系", "所属位置 / 证据", "确认状态", "确认时间"], rows, "当前条件下暂无待确认记录。", function (row) {
        const key = row.kind + ":" + row.id;
        const done = confirmed(row.kind, row.id);
        const record = state.confirmations[confirmationKey(row.kind, row.id)];
        return '<td><input type="checkbox" data-business-select="' + escape(key) + '" aria-label="选择' + escape(row.name) + '"' + (operation.selected.has(key) ? ' checked' : '') + (done ? ' disabled' : '') + '></td><td>' + escape(row.name) + '</td><td>' + escape(row.info) + '</td><td>' + escape(row.detail) + '</td><td>' + badge(done ? "已确认" : "待确认", done ? "success" : "warning") + '</td><td>' + escape(record ? displayTime(record.confirmedAt) : "未确认") + '</td>';
      });
  }
  function submitConfirmation() {
    const selected = Array.from(operation.selected);
    if (!selected.length) { operationStatus("请先选择待确认的节点或连线。"); return; }
    const changed = [];
    selected.forEach(function (key) {
      const colon = key.indexOf(":"); const kind = key.slice(0, colon); const itemId = key.slice(colon + 1);
      const valid = kind === "node" ? deviceById(itemId) : links().find(function (link) { return link.id === itemId; });
      if (!valid || confirmed(kind, itemId)) return;
      state.confirmations[confirmationKey(kind, itemId)] = { confirmedAt: timestamp() };
      changed.push({ kind: kind, id: itemId });
    });
    if (!changed.length) { operationStatus("所选记录已确认，无需重复操作。"); return; }
    addLog("节点与连线确认", "确认 " + changed.filter(function (item) { return item.kind === "node"; }).length + " 个资产节点、" + changed.filter(function (item) { return item.kind === "link"; }).length + " 条逻辑连线", { items: changed }, changed.filter(function (item) { return item.kind === "node"; }).map(function (item) { return item.id; }));
    const saved = persist();
    operation.selected.clear(); operation.status = "all";
    renderOperation(); bridge.refresh();
    operationStatus(saved ? "所选节点与连线已确认，确认记录已保存。" : "浏览器存储不可用，本次确认仅在当前页面有效。" );
  }
  function renderNodeInfo(device) {
    const node = nodeRecord(device);
    return metrics([["资产类型", "路由器", device.routerRole], ["地址节点", "1", "当前地址记录"], ["在线状态", "未知", "未取得运行状态"], ["拓扑节点确认", confirmed("node", device.id) ? "已确认" : "待确认", "人工确认记录"]]) +
      '<div class="topology-business-grid">' + panel("资产管理信息", fields([["资产标识", "ASSET_ID", node.assetId], ["资产全称", "FULL_NAME", device.name], ["区域名称", "REGIONAL_NAME", device.city], ["承载平面", "", device.plane], ["设备序列号", "DEVICE_SN"], ["资产注册状态", "CONFIRMED_ASSETS"], ["投运状态", "STATUS"], ["在线状态", "ONLINE_STATUS"]]), "表103–105") +
      panel("空间节点", fields([["资产标识", "ASSET_ID", node.assetId], ["资产内节点标识", "ID", node.id], ["地址类型", "TYPE", "IPv4"], ["IP地址", "IP", node.ip], ["掩码位数", "MASK", node.mask], ["MAC地址", "MAC"], ["关联接口", "INTERFACE_ID"], ["节点状态", "STATUS"], ["所属域标识", "AREA_ID"], ["采集更新时间", "DATA_UPDATE_TIME"]]), "表143") + '</div>' +
      panel("关联连线", table("node-info-links", ["连线名称", "端点A", "端点B", "两端接口", "证据类型"], selectedLinks([device.id]).map(function (link) { return [link.label, deviceById(link.sourceId).name, deviceById(link.targetId).name, "未取得", "当前拓扑逻辑连线"]; }))) + notice("空间节点标识在资产内唯一，使用资产标识与节点标识共同定位。当前拓扑连线的物理网口及网络可达性仍待核验。");
  }
  function renderLogs() {
    const records = state.logs.slice().reverse().filter(function (record) { return (operation.logKind === "all" || record.kind === operation.logKind) && (record.summary + record.kind).toLowerCase().includes(operation.search.toLowerCase()); });
    const kinds = Array.from(new Set(state.logs.map(function (record) { return record.kind; })));
    return '<div class="topology-business-toolbar"><label>操作类型<select data-business-log-kind><option value="all">全部</option>' + kinds.map(function (kind) { return '<option value="' + escape(kind) + '"' + (kind === operation.logKind ? ' selected' : '') + '>' + escape(kind) + '</option>'; }).join("") + '</select></label><label>内容<input data-business-search value="' + escape(operation.search) + '" placeholder="搜索操作说明"></label><button type="button" data-business-query>查询</button><button type="button" data-business-reset>重置</button><button type="button" data-business-export-logs>导出日志</button></div>' +
      table("mapping-logs", ["操作时间", "操作类型", "操作说明", "节点新增 / 移除 / 变化", "连线新增 / 移除 / 变化", "操作"], records, "尚无测绘日志，完成测绘、确认或保存后可在此查看。", function (record) {
        const delta = record.details && record.details.delta;
        const describe = function (part) { return part ? part.added.length + " / " + part.removed.length + " / " + part.changed.length : "—"; };
        return '<td>' + escape(displayTime(record.time)) + '</td><td>' + escape(record.kind) + '</td><td>' + escape(record.summary) + '</td><td>' + describe(delta && delta.nodes) + '</td><td>' + describe(delta && delta.links) + '</td><td><button type="button" class="topology-business-link" data-business-log-detail="' + escape(record.id) + '">详情</button></td>';
      }) + (operation.detailLogId ? panel("日志详情", '<pre class="topology-business-code">' + escape(JSON.stringify(state.logs.find(function (record) { return record.id === operation.detailLogId; }), null, 2)) + '</pre>') : "");
  }
  function renderSave() {
    const rows = state.snapshots.slice().reverse();
    return notice("保存拓扑名称、版本、资产节点、逻辑连线、确认记录和当前缩放位置。可加载已保存视图或导出拓扑文件。") +
      '<label class="topology-business-save-name">拓扑名称<input data-business-snapshot-name maxlength="100" value="' + escape(operation.snapshotName || "传输网管网路由器拓扑") + '" required></label>' +
      panel("当前拓扑", metrics([["资产节点", assets().length, "全部资产"], ["逻辑连线", links().length, "连接记录"], ["当前缩放", Math.round(bridge.getView().scale * 100) + "%", "视图位置一并保存"], ["已保存版本", state.snapshots.length, "按保存顺序编号"]])) +
      panel("保存记录", table("saved-topologies", ["拓扑名称", "版本", "保存时间", "节点 / 连线", "操作"], rows, "尚无保存记录。", function (record) {
        return '<td>' + escape(record.name) + '</td><td>V' + escape(record.version) + '</td><td>' + escape(displayTime(record.savedAt)) + '</td><td>' + record.assets.length + ' / ' + record.logicalLinks.length + '</td><td><div class="topology-business-actions"><button type="button" data-business-load-snapshot="' + escape(record.id) + '">加载视图</button><button type="button" data-business-export-snapshot="' + escape(record.id) + '">导出</button></div></td>';
      }));
  }
  function saveSnapshot() {
    const input = operationHost().querySelector("[data-business-snapshot-name]");
    const name = input.value.trim();
    if (!name) { operationStatus("请输入拓扑名称。"); input.focus(); return; }
    const snapshot = Object.assign(getSnapshot(name), { id: id(), version: state.snapshots.reduce(function (max, record) { return Math.max(max, Number(record.version) || 0); }, 0) + 1 });
    const log = addLog("保存拓扑", "保存“" + name + "” V" + snapshot.version, { snapshotId: snapshot.id, version: snapshot.version, nodes: snapshot.assets.length, links: snapshot.logicalLinks.length });
    state.snapshots.push(snapshot);
    if (!persist()) {
      state.snapshots = state.snapshots.filter(function (record) { return record.id !== snapshot.id; });
      state.logs = state.logs.filter(function (record) { return record.id !== log.id; });
      operationStatus("浏览器存储不可用，保存失败。可点击“导出当前拓扑”保存文件。");
      return;
    }
    operation.snapshotName = name;
    renderOperation(); operationStatus("拓扑已保存为 V" + snapshot.version + "。");
  }
  function renderBaselineEditor(device) {
    const rule = RULES.find(function (item) { return item.id === operation.ruleId; }) || RULES[0];
    const record = operation.evidenceId ? state.baselines.find(function (item) { return item.id === operation.evidenceId && item.assetId === device.id; }) : latestBaseline(device, rule.id);
    const readonly = !!operation.evidenceId;
    if (readonly && record) return notice(RULE_NOTE) + panel("核查证据", fields([["核查项ID", "CIID", record.CIID], ["核查项名称", "CHECKITEMNAME", record.CHECKITEMNAME], ["核查项类型", "CHECKITEMTYPE", record.CHECKITEMTYPE], ["配置要求", "ITEMCONTENT", record.ITEMCONTENT], ["判定依据", "JUDGE", record.JUDGE], ["检查点结果", "PARSE", record.PARSE], ["评估结果", "ISCHECK", RESULT_LABELS[String(record.ISCHECK)] || "—"], ["核查状态", "", RESULT_LABELS[String(record.ISCHECK)] ? "已形成结论" : "需人工确认"], ["加固方案", "FIXEDPRO", record.FIXEDPRO || "未填写"], ["核查时间", "CTIME", displayTime(record.CTIME)], ["路由器适用依据", "", record.applicability], ["结果来源", "", "人工核验"]]));
    const draft = operation.drafts && operation.drafts[rule.id];
    const values = draft || record || {};
    return notice(RULE_NOTE) + '<form class="topology-business-baseline-form" data-business-baseline-form>' +
      '<label class="is-wide">核查项<select name="CIID" data-business-rule-select>' + RULES.map(function (item) { return '<option value="' + item.id + '"' + (item.id === rule.id ? ' selected' : '') + '>' + item.id + ' · ' + escape(item.name) + '</option>'; }).join("") + '</select></label>' +
      '<label>配置要求<textarea readonly rows="2">' + escape(rule.requirement) + '</textarea></label><label>判定依据<textarea readonly rows="2">' + escape(rule.judge) + '</textarea></label>' +
      '<label class="is-wide">路由器适用依据<input name="applicability" maxlength="500" required value="' + escape(values.applicability || "") + '" placeholder="填写适用版本、核验依据或待确认原因"></label>' +
      '<label class="is-wide">检查点结果 / 核查证据<textarea name="PARSE" rows="5" maxlength="10000" required placeholder="填写已核验的配置内容及检查结果">' + escape(values.PARSE || "") + '</textarea></label>' +
      '<label>评估结果<select name="ISCHECK"><option value="" disabled hidden>请选择评估结果</option><option value="1"' + (String(values.ISCHECK) === "1" ? ' selected' : '') + '>合格</option><option value="2"' + (String(values.ISCHECK) === "2" ? ' selected' : '') + '>不合格</option></select></label><label>核查状态<input data-business-baseline-state readonly value="' + (["1","2"].includes(String(values.ISCHECK)) ? '已形成结论' : '需人工确认') + '"></label><label>核查项类型<input name="CHECKITEMTYPE" maxlength="100" required value="' + escape(values.CHECKITEMTYPE || "配置安全") + '"></label>' +
      '<label class="is-wide">加固方案<textarea name="FIXEDPRO" rows="2" maxlength="5000">' + escape(values.FIXEDPRO || "") + '</textarea></label>' +
      '<label class="is-wide topology-business-check"><input name="applicable" type="checkbox"' + (values.applicable ? ' checked' : '') + '><span>已核验该交换机核查项对当前路由器适用</span></label></form>';
  }
  function saveBaseline() {
    const device = deviceById(operation.assetId);
    const form = operationHost().querySelector("[data-business-baseline-form]");
    if (!device || !form) return;
    const get = function (name) { return form.elements.namedItem(name).value.trim(); };
    if (!get("applicability") || !get("PARSE") || !get("CHECKITEMTYPE")) { operationStatus("请填写路由器适用依据、检查点结果和核查项类型。"); return; }
    const result = get("ISCHECK") || "3"; const applicable = form.elements.namedItem("applicable").checked;
    if (!["1", "2", "3"].includes(result)) { operationStatus("请选择合格或不合格，尚未判定时保留空值。"); return; }
    if (result !== "3" && !applicable) { operationStatus("标记合格或不合格前，请确认该核查项对当前路由器适用。"); return; }
    const rule = RULES.find(function (item) { return item.id === get("CIID"); });
    const record = { id: id(), assetId: device.id, ASSET_ID: device.deviceInfo.assetId, IP: device.networkInfo.managementIp, CIID: rule.id, CHECKITEMNAME: rule.name, CHECKITEMTYPE: get("CHECKITEMTYPE"), ITEMCONTENT: rule.requirement, JUDGE: rule.judge, PARSE: get("PARSE"), ISCHECK: result, FIXEDPRO: get("FIXEDPRO"), CTIME: timestamp(), applicability: get("applicability"), applicable: applicable, source: "manual" };
    // SUBTYPE is intentionally absent: table 67 does not define a router value.
    state.baselines.push(record);
    addLog("基线核查", device.name + " · " + rule.name + " · " + (RESULT_LABELS[result] || "需人工确认"), { recordId: record.id, CIID: rule.id, ISCHECK: result, source: "人工核验" }, [device.id]);
    const saved = persist();
    closeOperation(); bridge.refresh();
    bridge.toast(saved ? "核查结果与证据已保存。" : "浏览器存储不可用，本次核查记录仅在当前页面有效，请导出记录。");
  }
  function renderOperation() {
    if (!operation) return;
    const titles = { mapping: operation.label, confirm: operation.assetId ? "节点确认" : operation.all ? "一键确认" : "批量确认", "node-info": "节点信息", logs: "测绘日志", save: "保存拓扑", baseline: operation.evidenceId ? "核查证据" : "基线核查" };
    const device = deviceById(operation.assetId);
    operationHost().querySelector("[data-topology-business-title]").textContent = titles[operation.kind];
    operationHost().querySelector("[data-topology-business-context]").textContent = "传输网管网" + (device ? " / " + device.name : " / 全部路由器");
    let body; let footer = '<button class="button-secondary" type="button" data-topology-business-close="cancel">关闭</button>';
    if (operation.kind === "mapping") {
      body = renderMapping();
      if (!operation.completed) footer += '<button class="button-primary" type="button" data-business-mapping-next>' + (operation.mode === "map-step" ? "执行“" + STAGES[operation.stage] + "”" : "开始测绘") + '</button>';
      else footer += '<button class="button-primary" type="button" data-business-open-logs>查看测绘日志</button>';
    } else if (operation.kind === "confirm") {
      body = renderConfirmation(); footer += '<button class="button-primary" type="button" data-business-confirm-submit' + (operation.selected.size ? '' : ' disabled') + '>确认所选 ' + operation.selected.size + ' 项</button>';
    } else if (operation.kind === "node-info") body = renderNodeInfo(device);
    else if (operation.kind === "logs") body = renderLogs();
    else if (operation.kind === "save") { body = renderSave(); footer += '<button class="button-secondary" type="button" data-business-export-current>导出当前拓扑</button><button class="button-primary" type="button" data-business-save>保存</button>'; }
    else if (operation.kind === "baseline") { body = renderBaselineEditor(device); if (!operation.evidenceId) footer += '<button class="button-primary" type="button" data-business-baseline-save>保存核查结果</button>'; }
    operationHost().querySelector("[data-topology-business-content]").innerHTML = body;
    operationHost().querySelector("[data-topology-business-footer]").innerHTML = footer;
  }

  function download(name, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = name; anchor.hidden = true;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function refreshContent() {
    const bookmark = focusBookmark();
    if (operation) renderOperation();
    else bridge.refresh();
    restoreBookmark(bookmark);
  }
  function handleClick(event) {
    if (!bridge || !bridge.isBackbone()) return;
    const button = event.target.closest("button");
    if (!button) return;
    if (button.matches("[data-topology-business-close]")) { closeOperation(); return; }
    if (button.matches("[data-router-open]")) {
      const device = deviceById(button.dataset.routerId); if (!device) return;
      const tab = button.dataset.routerOpen;
      bridge.openPortrait(device, ["routes", "acl"].includes(tab) ? "model" : tab, button);
      if (["routes", "acl"].includes(tab)) { modelTab = "network"; networkTab = tab; bridge.refresh(); }
      return;
    }
    if (button.matches("[data-router-operation]")) {
      const kind = button.dataset.routerOperation;
      if (kind === "mapping") openMapping("mapping", button.dataset.routerId, button);
      else openOperation(kind === "node-confirm" ? "confirm" : kind, button.dataset.routerId, button);
      return;
    }
    const tabs = [["routerModelTab", function (value) { modelTab = value; }], ["routerNetworkTab", function (value) { networkTab = value; }], ["routerRiskTab", function (value) { riskTab = value; }], ["routerExposureTab", function (value) { exposureTab = value; }]];
    for (const item of tabs) {
      if (button.dataset[item[0]]) {
        item[1](button.dataset[item[0]]); bridge.refresh();
        const replacement = Array.from(document.querySelectorAll("[data-router-model-tab], [data-router-network-tab], [data-router-risk-tab], [data-router-exposure-tab]")).find(function (element) { return element.dataset[item[0]] === button.dataset[item[0]]; });
        if (replacement) replacement.focus({ preventScroll: true });
        return;
      }
    }
    if (button.matches("[data-router-rule], [data-router-baseline-start]")) { openOperation("baseline", portraitDeviceId, button, { ruleId: button.dataset.routerRule || RULES.find(function (rule) { return !latestBaseline(deviceById(portraitDeviceId), rule.id); })?.id || RULES[0].id }); return; }
    if (button.matches("[data-router-evidence]")) { openOperation("baseline", portraitDeviceId, button, { evidenceId: button.dataset.routerEvidence }); return; }
    if (button.matches("[data-router-export-baseline]")) { download("路由器基线核查记录.json", { note: RULE_NOTE, rules: RULES, results: state.baselines.filter(function (record) { return record.assetId === portraitDeviceId; }) }); return; }
    if (button.matches("[data-business-page]")) {
      const key = button.closest("[data-business-table]").dataset.businessTable;
      tableStates.get(key).page = Number(button.dataset.businessPage); refreshContent(); return;
    }
    if (!operation) return;
    if (button.matches("[data-business-mapping-next]")) { runMappingStep(); return; }
    if (button.matches("[data-business-confirm-submit]")) { submitConfirmation(); return; }
    if (button.matches("[data-business-confirm-tab]")) { operation.tab = button.dataset.businessConfirmTab; renderOperation(); return; }
    if (button.matches("[data-business-select-page]")) {
      operationHost().querySelectorAll("[data-business-select]:not(:disabled)").forEach(function (input) { operation.selected.add(input.dataset.businessSelect); }); renderOperation(); return;
    }
    if (button.matches("[data-business-query]")) {
      operation.search = operationHost().querySelector("[data-business-search]").value.trim();
      const kind = operationHost().querySelector("[data-business-log-kind]"); const status = operationHost().querySelector("[data-business-confirm-status]");
      if (kind) operation.logKind = kind.value; if (status) operation.status = status.value;
      clearOperationTables(); renderOperation(); return;
    }
    if (button.matches("[data-business-reset]")) { operation.search = ""; operation.status = "pending"; operation.logKind = "all"; clearOperationTables(); renderOperation(); return; }
    if (button.matches("[data-business-open-logs]")) { const target = operation.returnTarget; closeOperation(false); openOperation("logs", "", target, { logKind: "all" }); return; }
    if (button.matches("[data-business-log-detail]")) {
      const record = state.logs.find(item => item.id === button.dataset.businessLogDetail);
      if (record) window.PlatformContentLayers.showDetail('测绘日志详情', '<pre class="topology-business-code">' + escape(JSON.stringify(record, null, 2)) + '</pre>', button);
      return;
    }
    if (button.matches("[data-business-export-logs]")) { download("网管网测绘日志.json", state.logs); return; }
    if (button.matches("[data-business-save]")) { saveSnapshot(); return; }
    if (button.matches("[data-business-export-current]")) { download("网管网拓扑.json", getSnapshot(operationHost().querySelector("[data-business-snapshot-name]").value.trim())); return; }
    if (button.matches("[data-business-export-snapshot]")) { const record = state.snapshots.find(function (item) { return item.id === button.dataset.businessExportSnapshot; }); if (record) download("网管网拓扑-V" + record.version + ".json", record); return; }
    if (button.matches("[data-business-load-snapshot]")) {
      const record = state.snapshots.find(function (item) { return item.id === button.dataset.businessLoadSnapshot; });
      if (record && record.view && [record.view.scale, record.view.panX, record.view.panY].every(Number.isFinite)) {
        bridge.setView(record.view); addLog("加载拓扑视图", "加载“" + record.name + "” V" + record.version + "的视图", { snapshotId: record.id }); const saved = persist(); operationStatus("已加载 V" + record.version + " 的缩放与位置。" + (saved ? "" : "本次操作日志仅在当前页面有效。"));
      } else operationStatus("保存记录的视图信息无效，无法加载。");
      return;
    }
    if (button.matches("[data-business-baseline-save]")) saveBaseline();
  }
  function handleChange(event) {
    const target = event.target;
    if (!bridge || !bridge.isBackbone()) return;
    const host = target.closest("[data-business-table]");
    if (host && target.matches("[data-business-page-size], [data-business-page-jump]")) {
      const paging = tableStates.get(host.dataset.businessTable);
      if (target.matches("[data-business-page-size]")) { paging.size = Number(target.value) || 20; paging.page = 1; }
      else paging.page = Number(target.value) || 1;
      refreshContent(); return;
    }
    if (!operation) return;
    if (target.matches("[data-business-select]")) {
      if (target.checked) operation.selected.add(target.dataset.businessSelect); else operation.selected.delete(target.dataset.businessSelect);
      const scroll = operationHost().querySelector("[data-topology-business-content]").scrollTop;
      renderOperation(); operationHost().querySelector("[data-topology-business-content]").scrollTop = scroll;
      const replacement = Array.from(operationHost().querySelectorAll("[data-business-select]")).find(function (input) { return input.dataset.businessSelect === target.dataset.businessSelect; });
      if (replacement) replacement.focus({ preventScroll: true });
      return;
    }
    if (target.matches('[name="ISCHECK"]')) {
      const status = operationHost().querySelector('[data-business-baseline-state]');
      if (status) status.value = target.value ? "已形成结论" : "需人工确认";
      return;
    }
    if (target.matches("[data-business-rule-select]")) {
      const form = operationHost().querySelector("[data-business-baseline-form]");
      if (!operation.drafts) operation.drafts = {};
      const values = {};
      ["applicability", "PARSE", "ISCHECK", "CHECKITEMTYPE", "FIXEDPRO"].forEach(function (name) { values[name] = form.elements.namedItem(name).value; });
      values.applicable = form.elements.namedItem("applicable").checked;
      operation.drafts[operation.ruleId || RULES[0].id] = values;
      operation.ruleId = target.value; renderOperation(); operationHost().querySelector("[data-business-rule-select]").focus();
    }
  }
  function handleKeydown(event) {
    if (!bridge || !bridge.isBackbone()) return;
    if (inlineOperationHost?.isConnected) return;
    const modal = operationHost();
    const portrait = document.querySelector("[data-asset-portrait-modal]");
    const root = !modal.hidden ? modal : !portrait.hidden ? portrait : null;
    if (!root) return;
    if (event.key === "Escape" && !modal.hidden) { event.preventDefault(); event.stopImmediatePropagation(); closeOperation(); return; }
    if (event.key === "Enter" && event.target.matches("[data-business-search]")) { event.preventDefault(); root.querySelector("[data-business-query]").click(); return; }
    if (event.key !== "Tab") return;
    const focusable = focusableElements(root); if (!focusable.length) return;
    const first = focusable[0]; const last = focusable[focusable.length - 1];
    if (!root.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  function updateConfirmationMarkers() {
    document.querySelectorAll(".topology-router-node[data-device-id]").forEach(function (button) {
      const device = deviceById(button.dataset.deviceId); if (!device) return;
      const done = confirmed("node", device.id);
      button.classList.toggle("is-node-confirmed", done);
      let marker = button.querySelector(".topology-node-confirmation");
      if (!marker) { marker = document.createElement("span"); marker.className = "topology-node-confirmation"; marker.setAttribute("aria-hidden", "true"); button.appendChild(marker); }
      marker.textContent = done ? "✓" : "待";
      button.setAttribute("aria-label", device.name + "，" + device.type + "，节点" + (done ? "已确认" : "待确认") + "，在线状态未知，点击选中资产，右键查看资产操作");
      button.title = device.name + " · 节点" + (done ? "已确认" : "待确认");
    });
    document.querySelectorAll("[data-backbone-link-id]").forEach(function (line) { line.classList.toggle("is-link-confirmed", confirmed("link", line.dataset.backboneLinkId)); });
  }
  function configure(callbacks) {
    bridge = callbacks;
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("keydown", handleKeydown, true);
    document.addEventListener("submit", function (event) { if (event.target.matches("[data-business-baseline-form]")) { event.preventDefault(); saveBaseline(); } });
    operationHost().querySelector("[data-topology-business-close='backdrop']").addEventListener("click", function () { if (!operation || operation.kind !== "baseline") closeOperation(); });
  }
  function topologyAction(action, trigger) {
    if (["remap", "map-all", "map-step"].includes(action)) openMapping(action, "", trigger);
    else if (action === "confirm-batch" || action === "confirm-all") openOperation("confirm", "", trigger, { all: action === "confirm-all" });
    else if (action === "mapping-log") openOperation("logs", "", trigger, { logKind: "all" });
    else if (action === "save-topology") openOperation("save", "", trigger);
  }
  function assetAction(action, device, trigger) {
    if (action === "mapping") openMapping("mapping", device.id, trigger);
    else openOperation(action === "node-confirm" ? "confirm" : action, device.id, trigger);
  }
  window.BackboneTopologyOperations = {
    configure: configure, createRouterModel: createRouterModel, renderInspector: renderInspector, renderPortrait: renderPortrait,
    beginPortrait: beginPortrait, topologyAction: topologyAction, assetAction: assetAction, close: closeOperation,
    updateMarkers: updateConfirmationMarkers, baselineSummary: baselineSummary,
    setBackgroundInert: setBackgroundInert, focusBookmark: focusBookmark, restoreBookmark: restoreBookmark
  };
}());
