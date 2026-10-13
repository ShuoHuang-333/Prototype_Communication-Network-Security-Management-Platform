(function () {
  "use strict";
  const inventory = window.PlatformSiteInventory;
  function createForSite(currentSite) {
    const assets = inventory.getSiteAssets(currentSite);
    function asset(id) { return assets.find(function (item) { return item.templateId === id; }) || assets[0]; }
    const boundary = currentSite.siteType === "control" ? asset("gateway-firewall") : asset("operations-firewall");
    const target1 = asset("terminal-01");
    const target2 = asset("gateway-switch-01");
    const target3 = currentSite.siteType === "control" ? asset("operations-audit") : asset("operations-inspection");
    return [
      { id: currentSite.id + "-attack-01", title: "管理口短时多次登录失败", categoryCode: "network_attack", ruleId: "ATTACK-LOGIN-BURST", severity: "重要", status: "未确认", time: "2026-09-27 08:42:16", source: "来源 A", target: target1, boundary: boundary, reason: "短时间连续登录失败；是否为攻击还需核对运维计划和设备日志。", evidence: "5 分钟内记录 12 次登录失败", advice: "核对运维计划、登录日志与来源授权范围；确认异常后按流程限制管理访问。" },
      { id: currentSite.id + "-attack-02", title: "网关管理端口探测行为", categoryCode: "network_attack", ruleId: "ATTACK-PORT-PROBE", severity: "一般", status: "处理中", time: "2026-09-27 08:18:40", source: "来源 B", target: target2, boundary: boundary, reason: "多个管理端口出现连续连接尝试；需核对是否为授权测绘。", evidence: "10 分钟内访问 8 个管理端口", advice: "比对授权测绘任务及边界访问日志，再判断是否需要收敛访问策略。" },
      { id: currentSite.id + "-attack-03", title: "非常规时段管理访问", categoryCode: "maintenance", ruleId: "OPS-OFF-HOURS", severity: "告知", status: "处置完成", time: "2026-09-27 07:36:05", source: "来源 C", target: target3, boundary: boundary, reason: "管理访问发生于非常规时间；处置记录为已核对授权。", evidence: "非计划时段出现 1 次管理访问", advice: "保留核对记录，并持续关注同来源后续访问。" }
    ];
  }

  window.PlatformAttackEvents = Object.freeze({ createForSite });
}());
