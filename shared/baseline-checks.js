(function () {
  "use strict";
  const { seedFor, familyFor } = window.SecurityMonitoringDemo;
  // The following are prototype check-item examples, not a published baseline library.
  const commonRules = [
    { id: "C01", group: "身份鉴别", name: "管理账号独立使用", expected: "管理账号应能对应到具体使用人或系统。", good: "已配置独立管理账号", bad: "发现共用管理账号" },
    { id: "C02", group: "访问控制", name: "管理访问范围限制", expected: "管理入口仅允许授权网段访问。", good: "已限制为授权网段", bad: "管理入口存在宽泛放行" },
    { id: "C03", group: "安全审计", name: "操作日志上送", expected: "设备操作日志应可留存并上送审计系统。", good: "日志上送策略已启用", bad: "日志上送策略未启用" },
    { id: "C04", group: "系统配置", name: "时间同步配置", expected: "设备应配置受控时间同步源。", good: "时间同步源已配置", bad: "未配置受控时间同步源" }
  ];
  const hostRules = [
    { id: "H01", group: "身份鉴别", name: "口令复杂度策略", expected: "启用与本单位策略一致的口令复杂度控制。", good: "复杂度策略已启用", bad: "复杂度策略未启用" },
    { id: "H02", group: "系统配置", name: "非必要服务关闭", expected: "停用非业务必需的网络服务。", good: "未发现非必要服务", bad: "发现非必要服务开放" },
    { id: "H03", group: "安全防护", name: "恶意代码防护状态", expected: "按资产适用性启用恶意代码防护。", good: "防护组件已启用", bad: "防护组件未启用" },
    { id: "H04", group: "安全审计", name: "登录失败审计", expected: "记录并上送管理登录失败事件。", good: "登录失败审计已启用", bad: "登录失败审计未启用" }
  ];
  const networkRules = [
    { id: "N01", group: "管理协议", name: "安全管理协议", expected: "使用受控的加密管理协议并关闭不必要的明文管理入口。", good: "安全管理入口已配置", bad: "存在明文管理入口" },
    { id: "N02", group: "管理协议", name: "SNMP 安全配置", expected: "按设备能力使用安全版本并限制访问源。", good: "安全版本及访问源已配置", bad: "SNMP 访问源限制不足" },
    { id: "N03", group: "访问控制", name: "管理面访问策略", expected: "管理面仅允许必要的源、目的和端口。", good: "管理面策略已收敛", bad: "管理面策略范围过宽" },
    { id: "N04", group: "配置保护", name: "配置备份", expected: "保留可追溯的设备配置备份。", good: "配置备份任务已配置", bad: "配置备份任务未配置" }
  ];
  const firewallRules = [
    { id: "F01", group: "访问控制", name: "边界策略最小化", expected: "边界策略应明确源、目的、服务和业务用途。", good: "策略范围已收敛", bad: "发现宽泛放行策略" },
    { id: "F02", group: "访问控制", name: "过期策略清理", expected: "停用或清理已失效的临时策略。", good: "未发现过期策略", bad: "发现过期临时策略" },
    { id: "F03", group: "安全审计", name: "策略命中日志", expected: "关键策略应记录命中与拒绝事件。", good: "关键策略日志已启用", bad: "关键策略日志未启用" },
    networkRules[3]
  ];
  const encryptionRules = [
    { id: "E01", group: "身份鉴别", name: "证书有效性", expected: "认证证书应在有效期内且与设备身份匹配。", good: "证书状态有效", bad: "证书状态需复核" },
    { id: "E02", group: "访问控制", name: "加密通道策略", expected: "通道策略应与授权对端和业务范围一致。", good: "通道策略一致", bad: "通道策略范围过宽" },
    { id: "E03", group: "管理协议", name: "管理接口限制", expected: "仅开放必要的受控管理接口。", good: "管理接口已受控", bad: "管理接口限制不足" },
    networkRules[3]
  ];
  const securityRules = [
    { id: "S01", group: "安全防护", name: "检测策略启用", expected: "按设备职责启用适用的检测或审计策略。", good: "适用策略已启用", bad: "适用策略未启用" },
    { id: "S02", group: "安全防护", name: "规则更新状态", expected: "检测规则或特征应处于受控更新状态。", good: "更新策略正常", bad: "更新策略异常" },
    networkRules[2], networkRules[3]
  ];

  // 按规则提供可操作的核查说明；仅供前端展示，不是设备采集证据。
  const ruleGuidance = {
    C01: ['为每名管理员分配独立账号，停用共用账号并复核权限。', '查看管理账号清单及使用人映射，核对是否存在多人共用账号。'],
    C02: ['将管理入口访问范围收敛至授权管理网段，移除宽泛放行规则。', '检查管理接口访问控制配置，逐项比对授权网段。'],
    C03: ['启用操作日志记录与上送，配置审计服务器地址并检查连通性。', '检查日志策略及目标地址，核对操作记录是否留存并上送。'],
    C04: ['配置受控时间同步源并启用同步，校准设备时间。', '检查时间同步配置及同步状态，核对时间源是否受控。'],
    H01: ['按单位口令策略配置最小长度、字符组合和更换要求。', '查看系统口令策略，核对长度及复杂度要求是否启用。'],
    H02: ['确认业务依赖后停用非必要服务并关闭对应端口。', '检查运行服务及监听端口清单，与业务授权清单比对。'],
    H03: ['安装并启用适用的恶意代码防护组件，检查策略与更新状态。', '查看防护组件运行状态、策略及最近更新时间。'],
    H04: ['启用登录失败事件审计并配置日志留存及上送。', '检查审计策略和登录失败日志，核对上送配置。'],
    N01: ['启用加密管理协议，确认业务影响后关闭明文管理入口。', '检查管理协议配置及监听端口，确认明文入口是否关闭。'],
    N02: ['使用设备支持的安全版本，限制访问源并更新认证配置。', '检查 SNMP 版本、认证方式和访问源限制。'],
    N03: ['按管理业务需求收敛源地址、目的地址和服务端口。', '检查管理面访问规则，与授权管理范围逐项比对。'],
    N04: ['配置定期备份与安全存储，验证备份文件可恢复。', '查看备份任务配置、执行记录及备份文件保存情况。'],
    F01: ['梳理边界访问需求，收敛规则中的源、目的和服务范围。', '检查边界策略配置，与审批的业务访问需求比对。'],
    F02: ['复核临时策略有效期，停用或清理已过期策略。', '查看临时策略及有效期，核对是否存在过期未清理项。'],
    F03: ['为关键策略启用命中和拒绝日志，并配置日志留存。', '检查关键策略的日志选项及日志记录情况。'],
    E01: ['核实设备身份并更新异常或即将失效的认证证书。', '查看证书有效期、主体信息和设备身份是否匹配。'],
    E02: ['按授权对端和业务范围调整加密通道策略。', '检查加密通道的对端及业务配置，核对授权清单。'],
    E03: ['关闭非必要管理接口，限制管理源地址。', '检查管理接口及访问控制配置，核对开放范围。'],
    S01: ['按设备职责启用适用的检测或审计策略。', '检查检测及审计策略的启用状态和适用范围。'],
    S02: ['检查更新源与更新任务，恢复规则或特征的受控更新。', '查看规则更新配置、执行状态及最近更新时间。']
  };

  const hostFindings = [
    { id: "VUL-HOST-1", title: "操作系统安全更新缺失", suggestion: "核对设备版本和补丁计划，评估后安排更新。" },
    { id: "VUL-HOST-2", title: "远程管理组件版本风险", suggestion: "核对组件版本及厂商公告，确认适用的修复措施。" }  ];
  const networkFindings = [
    { id: "VUL-NET-1", title: "管理服务组件版本风险", suggestion: "核查设备管理服务版本并限制管理入口访问。" },
    { id: "VUL-NET-2", title: "设备固件安全更新缺失", suggestion: "核对设备型号、当前固件与厂商更新建议。" }  ];
  const securityFindings = [
    { id: "VUL-SEC-1", title: "安全设备管理组件版本风险", suggestion: "核对管理组件版本与厂商修复建议。" },
    { id: "VUL-SEC-2", title: "检测组件安全更新缺失", suggestion: "检查检测组件及其更新状态。" }  ];

  const rulesByFamily = {
    server: commonRules.concat(hostRules),
    terminal: commonRules.concat(hostRules),
    firewall: commonRules.concat(firewallRules),
    encryption: commonRules.concat(encryptionRules),
    security: commonRules.concat(securityRules),
    device: commonRules.concat(securityRules),
    router: commonRules.concat(networkRules),
    switch: commonRules.concat(networkRules),
    gateway: commonRules.concat(networkRules)
  };

  // Configured front-end compatibility scope, not a vendor-certified support
  // statement. Identity must come from the asset, never a type-wide fallback.
  const supportedSwitchModels = Object.freeze([
    Object.freeze({ vendor: '华为', model: 'S5735-L24T4S-A1' })
  ]);
  function identityText() {
    for (const value of arguments) {
      if (typeof value !== 'string' || !value.trim() || ['未取得', '—', '未知'].includes(value.trim())) continue;
      return value.trim();
    }
    return '';
  }
  function canonicalVendor(value) {
    const key = value.toLocaleLowerCase().replace(/[\s.,，。]/g, '');
    return ['华为', '华为技术有限公司', 'huawei', 'huaweitechnologiescoltd'].includes(key) ? '华为' : value;
  }
  function canonicalSwitchModel(value) {
    return value.trim().replace(/[‐‑‒–—−]/g, '-').replace(/\s*(?:接入交换机|交换机)$/, '').trim().replace(/\s+/g, '').toUpperCase();
  }
  function switchIdentity(asset) {
    const info = asset && asset.deviceInfo || {};
    return {
      vendor: canonicalVendor(identityText(info.vendor, info.manufacturer, asset && asset.vendor, asset && asset.manufacturer)),
      model: canonicalSwitchModel(identityText(info.model, info.productName, asset && asset.model, asset && asset.productName))
    };
  }
  function isDatabaseServer(asset) {
    if (!asset) return false;
    if (asset.isDatabaseServer === true || asset.databaseServer === true) return true;
    if (typeof asset.type === 'string' && /数据库/.test(asset.type) && /服务器|主机/.test(asset.type) && !/审计/.test(asset.type)) return true;
    const roles = [asset.type, asset.baselineCategory, asset.assetRole, asset.role].concat(Array.isArray(asset.roles) ? asset.roles : []);
    return roles.some(value => typeof value === 'string' && ['database', 'databaseserver', 'dbserver', '数据库', '数据库服务器', '数据库主机'].includes(value.trim().toLocaleLowerCase().replace(/[\s_-]/g, '')));
  }
  function supportFor(asset) {
    if (isDatabaseServer(asset)) return { supported: false, reason: '数据库服务器暂不支持基线核查', category: 'database' };
    const type = asset && typeof asset.type === 'string' ? asset.type : '';
    if (!type) return { supported: false, reason: '设备类型未取得', category: 'unsupported' };
    const family = familyFor(asset);
    if (family === 'router') return { supported: false, reason: '路由器暂不支持基线核查', category: 'router' };
    if (family === 'switch') {
      const identity = switchIdentity(asset);
      if (!identity.vendor || !identity.model) return { supported: false, reason: '交换机厂商或型号未取得', category: 'switch' };
      const supported = supportedSwitchModels.some(entry => entry.vendor === identity.vendor && canonicalSwitchModel(entry.model) === identity.model);
      return { supported: supported, reason: supported ? '' : '该交换机厂商型号暂不支持基线核查', category: 'switch' };
    }
    if (family === 'server' || family === 'terminal') return { supported: true, reason: '', category: 'host' };
    if (family === 'encryption' || family === 'firewall') return { supported: true, reason: '', category: family };
    return { supported: false, reason: '该设备类型暂不支持基线核查', category: 'unsupported' };
  }
  function supportsConfigurationCheck(asset) {
    const { supported, category } = supportFor(asset);
    return supported && (category === "host" || category === "switch");
  }
  function getRuleCatalog() {
    const catalog = new Map();
    Object.entries(rulesByFamily).forEach(function ([family, rules]) {
      rules.forEach(function (rule) {
        if (!catalog.has(rule.id)) catalog.set(rule.id, Object.assign({}, rule, { applicableFamilies: [] }));
        catalog.get(rule.id).applicableFamilies.push(family);
      });
    });
    return Array.from(catalog.values());
  }
  function storedRules() {
    if (window.PlatformBaselineGovernance) return window.PlatformBaselineGovernance.read().rules;
    try {
      const state = JSON.parse(window.localStorage.getItem("communication-security-baseline-governance-v1") || "null");
      return state && Array.isArray(state.rules) ? state.rules : null;
    } catch (_) { return null; }
  }
  function rulesFor(asset, catalog) {
    if (!supportFor(asset).supported) return [];
    const family = familyFor(asset);
    const source = catalog || storedRules() || getRuleCatalog();
    return source.filter(function (rule) {
      return rule.enabled !== false && Array.isArray(rule.applicableFamilies) && rule.applicableFamilies.includes(family);
    }).map(function (rule) {
      const fallback = getRuleCatalog().find(function (item) { return item.id === rule.id; });
      const guidance = ruleGuidance[rule.id];
      return Object.assign({}, fallback || {}, guidance ? { remediation: guidance[0], method: guidance[1] } : {}, rule);
    });
  }

  function checkAsset(asset, round, catalog) {
    const support = supportFor(asset);
    const seed = seedFor(asset.id + ":baseline:" + round);
    const items = rulesFor(asset, catalog).map(function (rule, index) {
      const marker = (seed + index * 11) % 23;
      const status = marker < 5 ? "fail" : "pass";
      return Object.assign({}, rule, { status: status, observation: status === "pass" ? rule.good : rule.bad });
    });
    const passed = items.filter(function (item) { return item.status === "pass"; }).length;
    const failed = items.filter(function (item) { return item.status === "fail"; }).length;
    const rate = passed + failed ? Math.round(passed / (passed + failed) * 1000) / 10 : null;
    return { asset: asset, items: items, passed: passed, failed: failed, pending: 0, rate: rate, state: !items.length ? "na" : (failed ? "fail" : "pass"), support: support };
  }

  function scanAsset(asset, round) {
    const family = familyFor(asset);
    const candidates = family === "server" || family === "terminal" ? hostFindings :
      (family === "firewall" || family === "security" || family === "device" ? securityFindings : networkFindings);
    const seed = seedFor(asset.id + ":vulnerability:" + round);
    const findings = candidates.filter(function (_, index) { return (seed + index * 5) % 9 < 3; });
    return { asset: asset, findings: findings, state: findings.length ? "found" : "clear" };
  }

  function taskDeviceResult(asset, round, catalog) {
    const { items, passed, failed, pending, rate, state } = checkAsset(asset, round, catalog);
    return { assetId: asset.id, assetName: asset.name, status: 'success', result: { items, passed, failed, pending, rate, state } };
  }

  const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
  const resultLabels = Object.freeze({ fail: '存在不合规', pass: '全部合规', failed: '核查失败', na: '无适用项' });
  const sortModes = Object.freeze([
    { id: 'rate-asc', label: '合规率由低到高' },
    { id: 'rate-desc', label: '合规率由高到低' },
    { id: 'failed-desc', label: '不合规项由高到低' },
    { id: 'failed-asc', label: '不合规项由低到高' }
  ]);

  // One field contract for monitoring and portrait check details. Missing source
  // fields stay missing when no guidance is configured; descriptions do not
  // represent collected device evidence.
  function detailText(item, fields) {
    for (const field of fields) {
      const value = item && item[field];
      if (value !== undefined && value !== null && String(value).trim() !== '') return String(value);
    }
    return '未取得';
  }
  function detailStatusLabel(item) {
    return item && item.status === 'pass' ? '合格' : item && item.status === 'fail' ? '不合格' : '—';
  }
  function detailCellValues(item) {
    return [
      detailText(item, ['name']),
      detailText(item, ['group']),
      detailStatusLabel(item),
      detailText(item, ['summary', 'expected']),
      detailText(item, ['checkpointResult', 'observation']),
      detailText(item, ['remediation', 'repairSuggestion']),
      detailText(item, ['method', 'detectionMethod'])
    ];
  }
  function getDetailColumnDefinitions() {
    return [
      { label: '序号', controls: false },
      { label: '检查项名称', key: 'name', value: item => detailCellValues(item)[0], filterKind: 'enum', sortable: true },
      { label: '检查项类型', key: 'group', value: item => detailCellValues(item)[1], filterKind: 'enum' },
      { label: '核查项状态', key: 'status', value: detailStatusLabel, filterKind: 'enum', sortable: true, kind: 'number', sortValue: item => item.status === 'fail' ? 0 : item.status === 'pass' ? 1 : null },
      { label: '核查项简述', key: 'summary', value: item => detailCellValues(item)[3], filterKind: 'text' },
      { label: '检查点结果', key: 'checkpointResult', value: item => detailCellValues(item)[4], filterKind: 'text' },
      { label: '修复建议', key: 'remediation', value: item => detailCellValues(item)[5], filterKind: 'text' },
      { label: '检测方法', key: 'method', value: item => detailCellValues(item)[6], filterKind: 'text' }
    ];
  }
  function nullableCompare(left, right, descending) {
    const l = Number.isFinite(left), r = Number.isFinite(right);
    if (!l || !r) return l === r ? 0 : l ? -1 : 1;
    return descending ? right - left : left - right;
  }
  function exactRate(record) {
    const denominator = record.passed + record.failed;
    return Number.isFinite(denominator) && denominator > 0 ? record.passed / denominator : null;
  }
  function sortRecords(records, mode) {
    const selected = sortModes.some(item => item.id === mode) ? mode : 'failed-desc';
    const tie = (left, right) => collator.compare(left.asset.type, right.asset.type) || collator.compare(left.asset.name, right.asset.name) || collator.compare(left.asset.id, right.asset.id);
    return records.slice().sort((left, right) => {
      let result = 0;
      if (selected.startsWith('rate-')) result = nullableCompare(exactRate(left), exactRate(right), selected.endsWith('desc'));
      else result = nullableCompare(left.failed, right.failed, selected.endsWith('desc'));
      return result || tie(left, right);
    });
  }
  function getVulnerabilityCatalog() {
    const families = {
      server: hostFindings,
      terminal: hostFindings,
      firewall: securityFindings,
      security: securityFindings,
      device: securityFindings,
      encryption: networkFindings,
      switch: networkFindings,
      router: networkFindings,
      gateway: networkFindings
    };
    const catalog = new Map();
    Object.entries(families).forEach(function ([family, items]) {
      items.forEach(function (item) {
        if (!catalog.has(item.id)) catalog.set(item.id, Object.assign({}, item, { applicableFamilies: [] }));
        catalog.get(item.id).applicableFamilies.push(family);
      });
    });
    return Array.from(catalog.values());
  }
  window.PlatformBaselineChecks = Object.freeze({ checkAsset, scanAsset, taskDeviceResult, rulesFor, getRuleCatalog, getVulnerabilityCatalog, sortRecords, sortModes, resultLabels, getDetailColumnDefinitions, detailStatusLabel, detailCellValues, supportFor, supportsConfigurationCheck, supportedSwitchModels, switchIdentity });
}());
