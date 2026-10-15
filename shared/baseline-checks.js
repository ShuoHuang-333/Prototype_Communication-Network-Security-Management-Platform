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
  function rulesFor(asset) {
    const family = familyFor(asset);
    const managed = storedRules();
    const source = managed || getRuleCatalog();
    return source.filter(function (rule) {
      return rule.enabled !== false && Array.isArray(rule.applicableFamilies) && rule.applicableFamilies.includes(family);
    }).map(function (rule) {
      const fallback = getRuleCatalog().find(function (item) { return item.id === rule.id; });
      return Object.assign({}, fallback || {}, rule);
    });
  }

  function checkAsset(asset, round) {
    const seed = seedFor(asset.id + ":baseline:" + round);
    const items = rulesFor(asset).map(function (rule, index) {
      const marker = (seed + index * 11) % 23;
      const status = marker === 0 ? "pending" : (marker < 5 ? "fail" : "pass");
      return Object.assign({}, rule, { status: status, observation: status === "pending" ? "暂无可判定的采集结果" : (status === "pass" ? rule.good : rule.bad) });
    });
    const passed = items.filter(function (item) { return item.status === "pass"; }).length;
    const failed = items.filter(function (item) { return item.status === "fail"; }).length;
    const pending = items.length - passed - failed;
    const rate = passed + failed ? Math.round(passed / (passed + failed) * 1000) / 10 : null;
    return { asset: asset, items: items, passed: passed, failed: failed, pending: pending, rate: rate, state: failed ? "fail" : (pending || !items.length ? "pending" : "pass") };
  }

  function scanAsset(asset, round) {
    const family = familyFor(asset);
    const candidates = family === "server" || family === "terminal" ? hostFindings :
      (family === "firewall" || family === "security" || family === "device" ? securityFindings : networkFindings);
    const seed = seedFor(asset.id + ":vulnerability:" + round);
    const findings = candidates.filter(function (_, index) { return (seed + index * 5) % 9 < 3; });
    return { asset: asset, findings: findings, state: findings.length ? "found" : "clear" };
  }


  const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
  const resultLabels = Object.freeze({ fail: '存在不合格', pending: '待核查', pass: '全部合格' });
  const sortModes = Object.freeze([
    { id: 'rate-asc', label: '合规率由低到高' },
    { id: 'rate-desc', label: '合规率由高到低' },
    { id: 'failed-desc', label: '不合格项由高到低' },
    { id: 'failed-asc', label: '不合格项由低到高' }
  ]);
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
  window.PlatformBaselineChecks = Object.freeze({ checkAsset, scanAsset, rulesFor, getRuleCatalog, getVulnerabilityCatalog, sortRecords, sortModes, resultLabels });
}());
