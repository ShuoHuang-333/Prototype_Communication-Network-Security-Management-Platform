/* Local, deterministic interaction fixtures. These are not acquired device readings.
 * See docs/安全态势分析/通用资料/原型实现说明.md for source and calculation boundaries.
 * All summaries, charts, lists and exports derive from these same records.
 */
(function () {
  "use strict";
  const inventory = window.PlatformSiteInventory;
  const DAY = 86400000;
  const end = Date.parse("2026-10-07T00:00:00+08:00");
  const dates = Array.from({ length: 180 }, (_, i) => new Date(end - (179 - i) * DAY + 8 * 3600000).toISOString().slice(0, 10));
  const severities = ["紧急", "重要", "一般", "告知"];
  const attackTypes = ["扫描探测", "口令攻击", "漏洞利用", "恶意代码", "异常外联"];
  const sites = inventory.sites;
  const assets = sites.flatMap(site => inventory.getSiteAssets(site));
  const hash = value => Array.from(String(value)).reduce((v, c) => (v * 31 + c.charCodeAt(0)) >>> 0, 13);
  const siteLabel = id => inventory.getSiteLabel(sites.find(s => s.id === id));
  const assetMap = new Map(assets.map(a => [a.id, a]));
  const dimensions = { architecture: "网络架构", baseline: "资产基线", policy: "纵密策略" };
  const checks = [];
  const rules = {
    login: ["远程登录控制", "禁止 root 远程直接登录", "允许 root 远程直接登录", "按批准基线禁止 root 远程直接登录，保留受控运维通道"],
    password: ["口令策略", "满足账户口令复杂度和有效期要求", "口令有效期未设置", "按适用要求设置口令策略并复核"],
    audit: ["日志审计", "启用审计并保留规定期限日志", "审计保留期限未达要求", "启用相应审计，补齐日志保留与转存配置"],
    service: ["服务开放", "仅开放批准业务所需服务", "存在未批准服务", "核对业务后停用多余服务，保留变更记录"],
    timeout: ["会话超时", "会话空闲超时不超过批准上限", "空闲会话超时未设置", "设置空闲会话超时并验证运维业务"],
    plaintext: ["明文处理方式", "应加密业务采用加密处理", "应加密业务配置为明文", "核对业务及批准例外后调整处理方式，复核命中流量"],
    scope: ["保护范围", "地址、端口与协议在批准范围内", "端口范围超出批准要求", "核对业务依赖，按批准范围收敛策略"],
    direction: ["传输方向", "传输方向符合批准业务要求", "双向配置超出批准方向", "核对通信方向并调整策略，验证业务可用性"]
  };
  function addCheck(asset, dimension, key, rule, objectName) {
    checks.push({ id: dimension + ":" + asset.id + ":" + key, assetId: asset.id, siteId: asset.siteId, type: asset.type,
      dimension, ruleKey: key, name: rule[0], expected: rule[1], actual: rule[2], suggestion: rule[3],
      objectName: objectName || asset.name, version: "2026.09", owner: dimension === "baseline" ? "设备运维班" : "通信运维班" });
  }
  assets.forEach(asset => {
    const host = /服务器|终端/.test(asset.type);
    (host ? ["login", "password", "audit", "service", "timeout"] : ["password", "audit", "timeout"]).forEach(key => addCheck(asset, "baseline", key, rules[key]));
    if (/纵向加密/.test(asset.type)) ["plaintext", "scope", "direction"].forEach((key, i) => {
      addCheck(asset, "policy", key, rules[key], asset.name + " / 策略 P0" + (i + 21));
    });
  });
  sites.forEach(site => {
    const local = inventory.getSiteAssets(site);
    const anchor = local.find(a => a.templateId === "encryption-01");
    if (!anchor) return;
    [
      ["encryption", "纵密部署", "按适用规则部署纵密并置于保护路径", "经核验存在应部署位置缺失", "核验实物、业务路径和适用要求，补齐防护部署"],
      ["firewall", "边界防护部署", "在要求的安全边界部署防护设备", "边界防护设备部署不符合要求", "核对边界要求和实物部署，补齐防护"],
      ["isolation", "安全域隔离", "域间连接符合适用隔离要求", "连接方式与批准架构不一致", "核对安全域及连接证据，按批准方案调整"],
      ["path", "受控防护路径", "业务访问经过规定防护节点", "已确认访问绕过受控防护节点", "核对访问路径与授权范围，调整为受控路径"],
      ["logging", "审计部署", "适用位置具备规定审计能力", "已确认适用位置缺少审计能力", "核验适用要求，补齐日志审计能力"]
    ].forEach(rule => addCheck(anchor, "architecture", rule[0], rule.slice(1), siteLabel(site.id) + " / 防护位置 " + rule[0].toUpperCase()));
  });
  function status(check, index) {
    const seed = hash(check.id);
    if (seed % 43 === 0) return "fail";
    const n = (seed + Math.floor((index + seed % 9) / 6) * 11) % 100;
    if (n < 3) return "pending";
    if (n < 5 && check.dimension === "baseline") return "unsupported";
    if (n < 8) return "stale";
    if (n < 16) return "fail";
    return "pass";
  }
  const stateNames = { pass: "合格", fail: "不合格", pending: "待核查", unsupported: "无法执行", stale: "结果过期" };
  function complianceSnapshot(list, index) {
    const counts = { pass: 0, fail: 0, pending: 0, unsupported: 0, stale: 0 };
    list.forEach(c => counts[status(c, index)]++);
    const valid = counts.pass + counts.fail;
    return { ...counts, total: list.length, valid, rate: valid ? counts.pass / valid * 100 : null, coverage: list.length ? valid / list.length * 100 : null };
  }
  function riskRows(list, index, startIndex) {
    return list.filter(c => status(c, index) === "fail").map(c => {
      let first = index;
      while (first > 0 && status(c, first - 1) === "fail") first--;
      const h = hash(c.id);
      const repeat = dates.slice(0, first).some((_, i) => status(c, i) === "fail");
      return { ...c, severity: h % 17 === 0 ? "紧急" : h % 3 ? "重要" : "一般", first, days: index - first + 1,
        newInPeriod: first >= startIndex, repeat, overdue: index - first + 1 > 4,
        stage: h % 3 ? "待整改" : "整改中", evidence: "核查记录 CH-" + (h % 100000),
        date: dates[index], hits: c.dimension === "policy" ? (h % 80) * (index - startIndex + 1) : null };
    }).sort((a, b) => severities.indexOf(a.severity) - severities.indexOf(b.severity) || b.days - a.days || a.id.localeCompare(b.id));
  }
  function operation(asset, index) {
    const n = hash(asset.id + ":" + index);
    const unknown = n % 31 === 0 ? 1440 : n % 9 === 0 ? 60 : 0;
    const offline = unknown === 1440 ? 0 : Math.min(1440 - unknown, n % 37 === 0 ? 1440 : n % 19 === 0 ? 30 + n % 150 : 0);
    return { online: 1440 - unknown - offline, offline, unknown, episodes: offline ? 1 + n % 3 : 0 };
  }
  const alerts = [];
  const events = [];
  dates.forEach((date, index) => {
    assets.forEach(asset => {
      const n = hash(asset.id + "alert" + index);
      if (n % 29 !== 0) return;
      alerts.push({ id: "AL-" + index + "-" + asset.id, assetId: asset.id, siteId: asset.siteId, date, index,
        severity: severities[n % 4], name: /纵向加密/.test(asset.type) ? "业务通信状态异常" : "设备运行状态异常",
        recovered: n % 7 === 0 ? null : index + 1 + n % 6 });
    });
    sites.forEach(site => {
      const local = inventory.getSiteAssets(site);
      const n = hash(site.id + "event" + index);
      const count = 1 + n % 6 + (index % 29 === 17 ? 5 : 0);
      for (let i = 0; i < count; i++) {
        const h = hash(n + ":" + i);
        const target = local[h % local.length];
        const source = ["192.0.2.", "198.51.100.", "203.0.113."][h % 3] + (1 + h % 45);
        const severity = h % 43 === 0 ? "紧急" : h % 11 === 0 ? "重要" : h % 5 === 0 ? "告知" : "一般";
        events.push({ id: "AT-" + date.replaceAll("-", "") + "-" + site.id + "-" + (i + 1), date, index, siteId: site.id,
          assetId: target.id, type: attackTypes[h % 5], source, severity, hour: h % 24,
          minute: h % 60, evidence: h % 7 === 0 ? "部分缺失" : "日志完整", outcome: ["检测到", "已阻断", "未知"][h % 3],
          stage: ["待研判", "处理中", "待复核", "处置完成"][h % 4], alarmCount: 2 + h % 9,
          relatedId: h % 9 === 0 ? local[(h + 1) % local.length].id : "", keyAsset: /服务器/.test(target.type) });
      }
    });
  });
  const objects = assets.flatMap(asset => {
    const h = hash(asset.id);
    let definitions;
    if (/服务器|终端/.test(asset.type)) definitions = [
      ["CPU0", "CPU 利用率", "%", 80, "CPU_STATUS.CPU_RATE"],
      ["CPU1", "CPU 利用率", "%", 80, "CPU_STATUS.CPU_RATE"]
    ];
    else if (/纵向加密/.test(asset.type)) definitions = [["业务通信", "明文数据量", "（原始值）", null, "VEAD_TRAFFIC.PLAINTEXT_DATA_VOLUME"]];
    else if (/交换机|路由器/.test(asset.type)) definitions = Array.from({ length: /交换机/.test(asset.type) ? 48 : 8 }, (_, i) => ["GE1/0/" + (i + 1), "发送流量", "MB", null, "NETIF_RUNNING_STATUS.OUT_BYTES（周期差值）"]);
    else definitions = [["设备", "暂无适用指标", "", null, ""]];
    return definitions.map((d, i) => ({ id: asset.id + ":object:" + i, assetId: asset.id, siteId: asset.siteId, name: d[0], metric: d[1], unit: d[2], threshold: d[3], source: d[4], seed: h + i * 23, available: !!d[4] }));
  });
  function reading(object, index) {
    if (!object.available || (object.seed + index) % 23 === 0) return null;
    const n = hash(object.id + index);
    if (object.unit === "%") return Math.min(99, 32 + n % 38 + ((index + object.seed) % 13 < 2 ? 22 : 0));
    if (object.metric === "明文数据量") return 1000 + n % 240000;
    return Math.round((20 + n % 2300) / 10) / 10;
  }
  function objectSummary(object, indices) {
    const values = indices.map(i => reading(object, i)).filter(v => v !== null).sort((a, b) => a - b);
    const breaches = object.threshold === null ? 0 : values.filter(v => v > object.threshold).length;
    let longest = 0, run = 0;
    indices.forEach(i => { const v = reading(object, i); run = v !== null && object.threshold !== null && v > object.threshold ? run + 1 : 0; longest = Math.max(longest, run); });
    return { valid: values.length, expected: indices.length, p95: values.length ? values[Math.ceil(values.length * .95) - 1] : null,
      peak: values.length ? values[values.length - 1] : null, breaches, longest };
  }
  function range(from, to) { return dates.map((d, i) => d >= from && d <= to ? i : -1).filter(i => i !== -1); }
  window.SituationData = Object.freeze({ dates, sites, assets, assetMap, hash, siteLabel, dimensions, checks, status, stateNames,
    complianceSnapshot, riskRows, operation, alerts, events, objects, reading, objectSummary, severities, attackTypes, range });
}());
