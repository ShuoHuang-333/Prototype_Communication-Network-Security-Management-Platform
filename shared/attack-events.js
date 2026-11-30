(function () {
  "use strict";
  const inventory = window.PlatformSiteInventory;
  // Fixed records for the Shanghai view. Only the affected asset contributes to its alarm count.
  const shanghaiRecords = {
    "shanghai-ict": [
      { serial: "01", targetId: "terminal-01", boundaryId: "operations-firewall", title: "管理访问校验异常",
        severity: "紧急", status: "未确认", time: "2026-10-22 08:11:20",
        evidence: "多次管理访问未通过身份校验。", advice: "核对当班运维记录与相关访问日志。" },
      { serial: "02", targetId: "server-03", boundaryId: "service-firewall", title: "网管服务访问行为异常",
        severity: "一般", status: "处置中", time: "2026-10-21 16:08:10",
        evidence: "网管服务记录到与日常时段不一致的访问行为。", advice: "核对网管服务访问记录与获授权的工单。" }
    ],
    "shanghai-dispatch": [
      { serial: "01", targetId: "server-02", boundaryId: "service-firewall", title: "异常访问请求告警",
        severity: "重要", status: "未确认", time: "2026-10-22 07:35:08",
        evidence: "监测到需要复核的网管服务访问请求。", advice: "确认任务窗口与来源授权范围。" }
    ],
    "pudong-base": [
      { serial: "01", targetId: "terminal-02", boundaryId: "encryption-01", title: "非计划时段管理访问",
        severity: "一般", status: "处置中", time: "2026-10-21 19:20:08",
        evidence: "运维终端在非计划时段记录到管理访问。", advice: "核对访问记录与现场运维安排。" }
    ]
  };

  function createShanghaiEvents(site, assets) {
    return (shanghaiRecords[site.id] || []).flatMap(({ serial, targetId, boundaryId, ...record }) => {
      const target = assets.find(asset => asset.templateId === targetId);
      const boundary = assets.find(asset => asset.templateId === boundaryId);
      if (!target || !boundary) return [];
      return [{ ...record, id: site.id + "-attack-" + serial, categoryCode: "network_attack", ruleId: "NET-ACCESS-REVIEW",
        source: "未取得", target, boundary, assetIds: [target.id],
        analysisNote: "该记录需结合授权工单及设备日志复核。" }];
    });
  }

  function createForSite(currentSite) {
    const assets = inventory.getSiteAssets(currentSite);
    if (inventory.region === "shanghai") return createShanghaiEvents(currentSite, assets);
    function asset(id) { return assets.find(function (item) { return item.templateId === id; }); }
    const boundary = asset("operations-firewall");
    const target1 = asset("terminal-01");
    const target2 = asset("gateway-sdh-01");
    const target3 = asset("service-inspection");
    return [
      { id: currentSite.id + "-attack-01", title: "管理口短时多次登录失败", categoryCode: "network_attack", ruleId: "ATTACK-LOGIN-BURST", severity: "重要", status: "未确认", time: "2026-09-27 08:42:16", source: "来源 A", target: target1, boundary: boundary, analysisNote: "短时间连续登录失败；是否为攻击还需核对运维计划和设备日志。", evidence: "5 分钟内记录 12 次登录失败", advice: "核对运维计划、登录日志与来源授权范围；确认异常后按流程限制管理访问。" },
      { id: currentSite.id + "-attack-02", title: "网关管理端口探测行为", categoryCode: "network_attack", ruleId: "ATTACK-PORT-PROBE", severity: "一般", status: "处置中", time: "2026-09-27 08:18:40", source: "来源 B", target: target2, boundary: boundary, analysisNote: "多个管理端口出现连续连接尝试；需核对是否为授权测绘。", evidence: "10 分钟内访问 8 个管理端口", advice: "比对授权测绘任务及边界访问日志，再判断是否需要收敛访问策略。" },
      { id: currentSite.id + "-attack-03", title: "非常规时段管理访问", categoryCode: "maintenance", ruleId: "OPS-OFF-HOURS", severity: "告知", status: "处置完成", time: "2026-09-27 07:36:05", source: "来源 C", target: target3, boundary: boundary, analysisNote: "管理访问发生于非常规时间；处置记录为已核对授权。", evidence: "非计划时段出现 1 次管理访问", advice: "保留核对记录，并持续关注同来源后续访问。" }
    ].filter(event => event.target && event.boundary);
  }

  window.PlatformAttackEvents = Object.freeze({ createForSite });
}());
