(function () {
  "use strict";

  const DESIGN_WIDTH = 1920;
  const DESIGN_HEIGHT = 1080;
  const MIN_PAGE_SCALE = 0.68;

  function updatePrototypeScale() {
    const viewport = document.getElementById("prototype-viewport");
    const stage = document.getElementById("prototype-stage");
    const canvas = document.getElementById("prototype-canvas");
    if (!viewport || !stage || !canvas) {
      return;
    }

    const scaleToFit = Math.min(
      viewport.clientWidth / DESIGN_WIDTH,
      viewport.clientHeight / DESIGN_HEIGHT
    );
    const scale = Math.max(MIN_PAGE_SCALE, scaleToFit);
    const stageWidth = DESIGN_WIDTH * scale;
    const stageHeight = DESIGN_HEIGHT * scale;

    stage.style.width = stageWidth + "px";
    stage.style.height = stageHeight + "px";
    canvas.style.transform = "scale(" + scale + ")";
    stage.style.marginLeft = Math.max(0, (viewport.clientWidth - stageWidth) / 2) + "px";
    stage.style.marginTop = Math.max(0, (viewport.clientHeight - stageHeight) / 2) + "px";
  }

  function createUnit(id, name, type, status, options) {
    const config = options || {};
    const defaultIssue = "关键设备、部署位置及上下游关系均符合检查规则";
    return {
      id: id,
      name: name,
      type: type,
      status: status,
      gatewayCount: config.gatewayCount === undefined ? 1 : config.gatewayCount,
      encryptionCount: config.encryptionCount === undefined ? 1 : config.encryptionCount,
      routerCount: config.routerCount === undefined ? 1 : config.routerCount,
      issue: config.issue || defaultIssue,
      deviceCount: config.deviceCount || 8,
      onlineCount: config.onlineCount || config.deviceCount || 8,
      alarmCount: config.alarmCount || 0
    };
  }

  /*
   * 原型数据以“空间资源 / 部署位置”数组为入口动态生成卡片。
   * 接入真实系统时替换 architectureUnits 即可，不需要改卡片 DOM 结构。
   */
  const architectureUnits = [
    createUnit("fujian-province", "福建省侧", "省侧 / 主站", "normal", {
      gatewayCount: 2,
      encryptionCount: 4,
      routerCount: 2,
      issue: "主备出口关键设备、部署位置及上下游关系均符合检查规则",
      deviceCount: 18,
      onlineCount: 18,
      alarmCount: 1
    }),
    createUnit("fuzhou", "福州", "地市", "normal", {
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 14
    }),
    createUnit("xiamen", "厦门", "地市", "risk", {
      gatewayCount: 2,
      encryptionCount: 1,
      routerCount: 2,
      issue: "仅检测到 1 台纵向加密认证装置，未形成设备冗余",
      deviceCount: 12,
      alarmCount: 1
    }),
    createUnit("quanzhou", "泉州", "地市", "noncompliant", {
      encryptionCount: 0,
      issue: "地市网管网出口未检测到纵向加密认证装置",
      deviceCount: 11,
      onlineCount: 10,
      alarmCount: 3
    }),
    createUnit("zhangzhou", "漳州", "地市", "normal", {
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 13
    }),
    createUnit("putian", "莆田", "地市", "normal", {
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 10
    }),
    createUnit("sanming", "三明", "地市", "normal", {
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 12,
      alarmCount: 1
    }),
    createUnit("nanping", "南平", "地市", "normal", {
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
    }),
    createUnit("longyan", "龙岩", "地市", "normal", {
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
    }),
    createUnit("ningde", "宁德", "地市", "normal", {
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
    }),
    createUnit("fuzhou-backup", "福州备调", "独立站点", "risk", {
      issue: "备用出口关键设备未形成双机冗余，存在单点故障风险",
      deviceCount: 8
    }),
    createUnit("fuqing-site", "福清站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 7
    }),
    createUnit("jinjiang-site", "晋江站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 7
    }),
    createUnit("shishi-site", "石狮站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 6
    }),
    createUnit("zhangzhou-west", "漳州西站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 6
    }),
    createUnit("putian-east", "莆田东站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 6
    }),
    createUnit("sanming-north", "三明北站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 6
    }),
    createUnit("nanping-substation", "南平变电站", "独立站点", "normal", {
      issue: "必要设备存在且部署位置、连接关系符合检查规则",
      deviceCount: 6
    })
  ];

  const statusMeta = {
    normal: {
      cardClass: "architecture-card--normal",
      tagClass: "status-tag--success",
      label: "架构正常",
      securityLabel: "纵密完整"
    },
    risk: {
      cardClass: "architecture-card--risk",
      tagClass: "status-tag--warning",
      label: "存在风险",
      securityLabel: "纵密 ×1"
    },
    noncompliant: {
      cardClass: "architecture-card--noncompliant",
      tagClass: "status-tag--danger",
      label: "架构不合规",
      securityLabel: "纵密缺失"
    }
  };

  const deviceCatalog = {
    "gateway-ne": {
      icon: "网",
      name: "网关网元-01",
      type: "传输网网关网元",
      category: "network",
      ip: "172.16.17.21",
      vendor: "华为",
      model: "OptiX OSN 9800",
      status: "在线",
      statusTone: "success",
      uptime: "179 天 17 小时",
      cpu: "不支持采集",
      memory: "不支持采集",
      portStatus: "8 / 8 正常",
      alarmCount: "0",
      lastAlarm: "2026-08-30 18:12:06"
    },
    "management-host": {
      icon: "服",
      name: "网管服务器-01",
      type: "网管服务器",
      category: "host",
      ip: "10.28.16.11",
      vendor: "新华三",
      model: "H3C UniServer R4900 G5",
      status: "在线",
      statusTone: "success",
      uptime: "126 天 08:42:19",
      cpu: "36%",
      memory: "58%",
      portStatus: "",
      alarmCount: "0",
      lastAlarm: "2026-08-29 09:31:45"
    },
    "aggregation-switch": {
      icon: "交",
      name: "汇聚交换机-01",
      type: "汇聚交换机",
      category: "network",
      ip: "10.28.16.1",
      vendor: "华为",
      model: "CloudEngine S6730-H",
      status: "在线",
      statusTone: "success",
      uptime: "216 天 03:24:47",
      cpu: "31%",
      memory: "46%",
      portStatus: "46 正常 / 2 关闭",
      alarmCount: "0",
      lastAlarm: "2026-08-28 14:20:33"
    },
    firewall: {
      icon: "防",
      name: "边界防火墙-01",
      type: "防火墙",
      category: "network",
      ip: "10.28.16.254",
      vendor: "深信服",
      model: "AF-2000-FH2130B",
      status: "告警",
      statusTone: "warning",
      uptime: "89 天 15:32:48",
      cpu: "52%",
      memory: "68%",
      portStatus: "11 正常 / 1 异常",
      alarmCount: "2",
      lastAlarm: "2026-08-31 09:48:12"
    },
    encryption: {
      icon: "密",
      name: "纵向加密-01",
      type: "纵向加密认证装置",
      category: "security",
      ip: "10.28.17.21",
      vendor: "南瑞",
      model: "纵向加密认证装置（原型）",
      status: "在线",
      statusTone: "success",
      uptime: "173 天 21:18:36",
      cpu: "支持能力待确认",
      memory: "支持能力待确认",
      portStatus: "4 / 4 正常",
      alarmCount: "0",
      lastAlarm: "2026-08-27 16:03:28"
    },
    router: {
      icon: "路",
      name: "出口路由器-01",
      type: "出口路由器",
      category: "network",
      ip: "10.28.18.1",
      vendor: "华为",
      model: "NetEngine AR6280",
      status: "在线",
      statusTone: "success",
      uptime: "295 天 18:52:22",
      cpu: "42%",
      memory: "61%",
      portStatus: "23 正常 / 1 关闭",
      alarmCount: "1",
      lastAlarm: "2026-08-31 08:16:07"
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    updatePrototypeScale();
    window.requestAnimationFrame(updatePrototypeScale);

    const overviewView = document.querySelector("[data-overview-view]");
    const topologyDetailView = document.querySelector("[data-topology-detail-view]");
    const provinceCardContainer = document.querySelector("[data-province-card-container]");
    const cityCardContainer = document.querySelector("[data-city-card-container]");
    const visibleLocationCount = document.querySelector("[data-visible-location-count]");
    const searchInput = document.querySelector("[data-architecture-search]");
    const filterButtons = Array.from(document.querySelectorAll("[data-architecture-filter]"));
    let activeFilter = "all";
    let activeUnit = architectureUnits.find(function (unit) { return unit.id === "quanzhou"; });
    let activeDeviceId = "aggregation-switch";

    function setMetricValues() {
      const normalCount = architectureUnits.filter(function (unit) { return unit.status === "normal"; }).length;
      const riskCount = architectureUnits.filter(function (unit) { return unit.status === "risk"; }).length;
      const noncompliantCount = architectureUnits.filter(function (unit) { return unit.status === "noncompliant"; }).length;
      const compliantRate = ((normalCount + riskCount) / architectureUnits.length * 100).toFixed(1);

      document.querySelector("[data-metric-total]").textContent = architectureUnits.length;
      document.querySelector("[data-metric-normal]").textContent = normalCount;
      document.querySelector("[data-metric-risk]").textContent = riskCount;
      document.querySelector("[data-metric-noncompliant]").textContent = noncompliantCount;
      document.querySelector("[data-metric-rate]").textContent = compliantRate + "%";
    }

    function createArchitectureCard(unit) {
      const meta = statusMeta[unit.status];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "architecture-card " + meta.cardClass;
      card.dataset.architectureUnitId = unit.id;
      card.setAttribute("aria-label", unit.name + "，" + meta.label + "，" + unit.issue + "，点击查看实际网络拓扑");

      const header = document.createElement("span");
      header.className = "architecture-card__header";
      const heading = document.createElement("span");
      heading.className = "architecture-card__heading";
      const name = document.createElement("strong");
      name.className = "architecture-card__name";
      name.textContent = unit.name;
      const type = document.createElement("span");
      type.className = "architecture-card__type";
      type.textContent = unit.type;
      heading.append(name, type);
      const status = document.createElement("span");
      status.className = "status-tag " + meta.tagClass;
      status.textContent = meta.label;
      header.append(heading, status);

      const topology = document.createElement("span");
      topology.className = "architecture-card__topology";
      const topologyImage = document.createElement("img");
      topologyImage.className = "architecture-card__topology-image";
      topologyImage.src = "assets/architecture-card-topology-light.png";
      topologyImage.alt = "";
      topologyImage.setAttribute("aria-hidden", "true");
      const gatewayLabel = document.createElement("span");
      gatewayLabel.className = "architecture-card__node-label architecture-card__node-label--gateway";
      gatewayLabel.textContent = "网关网元";
      const securityLabel = document.createElement("span");
      securityLabel.className = "architecture-card__node-label architecture-card__node-label--security";
      securityLabel.textContent = meta.securityLabel;
      const routerLabel = document.createElement("span");
      routerLabel.className = "architecture-card__node-label architecture-card__node-label--router";
      routerLabel.textContent = "路由器";
      topology.append(topologyImage, gatewayLabel, securityLabel, routerLabel);

      const counts = document.createElement("span");
      counts.className = "architecture-card__counts";
      counts.innerHTML =
        "<span>网关 <strong>" + unit.gatewayCount + "</strong></span>" +
        "<span>纵密 <strong>" + unit.encryptionCount + "</strong></span>" +
        "<span>路由 <strong>" + unit.routerCount + "</strong></span>";
      const issue = document.createElement("span");
      issue.className = "architecture-card__issue";
      issue.textContent = unit.issue;
      const drill = document.createElement("span");
      drill.className = "architecture-card__drill";
      drill.textContent = "查看实际拓扑 →";

      card.append(header, topology, counts, issue, drill);
      card.addEventListener("click", function () {
        openTopologyDetail(unit);
      });
      return card;
    }

    function createEmptyState(message) {
      const empty = document.createElement("div");
      empty.className = "architecture-empty";
      empty.textContent = message;
      return empty;
    }

    function renderArchitectureCards() {
      const keyword = searchInput.value.trim().toLowerCase();
      const filtered = architectureUnits.filter(function (unit) {
        const matchesStatus = activeFilter === "all" || unit.status === activeFilter;
        const matchesKeyword = !keyword || (unit.name + " " + unit.type).toLowerCase().includes(keyword);
        return matchesStatus && matchesKeyword;
      });
      const province = filtered.filter(function (unit) { return unit.type.indexOf("省侧") !== -1; });
      const cities = filtered.filter(function (unit) { return unit.type.indexOf("省侧") === -1; });

      provinceCardContainer.replaceChildren();
      if (province.length) {
        province.forEach(function (unit) {
          provinceCardContainer.appendChild(createArchitectureCard(unit));
        });
      } else {
        provinceCardContainer.appendChild(createEmptyState("当前筛选条件下无省侧架构卡片"));
      }

      cityCardContainer.replaceChildren();
      if (cities.length) {
        cities.forEach(function (unit) {
          cityCardContainer.appendChild(createArchitectureCard(unit));
        });
      } else {
        cityCardContainer.appendChild(createEmptyState("未找到符合条件的地市或独立站点"));
      }
      visibleLocationCount.textContent = cities.length;
    }

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        activeFilter = button.dataset.architectureFilter;
        filterButtons.forEach(function (item) {
          const isActive = item === button;
          item.classList.toggle("is-active", isActive);
          item.setAttribute("aria-pressed", String(isActive));
        });
        renderArchitectureCards();
      });
    });

    searchInput.addEventListener("input", renderArchitectureCards);
    document.querySelector("[data-clear-search]").addEventListener("click", function () {
      searchInput.value = "";
      activeFilter = "all";
      filterButtons.forEach(function (item) {
        const isActive = item.dataset.architectureFilter === "all";
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
      renderArchitectureCards();
      searchInput.focus();
    });

    const topologyTitle = document.querySelector("[data-topology-title]");
    const detailContextTitle = document.querySelector("[data-detail-context-title]");
    const detailContextIssue = document.querySelector("[data-detail-context-issue]");
    const detailContextStatus = document.querySelector("[data-detail-context-status]");
    const problemMarker = document.querySelector("[data-topology-problem-marker]");
    const problemText = document.querySelector("[data-topology-problem-text]");
    const encryptionNode = document.querySelector('[data-device-id="encryption"]');

    function renderUnitDetail(unit) {
      const meta = statusMeta[unit.status];
      topologyTitle.textContent = unit.name + "实际网络拓扑";
      detailContextTitle.textContent = unit.name + "网络架构详情";
      detailContextIssue.textContent = unit.issue;
      detailContextStatus.className = "status-tag " + meta.tagClass;
      detailContextStatus.textContent = meta.label;
      document.querySelector("[data-topology-device-count]").textContent = unit.deviceCount;
      document.querySelector("[data-topology-online-count]").textContent = unit.onlineCount;
      document.querySelector("[data-topology-alarm-count]").textContent = unit.alarmCount;
      document.querySelector("[data-topology-issue-count]").textContent = unit.status === "normal" ? "0" : "1";

      if (unit.status === "normal") {
        problemMarker.hidden = true;
        encryptionNode.hidden = false;
      } else {
        problemMarker.hidden = false;
        problemMarker.classList.toggle("topology-problem-marker--risk", unit.status === "risk");
        problemText.textContent = unit.status === "risk"
          ? "当前仅检测到 1 台纵向加密装置，未形成冗余"
          : "规定边界位置未检测到纵向加密认证装置";
        encryptionNode.hidden = unit.status === "noncompliant";
      }
    }

    function openTopologyDetail(unit) {
      activeUnit = unit;
      overviewView.hidden = true;
      topologyDetailView.hidden = false;
      renderUnitDetail(unit);
      resetTopology();
      selectDevice("aggregation-switch");
      document.querySelector("[data-back-overview]").focus();
    }

    document.querySelector("[data-back-overview]").addEventListener("click", function () {
      topologyDetailView.hidden = true;
      overviewView.hidden = false;
      const sourceCard = document.querySelector('[data-architecture-unit-id="' + activeUnit.id + '"]');
      if (sourceCard) {
        sourceCard.focus();
      }
    });

    const deviceNodes = Array.from(document.querySelectorAll("[data-device-id]"));
    const deviceSummaryIcon = document.querySelector("[data-device-summary-icon]");
    const deviceSummaryName = document.querySelector("[data-device-summary-name]");
    const deviceSummaryStatus = document.querySelector("[data-device-summary-status]");
    const basicInfo = document.querySelector("[data-device-basic-info]");
    const runtimeInfo = document.querySelector("[data-device-runtime]");

    function appendDetailRow(list, labelText, valueText) {
      const row = document.createElement("div");
      row.className = "device-detail-row";
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = labelText;
      value.textContent = valueText;
      row.append(label, value);
      list.appendChild(row);
    }

    function appendRuntimeItem(container, labelText, valueText, tone, wide) {
      const item = document.createElement("div");
      item.className = "runtime-item" + (wide ? " runtime-item--wide" : "");
      const label = document.createElement("span");
      label.className = "runtime-item__label";
      label.textContent = labelText;
      const value = document.createElement("strong");
      value.className = "runtime-item__value" + (tone ? " is-" + tone : "");
      value.textContent = valueText;
      item.append(label, value);
      container.appendChild(item);
    }

    function selectDevice(deviceId) {
      const device = deviceCatalog[deviceId];
      if (!device) {
        return;
      }
      activeDeviceId = deviceId;
      deviceNodes.forEach(function (node) {
        const selected = node.dataset.deviceId === deviceId;
        node.classList.toggle("is-selected", selected);
        node.setAttribute("aria-pressed", String(selected));
      });

      deviceSummaryIcon.textContent = device.icon;
      deviceSummaryName.textContent = device.name;
      deviceSummaryStatus.className = "device-summary__status" +
        (device.statusTone === "success" ? "" : " is-" + device.statusTone);
      deviceSummaryStatus.replaceChildren();
      const statusDot = document.createElement("span");
      statusDot.className = "status-dot status-dot--" + device.statusTone;
      deviceSummaryStatus.append(statusDot, document.createTextNode(device.status));

      basicInfo.replaceChildren();
      appendDetailRow(basicInfo, "设备名称", device.name);
      appendDetailRow(basicInfo, "设备类型", device.type);
      appendDetailRow(basicInfo, "管理 IP", device.ip);
      appendDetailRow(basicInfo, "厂商", device.vendor);
      appendDetailRow(basicInfo, "型号", device.model);
      appendDetailRow(basicInfo, "在线状态", device.status);
      appendDetailRow(basicInfo, "运行时长", device.uptime);

      runtimeInfo.replaceChildren();
      appendRuntimeItem(runtimeInfo, "CPU 占用率", device.cpu);
      appendRuntimeItem(runtimeInfo, "内存占用率", device.memory);
      if (device.category !== "host") {
        appendRuntimeItem(
          runtimeInfo,
          "端口状态",
          device.portStatus,
          device.portStatus.indexOf("异常") !== -1 ? "error" : ""
        );
      }
      appendRuntimeItem(runtimeInfo, "当前告警数", device.alarmCount + " 条", Number(device.alarmCount) > 0 ? "warning" : "");
      appendRuntimeItem(runtimeInfo, "最近一次告警时间", device.lastAlarm, "", true);
    }

    deviceNodes.forEach(function (node) {
      node.addEventListener("click", function (event) {
        event.stopPropagation();
        selectDevice(node.dataset.deviceId);
      });
    });

    /* 拓扑缩放、恢复与拖拽。 */
    const topologyViewport = document.querySelector("[data-topology-viewport]");
    const topologyTransform = document.querySelector("[data-topology-transform]");
    const topologyScaleText = document.querySelector("[data-topology-scale]");
    const zoomInButton = document.querySelector("[data-topology-zoom-in]");
    const zoomOutButton = document.querySelector("[data-topology-zoom-out]");
    const resetButton = document.querySelector("[data-topology-reset]");
    const MIN_TOPOLOGY_SCALE = 0.7;
    const MAX_TOPOLOGY_SCALE = 1.8;
    const TOPOLOGY_SCALE_STEP = 0.1;
    let topologyScale = 1;
    let topologyPanX = 0;
    let topologyPanY = 0;
    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let panOriginX = 0;
    let panOriginY = 0;

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function renderTopologyTransform() {
      topologyTransform.style.transform =
        "translate(-50%, -50%) translate(" + topologyPanX + "px, " + topologyPanY + "px) scale(" + topologyScale + ")";
      topologyScaleText.textContent = Math.round(topologyScale * 100) + "%";
      zoomInButton.disabled = topologyScale >= MAX_TOPOLOGY_SCALE;
      zoomOutButton.disabled = topologyScale <= MIN_TOPOLOGY_SCALE;
    }

    function setTopologyScale(nextScale) {
      topologyScale = Number(clamp(nextScale, MIN_TOPOLOGY_SCALE, MAX_TOPOLOGY_SCALE).toFixed(2));
      renderTopologyTransform();
    }

    function resetTopology() {
      topologyScale = 1;
      topologyPanX = 0;
      topologyPanY = 0;
      renderTopologyTransform();
    }

    zoomInButton.addEventListener("click", function () {
      setTopologyScale(topologyScale + TOPOLOGY_SCALE_STEP);
    });
    zoomOutButton.addEventListener("click", function () {
      setTopologyScale(topologyScale - TOPOLOGY_SCALE_STEP);
    });
    resetButton.addEventListener("click", resetTopology);

    topologyViewport.addEventListener("wheel", function (event) {
      if (!event.ctrlKey) {
        return;
      }
      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      setTopologyScale(topologyScale + direction * TOPOLOGY_SCALE_STEP);
    }, { passive: false });

    topologyViewport.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || event.target.closest("[data-device-id]")) {
        return;
      }
      isPanning = true;
      panStartX = event.clientX;
      panStartY = event.clientY;
      panOriginX = topologyPanX;
      panOriginY = topologyPanY;
      topologyViewport.classList.add("is-panning");
      topologyViewport.setPointerCapture(event.pointerId);
    });

    topologyViewport.addEventListener("pointermove", function (event) {
      if (!isPanning) {
        return;
      }
      topologyPanX = panOriginX + (event.clientX - panStartX) / topologyScale;
      topologyPanY = panOriginY + (event.clientY - panStartY) / topologyScale;
      renderTopologyTransform();
    });

    function endPanning(event) {
      if (!isPanning) {
        return;
      }
      isPanning = false;
      topologyViewport.classList.remove("is-panning");
      if (topologyViewport.hasPointerCapture(event.pointerId)) {
        topologyViewport.releasePointerCapture(event.pointerId);
      }
    }

    topologyViewport.addEventListener("pointerup", endPanning);
    topologyViewport.addEventListener("pointercancel", endPanning);

    /* 设备配置弹窗：只验证入口与交互，能力边界在弹窗中明确说明。 */
    const modalLayer = document.querySelector("[data-config-modal-layer]");
    const configDeviceName = document.querySelector("[data-config-device-name]");
    const portMonitorField = document.querySelector("[data-port-monitor-field]");
    const configForm = document.querySelector("[data-device-config-form]");
    let lastFocusedElement = null;

    function openConfigModal() {
      const device = deviceCatalog[activeDeviceId];
      if (!device) {
        return;
      }
      lastFocusedElement = document.activeElement;
      configDeviceName.value = device.name + "（" + device.ip + "）";
      portMonitorField.hidden = device.category === "host";
      modalLayer.hidden = false;
      document.querySelector("[data-close-config]").focus();
    }

    function closeConfigModal() {
      modalLayer.hidden = true;
      if (lastFocusedElement) {
        lastFocusedElement.focus();
      }
    }

    document.querySelector("[data-open-config]").addEventListener("click", openConfigModal);
    document.querySelectorAll("[data-close-config]").forEach(function (button) {
      button.addEventListener("click", closeConfigModal);
    });
    modalLayer.addEventListener("click", function (event) {
      if (event.target === modalLayer) {
        closeConfigModal();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modalLayer.hidden) {
        closeConfigModal();
      }
    });

    function showToast(message) {
      let toast = document.querySelector("#prototype-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "prototype-toast";
        toast.className = "prototype-toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
      }
      toast.innerHTML =
        '<span class="prototype-toast__icon" aria-hidden="true">i</span>' +
        "<span>" + message + "</span>";
      toast.classList.add("is-visible");
      window.clearTimeout(showToast.timer);
      showToast.timer = window.setTimeout(function () {
        toast.classList.remove("is-visible");
      }, 2600);
    }

    configForm.addEventListener("submit", function (event) {
      event.preventDefault();
      closeConfigModal();
      showToast("已记录原型配置。真实下发、权限校验和回退机制需在对接二次平台后实现。");
    });

    const refreshButton = document.querySelector("[data-refresh-page]");
    refreshButton.addEventListener("click", function () {
      const now = new Date();
      const twoDigits = function (value) { return String(value).padStart(2, "0"); };
      const formatted = [
        now.getFullYear(),
        "-", twoDigits(now.getMonth() + 1),
        "-", twoDigits(now.getDate()),
        " ", twoDigits(now.getHours()),
        ":", twoDigits(now.getMinutes()),
        ":", twoDigits(now.getSeconds())
      ].join("");
      document.querySelectorAll("[data-page-updated-time]").forEach(function (element) {
        element.textContent = formatted;
      });
      refreshButton.textContent = "✓ 已刷新";
      showToast("架构卡片、拓扑状态和告警信息已刷新（原型演示）。");
      window.setTimeout(function () {
        refreshButton.textContent = "↻ 刷新";
      }, 1600);
    });

    setMetricValues();
    renderArchitectureCards();
    resetTopology();
    selectDevice(activeDeviceId);
  });

  window.addEventListener("resize", updatePrototypeScale);
  window.addEventListener("load", updatePrototypeScale);
}());
