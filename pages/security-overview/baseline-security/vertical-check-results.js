(function () {
  "use strict";
  const { inventory, familyFor, escapeHtml } = window.SecurityMonitoringDemo;
  const { resultLabels } = window.PlatformBaselineChecks;
  const layers = window.PlatformContentLayers;
  const table = document.querySelector("[data-vertical-table]");
  const layer = document.querySelector("[data-vertical-detail]");
  const reportBody = layer.querySelector("[data-vertical-report]");
  const closeButton = layer.querySelector("button[data-vertical-close]");

  // Local report fixtures model the reference report's findings and counts.
  const unrestrictedPolicy = {
    sourceStartIp: "0.0.0.0", sourceEndIp: "0.0.0.0",
    destinationStartIp: "0.0.0.0", destinationEndIp: "0.0.0.0",
    protocol: "全部", action: "明文",
    sourceStartPort: 1, sourceEndPort: 65535, destinationStartPort: 1, destinationEndPort: 65535
  };
  const reportsByAsset = {
    "fuzhou-asset-encryption-01": {
      checkedAt: "2026-11-26 09:00:00", ip: "192.0.2.11", passed: 13,
      tunnels: [{ peer: "宁德市公司 · 纵向加密装置 A", peerIp: "198.51.100.11", violation: "存在明通隧道" }],
      policies: [
        { ...unrestrictedPolicy, peer: "宁德市公司 · 纵向加密装置 B", peerIp: "198.51.100.12", violation: "密通隧道下存在明通策略" },
        { ...unrestrictedPolicy, peer: "宁德市公司 · 纵向加密装置 B", peerIp: "198.51.100.12", violation: "端口范围过大" },
        { ...unrestrictedPolicy, peer: "三明市公司 · 纵向加密装置 A", peerIp: "203.0.113.21", sourceStartIp: "192.0.2.1", sourceEndIp: "192.0.2.254", destinationStartIp: "203.0.113.1", destinationEndIp: "203.0.113.254", action: "加密", violation: "端口范围过大" },
        { ...unrestrictedPolicy, peer: "三明市公司 · 纵向加密装置 B", peerIp: "203.0.113.22", sourceStartIp: "192.0.2.1", sourceEndIp: "192.0.2.254", destinationStartIp: "203.0.113.1", destinationEndIp: "203.0.113.254", protocol: "TCP", action: "加密", sourceStartPort: 1024, sourceEndPort: 1024, destinationStartPort: 443, destinationEndPort: 443, violation: "IP 地址范围过大" }
      ],
      related: [
        { ...unrestrictedPolicy, peer: "泉州市公司 · 纵向加密装置 A", peerIp: "203.0.113.31", tunnelViolation: "存在明通隧道", violation: "端口范围过大" }
      ]
    },
    "ningde-asset-encryption-02": {
      checkedAt: "2026-11-26 09:05:00", ip: "198.51.100.12", passed: 12,
      tunnels: [], policies: [], related: []
    },
    "sanming-asset-encryption-02": { checkedAt: "2026-11-26 09:10:00", ip: "203.0.113.22", state: "failed" }
  };
  const encryptionAssets = inventory.sites.flatMap(site => inventory.getSiteAssets(site))
    .filter(asset => familyFor(asset) === "encryption");
  const shanghaiReports = new Map();
  if (inventory.region === "shanghai") {
    const known = new Map(encryptionAssets.map(asset => [asset.siteId, asset]));
    const peer = siteId => ({ peer: known.get(siteId).name, peerIp: known.get(siteId).ip });
    const results = {
      "shanghai-ict": {
        passed: 13,
        tunnels: [{ ...peer("xintong-backup"), violation: "存在明通隧道" }],
        policies: [{ ...unrestrictedPolicy, ...peer("pudong-base"), violation: "端口范围过大" }],
        related: [{ ...unrestrictedPolicy, ...peer("urban-base"), tunnelViolation: "存在明通隧道", violation: "端口范围过大" }]
      },
      "shanghai-dispatch": { passed: 12, tunnels: [], policies: [], related: [] },
      "xintong-backup": { passed: 12, tunnels: [], policies: [], related: [] },
      "pudong-base": { passed: 11, tunnels: [], policies: [], related: [] },
      "urban-base": { state: "failed" }
    };
    encryptionAssets.forEach(asset => {
      shanghaiReports.set(asset.id, { checkedAt: "2026-11-30 09:20:00", ip: asset.ip, ...results[asset.siteId] });
    });
  }
  const records = encryptionAssets.map(asset => {
      const report = shanghaiReports.get(asset.id) || reportsByAsset[asset.id];
      const failed = report?.tunnels ? report.tunnels.length + report.policies.length + report.related.length * 2 : null;
      const rate = failed === null ? null : 100 * report.passed / (report.passed + failed);
      const state = report?.state ?? (failed === null ? "na" : failed ? "fail" : "pass");
      return { asset, report, failed, rate, state };
    });
  const statusLabel = row => row.state === "na" ? "未取得" : resultLabels[row.state];
  const columns = window.TableColumnControls.create([
    { label: "序号", controls: false },
    { label: "所属节点", value: row => row.asset.site, filterKind: "enum" },
    { label: "设备类型", value: row => row.asset.type, filterKind: "enum" },
    { label: "设备名称", value: row => row.asset.name, filterKind: "text" },
    { label: "核查结果", value: statusLabel, filterKind: "enum" },
    { label: "不合规项", key: "failed", kind: "number", filterKind: false, sortable: true },
    { label: "基线合规率", key: "rate", kind: "number", filterKind: false, sortable: true },
    { label: "操作", controls: false }
  ], { defaultSort: { index: 5, direction: "desc" } });

  function renderRows() {
    const visible = columns.apply(records);
    table.tHead.outerHTML = columns.header();
    table.tBodies[0].innerHTML = visible.length ? visible.map(({ asset, failed, rate, state }, index) => {
      const label = statusLabel({ state });
      const tone = { fail: "danger", pass: "success", failed: "warning" }[state];
      const status = tone ? '<span class="status-tag status-tag--' + tone + '">' + label + '</span>' : label;
      return '<tr><td>' + (index + 1) + '</td><td>' + escapeHtml(asset.site) + '</td><td>' + escapeHtml(asset.type) +
        '</td><td class="monitor-asset-name">' + escapeHtml(asset.name) + '</td><td>' + status + '</td><td>' + (failed ?? "—") +
        '</td><td>' + (rate === null ? "—" : rate.toFixed(1) + "%") + '</td><td><button class="monitor-link" type="button" data-vertical-open="' +
        escapeHtml(asset.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="8">当前筛选条件下没有纵向设备。</td></tr>';
    document.querySelector("[data-vertical-count]").textContent = "显示 " + visible.length + " / " + records.length + " 台";
    columns.bind(table, renderRows);
    layers.paginate(table, { label: "纵向核查结果分页" }).update(true);
  }

  const tunnelColumns = [["隧道名称", "tunnel"], ["违规类型", "violation"]];
  const policyColumns = [
    tunnelColumns[0],
    ["源起始 IP", "sourceStartIp"], ["源终止 IP", "sourceEndIp"],
    ["目的起始 IP", "destinationStartIp"], ["目的终止 IP", "destinationEndIp"],
    ["协议", "protocol"], ["处理方式", "action"],
    ["源起始端口", "sourceStartPort"], ["源结束端口", "sourceEndPort"],
    ["目的起始端口", "destinationStartPort"], ["目的结束端口", "destinationEndPort"],
    tunnelColumns[1]
  ];
  const targetLabel = (name, ip) => ip ? name + "（" + ip + "）" : name;

  function reportSection(title, summary, fields, rows, target) {
    const headers = fields.map(([label]) => '<th scope="col">' + label + '</th>').join("");
    const content = rows.length ? rows.map(row => {
      const peer = targetLabel(row.peer, row.peerIp);
      const annotation = row.tunnelViolation ? "【" + row.tunnelViolation + "】" : "";
      const tunnel = fields.length === 2
        ? escapeHtml(target + " — " + peer)
        : '<span>' + escapeHtml(target) + '</span><br>' + escapeHtml("— " + peer + annotation);
      const cells = fields.map(([, key]) => '<td>' + (key === "tunnel" ? tunnel : escapeHtml(row[key] ?? "—")) + '</td>');
      return '<tr>' + cells.join("") + '</tr>';
    }).join("") : '<tr><td class="monitor-empty" colspan="' + fields.length + '">未发现相关问题。</td></tr>';
    return '<section class="vertical-report-section" aria-label="' + title + '"><header><h4>' + title + '</h4><p>' + summary +
      '</p></header><div class="monitor-table-scroll"><table class="monitor-table vertical-report-table" aria-label="' + title + '">' +
      '<thead><tr>' + headers + '</tr></thead><tbody>' + content + '</tbody></table></div></section>';
  }

  function policySummary(policies) {
    const counts = new Map();
    policies.forEach(({ violation }) => counts.set(violation, (counts.get(violation) || 0) + 1));
    const byType = Array.from(counts, ([label, count]) => label + " " + count + " 条").join("，");
    return policies.length + " 条问题策略" + (byType ? "，其中" + byType : "");
  }

  function openDetail(record, trigger) {
    const { asset, report, state } = record;
    const target = targetLabel(asset.name, report?.ip || asset.networkInfo?.managementIp || asset.ip);
    const information = '<dl class="monitor-dl vertical-report-meta"><dt>核查时间</dt><dd>' + escapeHtml(report?.checkedAt || "未取得") +
      '</dd><dt>核查对象</dt><dd>' + escapeHtml(target) + '（共 1 台）</dd></dl>';
    const sections = report?.tunnels ? [
      reportSection("问题隧道", report.tunnels.length + " 条问题隧道", tunnelColumns, report.tunnels, target),
      reportSection("问题策略", policySummary(report.policies), policyColumns, report.policies, target),
      reportSection("问题隧道及关联策略", report.related.length + " 条问题隧道，" + policySummary(report.related), policyColumns, report.related, target)
    ].join("") : '<p class="monitor-empty">' + (state === "failed" ? "本次核查失败，暂无报表。" : "尚未取得该设备的纵向核查报表。") + '</p>';
    reportBody.innerHTML = information + sections;
    reportBody.querySelectorAll("table").forEach(reportTable => {
      layers.paginate(reportTable, { label: reportTable.getAttribute("aria-label") + "分页" });
    });
    reportBody.scrollTop = 0;
    columns.close(false);
    layers.open(layer, { trigger, focus: closeButton });
  }

  table.addEventListener("click", event => {
    const trigger = event.target.closest("[data-vertical-open]");
    const record = trigger && records.find(row => row.asset.id === trigger.dataset.verticalOpen);
    if (record) openDetail(record, trigger);
  });
  document.querySelectorAll("[data-vertical-close]").forEach(button => button.addEventListener("click", () => layers.close(layer)));
  document.querySelector("[data-vertical-reset]").addEventListener("click", () => {
    columns.close(false);
    columns.reset();
    renderRows();
  });
  document.querySelectorAll("[data-baseline-view]").forEach(button => button.addEventListener("click", () => columns.close(false)));
  renderRows();
}());
