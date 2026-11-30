/* Shared front-end alarm records. Detection and production integrations are described in docs/安全全景监测/通用资料/告警归属与基线排序开发说明.md. */
(function () {
  'use strict';
  const inventory = window.PlatformSiteInventory;
  const isShanghai = inventory.region === 'shanghai';
  const categories = Object.freeze([
    { code: 'architecture', label: '网络架构安全', functionLabel: '网络架构安全监测' },
    { code: 'baseline', label: '基线安全', functionLabel: '基线安全监测' },
    { code: 'operation', label: '运行安全', functionLabel: '运行安全监测' },
    { code: 'maintenance', label: '运维管理安全', functionLabel: '运维管理安全监测' },
    { code: 'network_attack', label: '网络攻击', functionLabel: '网络攻击监测' }
  ]);
  const severityCodes = Object.freeze({ '紧急': 'urgent', '重要': 'important', '一般': 'general', '告知': 'notice' });
  // User-supplied Table B.27 (2026-10-27); its description cells are empty.
  const reasonDictionary = Object.freeze([
    ['1001', '渗透测试'], ['1002', '运维检修'], ['1003', '软硬件缺陷'],
    ['1004', '运维操作不规范'], ['1005', '系统加固不到位或配置不当'],
    ['1006', '安防策略配置不当'], ['1007', '设备异常'], ['1008', '网络攻击'], ['1999', '其他']
  ].map(([code, name]) => Object.freeze({ code, name, description: '' })));
  const reasonEntry = code => typeof code === 'string' || typeof code === 'number' ? reasonDictionary.find(item => item.code === String(code)) : undefined;
  const normalizeReason = code => reasonEntry(code)?.code || '1999';
  const domains = { service: '网管服务器域', operations: '网管终端域', platform: '网络安全监测平台域', gateway: '网关网元域', backbone: '传输网管网' };
  const actionStorageKey = 'communication-security-alarm-actions-v1';
  const observationStorageKey = 'communication-security-alarm-observations-v1';
  const cache = new Map();
  const siteCache = new Map();
  let actionState = {}, memoryOnly = false;
  let observations = {};
  // Fixed display values authorized by the user on 2026-10-23. Existing dated
  // records keep their times; only missing times receive this repeatable fixture.
  const hasTime = value => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(String(value || ''));
  const canonicalStatus = status => status === '处理中' ? '处置中' : status;
  function recordTimes(record) {
    if (hasTime(record.occurredAt)) return { occurredAt: record.occurredAt, lastOccurredAt: hasTime(record.lastOccurredAt) ? record.lastOccurredAt : record.occurredAt };
    if (hasTime(record.lastOccurredAt)) return { occurredAt: record.lastOccurredAt, lastOccurredAt: record.lastOccurredAt };
    let seed = 0;
    for (const character of record.id) seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0;
    const first = new Date(Date.UTC(2026, 8, 22 + seed % 6, 8 + seed % 9, Math.floor(seed / 9) % 60, Math.floor(seed / 541) % 60));
    const latest = new Date(first.getTime() + (5 + seed % 85) * 60000);
    const format = date => date.toISOString().slice(0, 19).replace('T', ' ');
    return { occurredAt: format(first), lastOccurredAt: format(latest) };
  }
  try {
    const saved = JSON.parse(window.localStorage.getItem(observationStorageKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) observations = saved;
  } catch (_) { /* Keep source aggregation available in this page. */ }
  function observe(record) {
    const revision = record.sourceRevision || record.id;
    const previous = observations[record.id];
    if (previous?.revision === revision && hasTime(previous.first) && hasTime(previous.latest) && previous.first <= previous.latest) return previous;
    const current = {
      revision, count: Number.isFinite(previous?.count) ? previous.count + (previous.revision === revision ? 0 : 1) : 1,
      first: hasTime(previous?.first) ? previous.first : record.occurredAt || '未取得',
      latest: record.lastOccurredAt || record.occurredAt || '未取得'
    };
    if (current.latest < current.first) current.latest = current.first;
    observations[record.id] = current;
    try { window.localStorage.setItem(observationStorageKey, JSON.stringify(observations)); } catch (_) { /* Current-page aggregation remains available. */ }
    return current;
  }
  function savedActions() {
    if (memoryOnly) return actionState;
    try {
      const saved = JSON.parse(window.localStorage.getItem(actionStorageKey) || '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) actionState = saved;
    } catch (_) { memoryOnly = true; }
    return actionState;
  }
  function syncAction(alert) {
    const saved = savedActions()[alert.id];
    if (saved) saved.status = canonicalStatus(saved.status);
    if (saved && ['未确认', '处置中', '处置完成'].includes(saved.status)) Object.assign(alert, {
      status: saved.status, disposition: typeof saved.disposition === 'string' ? saved.disposition : '',
      confirmedAt: saved.confirmedAt || '', disposedAt: saved.disposedAt || ''
    });
    // A cause-only edit is valid even before any workflow status was saved.
    alert.reasonCode = normalizeReason(saved?.reasonCode ?? alert.reasonCode);
    alert.reasonLabel = reasonEntry(alert.reasonCode).name;
    alert.reasonNote = typeof saved?.reasonNote === 'string' ? saved.reasonNote : alert.reasonNote || '';
    alert.reasonUpdatedAt = saved?.reasonUpdatedAt || alert.reasonUpdatedAt || '';
    alert.actionHistory = Array.isArray(saved?.actionHistory) ? saved.actionHistory : alert.actionHistory || [];
    return alert;
  }
  function notify(id) { window.dispatchEvent(new CustomEvent('platform-alarms-changed', { detail: { id } })); }
  function saveAction(alert, patch, entry) {
    const history = (Array.isArray(alert.actionHistory) ? alert.actionHistory : []).concat(entry);
    const next = Object.assign({}, actionState[alert.id], patch, { actionHistory: history });
    actionState[alert.id] = next;
    Object.assign(alert, patch, { actionHistory: history });
    try { window.localStorage.setItem(actionStorageKey, JSON.stringify(actionState)); } catch (_) { memoryOnly = true; }
    notify(alert.id);
    return true;
  }
  function updateReason(value, code, note = '') {
    const alert = value && get(typeof value === 'string' ? value : value.id);
    const reason = !Array.isArray(code) && reasonEntry(code);
    if (!alert || !reason || typeof note !== 'string') return false;
    syncAction(alert);
    const reasonNote = note.trim();
    if (alert.reasonCode === reason.code && alert.reasonNote === reasonNote) return true;
    const now = new Date().toISOString();
    return saveAction(alert, { reasonCode: reason.code, reasonLabel: reason.name, reasonNote, reasonUpdatedAt: now },
      { type: 'reason', at: now, reasonCode: reason.code, note: reasonNote });
  }
  function updateStatus(alert, status, note) {
    status = canonicalStatus(status);
    syncAction(alert);
    const confirming = alert.status === '未确认' && status === '处置中';
    const disposing = alert.status === '处置中' && ['处置中', '处置完成'].includes(status) && String(note || '').trim();
    if (!confirming && !disposing) return false;
    const now = new Date().toISOString();
    const patch = { status, disposition: confirming ? '' : String(note).trim(), confirmedAt: alert.confirmedAt || (confirming ? now : ''), disposedAt: status === '处置完成' ? now : '' };
    return saveAction(alert, patch, { type: confirming ? 'confirm' : 'dispose', at: now, status, note: patch.disposition });
  }
  function categoryLabel(code) { return categories.find(item => item.code === code)?.label || '待分类'; }
  function normalize(record, site) {
    const category = categories.find(item => item.code === record.categoryCode);
    if (!category) throw new Error('告警未指定业务类别：' + record.id);
    const asset = record.asset || inventory.getSiteAssets(site).find(item => item.templateId === record.assetTemplateId) || null;
    const observation = observe(Object.assign({}, record, recordTimes(record)));
    const normalized = Object.assign({ status: '未确认', severity: '重要', occurredAt: '未取得', source: category.functionLabel }, record, {
      siteId: record.siteId || site.id, siteLabel: record.siteLabel || inventory.getSiteLabel(site),
      categoryLabel: category.label, sourceFunction: category.functionLabel, asset,
      assetTemplateId: record.assetTemplateId || asset?.templateId || "",
      assetIds: record.assetIds || (asset ? [asset.id] : []),
      targetKind: record.targetKind || (asset ? 'asset' : 'domain'),
      targetName: record.targetName || (asset ? asset.name : domains[record.domain] || '关联对象未取得'),
      severityCode: severityCodes[record.severity || '重要'],
      severityKey: { urgent: 'critical', important: 'major', general: 'minor', notice: 'notice' }[severityCodes[record.severity || '重要']],
      status: canonicalStatus(record.status || '未确认'),
      reportingDevice: record.reportingDevice ?? (isShanghai ? '' : inventory.reportingDevice?.name),
      reportingDeviceId: record.reportingDeviceId ?? (isShanghai ? '' : inventory.reportingDevice?.id),
      occurredAt: observation.first, lastOccurredAt: observation.latest, occurrenceCount: observation.count
    });
    const existing = cache.get(record.id);
    if (existing) Object.assign(existing, normalized); else cache.set(record.id, normalized);
    return syncAction(existing || normalized);
  }
  function taskFor(site, type) { return window.SecurityScanTasks?.latest({ type, scope: 'site', siteId: site.id }, true); }
  function taskTime(task) {
    if (!task) return '未取得';
    return new Date(task.startedAt + task.durationMs).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
  }
  // Fixed observations scoped to the identified Shanghai assets.
  const shanghaiSiteAlerts = {
    'shanghai-ict': [
      { id: 'ALM-SH-ICT-001', assetTemplateId: 'terminal-01', categoryCode: 'operation',
        title: 'CPU 利用率持续偏高', ruleId: 'RUN-CPU-HIGH', severity: '重要',
        occurredAt: '2026-10-22 07:49:10', lastOccurredAt: '2026-10-22 08:02:42',
        description: '网管终端 CPU 利用率持续超过告警阈值。', metric: 'CPU 利用率',
        threshold: '> 80%（持续 5 分钟）', observed: '88%', suggestion: '核对当前高占用进程及终端运行记录。' },
      { id: 'ALM-SH-ICT-002', assetTemplateId: 'operations-switch', categoryCode: 'operation',
        title: '上联端口链路抖动', ruleId: 'RUN-LINK-FLAP', severity: '紧急',
        occurredAt: '2026-10-21 16:36:08', description: '上联链路状态在短时间内多次变化。',
        suggestion: '核对端口日志及相邻设备的链路状态。' }
    ],
    'shanghai-dispatch': [
      { id: 'ALM-SH-DISPATCH-001', assetTemplateId: 'platform-server', categoryCode: 'operation',
        title: '磁盘使用率超阈值', ruleId: 'RUN-DISK-HIGH', severity: '紧急',
        occurredAt: '2026-10-22 07:42:18', lastOccurredAt: '2026-10-22 08:05:16',
        description: '监视与告警服务器的日志分区使用率超过告警阈值。', metric: '日志分区使用率',
        threshold: '> 85%', observed: '91%', suggestion: '检查日志归档及剩余空间。' },
      { id: 'ALM-SH-DISPATCH-002', assetTemplateId: 'security-audit', categoryCode: 'operation', severity: '一般',
        title: '日志上送中断', ruleId: 'RUN-AUDIT-HEARTBEAT', occurredAt: '2026-10-20 15:06:30',
        description: '审计日志上送连接未保持正常。', suggestion: '核对审计系统状态与日志转发配置。' }
    ],
    'xintong-backup': [
      { id: 'ALM-SH-BACKUP-001', assetTemplateId: 'monitor-collector-low', categoryCode: 'operation', severity: '一般',
        title: '运行指标上送中断', ruleId: 'RUN-COLLECTION-CHANNEL', occurredAt: '2026-10-21 10:04:05',
        description: '未按预期收到数据采集模块的运行指标。', suggestion: '核对采集模块状态与上送链路。' }
    ],
    'urban-base': [
      { id: 'ALM-SH-URBAN-001', assetTemplateId: 'operations-upstream-switch', categoryCode: 'maintenance', severity: '告知',
        title: '设备配置变更待核对', ruleId: 'OPS-CHANGE-REVIEW', occurredAt: '2026-10-21 09:12:05',
        description: '网管交换机存在待核对的配置变更记录。', suggestion: '将设备变更记录与审批工单核对。' }
    ]
  };

  function createShanghaiSiteAlerts(site) {
    const assets = new Map(inventory.getSiteAssets(site).map(asset => [asset.templateId, asset]));
    return (shanghaiSiteAlerts[site.id] || []).flatMap(record => {
      const asset = assets.get(record.assetTemplateId);
      return asset ? [{ ...record, asset, domain: asset.domain }] : [];
    });
  }

  function createOperationalAlerts(site, siteIndex) {
    const siteLabel = inventory.getSiteLabel(site);
    const minute = String(12 + siteIndex * 3).padStart(2, "0");
    const commonAlerts = [
      {
        domain: "operations",
        assetTemplateId: "terminal-01",
        title: "CPU 利用率持续偏高",
        categoryCode: "operation",
        ruleId: "RUN-CPU-HIGH",
        description: "连续 5 分钟超过告警阈值，可能影响运维操作响应。",
        severity: "重要",
        severityKey: "major",
        metric: "CPU 利用率",
        threshold: "> 80%（持续 5 分钟）",
        observed: "88%",
        suggestion: "核查高占用进程，并确认终端近期是否执行批量运维任务。"
      },
      {
        domain: "gateway",
        assetTemplateId: "gateway-switch-01",
        title: "上联端口链路抖动",
        categoryCode: "operation",
        ruleId: "RUN-LINK-FLAP",
        description: "上联端口在短时间内多次发生 Up/Down 状态切换。",
        severity: "紧急",
        severityKey: "critical",
        metric: "端口状态切换次数",
        threshold: "> 3 次 / 10 分钟",
        observed: "6 次 / 10 分钟",
        suggestion: "检查光模块、跳纤及对端端口状态，确认链路是否存在误码。"
      }
    ];
    const locationAlerts = site.siteType === "control" ? [
      {
        domain: "service",
        assetTemplateId: "server-02",
        title: "磁盘使用率超阈值",
        categoryCode: "operation",
        ruleId: "RUN-DISK-HIGH",
        description: "日志分区剩余空间不足，可能影响日志持续写入。",
        severity: "紧急",
        severityKey: "critical",
        metric: "日志分区使用率",
        threshold: "> 85%",
        observed: "91%",
        suggestion: "清理过期日志并核查日志归档策略，必要时扩充分区容量。"
      },
      {
        domain: "service",
        assetTemplateId: "log-audit-server",
        title: "日志上送中断",
        categoryCode: "operation",
        ruleId: "RUN-AUDIT-HEARTBEAT",
        description: "审计设备与集中日志平台连续 8 分钟无心跳。",
        severity: "重要",
        severityKey: "major",
        metric: "日志上送心跳",
        threshold: "中断 > 5 分钟",
        observed: "中断 8 分钟",
        suggestion: "核查审计设备网络连通性及日志转发服务状态。"
      },
      {
        domain: null,
        assetTemplateId: "platform-firewall",
        title: "配置采集连续失败",
        categoryCode: "operation",
        ruleId: "RUN-COLLECTION-CHANNEL",
        description: "最近 3 个采集周期均未获取到完整运行配置。",
        severity: "一般",
        severityKey: "minor",
        metric: "连续采集失败次数",
        threshold: ">= 3 次",
        observed: "3 次",
        suggestion: "核查采集账号权限、管理通道及设备接口服务状态。"
      }
    ] : [
      {
        domain: null,
        assetTemplateId: "operations-firewall",
        title: "高频登录失败",
        categoryCode: "maintenance",
        ruleId: "OPS-LOGIN-FAIL",
        description: "同一来源地址短时间内多次尝试登录设备管理口。",
        severity: "重要",
        severityKey: "major",
        metric: "登录失败次数",
        threshold: "> 5 次 / 5 分钟",
        observed: "12 次 / 5 分钟",
        suggestion: "核查来源地址与运维计划，必要时临时限制管理访问。"
      },
      {
        domain: "platform",
        assetTemplateId: "data-gateway-server",
        title: "配置采集连续失败",
        categoryCode: "operation",
        ruleId: "RUN-COLLECTION-CHANNEL",
        description: "最近 3 个采集周期均未获取到完整运行配置。",
        severity: "一般",
        severityKey: "minor",
        metric: "连续采集失败次数",
        threshold: ">= 3 次",
        observed: "3 次",
        suggestion: "核查采集账号权限、管理通道及设备接口服务状态。"
      },
      {
        domain: "service",
        assetTemplateId: "antivirus-server",
        title: "设备时钟偏差",
        categoryCode: "operation",
        ruleId: "RUN-CLOCK-OFFSET",
        description: "设备时间与平台标准时间偏差超过允许范围。",
        severity: "一般",
        severityKey: "minor",
        metric: "时间偏差",
        threshold: "> 60 秒",
        observed: "143 秒",
        suggestion: "检查 NTP 服务地址、同步状态及网络可达性。"
      }
    ];

    return commonAlerts.concat(locationAlerts).filter(alert => !alert.assetTemplateId || inventory.getSiteAssets(site).some(asset => asset.templateId === alert.assetTemplateId)).map(function (alert, alertIndex) {
      return Object.assign({}, alert, {
        id: "ALM-" + site.id.toUpperCase() + "-" + String(alertIndex + 1).padStart(3, "0"),
        siteId: site.id,
        siteLabel: siteLabel,
        status: alertIndex % 2 === 0 ? "未确认" : "处置中",
        occurredAt: "2026-09-16 09:" + String(Number(minute) + alertIndex).padStart(2, "0") + ":00",
        severityCode: severityCodes[alert.severity],
        source: "安全监测平台"
      });
    });
  }

  function architectureAlerts(site) {
    return site.issues.map(issue => {
      const path = issue.focus?.kind === 'path';
      const siteBoundary = isShanghai && issue.focus?.templateId === 'encryption-01';
      const boundary = siteBoundary || issue.title.includes('边界');
      const targetName = siteBoundary ? '站点纵向防护边界' : path ? '网管终端域 → 网关网元域访问路径' : boundary ? '网关网元域—传输网管网边界' : domains[issue.domain];
      return {
        id: 'ARCH-' + issue.id, categoryCode: 'architecture', ruleId: 'ARCH-' + issue.id,
        domain: issue.domain, relatedDomains: issue.focus?.domains || [issue.domain],
        targetKind: path ? 'path' : boundary ? 'boundary' : 'domain', targetName,
        title: issue.title, description: issue.description, metric: '架构规则判定',
        threshold: path ? '运维访问经过规定的受控路径' : '所属域及边界具备要求的安全防护对象',
        observed: issue.description, suggestion: '核对部署台账及连接证据，确认问题后完成整改与复核。', issueId: issue.id
      };
    });
  }
  function baselineAlerts(site) {
    const checks = window.PlatformBaselineChecks;
    if (!checks) return [];
    const task = taskFor(site, 'baseline');
    const records = isShanghai && !task ? [] : inventory.getSiteAssets(site).map(asset => checks.checkAsset(asset, task?.id || 0));
    const alerts = records.flatMap(record => record.items.filter(item => item.status === 'fail').map(item => ({
      id: 'BL-' + record.asset.id + '-' + item.id, categoryCode: 'baseline', subtype: '配置基线', ruleId: item.id,
      asset: record.asset, domain: record.asset.domain, title: item.name + '不合格', description: item.observation,
      metric: item.group, threshold: item.expected, observed: item.observation, suggestion: '核对配置及适用范围，按核查要求整改后重新核查。', occurredAt: taskTime(task), sourceRevision: task?.id || 'initial-baseline'
    })));
    const vulnerabilityTask = taskFor(site, 'vulnerability');
    if (vulnerabilityTask) inventory.getSiteAssets(site).forEach(asset => {
      checks.scanAsset(asset, vulnerabilityTask.id).findings.forEach(finding => alerts.push({
        id: 'VUL-' + asset.id + '-' + finding.id, categoryCode: 'baseline', subtype: '漏洞扫描', ruleId: finding.id,
        asset, domain: asset.domain, title: finding.title, description: finding.title, metric: '漏洞扫描发现项',
        threshold: '设备版本与安全更新要求', observed: finding.title, suggestion: finding.suggestion, occurredAt: taskTime(vulnerabilityTask), sourceRevision: vulnerabilityTask.id
      }));
    });
    return alerts;
  }
  function attackAlerts(site) {
    return (window.PlatformAttackEvents?.createForSite(site) || []).map(event => ({
      id: event.id, categoryCode: event.categoryCode, ruleId: event.ruleId, title: event.title, description: event.analysisNote,
      severity: event.severity, status: event.status, occurredAt: event.time, asset: event.target,
      assetIds: event.assetIds || [event.target.id, event.boundary.id], domain: event.target.domain,
      metric: '异常行为记录', threshold: event.analysisNote, observed: event.evidence, suggestion: event.advice,
      source: event.categoryCode === 'network_attack' ? '攻击检测记录' : '运维行为审计记录', attackEvent: event
    }));
  }
  function createForSite(site, siteIndex) {
    const index = siteIndex ?? inventory.sites.findIndex(item => item.id === site.id);
    const stamp = [taskFor(site, 'baseline')?.id || 0, taskFor(site, 'vulnerability')?.id || 0].join(':');
    const previous = siteCache.get(site.id);
    if (previous?.stamp === stamp) return previous.records.map(syncAction);
    const operational = isShanghai ? createShanghaiSiteAlerts(site) : createOperationalAlerts(site, index);
    const raw = operational.concat(architectureAlerts(site), baselineAlerts(site), attackAlerts(site));
    const present = new Set(inventory.getSiteAssets(site).map(asset => asset.templateId));
    const applicable = raw.filter(item => site.siteType !== "city" || !item.assetTemplateId || present.has(item.assetTemplateId));
    const records = Array.from(new Map(applicable.map(item => [item.id, normalize(item, site)])).values());
    siteCache.set(site.id, { stamp, records });
    return records;
  }
  function backboneAlerts() {
    if (isShanghai) return [];
    let state;
    try { state = JSON.parse(window.localStorage.getItem('network-backbone-topology-business-v1') || '{}'); } catch (_) { return []; }
    const latest = new Map();
    (Array.isArray(state?.baselines) ? state.baselines : []).filter(record => record && typeof record.assetId === 'string' && /^H94-(?:0[1-9]|1[0-2])$/.test(record.CIID)).forEach(record => latest.set(record.assetId + ':' + record.CIID, record));
    const site = { id: 'backbone', name: '传输网管网', siteType: 'backbone' };
    return Array.from(latest.values()).filter(record => record.applicable === true && Number(record.ISCHECK) === 2).map(record => normalize({
      id: 'BL-' + record.assetId + '-' + record.CIID, categoryCode: 'baseline', subtype: '配置基线', ruleId: record.CIID,
      siteId: 'backbone', siteLabel: '传输网管网', domain: 'backbone', assetIds: [record.assetId],
      asset: { id: record.assetId, name: record.IP ? 'IP：' + record.IP : '资产 ID：' + record.assetId, type: '路由器' },
      title: record.CHECKITEMNAME + '不合格', description: record.PARSE || '人工核验结果不合规',
      metric: record.CHECKITEMNAME, threshold: record.JUDGE, observed: record.PARSE || '不合规',
      suggestion: record.FIXEDPRO || '按已确认适用的核查要求整改并复核。', occurredAt: record.CTIME || '未取得',
      source: '人工基线核验', qualification: record.applicability || '已确认对该路由器适用', sourceRevision: record.id
    }, site));
  }
  function matches(alert, query) {
    return (!query.siteId || alert.siteId === query.siteId) && (!query.categoryCode || alert.categoryCode === query.categoryCode) &&
      (!query.assetId || alert.assetIds.includes(query.assetId)) && (!query.status || alert.status === query.status);
  }
  function list(query) {
    const rows = inventory.sites.flatMap((site, index) => createForSite(site, index)).concat(backboneAlerts());
    return Array.from(new Map(rows.filter(alert => matches(alert, query || {})).map(alert => [alert.id, syncAction(alert)])).values()).sort((left, right) => {
      const l = left.lastOccurredAt === '未取得' ? '' : left.lastOccurredAt, r = right.lastOccurredAt === '未取得' ? '' : right.lastOccurredAt;
      return r.localeCompare(l) || left.id.localeCompare(right.id);
    });
  }
  function get(id) { return list().find(alert => alert.id === id) || null; }
  function relatedDomainIssues(siteId, domain) { return list({ siteId, categoryCode: 'architecture' }).filter(alert => (alert.relatedDomains || [alert.domain]).includes(domain)); }
  window.addEventListener('storage', event => {
    if (event.key === observationStorageKey) {
      try {
        const saved = JSON.parse(window.localStorage.getItem(observationStorageKey) || '{}');
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) observations = saved;
      } catch (_) { /* Keep known observations usable. */ }
      siteCache.clear(); notify(''); return;
    }
    if (['communication-security-alarm-actions-v1', 'security-monitoring-demo-scan-tasks-v1', 'network-backbone-topology-business-v1'].includes(event.key) || !event.key) { siteCache.clear(); notify(''); }
  });
  window.addEventListener('platform-alarms-source-changed', () => { siteCache.clear(); notify(''); });
  window.PlatformProvinceAlarms = Object.freeze({ categories, categoryLabel, severityCodes, reasonDictionary, normalizeReason, createForSite, list, get, relatedDomainIssues, updateStatus, updateReason, syncAction });
}());
