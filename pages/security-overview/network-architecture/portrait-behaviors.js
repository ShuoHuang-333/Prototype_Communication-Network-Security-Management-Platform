/*
 * 画像行为共用模型与视图。
 * 模型依据：系列规范第2部分7.3表151、表205，附录B、C.1/C.4、D.1。
 * 此处的 getRecords 是固定前端场景：仅把已配置拓扑连接与资产台账组成网络访问
 * 场景，绝非流量发现、真实采集或安全分析结果。不能从告警数推导行为或标签。
 * recordId 是本平台界面的内部记录键，非 CODE（CODE 仅标识行为类型）。
 * collectorName 是独立的上报设备身份；SOURCE 是原始数据来源位掩码，两者不同。
 * 列表的开始/最新时间取同一归并组 TIME 的最小/最大值；单次行为两列均取 TIME。
 * 可疑统计为本平台对 D.1 战术标签的展示口径；规范没有“可疑/越线”专用字段。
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
  const NETWORK_TYPES = { 0: "通信建立", 1: "通信发现", 2: "通信持续", 3: "通信断开", 4: "通信超时", 5: "通信阻断" };
  const MODEL_NAMES = { "0x0503": "网络访问", "0x0216": "文件访问", "0x0218": "进程启停", "0x021a": "会话登录", "0x021b": "会话退出", "0x0303": "网络接口变更", "0x0304": "网络接口启停", "0x0305": "网络路由增删", "0x0306": "访问控制策略变更", "0x0501": "空间节点新增", "0x0502": "空间节点在离线" };
  const SOURCE_NAMES = [[1,"主机监测"],[2,"交换机"],[4,"路由器"],[8,"隔离"],[16,"纵向加密"],[32,"防火墙"],[64,"监测装置"],[128,"网络安全平台"],[256,"运维网关"],[512,"资产探测"],[1024,"流量采集"],[2048,"插件"],[4096,"数据库"],[8192,"恶意代码监测"],[16384,"入侵检测"],[32768,"密码机"],[65536,"可信验证"]];
  const views = new Map();
  const boundRoots = new WeakSet();
  let serial = 0;

  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (s) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]; }); }
  function list(value) { return value instanceof Map ? Array.from(value.values()) : Array.isArray(value) ? value : []; }
  function codeOf(record) { const code = record.CODE == null ? record.code : record.CODE; return typeof code === "number" ? "0x" + code.toString(16).padStart(4, "0") : String(code || "").toLowerCase(); }
  function dateOf(value) { if (!value || value === "未取得") return null; const n = new Date(typeof value === "number" ? (value < 100000000000 ? value * 1000 : value) : String(value).replace(" ", "T")); return Number.isNaN(n.getTime()) ? null : n; }
  function timestamp(value) { const date = dateOf(value); return date ? date.getTime() : 0; }
  function pad(value) { return String(value).padStart(2, "0"); }
  function dayString(date) { return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()); }
  function displayTime(value) { const date = dateOf(value); return date ? dayString(date) + " " + pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds()) : "未取得"; }
  function endpointIp(asset) { return asset && (asset.networkInfo?.managementIp || asset.ip || asset.IP) || ""; }
  function endpoint(asset) {
    const value = {};
    const gid = asset && (asset.gid || asset.GID || asset.deviceInfo?.assetId || asset.assetId || asset.id);
    if (gid && gid !== "未取得" && gid !== "—") value.GID = String(gid);
    const ip = endpointIp(asset);
    if (ip && ip !== "未取得") value.IP = ip;
    return value;
  }
  function assetName(asset) { return asset && (asset.name || asset.label || asset.id) || "未取得"; }

  function getRecords(assets, links, site) {
    assets = list(assets).filter(function (asset) { return asset && !asset.missing && !asset.isMissing && !asset.placeholder; });
    const lookup = new Map();
    assets.forEach(function (asset) { [asset.id, asset.templateId, asset.gid, asset.GID, asset.deviceInfo?.assetId].filter(Boolean).forEach(function (key) { lookup.set(String(key), asset); }); });
    const scope = typeof site === "string" ? site : site && site.id || assets[0]?.siteId || "space";
    const records = [];
    // 三种 TYPE 都是表205的原枚举；不构造不存在的进程、文件和会话实例。
    list(links).filter(function (link) { return link && link.kind !== "monitor"; }).forEach(function (link, edgeIndex) {
      const sourceKey = link.sourceId || link.source || link.from;
      const targetKey = link.targetId || link.target || link.to;
      const source = lookup.get(String(sourceKey)), target = lookup.get(String(targetKey));
      if (!source || !target || source.id === target.id) return;
      [1, 0, 2].forEach(function (type, actionIndex) {
        const day = 16 + (edgeIndex + actionIndex * 2) % 7;
        const hour = 8 + (edgeIndex * 3 + actionIndex * 2) % 13;
        const minute = (edgeIndex * 7 + actionIndex * 11) % 60;
        const time = "2026-10-" + pad(day) + " " + pad(hour) + ":" + pad(minute) + ":00";
        const sub = endpoint(source), obj = endpoint(target);
        records.push({
          recordId: "PB-" + scope + "-" + pad(edgeIndex + 1) + "-" + (actionIndex + 1),
          CODE: "0x0503", TIME: time, SUB: sub, OBJ: obj, TYPE: type,
          RET: { ER: 0 }, SOURCE: 0x0400, EXT: {},
          subjectAssetId: source.id, objectAssetId: target.id,
          subjectName: assetName(source), objectName: assetName(target),
          collectorName: "", _frontendScenario: true,
          description: NETWORK_TYPES[type] + "成功；源 IP：" + (sub.IP || "未取得") + "；目的 IP：" + (obj.IP || "未取得") + "。"
        });
      });
    });
    return records.sort(function (a, b) { return timestamp(b.TIME) - timestamp(a.TIME); });
  }

  function includesGid(value, id) {
    if (Array.isArray(value)) return value.some(function (item) { return includesGid(item, id); });
    return !!value && typeof value === "object" && [value.GID, value.SGID, value.DGID, value.assetId, value.id].some(function (key) { return key != null && String(key) === String(id); });
  }
  function fromAsset(records, assetId) {
    const ids = typeof assetId === "object" && assetId ? [assetId.id, assetId.gid, assetId.GID, assetId.deviceInfo?.assetId].filter(Boolean).map(String) : [String(assetId)];
    return list(records).filter(function (record) { return ids.some(function (id) { return String(record.subjectAssetId) === id || String(record.objectAssetId) === id || includesGid(record.SUB || record.SUBJECT, id) || includesGid(record.OBJ || record.OBJECT, id); }); });
  }
  function labelsOf(record) { const ret = record.RET || record.RESULT; return ret && Array.isArray(ret.LBL) ? ret.LBL : null; }
  function tacticsOf(record) {
    return (labelsOf(record) || []).map(function (label) { return typeof label === "string" ? label : label && label.L; }).map(function (label) { const match = /^(T(?:0[1-9]|1[0-3]))\d{2}(?:-\d+)?$/.exec(String(label || "")); return match && match[1]; }).filter(Boolean);
  }
  function typeOf(record) {
    const code = codeOf(record), action = record.TYPE;
    if (code === "0x0503") return NETWORK_TYPES[action] || "网络访问";
    return MODEL_NAMES[code] || record.typeName || "其他行为";
  }
  function summarize(records) {
    records = list(records);
    const byHour = Array(24).fill(0), byType = new Map();
    const stages = STAGES.map(function (item) { return { key: item[0], label: item[1], count: 0 }; });
    let suspicious = 0, analyzed = 0;
    records.forEach(function (record) {
      const date = dateOf(record.TIME);
      if (date) byHour[date.getHours()]++;
      const label = typeOf(record); byType.set(label, (byType.get(label) || 0) + 1);
      if (labelsOf(record) !== null) analyzed++;
      const tactics = new Set(tacticsOf(record));
      if (tactics.size) suspicious++;
      stages.forEach(function (stage) { if (tactics.has(stage.key)) stage.count++; });
    });
    return { total: records.length, suspicious: suspicious, crossline: 0, analyzed: analyzed, unanalysed: records.length - analyzed, byHour: byHour, byType: Array.from(byType, function (entry) { return { label: entry[0], count: entry[1] }; }).sort(function (a, b) { return b.count - a.count; }), defenseStages: stages };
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
  function filteredRange(records, options) { const range = rangeOf(records, options); return records.filter(function (record) { const time = timestamp(record.TIME); return time >= +range.start && time <= +range.end; }); }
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
    const types = summarize(records).byType;
    if (!types.length) return '<div class="pb-treemap pb-empty">当前时间范围内无行为记录</div>';
    return '<div class="pb-treemap" role="group" aria-label="按记录数量绘制的行为类型面积图">' + splitRects(types.map(function (type, index) { return Object.assign({ color: index % 6 }, type); }), { x:0,y:0,w:100,h:100 }, []).map(function (rect) {
      return '<button type="button" class="pb-tile pb-color-' + rect.color + (state.typeFilter === rect.label ? ' is-selected' : '') + '" data-portrait-behavior-type="' + esc(rect.label) + '" style="left:' + rect.x + '%;top:' + rect.y + '%;width:' + rect.w + '%;height:' + rect.h + '%" title="' + esc(rect.label) + ' ' + rect.count + ' 条"><span>' + esc(rect.label) + '</span><strong>' + rect.count + '</strong></button>';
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
    const compact = !!options.compact, series = trendSeries(list(records)), width = 600, height = compact ? 170 : 230;
    const left = 39, right = width - 12, top = 14, bottom = height - 28;
    const max = Math.max(1, Math.ceil(Math.max.apply(null, series.flat()) * 1.2));
    const x = function (i) { return left + i / 23 * (right-left); }, y = function (n) { return bottom - n / max * (bottom-top); };
    const grids = [0,.25,.5,.75,1].map(function (f) { const value = max*f; return '<line x1="' + left + '" x2="' + right + '" y1="' + y(value) + '" y2="' + y(value) + '"/><text x="' + (left-7) + '" y="' + (y(value)+4) + '" text-anchor="end">' + (Number.isInteger(value) ? value : value.toFixed(1)) + '</text>'; }).join("");
    const lines = series.map(function (values, index) { return '<polyline class="pb-line-' + index + '" points="' + values.map(function (value,i) { return x(i).toFixed(1) + ',' + y(value).toFixed(1); }).join(" ") + '"/>'; }).join("");
    const ticks = [0,4,8,12,16,20,23].map(function (hour) { return '<text x="' + x(hour) + '" y="' + (bottom+20) + '" text-anchor="middle">' + pad(hour) + ':00</text>'; }).join("");
    return '<div class="pb-trend' + (compact ? ' is-compact' : '') + '"><div class="pb-trend-legend"><span class="pb-line-0">今日趋势</span><span class="pb-line-1">昨日趋势</span><span class="pb-line-2">历史日均</span></div><svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="按发生时间统计的今日、昨日与历史日均行为趋势"><g class="pb-trend-grid">' + grids + ticks + '</g><g class="pb-trend-series">' + lines + '</g></svg></div>';
  }
  function trendCard(records, state) {
    const stats = summarize(records);
    const summary = [[state.options.scope === "asset" ? "资产行为" : "空间行为",stats.total],["可疑行为",stats.suspicious],["越线行为",stats.crossline]];
    return '<div class="pb-trend-metrics">' + summary.map(function (pair) { return '<div><strong>' + pair[1] + '</strong><span>' + pair[0] + '</span></div>'; }).join("") + '</div>' + renderTrend(records);
  }
  function resultText(record) { const ret = record.RET || record.RESULT; return ret && ret.ER != null ? ({0:"成功",1:"失败",2:"未知"}[ret.ER] || "未知") : "未取得"; }
  function sourceText(value) { return Number.isFinite(Number(value)) && Number(value) > 0 ? SOURCE_NAMES.filter(function (pair) { return (Number(value) & pair[0]) !== 0; }).map(function (pair) { return pair[1]; }).join("、") || "未取得" : "未取得"; }
  function objectLabel(record, key) {
    const given = key === "SUB" ? record.subjectName : record.objectName;
    if (given) return given;
    const obj = record[key] || record[key === "SUB" ? "SUBJECT" : "OBJECT"];
    if (!obj) return "无客体";
    const values = list(Array.isArray(obj) ? obj : [obj]);
    return values.map(function (value) { return value.NAME || value.IP || value.GID || value.DIP || value.DGID || "未取得"; }).join("、");
  }
  function recordDescription(record) { return record.description || (MODEL_NAMES[codeOf(record)] || record.typeName || "行为") + " · " + typeOf(record) + " · " + resultText(record); }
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
    return Array.from(groups.values()).sort(function (a,b) { return timestamp(b.latest) - timestamp(a.latest); });
  }
  function details(group) {
    const record = group.record, labels = labelsOf(record);
    const labelText = labels === null ? "未经标签分析" : labels.length === 0 ? "已分析，未匹配安全标签" : labels.map(function (label) { return typeof label === "string" ? label : label.L; }).join("、");
    const fields = [["CODE · 行为编码",record.CODE || record.code],["TIME · 发生时间",record.TIME],["SUB · 主体对象",record.SUB || record.SUBJECT],["OBJ · 客体对象",record.OBJ || record.OBJECT],["TYPE · 动作类型",record.TYPE],["RET · 行为结果",record.RET || record.RESULT],["SOURCE · 原始数据来源",record.SOURCE],["EXT · 扩展属性",record.EXT]];
    return '<section class="pb-detail"><header><h4>行为记录详情</h4><button type="button" data-portrait-behavior-close-detail aria-label="收起行为记录详情">收起 ×</button></header><p><span>行为类型：' + esc(MODEL_NAMES[codeOf(record)] || record.typeName || "未取得") + '</span><span>行为结果：' + esc(resultText(record)) + '</span><span>标签状态：' + esc(labelText) + '</span><span>数据来源：' + esc(sourceText(record.SOURCE)) + '</span></p><dl>' + fields.map(function (pair) { return '<div><dt>' + pair[0] + '</dt><dd><code>' + esc(pair[1] == null ? "未取得" : typeof pair[1] === "object" ? JSON.stringify(pair[1]) : pair[1]) + '</code></dd></div>'; }).join("") + '</dl></section>';
  }
  function table(records, state) {
    const filtered = state.typeFilter ? records.filter(function (record) { return typeOf(record) === state.typeFilter; }) : records;
    const groups = aggregate(filtered), pages = Math.max(1, Math.ceil(groups.length / state.size));
    state.page = Math.min(Math.max(1,state.page),pages);
    const shown = groups.slice((state.page-1)*state.size,state.page*state.size);
    const toolbar = '<div class="pb-table-toolbar"><h3>最新行为</h3><div>' + (state.typeFilter ? '<span class="pb-filter-note">' + esc(state.typeFilter) + '</span><button type="button" data-portrait-behavior-reset>查看全部</button>' : '<span>按最新时间排序</span>') + '<button type="button" data-portrait-behavior-refresh aria-label="刷新行为列表" title="刷新行为列表">↻</button></div></div>';
    const rows = shown.length ? shown.map(function (group,index) {
      const record = group.record, recordId = record.recordId || record.id || "未取得";
      return '<tr' + (state.selected === group.key ? ' class="is-selected"' : '') + '><td>' + ((state.page-1)*state.size+index+1) + '</td><td><time>' + esc(displayTime(group.start)) + '</time></td><td><time>' + esc(displayTime(group.latest)) + '</time></td><td><span class="pb-asset-name">' + esc(objectLabel(record,"SUB")) + '</span></td><td><span class="pb-asset-name">' + esc(objectLabel(record,"OBJ")) + '</span></td><td><button type="button" class="pb-record-id" data-portrait-behavior-detail="' + esc(group.key) + '" aria-expanded="' + (state.selected === group.key) + '">' + esc(recordId) + '</button></td><td>' + esc(recordDescription(record)) + '</td><td>' + esc(record.collectorName || record.reportingDeviceName || "未取得") + '</td></tr>';
    }).join("") : '<tr><td class="pb-empty" colspan="8">当前时间范围内无行为记录</td></tr>';
    const pager = '<nav class="pb-pagination" aria-label="行为列表分页"><span>总共 ' + groups.length + ' 条数据</span><button type="button" data-portrait-behavior-page="' + (state.page-1) + '" aria-label="上一页"' + (state.page===1?' disabled':'') + '>‹</button><span class="pb-current-page" aria-current="page">' + state.page + '</span><button type="button" data-portrait-behavior-page="' + (state.page+1) + '" aria-label="下一页"' + (state.page===pages?' disabled':'') + '>›</button><select data-portrait-behavior-size aria-label="每页条数">' + [20,50,100].map(function (size) { return '<option value="' + size + '"' + (state.size===size?' selected':'') + '>' + size + '条/页</option>'; }).join("") + '</select><label>跳至 <input type="number" min="1" max="' + pages + '" value="' + state.page + '" data-portrait-behavior-jump aria-label="跳至页码"> 页</label></nav>';
    const selected = groups.find(function (group) { return group.key === state.selected; });
    return '<section class="pb-latest">' + toolbar + '<div class="pb-table-scroll"><table class="pb-table"><colgroup><col style="width:58px"><col style="width:160px"><col style="width:160px"><col style="width:180px"><col style="width:180px"><col style="width:190px"><col style="width:390px"><col style="width:180px"></colgroup><thead><tr><th>序号</th><th>开始时间</th><th>最新时间</th><th>主体资产</th><th>客体资产</th><th>ID</th><th>行为说明</th><th>上报设备</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + pager + (selected ? details(selected) : '') + '</section>';
  }
  function markup(state) {
    const records = filteredRange(state.records,state.options);
    const custom = state.options.period === "custom" ? '<form class="pb-custom-range" data-portrait-behavior-custom><label>开始日期 <input type="date" name="start" value="' + esc(state.options.startDate || dayString(rangeOf(state.records,state.options).start)) + '"></label><label>结束日期 <input type="date" name="end" value="' + esc(state.options.endDate || dayString(rangeOf(state.records,state.options).end)) + '"></label><button type="submit">查询</button><span data-pb-date-message role="status"></span></form>' : '';
    return custom + '<div class="pb-top">' + card("行为类型",rangeControls(state)+treemap(records,state),"pb-types-card") + card("可疑行为",defense(records,state),"pb-defense-card") + card("行为趋势",trendCard(records,state),"pb-trend-card") + '</div>' + table(records,state);
  }
  function render(records, options) {
    const id = "pb-view-" + (++serial);
    const resolvedOptions = Object.assign({scope:"space",period:"week"},options || {});
    const scopedRecords = resolvedOptions.scope === "asset" && resolvedOptions.scopeId ? fromAsset(records,resolvedOptions.scopeId) : list(records);
    const state = { id:id, records:scopedRecords, options:resolvedOptions, typeFilter:"", page:1,size:20,selected:"" };
    views.set(id,state);
    // 只保留最近的视图状态，避免反复切换画像导致长期积累。
    if (views.size > 60) views.delete(views.keys().next().value);
    return '<div class="pb-view" data-pb-view="' + id + '" data-pb-scope="' + esc(state.options.scope) + '">' + markup(state) + '</div>';
  }
  function rerender(host,state) { host.innerHTML = markup(state); }
  function bind(root) {
    root = root || document;
    if (boundRoots.has(root)) return;
    boundRoots.add(root);
    root.addEventListener("click",function (event) {
      const control = event.target.closest("[data-portrait-behavior-period],[data-portrait-behavior-type],[data-portrait-behavior-reset],[data-portrait-behavior-refresh],[data-portrait-behavior-detail],[data-portrait-behavior-close-detail],[data-portrait-behavior-page]");
      if (!control) return;
      const host = control.closest("[data-pb-view]"), state = host && views.get(host.dataset.pbView);
      if (!state || control.disabled) return;
      if (control.hasAttribute("data-portrait-behavior-period")) { state.options.period = control.dataset.portraitBehaviorPeriod; state.page=1; state.selected=""; }
      if (control.hasAttribute("data-portrait-behavior-type")) { state.typeFilter = state.typeFilter === control.dataset.portraitBehaviorType ? "" : control.dataset.portraitBehaviorType; state.page=1; state.selected=""; }
      if (control.hasAttribute("data-portrait-behavior-reset")) { state.typeFilter=""; state.page=1; }
      if (control.hasAttribute("data-portrait-behavior-page")) state.page = Number(control.dataset.portraitBehaviorPage);
      if (control.hasAttribute("data-portrait-behavior-detail")) state.selected = state.selected === control.dataset.portraitBehaviorDetail ? "" : control.dataset.portraitBehaviorDetail;
      if (control.hasAttribute("data-portrait-behavior-close-detail")) state.selected="";
      rerender(host,state);
      if (state.selected) host.querySelector(".pb-detail")?.scrollIntoView({block:"nearest"});
    });
    root.addEventListener("change",function(event) {
      const control = event.target, host = control.closest("[data-pb-view]"), state = host && views.get(host.dataset.pbView);
      if (!state) return;
      if (control.hasAttribute("data-portrait-behavior-size")) { state.size = Number(control.value); state.page=1; rerender(host,state); }
      else if (control.hasAttribute("data-portrait-behavior-jump")) { state.page = Math.trunc(Number(control.value)) || 1; rerender(host,state); }
    });
    root.addEventListener("keydown",function(event) { if (event.key === "Enter" && event.target.hasAttribute("data-portrait-behavior-jump")) { event.preventDefault(); event.target.dispatchEvent(new Event("change",{bubbles:true})); } });
    root.addEventListener("submit",function(event) {
      const form = event.target.closest("[data-portrait-behavior-custom]"); if (!form) return;
      event.preventDefault(); const host = form.closest("[data-pb-view]"), state = host && views.get(host.dataset.pbView); if (!state) return;
      const start = form.elements.start.value, end = form.elements.end.value;
      if (!start || !end || start > end) { form.querySelector("[data-pb-date-message]").textContent = "请选择有效的起止日期"; return; }
      state.options.startDate=start; state.options.endDate=end; state.page=1; state.selected=""; rerender(host,state);
    });
  }

  window.PortraitBehaviors = Object.freeze({ getRecords:getRecords, fromAsset:fromAsset, summarize:summarize, render:render, renderTrend:renderTrend, bind:bind });
})();
