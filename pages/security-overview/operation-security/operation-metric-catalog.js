/* Candidate fields, not device capability claims or collected readings.
 * M1: 网络空间基础模型 第2部分（征求意见稿）.
 * Legacy NCE definitions are optional; preview gateways use M1 ASSET_STATUS.
 * Exact evidence and mapping conditions: docs/安全全景监测/运行安全监测/运行态数据字段清单.md.
 */
(function () {
  "use strict";
  const metrics = {};
  function add(id, label, field, source, kind, options) {
    metrics[id] = Object.freeze(Object.assign({ id, label, field, source, kind, rawType: kind === "boolean" ? "BOOL" : kind === "enum" ? (source.startsWith("M1") ? "INT" : "ENUM") : kind === "number" ? "FLOAT" : "VARCHAR", objectRequired: false }, options));
  }
  const component = { objectRequired: true };
  const percent = { objectRequired: true, unit: "%", min: 0, max: 100 };
  [
    ["hardware", "硬件异常", "HARDWARE_ERR"], ["software", "软件异常", "SOFTWARE_ERR"],
    ["network", "网络异常", "NETWORK_ERR"], ["application", "应用异常", "APP_ERR"]
  ].forEach(([id, label, field]) => add("asset." + id, label, "ASSET_STATUS." + field, "M1 表104", "boolean"));
  [["cpu", "总 CPU 使用率", "TOTAL_CPU_RATE"], ["memory", "总物理内存使用率", "TOTAL_MEM_RATE"], ["disk", "总磁盘使用率", "TOTAL_DISK_RATE"]].forEach(([id, label, field]) => add("hardware." + id, label, "HARDWARE_STATUS." + field, "M1 表2", "number", percent));
  [1, 5, 15].forEach(min => add("system.load" + min, min + "分钟负载", "SYSTEM_RUNTIME_STATUS." + min + "_MIN_LOAD", "M1 表22", "number", { ...component, min: 0 }));
  add("system.zombies", "僵尸进程数", "SYSTEM_RUNTIME_STATUS.SYS_ZOMBIE_PROCESS_NUM", "M1 表22", "number", { ...component, rawType: "INT", integer: true, unit: "个", min: 0 });
  add("system.processes", "运行进程数", "SYSTEM_RUNTIME_STATUS.SYS_USED_PROCESS_NUM", "M1 表22", "number", { ...component, rawType: "INT", integer: true, unit: "个", min: 0 });
  add("system.threads", "运行线程数", "SYSTEM_RUNTIME_STATUS.SYS_USED_THREAD_NUM", "M1 表22", "number", { ...component, rawType: "INT", integer: true, unit: "个", min: 0 });
  add("system.uptime", "系统启动时间", "SOFTWARE_STATUS.UPTIME", "M1 表21", "text", { ...component, rawType: "TIME" });
  add("app.status", "应用运行状态", "APP_RUNNING_STATUS.RUNNING_STATUS", "M1 表51", "enum", { ...component, values: { 1: "在线正常", 2: "在线异常", 3: "离线" } });
  [["cpu", "应用 CPU 使用率", "CPU_USAGE_RATE"], ["memory", "应用内存使用率", "MEM_USAGE_RATE"], ["disk", "应用磁盘使用率", "DISK_USAGE_RATE"]].forEach(([id, label, field]) => add("app." + id, label, "APP_RUNNING_STATUS." + field, "M1 表51", "number", percent));
  add("app.runtime", "应用运行时长", "APP_RUNNING_STATUS.RUNTIME", "M1 表51", "text", { ...component, rawType: "VARCHAR(64)" });
  add("app.exception", "应用异常", "APP_RUNNING_STATUS.APP_ERR", "M1 表51；附录B.15", "number", { ...component, rawType: "INT", integer: true, min: 0, errorCode: true });
  add("app.info", "应用扩展信息", "APP_RUNNING_STATUS.INFO", "M1 表51", "text", { ...component, rawType: "VARCHAR(512)", maxLength: 512 });
  add("app.primary", "主备", "FW_RUNNING_STATUS / VEAD_RUNNING_STATUS / DCD_RUNNING_STATUS.PRIMARY_STANDBY", "M1 表84 / 71 / 65，按资产模型选择", "enum", { ...component, values: { 1: "主机", 2: "备机" } });
  add("interface.link", "接口启用状态", "NETWORK_INTERFACE.LINK_STATUS", "M1 表41；依约束0/2/3，示例1冲突", "enum", { ...component, values: { 0: "未知", 2: "UP", 3: "DOWN" } });
  add("interface.speed", "协商速率", "NETWORK_INTERFACE.SPEED", "M1 表41；枚举编码与Mbps值分开", "enum", { ...component, values: { 1: "10 Mbps", 2: "100 Mbps", 3: "1000 Mbps", 4: "10000 Mbps" } });
  add("vrrp.role", "VRRP主备", "VRRP.MASTER_STATUS", "M1 表49", "enum", { ...component, values: { 1: "Master", 2: "Backup" } });
  [["rxBytes", "接收字节数", "IN_BYTES", "字节"], ["txBytes", "发送字节数", "OUT_BYTES", "字节"], ["rxErrors", "接收错包数", "IN_ERR", "个"], ["txErrors", "发送错包数", "OUT_ERR", "个"], ["rxDrops", "接收丢包数", "IN_DROP", "个"], ["txDrops", "发送丢包数", "OUT_DROP", "个"]].forEach(([id, label, field, unit]) => add("interface." + id, label, "NETIF_RUNNING_STATUS." + field, "M1 表42", "number", { ...component, rawType: "INT", integer: true, unit, min: 0 }));
  [["rxLoss", "接收丢包率", "IN_LOST_RATE"], ["txLoss", "发送丢包率", "OUT_LOST_RATE"], ["rxErrorRate", "接收错包率", "IN_ERR_RATE"], ["txErrorRate", "发送错包率", "OUT_ERR_RATE"]].forEach(([id, label, field]) => add("switch." + id, label, "SW_NETIF_RUNNING_STATUS." + field, "M1 表118；倍率须由接入源确认", "number", { ...component, min: 0 }));
  add("tunnel.status", "隧道协商状态", "VEAD_TUNNEL.TUNNEL_STATUS", "M1 表72", "enum", { ...component, values: { 0: "初始状态", 1: "已发协商请求", 2: "已发响应包", 3: "协商完成" } });
  [["encryptErrors", "加密错误次数", "ENCRYPT_ERROR_NUMBER", "次"], ["decryptErrors", "解密错误次数", "DECRYPT_ERROR_NUMBER", "次"], ["encryptPackets", "已加密数据包", "ENCRYPTED_PACKET_NUMBER", "个"], ["decryptPackets", "已解密数据包", "DECRYPTED_PACKET_NUMBER", "个"], ["encryptBytes", "加密报文字节数", "ENCRYPTED_PACKET_BYTE_NUMBER", "字节"], ["decryptBytes", "解密报文字节数", "DECRYPTED_PACKET_BYTE_NUMBER", "字节"]].forEach(([id, label, field, unit]) => add("tunnel." + id, label, "VEAD_TUNNEL." + field, "M1 表72", "number", { ...component, rawType: "INT", integer: true, unit, min: 0 }));
  add("tunnel.hmac", "平滑换钥/HMAC 生效状态", "VEAD_TUNNEL.SMOOTH_KEY_ENABLED", "M1 表72", "enum", { ...component, values: { 0: "未知", 1: "未生效", 2: "生效" } });
  add("tunnel.lastOpen", "上次协商成功时间", "VEAD_TUNNEL.LAST_OPEN_TIME", "M1 表72", "text", { ...component, rawType: "VARCHAR(64)" });
  add("traffic.plain", "业务明文数据量", "VEAD_TRAFFIC.PLAINTEXT_DATA_VOLUME", "M1 表74；单位未明确，保留原值", "number", { ...component, rawType: "INT", integer: true, min: 0 });
  add("traffic.cipher", "业务密文数据量", "VEAD_TRAFFIC.CIPHERTEXT_DATA_VOLUME", "M1 表74；单位未明确，保留原值", "number", { ...component, rawType: "INT", integer: true, min: 0 });
  add("bastion.multiLogin", "用户多点登录异常", "SASH_USER_LOGIN_ERR_STATUS.MULTI_LOGIN_STATUS", "M1 表89，需确认SASH映射", "boolean", component);
  add("monitoring.assetRegistration", "资产注册结果", "DCD_APPLICATION.ASSET_REGISTER", "M1 表64，需确认DCD映射", "enum", { ...component, values: { 0: "未注册", 1: "已注册", 2: "注册失败" } });
  add("monitoring.registration", "注册认证状态", "DCD_LINK.REGISTER_STATUS", "M1 表66，需确认DCD映射", "enum", { ...component, rawType: "VARCHAR(512)", values: { 0: "装置未注册", 1: "装置注册失败", 2: "上线认证失败", 3: "密钥验证失败", 4: "连接断开", 5: "主链路正常", 6: "备链路正常" } });
  add("nce.communication", "网元通信状态", "network-element.communication-state", "H1 network-element；H2 传送域第28行", "enum", { values: { 0: "通信正常", 1: "通信中断", Unknown: "未知" } });
  add("nce.admin", "网元管理状态", "network-element.admin-status", "H1 network-element；H2 传送域第35行", "enum", { values: { active: "已激活", inactive: "未激活", test: "测试", maintenance: "维护", unknown: "未知", "--": "不适用" } });
  add("nce.cardPresence", "单板在位状态", "card.service-state", "H2 card（传送域）第4行", "enum", { ...component, values: { 0: "在位", 1: "不在位", UNKNOWN: "未知" } });
  [["cardCpu", "单板 CPU 使用率", "CPU Usage", 6], ["cardMemory", "单板内存使用率", "Memory Usage", 23], ["cardTemperature", "单板温度", "Temperature", 91]].forEach(([id, label, field, row]) => add("nce." + id, label, "card / " + field, "H3 Raw数据（NCE-T）第" + row + "行；H1 §6.14.2.3", "number", component));
  [["rxPower", "端口接收光功率", "Cur Laser Input Optical Power", 8], ["txPower", "端口发送光功率", "Cur Laser Output Optical Power", 9], ["portTemperature", "端口激光器温度", "Temperature", 90], ["voltage", "端口激光器电压", "Voltage", 100], ["bias", "激光器偏置电流", "Bias Current", 3], ["rxBandwidth", "端口接收带宽利用率", "Receive Bandwidth Utilization", 41], ["txBandwidth", "端口发送带宽利用率", "Send Bandwidth Utilization", 72], ["rxLoss", "端口接收丢包率", "Receive Packet Loss Ratio", 52], ["txLoss", "端口发送丢包率", "Send Packet Loss Ratio", 82], ["badPackets", "端口坏包总数", "Bad Packets", 2]].forEach(([id, label, field, row]) => add("nce." + id, label, "ltp / " + field, "H3 Raw数据（NCE-T）第" + row + "行；H1 §6.14.2.3", "number", component));
  const asset = ["asset.hardware", "asset.software", "asset.network", "asset.application"];
  const hardware = ["hardware.cpu", "hardware.memory", "hardware.disk"];
  const app = ["app.status", "app.exception", "app.cpu", "app.memory", "app.disk", "app.runtime", "app.info"];
  const netif = ["interface.link", "interface.speed", "interface.rxBytes", "interface.txBytes", "interface.rxErrors", "interface.txErrors", "interface.rxDrops", "interface.txDrops"];
  const group = (title, ids) => ({ title, ids });
  const groups = [group("资产异常状态", asset), group("硬件资源", hardware), group("应用运行", app), group("接口运行明细", netif)];
  const profiles = {
    host: { name: "服务器", groups: [groups[0], groups[1], group("系统运行", ["system.load1", "system.load5", "system.load15", "system.processes", "system.threads", "system.zombies", "system.uptime"]), groups[2], groups[3]] },
    switch: { name: "交换机", groups: [groups[0], groups[1], group("交换机应用", app), group("接口运行明细", ["switch.rxLoss", "switch.txLoss", "switch.rxErrorRate", "switch.txErrorRate", ...netif]), group("VRRP主备", ["vrrp.role"])] },
    router: { name: "路由器", groups: [...groups, group("VRRP主备", ["vrrp.role"])] },
    firewall: { name: "防火墙", groups: [groups[0], groups[1], group("防火墙应用", ["app.primary", ...app]), groups[3]] },
    encryption: { name: "纵向加密", groups: [groups[0], group("纵向加密应用", ["app.primary", ...app]), group("隧道运行明细", ["tunnel.status", "tunnel.hmac", "tunnel.lastOpen", "tunnel.encryptErrors", "tunnel.decryptErrors", "tunnel.encryptPackets", "tunnel.decryptPackets", "tunnel.encryptBytes", "tunnel.decryptBytes"]), group("业务明密文数据量", ["traffic.plain", "traffic.cipher"]), groups[1], groups[3]] },
    ids: { name: "入侵检测", groups },
    generic: { name: "基础资产", mappingPending: true, groups },
    protection: { name: "基础资产", mappingPending: true, groups },
    bastion: { name: "运维网关", groups: [groups[0], group("运维网关应用", ["bastion.multiLogin", ...app]), groups[1], groups[3]] },
    monitoring: { name: "网络安全监测装置", groups: [groups[0], group("监测装置应用", ["monitoring.assetRegistration", "monitoring.registration", "app.primary", ...app]), groups[1], groups[3]] },
    collector: { name: "网络流量恶意代码监测采集装置", groups },
    gateway: { name: "NCE 网关网元", groups: [group("网元状态", ["nce.communication", "nce.admin"]), group("单板运行明细", ["nce.cardPresence", "nce.cardCpu", "nce.cardMemory", "nce.cardTemperature"]), group("端口性能明细", ["nce.rxPower", "nce.txPower", "nce.portTemperature", "nce.voltage", "nce.bias", "nce.rxBandwidth", "nce.txBandwidth", "nce.rxLoss", "nce.txLoss", "nce.badPackets"])] }
  };
  profiles.terminal = { name: "终端", groups: profiles.host.groups };
  const typeProfiles = {
    "服务器":"host", "主机":"host", "工作站":"host", "网管服务器":"host",
    "终端":"terminal", "网管终端":"terminal",
    "交换机":"switch", "路由器":"router", "防火墙":"firewall", "纵向加密装置":"encryption",
    "IDS":"ids", "入侵检测设备":"ids", "入侵检测系统":"ids",
    "运维网关":"bastion", "网络安全监测装置":"monitoring", "网络流量恶意代码监测采集装置":"collector",
    "堡垒机":"generic", "运维审计设备":"generic", "日志审计设备":"generic",
    "监测装置":"generic", "安全数据采集设备":"generic", "安全防护设备":"protection", "网关网元":"generic"
  };
  // Expected key readings and presentation are separate contracts; no universal resource slots.
  const partition = (title, ids, family, tables, options = {}) => ({ title, ids, family, tables, ...options });
  const application = (title, ids, tables = [51], options) => partition(title, ids, "application", tables, options);
  const baseState = partition("资产异常", asset, "asset", [104]);
  const hostResources = partition("主机资源", hardware, "hardware", [2]);
  const serverSystem = partition("系统运行", ["system.load5", "system.processes", "system.zombies"], "system", [22]);
  const serverApps = application("业务应用", ["app.status"], [51], { optional: true, showSingleObject: true });
  const switchInterfaces = partition("接口运行", ["interface.link", "interface.speed", "switch.rxLoss", "switch.txLoss", "switch.rxErrorRate", "switch.txErrorRate"], "interface", [41,118,42], { showSingleObject: true });
  const routerInterfaces = partition("接口运行", ["interface.link", "interface.speed", "interface.rxDrops", "interface.txDrops", "interface.rxErrors", "interface.txErrors"], "interface", [41,42], { showSingleObject: true });
  const redundancy = partition("冗余组", ["vrrp.role"], "vrrp", [49], { optional: true, showSingleObject: true });
  const firewallApps = application("防火墙应用", ["app.status", "app.primary", "app.exception", "app.cpu", "app.memory", "app.runtime"], [84,51], { showSingleObject: true });
  const encryptionApps = application("纵密业务", ["app.status", "traffic.plain", "traffic.cipher"], [51,74], { showSingleObject: true });
  const tunnels = partition("加密隧道", ["tunnel.status", "tunnel.encryptBytes", "tunnel.decryptBytes", "tunnel.hmac", "tunnel.encryptErrors", "tunnel.decryptErrors"], "tunnel", [72], { showSingleObject: true });
  const detectionApps = application("检测应用", ["app.status", "app.exception", "app.cpu", "app.memory", "app.runtime"], [51], { showSingleObject: true });
  const bastionApps = application("运维应用", ["app.status", "app.exception", "app.runtime"], [51], { showSingleObject: true });
  const users = partition("用户登录", ["bastion.multiLogin"], "user", [89], { showSingleObject: true });
  const monitoringApps = application("监测应用", ["app.status", "app.primary", "app.exception", "app.runtime", "monitoring.assetRegistration"], [64,65,51], { showSingleObject: true });
  const links = partition("注册链路", ["monitoring.registration"], "link", [66], { showSingleObject: true });
  const collectorApps = application("采集应用", detectionApps.ids, [51], { showSingleObject: true });
  const gatewayManagement = partition("网元管理", ["nce.admin"], "asset", []);
  const boards = partition("单板在位", ["nce.cardPresence"], "board", [], { optional: true, showSingleObject: true });
  const genericView = { sections: [baseState] };
  const hostView = { sections: [hostResources, serverSystem, serverApps] };
  const views = {
    host: hostView,
    terminal: hostView,
    switch: { layout: "interface-overview", sections: [switchInterfaces] },
    router: { sections: [routerInterfaces, redundancy] },
    firewall: { sections: [firewallApps] },
    encryption: { sections: [encryptionApps, tunnels] },
    ids: { sections: [detectionApps] },
    generic: genericView,
    protection: genericView,
    bastion: { sections: [bastionApps, users] },
    monitoring: { sections: [monitoringApps, links] },
    collector: { sections: [collectorApps] },
    gateway: { sections: [gatewayManagement, boards] }
  };
  const expected = {
    host: [baseState, hostResources, serverSystem, serverApps],
    terminal: [baseState, hostResources, serverSystem, serverApps],
    switch: [baseState, switchInterfaces], router: [baseState, routerInterfaces, redundancy],
    firewall: [baseState, firewallApps], encryption: [baseState, encryptionApps, tunnels],
    ids: [baseState, detectionApps], generic: [baseState], protection: [baseState],
    bastion: [baseState, bastionApps, users], monitoring: [baseState, monitoringApps, links],
    collector: [baseState, collectorApps], gateway: [gatewayManagement, boards]
  };
  Object.keys(profiles).forEach(key => {
    profiles[key].expected = expected[key].map(section => ({ ...section, ids: [...section.ids], tables: [...section.tables] }));
    profiles[key].primary = profiles[key].expected.flatMap(section => section.ids);
  });
  function viewFor(profile) {
    const key = Object.keys(profiles).find(key => profiles[key] === profile) || "generic";
    return views[key];
  }
  function profileFor(type, record) {
    let key = typeProfiles[type] || "generic";
    if (type === "网关网元" && record && record.profile === "nceGateway") key = "gateway";
    if (["堡垒机", "运维审计设备", "运维网关"].includes(type) && record && record.profile === "bastion") key = "bastion";
    if (["监测装置", "安全数据采集设备"].includes(type) && record && ["monitoring", "collector"].includes(record.profile)) key = record.profile;
    return profiles[key];
  }
  // List columns and detail sections are presentation choices, not collection guarantees.
  const column = (title, ids) => ({ title, ids });
  const applicationState = column("应用运行状态", ["app.status"]);
  const applicationRole = column("主备", ["app.primary"]);
  const assetColumns = asset.map(id => column(metrics[id].label, [id]));
  const hostColumns = [column("CPU使用率", ["hardware.cpu"]), column("物理内存使用率", ["hardware.memory"]), column("磁盘使用率", ["hardware.disk"]), column("5分钟负载", ["system.load5"]), column("运行进程", ["system.processes"])];
  const interfaceColumns = [{ title:"已关联接口", summary:"interfaceTotal" }, { title:"接口状态", summary:"interfaces" }, { title:"接口运行明细", summary:"interfaceAction" }];
  const tableColumns = {
    host:hostColumns, terminal:hostColumns, switch:interfaceColumns,
    router:[...interfaceColumns, column("VRRP主备", ["vrrp.role"])],
    encryption:[applicationState, applicationRole, { title:"隧道协商", summary:"tunnels" }, column("业务明文数据量", ["traffic.plain"]), column("业务密文数据量", ["traffic.cipher"]), { title:"有加密错误记录", summary:"tunnelErrors", metricId:"tunnel.encryptErrors" }, { title:"有解密错误记录", summary:"tunnelErrors", metricId:"tunnel.decryptErrors" }],
    firewall:[applicationState, applicationRole, column("应用CPU使用率", ["app.cpu"]), column("应用内存使用率", ["app.memory"]), column("应用异常", ["app.exception"]), column("运行时长", ["app.runtime"])],
    ids:[column("设备CPU使用率", ["hardware.cpu"]), column("设备内存使用率", ["hardware.memory"]), column("应用运行状态", ["app.status"]), column("应用异常", ["app.exception"]), { title:"接口状态", summary:"interfaces" }],
    bastion:[column("运维应用状态", ["app.status"]), column("应用异常", ["app.exception"]), column("用户多点登录", ["bastion.multiLogin"])],
    monitoring:[applicationState, applicationRole, column("资产注册", ["monitoring.assetRegistration"]), column("注册认证链路", ["monitoring.registration"])],
    collector:[column("采集应用状态", ["app.status"]), column("应用异常", ["app.exception"]), column("应用CPU使用率", ["app.cpu"]), column("应用内存使用率", ["app.memory"])],
    generic:assetColumns, protection:assetColumns,
    gateway:[column("网元管理状态", ["nce.admin"]), column("单板在位", ["nce.cardPresence"]), column("端口接收光功率", ["nce.rxPower"]), column("端口发送光功率", ["nce.txPower"])]
  };
  const detailSection = (id, title, tables) => ({ id, title, tables });
  const assetSection = detailSection("asset", "资产在线与异常", [104]);
  const resourceSection = detailSection("hardware", "硬件资源", [2,4,5,8,10,12,13,19]);
  const networkSection = detailSection("network", "网络与接口", [39,40,41,42,49,112,113,118,143]);
  const systemSection = detailSection("system", "系统与进程", [21,22,24,26,28,29,30,31,32]);
  const detailSections = {
    host:[resourceSection,systemSection,detailSection("application","主机应用",[50,51,55,56,57]),networkSection,assetSection],
    encryption:[detailSection("encryptionApp","纵密应用",[51,71]),detailSection("tunnel","加密隧道",[72]),detailSection("policy","策略匹配",[73]),detailSection("businessTraffic","业务明密文",[74]),detailSection("manageTraffic","管理通信",[75]),assetSection,resourceSection,networkSection,systemSection],
    switch:[detailSection("interface","交换接口",[41,42,118]),detailSection("redundancy","VRRP主备",[49]),detailSection("application","交换机应用",[50,51]),assetSection,resourceSection,networkSection,systemSection],
    router:[detailSection("interface","路由接口",[41,42]),detailSection("redundancy","VRRP主备",[49]),detailSection("application","路由应用",[50,51]),assetSection,resourceSection,networkSection,systemSection],
    firewall:[detailSection("firewallApp","防火墙应用",[51,84]),assetSection,resourceSection,networkSection,systemSection],
    ids:[detailSection("detectionApp","检测应用",[51]),assetSection,resourceSection,networkSection,systemSection],
    bastion:[detailSection("bastionApp","运维应用与登录",[51,89]),assetSection,resourceSection,networkSection,systemSection],
    monitoring:[detailSection("monitoringApp","监测应用与注册",[51,64,65,66]),assetSection,resourceSection,networkSection,systemSection],
    collector:[detailSection("collectorApp","采集应用",[51]),assetSection,resourceSection,networkSection,systemSection],
    generic:[assetSection,resourceSection,systemSection,networkSection],
    protection:[assetSection,resourceSection,systemSection,networkSection],
    gateway:[detailSection("network","网元状态",["NCE.0"]),detailSection("board","单板运行",["NCE.1"]),detailSection("port","端口性能",["NCE.2"])]
  };
  detailSections.terminal = detailSections.host;
  // Functional navigation is independent of deployment form and confirmed runtime models.
  const assetViews = [
    { id:"host", title:"工作站/服务器", section:"主机", types:["主机","服务器","网管服务器","工作站","终端","网管终端"] },
    { id:"kvm", title:"KVM", section:"主机", types:["KVM"], optional:true },
    { id:"switch", title:"交换机", section:"网络设备", types:["交换机"] },
    { id:"router", title:"路由器", section:"网络设备", types:["路由器"] },
    { id:"firewall", title:"防火墙", section:"安防设备", types:["防火墙"] },
    { id:"encryption", title:"纵向加密装置", section:"安防设备", types:["纵向加密装置"] },
    { id:"ids", title:"入侵检测 IDS", section:"安防设备", types:["IDS","入侵检测设备","入侵检测系统"] },
    { id:"ips", title:"入侵防御 IPS", section:"安防设备", types:["IPS","入侵防御设备","入侵防御系统"], optional:true },
    { id:"bastion", title:"堡垒机 / 运维网关", section:"安防设备", types:["堡垒机","运维审计设备","运维网关"] },
    { id:"monitoring", title:"监测装置", section:"安防设备", types:["监测装置","安全数据采集设备","网络安全监测装置"] },
    { id:"collector", title:"流量采集装置", section:"安防设备", types:["网络流量恶意代码监测采集装置"], optional:true },
    { id:"security", title:"安全设备", section:"安防设备", types:["安全设备"], optional:true },
    { id:"gateway", title:"网关网元", section:"传输设备", types:["网关网元"] },
    { id:"other", title:"其他资产", section:"其他资产", types:[], optional:true }
  ];
  function assetViewFor(type, input) {
    if (["监测装置","安全数据采集设备"].includes(type) && input?.profile === "collector") return "collector";
    return assetViews.find(view => view.types.includes(type))?.id || "other";
  }
  // Identifiers and configuration remain in source models, outside runtime metric cards.
  const contextFields = new Set(["ID","DISKID","NAME","USER_NAME","FILE_NAME","IP","MESSAGE_IP","VRRP_IP","VRRP_MASK","LISTEN_PORT","REMOTE_PORT","UNIT","DATA_CREATE_TIME","DATA_UPDATE_TIME","UPDATE_TIME","DATA_SOURCE"]);
  function isRuntimeField(field) { return !field.field.endsWith("_ID") && !contextFields.has(field.field); }
  window.OperationMetricCatalog = Object.freeze({ metrics: Object.freeze(metrics), profiles, typeProfiles, profileFor, views, viewFor, tableColumns, detailSections, assetViews, assetViewFor, isRuntimeField });
}());
