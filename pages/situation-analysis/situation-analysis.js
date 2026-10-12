(function () {
  "use strict";
  const D = window.SituationData;
  const kind = document.body.dataset.analysisKind;
  const meta = {
    compliance: { title: "合规性安全分析", subtitle: "网络架构、资产基线与纵密策略的合规变化", table: "风险项与整改建议", tabs: [["all", "全部"], ["new", "本期新增"], ["repeat", "反复出现"], ["overdue", "逾期整改"]] },
    operation: { title: "运行安全趋势分析", subtitle: "设备状态、告警变化与对象运行指标", table: "重点异常对象", tabs: [["all", "全部"], ["sustained", "持续异常"], ["repeat", "反复发生"], ["missing", "数据缺失"]] },
    attack: { title: "网络攻击趋势分析", subtitle: "攻击变化、重点目标与路径证据", table: "优先研判事件", tabs: [["all", "全部"], ["severe", "紧急 / 重要"], ["pending", "待研判"], ["evidence", "证据缺失"]] }
  }[kind];
  const C = { blue: "var(--color-chart-blue)", green: "var(--color-chart-green)", orange: "var(--color-chart-orange)", red: "var(--color-chart-red)", purple: "var(--color-chart-purple)", gray: "var(--color-text-disabled)" };
  const severityColors = { "紧急": C.red, "重要": C.orange, "一般": C.blue, "告知": C.green };
  const state = { site: "", from: D.dates[150], to: D.dates[179], grain: "day", compare: true, type: "", search: "", tab: "all", page: 1, size: 20,
    drill: null, objectId: "", objectAsset: "", eventId: "" };
  let context, tableContext, tableRows = [], chartTables = {}, toastTimer;
  const layers = window.PlatformContentLayers;
  const dialogs = [];
  let dialogSerial = 0;
  const e = v => String(v === null || v === undefined ? "" : v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  const $ = selector => {
    const top = dialogs[dialogs.length - 1];
    if (top && selector === '[data-sa-overlay]') return top.node;
    if (top && selector.startsWith('[data-modal-')) return top.node.querySelector(selector);
    return document.querySelector(selector);
  };
  const sum = (list, fn) => list.reduce((v, x) => v + fn(x), 0);
  const number = v => Number(v).toLocaleString("zh-CN");
  const pct = v => v === null || !Number.isFinite(v) ? "—" : v.toFixed(1) + "%";
  const ratio = (a, b) => b ? a / b * 100 : null;
  const shortDate = d => d.slice(5);
  const axis = v => Math.abs(v) >= 10000 ? Number((v / 10000).toFixed(1)) + '万' : Number(v.toFixed(1));
  const asset = id => D.assetMap.get(id);
  const valueOr = (value, unit) => value === null || !Number.isFinite(value) ? "暂无有效数据" : number(value) + (unit || "");
  function badge(text, color) { return '<span class="sa-badge" style="--badge-color:' + (color || C.gray) + '">' + e(text) + '</span>'; }
  function severity(text) { return badge(text, severityColors[text]); }
  function action(name, label, value) { return '<button type="button" class="sa-link" data-action="' + name + '"' + (value === undefined ? "" : ' data-value="' + e(value) + '"') + '>' + e(label) + '</button>'; }
  function drillButton(text, field, value, label, className) {
    return '<button type="button" class="' + (className || "sa-link") + '" data-drill="' + e(JSON.stringify({ field, value, label: label || text })) + '">' + text + '</button>';
  }
  function table(headers, rows, cls) {
    return '<div class="sa-table-wrap"><table class="' + (cls || "sa-table") + '"><thead><tr>' + headers.map(h => '<th scope="col">' + e(h) + '</th>').join("") + '</tr></thead><tbody>' +
      (rows.length ? rows.map(row => '<tr>' + row.map(v => '<td>' + v + '</td>').join("") + '</tr>').join("") : '<tr><td colspan="' + headers.length + '" class="sa-empty-cell">当前条件下暂无记录</td></tr>') + '</tbody></table></div>';
  }
  function empty(note) { return '<div class="sa-empty"><strong>暂无分析结果</strong><p>' + e(note || "可调整区域或时间范围后查询") + '</p></div>'; }
  function panel(id, title, body, foot, controls, attrs) {
    return '<section class="sa-panel" data-panel="' + id + '" ' + (attrs || "") + '><header class="sa-panel-head"><h3>' + e(title) + '</h3><div class="sa-actions">' + (controls || action("chart-table", "数据表", id)) + '</div></header><div class="sa-panel-body">' + body + '</div><footer class="sa-panel-foot">' + (foot || "") + '</footer></section>';
  }
  function legend(list) { return '<div class="sa-legend">' + list.map(s => '<span><i style="--series-color:' + s.color + '"></i>' + e(s.name) + '</span>').join("") + '</div>'; }
  function kpi(label, value, hint, target, cls) {
    return '<button type="button" class="sa-kpi ' + (cls || "") + '" data-action="kpi" data-value="' + target + '"><span class="sa-kpi-label">' + e(label) + '</span><strong>' + e(value) + '</strong><small>' + e(hint) + '</small></button>';
  }
  function delta(current, previous, unit) {
    if (!state.compare) return "未启用上期对比";
    if (!context.previous.length) return "暂无完整上期历史";
    if (current === null || previous === null || previous === undefined) return "暂无可比的上期结果";
    const d = current - previous;
    if (unit === "pp") return "较上期" + (d >= 0 ? "上升 " : "下降 ") + Math.abs(d).toFixed(1) + " 个百分点";
    if (previous === 0) return current ? "上期为 0，本期新增 " + current : "本期与上期均为 0";
    return "较上期" + (d >= 0 ? "增加 " : "减少 ") + (Math.abs(d / previous) * 100).toFixed(1) + "%";
  }
  function groups(indices) {
    const result = [];
    let previousKey;
    indices.forEach(index => {
      const date = D.dates[index];
      let key = date;
      if (state.grain === 'month') key = date.slice(0, 7);
      else if (state.grain === 'week') {
        const time = new Date(date + 'T00:00:00Z');
        time.setUTCDate(time.getUTCDate() - (time.getUTCDay() + 6) % 7);
        key = time.toISOString().slice(0, 10);
      }
      if (key !== previousKey) result.push([]);
      result[result.length - 1].push(index);
      previousKey = key;
    });
    return result;
  }
  function line(labels, series, opts) {
    if (!labels.length) return empty();
    opts = opts || {};
    const width = opts.width || 880, height = opts.height || 148, left = 48, right = 16, top = 16, bottom = 27;
    const values = series.flatMap(s => s.values).filter(v => v !== null && Number.isFinite(v));
    if (!values.length) return empty("当前对象没有有效运行指标，缺失值未折算为 0");
    const lo = opts.min === undefined ? 0 : opts.min;
    const hi = opts.max || Math.max(1, Math.ceil(Math.max(...values) / 10) * 10);
    const x = i => left + (width - left - right) * (labels.length === 1 ? .5 : i / (labels.length - 1));
    const y = v => top + (height - top - bottom) * (1 - (v - lo) / (hi - lo));
    let marks = '';
    const tickCount = height < 100 ? 2 : 4;
    for (let i = 0; i <= tickCount; i++) {
      const v = lo + (hi - lo) * i / tickCount;
      marks += '<line x1="' + left + '" x2="' + (width - right) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--color-divider)"/><text x="' + (left - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + e(axis(v)) + (opts.unit || "") + '</text>';
    }
    if (opts.threshold !== null && opts.threshold !== undefined) marks += '<line x1="' + left + '" x2="' + (width - right) + '" y1="' + y(opts.threshold) + '" y2="' + y(opts.threshold) + '" stroke="' + C.orange + '" stroke-dasharray="5 4"/><text x="' + (width - right) + '" y="' + (y(opts.threshold) - 4) + '" text-anchor="end">阈值 ' + opts.threshold + e(opts.unit) + '</text>';
    series.forEach(s => {
      let path = '', open = false;
      s.values.forEach((v, i) => { if (v === null || !Number.isFinite(v)) { open = false; return; } path += (open ? "L" : "M") + x(i).toFixed(2) + ',' + y(v).toFixed(2) + ' '; open = true; });
      marks += '<path d="' + path + '" stroke="' + s.color + '" stroke-width="2" fill="none"' + (s.dashed ? ' stroke-dasharray="5 4"' : '') + '/>';
      s.values.forEach((v, i) => {
        if (v === null || !Number.isFinite(v)) return;
        const label = labels[i] + ' ' + s.name + ' ' + v.toFixed(1) + (opts.unit || "");
        marks += '<g' + (opts.key ? ' role="button" tabindex="0" aria-label="' + e(label) + '" data-chart-index="' + i + '" data-chart-key="' + e(opts.key) + '"' : '') + '><title>' + e(label) + '</title><circle cx="' + x(i) + '" cy="' + y(v) + '" r="7" fill="transparent"/><circle cx="' + x(i) + '" cy="' + y(v) + '" r="2.5" fill="' + (opts.threshold !== undefined && opts.threshold !== null && v > opts.threshold ? C.red : s.color) + '"/></g>';
      });
    });
    Array.from(new Set([0, Math.floor((labels.length - 1) / 4), Math.floor((labels.length - 1) / 2), Math.floor((labels.length - 1) * .75), labels.length - 1])).forEach(i => { marks += '<text x="' + x(i) + '" y="' + (height - 5) + '" text-anchor="middle">' + e(shortDate(labels[i])) + '</text>'; });
    return '<svg class="sa-chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="group" aria-label="' + e(opts.title || "趋势图") + '">' + marks + '</svg>';
  }
  function bars(labels, series, opts) {
    if (!labels.length) return empty();
    opts = opts || {};
    const width = 880, height = opts.height || 148, left = 48, top = 14, bottom = 27, plot = width - left - 16;
    const totals = labels.map((_, i) => sum(series, s => s.values[i] || 0));
    const max = Math.max(1, Math.ceil(Math.max(...totals, ...(opts.previous && state.compare ? opts.previous : [])) / 5) * 5);
    const stride = plot / labels.length, barWidth = Math.min(24, stride * .64);
    const y = v => top + (height - top - bottom) * (1 - v / max);
    let svg = '';
    const tickCount = height < 100 ? 2 : 3;
    for (let i = 0; i <= tickCount; i++) { const v = max * i / tickCount; svg += '<line x1="' + left + '" x2="864" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--color-divider)"/><text x="40" y="' + (y(v) + 4) + '" text-anchor="end">' + Number(v.toFixed(1)) + '</text>'; }
    labels.forEach((d, i) => {
      let offset = 0, group = '';
      series.forEach(s => { const v = s.values[i] || 0; group += '<rect x="' + (left + stride * (i + .5) - barWidth / 2) + '" y="' + y(v + offset) + '" width="' + barWidth + '" height="' + Math.max(0, y(offset) - y(offset + v)) + '" fill="' + s.color + '"/>'; offset += v; });
      svg += '<g role="button" tabindex="0" aria-label="' + e(d + ' ' + totals[i] + (opts.unit || "条")) + '" data-chart-index="' + i + '" data-chart-key="' + e(opts.key || "") + '"><title>' + e(d + '：' + series.map(s => s.name + ' ' + s.values[i]).join('，')) + '</title>' + group + '<rect x="' + (left + stride * i) + '" y="' + top + '" width="' + stride + '" height="' + (height - top - bottom) + '" fill="transparent"/></g>';
    });
    if (opts.previous && state.compare) { const points = opts.previous.map((v, i) => (left + stride * (i + .5)) + ',' + y(v)).join(' '); svg += '<polyline points="' + points + '" fill="none" stroke="' + C.gray + '" stroke-width="1.5" stroke-dasharray="4 3"/>'; }
    [0, Math.floor((labels.length - 1) / 2), labels.length - 1].forEach(i => { svg += '<text x="' + (left + stride * (i + .5)) + '" y="' + (height - 5) + '" text-anchor="middle">' + shortDate(labels[i]) + '</text>'; });
    return '<svg class="sa-chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="group" aria-label="' + e(opts.title || "数量变化图") + '">' + svg + '</svg>';
  }
  function ranking(rows, field, unit, fullAction) {
    if (!rows.length) return empty();
    const max = Math.max(1, ...rows.map(r => r.value));
    return '<div class="sa-rank">' + rows.slice(0, 5).map(r => '<button type="button" class="sa-rank-row" data-drill="' + e(JSON.stringify({ field, value: r.key, label: r.label })) + '" title="' + e(r.label) + '"><span class="sa-rank-label">' + e(r.label) + '</span><span class="sa-rank-track"><span class="sa-rank-fill" style="width:' + r.value / max * 100 + '%"></span></span><span class="sa-rank-value">' + e(r.value) + (unit || "") + '</span></button>').join('') + '</div>';
  }
  function tally(rows, field, labelFn) {
    const result = new Map();
    rows.forEach(r => { const key = r[field]; if (!result.has(key)) result.set(key, { key, label: labelFn ? labelFn(key) : key, value: 0 }); result.get(key).value++; });
    return [...result.values()].sort((a, b) => b.value - a.value || String(a.key).localeCompare(String(b.key)));
  }
  function createContext(selectedIndices) {
    const indices = selectedIndices || D.range(state.from, state.to);
    const fromIndex = indices[0], toIndex = indices[indices.length - 1];
    const previous = indices.length && fromIndex >= indices.length ? Array.from({ length: indices.length }, (_, i) => fromIndex - indices.length + i) : [];
    let localAssets = D.assets.filter(a => !state.site || a.siteId === state.site);
    if (kind === "operation" && state.type) localAssets = localAssets.filter(a => a.type === state.type);
    const ids = new Set(localAssets.map(a => a.id));
    const c = { indices, previous, fromIndex, toIndex, assets: localAssets, ids, groups: groups(indices), sites: D.sites.filter(s => !state.site || s.id === state.site) };
    c.checks = D.checks.filter(r => !state.site || r.siteId === state.site);
    c.risks = indices.length ? D.riskRows(c.checks, toIndex, fromIndex) : [];
    c.events = D.events.filter(r => indices.includes(r.index) && (!state.site || r.siteId === state.site) && (!state.type || kind !== "attack" || r.type === state.type));
    c.previousEvents = D.events.filter(r => previous.includes(r.index) && (!state.site || r.siteId === state.site) && (!state.type || kind !== "attack" || r.type === state.type));
    c.alerts = D.alerts.filter(r => ids.has(r.assetId));
    c.objects = D.objects.filter(o => ids.has(o.assetId));
    c.objectStats = new Map(c.objects.map(o => [o.id, D.objectSummary(o, indices)]));
    c.operation = indices.map(index => {
      const records = localAssets.map(a => D.operation(a, index));
      const online = sum(records, r => r.online), offline = sum(records, r => r.offline), unknown = sum(records, r => r.unknown);
      return { index, date: D.dates[index], online, offline, unknown, rate: ratio(online, online + offline), coverage: ratio(online + offline, localAssets.length * 1440) };
    });
    c.anomalies = [];
    if (indices.length) {
      c.objects.forEach(o => {
        const s = c.objectStats.get(o.id);
        if (s.breaches) c.anomalies.push({ id: o.id, assetId: o.assetId, siteId: o.siteId, object: o.name, metric: o.metric, phenomenon: "指标超限", count: s.breaches, sustained: s.longest >= 2, missing: false, stats: s, objectId: o.id, date: D.dates[toIndex] });
        if (o.available && s.valid < indices.length) c.anomalies.push({ id: o.id + ":missing", assetId: o.assetId, siteId: o.siteId, object: o.name, metric: o.metric, phenomenon: "运行数据缺失", count: indices.length - s.valid, sustained: false, missing: true, stats: s, objectId: o.id, date: D.dates[toIndex] });
      });
      localAssets.forEach(a => {
        const records = indices.map(i => D.operation(a, i));
        const offline = sum(records, r => r.offline), episodes = sum(records, r => r.episodes);
        if (offline) c.anomalies.push({ id: a.id + ":offline", assetId: a.id, siteId: a.siteId, object: "设备在线状态", metric: "在线状态", phenomenon: "设备中断", count: episodes, affectedDays: records.filter(r => r.offline > 0).length, duration: offline, sustained: records.some(r => r.offline >= 120), missing: false, date: D.dates[toIndex] });
      });
      c.anomalies.sort((a, b) => Number(b.sustained) - Number(a.sustained) || b.count - a.count);
    }
    return c;
  }
  function renderKpis() {
    const c = context;
    if (kind === "compliance") {
      const stats = Object.keys(D.dimensions).map(dim => D.complianceSnapshot(c.checks.filter(r => r.dimension === dim), c.toIndex));
      const baseline = c.indices.length ? stats[1] : { valid: 0, total: 0, coverage: null };
      const names = ["网络架构合规率", "基线合规率", "纵密策略合规率"];
      $("[data-kpis]").innerHTML = stats.map((s, i) => {
        const list = c.checks.filter(r => r.dimension === Object.keys(D.dimensions)[i]);
        const prior = c.previous.length ? D.complianceSnapshot(list, c.previous[c.previous.length - 1]).rate : null;
        const hint = c.indices.length ? s.pass + '/' + s.valid + ' 项' + (state.compare ? ' · ' + delta(s.rate, prior, 'pp').replace('较上期', '') : '') : '暂无有效核查结果';
        return kpi(names[i], c.indices.length ? pct(s.rate) : '—', hint, Object.keys(D.dimensions)[i], i === 0 ? 'is-primary' : '');
      }).join('') +
        kpi("基线核查覆盖率", pct(baseline.coverage), baseline.valid + ' / ' + baseline.total + ' 个应核查项', "coverage") +
        kpi("未关闭风险项", number(c.risks.length) + ' 项', '本期新增 ' + c.risks.filter(r => r.newInPeriod).length + ' 项', "risks", "is-risk") +
        kpi("逾期整改项", c.risks.filter(r => r.overdue).length + ' 项', "待复核关闭前保留风险状态", "overdue", "is-warning");
    } else if (kind === "operation") {
      const online = sum(c.operation, r => r.online), offline = sum(c.operation, r => r.offline), unknown = sum(c.operation, r => r.unknown);
      const added = c.alerts.filter(r => c.indices.includes(r.index));
      const pending = c.indices.length ? c.alerts.filter(r => r.index <= c.toIndex && (r.recovered === null || r.recovered > c.toIndex)) : [];
      const previousRecords = c.previous.flatMap(i => c.assets.map(a => D.operation(a, i)));
      const prevRate = ratio(sum(previousRecords, r => r.online), sum(previousRecords, r => r.online + r.offline));
      const breached = c.objects.filter(o => c.objectStats.get(o.id).breaches);
      $("[data-kpis]").innerHTML = kpi("周期在线率", pct(ratio(online, online + offline)), delta(ratio(online, online + offline), prevRate, "pp"), "online", "is-primary") +
        kpi("累计离线时长", (offline / 60).toFixed(1) + ' 小时', '未知时长 ' + (unknown / 60).toFixed(1) + ' 小时另列', "offline", "is-risk") +
        kpi("新增告警", number(added.length) + ' 条', delta(added.length, c.alerts.filter(r => c.previous.includes(r.index)).length), "alerts") +
        kpi("期末未恢复告警", number(pending.length) + ' 条', '紧急 ' + pending.filter(r => r.severity === '紧急').length + ' · 重要 ' + pending.filter(r => r.severity === '重要').length, "unresolved", "is-warning") +
        kpi("指标超限对象", breached.length + ' 个', '涉及 ' + new Set(breached.map(o => o.assetId)).size + ' 台设备', "breaches") +
        kpi("有效状态覆盖率", pct(ratio(online + offline, online + offline + unknown)), '状态未知与设备离线分别统计', "operation-coverage");
    } else {
      const events = c.events, targetCounts = tally(events, 'assetId');
      const earlierSources = new Set(D.events.filter(r => r.index < c.fromIndex && (!state.site || r.siteId === state.site)).map(r => r.source));
      const firstSources = new Set(events.filter(r => !earlierSources.has(r.source)).map(r => r.source));
      $("[data-kpis]").innerHTML = kpi("去重攻击事件", number(events.length) + ' 起', delta(events.length, c.previousEvents.length), "events", "is-primary") +
        kpi("紧急 / 重要事件", number(events.filter(r => ['紧急', '重要'].includes(r.severity)).length) + ' 起', '按事件最高级别统计', "severe", "is-risk") +
        kpi("受攻击资产", targetCounts.length + ' 台', '服务器资产 ' + targetCounts.filter(r => /服务器/.test(asset(r.key).type)).length + ' 台', "targets") +
        kpi("首次出现来源", firstSources.size + ' 个', '历史观察起点 ' + D.dates[0], "sources") +
        kpi("反复受攻击资产", targetCounts.filter(r => r.value >= 3).length + ' 台', '本期独立事件不少于 3 起', "repeated") +
        kpi("证据完整事件占比", pct(ratio(events.filter(r => r.evidence === '日志完整').length, events.length)), '证据缺失 ' + events.filter(r => r.evidence !== '日志完整').length + ' 起', "evidence");
    }
    if (!c.indices.length) {
      $('[data-kpis]').querySelectorAll('.sa-kpi').forEach(card => {
        card.querySelector('strong').textContent = '—';
        card.querySelector('small').textContent = '当前范围暂无历史数据';
      });
    }
  }
  function compliancePanels() {
    const c = context, labels = c.groups.map(g => D.dates[g[g.length - 1]]);
    const dims = Object.keys(D.dimensions), colors = [C.blue, C.green, C.orange];
    const currentSeries = dims.map((dim, i) => ({ name: D.dimensions[dim], color: colors[i], values: c.groups.map(g => D.complianceSnapshot(c.checks.filter(r => r.dimension === dim), g[g.length - 1]).rate) }));
    const previousGroups = c.previous.length ? c.groups.map(g => g.map(index => index - c.indices.length)) : [];
    const priorSeries = state.compare && c.previous.length ? dims.map((dim, i) => ({ name: D.dimensions[dim] + '上期', color: colors[i], dashed: true, values: c.groups.map((g, k) => previousGroups[k] ? D.complianceSnapshot(c.checks.filter(r => r.dimension === dim), previousGroups[k][previousGroups[k].length - 1]).rate : null) })) : [];
    const series = currentSeries.concat(priorSeries);
    chartTables.compliance = { headers: ['日期', ...series.map(s => s.name + '合规率')], rows: labels.map((date, i) => [date, ...series.map(s => pct(s.values[i]))]), groups: c.groups };
    const rangeMin = Math.max(0, Math.floor(Math.min(80, ...series.flatMap(s => s.values).filter(v => v !== null)) / 10) * 10 - 10);
    const trend = panel('compliance', '三类合规变化趋势', line(labels, series, { min: rangeMin, max: 100, unit: '%', key: 'compliance', title: '三类合规率变化' }), (state.compare ? c.previous.length ? '实线：本期 · 虚线：上期' : '暂无完整上期历史' : '本期合规变化') + ' · 点击日期查看对应风险', legend(currentSeries) + action('chart-table', '数据表', 'compliance'));
    const matrixRows = c.indices.length ? c.sites.map(site => {
      const local = c.checks.filter(r => r.siteId === site.id);
      const values = dims.map(dim => D.complianceSnapshot(local.filter(r => r.dimension === dim), c.toIndex));
      const coverage = D.complianceSnapshot(local.filter(r => r.dimension === 'baseline'), c.toIndex).coverage;
      return [e(D.siteLabel(site.id)), ...values.map((s, i) => '<button type="button" class="' + (s.rate === null ? '' : s.rate < 85 ? 'is-low' : s.rate < 95 ? 'is-mid' : 'is-good') + '" data-drill="' + e(JSON.stringify({ field: 'site-dimension', value: site.id + ':' + dims[i], label: D.siteLabel(site.id) + ' · ' + D.dimensions[dims[i]] })) + '">' + pct(s.rate) + '</button>'), pct(coverage)];
    }) : [];
    chartTables.matrix = { headers: ['区域', '网络架构', '资产基线', '纵密策略', '基线覆盖率'], rows: matrixRows.map(r => r.map(x => x.replace(/<[^>]+>/g, ''))) };
    const matrix = panel('matrix', '区域 × 合规维度', matrixRows.length ? table(['区域', '网络架构', '资产基线', '纵密策略', '基线覆盖'], matrixRows, 'sa-matrix') : empty(), '全量 ' + c.sites.length + ' 个区域 · 表内滚动查看 · 点击单元格定位');
    const arch = tally(c.risks.filter(r => r.dimension === 'architecture'), 'ruleKey', k => c.checks.find(r => r.dimension === 'architecture' && r.ruleKey === k).name);
    const baseline = tally(c.risks.filter(r => r.dimension === 'baseline'), 'ruleKey', k => c.checks.find(r => r.dimension === 'baseline' && r.ruleKey === k).name);
    const policy = tally(c.risks.filter(r => r.dimension === 'policy'), 'ruleKey', k => D.checks.find(r => r.dimension === 'policy' && r.ruleKey === k).name);
    chartTables.architecture = { headers: ['核查维度', '风险项数'], rows: arch.map(r => [r.label, r.value]) };
    chartTables.baseline = { headers: ['基线项', '不合格项数'], rows: baseline.map(r => [r.label, r.value]) };
    chartTables.policy = { headers: ['风险类型', '核查不合格项', '周期命中量'], rows: policy.map(r => [r.label, r.value, sum(c.risks.filter(p => p.dimension === 'policy' && p.ruleKey === r.key), p => p.hits)]) };
    const archPanel = panel('architecture', '架构防护缺口', ranking(arch, 'architecture-rule', '项'), '部署证据不足在覆盖明细中单列', action('chart-table', '查看全部', 'architecture'));
    const baselinePanel = panel('baseline', '基线不合格项 TOP 5', ranking(baseline, 'baseline-rule', '项'), '按适用基线要求判定 · 点击查看涉及资产', action('chart-table', '查看全部', 'baseline'));
    const policyRows = policy.map(r => [drillButton(e(r.label), 'policy-rule', r.key, r.label), e(r.value), number(sum(c.risks.filter(p => p.dimension === 'policy' && p.ruleKey === r.key), p => p.hits))]);
    const policyPanel = panel('policy', '纵密策略风险与命中', policyRows.length ? table(['风险类型', '风险项', '周期命中 / 次'], policyRows, 'sa-small-table') : empty('当前范围未发现有效判定的不合规项'), '命中按周期增量统计 · 明文按批准要求判定', action('chart-table', '查看全部', 'policy'));
    $('[data-row-primary]').innerHTML = trend + matrix;
    $('[data-row-secondary]').innerHTML = archPanel + baselinePanel + policyPanel;
  }
  function objectPanel() {
    const c = context;
    let selected = c.objects.find(o => o.id === state.objectId);
    if (!selected) selected = c.objects.find(o => o.threshold !== null && o.available) || c.objects.find(o => o.available) || c.objects[0];
    state.objectId = selected ? selected.id : '';
    state.objectAsset = selected ? selected.assetId : '';
    const list = c.objects.filter(o => o.assetId === state.objectAsset);
    const options = c.assets.map(a => '<option value="' + e(a.id) + '"' + (a.id === state.objectAsset ? ' selected' : '') + '>' + e(a.name) + '</option>').join('');
    const objectOptions = list.map(o => '<option value="' + e(o.id) + '"' + (o.id === state.objectId ? ' selected' : '') + '>' + e(o.name) + '</option>').join('');
    const toolbar = '<div class="sa-object-toolbar"><label for="sa-object-asset">设备</label><select id="sa-object-asset" data-object-asset aria-label="运行指标设备">' + options + '</select><label for="sa-object-id">对象</label><select id="sa-object-id" data-object-id aria-label="运行指标对象">' + objectOptions + '</select></div>';
    const labels = c.groups.map(g => D.dates[g[g.length - 1]]);
    const values = selected ? c.groups.map(g => { const readings = g.map(i => D.reading(selected, i)).filter(v => v !== null); return readings.length ? (state.grain === 'day' ? readings[0] : Math.max(...readings)) : null; }) : [];
    const s = selected ? c.objectStats.get(selected.id) : null;
    chartTables.object = { headers: ['日期', selected ? selected.metric : '指标', '数据状态'], rows: labels.map((d, i) => [d, values[i] === null ? '—' : values[i] + ' ' + selected.unit, values[i] === null ? '缺失' : '有效']), groups: c.groups };
    const body = selected && !selected.available ? empty('当前设备没有适用指标，设备身份仍保留') : selected && c.indices.length ? line(labels, [{ name: selected.metric, values, color: C.blue }], { max: selected.unit === '%' ? 100 : undefined, unit: selected.unit === '%' ? '%' : '', threshold: selected.threshold, key: 'object', width: 580, height: 115, title: selected.metric + '对象趋势' }) : empty();
    const foot = selected && !selected.available ? '无适用指标 · 设备在线状态仍纳入统计' : s ? '<span>' + e(selected.metric) + ' · P95 ' + (s.p95 === null ? '—' : s.p95 + selected.unit) + '</span><span>有效 ' + s.valid + ' / ' + s.expected + ' 个统计日</span>' : '暂无对象';
    return '<section class="sa-panel sa-object-panel" data-object-panel data-panel="object"><header class="sa-panel-head"><h3>重点对象指标趋势</h3>' + action('objects', '全部对象', '') + '</header>' + toolbar + '<div class="sa-panel-body">' + body + '</div><footer class="sa-panel-foot">' + foot + '</footer></section>';
  }
  function operationPanels() {
    const c = context, labels = c.groups.map(g => D.dates[g[g.length - 1]]);
    const rows = c.groups.map(g => {
      const records = c.operation.filter(r => g.includes(r.index));
      const online = sum(records, r => r.online), offline = sum(records, r => r.offline), unknown = sum(records, r => r.unknown);
      return { rate: ratio(online, online + offline), coverage: ratio(online + offline, online + offline + unknown), offline: offline / 60, unknown: unknown / 60 };
    });
    chartTables.online = { headers: ['日期', '在线率', '有效状态覆盖率', '离线 / 小时', '未知 / 小时'], rows: labels.map((date, i) => [date, pct(rows[i].rate), pct(rows[i].coverage), rows[i].offline.toFixed(1), rows[i].unknown.toFixed(1)]), groups: c.groups };
    const onlineSeries = [{ name: '在线率', color: C.green, values: rows.map(r => r.rate) }, { name: '有效状态覆盖率', color: C.gray, values: rows.map(r => r.coverage), dashed: true }];
    const onlinePanel = panel('online', '在线状态变化与覆盖', line(labels, onlineSeries, { max: 100, min: Math.max(0, Math.floor(Math.min(95, ...rows.map(r => r.rate).filter(v => v !== null), ...rows.map(r => r.coverage).filter(v => v !== null)) / 10) * 10 - 10), unit: '%', key: 'online' }), '未知时长单独统计 · 在线率与覆盖率使用不同分母', legend(onlineSeries) + action('chart-table', '数据表', 'online'));
    const alertSeries = D.severities.map(name => ({ name, color: severityColors[name], values: c.groups.map(g => c.alerts.filter(a => g.includes(a.index) && a.severity === name).length) }));
    const unresolved = c.groups.map(g => c.alerts.filter(a => a.index <= g[g.length - 1] && (a.recovered === null || a.recovered > g[g.length - 1])).length);
    chartTables.alerts = { headers: ['日期', ...D.severities, '期末未恢复'], rows: labels.map((d, i) => [d, ...alertSeries.map(s => s.values[i]), unresolved[i]]), groups: c.groups };
    const alertBody = '<div class="sa-split-chart" style="height:100%">' + bars(labels, alertSeries, { height: 74, key: 'alerts', title: '新增告警趋势' }) + line(labels, [{ name: '期末未恢复', color: C.red, values: unresolved }], { height: 68, key: 'alerts', title: '期末未恢复告警趋势' }) + '</div>';
    const alertPanel = panel('alerts', '告警新增与未恢复趋势', alertBody, '上：新增告警 / 条　下：未恢复存量 / 条', legend(alertSeries) + action('chart-table', '数据表', 'alerts'));
    const matrixRows = c.indices.length ? c.sites.map(site => {
      const local = c.assets.filter(a => a.siteId === site.id);
      const offline = sum(c.indices, i => sum(local, a => D.operation(a, i).offline)) / 60;
      const anomalies = c.anomalies.filter(a => a.siteId === site.id);
      const repeat = anomalies.filter(a => a.count >= 3 && !a.missing).length;
      const breach = anomalies.filter(a => a.phenomenon === '指标超限').length;
      return [e(D.siteLabel(site.id)), drillButton(offline.toFixed(1), 'siteId', site.id, D.siteLabel(site.id)), drillButton(e(repeat), 'siteId', site.id, D.siteLabel(site.id)), drillButton(e(breach), 'siteId', site.id, D.siteLabel(site.id))];
    }) : [];
    chartTables['operation-matrix'] = { headers: ['区域', '离线 / 小时', '反复异常 / 个', '超限对象 / 个'], rows: matrixRows.map(r => r.map(x => x.replace(/<[^>]+>/g, ''))) };
    const matrix = panel('operation-matrix', '区域 × 运行异常', matrixRows.length ? table(['区域', '离线 / 小时', '反复异常 / 个', '超限对象 / 个'], matrixRows, 'sa-matrix') : empty(), '表内滚动查看全部区域 · 不混合不同对象的指标');
    const repeats = c.anomalies.filter(a => !a.missing && a.count >= 3).map(a => ({ key: a.id, label: asset(a.assetId).name + ' / ' + a.object, value: a.affectedDays || a.count })).sort((a, b) => b.value - a.value);
    chartTables.repeat = { headers: ['异常对象', '异常统计日 / 日'], rows: repeats.map(r => [r.label, r.value]) };
    const repeat = panel('repeat', '反复异常对象 TOP 5', ranking(repeats, 'id', '日'), '按异常统计日排序 · 设备与对象身份同时保留', action('chart-table', '查看全部', 'repeat'));
    $('[data-row-primary]').innerHTML = onlinePanel + alertPanel;
    $('[data-row-secondary]').innerHTML = objectPanel() + matrix + repeat;
  }
  function pathMarkup(event) {
    if (!event) return empty('当前范围暂无可选攻击事件');
    const target = asset(event.assetId), related = asset(event.relatedId);
    return '<div class="sa-path ' + (related ? 'has-related' : '') + '"><div class="sa-path-node"><small>来源地址</small><strong>' + e(event.source) + '</strong></div><span class="sa-path-arrow" aria-label="已观测连接">→</span><div class="sa-path-node"><small>攻击目标</small><strong>' + e(target.name) + '</strong></div>' + (related ? '<span class="sa-path-arrow is-inferred" aria-label="待核实关联"></span><div class="sa-path-node"><small>待核实关联对象</small><strong>' + e(related.name) + '</strong></div>' : '') + '</div><p class="sa-path-caption">实线：已观测连接' + (related ? '　虚线：待核实关联' : '') + ' · 连接关系不等于入侵成功</p>';
  }
  function attackPanels() {
    const c = context, labels = c.groups.map(g => D.dates[g[g.length - 1]]);
    const series = D.severities.map(name => ({ name, color: severityColors[name], values: c.groups.map(g => c.events.filter(r => g.includes(r.index) && r.severity === name).length) }));
    const pg = c.previous.length ? c.groups.map(g => g.map(index => index - c.indices.length)) : [], previous = c.groups.map((_, i) => c.previousEvents.filter(r => (pg[i] || []).includes(r.index)).length);
    const comparable = state.compare && !!c.previous.length;
    chartTables.attacks = { headers: ['日期', ...D.severities, '上期同期总量'], rows: labels.map((d, i) => [d, ...series.map(s => s.values[i]), comparable ? previous[i] : '—']), groups: c.groups };
    const attacks = panel('attacks', '攻击事件变化趋势', bars(labels, series, { key: 'attacks', unit: '起', previous: comparable ? previous : undefined, title: '去重攻击事件趋势' }), '统计单位：起 · 按首次发生日统计' + (comparable ? ' · 虚线为上期总量' : state.compare ? ' · 暂无完整上期历史' : ''), legend(series) + action('chart-table', '数据表', 'attacks'));
    const typeRows = D.attackTypes.map(type => ({ key: type, label: type, value: c.events.filter(r => r.type === type).length, previous: comparable ? c.previousEvents.filter(r => r.type === type).length : null })).filter(r => r.value || r.previous);
    const max = Math.max(1, ...typeRows.flatMap(r => [r.value, r.previous]));
    const typeBody = typeRows.length ? '<div class="sa-rank">' + typeRows.map(r => '<button type="button" class="sa-rank-row sa-compare-row" data-drill="' + e(JSON.stringify({ field: 'type', value: r.key, label: r.label })) + '"><span>' + e(r.label) + '</span><span class="sa-compare-tracks"><span class="sa-rank-track"><span class="sa-rank-fill" style="width:' + r.value / max * 100 + '%"></span></span>' + (comparable ? '<span class="sa-rank-track"><span class="sa-rank-fill is-previous" style="width:' + r.previous / max * 100 + '%"></span></span>' : '') + '</span><span class="sa-rank-value">' + r.value + ' 起</span><span class="sa-muted">' + (comparable ? r.previous + ' 起' : '—') + '</span></button>').join('') + '</div>' : empty();
    chartTables.types = { headers: ['攻击类型', '本期 / 起', '上期 / 起', '变化'], rows: typeRows.map(r => [r.label, r.value, r.previous === null ? '—' : r.previous, delta(r.value, r.previous)]) };
    const types = panel('types', '攻击类型变化', typeBody, (comparable ? '深色：本期　浅色：上期' : state.compare ? '暂无完整上期历史' : '本期各类攻击事件数') + ' · 点击类型联动事件');
    const targets = tally(c.events, 'assetId', id => asset(id).name);
    chartTables.targets = { headers: ['攻击目标', '设备类型', '事件数 / 起', '来源数 / 个'], rows: targets.map(r => [r.label, asset(r.key).type, r.value, new Set(c.events.filter(x => x.assetId === r.key).map(x => x.source)).size]) };
    const targetPanel = panel('targets', '重点受攻击目标 TOP 5', ranking(targets, 'assetId', '起'), '目标数仅统计受攻击资产 · 点击查看来源与事件', action('chart-table', '查看全部', 'targets'));
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
    c.events.forEach(r => { const weekday = new Date(r.date + 'T12:00:00+08:00').getUTCDay(); heat[(weekday + 6) % 7][r.hour]++; });
    const heatMax = Math.max(1, ...heat.flat());
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const heatBody = c.events.length ? '<div class="sa-heatmap">' + heat.map((row, day) => '<span>' + days[day] + '</span>' + row.map((n, hour) => '<button type="button" title="' + days[day] + ' ' + hour + ' 时：' + n + ' 起" aria-label="' + days[day] + ' ' + hour + ' 时 ' + n + ' 起" style="--heat:' + (n ? 12 + n / heatMax * 75 : 0) + '%" data-drill="' + e(JSON.stringify({ field: 'time', value: day + ':' + hour, label: days[day] + ' ' + hour + ' 时' })) + '"></button>').join('')).join('') + '</div><div class="sa-heat-labels"><span>00 时</span><span>06 时</span><span>12 时</span><span>18 时</span><span>23 时</span></div>' : empty();
    chartTables.heat = { headers: ['星期', ...Array.from({ length: 24 }, (_, i) => i + ' 时')], rows: heat.map((r, i) => [days[i], ...r]) };
    const heatPanel = panel('heat', '高发时段分布', heatBody, '夜间（22—06 时）事件 ' + c.events.filter(r => r.hour >= 22 || r.hour < 6).length + ' 起 · 北京时间');
    let selected = c.events.find(r => r.id === state.eventId);
    if (!selected) selected = c.events.find(r => ['紧急', '重要'].includes(r.severity)) || c.events[0];
    state.eventId = selected ? selected.id : '';
    const path = panel('path', '重点事件路径与证据', pathMarkup(selected), selected ? e(selected.type + ' · ' + selected.date + ' · ' + selected.evidence) : '', selected ? action('event-detail', '查看证据', selected.id) : '<span class="sa-muted">暂无事件</span>');
    $('[data-row-primary]').innerHTML = attacks + types;
    $('[data-row-secondary]').innerHTML = targetPanel + heatPanel + path;
  }
  function matchDrill(row) {
    const d = state.drill;
    if (!d) return true;
    if (d.field === 'dates') return kind === 'compliance' || kind === 'operation' || d.value.includes(row.date);
    if (d.field === 'site-dimension') return row.siteId + ':' + row.dimension === d.value;
    if (d.field.endsWith('-rule')) return row.ruleKey === d.value && row.dimension === d.field.split('-')[0];
    if (d.field === 'time') { const [day, hour] = d.value.split(':').map(Number); return (new Date(row.date + 'T12:00:00+08:00').getUTCDay() + 6) % 7 === day && row.hour === hour; }
    return row[d.field] === d.value;
  }
  function currentRows() {
    tableContext = context;
    let rows = kind === 'compliance' ? context.risks : kind === 'operation' ? context.anomalies : context.events.slice().sort((a, b) => D.severities.indexOf(a.severity) - D.severities.indexOf(b.severity) || b.index - a.index);
    if (kind === 'compliance' && state.drill && state.drill.field === 'dates') {
      const i = D.dates.indexOf(state.drill.value[state.drill.value.length - 1]);
      rows = D.riskRows(context.checks, i, context.fromIndex);
    }
    if (kind === 'operation' && state.drill && state.drill.field === 'dates') { tableContext = createContext(state.drill.value.map(d => D.dates.indexOf(d))); rows = tableContext.anomalies; }
    rows = rows.filter(r => matchDrill(r));
    if (state.tab !== 'all') rows = rows.filter(r => {
      if (kind === 'compliance') return state.tab === 'new' ? r.newInPeriod : state.tab === 'repeat' ? r.repeat : r.overdue;
      if (kind === 'operation') return state.tab === 'sustained' ? r.sustained : state.tab === 'repeat' ? !r.missing && r.count >= 3 : r.missing;
      return state.tab === 'severe' ? ['紧急', '重要'].includes(r.severity) : state.tab === 'pending' ? r.stage === '待研判' : r.evidence !== '日志完整';
    });
    if (state.search) { const q = state.search.toLowerCase(); rows = rows.filter(r => [Object.values(r).join(' '), asset(r.assetId).name].join(' ').toLowerCase().includes(q)); }
    return rows;
  }
  function rowCells(r) {
    const a = asset(r.assetId);
    if (kind === 'compliance') return [severity(r.severity), e(r.objectName), e(D.dimensions[r.dimension]), e(r.actual), e(r.suggestion), r.days + ' 天' + (r.overdue ? '<span class="sa-sub">已逾期</span>' : ''), e(r.owner) + '<span class="sa-sub">' + e(r.stage) + '</span>', action('risk-detail', '查看证据', r.id)];
    if (kind === 'operation') {
      const object = r.objectId ? D.objects.find(o => o.id === r.objectId) : null;
      const priorStats = object && tableContext.previous.length ? D.objectSummary(object, tableContext.previous) : null;
      const prior = !state.compare || !tableContext.previous.length ? '—' : r.missing ? (priorStats.expected - priorStats.valid) + ' 日缺失' : object ? (priorStats.p95 === null ? '—' : 'P95 ' + priorStats.p95 + object.unit) : sum(tableContext.previous, i => D.operation(a, i).episodes) + ' 次';
      const thisValue = r.missing ? r.count + ' 日缺失' : r.stats ? (r.stats.p95 === null ? '—' : 'P95 ' + r.stats.p95 + object.unit) : r.count + ' 次';
      return [e(a.name), e(r.object), badge(r.phenomenon, r.missing ? C.gray : r.sustained ? C.red : C.orange), e(thisValue) + '<span class="sa-sub">上期 ' + e(prior) + '</span>', r.duration ? (r.duration / 60).toFixed(1) + ' 小时' : r.missing ? r.count + ' 个统计日缺失' : r.stats.longest + ' 日持续 / ' + r.stats.breaches + ' 日累计', tableContext.alerts.filter(x => x.assetId === r.assetId && tableContext.indices.includes(x.index)).length + ' 条', e(r.date), action('object-detail', '查看趋势', r.id)];
    }
    return [severity(r.severity), e(r.type), e(r.source) + ' → ' + e(a.name), e(a.type), badge(r.evidence, r.evidence === '日志完整' ? C.green : C.orange), badge(r.outcome, r.outcome === '已阻断' ? C.green : r.outcome === '未知' ? C.gray : C.blue), e(r.stage), action('event-detail', '查看证据', r.id)];
  }
  function renderTable() {
    tableRows = currentRows();
    const pages = Math.max(1, Math.ceil(tableRows.length / state.size));
    state.page = Math.min(pages, Math.max(1, state.page));
    const headers = kind === 'compliance' ? ['级别', '区域 / 对象', '合规维度', '问题与证据摘要', '整改建议', '持续时间', '责任与状态', '操作'] : kind === 'operation' ? ['区域 / 资产', '异常对象', '异常现象', '本期与上期', '持续 / 累计', '关联告警', '数据日期', '操作'] : ['级别', '事件类型', '来源 → 攻击目标', '目标类型', '证据状态', '防护结果', '处置状态', '操作'];
    const widths = kind === 'compliance' ? [5, 18, 8, 20, 26, 6, 10, 7] : kind === 'operation' ? [22, 10, 11, 13, 17, 8, 11, 8] : [5, 9, 36, 10, 10, 9, 11, 10];
    const visible = tableRows.slice((state.page - 1) * state.size, state.page * state.size);
    const th = headers.map((h, i) => '<th scope="col" style="width:' + widths[i] + '%">' + e(h) + '</th>').join('');
    $('[data-table-body]').innerHTML = '<table class="sa-table"><thead><tr>' + th + '</tr></thead><tbody>' + (visible.length ? visible.map(r => '<tr>' + rowCells(r).map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="8" class="sa-empty-cell">当前筛选条件下暂无记录，可重置筛选后查看全部</td></tr>') + '</tbody></table>';
    $('[data-table-count]').textContent = '总共 ' + number(tableRows.length) + ' 条数据';
    $('[data-current-page]').textContent = state.page;
    $('[data-page-jump]').max = pages;
    $('[data-page-jump]').value = state.page;
    $('[data-page-prev]').disabled = state.page <= 1;
    $('[data-page-next]').disabled = state.page >= pages;
    $('[data-drill-chip]').hidden = !state.drill;
    $('[data-drill-label]').textContent = state.drill ? state.drill.label : '';
    $('[data-table-tabs]').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === state.tab)));
  }
  function jumpToPage() {
    const value = Number($('[data-page-jump]').value);
    if (!Number.isInteger(value) || value < 1) { toast('请输入有效页码'); $('[data-page-jump]').value = state.page; return; }
    state.page = Math.min(value, Math.max(1, Math.ceil(tableRows.length / state.size)));
    renderTable();
  }
  function render() {
    context = createContext();
    chartTables = {};
    renderKpis();
    if (kind === 'compliance') compliancePanels(); else if (kind === 'operation') operationPanels(); else attackPanels();
    renderTable();
    $('[data-scope-note]').textContent = context.indices.length ? '统计截至 ' + D.dates[context.toIndex] : '当前范围暂无历史数据';
    scaleCanvas();
  }
  function scaleCanvas() {
    const viewport = $('#prototype-viewport'), canvas = $('#prototype-canvas'), stage = $('#prototype-stage');
    const scale = Math.max(.68, Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080));
    canvas.style.transform = 'scale(' + scale + ')';
    stage.style.width = Math.round(1920 * scale) + 'px'; stage.style.height = Math.round(1080 * scale) + 'px';
  }
  function toast(message) {
    const host = $('[data-sa-toast]'); host.textContent = message; host.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { host.hidden = true; }, 3600);
  }
  function openModal(title, html, options) {
    const overlay = document.querySelector('[data-sa-overlay]').cloneNode(true);
    const trigger = document.activeElement;
    options = options || {};
    overlay.classList.toggle('sa-overlay--drawer', options.presentation !== 'modal');
    const heading = overlay.querySelector('[data-modal-title]');
    heading.id = 'sa-modal-title-' + (++dialogSerial);
    overlay.querySelector('[role="dialog"]').setAttribute('aria-labelledby', heading.id);
    document.getElementById('prototype-canvas').appendChild(overlay);
    dialogs.push({ node: overlay, trigger });
    $('[data-modal-title]').textContent = title;
    $('[data-modal-subtitle]').textContent = (state.site ? D.siteLabel(state.site) : '全省全部区域') + ' · ' + state.from + ' 至 ' + state.to;
    $('[data-modal-body]').innerHTML = html;
    layers.paginateTables($('[data-modal-body]'));
    layers.open(overlay, { trigger, onClose: closeModal, focus: $('[data-modal-close]') });
  }
  function closeModal(all) {
    do {
      const top = dialogs.pop();
      if (!top) return;
      layers.close(top.node, !all || dialogs.length === 0);
      top.node.remove();
    } while (all && dialogs.length);
  }
  function dl(items) { return '<dl class="sa-dl">' + items.map(([name, value]) => '<dt>' + e(name) + '</dt><dd>' + value + '</dd>').join('') + '</dl>'; }
  function block(title, content) { return '<article class="sa-detail-block"><h4>' + e(title) + '</h4>' + content + '</article>'; }
  function showChecks(dimension, coverage) {
    const list = context.checks.filter(c => !dimension || c.dimension === dimension);
    const s = context.indices.length ? D.complianceSnapshot(list, context.toIndex) : null;
    const summary = s ? '有效核查 ' + s.valid + ' / ' + s.total + ' 项；合格 ' + s.pass + ' 项，不合格 ' + s.fail + ' 项；待核查 ' + s.pending + '、无法执行 ' + s.unsupported + '、结果过期 ' + s.stale + '。' : '所选时间范围暂无核查结果。';
    const toolbar = '<div class="sa-dialog-toolbar"><input type="search" data-modal-search aria-label="搜索核查对象" placeholder="搜索设备、核查项或状态"><span data-modal-count>共 ' + (s ? list.length : 0) + ' 项</span></div>';
    const rows = s ? list.map(c => [e(c.objectName), e(D.dimensions[c.dimension]), e(c.name), e(c.expected), badge(D.stateNames[D.status(c, context.toIndex)], D.status(c, context.toIndex) === 'pass' ? C.green : D.status(c, context.toIndex) === 'fail' ? C.red : C.gray), e(D.dates[context.toIndex])]) : [];
    openModal(coverage ? '基线核查覆盖与时效' : (dimension ? D.dimensions[dimension] : '全部维度') + '核查明细', '<p class="sa-dialog-note">' + e(summary) + (coverage ? '无法执行项保留在应核查分母中；经确认不适用的项目另行排除。' : '合规率仅以有效合格与不合格项为分母。') + '</p>' + toolbar + table(['区域 / 对象', '维度', '核查项', '要求', '结果', '核查日期'], rows), { searchable: true });
  }
  function riskDetail(id) {
    const r = tableRows.find(x => x.id === id) || context.risks.find(x => x.id === id);
    if (!r) { toast('当前条件下找不到该风险项，请重新查询'); return; }
    const i = D.dates.indexOf(r.date);
    const history = D.dates.slice(Math.max(0, i - 13), i + 1).map((d, k) => [d, D.stateNames[D.status(r, Math.max(0, i - 13) + k)], D.status(r, Math.max(0, i - 13) + k) === 'fail' ? r.actual : '按核查结果保留记录']);
    const html = '<div class="sa-detail-grid">' + block('对象与规则', dl([['对象', e(r.objectName)], ['合规维度', e(D.dimensions[r.dimension])], ['核查项', e(r.name)], ['规则版本', e(r.version)], ['核查时间', e(r.date + ' 23:55 +08:00')]])) + block('结果与证据', dl([['核查要求', e(r.expected)], ['当前配置', e(r.actual)], ['核查结果', badge('不合格', C.red)], ['证据编号', e(r.evidence)], ['责任与状态', e(r.owner + ' · ' + r.stage)]])) + '</div>' + block('整改建议与复核', '<p>' + e(r.suggestion) + '</p><p class="sa-muted">整改完成后重新执行适用核查项，保留复核证据；提交整改完成不直接改变核查结果。</p>') + '<div style="margin-top:16px">' + table(['核查日期', '历史结果', '记录摘要'], history.map(row => row.map(e))) + '</div>';
    openModal('风险证据 · ' + r.name, html, { presentation: 'modal' });
  }
  function showObjects() {
    const rows = context.objects.map(o => {
      const s = context.objectStats.get(o.id);
      return [e(asset(o.assetId).name), e(o.name), e(o.metric), o.available ? (s.p95 === null ? '暂无有效数据' : e(s.p95 + o.unit)) : '无适用指标', o.available ? s.valid + ' / ' + s.expected : '—', action('object-detail', '查看趋势', o.id)];
    });
    openModal('全部运行对象', '<p class="sa-dialog-note">共 ' + context.assets.length + ' 台资产，' + context.objects.length + ' 个对象。设备没有适用指标时仍保留身份；缺失值与无适用指标分别展示。</p><div class="sa-dialog-toolbar"><input type="search" data-modal-search aria-label="搜索运行对象" placeholder="搜索设备、CPU、接口或指标"><span data-modal-count>共 ' + rows.length + ' 个对象</span></div>' + table(['资产', '对象', '指标', '本期 P95', '有效统计日', '操作'], rows), { searchable: true });
  }
  function operationDetail(id) {
    const r = tableRows.find(x => x.id === id) || context.anomalies.find(x => x.id === id);
    const o = D.objects.find(x => x.id === id || r && x.id === r.objectId);
    const a = asset(o ? o.assetId : r && r.assetId);
    if (!a) { toast('当前条件下找不到该对象'); return; }
    const labels = context.indices.map(i => D.dates[i]);
    const body = o ? '<div class="sa-detail-chart">' + line(labels, [{ name: o.metric, color: C.blue, values: context.indices.map(i => D.reading(o, i)) }], { max: o.unit === '%' ? 100 : undefined, threshold: o.threshold, unit: o.unit === '%' ? '%' : '', title: '对象历史趋势' }) + '</div>' : '';
    const histories = context.indices.map(i => { const st = D.operation(a, i); return [e(D.dates[i]), (st.online / 60).toFixed(1), (st.offline / 60).toFixed(1), (st.unknown / 60).toFixed(1), e(st.episodes), o ? (D.reading(o, i) === null ? '数据缺失' : D.reading(o, i) + o.unit) : '—']; });
    const alarms = context.alerts.filter(x => x.assetId === a.id && context.indices.includes(x.index));
    openModal('运行趋势 · ' + (o ? o.name : '设备在线状态'), '<div class="sa-detail-grid">' + block('对象身份', dl([['设备', e(a.name)], ['设备类型', e(a.type)], ['对象', e(o ? o.name : '设备在线状态')], ['指标', e(o ? o.metric : '在线 / 离线 / 未知时长')]])) + block('统计与研判', dl([['统计粒度', '日'], ['数据缺失', '缺失区间不连接、不填 0'], ['异常判定', o && o.threshold !== null ? '按对象阈值 ' + o.threshold + o.unit : '按状态与有效观测记录'], ['关联告警', alarms.length + ' 条']])) + '</div>' + body + table(['日期', '在线 / 小时', '离线 / 小时', '未知 / 小时', '中断次数', '对象指标'], histories) + '<p class="sa-muted">时间关联提供排查线索，不能直接认定因果。超限持续与累计在本页以统计日展示，分钟级研判需要分钟级历史采样。</p>', { presentation: 'modal' });
  }
  function eventDetail(id) {
    const r = context.events.find(x => x.id === id);
    if (!r) { toast('当前条件下找不到该事件'); return; }
    state.eventId = r.id;
    const pathPanel = $('[data-panel="path"]');
    if (pathPanel) {
      pathPanel.querySelector('.sa-panel-body').innerHTML = pathMarkup(r);
      pathPanel.querySelector('.sa-panel-foot').textContent = r.type + ' · ' + r.date + ' · ' + r.evidence;
      pathPanel.querySelector('[data-action="event-detail"]').dataset.value = r.id;
    }
    const a = asset(r.assetId), time = r.date + ' ' + String(r.hour).padStart(2, '0') + ':' + String(r.minute).padStart(2, '0');
    const html = '<div class="sa-detail-grid">' + block('事件概况', dl([['事件编号', e(r.id)], ['事件类型', e(r.type)], ['事件级别', severity(r.severity)], ['首次发生', e(time + ' +08:00')], ['归并告警', r.alarmCount + ' 条']])) + block('目标与处置', dl([['来源地址', e(r.source)], ['攻击目标', e(a.name)], ['证据状态', e(r.evidence)], ['防护结果', e(r.outcome)], ['处置状态', e(r.stage)]])) + '</div>' + block('连接关系与路径证据', pathMarkup(r)) + '<div style="margin-top:16px">' + table(['证据环节', '时间', '内容', '状态'], [
      ['通信记录', e(time), e(r.source + ' → ' + a.name), '已观测连接'],
      ['检测记录', e(time), e(r.type + '，按规则关联到目标资产'), e(r.evidence)],
      ['防护回执', e(time), e(r.outcome), r.outcome === '已阻断' ? '执行回执可追溯' : '需结合后续记录复核'],
      ['事件研判', e(time), '核对授权操作、目标行为与日志时序', e(r.stage)]
    ]) + '</div><p class="sa-muted">来源地址不代表攻击者身份。检测到、已阻断和入侵成功分别判定；证据不足的关联保留待核实状态。</p>';
    openModal('攻击事件证据', html, { presentation: 'modal' });
  }
  function showChartTable(key) {
    const data = chartTables[key]; if (!data) return;
    openModal($('[data-panel="' + key + '"] h3').textContent + ' · 数据表', '<div class="sa-dialog-toolbar"><input type="search" data-modal-search aria-label="搜索图表数据" placeholder="搜索日期、区域或对象"><span data-modal-count>共 ' + data.rows.length + ' 条记录</span></div>' + table(data.headers, data.rows.map(r => r.map(e))), { searchable: true });
  }
  function openKpi(key) {
    if (kind === 'compliance') {
      if (['architecture', 'baseline', 'policy'].includes(key)) { showChecks(key, false); return; }
      if (key === 'coverage') { showChecks('baseline', true); return; }
      state.tab = key === 'overdue' ? 'overdue' : 'all'; state.drill = null; state.page = 1; renderTable(); return;
    }
    if (kind === 'operation') {
      if (key === 'breaches') { state.drill = { field: 'phenomenon', value: '指标超限', label: '指标超限对象' }; state.tab = 'all'; state.page = 1; renderTable(); return; }
      if (key === 'alerts' || key === 'unresolved') {
        const rows = context.alerts.filter(r => key === 'alerts' ? context.indices.includes(r.index) && (!state.drill || state.drill.field !== 'dates' || state.drill.value.includes(r.date)) : context.indices.length && r.index <= context.toIndex && (r.recovered === null || r.recovered > context.toIndex));
        openModal(key === 'alerts' ? '新增告警明细' : '期末未恢复告警明细', table(['告警编号', '设备', '级别', '发生日期', '恢复日期'], rows.map(r => [e(r.id), e(asset(r.assetId).name), severity(r.severity), e(r.date), e(r.recovered === null || r.recovered > context.toIndex ? '未恢复' : D.dates[r.recovered] || '超出当前历史范围')]))); return;
      }
      if (key === 'offline') { state.drill = { field: 'phenomenon', value: '设备中断', label: '设备中断' }; state.tab = 'all'; state.page = 1; renderTable(); return; }
      showChartTable('online'); return;
    }
    if (key === 'targets') { showChartTable('targets'); return; }
    if (key === 'sources') {
      const sources = tally(context.events, 'source').map(r => ({ ...r, first: D.events.find(x => x.source === r.key && (!state.site || x.siteId === state.site)).date }));
      const rows = sources.map(r => [e(r.label), r.value, new Set(context.events.filter(x => x.source === r.key).map(x => x.assetId)).size, e(r.first), r.first >= state.from ? '是' : '否', action('source-filter', '查看事件', r.key)]);
      openModal('攻击来源与目标集中性', '<p class="sa-dialog-note">本期首次出现 ' + sources.filter(r => r.first >= state.from).length + ' 个来源；以下为本期全部来源分布。“首次出现”以 ' + D.dates[0] + ' 起的历史观察记录为范围，来源按地址统计。</p>' + table(['来源地址', '独立事件 / 起', '目标数 / 台', '首次观察日期', '本期首次出现', '操作'], rows)); return;
    }
    if (key === 'repeated') {
      const rows = tally(context.events, 'assetId').filter(r => r.value >= 3).map(r => [e(asset(r.key).name), r.value, action('target-filter', '查看事件', r.key)]);
      openModal('反复受攻击资产', table(['目标资产', '独立事件数 / 起', '操作'], rows)); return;
    }
    state.tab = key === 'severe' ? 'severe' : key === 'evidence' ? 'evidence' : 'all'; state.drill = null; state.page = 1; renderTable();
  }
  function definitions() {
    let rows;
    if (kind === 'compliance') rows = [
      ['三类合规率', '有效合格项 ÷（有效合格项 + 有效不合格项）', '架构按防护位置×规则；基线按资产×核查项；纵密按策略×核查项。'],
      ['基线核查覆盖率', '有效已判定项 ÷ 全部应核查适用项', '待核查、无法执行、过期保留在分母；不适用单列排除。'],
      ['风险项', '对象身份 + 规则身份', '整改与复核结果分开；只将有效不合格结果纳入风险项。'],
      ['纵密策略命中', '所选周期的有效计数增量', '重置、回绕、缺失另行处理；装置总明文不能归因到单条策略。']
    ];
    else if (kind === 'operation') rows = [
      ['周期在线率', '在线时长 ÷（在线时长 + 离线时长）', '未知不计入在线率分母，同时显示状态覆盖率。'],
      ['有效状态覆盖率', '已知在线/离线时长 ÷ 应观测时长', '数据缺失不直接认定离线。'],
      ['新增与未恢复', '首次发生数；周期末未恢复存量', '根据历史发生与恢复时间回放，确认状态不等于恢复。'],
      ['对象指标', '按资产 + 对象身份统计；周/月展示日值峰值', '缺失区间不续接；本页超限持续与累计单位为统计日。'],
      ['P95', '有效日样本排序后第 ceil(N×0.95) 个值', '显示有效统计日数，不将缺失值填 0。']
    ];
    else rows = [
      ['事件趋势', '去重事件按首次发生日期统计', '每个事件保留原始告警数与证据入口；不把告警数当事件数。'],
      ['首次出现来源', '相对历史观察范围首次出现的来源地址', '观察起点：' + D.dates[0] + '。不等同从未出现。'],
      ['反复受攻击', '周期内同一资产不少于 3 个独立事件', '持续事件重复上报不会重复计数。'],
      ['证据完整占比', '证据完整事件数 ÷ 本期事件数', '不代表攻击发现率或检测覆盖率。'],
      ['路径关系', '已观测通信实线；待核实关联虚线', '没有中间链路证据时只显示源目标关系；通信不证明入侵成功。']
    ];
    rows.push(['日期分组', '日、自然周（周一开始）、自然月', '首尾分组只含所选日期；上期按相同位置与统计日数对齐，历史不足时不计算比较。']);
    openModal('统计口径', table(['指标', '计算或展示口径', '说明'], rows.map(r => r.map(e))));
  }
  function exportRows() {
    if (!tableRows.length) { toast('当前条件下暂无可导出的记录'); return; }
    const headers = kind === 'compliance' ? ['级别', '区域/对象', '维度', '核查项', '要求', '当前配置', '建议', '状态'] : kind === 'operation' ? ['资产', '对象', '异常', '异常计数', '计数单位', '累计离线小时', '数据日期'] : ['事件编号', '级别', '类型', '来源', '目标', '日期', '证据状态', '防护结果', '处置状态'];
    const rows = tableRows.map(r => kind === 'compliance' ? [r.severity, r.objectName, D.dimensions[r.dimension], r.name, r.expected, r.actual, r.suggestion, r.stage] : kind === 'operation' ? [asset(r.assetId).name, r.object, r.phenomenon, r.count, r.duration ? '次' : '统计日', r.duration ? (r.duration / 60).toFixed(1) : '', r.date] : [r.id, r.severity, r.type, r.source, asset(r.assetId).name, r.date, r.evidence, r.outcome, r.stage]);
    const filters = [state.type ? (kind === 'operation' ? '设备类型：' : '攻击类型：') + state.type : '', state.tab !== 'all' ? '明细状态：' + meta.tabs.find(t => t[0] === state.tab)[1] : '', state.search ? '搜索：' + state.search : '', state.drill ? '图表：' + state.drill.label : ''].filter(Boolean);
    const csv = [['页面', meta.title], ['区域', state.site ? D.siteLabel(state.site) : '全部'], ['时间', state.from + ' 至 ' + state.to], ['粒度', state.grain], ['筛选', filters.join(' / ') || '全部'], ['规则版本', '2026.09'], ['导出时间', new Date().toISOString()], [], headers, ...rows].map(r => r.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = meta.title + '-' + state.to + '.csv'; link.hidden = true; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出当前筛选范围的 ' + tableRows.length + ' 条记录');
  }
  function applyDrill(d) { state.drill = d; state.page = 1; state.tab = 'all'; renderTable(); }
  function bind() {
    $('[data-query-form]').addEventListener('submit', event => {
      event.preventDefault(); const from = $('[data-date-from]').value, to = $('[data-date-to]').value;
      if (!from || !to || from > to) { toast('请选择有效时间范围，开始日期不能晚于结束日期'); return; }
      if ((Date.parse(to + 'T00:00:00+08:00') - Date.parse(from + 'T00:00:00+08:00')) / 86400000 >= 90) { toast('单次分析范围最多为 90 天，请缩小时间范围'); return; }
      state.site = $('[data-site]').value; state.from = from; state.to = to; state.grain = $('[data-grain]').value; state.compare = $('[data-compare]').checked;
      state.type = $('[data-type]') ? $('[data-type]').value : ''; state.drill = null; state.tab = 'all'; state.page = 1;
      const query = $('[data-query]'); query.disabled = true; query.textContent = '查询中'; $('[data-analysis-main]').setAttribute('aria-busy', 'true');
      requestAnimationFrame(() => { try { render(); } finally { query.disabled = false; query.textContent = '查询'; $('[data-analysis-main]').removeAttribute('aria-busy'); } });
    });
    $('[data-range]').addEventListener('change', event => {
      if (event.target.value === 'custom') return;
      const length = Number(event.target.value); $('[data-date-from]').value = D.dates[180 - length]; $('[data-date-to]').value = D.dates[179];
    });
    [$('[data-date-from]'), $('[data-date-to]')].forEach(input => input.addEventListener('change', () => { $('[data-range]').value = 'custom'; }));
    $('[data-table-search]').addEventListener('input', event => { state.search = event.target.value.trim(); state.page = 1; renderTable(); });
    $('[data-page-size]').addEventListener('change', event => { state.size = Number(event.target.value); state.page = 1; renderTable(); });
    $('[data-page-jump]').addEventListener('change', jumpToPage);
    $('[data-page-jump]').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); jumpToPage(); } });
    document.addEventListener('click', event => {
      const target = event.target.closest('[data-action], [data-drill], [data-tab], [data-chart-index], [data-page-prev], [data-page-next], [data-reset], [data-clear-drill]');
      if (!target) return;
      if (target.dataset.drill) { applyDrill(JSON.parse(target.dataset.drill)); return; }
      if (target.dataset.tab) { state.tab = target.dataset.tab; state.page = 1; renderTable(); return; }
      if (target.hasAttribute('data-page-prev')) { state.page--; renderTable(); return; }
      if (target.hasAttribute('data-page-next')) { state.page++; renderTable(); return; }
      if (target.hasAttribute('data-reset')) { state.search = ''; state.tab = 'all'; state.drill = null; state.page = 1; $('[data-table-search]').value = ''; renderTable(); return; }
      if (target.hasAttribute('data-clear-drill')) { state.drill = null; state.page = 1; renderTable(); return; }
      if (target.hasAttribute('data-chart-index')) {
        const data = chartTables[target.dataset.chartKey]; if (!data || !data.groups) return;
        const g = data.groups[Number(target.dataset.chartIndex)];
        if (target.dataset.chartKey === 'object') { operationDetail(state.objectId); return; }
        const dates = g.map(i => D.dates[i]); applyDrill({ field: 'dates', value: dates, label: dates[0] + (dates.length > 1 ? ' 至 ' + dates[dates.length - 1] : '') });
        if (kind === 'operation' && target.dataset.chartKey === 'alerts') openKpi('alerts');
        return;
      }
      const key = target.dataset.action, value = target.dataset.value;
      if (key === 'kpi') openKpi(value);
      else if (key === 'chart-table') showChartTable(value);
      else if (key === 'risk-detail') riskDetail(value);
      else if (key === 'object-detail') operationDetail(value);
      else if (key === 'event-detail') eventDetail(value);
      else if (key === 'objects') showObjects();
      else if (key === 'definitions') definitions();
      else if (key === 'export') exportRows();
      else if (key === 'close-modal') closeModal();
      else if (key === 'select-object') { closeModal(true); state.objectId = value; const node = $('[data-object-panel]'); node.outerHTML = objectPanel(); $('[data-object-id]').focus(); }
      else if (key === 'source-filter' || key === 'target-filter') { closeModal(true); applyDrill({ field: key === 'source-filter' ? 'source' : 'assetId', value, label: key === 'source-filter' ? value : asset(value).name }); }
    });
    document.addEventListener('change', event => {
      if (event.target.hasAttribute('data-object-asset')) { state.objectId = context.objects.find(o => o.assetId === event.target.value).id; $('[data-object-panel]').outerHTML = objectPanel(); $('[data-object-id]').focus(); }
      if (event.target.hasAttribute('data-object-id')) { state.objectId = event.target.value; $('[data-object-panel]').outerHTML = objectPanel(); $('[data-object-id]').focus(); }
    });
    document.addEventListener('input', event => {
      if (!event.target.hasAttribute('data-modal-search')) return;
      const q = event.target.value.toLowerCase(); let count = 0;
      $('[data-modal-body]').querySelectorAll('table').forEach(table => { count += layers.paginate(table).search(q); });
      $('[data-modal-count]').textContent = '显示 ' + count + ' 条记录';
    });
    document.addEventListener('click', event => { if (dialogs.length && event.target === $('[data-sa-overlay]')) closeModal(); });
    document.addEventListener('keydown', event => {
      if (!$('[data-sa-overlay]').hidden) {
        if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }
        if (event.key === 'Tab') {
          const nodes = [...$('[data-sa-overlay]').querySelectorAll('button, input, select, a[href], [tabindex="0"]')].filter(n => !n.disabled && !n.closest('[hidden]'));
          const first = nodes[0], last = nodes[nodes.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      } else if (['Enter', ' '].includes(event.key) && event.target.hasAttribute('data-chart-index')) { event.preventDefault(); event.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    });
    window.addEventListener('resize', scaleCanvas);
  }
  function init() {
    $('[data-title]').textContent = meta.title; $('[data-page-title]').textContent = meta.title; $('[data-subtitle]').textContent = meta.subtitle; $('[data-table-title]').textContent = meta.table;
    $('[data-site]').innerHTML = '<option value="">全部区域</option>' + D.sites.map(s => '<option value="' + e(s.id) + '">' + e(D.siteLabel(s.id)) + '</option>').join('');
    $('[data-date-from]').value = state.from; $('[data-date-to]').value = state.to;
    if (kind !== 'compliance') {
      const options = kind === 'operation' ? [...new Set(D.assets.map(a => a.type))] : D.attackTypes;
      $('[data-extra-filters]').innerHTML = '<label>' + (kind === 'operation' ? '设备类型' : '攻击类型') + '<select data-type aria-label="' + (kind === 'operation' ? '设备类型' : '攻击类型') + '"><option value="">全部</option>' + options.map(v => '<option>' + e(v) + '</option>').join('') + '</select></label>';
    }
    $('[data-table-tabs]').innerHTML = meta.tabs.map(([id, label]) => '<button type="button" data-tab="' + id + '" aria-pressed="' + (id === 'all') + '">' + e(label) + '</button>').join('');
    bind(); render();
  }
  document.addEventListener('DOMContentLoaded', init);
}());
