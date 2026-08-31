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
      role: config.role || "city",
      mapX: config.mapX,
      mapY: config.mapY,
      countInMetrics: config.countInMetrics !== false,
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
   * 总览以“主服—备服—网管网—9 个地市”为统一架构骨架。
   * 网管网是可查看详细拓扑的承载网络节点，但不计入“部署位置”统计。
   */
  const architectureUnits = [
    createUnit("master-service", "主服", "省侧 / 主调", "normal", {
      role: "master",
      mapX: 19.9,
      mapY: 17.1,
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      issue: "省侧主调出口防护路径完整，主服节点架构正常",
      deviceCount: 16,
      onlineCount: 16,
      alarmCount: 1
    }),
    createUnit("backup-service", "备服", "省侧 / 备调", "risk", {
      role: "backup",
      mapX: 80.1,
      mapY: 17.1,
      gatewayCount: 2,
      encryptionCount: 1,
      routerCount: 2,
      issue: "省侧备调出口满足必要要求，但纵向加密装置未形成双机冗余",
      deviceCount: 13,
      onlineCount: 13,
      alarmCount: 1
    }),
    createUnit("management-network", "网管网", "承载网络", "normal", {
      role: "network",
      mapX: 49.7,
      mapY: 47,
      countInMetrics: false,
      gatewayCount: 0,
      encryptionCount: 0,
      routerCount: 8,
      issue: "省侧主备节点与 9 个地市通过网管网形成双向承载关系",
      deviceCount: 20,
      onlineCount: 20,
      alarmCount: 2
    }),
    createUnit("fuzhou", "福州", "地市", "normal", {
      mapX: 7.6,
      mapY: 83.1,
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 14
    }),
    createUnit("xiamen", "厦门", "地市", "risk", {
      mapX: 18.8,
      mapY: 83.1,
      gatewayCount: 2,
      encryptionCount: 1,
      routerCount: 2,
      issue: "仅检测到 1 台纵向加密认证装置，未形成设备冗余",
      deviceCount: 12,
      alarmCount: 1
    }),
    createUnit("zhangzhou", "漳州", "地市", "normal", {
      mapX: 29.1,
      mapY: 83.1,
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 13
    }),
    createUnit("quanzhou", "泉州", "地市", "noncompliant", {
      mapX: 39.4,
      mapY: 83.1,
      encryptionCount: 0,
      issue: "地市网管网出口未检测到纵向加密认证装置",
      deviceCount: 11,
      onlineCount: 10,
      alarmCount: 3
    }),
    createUnit("sanming", "三明", "地市", "normal", {
      mapX: 49.8,
      mapY: 83.1,
      gatewayCount: 2,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 12,
      alarmCount: 1
    }),
    createUnit("putian", "莆田", "地市", "normal", {
      mapX: 60.1,
      mapY: 83.1,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 10
    }),
    createUnit("nanping", "南平", "地市", "normal", {
      mapX: 70.4,
      mapY: 83.1,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
    }),
    createUnit("longyan", "龙岩", "地市", "normal", {
      mapX: 80.8,
      mapY: 83.1,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
    }),
    createUnit("ningde", "宁德", "地市", "normal", {
      mapX: 92,
      mapY: 83.1,
      encryptionCount: 2,
      routerCount: 2,
      deviceCount: 9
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

  const networkRouterLayout = {
    cores: [
      { id: "network-core-a", name: "省级核心路由器-A", label: "核心路由器 A", x: 38, y: 13, ip: "10.60.0.1" },
      { id: "network-core-b", name: "省级核心路由器-B", label: "核心路由器 B", x: 62, y: 13, ip: "10.60.0.2" }
    ],
    sites: [
      { id: "fuzhou", name: "福州", x: 17, y: 40 },
      { id: "xiamen", name: "厦门", x: 50, y: 40 },
      { id: "zhangzhou", name: "漳州", x: 83, y: 40 },
      { id: "quanzhou", name: "泉州", x: 17, y: 64 },
      { id: "sanming", name: "三明", x: 50, y: 64 },
      { id: "putian", name: "莆田", x: 83, y: 64 },
      { id: "nanping", name: "南平", x: 17, y: 88 },
      { id: "longyan", name: "龙岩", x: 50, y: 88 },
      { id: "ningde", name: "宁德", x: 83, y: 88 }
    ]
  };

  function registerNetworkRouter(id, name, ip, alarmCount) {
    deviceCatalog[id] = {
      icon: "路",
      name: name,
      type: "网管网路由器",
      category: "network",
      ip: ip,
      vendor: "华为",
      model: "NetEngine 8000 F8（原型）",
      status: alarmCount > 0 ? "告警" : "在线",
      statusTone: alarmCount > 0 ? "warning" : "success",
      uptime: "286 天 12:36:18",
      cpu: alarmCount > 0 ? "58%" : "34%",
      memory: alarmCount > 0 ? "67%" : "49%",
      portStatus: alarmCount > 0 ? "22 正常 / 1 异常 / 1 备用" : "23 正常 / 1 备用",
      alarmCount: String(alarmCount),
      lastAlarm: alarmCount > 0 ? "2026-08-31 09:24:16" : "2026-08-28 16:42:09"
    };
  }

  networkRouterLayout.cores.forEach(function (router) {
    registerNetworkRouter(router.id, router.name, router.ip, 0);
  });
  networkRouterLayout.sites.forEach(function (site, siteIndex) {
    const networkSegment = siteIndex + 1;
    registerNetworkRouter(
      "network-" + site.id + "-pe1",
      site.name + "边缘路由器-PE1",
      "10.60." + networkSegment + ".1",
      0
    );
    registerNetworkRouter(
      "network-" + site.id + "-pe2",
      site.name + "边缘路由器-PE2",
      "10.60." + networkSegment + ".2",
      site.id === "xiamen" || site.id === "ningde" ? 1 : 0
    );
  });

  document.addEventListener("DOMContentLoaded", function () {
    updatePrototypeScale();
    window.requestAnimationFrame(updatePrototypeScale);

    const overviewView = document.querySelector("[data-overview-view]");
    const topologyDetailView = document.querySelector("[data-topology-detail-view]");
    const architectureMapNodeContainer = document.querySelector("[data-architecture-map-node-container]");
    const visibleLocationCount = document.querySelector("[data-visible-location-count]");
    const searchInput = document.querySelector("[data-architecture-search]");
    const filterButtons = Array.from(document.querySelectorAll("[data-architecture-filter]"));
    let activeFilter = "all";
    let activeUnit = architectureUnits.find(function (unit) { return unit.id === "quanzhou"; });
    let activeDeviceId = "aggregation-switch";

    function setMetricValues() {
      const deploymentUnits = architectureUnits.filter(function (unit) { return unit.countInMetrics; });
      const normalCount = deploymentUnits.filter(function (unit) { return unit.status === "normal"; }).length;
      const riskCount = deploymentUnits.filter(function (unit) { return unit.status === "risk"; }).length;
      const noncompliantCount = deploymentUnits.filter(function (unit) { return unit.status === "noncompliant"; }).length;
      const compliantRate = ((normalCount + riskCount) / deploymentUnits.length * 100).toFixed(1);

      document.querySelector("[data-metric-total]").textContent = deploymentUnits.length;
      document.querySelector("[data-metric-normal]").textContent = normalCount;
      document.querySelector("[data-metric-risk]").textContent = riskCount;
      document.querySelector("[data-metric-noncompliant]").textContent = noncompliantCount;
      document.querySelector("[data-metric-rate]").textContent = compliantRate + "%";
    }

    function createArchitectureNode(unit) {
      const meta = statusMeta[unit.status];
      const iconText = {
        master: "主",
        backup: "备",
        network: "网",
        city: "市"
      }[unit.role] || "点";
      const node = document.createElement("button");
      node.type = "button";
      node.className = "architecture-map-node architecture-map-node--" + unit.role + " architecture-map-node--" + unit.status;
      node.dataset.architectureUnitId = unit.id;
      node.style.left = unit.mapX + "%";
      node.style.top = unit.mapY + "%";
      node.setAttribute("aria-label", unit.name + "，" + unit.type + "，" + meta.label + "，" + unit.issue + "，点击查看详细拓扑");

      const icon = document.createElement("span");
      icon.className = "architecture-map-node__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = iconText;

      const body = document.createElement("span");
      body.className = "architecture-map-node__body";
      const name = document.createElement("strong");
      name.className = "architecture-map-node__name";
      name.textContent = unit.name;
      const type = document.createElement("span");
      type.className = "architecture-map-node__type";
      type.textContent = unit.type;
      body.append(name, type);

      const status = document.createElement("span");
      status.className = "status-tag " + meta.tagClass;
      status.textContent = meta.label;

      const drill = document.createElement("span");
      drill.className = "architecture-map-node__drill";
      drill.textContent = "查看详细拓扑 →";

      node.append(icon, body, status, drill);
      node.addEventListener("click", function () {
        openTopologyDetail(unit);
      });
      return node;
    }

    function createEmptyState(message) {
      const empty = document.createElement("div");
      empty.className = "architecture-empty";
      empty.textContent = message;
      return empty;
    }

    function renderArchitectureMap() {
      const keyword = searchInput.value.trim().toLowerCase();
      const filtered = architectureUnits.filter(function (unit) {
        const matchesStatus = activeFilter === "all" || unit.status === activeFilter;
        const matchesKeyword = !keyword || (unit.name + " " + unit.type).toLowerCase().includes(keyword);
        return matchesStatus && matchesKeyword;
      });
      architectureMapNodeContainer.replaceChildren();
      if (filtered.length) {
        filtered.forEach(function (unit) {
          architectureMapNodeContainer.appendChild(createArchitectureNode(unit));
        });
      } else {
        architectureMapNodeContainer.appendChild(createEmptyState("未找到符合条件的架构节点"));
      }
      visibleLocationCount.textContent = filtered.length;
    }

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        activeFilter = button.dataset.architectureFilter;
        filterButtons.forEach(function (item) {
          const isActive = item === button;
          item.classList.toggle("is-active", isActive);
          item.setAttribute("aria-pressed", String(isActive));
        });
        renderArchitectureMap();
      });
    });

    searchInput.addEventListener("input", renderArchitectureMap);
    document.querySelector("[data-clear-search]").addEventListener("click", function () {
      searchInput.value = "";
      activeFilter = "all";
      filterButtons.forEach(function (item) {
        const isActive = item.dataset.architectureFilter === "all";
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });
      renderArchitectureMap();
      searchInput.focus();
    });

    const siteTopologyLayer = document.querySelector("[data-site-topology-layer]");
    const routerTopologyLayer = document.querySelector("[data-router-topology-layer]");
    const topologySubtitle = document.querySelector("[data-topology-subtitle]");

    function createRouterDeviceButton(router, extraClass, shortLabel) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "device-node router-device-node" + (extraClass ? " " + extraClass : "");
      button.dataset.deviceId = router.id;
      button.setAttribute("aria-label", router.name + "，点击查看设备详情");
      if (deviceCatalog[router.id] && deviceCatalog[router.id].statusTone === "warning") {
        button.classList.add("is-alarm");
      }

      const icon = document.createElement("span");
      icon.className = "device-node__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "路";
      const label = document.createElement("span");
      label.className = "device-node__label";
      label.textContent = shortLabel || router.label || router.name;
      button.append(icon, label);
      return button;
    }

    function appendRouterLink(svg, startX, startY, endX, endY, secondary) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(startX));
      line.setAttribute("y1", String(startY));
      line.setAttribute("x2", String(endX));
      line.setAttribute("y2", String(endY));
      line.setAttribute("class", "router-topology-link" + (secondary ? " router-topology-link--secondary" : ""));
      svg.appendChild(line);
    }

    function buildRouterTopology() {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "router-topology-links");
      svg.setAttribute("viewBox", "0 0 1000 600");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");

      const coreA = networkRouterLayout.cores[0];
      const coreB = networkRouterLayout.cores[1];
      appendRouterLink(svg, coreA.x * 10, coreA.y * 6, coreB.x * 10, coreB.y * 6, false);
      networkRouterLayout.sites.forEach(function (site) {
        appendRouterLink(svg, coreA.x * 10, coreA.y * 6 + 28, site.x * 10, site.y * 6 - 28, false);
        appendRouterLink(svg, coreB.x * 10, coreB.y * 6 + 28, site.x * 10, site.y * 6 - 28, true);
      });
      routerTopologyLayer.appendChild(svg);

      networkRouterLayout.cores.forEach(function (router) {
        const button = createRouterDeviceButton(router, "router-core-device", router.label);
        button.style.left = router.x + "%";
        button.style.top = router.y + "%";
        routerTopologyLayer.appendChild(button);
      });

      networkRouterLayout.sites.forEach(function (site) {
        const siteGroup = document.createElement("section");
        siteGroup.className = "router-site";
        siteGroup.style.left = site.x + "%";
        siteGroup.style.top = site.y + "%";
        siteGroup.setAttribute("aria-label", site.name + "地市双路由节点");

        const siteTitle = document.createElement("strong");
        siteTitle.className = "router-site__title";
        siteTitle.textContent = site.name;
        const deviceRow = document.createElement("div");
        deviceRow.className = "router-site__devices";
        deviceRow.append(
          createRouterDeviceButton({ id: "network-" + site.id + "-pe1", name: site.name + "边缘路由器-PE1" }, "", "PE1"),
          createRouterDeviceButton({ id: "network-" + site.id + "-pe2", name: site.name + "边缘路由器-PE2" }, "", "PE2")
        );
        siteGroup.append(siteTitle, deviceRow);
        routerTopologyLayer.appendChild(siteGroup);
      });
    }

    buildRouterTopology();

    const topologyTitle = document.querySelector("[data-topology-title]");
    const detailContextTitle = document.querySelector("[data-detail-context-title]");
    const detailContextIssue = document.querySelector("[data-detail-context-issue]");
    const detailContextStatus = document.querySelector("[data-detail-context-status]");
    const problemMarker = document.querySelector("[data-topology-problem-marker]");
    const problemText = document.querySelector("[data-topology-problem-text]");
    const encryptionNode = document.querySelector('[data-device-id="encryption"]');

    function renderUnitDetail(unit) {
      const meta = statusMeta[unit.status];
      const isManagementNetwork = unit.role === "network";
      topologyTitle.textContent = unit.name + "实际网络拓扑";
      topologySubtitle.textContent = isManagementNetwork
        ? "省级双核心路由器与 9 个地市双边缘路由器组成的网管网承载拓扑"
        : "真实纳管资产与连接关系；设备、告警及问题位置由交互层标注";
      detailContextTitle.textContent = unit.name + "网络架构详情";
      detailContextIssue.textContent = unit.issue;
      detailContextStatus.className = "status-tag " + meta.tagClass;
      detailContextStatus.textContent = meta.label;
      document.querySelector("[data-topology-device-count]").textContent = unit.deviceCount;
      document.querySelector("[data-topology-online-count]").textContent = unit.onlineCount;
      document.querySelector("[data-topology-alarm-count]").textContent = unit.alarmCount;
      document.querySelector("[data-topology-issue-count]").textContent = unit.status === "normal" ? "0" : "1";

      siteTopologyLayer.hidden = isManagementNetwork;
      routerTopologyLayer.hidden = !isManagementNetwork;

      if (isManagementNetwork) {
        problemMarker.hidden = true;
        return;
      }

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
      selectDevice(unit.role === "network" ? "network-core-a" : "aggregation-switch");
      document.querySelector("[data-back-overview]").focus();
    }

    document.querySelector("[data-back-overview]").addEventListener("click", function () {
      topologyDetailView.hidden = true;
      overviewView.hidden = false;
      const sourceNode = document.querySelector('[data-architecture-unit-id="' + activeUnit.id + '"]');
      if (sourceNode) {
        sourceNode.focus();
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
      showToast("架构节点、拓扑状态和告警信息已刷新（原型演示）。");
      window.setTimeout(function () {
        refreshButton.textContent = "↻ 刷新";
      }, 1600);
    });

    setMetricValues();
    renderArchitectureMap();
    resetTopology();
    selectDevice(activeDeviceId);
  });

  window.addEventListener("resize", updatePrototypeScale);
  window.addEventListener("load", updatePrototypeScale);
}());
