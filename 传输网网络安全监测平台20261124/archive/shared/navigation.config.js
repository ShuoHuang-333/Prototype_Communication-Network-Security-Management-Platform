/* ============================================================
   电力通信网安全监测平台 - 公共导航配置
   所有二级功能页面的菜单跳转地址以本文件的 href 为准。
   修改页面文件名、移动页面目录或新增页面时，必须同步更新本配置，
   并保持 pageId、菜单 id 与业务功能含义一致。

   规则：
   - 每个二级功能都是独立 HTML 页面，点击 tab / 菜单即跳转对应文件。
   - href 统一以项目根目录为基准（pages/... 开头 / index.html），
     由 app.js 按页面声明的 rootPrefix 解析为相对路径。
   - 一级菜单点击后进入该分组第一个二级功能页（href 指向 children[0]）。
   - 资源管理目录下的 asset-add.html（资产添加）为资产管理页内的
     操作页，不进入导航，但其 PAGE_CONFIG.parentId 关联"资产管理"。
   ============================================================ */

window.NAVIGATION_CONFIG = {
  platformName: "电力通信网安全监测平台",
  primaryMenus: [
    {
      id: "panorama-monitoring",
      name: "安全全景监测",
      href: "pages/panorama-monitoring/network-architecture-monitoring.html",
      children: [
        { id: "network-architecture-monitoring", name: "网络架构安全监测", href: "pages/panorama-monitoring/network-architecture-monitoring.html" },
        { id: "baseline-security-monitoring", name: "基线安全监测", href: "pages/panorama-monitoring/baseline-security-monitoring.html" },
        { id: "operation-security-monitoring", name: "运行安全监测", href: "pages/panorama-monitoring/operation-security-monitoring.html" },
        { id: "oam-security-monitoring", name: "运维管理安全监测", href: "pages/panorama-monitoring/oam-security-monitoring.html" },
        { id: "network-attack-monitoring", name: "网络攻击监测", href: "pages/panorama-monitoring/network-attack-monitoring.html" },
        { id: "alarm-monitoring", name: "告警监视", href: "pages/panorama-monitoring/alarm-monitoring.html" }
      ]
    },
    {
      id: "situation-analysis",
      name: "安全态势分析",
      href: "pages/situation-analysis/compliance-security-analysis.html",
      children: [
        { id: "compliance-security-analysis", name: "合规性安全分析", href: "pages/situation-analysis/compliance-security-analysis.html" },
        { id: "operation-trend-analysis", name: "运行安全趋势分析", href: "pages/situation-analysis/operation-trend-analysis.html" },
        { id: "oam-abnormal-analysis", name: "运维管理异常分析", href: "pages/situation-analysis/oam-abnormal-analysis.html" },
        { id: "network-attack-trend-analysis", name: "网络攻击趋势分析", href: "pages/situation-analysis/network-attack-trend-analysis.html" }
      ]
    },
    {
      id: "security-management",
      name: "安全管理",
      href: "pages/security-management/security-check.html",
      children: [
        { id: "security-check", name: "安全核查", href: "pages/security-management/security-check.html" },
        { id: "hidden-danger-investigation", name: "隐患排查", href: "pages/security-management/hidden-danger-investigation.html" },
        { id: "security-audit", name: "安全审计", href: "pages/security-management/security-audit.html" },
        { id: "security-audit-20261026", name: "安全审计20261026", href: "pages/security-management/security-audit/security-audit.html" }
      ]
    },
    {
      id: "security-disposal",
      name: "安全处置",
      href: "pages/security-disposal/security-rectification.html",
      children: [
        { id: "security-rectification", name: "安全整改", href: "pages/security-disposal/security-rectification.html" },
        { id: "attack-tracing", name: "攻击溯源", href: "pages/security-disposal/attack-tracing.html" },
        { id: "attack-blocking", name: "攻击阻断", href: "pages/security-disposal/attack-blocking.html" },
        { id: "joint-defense-control", name: "联防联控", href: "pages/security-disposal/joint-defense-control.html" }
      ]
    },
    {
      id: "resource-management",
      name: "资源管理",
      href: "pages/resource-management/asset-management.html",
      children: [
        { id: "asset-management", name: "资产管理", href: "pages/resource-management/asset-management.html" },
        { id: "asset-profile", name: "资产画像", href: "pages/resource-management/asset-profile.html" },
        { id: "region-management", name: "区域管理", href: "pages/resource-management/region-management.html" },
        { id: "site-management", name: "站点管理", href: "pages/resource-management/site-management.html" },
        { id: "transmission-device-management", name: "网元管理", href: "pages/resource-management/transmission-device-management.html" },
        { id: "physical-connection-management", name: "物理连接", href: "pages/resource-management/physical-connection-management.html" },
        { id: "transmission-nms-sync", name: "传输网管系统管理", href: "pages/resource-management/transmission-nms-sync.html" },
        { id: "baseline-management", name: "基线管理", href: "pages/resource-management/baseline-management.html" },
        { id: "asset-management-20261124", name: "资产管理20261124", href: "pages/resource-management/asset-management-20261124.html" }
      ]
    },
    {
      id: "system-management",
      name: "系统管理",
      href: "pages/system-management/user-management.html",
      children: [
        { id: "user-management", name: "用户管理", href: "pages/system-management/user-management.html" },
        { id: "organization-management", name: "组织机构管理", href: "pages/system-management/organization-management.html" },
        { id: "parameter-management", name: "参数管理", href: "pages/system-management/parameter-management.html" },
        { id: "permission-management", name: "权限管理", href: "pages/system-management/permission-management.html" },
        { id: "platform-monitoring", name: "平台监控", href: "pages/system-management/platform-monitoring.html" },
        { id: "platform-audit", name: "平台审计", href: "pages/system-management/platform-audit.html" }
      ]
    }
  ]
};
