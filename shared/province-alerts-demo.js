/* Alert records shared by the local topology and province-wide alert monitoring page. */
(function () {
  "use strict";
  const inventory = window.PlatformSiteInventory;
  if (!inventory) throw new Error("区域资产清单未加载");
  const severityCodes = Object.freeze({ "紧急": "urgent", "重要": "important", "一般": "general", "告知": "notice" });
  const actionStorageKey = "communication-security-alarm-actions-v1";
  let actionState = {};
  function savedActions() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(actionStorageKey) || '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) actionState = saved;
    } catch (_) { /* Retain current-session actions when browser storage is unavailable. */ }
    return actionState;
  }
  function syncAction(alert) {
    const saved = savedActions()[alert.id];
    if (saved && ['未确认', '处理中', '处置完成'].includes(saved.status)) {
      alert.status = saved.status;
      alert.disposition = typeof saved.disposition === 'string' ? saved.disposition : '';
      alert.confirmedAt = saved.confirmedAt || '';
      alert.disposedAt = saved.disposedAt || '';
    }
    return alert;
  }
  function updateStatus(alert, status, note) {
    syncAction(alert);
    const confirming = alert.status === '未确认' && status === '处理中';
    const disposing = alert.status === '处理中' && ['处理中', '处置完成'].includes(status) && String(note || '').trim();
    if (!confirming && !disposing) return false;
    const now = new Date().toISOString();
    const patch = {
      status,
      disposition: confirming ? '' : String(note).trim(),
      confirmedAt: alert.confirmedAt || (confirming ? now : ''),
      disposedAt: status === '处置完成' ? now : ''
    };
    actionState[alert.id] = patch;
    Object.assign(alert, patch);
    try { window.localStorage.setItem(actionStorageKey, JSON.stringify(actionState)); } catch (_) { /* Current-session state remains usable. */ }
    return true;
  }

  function createSampleAlerts(site, siteIndex) {
    const siteLabel = inventory.getSiteLabel(site);
    const minute = String(12 + siteIndex * 3).padStart(2, "0");
    const commonAlerts = [
      {
        domain: "operations",
        assetTemplateId: "terminal-01",
        title: "CPU 利用率持续偏高",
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
        description: "日志分区剩余空间不足，可能影响日志持续写入。",
        severity: "紧急",
        severityKey: "critical",
        metric: "日志分区使用率",
        threshold: "> 85%",
        observed: "91%",
        suggestion: "清理过期日志并核查日志归档策略，必要时扩充分区容量。"
      },
      {
        domain: "operations",
        assetTemplateId: "operations-audit",
        title: "日志上送中断",
        description: "审计设备与集中日志平台连续 8 分钟无心跳。",
        severity: "重要",
        severityKey: "major",
        metric: "日志上送心跳",
        threshold: "中断 > 5 分钟",
        observed: "中断 8 分钟",
        suggestion: "核查审计设备网络连通性及日志转发服务状态。"
      },
      {
        domain: "gateway",
        assetTemplateId: "gateway-firewall",
        title: "配置采集连续失败",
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
        domain: "operations",
        assetTemplateId: "operations-firewall",
        title: "高频登录失败",
        description: "同一来源地址短时间内多次尝试登录设备管理口。",
        severity: "重要",
        severityKey: "major",
        metric: "登录失败次数",
        threshold: "> 5 次 / 5 分钟",
        observed: "12 次 / 5 分钟",
        suggestion: "核查来源地址与运维计划，必要时临时限制管理访问。"
      },
      {
        domain: "gateway",
        assetTemplateId: "gateway-collector",
        title: "配置采集连续失败",
        description: "最近 3 个采集周期均未获取到完整运行配置。",
        severity: "一般",
        severityKey: "minor",
        metric: "连续采集失败次数",
        threshold: ">= 3 次",
        observed: "3 次",
        suggestion: "核查采集账号权限、管理通道及设备接口服务状态。"
      },
      {
        domain: "operations",
        assetTemplateId: "operations-security",
        title: "设备时钟偏差",
        description: "设备时间与平台标准时间偏差超过允许范围。",
        severity: "一般",
        severityKey: "minor",
        metric: "时间偏差",
        threshold: "> 60 秒",
        observed: "143 秒",
        suggestion: "检查 NTP 服务地址、同步状态及网络可达性。"
      }
    ];

    return commonAlerts.concat(locationAlerts).map(function (alert, alertIndex) {
      return syncAction(Object.assign({}, alert, {
        id: "ALM-" + site.id.toUpperCase() + "-" + String(alertIndex + 1).padStart(3, "0"),
        siteId: site.id,
        siteLabel: siteLabel,
        status: alertIndex % 2 === 0 ? "未确认" : "处理中",
        occurredAt: "2026-09-16 09:" + String(Number(minute) + alertIndex).padStart(2, "0") + ":00",
        severityCode: severityCodes[alert.severity],
        source: "安全监测平台"
      }));
    });
  }

  window.PlatformProvinceAlarms = Object.freeze({ createForSite: createSampleAlerts, severityCodes: severityCodes, updateStatus, syncAction });
}());
