(function () {
  "use strict";
  const { inventory, escapeHtml: esc } = window.SecurityMonitoringDemo;
  const catalog = window.OperationMetricCatalog;
  const runtimeModels = window.OperationRuntimeModels;
  let records = [];
  let activeAlarmAssetIds;
  let expiryTimer;
  let assetView = "host";
  let kpiFilter = null;
  const kpiScopes = [
    { id:"all", label:inventory.region === "shanghai" ? "全市资产" : "全省资产" },
    { id:"host", label:"主机", section:"主机", view:"host" },
    { id:"network", label:"网络设备", section:"网络设备" },
    { id:"security", label:"安防设备", section:"安防设备", hideAbnormal:true },
    { id:"transmission", label:"传输网元设备", section:"传输设备", view:"gateway" }
  ];
  const connectionLabels = { online:"在线", offline:"离线", unknown:"未知" };
  const kpiStatusLabels = { ...connectionLabels, abnormal:"指标异常" };
  const sectionByView = new Map(catalog.assetViews.map(view => [view.id,view.section]));
  const listViews = new Map();
  const paging = { list:{ page:1, size:20 }, interfaces:{ page:1, size:20 } };
  let detailAssetId = null;
  let detailView = "all";
  let detailGroup = "all";
  let interfaceTableControls = null;
  const detailValueControls = window.TableColumnControls.create([{ label:"值状态", filterKind:"enum", value:item => item.unsupported ? "不支持" : item.reading?.stale ? "历史值" : item.reading || item.pendingExit ? "有当前值" : "未取得" }]);
  let detailReturnTarget = null;
  let detailReturnAttribute = "data-operation-detail";
  let inertBackground = [];
  const profileFieldCache = new WeakMap();
  const $ = selector => document.querySelector(selector);
  const unique = values => Array.from(new Set(values));
  function timeValue(value) {
    if (typeof value !== "string" || !/(Z|[+-]\d{2}:\d{2})$/.test(value)) return NaN;
    return Date.parse(value);
  }
  function timeText(value) {
    const ms = timeValue(value);
    if (!Number.isFinite(ms)) return "未取得";
    return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(ms));
  }
  function profileIds(profile) {
    if (profileFieldCache.has(profile)) return profileFieldCache.get(profile);
    const key = Object.keys(catalog.profiles).find(key => catalog.profiles[key] === profile) || "generic";
    const tables = runtimeModels.profiles[key === "terminal" ? "host" : key] || runtimeModels.profiles.generic;
    const sourceIds = tables.flatMap(table => runtimeModels.models[table].fields.map(field => detailAlias(runtimeModels.models[table],field)).filter(Boolean));
    const ids = unique([...profile.groups.flatMap(group => group.ids), ...sourceIds]);
    profileFieldCache.set(profile,ids);
    return ids;
  }
  function profileKey(record) { return Object.keys(catalog.profiles).find(key => catalog.profiles[key] === record.profile) || "generic"; }
  function sourceTables(record) { return runtimeModels.profiles[profileKey(record) === "terminal" ? "host" : profileKey(record)] || runtimeModels.profiles.generic; }
  function validValue(def, value) {
    if (value === null || value === undefined) return false;
    if (def.kind === "number") return typeof value === "number" && Number.isFinite(value) && (!def.integer || Number.isSafeInteger(value)) && (def.min === undefined || value >= def.min) && (def.max === undefined || value <= def.max);
    if (def.kind === "boolean") return typeof value === "boolean";
    if (def.kind === "enum") {
      const correctType = def.rawType.startsWith("VARCHAR") ? typeof value === "string" : def.rawType === "INT" ? typeof value === "number" && Number.isInteger(value) : typeof value === "string" || typeof value === "number";
      return correctType && Object.prototype.hasOwnProperty.call(def.values, value);
    }
    return typeof value === "string" && value.trim().length > 0 && (!def.maxLength || value.length <= def.maxLength) && (def.rawType !== "TIME" || Number.isFinite(timeValue(value)));
  }
  function getReadings(record, id) {
    const def = catalog.metrics[id];
    if (!def || !profileIds(record.profile).includes(id) || record.unsupported.has(id)) return [];
    const provided = record.input.metrics && Object.prototype.hasOwnProperty.call(record.input.metrics,id);
    const raw = provided && record.input.metrics[id];
    const entries = provided ? Array.isArray(raw) ? raw : raw ? [raw] : [] : sourceTables(record).flatMap(table => {
      const model = runtimeModels.models[table];
      const field = model && model.fields.find(field => detailAlias(model,field) === id);
      const objects = record.input.runtime && record.input.runtime[table];
      return !field || !Array.isArray(objects) ? [] : objects.filter(object => object && object.values).map(object => ({ ...object, value:object.values[field.field] }));
    });
    return entries.filter(item => item && validValue(def, item.value) && Number.isFinite(timeValue(item.collectedAt)) && (!def.objectRequired || item.objectId || item.objectName)).map(item => {
      const expiry = item.expiresAt === undefined ? null : timeValue(item.expiresAt);
      return { ...ownedObject(record,metricFamily(id),item), stale: expiry !== null && (!Number.isFinite(expiry) || expiry <= Date.now()) };
    }).filter(item => !item.ambiguousOwner);
  }
  function hasAssociatedObjects(record, group) {
    const ids = group.family ? profileIds(record.profile).filter(id => metricFamily(id) === group.family) : group.ids;
    return group.tables.some(table => Array.isArray(record.input.runtime && record.input.runtime[table]) && record.input.runtime[table].some(object => object && objectKey(object))) || ids.some(id => {
      const raw = record.input.metrics && record.input.metrics[id];
      return (Array.isArray(raw) ? raw : raw ? [raw] : []).some(object => object && objectKey(object));
    });
  }
  function onlineReading(record, includeHistory = false) {
    if (record.profile === catalog.profiles.gateway) {
      const value = getReadings(record, "nce.communication").filter(item => includeHistory || !item.stale).sort((a, b) => timeValue(b.collectedAt) - timeValue(a.collectedAt))[0];
      return value ? { ...value, value: String(value.value) === "0" ? true : String(value.value) === "1" ? false : null, nce: true } : null;
    }
    const objects = record.input.runtime && record.input.runtime[104];
    const object = Array.isArray(objects) ? objects.find(object => object && object.values) : null;
    const raw = Object.prototype.hasOwnProperty.call(record.input,"online") ? record.input.online : object && { value:object.values.ONLINE_STATUS, collectedAt:object.collectedAt, expiresAt:object.expiresAt };
    if (!raw || typeof raw.value !== "boolean" || !Number.isFinite(timeValue(raw.collectedAt))) return null;
    const stale = raw.expiresAt !== undefined && (!Number.isFinite(timeValue(raw.expiresAt)) || timeValue(raw.expiresAt) <= Date.now());
    return stale && !includeHistory ? null : { ...raw, stale };
  }
  function connectionState(record) {
    const reading = onlineReading(record);
    return reading && reading.value === true ? "online" : reading && reading.value === false ? "offline" : "unknown";
  }
  function hasReportedIssue(record) {
    return reportedIssues(record).length > 0;
  }
  function reportedIssues(record) {
    const flags = ["asset.hardware", "asset.software", "asset.network", "asset.application", "bastion.multiLogin"];
    const labels = flags.filter(id => getReadings(record,id).some(item => !item.stale && item.value === true)).map(id => catalog.metrics[id].label);
    if (getReadings(record,"app.status").some(item => !item.stale && item.value === 2) || getReadings(record,"app.exception").some(item => !item.stale && item.value !== 0)) labels.push("应用异常");
    return unique(labels);
  }
  function alarmStatus(record) {
    activeAlarmAssetIds ??= new Set(window.PlatformProvinceAlarms.list()
      .filter(alarm => alarm.status !== "处置完成")
      .flatMap(alarm => alarm.assetIds));
    return activeAlarmAssetIds.has(record.asset.id) ? "有告警" : "无告警";
  }
  function nmsSyncStatus(record) {
    return record.input.nmsSynced === true ? "已同步" : "未同步";
  }
  function recordReadings(record) {
    const readings = profileIds(record.profile).flatMap(id => getReadings(record,id));
    sourceTables(record).forEach(table => {
      const model = runtimeModels.models[table];
      const fields = model.fields.filter(field => catalog.isRuntimeField(field) && !detailAlias(model,field) && field.field !== "ONLINE_STATUS");
      const objects = record.input.runtime && record.input.runtime[table];
      if (!Array.isArray(objects)) return;
      objects.forEach(object => {
        if (!object?.values || !Number.isFinite(timeValue(object.collectedAt))) return;
        if (!fields.some(field => validValue(field,object.values[field.field]))) return;
        const expiry = object.expiresAt === undefined ? null : timeValue(object.expiresAt);
        readings.push({ collectedAt:object.collectedAt, stale:expiry !== null && (!Number.isFinite(expiry) || expiry <= Date.now()) });
      });
    });
    const online = onlineReading(record,true);
    if (online) readings.push(online);
    return readings;
  }
  function latestTime(record) {
    const times = recordReadings(record).map(item => item.collectedAt);
    return times.sort((a, b) => timeValue(b) - timeValue(a))[0];
  }
  function shortName(asset) {
    const prefix = asset.site + " · ";
    return asset.name.startsWith(prefix) ? asset.name.slice(prefix.length) : asset.name;
  }
  function makeRecord(asset) {
    const snapshot = window.OperationRuntimeSnapshot;
    const raw = snapshot && snapshot.records && snapshot.records[asset.id];
    const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return { asset, input, unsupported: new Set(Array.isArray(input.unsupported) ? input.unsupported : []), profile: catalog.profileFor(asset.type, input) };
  }
  function valueText(def, item) {
    if (def.kind === "boolean") return item.value ? "异常" : "未见异常";
    if (def.errorCode) {
      if (item.value === 0) return "未见异常";
      if (def.field === "APP_ERR" || def.field === "APP_RUNNING_STATUS.APP_ERR") {
        const labels = [[1,"备机心跳丢失"],[2,"备机异常"],[4,"其他异常"]].filter(([flag]) => Math.floor(item.value / flag) % 2 === 1).map(([,label]) => label);
        if (item.value <= 7 && labels.length) return labels.join("、");
      }
      return "异常编码 · 0x" + item.value.toString(16).toUpperCase().padStart(2,"0");
    }
    if (def.kind === "enum") {
      const model = runtimeModels.models[Number(def.id.split(".")[0])];
      const alias = model && detailAlias(model,def);
      return (catalog.metrics[alias] || catalog.metrics[def.id] || def).values[item.value];
    }
    if (def.kind === "text") return def.rawType === "TIME" ? timeText(item.value) : item.value;
    const unit = def.unit || (typeof item.unit === "string" ? item.unit : "");
    return new Intl.NumberFormat("zh-CN", def.unit === "%" ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 15 }).format(item.value) + (unit ? " " + unit : "");
  }
  function valueClass(def, item) {
    if (item.stale) return "is-history";
    if (def.kind === "boolean" && item.value) return "is-error";
    if (def.id === "app.status" && ["2","3"].includes(String(item.value))) return "is-error";
    if (def.id === "interface.link" && item.value === 3) return "is-error";
    if (def.errorCode && item.value !== 0) return "is-error";
    return "";
  }
  const matrixLabels = {
    "hardware.cpu": "CPU使用率", "hardware.memory": "物理内存使用率", "hardware.disk": "磁盘使用率",
    "app.status": "运行状态", "app.primary": "主备", "app.runtime": "运行时长",
    "app.cpu": "CPU使用率", "app.memory": "内存使用率", "tunnel.status": "协商状态",
    "traffic.plain": "明文数据量", "traffic.cipher": "密文数据量",
    "tunnel.hmac": "换钥 / HMAC", "nce.cardCpu": "CPU", "nce.cardMemory": "内存"
  };
  const familyLabels = { hardware:"主板", system:"系统", interface:"接口", application:"应用", tunnel:"隧道", user:"用户", link:"链路", board:"单板", vrrp:"VRRP组" };
  const familyTables = { tunnel:[72], user:[89], vrrp:[49] };
  function metricFamily(id) {
    const prefix = id.split(".")[0];
    return ["app","traffic"].includes(prefix) ? "application" : prefix === "switch" ? "interface" : prefix === "bastion" ? "user" : prefix === "monitoring" ? id === "monitoring.registration" ? "link" : "application" : prefix === "nce" ? id.includes("card") ? "board" : ["nce.communication","nce.admin"].includes(id) ? "asset" : "port" : prefix;
  }
  function ownedObject(record, family, object) {
    if (!familyTables[family]) return { ...object };
    const parentOf = candidate => candidate.parentId || (family === "vrrp" ? candidate.interfaceId || candidate.values && candidate.values.INTERFACE_ID : candidate.appId || candidate.values && candidate.values.APP_ID) || "";
    let parentId = parentOf(object);
    const candidates = familyTables[family].flatMap(table => Array.isArray(record.input.runtime && record.input.runtime[table]) ? record.input.runtime[table] : []);
    profileIds(record.profile).filter(id => metricFamily(id) === family).forEach(id => {
      const raw = record.input.metrics && record.input.metrics[id];
      candidates.push(...(Array.isArray(raw) ? raw : raw ? [raw] : []));
    });
    const parents = unique(candidates.filter(candidate => candidate && candidate.objectId === object.objectId).map(parentOf).filter(Boolean));
    if (!parentId && parents.length === 1) parentId = parents[0];
    return { ...object, parentId, ambiguousOwner:!parentId && parents.length > 1, showParent:parents.length > 1 };
  }
  const systemNames = { "00":"单主板系统", "11":"内网侧系统（11）", "12":"外网侧系统（12）", "21":"内网侧系统（21）", "22":"外网侧系统（22）", "23":"中间侧系统（23）" };
  function objectKey(object) {
    const key = object && object.objectId ? "id:" + object.objectId : object && object.objectName ? "name:" + object.objectName : null;
    return key && object.parentId ? key + "|parent:" + object.parentId : key;
  }
  function objectLabel(group, object) {
    if (group.family === "system") return systemNames[object.objectId] || object.objectName || "系统 " + object.objectId;
    const label = object.objectName || (familyLabels[group.family] || "对象") + " " + object.objectId;
    return object.showParent ? object.parentId + " / " + label : label;
  }
  function matrixObjects(record, group) {
    if (group.family === "asset") return { objects:[{ key:"asset", objectId:"", objectName:"" }], showObjects:false };
    const objects = new Map();
    const add = raw => {
      if (!raw || typeof raw !== "object") return;
      const object = ownedObject(record,group.family,raw);
      if (object.ambiguousOwner) return;
      const key = objectKey(object);
      if (!key) return;
      const previous = objects.get(key);
      if (!previous) objects.set(key, { key, objectId:object.objectId || "", objectName:object.objectName || "", parentId:object.parentId, showParent:object.showParent });
      else if (!previous.objectName && object.objectName) previous.objectName = object.objectName;
    };
    // Retain known objects even when every selected reading is missing or expired.
    group.tables.forEach(table => {
      const raw = record.input.runtime && record.input.runtime[table];
      if (Array.isArray(raw)) raw.forEach(add);
    });
    profileIds(record.profile).filter(id => metricFamily(id) === group.family).forEach(id => {
      const raw = record.input.metrics && record.input.metrics[id];
      (Array.isArray(raw) ? raw : raw ? [raw] : []).forEach(add);
    });
    const values = Array.from(objects.values());
    const isSingleDefault = values.length === 1 && values[0].objectId === "00";
    const showObjects = Boolean(group.showSingleObject || values.length > 1 || values.length === 1 && ["hardware","system"].includes(group.family) && !isSingleDefault);
    return { objects:values.length ? values : [{ key:"missing", objectId:"", objectName:"" }], showObjects };
  }
  function metricCell(record, id, values, commonHistory) {
    if (record.unsupported.has(id)) return '<span class="operation-missing">不支持</span>';
    if (!values.length) return '<span class="operation-missing">未取得</span>';
    const def = catalog.metrics[id];
    return values.map(item => '<div class="operation-reading-value"><strong class="' + valueClass(def, item) + '">' + esc(valueText(def, item)) + '</strong>' + (item.stale && !commonHistory ? '<small class="is-history">历史值 · ' + esc(timeText(item.collectedAt)) + '</small>' : '') + '</div>').join("");
  }
  function matrixReadings(record, group, id) {
    const values = getReadings(record,id);
    const known = new Set(values.map(objectKey));
    // Use the dialog's lookup rules for additional objects; explicit invalid values stay missing.
    group.tables.forEach(table => {
      const model = runtimeModels.models[table];
      const field = model && model.fields.find(field => detailAlias(model,field) === id);
      const raw = record.input.runtime && record.input.runtime[table];
      if (!field || !Array.isArray(raw)) return;
      raw.filter(object => object && object.values && typeof object.values === "object").forEach(object => {
        if (known.has(objectKey(ownedObject(record,metricFamily(id),object)))) return;
        const reading = runtimeReading(record,model,field,object);
        if (reading && !known.has(objectKey(reading))) { values.push(reading); known.add(objectKey(reading)); }
      });
    });
    return values;
  }
  function displayIds(group) {
    // Pair receive/send quality vertically; retain exactly the catalog's selected fields.
    const orders = [
      ["interface.link","switch.rxLoss","switch.rxErrorRate","interface.speed","switch.txLoss","switch.txErrorRate"],
      ["interface.link","interface.rxDrops","interface.rxErrors","interface.speed","interface.txDrops","interface.txErrors"],
      ["app.status","app.cpu","app.memory","app.exception","app.runtime"],
      ["tunnel.status","tunnel.encryptErrors","tunnel.decryptErrors","tunnel.hmac","tunnel.lastOpen"]
    ];
    return orders.find(ids => ids.length === group.ids.length && ids.every(id => group.ids.includes(id))) || group.ids;
  }
  function renderMatrix(record, group) {
    const { objects, showObjects } = matrixObjects(record,group);
    const ids = displayIds(group);
    const statusList = group.family === "application" && ids.length === 1 && ids[0] === "app.status";
    const readings = new Map(ids.map(id => [id,matrixReadings(record,group,id)]));
    return '<div class="operation-matrix' + (statusList ? ' is-status-list' : '') + '" data-object-family="' + esc(group.family) + '" role="group" aria-label="' + esc(group.title) + '" style="--operation-metric-columns:' + (group.family === "asset" && ids.length === 4 ? 4 : 3) + '">' + (statusList ? '<span class="operation-group-label">' + esc(group.title) + '</span><div class="operation-status-items">' : '') + objects.map(object => {
      const cells = ids.map(id => readings.get(id).filter(item => !catalog.metrics[id].objectRequired || objectKey(item) === object.key));
      const values = cells.flat();
      const commonHistory = values.length && values.every(item => item.stale && timeValue(item.collectedAt) === timeValue(values[0].collectedAt)) ? values[0].collectedAt : null;
      const label = showObjects && object.key !== "missing" ? objectLabel(group,object) : group.title;
      return '<div class="operation-matrix-row" data-operation-object="' + esc(object.objectId || object.objectName) + '"' + (object.parentId ? ' data-operation-parent="' + esc(object.parentId) + '"' : '') + '><span class="operation-object-label">' + esc(label) + '</span><div class="operation-matrix-values">' + ids.map((id,index) => {
        const def = catalog.metrics[id];
        return '<div class="operation-metric-pair" title="' + esc(def.label + " · " + def.source + " · " + def.field) + '">' + (!statusList ? '<span class="operation-metric-label">' + esc(matrixLabels[id] || def.label) + '</span>' : '') + '<div class="operation-matrix-cell' + (def.kind === "number" ? ' is-number' : '') + '" data-operation-metric="' + esc(id) + '" aria-label="' + esc(def.label) + '">' + metricCell(record,id,cells[index],commonHistory) + '</div></div>';
      }).join("") + '</div>' + (commonHistory ? '<div class="operation-row-history is-history">历史值 · ' + esc(timeText(commonHistory)) + '</div>' : '') + '</div>';
    }).join("") + (statusList ? '</div>' : '') + '</div>';
  }
  function visibleSections(record, view) { return view.sections.filter(group => !group.optional || hasAssociatedObjects(record,group)); }
  const interfaceMetricIds = ["interface.link","interface.speed","switch.rxLoss","switch.txLoss","switch.rxErrorRate","switch.txErrorRate","interface.rxBytes","interface.txBytes","interface.rxDrops","interface.txDrops","interface.rxErrors","interface.txErrors"];
  function interfaceIds(record) { return interfaceMetricIds.filter(id => record.profile === catalog.profiles.switch || !id.startsWith("switch.")); }
  function interfaceRows(record) {
    const ids = interfaceIds(record);
    const group = { ...(record.profile === catalog.profiles.switch ? catalog.views.switch : catalog.views.router).sections[0], ids };
    const readings = new Map(ids.map(id => [id,matrixReadings(record,group,id)]));
    return matrixObjects(record,group).objects.filter(object => object.key !== "missing").map(object => {
      const cells = new Map(ids.map(id => [id,readings.get(id).filter(item => objectKey(item) === object.key)]));
      const link = cells.get("interface.link").filter(item => !item.stale).sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt))[0];
      const state = link ? link.value === 2 ? "up" : link.value === 3 ? "down" : "unknown" : "missing";
      return { ...object, cells, state };
    }).sort((a,b) => String(a.objectName || a.objectId).localeCompare(String(b.objectName || b.objectId),"zh-CN",{ numeric:true }));
  }
  function renderInterfaceOverview(record) {
    const rows = interfaceRows(record);
    const counts = { total:rows.length, up:0, down:0, unknown:0, missing:0 };
    rows.forEach(row => { counts[row.state]++; });
    const labels = { total:"已关联接口", up:"UP", down:"DOWN", unknown:"未知", missing:"暂无当前状态" };
    return '<div class="operation-focus"><section class="operation-focus-section" data-operation-section="接口概览"><div class="operation-matrix"><div class="operation-matrix-row"><span class="operation-object-label">接口概览</span><div class="operation-matrix-values" style="--operation-metric-columns:3">' + Object.keys(labels).map(key => '<div class="operation-metric-pair"><span class="operation-metric-label">' + labels[key] + '</span><strong class="operation-interface-count' + (key === "down" && counts.down ? ' is-error' : '') + '" data-operation-interface-summary="' + key + '">' + counts[key] + ' 个</strong></div>').join("") + '<div class="operation-interface-action"><button type="button" data-operation-interfaces="' + esc(record.asset.id) + '" aria-label="查看' + esc(shortName(record.asset)) + '的全部接口运行信息">全部接口（' + rows.length + '）</button></div></div></div></div></section></div>';
  }
  function metricSummary(record, id, showLabel = true) {
    const def = catalog.metrics[id];
    const values = getReadings(record,id);
    const family = metricFamily(id);
    const tables = sourceTables(record).filter(table => runtimeModels.models[table].fields.some(field => detailAlias(runtimeModels.models[table],field) === id));
    const group = { family, tables, ids:[id] };
    const objects = matrixObjects(record,group).objects.filter(object => object.key !== "missing");
    let body;
    if (def.objectRequired && objects.length > 1) {
      const current = new Set(values.filter(item => !item.stale).map(objectKey)).size;
      const history = new Set(values.filter(item => item.stale).map(objectKey)).size;
      const section = ["hardware","system","tunnel"].includes(family) ? family : "all";
      body = record.unsupported.has(id) ? '<span class="operation-missing">不支持</span>' : summaryLink(record,objects.length + ' 个' + (familyLabels[family] || '对象'),section) + '<small>当前有值 ' + current + (history ? ' · 历史 ' + history : '') + '</small>';
    } else {
      const latest = [...values].sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt)).slice(0,1);
      body = metricCell(record,id,latest,false);
      if (def.unit === "%" && latest.length && !latest[0].stale) body += '<span class="operation-resource-track" aria-hidden="true"><i style="width:' + latest[0].value + '%"></i></span>';
      if (def.objectRequired && objects.length === 1 && ["hardware","system"].includes(family) && objects[0].objectId !== "00") body += '<small class="operation-summary-owner">' + esc(objectLabel(group,objects[0])) + '</small>';
    }
    return '<div class="operation-summary-metric" data-operation-metric="' + esc(id) + '">' + (showLabel ? '<span>' + esc(matrixLabels[id] || def.label) + '</span>' : '') + '<div>' + body + '</div></div>';
  }
  function objectStates(record, family, ids, tables) {
    const group = { family, ids, tables };
    const objects = matrixObjects(record,group).objects.filter(object => object.key !== "missing");
    return objects.map(object => ({ ...object, values:Object.fromEntries(ids.map(id => [id, matrixReadings(record,group,id).filter(item => objectKey(item) === object.key && !item.stale).sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt))[0]])) }));
  }
  function summaryLink(record, label, group, interfaces = false) {
    return '<button type="button" class="operation-summary-link" ' + (interfaces ? 'data-operation-interfaces' : 'data-operation-detail') + '="' + esc(record.asset.id) + '"' + (group ? ' data-operation-open-group="' + esc(group) + '"' : '') + '>' + esc(label) + '</button>';
  }
  function renderSummaryColumn(record, column, showLabels = true) {
    if (column.ids) return column.ids.map(id => metricSummary(record,id,showLabels || column.ids.length > 1)).join("");
    const tag = (label,value,tone = "") => '<span class="operation-summary-stat ' + tone + '">' + label + ' <strong>' + value + '</strong></span>';
    if (column.summary.startsWith("interface")) {
      const rows = interfaceRows(record);
      if (!rows.length) return '<span class="operation-missing">暂无接口数据</span>';
      const count = state => rows.filter(row => row.state === state).length;
      if (column.summary === "interfaceTotal") return '<strong>' + rows.length + ' 个</strong>';
      if (column.summary === "interfaceAction") return summaryLink(record,'全部接口（' + rows.length + '）','',true);
      return '<div class="operation-summary-stats">' + tag('UP',count('up')) + tag('DOWN',count('down'),count('down') ? 'is-error' : '') + tag('未知',count('unknown')) + tag('暂无当前状态',count('missing')) + '</div>';
    }
    if (column.summary === "applications") {
      const rows = objectStates(record,"application",["app.status"],[51]);
      if (!rows.length) return '<span class="operation-missing">暂无应用数据</span>';
      const count = value => rows.filter(row => row.values["app.status"] && row.values["app.status"].value === value).length;
      return '<div class="operation-summary-stats">' + tag('已关联',rows.length + ' 个') + tag('正常',count(1)) + tag('异常',count(2),count(2) ? 'is-error' : '') + tag('离线',count(3),count(3) ? 'is-error' : '') + tag('暂无当前状态',rows.filter(row => !row.values["app.status"]).length) + '</div>';
    }
    const ids = column.summary === "tunnels" ? ["tunnel.status"] : [column.metricId];
    const rows = objectStates(record,"tunnel",ids,[72]);
    if (!rows.length) return '<span class="operation-missing">暂无隧道数据</span>';
    if (column.summary === "tunnels") {
      const current = rows.filter(row => row.values["tunnel.status"]);
      const completed = current.filter(row => row.values["tunnel.status"].value === 3).length;
      return '<div class="operation-summary-stats">' + tag('已关联',rows.length + ' 条') + tag('协商完成',completed) + tag('协商未完成',current.length-completed) + tag('暂无当前状态',rows.length-current.length) + '</div>' + summaryLink(record,'全部隧道','tunnel');
    }
    return '<div class="operation-summary-stats">' + ids.map(id => {
      const current = rows.filter(row => row.values[id]);
      const affected = current.filter(row => row.values[id].value > 0).length;
      return tag(id === 'tunnel.encryptErrors' ? '有加密错误记录' : '有解密错误记录',current.length ? affected + ' 条' : '暂无当前计数') + '<small>当前计数有值 ' + current.length + ' / ' + rows.length + ' 条</small>';
    }).join('') + '</div>';
  }
  function pageSlice(items, key) {
    const state = paging[key];
    state.total = items.length;
    state.pages = Math.max(1,Math.ceil(items.length / state.size));
    state.page = Math.max(1,Math.min(state.page,state.pages));
    return items.slice((state.page-1)*state.size,state.page*state.size);
  }
  function renderPagination(key) {
    const state = paging[key];
    return '<nav class="operation-pagination" data-operation-pagination="' + key + '" aria-label="' + (key === 'list' ? '资产' : '接口') + '分页"><span>总共 ' + state.total + ' 条数据</span><button type="button" data-page-step="-1" aria-label="上一页"' + (state.page===1 ? ' disabled' : '') + '>‹</button><span class="operation-current-page" aria-current="page">' + state.page + '</span><button type="button" data-page-step="1" aria-label="下一页"' + (state.page===state.pages ? ' disabled' : '') + '>›</button><select data-page-size aria-label="条数/页">' + [20,50,100].map(size => '<option value="' + size + '"' + (state.size===size ? ' selected' : '') + '>' + size + '条/页</option>').join('') + '</select><label>跳至 <input type="number" data-page-jump min="1" max="' + state.pages + '" value="' + state.page + '" aria-label="跳至页码"> 页</label></nav>';
  }
  function listTime(record) {
    return displayTime(latestTime(record));
  }
  function displayTime(at) {
    if (!Number.isFinite(timeValue(at))) return "未取得";
    const parts = timeText(at).split(" ");
    return '<time datetime="' + esc(at) + '"><span>' + esc(parts[0]) + '</span><span>' + esc(parts.slice(1).join(" ")) + '</span></time>';
  }

  function connectionBadge(record) {
    const state = connectionState(record);
    return '<span class="operation-status is-' + state + '">' + connectionLabels[state] + '</span>';
  }
  function recordsForKpi(scope) {
    return scope.section ? records.filter(record => sectionByView.get(recordViewId(record)) === scope.section) : records;
  }
  function kpiStatus(record) {
    const connection = connectionState(record);
    return connection === "online" && hasReportedIssue(record) ? "abnormal" : connection;
  }
  function syncKpiSelection() {
    document.querySelectorAll("[data-operation-kpi-status]").forEach(button => {
      const selected = kpiFilter?.scope.id === button.dataset.operationKpiScope && kpiFilter.status === button.dataset.operationKpiStatus;
      button.setAttribute("aria-pressed",String(selected));
    });
  }
  function renderKpis() {
    const percentage = new Intl.NumberFormat("zh-CN", { style:"percent", maximumFractionDigits:1 });
    const container = $("[data-operation-kpis]");
    const focused = container.contains(document.activeElement) ? document.activeElement.dataset : null;
    container.innerHTML = kpiScopes.map(scope => {
      const items = recordsForKpi(scope);
      const total = items.length;
      const counts = { online:0, abnormal:0, offline:0, unknown:0 };
      items.forEach(record => { counts[scope.hideAbnormal ? connectionState(record) : kpiStatus(record)]++; });
      const online = counts.online + counts.abnormal;
      const rate = total ? percentage.format(online / total) : "—";
      const segments = ["online","abnormal","offline"].filter(status => counts[status]).map(status =>
        `<span class="is-${status}" style="width:${counts[status] / total * 100}%"></span>`).join("");
      const statuses = ["online","offline"];
      if (!scope.hideAbnormal) statuses.push("abnormal");
      if (counts.unknown || (kpiFilter?.scope === scope && kpiFilter.status === "unknown")) statuses.push("unknown");
      const buttons = statuses.map(status => {
        const label = kpiStatusLabels[status];
        const count = status === "online" ? online : counts[status];
        return `<button type="button" class="monitor-kpi__status is-${status}${count ? " has-assets" : ""}" data-operation-kpi-scope="${scope.id}" data-operation-kpi-status="${status}" aria-label="${esc(scope.label + " · " + label + " " + count + " 台")}" aria-controls="operation-list"><span>${label}</span> <strong>${count}</strong></button>`;
      }).join('<span aria-hidden="true">·</span>');
      return `<article class="monitor-kpi${scope.id === "all" ? " monitor-kpi--total" : ""}">
        <div class="monitor-kpi__heading"><span class="monitor-kpi__label">${esc(scope.label)}</span><span class="monitor-kpi__rate">在线率<strong>${rate}</strong></span></div>
        <strong class="monitor-kpi__value">${total} 台</strong>
        <div class="monitor-kpi__track" aria-hidden="true">${segments}</div>
        <div class="monitor-kpi__statuses">${buttons}</div>
      </article>`;
    }).join("");
    syncKpiSelection();
    if (focused) $(`[data-operation-kpi-scope="${focused.operationKpiScope}"][data-operation-kpi-status="${focused.operationKpiStatus}"]`)?.focus({preventScroll:true});
  }
  function recordViewId(record) {
    return catalog.assetViewFor(record.asset.type,record.input);
  }
  function viewRecords(id = assetView) {
    return records.filter(record => recordViewId(record) === id);
  }
  function currentAssetView() {
    if (!kpiFilter) return assetView;
    const { scope } = kpiFilter;
    return scope.view && recordsForKpi(scope).every(record => recordViewId(record) === scope.view) ? scope.view : null;
  }
  function renderAssetViews() {
    const selected = currentAssetView();
    const views = catalog.assetViews.filter(view => !view.optional || viewRecords(view.id).length || selected === view.id);
    let section = "";
    $("[data-operation-asset-nav]").innerHTML = views.map(view => {
      const heading = view.section && section !== view.section ? '<h4>' + esc(view.section) + '</h4>' : '';
      section = view.section;
      return heading + '<button type="button" data-operation-view="' + view.id + '" aria-pressed="' + (selected === view.id) + '"><span>' + esc(view.title) + '</span><strong>' + viewRecords(view.id).length + '</strong></button>';
    }).join("");
  }
  function columnsForView(id) {
    if (!id || id === "other") return null;
    const scope = viewRecords(id);
    if (id === "gateway") return scope.some(record => record.profile === catalog.profiles.gateway) ? catalog.tableColumns.gateway : null;
    if (id === "bastion") return scope.some(record => record.profile === catalog.profiles.bastion) ? catalog.tableColumns.bastion : null;
    if (id === "monitoring") return scope.some(record => record.profile === catalog.profiles.monitoring) ? catalog.tableColumns.monitoring : null;
    if (id === "collector") return scope.some(record => record.profile === catalog.profiles.collector) ? catalog.tableColumns.collector : null;
    return catalog.tableColumns[id === "ips" ? "ids" : id];
  }
  function singleMetricReading(record, id) {
    const family = metricFamily(id);
    const tables = sourceTables(record).filter(table => runtimeModels.models[table].fields.some(field => detailAlias(runtimeModels.models[table],field) === id));
    const objects = matrixObjects(record,{ family, tables, ids:[id] }).objects.filter(object => object.key !== "missing");
    if (catalog.metrics[id].objectRequired && objects.length > 1) return null;
    return getReadings(record,id).sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt))[0] || null;
  }
  function metricColumn(column) {
    const id = column.ids && column.ids.length === 1 ? column.ids[0] : null;
    const def = catalog.metrics[id];
    const reading = record => singleMetricReading(record,id);
    const value = record => { const item = reading(record); return item && !item.stale ? valueText(def,item) : null; };
    const base = { label:column.title, filterKind:false, runtimeColumn:column };
    if (def && def.kind === "number" && !def.errorCode) return { ...base, kind:"number", sortable:true, sortValue:record => { const item = reading(record); return item && !item.stale ? item.value : null; } };
    if (def && ["enum","boolean"].includes(def.kind)) return { ...base, filterKind:"enum", value, enumValues:record => metricEnumValues(record,id) };
    if (column.summary === "interfaceTotal") return { ...base, kind:"number", sortable:true, value:record => interfaceRows(record).length };
    return base;
  }
  function metricEnumValues(record,id) {
    if (record.unsupported.has(id)) return ["不支持"];
    const def = catalog.metrics[id];
    const values = getReadings(record,id).sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt));
    if (!def.objectRequired) return [values[0] && !values[0].stale ? valueText(def,values[0]) : "未取得"];
    const family = metricFamily(id);
    const tables = sourceTables(record).filter(table => runtimeModels.models[table].fields.some(field => detailAlias(runtimeModels.models[table],field) === id));
    const objects = matrixObjects(record,{ family, tables, ids:[id] }).objects;
    return unique(objects.map(object => { const item = values.find(item => objectKey(item) === object.key); return item && !item.stale ? valueText(def,item) : "未取得"; }));
  }
  function listState() {
    const key = kpiFilter ? "kpi:" + kpiFilter.scope.id : assetView;
    const metrics = columnsForView(currentAssetView());
    const signature = JSON.stringify(metrics);
    let state = listViews.get(key);
    if (state && state.signature === signature) return state;
    state?.controls.close(false);
    const columns = [
      { key:"asset", label:"资产名称", filterKind:"text", value:record => record.asset.name, searchValue:record => [record.asset.name,record.asset.id,record.asset.ip,record.asset.ipAddress].filter(Boolean).join(" ") },
      { key:"type", label:"资产类型", filterKind:"enum", value:record => record.asset.type },
      { key:"region", label:"所属区域", filterKind:"enum", value:record => record.asset.site },
      { key:"connection", label:"在线状态", filterKind:"enum", value:record => connectionLabels[connectionState(record)] },
      ...(metrics ? metrics.map(metricColumn) : [
        { key:"alarm", label:"告警状态", filterKind:"enum", value:alarmStatus },
        { key:"sync", label:"网管同步状态", filterKind:"enum", value:nmsSyncStatus }
      ]),
      { key:"time", label:"最近数据时间", filterKind:"date", sortable:true, value:record => timeText(latestTime(record)).replaceAll("/","-"), sortValue:record => latestTime(record) },
      { key:"action", label:"操作", controls:false }
    ];
    state = { signature, columns, controls:window.TableColumnControls.create(columns), page:1, size:paging.list.size, scrollTop:0, scrollLeft:0 };
    listViews.set(key,state);
    return state;
  }
  function renderConditions(state) {
    const conditions = state.controls.conditions();
    const total = conditions.length + Number(Boolean(kpiFilter));
    const kpiLabel = kpiFilter ? kpiFilter.scope.label + " · " + kpiStatusLabels[kpiFilter.status] : "";
    const kpiChip = kpiFilter ? `<button type="button" data-operation-clear-kpi aria-label="清除${esc(kpiLabel)}筛选"><span>${esc(kpiLabel)}</span><span aria-hidden="true">×</span></button>` : "";
    const container = $("[data-operation-conditions]");
    container.hidden = !total;
    container.innerHTML = kpiChip + conditions.map(condition => '<button type="button" data-operation-clear-condition="' + condition.index + '"><span>' + esc(condition.label + " · " + condition.text) + '</span><span aria-hidden="true">×</span></button>').join("");
    $("[data-operation-filter-count]").textContent = total ? total + " 项查询条件" : "";
    $(".operation-list-card").classList.toggle("has-conditions",Boolean(total));
  }
  function renderRows() {
    const wrap = $("[data-operation-scroll]");
    const scrollTop = wrap.scrollTop, scrollLeft = wrap.scrollLeft;
    const state = listState();
    paging.list = state;
    const scope = kpiFilter ? recordsForKpi(kpiFilter.scope) : viewRecords();
    const matching = kpiFilter ? scope.filter(record => {
      const status = kpiFilter.status === "abnormal" ? kpiStatus(record) : connectionState(record);
      return status === kpiFilter.status;
    }) : scope;
    const visible = state.controls.apply(matching);
    const shown = pageSlice(visible,"list");
    const title = kpiFilter ? kpiFilter.scope.label : catalog.assetViews.find(view => view.id === assetView).title;
    $("#operation-list-title").textContent = title;
    $("[data-operation-count]").textContent = "符合条件 " + visible.length + " / " + scope.length + " 台";
    const rows = shown.map(record => {
      const issues = metricsInView(state) ? reportedIssues(record) : [];
      const ip = record.asset.ip || record.asset.ipAddress;
      return '<tr data-operation-asset="' + esc(record.asset.id) + '">' + state.columns.map(column => {
        if (column.key === "asset") return '<td><strong class="operation-device-name">' + esc(shortName(record.asset)) + '</strong>' + (ip ? '<small class="operation-device-meta">' + esc(ip) + '</small>' : '') + (issues.length ? '<small class="operation-device-issue is-error">' + esc(issues.join("、")) + '</small>' : '') + '</td>';
        if (column.key === "type") return '<td>' + esc(record.asset.type) + '</td>';
        if (column.key === "region") return '<td>' + esc(record.asset.site) + '</td>';
        if (column.key === "connection") return '<td>' + connectionBadge(record) + '</td>';
        if (column.key === "alarm") {
          const status = column.value(record);
          return '<td class="' + (status === "有告警" ? 'is-error' : '') + '">' + esc(status) + '</td>';
        }
        if (column.key === "sync") return '<td>' + esc(column.value(record)) + '</td>';
        if (column.key === "time") return '<td class="operation-time">' + listTime(record) + '</td>';
        if (column.key === "action") return '<td class="operation-actions"><button type="button" data-operation-detail="' + esc(record.asset.id) + '" aria-label="查看' + esc(shortName(record.asset)) + '的运行态详情">查看详情</button></td>';
        return '<td class="operation-typed-cell">' + renderSummaryColumn(record,column.runtimeColumn,false) + '</td>';
      }).join("") + '</tr>';
    }).join("");
    const columnWidths = { asset:224, type:112, region:180, connection:112, alarm:180, sync:160, time:190, action:100 };
    const tableWidth = state.columns.reduce((width,column) => width + (columnWidths[column.key] || 180),0);
    wrap.innerHTML = '<table class="monitor-table operation-assets-table' + (metricsInView(state) ? ' is-type-view' : '') + '" style="min-width:' + tableWidth + 'px" data-operation-table aria-label="' + esc(title + "运行情况") + '"><colgroup>' + state.columns.map(column => '<col class="operation-col-' + (column.key || "metric") + '" style="width:' + (columnWidths[column.key] || 180) + 'px">').join("") + '</colgroup>' + state.controls.header().replace("<thead>","<thead data-operation-head>") + '<tbody data-operation-rows>' + (rows || '<tr><td colspan="' + state.columns.length + '" class="monitor-empty">当前分类下没有符合条件的资产</td></tr>') + '</tbody></table>';
    const changed = () => { state.page = 1; renderRows(); wrap.scrollTop = 0; };
    state.controls.bind($("[data-operation-table]"),changed);
    const filterButton = $("[data-operation-filter]");
    const nextFilterButton = filterButton.cloneNode(true);
    delete nextFilterButton.dataset.tccToolbarBound;
    nextFilterButton.setAttribute("aria-expanded","false");
    filterButton.replaceWith(nextFilterButton);
    state.controls.bindToolbar(nextFilterButton,$("[data-operation-table]"),changed);
    $("[data-operation-list-pagination]").innerHTML = renderPagination("list");
    renderConditions(state);
    wrap.scrollTop = scrollTop; wrap.scrollLeft = scrollLeft;
  }
  function metricsInView(state) { return state.columns.some(column => column.runtimeColumn); }
  function selectListView(id, filter = null) {
    const wrap = $("[data-operation-scroll]");
    const previous = listState();
    previous.scrollTop = wrap.scrollTop; previous.scrollLeft = wrap.scrollLeft;
    previous.controls.close(false);
    assetView = id;
    kpiFilter = filter;
    if (filter) {
      const state = listState();
      state.controls.reset();
      state.page = 1;
      state.scrollTop = 0;
      state.scrollLeft = 0;
    }
    syncKpiSelection();
    renderAssetViews(); renderRows();
    const state = listState();
    wrap.scrollTop = state.scrollTop; wrap.scrollLeft = state.scrollLeft;
  }
  function detailSectionsFor(record) { return catalog.detailSections[profileKey(record)] || catalog.detailSections.generic; }
  function detailCategory(record,model) {
    const section = detailSectionsFor(record).find(section => section.tables.includes(model.table));
    return section ? section.id : model.category;
  }
  function detailModels(record) {
    // A model definition is not evidence that the asset has that component instance.
    const base = sourceTables(record).filter(table => table === 104 && record.profile !== catalog.profiles.gateway || hasAssociatedObjects(record,{ tables:[table], ids:runtimeModels.models[table].fields.map(field => detailAlias(runtimeModels.models[table],field)).filter(Boolean) }));
    const optional = [55,100,144,145,150].filter(n => hasAssociatedObjects(record,{ tables:[n], ids:[] }));
    const order = detailSectionsFor(record).flatMap(section => section.tables);
    const rank = n => order.includes(n) ? order.indexOf(n) : order.length;
    return unique([...base, ...optional]).sort((a,b) => rank(a)-rank(b)).map(n => runtimeModels.models[n]).filter(Boolean);
  }
  function detailAlias(model, field) {
    if (field.field === "PRIMARY_STANDBY" && [65,71,84].includes(model.table)) return "app.primary";
    const def = Object.values(catalog.metrics).find(def => def.field === model.code + "." + field.field);
    return def && def.id;
  }
  function runtimeReading(record, model, def, object) {
    if (model.table === 104 && def.field === "ONLINE_STATUS") return onlineReading(record, true);
    const candidate = detailAlias(model,def);
    const alias = candidate && profileIds(record.profile).includes(candidate) ? candidate : null;
    if (alias && record.unsupported.has(alias)) return null;
    if (alias) {
      const owner = ownedObject(record,metricFamily(alias),object);
      const reading = getReadings(record,alias).find(item => !catalog.metrics[alias].objectRequired || objectKey(item) === objectKey(owner));
      if (reading) return reading;
      // If the caller explicitly supplied this metric, invalid or empty input remains missing.
      if (record.input.metrics && Object.prototype.hasOwnProperty.call(record.input.metrics,alias)) {
        const raw = record.input.metrics[alias];
        const inputs = Array.isArray(raw) ? raw : [raw];
        if (!raw || !inputs.length || inputs.some(item => !item || typeof item !== "object" || catalog.metrics[alias].objectRequired && !item.objectId && !item.objectName)) return null;
        if (inputs.some(item => {
          const inputOwner = item && ownedObject(record,metricFamily(alias),item);
          return inputOwner && (!catalog.metrics[alias].objectRequired || objectKey(inputOwner) === objectKey(owner) || inputOwner.ambiguousOwner && item.objectId === object.objectId);
        })) return null;
      }
    }
    const value = object.values && object.values[def.field];
    if (!validValue(def,value) || !Number.isFinite(timeValue(object.collectedAt))) return null;
    const expiry = object.expiresAt === undefined ? null : timeValue(object.expiresAt);
    return { ...ownedObject(record,candidate ? metricFamily(candidate) : "",object), value, collectedAt:object.collectedAt, stale:expiry !== null && (!Number.isFinite(expiry) || expiry <= Date.now()) };
  }
  function detailItems(record) {
    const items = detailModels(record).flatMap(model => {
      const raw = record.input.runtime && record.input.runtime[model.table];
      let objects = Array.isArray(raw) ? raw.filter(item => item && item.values && typeof item.values === "object") : [];
      if (!objects.length) {
        const aliases = model.fields.map(def => detailAlias(model,def)).filter(Boolean);
        const observed = aliases.flatMap(alias => getReadings(record,alias));
        const names = new Map(observed.map(item => [objectKey(item) || "asset", { ...item, objectId:item.objectId || "asset", objectName:item.objectName || shortName(record.asset), values:{} }]));
        objects = names.size ? Array.from(names.values()) : [{ objectId:"unavailable", objectName:"", values:{} }];
      }
      return objects.flatMap(object => model.fields.filter(catalog.isRuntimeField).map(def => {
        const reading = runtimeReading(record,model,def,object);
        const pendingExit = def.field === "END_TIME" && object.values.END_TIME === null && (object.values.SESSION_STATUS === 1 || object.values.STATUS === "S" || object.values.STATUS === "R");
        const family = model.table === 49 ? "vrrp" : [72,73].includes(model.table) ? "tunnel" : model.table === 89 ? "user" : metricFamily(detailAlias(model,def) || "");
        return { model, object:ownedObject(record,family,object), def, reading, pendingExit, unsupported:record.unsupported.has(detailAlias(model,def)) };
      }));
    });
    if (record.profile !== catalog.profiles.gateway) return items;
    const nceGroups = record.profile.groups.map((group,index) => ({ ...group, family:index === 1 ? "board" : index === 2 ? "port" : "asset", tables:[] }));
    return items.concat(nceGroups.flatMap((group,index) => {
      const observed = group.ids.flatMap(id => getReadings(record,id));
      if (!observed.length && !hasAssociatedObjects(record,group)) return [];
      const model = { table:"NCE." + index, code:"NCE", title:group.title, category:index === 1 ? "hardware" : "network" };
      const objects = matrixObjects(record,group).objects;
      return objects.flatMap(object => group.ids.map(id => {
        const def = { ...catalog.metrics[id], description:catalog.metrics[id].source };
        const reading = getReadings(record,id).find(item => !def.objectRequired || objectKey(item) === object.key);
        return { model, object, def, reading, pendingExit:false, unsupported:record.unsupported.has(def.id) };
      }));
    }));
  }
  function detailValue(item) {
    const { def, reading, model, object } = item;
    if (item.unsupported) return "不支持";
    if (!reading) return item.pendingExit ? "尚未退出" : "未取得";
    if (def.field === "ONLINE_STATUS") return reading.value ? "在线" : "离线";
    if (model.table === 19 && def.field === "VALUE" && typeof object.values?.UNIT === "string") return reading.value + " " + object.values.UNIT;
    return valueText(def,reading);
  }
  function detailObjectNote(model, object) {
    const notes = [];
    if (object.parentId) notes.push((model.table === 49 ? "所属接口 " : "所属应用 ") + object.parentId);
    if (model.table !== 104 && object.objectId && object.objectId !== "unavailable" && object.objectId !== object.objectName) notes.push("对象标识 " + object.objectId);
    if (model.table === 89 && object.values?.USER_NAME) notes.push("用户 " + object.values.USER_NAME);
    if (model.table === 30 && object.values?.FILE_NAME) notes.push("进程路径 " + object.values.FILE_NAME);
    if (model.table === 31 && object.values?.PROCESS_ID) notes.push("所属进程 " + object.values.PROCESS_ID);
    const meanings = { "00":"单主板结构中的系统软件", "11":"双主板结构的内网侧系统软件", "12":"双主板结构的外网侧系统软件", "21":"红黑隔离三主板结构的内网侧系统软件", "22":"红黑隔离三主板结构的外网侧系统软件", "23":"红黑隔离三主板结构的中间侧系统软件" };
    if ([21,22].includes(model.table) && meanings[object.objectId]) notes.push(meanings[object.objectId]);
    return notes.length ? '<p class="operation-runtime-object-note">' + notes.map(esc).join(" · ") + '</p>' : '';
  }
  function interfaceControls(record) {
    if (interfaceTableControls) return interfaceTableControls;
    const latest = (row,id) => row.cells.get(id).filter(item => !item.stale).sort((a,b) => timeValue(b.collectedAt)-timeValue(a.collectedAt))[0];
    const at = row => Array.from(row.cells.values()).flat().map(item => item.collectedAt).sort((a,b) => timeValue(b)-timeValue(a))[0];
    const columns = [
      { label:"接口名称", filterKind:"text", value:row => row.objectName || row.objectId, searchValue:row => [row.objectName,row.objectId].join(" ") },
      ...interfaceIds(record).map(id => {
        const def = catalog.metrics[id];
        const column = { label:id === "interface.link" ? "启用状态" : def.label, filterKind:false };
        if (def.kind === "enum") return { ...column, filterKind:"enum", value:row => { const item = latest(row,id); return item ? valueText(def,item) : "未取得"; }, sortable:id === "interface.speed", kind:"number", sortValue:row => { const item = latest(row,id); return item ? [10,100,1000,10000][item.value-1] : null; } };
        return { ...column, kind:"number", sortable:true, sortValue:row => latest(row,id)?.value ?? null };
      }),
      { label:"数据时间", filterKind:"date", sortable:true, value:row => timeText(at(row)).replaceAll("/","-"), sortValue:at }
    ];
    interfaceTableControls = window.TableColumnControls.create(columns);
    return interfaceTableControls;
  }
  function renderInterfaceDetail(record) {
    const content = $("[data-operation-detail-content]");
    const scrollTop = content.scrollTop, scrollLeft = content.scrollLeft;
    const rows = interfaceRows(record);
    const ids = interfaceIds(record);
    const controls = interfaceControls(record);
    const visible = controls.apply(rows);
    $("[data-operation-detail-search]").value = controls.getFilter(0) || "";
    $("[data-operation-detail-count]").textContent = "显示 " + visible.length + " / " + rows.length + " 个接口";
    const pageRows = pageSlice(visible,"interfaces");
    $("[data-operation-detail-pagination]").innerHTML = renderPagination("interfaces");
    content.innerHTML = '<table class="monitor-table operation-interface-table" aria-label="全部接口运行信息"><colgroup><col class="operation-interface-col-name">' + ids.map(id => '<col class="operation-interface-col-' + (id === "interface.link" ? 'state' : id === "interface.speed" ? 'speed' : id.includes("Bytes") ? 'bytes' : 'metric') + '">').join("") + '<col class="operation-interface-col-time"></colgroup>' + controls.header() + '<tbody>' + (pageRows.length ? pageRows.map(row => {
      const values = Array.from(row.cells.values()).flat();
      const commonHistory = values.length && values.every(item => item.stale && timeValue(item.collectedAt) === timeValue(values[0].collectedAt)) ? values[0].collectedAt : null;
      const at = values.map(item => item.collectedAt).sort((a,b) => timeValue(b)-timeValue(a))[0];
      return '<tr class="operation-interface-row" data-operation-interface="' + esc(row.objectId || row.objectName) + '"><td><strong>' + esc(row.objectName || row.objectId) + '</strong></td>' + ids.map(id => '<td><div class="operation-matrix-cell" data-operation-metric="' + id + '">' + metricCell(record,id,row.cells.get(id),commonHistory) + '</div></td>').join("") + '<td class="operation-time">' + displayTime(at) + (commonHistory ? '<small class="is-history">历史值</small>' : '') + '</td></tr>';
    }).join("") : '<tr><td colspan="' + (ids.length+2) + '" class="monitor-empty">当前条件下没有接口。可重置查询后查看全部已关联接口。</td></tr>') + '</tbody></table>';
    const changed = () => { paging.interfaces.page = 1; renderDetail(); content.scrollTop = 0; };
    controls.bind(content.querySelector("table"),changed);
    const filterButton = $("[data-operation-interface-filter-button]");
    const nextButton = filterButton.cloneNode(true);
    delete nextButton.dataset.tccToolbarBound;
    nextButton.setAttribute("aria-expanded","false");
    filterButton.replaceWith(nextButton);
    controls.bindToolbar(nextButton,content.querySelector("table"),changed);
    content.scrollTop = scrollTop; content.scrollLeft = scrollLeft;
  }
  function renderDetail() {
    const modal = $("[data-operation-modal]");
    const record = records.find(record => record.asset.id === detailAssetId);
    if (modal.hidden || !record) return;
    const interfaces = detailView === "interfaces";
    modal.classList.toggle("is-interface-view",interfaces);
    $("[data-operation-detail-nav]").hidden = interfaces;
    $("[data-operation-detail-state-filter]").hidden = interfaces;
    $("[data-operation-interface-filter]").hidden = !interfaces;
    $("[data-operation-all-runtime]").hidden = !interfaces;
    $("[data-operation-detail-pagination]").hidden = !interfaces;
    $("[data-operation-detail-footer-hint]").textContent = interfaces ? "左右滚动查看全部接口指标" : "按组件归属查看运行值";
    $("[data-operation-detail-search-label]").textContent = interfaces ? "接口查询" : "运行项查询";
    $("[data-operation-detail-search]").placeholder = interfaces ? "接口名称或标识" : "运行项名称或对象名称";
    $("[data-operation-detail-content]").setAttribute("aria-label",interfaces ? "全部接口运行信息，可滚动查看" : "全部运行态数据，可滚动查看");
    $("#operation-runtime-title").textContent = shortName(record.asset) + (interfaces ? " · 全部接口" : " · " + record.asset.type + "运行详情");
    $("[data-operation-detail-context]").textContent = record.asset.site + " / " + record.asset.type;
    $("[data-operation-detail-overview]").innerHTML = '<div><span>资产编号</span><strong>' + esc(record.asset.id) + '</strong></div><div><span>在线状态</span>' + connectionBadge(record) + '</div><div><span>数据时间</span><strong>' + esc(timeText(latestTime(record))) + '</strong></div>';
    if (interfaces) { renderInterfaceDetail(record); return; }
    const items = detailItems(record);
    const focusedGroup = document.activeElement && document.activeElement.dataset.operationDetailGroup;
    const content = $("[data-operation-detail-content]");
    const scrollTop = content.scrollTop;
    const sectionLabels = Object.fromEntries(detailSectionsFor(record).map(section => [section.id,section.title]));
    const categoryOf = item => detailCategory(record,item.model);
    const categories = unique(items.map(categoryOf));
    if (detailGroup !== "all" && !categories.includes(detailGroup)) detailGroup = "all";
    const navButton = (key,label,count) => '<button type="button" data-operation-detail-group="' + key + '" aria-pressed="' + (detailGroup===key) + '"><span>' + label + '</span><small>' + count + '</small></button>';
    $("[data-operation-detail-nav]").innerHTML = navButton("all","全部运行态",items.length) + categories.map(key => navButton(key,sectionLabels[key] || runtimeModels.categories[key],items.filter(item => categoryOf(item)===key).length)).join("");
    const search = $("[data-operation-detail-search]").value.trim().toLowerCase();
    const visible = detailValueControls.apply(items).filter(item => (detailGroup === "all" || categoryOf(item) === detailGroup) && (!search || [item.def.label,item.object.objectName,item.object.objectId,item.object.values?.USER_NAME].join(" ").toLowerCase().includes(search)));
    const selectedStates = detailValueControls.getFilter(0) || [];
    $("[data-operation-detail-state-button]").textContent = "值状态" + (selectedStates.length ? "（" + selectedStates.length + "）" : "");
    $("[data-operation-detail-state-button]").classList.toggle("is-active",Boolean(selectedStates.length));
    const available = items.filter(item => item.reading || item.pendingExit).length;
    $("[data-operation-detail-count]").textContent = "显示 " + visible.length + " / " + items.length + " 项 · 有值 " + available + " 项";
    const blocks = new Map();
    visible.forEach(item => {
      const key = item.model.table+":"+objectKey(item.object);
      if (!blocks.has(key)) blocks.set(key,{ model:item.model, object:item.object, items:[] });
      blocks.get(key).items.push(item);
    });
    content.innerHTML = blocks.size ? Array.from(blocks.values()).map(block => {
      const objectName = [21,22].includes(block.model.table) ? systemNames[block.object.objectId] || block.object.objectName || block.object.objectId : block.object.objectName || (block.object.objectId !== "unavailable" ? block.object.objectId : "");
      const at = block.items.filter(item => item.reading).map(item => item.reading.collectedAt).sort((a,b) => timeValue(b)-timeValue(a))[0];
      return '<section class="operation-runtime-model" data-runtime-model="' + block.model.table + '"><header><h4>' + esc(block.model.title) + (objectName ? '<span>' + esc(objectName) + '</span>' : '') + '</h4><small>' + (at ? esc(timeText(at)) + ' · ' : '') + block.items.length + ' 项</small></header>' + detailObjectNote(block.model,block.object) + '<dl>' + block.items.map(item => {
      const reportedError = item.reading && ((item.def.errorCode && item.reading.value>0) || (item.def.field === "RUNNING_STATUS" && item.reading.value===2));
      const tone = !item.reading ? "operation-missing" : item.reading.stale ? "is-history" : item.def.field === "ONLINE_STATUS" ? (item.reading.value ? "" : "is-error") : reportedError ? "is-error" : valueClass(item.def,item.reading);
      return '<div class="operation-runtime-field" data-runtime-field="' + esc(item.def.id) + '" data-runtime-object="' + esc(item.object.objectId) + '"' + (item.object.parentId ? ' data-runtime-parent="' + esc(item.object.parentId) + '"' : '') + ' title="原字段：' + esc(item.model.code+"."+item.def.field) + '；' + esc(item.def.description) + '"><dt>' + esc(item.def.label) + '</dt><dd class="' + tone + '">' + esc(detailValue(item)) + (item.reading && item.reading.stale ? '<small>历史值 · ' + esc(timeText(item.reading.collectedAt)) + '</small>' : '') + '</dd></div>';
    }).join("") + '</dl></section>';
    }).join("") : '<div class="monitor-empty">当前条件下没有运行项。可重置查询后查看全部运行态。</div>';
    content.scrollTop = scrollTop;
    if (focusedGroup) { const button = $("[data-operation-detail-group='"+focusedGroup+"']"); if (button) button.focus({preventScroll:true}); }
  }
  function openDetail(id,trigger,view = "all") {
    if (!records.some(record => record.asset.id===id && (view !== "interfaces" || [catalog.profiles.switch,catalog.profiles.router].includes(record.profile)))) return;
    detailAssetId = id; detailView = view; detailGroup = trigger.dataset.operationOpenGroup || "all"; paging.interfaces.page = 1; detailReturnTarget = trigger;
    interfaceTableControls?.close(false); interfaceTableControls = null;
    detailReturnAttribute = view === "interfaces" ? "data-operation-interfaces" : "data-operation-detail";
    $("[data-operation-detail-search]").value = "";
    detailValueControls.close(false); detailValueControls.reset();
    $("[data-operation-modal]").hidden = false;
    inertBackground = Array.from($("#prototype-canvas").children).filter(node => !node.matches("[data-operation-modal]")).map(node => [node,node.inert]);
    inertBackground.forEach(([node]) => { node.inert = true; });
    renderDetail(); $("[data-operation-detail-content]").scrollTop = 0; $("[data-operation-detail-content]").scrollLeft = 0;
    $("#operation-runtime-title").focus({ preventScroll:true });
  }
  function closeDetail(restoreFocus = true) {
    if ($("[data-operation-modal]").hidden) return;
    window.PlatformContentLayers?.close($("[data-operation-modal]"),false);
    $("[data-operation-modal]").hidden = true;
    interfaceTableControls?.close(false); interfaceTableControls = null;
    detailValueControls.close(false);
    inertBackground.forEach(([node,inert]) => { node.inert = inert; });
    inertBackground = [];
    const target = detailReturnTarget && detailReturnTarget.isConnected ? detailReturnTarget : Array.from(document.querySelectorAll("["+detailReturnAttribute+"]")).find(button => button.getAttribute(detailReturnAttribute)===detailAssetId) || $("[data-operation-scroll]");
    if (restoreFocus && target) target.focus({ preventScroll:true });
    detailAssetId = null; detailView = "all"; detailReturnTarget = null;
  }
  function handleModalKeys(event) {
    const modal = $("[data-operation-modal]");
    if (modal.hidden) return;
    if (event.key === "Escape") { event.preventDefault(); closeDetail(); return; }
    if (event.key !== "Tab") return;
    const focusables = Array.from(modal.querySelectorAll('button, input, select, [tabindex="0"]')).filter(node => !node.disabled && !node.closest("[hidden]"));
    const first = focusables[0], last = focusables[focusables.length-1];
    if (event.shiftKey && (document.activeElement === first || !focusables.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !focusables.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
  }
  function scheduleExpiryRefresh() {
    window.clearTimeout(expiryTimer);
    const now = Date.now();
    const expiries = records.flatMap(record => {
      const readings = profileIds(record.profile).flatMap(id => getReadings(record, id));
      const online = onlineReading(record, true);
      const objects = Object.values(record.input.runtime || {}).flatMap(value => Array.isArray(value) ? value.filter(item => item && typeof item === "object") : []);
      return [...readings, ...objects, ...(online ? [online] : [])].map(item => timeValue(item.expiresAt)).filter(time => Number.isFinite(time) && time > now);
    });
    if (!expiries.length) return;
    expiryTimer = window.setTimeout(() => { renderKpis(); renderRows(); renderDetail(); scheduleExpiryRefresh(); }, Math.min(Math.min(...expiries) - now + 20, 2147483647));
  }
  function readProvinceRecords() {
    return inventory.sites.flatMap(region => inventory.getSiteAssets(region))
      .filter(asset => asset.type !== "KVM")
      .map(makeRecord);
  }
  function loadProvince() {
    closeDetail(false);
    listViews.forEach(state => state.controls.close(false));
    listViews.clear();
    paging.list.page = 1;
    records = readProvinceRecords();
    renderAssetViews(); renderKpis(); renderRows(); scheduleExpiryRefresh();
  }
  document.addEventListener("DOMContentLoaded", function () {
    const url = new URL(window.location.href);
    if (url.searchParams.has("site")) { url.searchParams.delete("site"); window.history.replaceState(window.history.state,"",url); }
    loadProvince();
    const resetListPage = () => { listState().page = 1; renderRows(); $("[data-operation-scroll]").scrollTop = 0; };
    $("[data-operation-reset]").addEventListener("click", () => {
      if (kpiFilter) selectListView(assetView);
      listState().controls.reset();
      listState().controls.close(false);
      resetListPage();
    });
    $("[data-operation-kpis]").addEventListener("click", event => {
      const button = event.target.closest("[data-operation-kpi-status]");
      if (!button) return;
      const scope = kpiScopes.find(item => item.id === button.dataset.operationKpiScope);
      const status = button.dataset.operationKpiStatus;
      selectListView(assetView, kpiFilter?.scope === scope && kpiFilter.status === status ? null : { scope, status });
    });
    $("[data-operation-conditions]").addEventListener("click", event => {
      if (event.target.closest("[data-operation-clear-kpi]")) {
        const activeButton = $('[data-operation-kpi-status][aria-pressed="true"]');
        selectListView(assetView);
        activeButton?.focus({preventScroll:true});
        return;
      }
      const button = event.target.closest("[data-operation-clear-condition]");
      if (button) { listState().controls.setFilter(Number(button.dataset.operationClearCondition),null); resetListPage(); }
    });
    $("[data-operation-asset-nav]").addEventListener("click", event => {
      const button = event.target.closest("[data-operation-view]");
      if (!button) return;
      selectListView(button.dataset.operationView);
      $("[data-operation-view='" + assetView + "']").focus({preventScroll:true});
    });
    $("[data-operation-scroll]").addEventListener("click",event => {
      const trigger = event.target.closest("[data-operation-detail],[data-operation-interfaces]");
      if (trigger) openDetail(trigger.dataset.operationInterfaces || trigger.dataset.operationDetail,trigger,trigger.hasAttribute("data-operation-interfaces") ? "interfaces" : "all");
    });
    document.querySelector('[data-operation-related-alerts]').addEventListener('click', event => {
      const record = records.find(item => item.asset.id === detailAssetId);
      if (record) window.PlatformAlarmUI.openList({ assetId: record.asset.id, siteId: record.asset.siteId, relatedDomain: record.asset.domain }, event.currentTarget);
    });
    document.querySelectorAll("[data-operation-close]").forEach(button => button.addEventListener("click",() => closeDetail()));
    $("[data-operation-detail-nav]").addEventListener("click",event => { const button = event.target.closest("[data-operation-detail-group]"); if (!button) return; detailGroup = button.dataset.operationDetailGroup; renderDetail(); $("[data-operation-detail-content]").scrollTop = 0; $("[data-operation-detail-group='"+detailGroup+"']").focus({preventScroll:true}); });
    $("[data-operation-detail-search]").addEventListener("input",event => { if (detailView === "interfaces") interfaceTableControls.setFilter(0,event.target.value.trim()); paging.interfaces.page = 1; renderDetail(); $("[data-operation-detail-content]").scrollTop = 0; });
    detailValueControls.bind($("[data-operation-detail-state-filter]"),() => { renderDetail(); $("[data-operation-detail-content]").scrollTop = 0; });
    $("[data-operation-detail-reset]").addEventListener("click",() => { interfaceTableControls?.close(false); interfaceTableControls?.reset(); detailValueControls.close(false); detailValueControls.reset(); paging.interfaces.page = 1; detailGroup="all"; $("[data-operation-detail-search]").value=""; renderDetail(); $("[data-operation-detail-content]").scrollTop=0; });
    $("[data-operation-all-runtime]").addEventListener("click",() => { interfaceTableControls?.close(false); detailView="all"; detailGroup="all"; $("[data-operation-detail-search]").value=""; detailValueControls.reset(); renderDetail(); $("[data-operation-detail-content]").scrollTop=0; $("[data-operation-detail-content]").scrollLeft=0; $("#operation-runtime-title").focus({preventScroll:true}); });
    function paginate(event) {
      const nav = event.target.closest && event.target.closest("[data-operation-pagination]");
      if (!nav) return;
      const key = nav.dataset.operationPagination, state = paging[key];
      const step = event.target.closest("[data-page-step]");
      if (event.type === "click" && step) state.page += Number(step.dataset.pageStep);
      else if (event.type === "change" && event.target.matches("[data-page-size]")) { state.size = Number(event.target.value); state.page = 1; }
      else if (event.target.matches("[data-page-jump]") && (event.type === "change" || event.type === "keydown" && event.key === "Enter")) {
        event.preventDefault();
        if (event.type === "keydown") {
          // Commit before replacing the pager. Blur may already dispatch change.
          event.target.blur();
          if (!event.target.isConnected) return;
        }
        const page = Number(event.target.value);
        state.page = Number.isInteger(page) && page > 0 ? page : state.page;
      } else return;
      if (key === "list") { renderRows(); $("[data-operation-scroll]").scrollTop = 0; }
      else { renderDetail(); $("[data-operation-detail-content]").scrollTop = 0; }
      const replacement = $("[data-operation-pagination='"+key+"'] " + (step ? "[data-page-step='"+step.dataset.pageStep+"']" : event.target.matches("[data-page-size]") ? "[data-page-size]" : "[data-page-jump]"));
      if (replacement && !replacement.disabled) replacement.focus({preventScroll:true});
    }
    ["click","change","keydown"].forEach(type => document.addEventListener(type,paginate));
    document.addEventListener("keydown",handleModalKeys);
    window.addEventListener("platform-alarms-changed", () => {
      activeAlarmAssetIds = undefined;
      if (!$('[data-operation-table] .operation-col-alarm')) return;
      listState().controls.close(false);
      renderRows();
    });
    // An explicit runtime snapshot can replace the page-local preview fixture.
    window.addEventListener("operation-runtime-updated", () => {
      records = readProvinceRecords();
      if (detailAssetId && !records.some(record => record.asset.id===detailAssetId)) closeDetail(false);
      renderAssetViews(); renderKpis(); renderRows(); renderDetail(); scheduleExpiryRefresh();
    });
  });
}());
