/*
 * 画像行为共用模型与视图。
 * 模型依据：系列规范第2部分7.3表151、表205，附录A.3、B、C.1/C.4、D.1。
 * getRecords 委托共用固定场景集合；各具体组件均明确从属于当前台账资产。
 * 数据不表示真实采集或安全分析结果，不能从告警数推导行为或标签。
 * recordId 是本平台界面的内部记录键，非 CODE（CODE 仅标识行为类型）。
 * reportingDeviceName 是独立的上报设备身份；SOURCE 是原始数据来源位掩码，两者不同。
 * 列表开始时间、详情最新时间取同一归并组 TIME 的最小/最大值；单次行为均取 TIME。
 * 可疑统计须有项目元数据 securityAnalysis 的明确结论及依据；该字段不是规范字段。
 * D.1标签只解释已有记录：T01独立计安全防御相关，其他阶段还须可疑研判依据。
 * 未配置越线规则时不推断越线；缺少 RET.LBL 为未经标签分析，绝不等同“正常”。
 */
(function () {
  "use strict";

  const STAGES = [
    ["T01", "安全防御"], ["T02", "初始访问"], ["T03", "执行"],
    ["T04", "持久化"], ["T05", "提升权限"], ["T06", "规避防御"],
    ["T07", "凭据访问"], ["T08", "发现"], ["T09", "横向移动"],
    ["T10", "收集"], ["T11", "命令和控制"], ["T12", "渗出数据"], ["T13", "影响"]
  ];
  // 第2部分附录A.3：行为名称取CODE；动作名称在各自模型下按TYPE解释。
  const BEHAVIOR_MODELS = {
    "0x0101": {"name": "磁盘增删","actions": {"0": "增加","1": "删除"}},
    "0x0102": {"name": "磁盘变更","actions": {"0": "MBR变更"}},
    "0x0103": {"name": "有线网卡增删","actions": {"0": "增加","1": "删除"}},
    "0x0104": {"name": "无线网卡增删","actions": {"0": "增加","1": "删除"}},
    "0x0105": {"name": "外设接口增删","actions": {"0": "增加","1": "删除"}},
    "0x0106": {"name": "外设接口禁用启用","actions": {"0": "启用","1": "禁用"}},
    "0x0107": {"name": "外设接入拔出","actions": {"0": "接入","1": "拔出"}},
    "0x0108": {"name": "物理网口通断","actions": {"0": "LINK-UP","1": "LINK-DOWN"}},
    "0x0109": {"name": "硬件状态异常","actions": {"0": "发生异常","1": "恢复正常"}},
    "0x0201": {"name": "系统变更","actions": {"1": "系统版本变更","2": "主机内核信息变更","4": "主机名变更","8": "主机启动级别变更","16": "主机环境变量变更","32": "主机本地域名变更","64": "主机系统最大线程数变更","128": "主机时区变更","256": "主机系统最大进程数变更","1024": "主机系统最大句柄数变更"},"bitmask": true},
    "0x0202": {"name": "系统配置开关","actions": {"0": "USB存储功能启用","1": "USB存储功能禁用","2": "强制访问控制启用","3": "强制访问控制禁用","4": "超级用户状态启用","5": "超级用户状态禁用"}},
    "0x0203": {"name": "用户组增删","actions": {"0": "新增","1": "删除"}},
    "0x0204": {"name": "用户组名变更","actions": {"0": "组名变更"}},
    "0x0205": {"name": "用户增删","actions": {"0": "新增","1": "删除"}},
    "0x0206": {"name": "用户属性变更","actions": {"1": "默认用户组标识变更","2": "用户名变更","4": "用户主目录变更","32": "用户默认SHELL变更","128": "用户密码变更","256": "用户本机免密公钥变更","512": "用户对端免密配置变更","1024": "用户最大进程数变更"},"bitmask": true},
    "0x0207": {"name": "用户锁定解锁","actions": {"0": "锁定","1": "解锁"}},
    "0x0208": {"name": "分区增删","actions": {"0": "新增","1": "删除"}},
    "0x0209": {"name": "分区格式化","actions": {"0": "格式化"}},
    "0x020a": {"name": "分区挂载卸载","actions": {"0": "挂载","1": "卸载"}},
    "0x020b": {"name": "启动任务增删","actions": {"0": "新增","1": "删除"}},
    "0x020c": {"name": "启动任务变更","actions": {"0": "变更"}},
    "0x020d": {"name": "驱动加载卸载","actions": {"0": "加载","1": "卸载"}},
    "0x020e": {"name": "软件安装删除","actions": {"0": "安装","1": "删除"}},
    "0x020f": {"name": "软件升级","actions": {"0": "软件升级"}},
    "0x0210": {"name": "服务安装卸载","actions": {"0": "安装","1": "卸载"}},
    "0x0211": {"name": "服务参数修改","actions": {"1": "启动类型变更","2": "启动命令变更","4": "重启命令变更","8": "终止命令变更","16": "自启动状态变更"},"bitmask": true},
    "0x0212": {"name": "服务启停","actions": {"0": "启动","1": "停止"}},
    "0x0213": {"name": "文件增删","actions": {"0": "增加","1": "删除","2": "外设拷贝","3": "非外设拷贝"}},
    "0x0214": {"name": "文件变更","actions": {"1": "文件链接变更","2": "文件权限变更","4": "文件所属用户变更","8": "文件所属用户组变更","16": "文件hash变更"},"bitmask": true},
    "0x0215": {"name": "核心文件内容变更","actions": {"0": "变更"}},
    "0x0216": {"name": "文件访问","actions": {"0": "文件访问"}},
    "0x0217": {"name": "可执行文件变更","actions": {"0": "文件权能变更"}},
    "0x0218": {"name": "进程启停","actions": {"0": "启动","1": "停止","2": "阻断"}},
    "0x0219": {"name": "进程系统调用","actions": {"0": "系统调用"}},
    "0x021a": {"name": "会话登录","actions": {"0": "登录","1": "登录中"}},
    "0x021b": {"name": "会话退出","actions": {"0": "退出","1": "阻断"}},
    "0x021c": {"name": "会话操作","actions": {"0": "会话操作"}},
    "0x021d": {"name": "软件状态异常","actions": {"0": "发生异常","1": "恢复正常"}},
    "0x0301": {"name": "网络配置开关","actions": {"0": "网络转发状态开启","1": "网络转发状态关闭","2": "IPV6禁用","3": "IPV6启用"}},
    "0x0302": {"name": "网络接口增删","actions": {"0": "增加","1": "删除"}},
    "0x0303": {"name": "网络接口变更","actions": {"1": "IP修改","2": "IP增加","4": "IP删除","8": "MAC变更","16": "地址分配模式变更","32": "BOND接口变更","64": "掩码变更"},"bitmask": true},
    "0x0304": {"name": "网络接口启停","actions": {"0": "网口UP","1": "网口DOWN","2": "网口阻断"}},
    "0x0305": {"name": "路由增删","actions": {"0": "新增","1": "删除"}},
    "0x0306": {"name": "访问控制策略变更","actions": {"0": "变更"}},
    "0x0307": {"name": "地址学习表变更","actions": {"0": "静态地址增加","1": "静态地址修改","2": "静态地址删除","3": "新增地址学习"}},
    "0x0308": {"name": "监听端口开关","actions": {"0": "开启","1": "停止"}},
    "0x0309": {"name": "网络状态异常","actions": {"0": "发生异常","1": "恢复正常"}},
    "0x0401": {"name": "应用启停","actions": {"0": "启动","1": "停止"}},
    "0x0402": {"name": "应用业务操作","actions": {"0": "业务操作"}},
    "0x0403": {"name": "插件应用变更","actions": {"0": "安装","1": "卸载","2": "升级","3": "启动","4": "停止","5": "启用","6": "禁用"}},
    "0x0404": {"name": "应用状态异常","actions": {"0": "发生异常","1": "恢复正常"}},
    "0x0501": {"name": "空间节点新增","actions": {"0": "增加"}},
    "0x0502": {"name": "空间节点在离线","actions": {"0": "上线","1": "下线"}},
    "0x0503": {"name": "网络访问","actions": {"0": "通信建立","1": "通信发现","2": "通信持续","3": "通信断开","4": "通信超时","5": "阻断"}},
    "0x0504": {"name": "网络文件传输","actions": {"0": "网络连接","1": "网络断开","2": "网络通信"}},
    "0x0505": {"name": "有线网络连接断开","actions": {"0": "连接","1": "断开"}},
    "0x0506": {"name": "无线网络连接断开","actions": {"0": "连接","1": "断开"}}
  };
  const REPORTING_DEVICE_NAME = "二代监测装置高性能版";
  const SOURCE_NAMES = [[1,"主机监测"],[2,"交换机"],[4,"路由器"],[8,"隔离"],[16,"纵向加密"],[32,"防火墙"],[64,"监测装置"],[128,"网络安全平台"],[256,"运维网关"],[512,"资产探测"],[1024,"流量采集"],[2048,"插件"],[4096,"数据库"],[8192,"恶意代码监测"],[16384,"入侵检测"],[32768,"密码机"],[65536,"可信验证"]];
  const views = new Map();
  const boundRoots = new WeakSet();
  let serial = 0;

  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (s) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]; }); }
  function list(value) { return value instanceof Map ? Array.from(value.values()) : Array.isArray(value) ? value : []; }
  function codeOf(record) {
    const raw = record.CODE == null ? record.code : record.CODE;
    const value = typeof raw === "number" || typeof raw === "string" && /^(?:0x[\da-f]+|\d+)$/i.test(raw) ? Number(raw) : NaN;
    return Number.isInteger(value) && value >= 0 && value <= 0xffff ? "0x" + value.toString(16).padStart(4, "0") : String(raw || "").toLowerCase();
  }
  function dateOf(value) { if (!value || value === "未取得") return null; const n = new Date(typeof value === "number" ? (value < 100000000000 ? value * 1000 : value) : String(value).replace(" ", "T")); return Number.isNaN(n.getTime()) ? null : n; }
  function timestamp(value) { const date = dateOf(value); return date ? date.getTime() : 0; }
  function pad(value) { return String(value).padStart(2, "0"); }
  function dayString(date) { return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()); }
  function displayTime(value) { const date = dateOf(value); return date ? dayString(date) + " " + pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds()) : "未取得"; }
  function getRecords(assets, links, site) {
    return window.PortraitBehaviorData && typeof window.PortraitBehaviorData.getRecords === "function" ? window.PortraitBehaviorData.getRecords(assets, links, site) : [];
  }

  function includesGid(value, id) {
    if (Array.isArray(value)) return value.some(function (item) { return includesGid(item, id); });
    return !!value && typeof value === "object" && [value.GID, value.SGID, value.DGID, value.assetId, value.id].some(function (key) { return key != null && String(key) === String(id); });
  }
  function fromAsset(records, assetId) {
    const ids = typeof assetId === "object" && assetId ? [assetId.id, assetId.gid, assetId.GID, assetId.deviceInfo?.assetId].filter(Boolean).map(String) : [String(assetId)];
    return list(records).filter(function (record) { return ids.some(function (id) { return String(record.subjectAssetId) === id || String(record.objectAssetId) === id || includesGid(record.SUB || record.SUBJECT, id) || includesGid(record.OBJ || record.OBJECT, id); }); });
  }
  function resultOf(record) {
    const raw = record.RET == null ? record.RESULT : record.RET;
    if (raw && typeof raw === "object") return raw;
    if (typeof raw === "string") { try { const value = JSON.parse(raw); return value && typeof value === "object" ? value : null; } catch (_) { return null; } }
    return null;
  }
  function labelsOf(record) { const ret = resultOf(record); return ret && Array.isArray(ret.LBL) ? ret.LBL : null; }
  function tacticsOf(record) {
    const dictionary=window.PortraitBehaviorRisk?.dictionary;
    if (!dictionary) return [];
    return riskOf(record).labels.filter(function (label) { return Object.prototype.hasOwnProperty.call(dictionary,label.code); }).map(function (label) { return label.code.slice(0,3); }).filter(function (key) { return STAGES.some(function (stage) { return stage[0]===key; }); });
  }
  function isSuspicious(record) {
    const analysis=record.securityAnalysis;
    return !!analysis&&typeof analysis==="object"&&!Array.isArray(analysis)&&analysis.verdict==="suspicious"&&typeof analysis.basis==="string"&&analysis.basis.trim().length>0;
  }
  function riskOf(record) {
    if (window.PortraitBehaviorRisk && typeof window.PortraitBehaviorRisk.describe === "function") return window.PortraitBehaviorRisk.describe(record);
    const labels=labelsOf(record);
    return {status:labels===null?"unanalyzed":labels.length?"matched":"unmatched",labels:(labels||[]).map(function (label) { return {code:typeof label==="string"?label:label.L||"",name:"未取得",kind:"",source:typeof label==="object"?label.S||"":"",ruleId:typeof label==="object"?label.R||"":""}; })};
  }
  function riskText(record) {
    const risk=riskOf(record);
    if (risk.status==="unanalyzed") return "未分析";
    if (risk.status==="unmatched") return "已分析未匹配";
    return risk.labels.map(function (label) { return label.code||"未取得"; }).join("、");
  }
  function riskTokens(record) {
    const risk=riskOf(record), tokens=[{value:"status:"+risk.status,label:risk.status==="unanalyzed"?"未分析":risk.status==="unmatched"?"已分析未匹配":"已匹配标签"}];
    if (risk.status==="matched") risk.labels.forEach(function (label) { tokens.push({value:"label:"+label.code,label:label.code||"未取得"}); });
    return tokens;
  }
  function riskMarkup(record) {
    const risk=riskOf(record);
    if (risk.status!=="matched") return '<span class="pb-risk-state is-'+risk.status+'">'+(risk.status==="unanalyzed"?"未分析":"已分析未匹配")+'</span>';
    return '<div class="pb-risk-tags">'+risk.labels.map(function (label) {
      const name=label.name||"未取得", sourceName=window.PortraitBehaviorRisk?.sourceNames?.[label.source], source=sourceName?sourceName+"（"+label.source+"）":label.source, hint=["标签编码："+(label.code||"未取得"),name?"标签名称："+name:"",label.kind?"类别："+label.kind:"",source?"来源："+source:"",label.ruleId?"规则："+label.ruleId:""].filter(Boolean).join("；");
      return '<span class="pb-risk-tag" data-pb-risk-code="'+esc(label.code)+'" title="'+esc(hint)+'">'+'<small>'+esc(label.code||"未取得")+'</small>'+'</span>';
    }).join("")+'</div>';
  }
  function behaviorName(record) {
    const code = codeOf(record), model = BEHAVIOR_MODELS[code];
    if (model) return model.name;
    if (/^0x[\da-f]{4}$/.test(code) && Number(code) >= 0x1000 && Number(code) <= 0xffff) return "复合行为";
    return code ? "未定义行为（" + code + "）" : "未取得";
  }
  function behaviorCategory(record) {
    if (window.PortraitBehaviorData && typeof window.PortraitBehaviorData.getCategory === "function") return window.PortraitBehaviorData.getCategory(record);
    const code = codeOf(record), value = Number(code);
    if (/^0x[\da-f]{4}$/.test(code) && Number.isInteger(value) && value >= 0x1000 && value <= 0xffff) return "复合行为";
    if (!BEHAVIOR_MODELS[code]) return "未取得";
    if (value >= 0x0101 && value <= 0x0109) return "物理硬件类";
    if (value >= 0x0201 && value <= 0x021d) return "系统软件类";
    if (value >= 0x0301 && value <= 0x0309) return "网络通信类";
    if (value >= 0x0401 && value <= 0x0404) return "业务应用类";
    if (value >= 0x0501 && value <= 0x0506) return "连接行为";
    return "未取得";
  }
  function actionName(record) {
    const model = BEHAVIOR_MODELS[codeOf(record)], raw = record.TYPE;
    if (raw == null || raw === "") return "未取得";
    const value = typeof raw === "number" || typeof raw === "string" && /^(?:0x[\da-f]+|\d+)$/i.test(raw) ? Number(raw) : NaN;
    if (model && Object.prototype.hasOwnProperty.call(model.actions, value)) return model.actions[value];
    if (model && model.bitmask && Number.isInteger(value) && value > 0) {
      const keys = Object.keys(model.actions).map(Number), knownBits = keys.reduce(function (bits, key) { return bits | key; }, 0);
      if ((value & knownBits) === value) return keys.filter(function (key) { return (value & key) === key; }).map(function (key) { return model.actions[key]; }).join("、");
    }
    return "未定义（" + String(raw) + "）";
  }
  function summarize(records) {
    records = list(records);
    const byHour = Array(24).fill(0), byType = new Map(), byCategory = new Map();
    const stages = STAGES.map(function (item) { return { key: item[0], label: item[1], count: 0 }; });
    let suspicious = 0, analyzed = 0;
    records.forEach(function (record) {
      const date = dateOf(record.TIME);
      if (date) byHour[date.getHours()]++;
      const label = behaviorName(record); byType.set(label, (byType.get(label) || 0) + 1);
      const category = behaviorCategory(record); byCategory.set(category, (byCategory.get(category) || 0) + 1);
      if (labelsOf(record) !== null) analyzed++;
      const tactics = new Set(tacticsOf(record)), judgedSuspicious=isSuspicious(record);
      if (judgedSuspicious) suspicious++;
      stages.forEach(function (stage) { if (tactics.has(stage.key)&&(stage.key==="T01"||judgedSuspicious)) stage.count++; });
    });
    return { total: records.length, suspicious: suspicious, crossline: 0, analyzed: analyzed, unanalysed: records.length - analyzed, byHour: byHour, byType: Array.from(byType, function (entry) { return { label: entry[0], count: entry[1] }; }).sort(function (a, b) { return b.count - a.count; }), byCategory: Array.from(byCategory, function (entry) { return { label: entry[0], count: entry[1] }; }).sort(function (a, b) { return b.count - a.count || a.label.localeCompare(b.label); }), defenseStages: stages };
  }

  function latestDay(records) {
    const times = records.map(function (record) { return timestamp(record.TIME); }).filter(Boolean);
    return new Date(times.length ? Math.max.apply(null, times) : "2026-10-22T00:00:00");
  }
  function rangeOf(records, options) {
    const end = latestDay(records); end.setHours(23,59,59,999);
    const start = new Date(end); start.setDate(end.getDate() - (options.period === "month" ? 29 : 6)); start.setHours(0,0,0,0);
    if (options.period === "custom") {
      const customStart = dateOf(options.startDate), customEnd = dateOf(options.endDate);
      if (customStart) { start.setTime(customStart.getTime()); start.setHours(0,0,0,0); }
      if (customEnd) { end.setTime(customEnd.getTime()); end.setHours(23,59,59,999); }
    }
    return { start: start, end: end };
  }
  function filteredRange(records, options) { const range = rangeOf(records, options); return records.filter(function (record) { const date = dateOf(record.TIME); return !date || +date >= +range.start && +date <= +range.end; }); }
  function rangeControls(state) {
    const range = rangeOf(state.records, state.options);
    return '<div class="pb-range"><time>' + dayString(range.start).replaceAll("-", "/") + '—' + dayString(range.end).replaceAll("-", "/") + '</time><div class="pb-periods">' + [["week","近一周"],["month","近一月"],["custom","自定义"]].map(function (pair) { return '<button type="button" data-portrait-behavior-period="' + pair[0] + '" class="' + (state.options.period === pair[0] ? 'is-active' : '') + '">' + pair[1] + '</button>'; }).join("") + '</div></div>';
  }
  function card(title, body, className) { return '<section class="pb-card ' + (className || '') + '"><header class="pb-card-heading"><h3>' + esc(title) + '</h3><span aria-hidden="true"></span></header>' + body + '</section>'; }

  // 递归分割矩形，保留面积与记录数的对应关系；没有记录时显示明确空态。
  function splitRects(items, rect, result) {
    if (!items.length) return result;
    if (items.length === 1) { result.push(Object.assign({}, items[0], rect)); return result; }
    const total = items.reduce(function (sum, item) { return sum + item.count; }, 0);
    let first = 1, subtotal = items[0].count;
    while (first < items.length - 1 && subtotal + items[first].count <= total / 2) { subtotal += items[first].count; first++; }
    const fraction = subtotal / total;
    const a = Object.assign({}, rect), b = Object.assign({}, rect);
    if (rect.w >= rect.h) { a.w = rect.w * fraction; b.x = rect.x + a.w; b.w = rect.w - a.w; }
    else { a.h = rect.h * fraction; b.y = rect.y + a.h; b.h = rect.h - a.h; }
    splitRects(items.slice(0, first), a, result); splitRects(items.slice(first), b, result); return result;
  }
  function treemap(records, state) {
    const types = summarize(records).byCategory;
    if (!types.length) return '<div class="pb-treemap pb-empty">当前时间范围内无行为记录</div>';
    return '<div class="pb-treemap" role="group" aria-label="按行为类别与记录数量绘制的行为类别面积图">' + splitRects(types.map(function (type, index) { return Object.assign({ color: index % 6 }, type); }), { x:0,y:0,w:100,h:100 }, []).map(function (rect) {
      return '<button type="button" class="pb-tile pb-color-' + rect.color + (rect.h < 34 || rect.w < 26 ? ' is-compact' : '') + (state.filters.category.includes(rect.label) ? ' is-selected' : '') + '" data-portrait-behavior-category="' + esc(rect.label) + '" style="left:' + rect.x + '%;top:' + rect.y + '%;width:' + rect.w + '%;height:' + rect.h + '%" title="' + esc(rect.label) + ' ' + rect.count + ' 条"><span>' + esc(rect.label) + '</span><strong>' + rect.count + '</strong></button>';
    }).join("") + '</div>';
  }
  function shield() { return '<svg class="pb-shield" viewBox="0 0 100 118" aria-hidden="true"><path d="M50 5 89 20v35c0 26-17 45-39 57C28 100 11 81 11 55V20Z"/><path d="M50 16 79 28v28c0 18-11 34-29 44C32 90 21 74 21 56V28Z"/><path class="pb-shield-bolt" d="m55 31-22 31h15l-4 27 24-37H53Z"/></svg>'; }
  function defense(records, state) {
    const summary = summarize(records), first = summary.defenseStages[0];
    const order = ["T02","T03","T04","T05","T06","T07","T08","T09","T10","T11","T12","T13"];
    const steps = order.map(function (key) { return summary.defenseStages.find(function (item) { return item.key === key; }); });
    return rangeControls(state) + '<div class="pb-defense"><div class="pb-defense-main"><span class="pb-defense-alert">安全防御相关<strong>' + first.count + '</strong></span>' + shield() + '<b>安全防御</b></div><div class="pb-defense-chain">' + steps.map(function (step, i) { return '<div class="pb-defense-step pb-defense-step-' + i + (step.count ? ' has-records' : '') + '"><strong>' + step.count + '</strong><span>' + step.label + '</span><i aria-hidden="true"></i></div>'; }).join("") + '<svg class="pb-defense-path" viewBox="0 0 500 220" preserveAspectRatio="none" aria-hidden="true"><path d="M10 32H425Q480 32 480 95v24q0 64-55 64H10"/><path class="pb-defense-arrow" d="m26 167-24 16 24 16"/></svg></div></div><div class="pb-defense-status"><span>已分析 ' + summary.analyzed + ' 条</span><span>未分析 ' + summary.unanalysed + ' 条</span></div>';
  }
  function trendSeries(records) {
    const end = latestDay(records), today = dayString(end);
    const yesterdayDate = new Date(end); yesterdayDate.setDate(end.getDate() - 1); const yesterday = dayString(yesterdayDate);
    const series = [Array(24).fill(0), Array(24).fill(0), Array(24).fill(0)], historicalDays = new Set();
    records.forEach(function (record) { const date = dateOf(record.TIME); if (!date) return; const day = dayString(date), index = day === today ? 0 : day === yesterday ? 1 : 2; series[index][date.getHours()]++; if (index === 2) historicalDays.add(day); });
    if (historicalDays.size) series[2] = series[2].map(function (n) { return n / historicalDays.size; });
    return series;
  }
  function renderTrend(records, options) {
    options = options || {};
    const compact = !!options.compact, series = trendSeries(list(records)), width = Number(options.width) || 600, height = compact ? 170 : 230;
    const left = 39, right = width - 12, top = 14, bottom = height - 28;
    const max = Math.max(1, Math.ceil(Math.max.apply(null, series.flat()) * 1.2));
    const x = function (i) { return left + i / 23 * (right-left); }, y = function (n) { return bottom - n / max * (bottom-top); };
    const grids = [0,.25,.5,.75,1].map(function (f) { const value = max*f; return '<line x1="' + left + '" x2="' + right + '" y1="' + y(value) + '" y2="' + y(value) + '"/><text x="' + (left-7) + '" y="' + (y(value)+4) + '" text-anchor="end">' + (Number.isInteger(value) ? value : value.toFixed(1)) + '</text>'; }).join("");
    const lines = series.map(function (values, index) { return '<polyline class="pb-line-' + index + '" points="' + values.map(function (value,i) { return x(i).toFixed(1) + ',' + y(value).toFixed(1); }).join(" ") + '"/>'; }).join("");
    const ticks = (width < 360 ? [0,6,12,18,23] : [0,4,8,12,16,20,23]).map(function (hour) { return '<text x="' + x(hour) + '" y="' + (bottom+20) + '" text-anchor="' + (hour === 23 ? 'end' : 'middle') + '">' + pad(hour) + ':00</text>'; }).join("");
    return '<div class="pb-trend' + (compact ? ' is-compact' : '') + '"><div class="pb-trend-legend"><span class="pb-line-0">今日趋势</span><span class="pb-line-1">昨日趋势</span><span class="pb-line-2">历史日均</span></div><svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="按发生时间统计的今日、昨日与历史日均行为趋势"><g class="pb-trend-grid">' + grids + ticks + '</g><g class="pb-trend-series">' + lines + '</g></svg></div>';
  }
  function trendCard(records, state) {
    const stats = summarize(records);
    const summary = [[state.options.scope === "asset" ? "资产行为" : "空间行为",stats.total],["可疑行为",stats.suspicious],["越线行为",stats.crossline]];
    return '<div class="pb-trend-metrics">' + summary.map(function (pair) { return '<div><strong>' + pair[1] + '</strong><span>' + pair[0] + '</span></div>'; }).join("") + '</div>' + renderTrend(records);
  }
  function resultText(record) {
    const ret = resultOf(record);
    return ret && ret.ER != null && ret.ER !== "" ? ({0:"成功",1:"失败",2:"未知"}[ret.ER] || "未定义（" + ret.ER + "）") : "未取得";
  }
  function resultClass(record) { const text = resultText(record); return text === "成功" ? "is-success" : text === "失败" ? "is-failed" : text === "未知" ? "is-unknown" : "is-missing"; }
  function sourceText(value) { return Number.isFinite(Number(value)) && Number(value) > 0 ? SOURCE_NAMES.filter(function (pair) { return (Number(value) & pair[0]) !== 0; }).map(function (pair) { return pair[1]; }).join("、") || "未取得" : "未取得"; }
  function objectLabel(record, key) {
    const given = key === "SUB" ? record.subjectName : record.objectName;
    if (given) return given;
    const obj = record[key] || record[key === "SUB" ? "SUBJECT" : "OBJECT"];
    if (!obj) return "无客体";
    const values = list(Array.isArray(obj) ? obj : [obj]);
    return values.map(function (value) { return value.NAME || value.IP || value.GID || value.DIP || value.DGID || "未取得"; }).join("、");
  }
  function recordDescription(record) {
    if (window.PortraitBehaviorData && typeof window.PortraitBehaviorData.describeExtensions === "function") return window.PortraitBehaviorData.describeExtensions(record);
    const ext = record.EXT;
    return ext && typeof ext === "object" && Object.keys(ext).length ? Object.keys(ext).map(function (key) { return key + "：" + (typeof ext[key] === "object" ? JSON.stringify(ext[key]) : String(ext[key])); }).join("；") : "未取得";
  }
  function aggregate(records) {
    const groups = new Map();
    records.forEach(function (record, index) {
      const key = record.aggregateId || record.recordId || record.id || "row-" + index;
      if (!groups.has(key)) groups.set(key, { key:key, record:record, start:record.TIME, latest:record.TIME, count:0 });
      const group = groups.get(key); group.count++;
      // MERG_EXT.BEGIN/END 是归并窗口边界，不等于真实事件首末时刻。
      // 此列表仅用本组原始 TIME 的 min/max，不把归并窗口当行为时间。
      const start = record.TIME, latest = record.TIME;
      if (timestamp(start) < timestamp(group.start)) group.start = start;
      if (timestamp(latest) > timestamp(group.latest)) group.latest = latest;
    });
    return Array.from(groups.values());
  }
  function details(group) {
    const record = group.record, labels = labelsOf(record);
    const labelText = labels === null ? "未经标签分析" : labels.length === 0 ? "已分析，未匹配安全标签" : labels.map(function (label) { return typeof label === "string" ? label : label.L; }).join("、");
    const fields = [["开始时间",displayTime(group.start)],["最新时间",displayTime(group.latest)],["CODE · 行为编码",record.CODE || record.code],["TIME · 发生时间",record.TIME],["SUB · 主体对象",record.SUB || record.SUBJECT],["OBJ · 客体对象",record.OBJ || record.OBJECT],["TYPE · 动作类型",record.TYPE],["RET · 行为结果",record.RET || record.RESULT],["SOURCE · 原始数据来源",record.SOURCE],["EXT · 扩展属性",record.EXT]];
    return '<section class="pb-detail"><header><h4>行为记录详情</h4><button type="button" data-portrait-behavior-close-detail aria-label="收起行为记录详情">收起 ×</button></header><p><span>行为名称：' + esc(behaviorName(record)) + '</span><span>动作类型：' + esc(actionName(record)) + '</span><span>行为结果：' + esc(resultText(record)) + '</span><span>标签状态：' + esc(labelText) + '</span><span>数据来源：' + esc(sourceText(record.SOURCE)) + '</span></p><dl>' + fields.map(function (pair) { return '<div><dt>' + pair[0] + '</dt><dd><code>' + esc(pair[1] == null ? "未取得" : typeof pair[1] === "object" ? JSON.stringify(pair[1]) : pair[1]) + '</code></dd></div>'; }).join("") + '</dl></section>';
  }
  const FILTER_FIELDS = [
    { key:"start", label:"开始时间", kind:"date" },
    { key:"category", label:"行为类别", kind:"enum" },
    { key:"description", label:"行为说明", kind:"text" },
    { key:"risk", label:"风险标签", kind:"enum" },
    { key:"subject", label:"主体资产", kind:"text" },
    { key:"object", label:"客体资产", kind:"text" },
    { key:"id", label:"ID", kind:"text" },
    { key:"report", label:"上报设备", kind:"enum" },
    { key:"name", label:"行为名称", kind:"enum" },
    { key:"action", label:"动作类型", kind:"enum" },
    { key:"result", label:"行为结果", kind:"enum" }
  ];
  const FILTER_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9.5 8v4l-3 1V8Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const SEARCH_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m10.1 10.1 3.4 3.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const CALENDAR_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3.5" width="12" height="10.5" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2 6.5h12M5 2v3M11 2v3M5 9h1m3 0h1m-5 3h1m3 0h1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  const SORT_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2v12m-3-3 3 3 3-3M11 14V2m-3 3 3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const REFRESH_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 6a5 5 0 1 0 .1 4M13 2v4H9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function emptyFilters() { return { start:{from:"",to:""}, category:[], description:"", risk:[], subject:"", object:"", id:"", report:[], name:[], action:[], result:[] }; }
  function fieldOf(group, key) {
    const record = group.record;
    return ({ start:function () { return displayTime(group.start); }, category:function () { return behaviorCategory(record); }, description:function () { return recordDescription(record); }, risk:function () { return riskText(record); }, subject:function () { return objectLabel(record,"SUB"); }, object:function () { return objectLabel(record,"OBJ"); }, id:function () { return String(record.recordId || record.id || "未取得"); }, report:function () { return REPORTING_DEVICE_NAME; }, name:function () { return behaviorName(record); }, action:function () { return actionName(record); }, result:function () { return resultText(record); } }[key] || function () { return ""; })();
  }
  function actionTokens(record) {
    const code = codeOf(record), model = BEHAVIOR_MODELS[code], raw = record.TYPE;
    const numeric = typeof raw === "number" || typeof raw === "string" && /^(?:0x[\da-f]+|\d+)$/i.test(raw) ? Number(raw) : NaN;
    const make = function (key, label) { return { value:code + ":" + key, label:label + " · " + behaviorName(record) }; };
    if (raw == null || raw === "") return [make("missing","未取得")];
    if (model && Object.prototype.hasOwnProperty.call(model.actions,numeric)) return [make(numeric,model.actions[numeric])];
    if (model && model.bitmask && Number.isInteger(numeric) && numeric > 0 && numeric <= 0xffffffff) {
      const tokens = Object.keys(model.actions).map(Number).filter(function (bit) { return (numeric & bit) === bit; }).map(function (bit) { return make(bit,model.actions[bit]); });
      if (tokens.length) return tokens;
    }
    return [make("undefined:" + String(raw),actionName(record))];
  }
  function filterOptions(records, field) {
    const options = new Map();
    aggregate(records).forEach(function (group) {
      const values = field.key === "action" ? actionTokens(group.record) : field.key === "risk" ? riskTokens(group.record) : [{value:fieldOf(group,field.key),label:fieldOf(group,field.key)}];
      values.forEach(function (option) { options.set(option.value,option); });
    });
    return Array.from(options.values()).sort(function (a,b) { return a.label.localeCompare(b.label) || a.value.localeCompare(b.value); });
  }
  function searchValue(group, key) {
    if (key !== "subject" && key !== "object") return fieldOf(group,key);
    const record = group.record, source = key === "subject" ? record.SUB || record.SUBJECT : record.OBJ || record.OBJECT;
    const values = [fieldOf(group,key)];
    const collect = function (value) {
      if (Array.isArray(value)) { value.forEach(collect); return; }
      if (!value || typeof value !== "object") return;
      Object.keys(value).forEach(function (name) {
        if (/^(?:GID|SGID|DGID|ASSETID|ID|NAME|IP|IPV4|IPV6|SIP|DIP|MAC|SMAC|DMAC)$/i.test(name) && value[name] != null && typeof value[name] !== "object") values.push(String(value[name]));
        else if (value[name] && typeof value[name] === "object") collect(value[name]);
      });
    };
    collect(source);
    return values.join(" ");
  }
  function hasFilter(state, field) {
    const value = state.filters[field.key];
    return field.kind === "date" ? !!(value.from || value.to) : field.kind === "enum" ? value.length > 0 : !!value;
  }
  function filterGroups(groups, state) {
    return groups.filter(function (group) {
      return FILTER_FIELDS.every(function (field) {
        if (!hasFilter(state,field)) return true;
        const filter = state.filters[field.key], value = fieldOf(group,field.key);
        if (field.kind === "date") {
          const date = dateOf(group.start); if (!date) return false;
          const time = +date, from = filter.from ? timestamp(filter.from) : -Infinity;
          let to = filter.to ? timestamp(filter.to) : Infinity;
          if (/^\d{4}-\d{2}-\d{2}$/.test(filter.to)) { const end = dateOf(filter.to); end.setHours(23,59,59,999); to = +end; }
          return time >= from && time <= to;
        }
        if (field.kind === "enum") return field.key === "action" || field.key === "risk" ? (field.key === "action" ? actionTokens(group.record) : riskTokens(group.record)).some(function (token) { return filter.includes(token.value); }) : filter.includes(value);
        return searchValue(group,field.key).toLocaleLowerCase().includes(filter.toLocaleLowerCase());
      });
    }).sort(function (a,b) {
      const leftDate = dateOf(a.start), rightDate = dateOf(b.start);
      if (!!leftDate !== !!rightDate) return leftDate ? -1 : 1;
      const difference = leftDate && rightDate ? +leftDate - +rightDate : 0;
      if (difference) return state.sort === "asc" ? difference : -difference;
      const left = String(a.key), right = String(b.key);
      return left < right ? -1 : left > right ? 1 : 0;
    });
  }
  function filterPanel(records, state) {
    const id=state.id+"-filter-panel", inMenu=state.openFilter==="menu";
    const field=FILTER_FIELDS.find(function (item) { return item.key===state.openFilter; });
    if (!inMenu&&!field) return "";
    const heading=(inMenu?"筛选字段":field.label+"筛选");
    const header='<header class="table-header-filter-title">'+(!inMenu&&state.filterAnchor==="toolbar"?'<button type="button" class="pb-filter-back" data-pb-filter-back aria-label="返回筛选字段">‹</button>':'')+'<strong>'+esc(heading)+'</strong><button type="button" data-pb-filter-close aria-label="关闭筛选菜单">×</button></header>';
    if (inMenu) return '<form class="table-header-filter-panel pb-filter-popover pb-filter-menu" popover="manual" id="'+id+'" data-pb-filter-menu data-popover-width="240" aria-label="筛选字段">'+header+'<div class="pb-filter-field-list">'+FILTER_FIELDS.map(function (item) { return '<button type="button" data-pb-filter-field="'+item.key+'" class="pb-filter-field-option'+(hasFilter(state,item)?' is-active':'')+'"><span>'+esc(item.label)+'</span><span aria-hidden="true">'+(hasFilter(state,item)?'●':'›')+'</span></button>'; }).join("")+'</div></form>';
    const value=state.filters[field.key];
    let controls;
    if (field.kind==="date") controls='<div class="table-header-filter-fields"><label>开始时间从 <input type="date" data-pb-filter-from value="'+esc(value.from)+'"></label><label>至 <input type="date" data-pb-filter-to value="'+esc(value.to)+'"></label></div>';
    else if (field.kind==="enum") {
      const values=filterOptions(records,field), searchable=values.length>8||["name","report","risk"].includes(field.key);
      controls=(searchable?'<div class="table-header-filter-fields"><label>查找选项 <input type="search" data-pb-filter-options-search placeholder="输入名称或编码" autocomplete="off"></label></div>':'')+'<div class="table-header-filter-options">'+(values.length?values.map(function (option) { return '<label data-pb-filter-option><input type="checkbox" data-pb-filter-value value="'+esc(option.value)+'"'+(value.includes(option.value)?' checked':'')+'><span>'+esc(option.label)+'</span></label>'; }).join(""):'<span>当前范围无可选值</span>')+'</div>';
    } else controls='<div class="table-header-filter-fields"><label>'+esc(field.label)+'包含 <input type="search" data-pb-filter-text value="'+esc(value)+'" placeholder="请输入关键词" autocomplete="off"></label></div>';
    return '<form class="table-header-filter-panel pb-filter-popover" popover="manual" id="'+id+'" data-pb-filter-form="'+field.key+'" data-popover-width="'+(field.kind==="date"?280:300)+'" aria-label="'+esc(field.label)+'筛选">'+header+controls+'<div class="table-header-filter-actions"><span data-pb-filter-message role="status"></span><button type="button" data-pb-filter-clear="'+field.key+'">清除</button><button type="submit" data-pb-filter-apply>应用</button></div></form>';
  }
  function tableHeaders(state) {
    return '<th>序号</th>' + FILTER_FIELDS.map(function (field) {
      const active = hasFilter(state,field), opened = state.openFilter === field.key, icon = field.kind === "date" ? CALENDAR_ICON : field.kind === "text" ? SEARCH_ICON : FILTER_ICON;
      const sort = field.key === "start" ? '<button type="button" class="table-header-button is-sorted" data-pb-sort="start" aria-label="开始时间排序" title="按开始时间' + (state.sort === "desc" ? '升序' : '降序') + '排列">' + SORT_ICON + '</button>' : '';
      return '<th' + (field.key === "start" ? ' aria-sort="' + (state.sort === "desc" ? 'descending' : 'ascending') + '"' : '') + '><div class="table-header-cell"><span>' + esc(field.label) + '</span><div class="table-header-actions">' + '<button type="button" class="table-header-button' + (active ? ' is-active' : '') + '" data-pb-filter-open="' + field.key + '" aria-label="筛选' + esc(field.label) + '" aria-expanded="' + opened + '" aria-controls="' + state.id + '-filter-panel">' + icon + '</button>' + sort + '</div></div></th>';
    }).join("");
  }
  function table(records, state) {
    const groups = filterGroups(aggregate(records),state), pages = Math.max(1,Math.ceil(groups.length/state.size));
    state.page = Math.min(Math.max(1,state.page),pages);
    const shown = groups.slice((state.page-1)*state.size,state.page*state.size);
    const active = FILTER_FIELDS.filter(function (field) { return hasFilter(state,field); });
    const conditions = active.map(function (field) {
      const value = state.filters[field.key];
      const labels = (field.key === "action" || field.key === "risk") ? new Map(filterOptions(records,field).map(function (option) { return [option.value,option.label]; })) : null;
      const text = field.kind === "date" ? (value.from || "不限") + " 至 " + (value.to || "不限") : field.kind === "enum" ? value.map(function (item) { return labels ? labels.get(item) || item : item; }).join("、") : value;
      return '<button type="button" class="pb-filter-note" data-pb-condition="' + field.key + '" data-pb-filter-clear="' + field.key + '" aria-label="清除' + esc(field.label) + '筛选">' + esc(field.label) + '：' + esc(text) + '<span aria-hidden="true"> ×</span></button>';
    }).join("");
    const toolbar = '<div class="pb-table-toolbar"><h3>最新行为</h3><div class="pb-table-toolbar-actions"><button type="button" data-portrait-behavior-refresh aria-label="刷新行为列表" title="刷新行为列表">' + REFRESH_ICON + '刷新</button><button type="button" data-portrait-behavior-reset>重置</button><button type="button" data-portrait-behavior-filter aria-expanded="' + !!state.openFilter + '">' + FILTER_ICON + '筛选</button></div></div>' + (active.length ? '<div class="pb-active-conditions"><strong>已筛选 ' + active.length + ' 项</strong>' + conditions + '</div>' : '');
    const rows = shown.length ? shown.map(function (group,index) {
      const record = group.record, recordId = record.recordId || record.id || "未取得", description = recordDescription(record);
      return '<tr data-pb-record="' + esc(recordId) + '"' + (state.selected === group.key ? ' class="is-selected"' : '') + '><td>' + ((state.page-1)*state.size+index+1) + '</td><td><time>' + esc(displayTime(group.start)) + '</time></td><td><span class="pb-category-name">' + esc(behaviorCategory(record)) + '</span></td><td><span class="pb-description-cell" tabindex="0" title="' + esc(description) + '" aria-label="' + esc(description) + '">' + esc(description) + '</span></td><td>' + riskMarkup(record) + '</td><td><span class="pb-asset-name">' + esc(objectLabel(record,"SUB")) + '</span></td><td><span class="pb-asset-name">' + esc(objectLabel(record,"OBJ")) + '</span></td><td><button type="button" class="pb-record-id" data-portrait-behavior-detail="' + esc(group.key) + '" aria-expanded="' + (state.selected === group.key) + '">' + esc(recordId) + '</button></td><td><span class="pb-reporting-device">' + esc(REPORTING_DEVICE_NAME) + '</span></td><td><span class="pb-model-name">' + esc(behaviorName(record)) + '</span></td><td><span class="pb-action-name">' + esc(actionName(record)) + '</span></td><td><span class="pb-result ' + resultClass(record) + '">' + esc(resultText(record)) + '</span></td></tr>';
    }).join("") : '<tr><td class="pb-empty" colspan="12">当前筛选范围内无行为记录</td></tr>';
    const pager = '<nav class="pb-pagination" aria-label="行为列表分页"><span>总共 ' + groups.length + ' 条数据</span><button type="button" data-portrait-behavior-page="' + (state.page-1) + '" aria-label="上一页"' + (state.page===1?' disabled':'') + '>‹</button><span class="pb-current-page" aria-current="page">' + state.page + '</span><button type="button" data-portrait-behavior-page="' + (state.page+1) + '" aria-label="下一页"' + (state.page===pages?' disabled':'') + '>›</button><select data-portrait-behavior-size aria-label="每页条数">' + [20,50,100].map(function (size) { return '<option value="' + size + '"' + (state.size===size?' selected':'') + '>' + size + '条/页</option>'; }).join("") + '</select><label>跳至 <input type="number" min="1" max="' + pages + '" value="' + state.page + '" data-portrait-behavior-jump aria-label="跳至页码"> 页</label></nav>';
    const selected = groups.find(function (group) { return group.key === state.selected; });
    return '<section class="pb-latest">' + toolbar + filterPanel(records,state) + '<div class="pb-table-scroll"><table class="pb-table"><colgroup>' + [58,190,170,340,250,190,190,210,210,190,180,140].map(function (width) { return '<col style="width:' + width + 'px">'; }).join("") + '</colgroup><thead><tr>' + tableHeaders(state) + '</tr></thead><tbody>' + rows + '</tbody></table></div>' + pager + (selected ? details(selected) : '') + '</section>';
  }
  function markup(state) {
    const records = filteredRange(state.records,state.options);
    const custom = state.options.period === "custom" ? '<form class="pb-custom-range" data-portrait-behavior-custom><label>开始日期 <input type="date" name="start" value="' + esc(state.options.startDate || dayString(rangeOf(state.records,state.options).start)) + '"></label><label>结束日期 <input type="date" name="end" value="' + esc(state.options.endDate || dayString(rangeOf(state.records,state.options).end)) + '"></label><button type="submit">查询</button><span data-pb-date-message role="status"></span></form>' : '';
    return custom + '<div class="pb-top">' + card("行为类别",rangeControls(state)+treemap(records,state),"pb-types-card") + card("可疑行为",defense(records,state),"pb-defense-card") + card("行为趋势",trendCard(records,state),"pb-trend-card") + '</div>' + table(records,state);
  }
  function render(records, options) {
    const id = "pb-view-" + (++serial);
    const resolvedOptions = Object.assign({scope:"space",period:"week"},options || {});
    const scopedRecords = resolvedOptions.scope === "asset" && resolvedOptions.scopeId ? fromAsset(records,resolvedOptions.scopeId) : list(records);
    const state = { id:id, records:scopedRecords, options:resolvedOptions, filters:emptyFilters(), openFilter:"", filterAnchor:"", sort:"desc", page:1,size:20,selected:"" };
    views.set(id,state);
    if (views.size > 60) views.delete(views.keys().next().value);
    return '<div class="pb-view" data-pb-view="' + id + '" data-pb-scope="' + esc(state.options.scope) + '">' + markup(state) + '</div>';
  }
  function anchorSelector(state) { return state.filterAnchor==="toolbar"?"[data-portrait-behavior-filter]":'[data-pb-filter-open="'+state.filterAnchor+'"]'; }
  function closeFilter(host,state,restoreFocus) {
    const panel=host.querySelector(".pb-filter-popover"), anchor=host.querySelector(anchorSelector(state));
    if (panel) { window.TableFilterPopover?.close(panel); panel.remove(); }
    state.openFilter="";
    host.querySelectorAll("[data-pb-filter-open],[data-portrait-behavior-filter]").forEach(function (control) { control.setAttribute("aria-expanded","false"); });
    if (restoreFocus&&anchor) anchor.focus();
  }
  function rerender(host,state,focusSelector) {
    const scroller=host.querySelector(".pb-table-scroll"), left=scroller?scroller.scrollLeft:0;
    const previous=host.querySelector(".pb-filter-popover"); if (previous) window.TableFilterPopover?.close(previous);
    host.innerHTML=markup(state);
    const next=host.querySelector(".pb-table-scroll"); if (next) next.scrollLeft=left;
    const panel=host.querySelector(".pb-filter-popover"), anchor=host.querySelector(anchorSelector(state));
    if (panel&&anchor) {
      if (window.TableFilterPopover) window.TableFilterPopover.open(panel,anchor);
      else { panel.setAttribute("data-table-popover-open",""); try { panel.showPopover?.(); } catch (_) {} }
    }
    if (focusSelector) host.querySelector(focusSelector)?.focus();
  }
  function bind(root) {
    root = root || document;
    if (boundRoots.has(root)) return;
    boundRoots.add(root);
    const owner=root.ownerDocument||root;
    owner.addEventListener("pointerdown",function(event) {
      root.querySelectorAll("[data-pb-view]").forEach(function (host) {
        const state=views.get(host.dataset.pbView); if (!state||!state.openFilter) return;
        const target=event.target, panel=host.querySelector(".pb-filter-popover");
        if (panel&&panel.contains(target)) return;
        if (host.contains(target)&&target.closest?.("[data-pb-filter-open],[data-portrait-behavior-filter]")) return;
        closeFilter(host,state,false);
      });
    },true);
    root.addEventListener("click",function (event) {
      const control = event.target.closest("[data-portrait-behavior-period],[data-portrait-behavior-category],[data-portrait-behavior-reset],[data-portrait-behavior-refresh],[data-portrait-behavior-filter],[data-portrait-behavior-detail],[data-portrait-behavior-close-detail],[data-portrait-behavior-page],[data-pb-filter-open],[data-pb-filter-close],[data-pb-filter-clear],[data-pb-sort],[data-pb-filter-field],[data-pb-filter-back]");
      if (!control) return;
      const host = control.closest("[data-pb-view]"), state = host && views.get(host.dataset.pbView);
      if (!state || control.disabled) return;
      let focus = "";
      if (control.hasAttribute("data-portrait-behavior-period")) { state.options.period = control.dataset.portraitBehaviorPeriod; state.page=1; state.selected=""; state.openFilter=""; }
      if (control.hasAttribute("data-portrait-behavior-category")) { const category = control.dataset.portraitBehaviorCategory; state.filters.category = state.filters.category.length === 1 && state.filters.category[0] === category ? [] : [category]; state.page=1; state.selected=""; }
      if (control.hasAttribute("data-portrait-behavior-reset")) { state.filters=emptyFilters(); state.sort="desc"; state.page=1; state.selected=""; state.openFilter=""; }
      if (control.hasAttribute("data-portrait-behavior-filter")) { state.openFilter=state.openFilter==="menu"?"":"menu"; state.filterAnchor="toolbar"; focus=state.openFilter?"[data-pb-filter-field]":"[data-portrait-behavior-filter]"; }
      if (control.hasAttribute("data-pb-filter-open")) { state.openFilter=state.openFilter===control.dataset.pbFilterOpen?"":control.dataset.pbFilterOpen; state.filterAnchor=control.dataset.pbFilterOpen; focus=state.openFilter?".pb-filter-popover input":anchorSelector(state); }
      if (control.hasAttribute("data-pb-filter-field")) { state.openFilter=control.dataset.pbFilterField; state.filterAnchor="toolbar"; focus=".pb-filter-popover input"; }
      if (control.hasAttribute("data-pb-filter-back")) { state.openFilter="menu"; focus="[data-pb-filter-field]"; }
      if (control.hasAttribute("data-pb-filter-close")) { focus=anchorSelector(state); state.openFilter=""; }
      if (control.hasAttribute("data-pb-filter-clear")) { const field=control.dataset.pbFilterClear; state.filters[field]=emptyFilters()[field]; state.page=1; state.selected=""; state.openFilter=""; focus='[data-pb-filter-open="' + field + '"]'; }
      if (control.hasAttribute("data-pb-sort")) { state.sort=state.sort==="desc"?"asc":"desc"; state.page=1; state.selected=""; focus="[data-pb-sort]"; }
      if (control.hasAttribute("data-portrait-behavior-page")) state.page=Number(control.dataset.portraitBehaviorPage);
      if (control.hasAttribute("data-portrait-behavior-detail")) state.selected = state.selected === control.dataset.portraitBehaviorDetail ? "" : control.dataset.portraitBehaviorDetail;
      if (control.hasAttribute("data-portrait-behavior-close-detail")) state.selected="";
      rerender(host,state,focus);
      if (state.selected) host.querySelector(".pb-detail")?.scrollIntoView({block:"nearest"});
    });
    root.addEventListener("change",function(event) {
      const control=event.target, host=control.closest("[data-pb-view]"), state=host&&views.get(host.dataset.pbView);
      if (!state) return;
      if (control.hasAttribute("data-portrait-behavior-size")) { state.size=[20,50,100].includes(Number(control.value))?Number(control.value):20; state.page=1; rerender(host,state); }
      else if (control.hasAttribute("data-portrait-behavior-jump")) { state.page=Math.trunc(Number(control.value))||1; rerender(host,state); }
    });
    root.addEventListener("input",function(event) {
      const control = event.target;
      if (!control.hasAttribute("data-pb-filter-options-search")) return;
      const query = control.value.trim().toLocaleLowerCase(), panel = control.closest(".table-header-filter-panel");
      panel.querySelectorAll("[data-pb-filter-option]").forEach(function (option) { option.hidden = !option.textContent.toLocaleLowerCase().includes(query); option.style.display = option.hidden ? "none" : ""; });
    });
    root.addEventListener("keydown",function(event) {
      if (event.key === "Enter" && event.target.hasAttribute("data-portrait-behavior-jump")) { event.preventDefault(); event.target.dispatchEvent(new Event("change",{bubbles:true})); }
      if (event.key === "Escape" && event.target.closest) {
        const host=event.target.closest("[data-pb-view]"), state=host&&views.get(host.dataset.pbView);
        if (state&&state.openFilter) { event.preventDefault(); event.stopImmediatePropagation(); closeFilter(host,state,true); }
      }
    },true);
    root.addEventListener("submit",function(event) {
      const filter=event.target.closest("[data-pb-filter-form]");
      const custom=event.target.closest("[data-portrait-behavior-custom]");
      if (!filter&&!custom) return;
      event.preventDefault();
      const form=filter||custom, host=form.closest("[data-pb-view]"), state=host&&views.get(host.dataset.pbView); if (!state) return;
      if (filter) {
        const field=FILTER_FIELDS.find(function (item) { return item.key===filter.dataset.pbFilterForm; }); if (!field) return;
        if (field.kind==="date") {
          const from=filter.querySelector("[data-pb-filter-from]").value, to=filter.querySelector("[data-pb-filter-to]").value;
          if (from&&to&&timestamp(from)>timestamp(to)) { filter.querySelector("[data-pb-filter-message]").textContent="结束时间不能早于开始时间"; return; }
          state.filters[field.key]={from:from,to:to};
        } else if (field.kind==="enum") state.filters[field.key]=Array.from(filter.querySelectorAll("[data-pb-filter-value]:checked")).map(function (input) { return input.value; });
        else state.filters[field.key]=filter.querySelector("[data-pb-filter-text]").value.trim();
        state.page=1; state.selected=""; state.openFilter=""; rerender(host,state,anchorSelector(state));
        return;
      }
      const start=custom.elements.start.value, end=custom.elements.end.value;
      if (!start||!end||start>end) { custom.querySelector("[data-pb-date-message]").textContent="请选择有效的起止日期"; return; }
      state.options.startDate=start; state.options.endDate=end; state.page=1; state.selected=""; state.openFilter=""; rerender(host,state);
    });
  }

  window.PortraitBehaviors = Object.freeze({ getRecords:getRecords, fromAsset:fromAsset, summarize:summarize, render:render, renderTrend:renderTrend, bind:bind });
})();
