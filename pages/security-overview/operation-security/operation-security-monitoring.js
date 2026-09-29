(function () {
  "use strict";
  const demo = window.SecurityMonitoringDemo;
  const { inventory, escapeHtml, seedFor, familyFor } = demo;
  let site = demo.getInitialSite();
  let records = [];
  let selectedId = "";

  function makeRecord(asset) {
    const seed = seedFor(asset.id);
    const family = familyFor(asset);
    const online = seed % 29 !== 0;
    const cpu = 18 + seed % 67;
    const memory = 27 + Math.floor(seed / 7) % 66;
    const disk = 35 + Math.floor(seed / 11) % 58;
    let metrics;
    let features;
    if (family === "server" || family === "terminal") {
      metrics = [{ label: "CPU 利用率", value: cpu, unit: "%" }, { label: "内存利用率", value: memory, unit: "%" }, { label: "磁盘利用率", value: disk, unit: "%" }];
      features = [{ label: "关键进程", value: "正常" }, { label: "管理连接", value: 2 + seed % 11 + " 个" }];
    } else if (family === "switch" || family === "router" || family === "gateway") {
      metrics = [{ label: "端口在线率", value: 84 + seed % 17, unit: "%" }, { label: "接口丢包率", value: Math.round((seed % 9) * 0.1 * 10) / 10, unit: "%" }, { label: "CPU 利用率", value: cpu, unit: "%" }];
      features = [{ label: "上联状态", value: seed % 13 === 0 ? "需关注" : "正常" }, { label: "活动端口", value: 12 + seed % 35 + " 个" }];
    } else if (family === "firewall") {
      metrics = [{ label: "CPU 利用率", value: cpu, unit: "%" }, { label: "会话利用率", value: 26 + seed % 68, unit: "%" }, { label: "内存利用率", value: memory, unit: "%" }];
      features = [{ label: "策略加载", value: "已加载" }, { label: "关键接口", value: "正常" }];
    } else if (family === "encryption") {
      metrics = [{ label: "加密通道在线率", value: 85 + seed % 16, unit: "%" }, { label: "CPU 利用率", value: cpu, unit: "%" }, { label: "内存利用率", value: memory, unit: "%" }];
      features = [{ label: "设备认证", value: "正常" }, { label: "已建通道", value: 2 + seed % 7 + " 条" }];
    } else {
      metrics = [{ label: "CPU 利用率", value: cpu, unit: "%" }, { label: "内存利用率", value: memory, unit: "%" }, { label: "事件处理能力使用率", value: 22 + seed % 68, unit: "%" }];
      features = [{ label: "采集 / 检测任务", value: "运行中" }, { label: "上送状态", value: "正常" }];
    }
    const attention = online && (metrics.some(function (metric) { return metric.label !== "接口丢包率" && metric.label !== "端口在线率" && metric.label !== "加密通道在线率" && metric.value >= 80; }) || features.some(function (feature) { return feature.value === "需关注"; }));
    return { asset: asset, online: online, metrics: metrics, features: features, attention: attention };
  }

  function kpi(label, value, hint, color) {
    return '<article class="monitor-kpi"><div><span class="monitor-kpi__label">' + label + '</span><strong class="monitor-kpi__value ' + (color || "") + '">' + value + '</strong></div><span class="monitor-kpi__hint">' + hint + '</span></article>';
  }

  function renderKpis() {
    const online = records.filter(function (record) { return record.online; }).length;
    const attention = records.filter(function (record) { return record.attention; }).length;
    document.querySelector("[data-operation-kpis]").innerHTML = kpi("拓扑资产", records.length + " 台", "当前区域全部资产") + kpi("在线资产", online + " 台", "运行状态", "is-primary") + kpi("离线资产", records.length - online + " 台", "运行状态", records.length - online ? "is-error" : "") + kpi("指标需关注", attention + " 台", "按页面关注条件", "is-warning");
  }

  function renderTypes() {
    const select = document.querySelector("[data-operation-type]");
    const current = select.value;
    const types = Array.from(new Set(records.map(function (record) { return record.asset.type; }))).sort();
    select.innerHTML = '<option value="">全部类型</option>' + types.map(function (type) { return '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + '</option>'; }).join("");
    if (types.includes(current)) select.value = current;
  }

  function primaryMetrics(record) {
    if (!record.online) return '<span style="color:var(--color-text-secondary)">—（离线，无运行指标）</span>';
    return '<span class="operation-primary-metrics">' + record.metrics.slice(0, 2).map(function (metric) { return '<span>' + escapeHtml(metric.label) + ' <strong>' + metric.value + metric.unit + '</strong></span>'; }).join("") + '</span>';
  }

  function renderRows() {
    const search = document.querySelector("[data-operation-search]").value.trim().toLowerCase();
    const type = document.querySelector("[data-operation-type]").value;
    const state = document.querySelector("[data-operation-state]").value;
    const visible = records.filter(function (record) { return (!search || record.asset.name.toLowerCase().includes(search)) && (!type || record.asset.type === type) && (!state || (record.online ? "online" : "offline") === state); });
    document.querySelector("[data-operation-count]").textContent = "显示 " + visible.length + " / " + records.length + " 台";
    document.querySelector("[data-operation-rows]").innerHTML = visible.length ? visible.map(function (record, index) {
      return '<tr' + (selectedId === record.asset.id ? ' class="is-selected"' : '') + '><td>' + (index + 1) + '</td><td>' + escapeHtml(record.asset.type) + '</td><td class="monitor-asset-name">' + escapeHtml(record.asset.name) + '</td><td><span class="monitor-state ' + (record.online ? '' : 'is-offline') + '">' + (record.online ? "在线" : "离线") + '</span></td><td>' + primaryMetrics(record) + '</td><td><button type="button" class="monitor-link" data-operation-open="' + escapeHtml(record.asset.id) + '">查看详情</button></td></tr>';
    }).join("") : '<tr><td colspan="6" class="monitor-empty">当前筛选条件下没有资产。可重置筛选后查看全部拓扑资产。</td></tr>';
  }

  function renderDetail() {
    const record = records.find(function (item) { return item.asset.id === selectedId; });
    const host = document.querySelector("[data-operation-detail]");
    if (!record) { host.innerHTML = '<p class="operation-note">从左侧资产列表选择一台设备查看运行数据。</p>'; return; }
    const asset = record.asset;
    const status = '<span class="monitor-state ' + (record.online ? '' : 'is-offline') + '">' + (record.online ? "在线" : "离线") + '</span>';
    const overview = '<h4 class="operation-detail__name">' + escapeHtml(asset.name) + '</h4><div class="operation-detail__type">' + escapeHtml(asset.type) + ' · ' + escapeHtml(asset.site) + '</div><div class="operation-detail__section"><dl class="monitor-dl"><dt>在线状态</dt><dd>' + status + '</dd><dt>所属安全域</dt><dd>' + escapeHtml(({ service: "网管服务器域", operations: "网管终端域", gateway: "网关网元域" })[asset.domain] || "未定义") + '</dd><dt>指标范围</dt><dd>按设备类型展示适用指标</dd></dl></div>';
    if (!record.online) { host.innerHTML = overview + '<div class="operation-detail__section"><h4>运行指标</h4><p class="operation-note">该设备当前显示为离线，不能将缺失的 CPU、内存或端口数据记作 0。</p></div>'; return; }
    const metrics = '<div class="operation-detail__section"><h4>关键运行指标</h4>' + record.metrics.map(function (metric) {
      const width = metric.label === "接口丢包率" ? Math.min(100, metric.value * 20) : metric.value;
      return '<div class="operation-metric"><span class="operation-metric__label">' + escapeHtml(metric.label) + '</span><span class="operation-metric__bar"><span style="width:' + width + '%"></span></span><span class="operation-metric__value">' + metric.value + metric.unit + '</span></div>';
    }).join("") + '</div>';
    const features = '<div class="operation-detail__section"><h4>设备类型专属状态</h4>' + record.features.map(function (feature) { return '<div class="operation-feature"><span>' + escapeHtml(feature.label) + '</span><strong>' + escapeHtml(feature.value) + '</strong></div>'; }).join("") + '</div>';
    const attention = record.attention ? '<p class="operation-note">指标触及关注条件，需结合实际阈值、持续时间和设备告警复核。</p>' : '<p class="operation-note">当前指标未触及关注条件。</p>';
    host.innerHTML = overview + metrics + features + attention;
  }

  function loadSite() {
    demo.syncNavigationSite(site.id);
    records = inventory.getSiteAssets(site).map(makeRecord);
    selectedId = records.length ? records[0].asset.id : "";
    renderTypes(); renderKpis(); renderRows(); renderDetail();
  }

  document.addEventListener("DOMContentLoaded", function () {
    const siteSelect = document.querySelector("[data-site-select]");
    demo.renderSiteOptions(siteSelect, site.id); loadSite();
    siteSelect.addEventListener("change", function () { site = inventory.sites.find(function (item) { return item.id === siteSelect.value; }) || inventory.sites[0]; loadSite(); });
    document.querySelector("[data-operation-search]").addEventListener("input", renderRows);
    document.querySelector("[data-operation-type]").addEventListener("change", renderRows);
    document.querySelector("[data-operation-state]").addEventListener("change", renderRows);
    document.querySelector("[data-operation-reset]").addEventListener("click", function () { document.querySelector("[data-operation-search]").value = ""; document.querySelector("[data-operation-type]").value = ""; document.querySelector("[data-operation-state]").value = ""; renderRows(); });
    document.querySelector("[data-operation-rows]").addEventListener("click", function (event) { const button = event.target.closest("[data-operation-open]"); if (!button) return; selectedId = button.dataset.operationOpen; renderRows(); renderDetail(); });
  });
}());
