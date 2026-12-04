/*
 * 平台菜单的唯一配置文件
 * ------------------------------------------------------------
 * 以后新增、删除、改名、排序一级/二级菜单，优先只改这个文件。
 *
 * ready: true  表示该二级功能的页面 HTML 已生成，可以正常跳转。
 * ready: false 表示该目录项当前不可用；点击时会显示提示，
 *              不会让用户跳到 404 页面。
 *
 * href 使用“相对项目根目录”的写法。navigation-shell.js 会自动把它转换为
 * 可用的链接，因此每一个二级 HTML 不需要自己计算跳转路径。
 *
 * 这里故意不用 export：本项目允许用户直接双击打开 HTML（file://），
 * 传统脚本在该场景下比 ES Module 更稳定。配置会挂到 window.PlatformNavigation，
 * 供紧随其后的 navigation-shell.js 读取。
 */

(function () {
  const navigation = [
    {
      id: "security-overview",
      pageId: "security-overview.home",
      href: "pages/security-overview/index.html",
      label: "安全全景监测",
      icon: "⌂",
      children: [
        {
          id: "network-architecture",
          pageId: "security-overview.network-architecture",
          label: "网络空间监测",
          icon: "▦",
          href: "pages/security-overview/network-architecture/network-architecture-security-monitoring.html",
          spec: {
            document: "docs/安全全景监测/网络架构安全监测/网络架构安全监测需求规范.docx"
          },
          ready: true
        },
        {
          id: "operation-security",
          pageId: "security-overview.operation-security",
          label: "运行安全监测",
          icon: "◔",
          href: "pages/security-overview/operation-security/operation-security-monitoring.html",
          spec: { document: "docs/安全全景监测/运行安全监测/运行安全监测页需求规范.docx" },
          ready: true
        },
        {
          id: "operation-management-security",
          pageId: "security-overview.operation-management-security",
          label: "运维管理安全监测",
          showInNavigation: false,
          icon: "▧",
          href: "pages/security-overview/operation-management-security/operation-management-security-monitoring.html",
          ready: true
        },
        {
          id: "network-attack",
          pageId: "security-overview.network-attack",
          label: "网络攻击监测",
          showInNavigation: false,
          icon: "◇",
          href: "pages/security-overview/network-attack/network-attack-monitoring.html",
          spec: { document: "docs/安全全景监测/网络攻击监测/网络攻击监测页需求规范.docx" },
          ready: true
        },
        {
          id: "alarm-monitoring",
          pageId: "security-overview.alarm-monitoring",
          label: "告警监视",
          icon: "♧",
          href: "pages/security-overview/alarm-monitoring/alarm-monitoring.html",
          spec: { document: "docs/安全全景监测/告警监视/告警监视页需求规范.docx" },
          ready: true
        }
      ]
    },
    /* 安全态势分析暂时停用。
    {
      id: "situation-analysis",
      label: "安全态势分析",
      icon: "✦",
      children: [
        {
          id: "compliance-analysis",
          pageId: "situation-analysis.compliance-analysis",
          label: "合规性安全分析",
          icon: "◈",
          href: "pages/situation-analysis/compliance-analysis/compliance-security-analysis.html",
          ready: true
        },
        {
          id: "operation-security-trend",
          pageId: "situation-analysis.operation-security-trend",
          label: "运行安全趋势分析",
          icon: "⌁",
          href: "pages/situation-analysis/operation-security-trend/operation-security-trend-analysis.html",
          ready: true
        },
        {
          id: "operation-management-anomaly",
          pageId: "situation-analysis.operation-management-anomaly",
          label: "运维管理异常分析",
          icon: "△",
          href: "pages/situation-analysis/operation-management-anomaly/operation-management-anomaly-analysis.html",
          ready: true
        },
        {
          id: "network-attack-trend",
          pageId: "situation-analysis.network-attack-trend",
          label: "网络攻击趋势分析",
          icon: "↗",
          href: "pages/situation-analysis/network-attack-trend/network-attack-trend-analysis.html",
          ready: true
        }
      ]
    },
    */
    {
      id: "security-management",
      label: "安全管理",
      icon: "▣",
      children: [
        {
          id: "security-assessment",
          pageId: "security-management.security-assessment",
          previousPageId: "security-overview.baseline-security",
          label: "安全评估",
          icon: "✓",
          href: "pages/security-management/security-assessment/security-assessment.html",
          spec: { document: "docs/安全全景监测/基线安全监测/基线安全监测页需求规范.docx" },
          ready: true
        },
        {
          id: "hidden-danger-inspection",
          pageId: "security-management.hidden-danger-inspection",
          label: "隐患排查",
          showInNavigation: false,
          icon: "!",
          href: "pages/security-management/hidden-danger-inspection/hidden-danger-inspection.html",
          ready: false
        },
        {
          id: "vertical-control",
          pageId: "security-management.vertical-control",
          label: "纵向管控",
          icon: "⇅",
          href: "pages/security-management/vertical-control/vertical-control.html",
          ready: true
        },
        {
          id: "security-audit",
          pageId: "security-management.security-audit",
          label: "安全审计",
          icon: "◫",
          href: "pages/security-management/security-audit/security-audit.html",
          spec: { document: "docs/安全管理/安全审计/安全审计需求规范.docx" },
          ready: true
        }
      ]
    },
    {
      id: "attack-blocking",
      pageId: "attack-blocking.home",
      label: "攻击阻断",
      href: "pages/attack-blocking/index.html",
      children: []
    },
    {
      id: "resource-management",
      label: "资源管理",
      icon: "▤",
      children: [
        {
          id: "asset-management",
          pageId: "resource-management.asset-management",
          label: "资产管理",
          icon: "▦",
          href: "pages/resource-management/asset-management/asset-management.html",
          spec: { document: "docs/资源管理/资产管理/资产管理需求规范.docx" },
          ready: true
        },
        {
          id: "region-management",
          pageId: "resource-management.region-management",
          label: "区域管理",
          icon: "▧",
          href: "pages/resource-management/region-management/region-management.html",
          ready: true
        },
        {
          id: "business-system-management",
          pageId: "resource-management.business-system-management",
          label: "业务系统管理",
          icon: "▤",
          href: "pages/resource-management/business-system-management/business-system-management.html",
          spec: { document: "docs/资源管理/业务系统管理/业务系统管理需求规范.docx" },
          ready: true
        },
        {
          id: "baseline-management",
          pageId: "resource-management.baseline-management",
          label: "基线管理",
          showInNavigation: false,
          icon: "☷",
          href: "pages/resource-management/baseline-management/baseline-management.html",
          ready: false
        }
      ]
    },
    {
      id: "system-management",
      label: "系统管理",
      icon: "⚙",
      children: [
        {
          id: "user-management",
          pageId: "system-management.user-management",
          label: "用户管理",
          icon: "♙",
          href: "pages/system-management/user-management/user-management.html",
          ready: true
        },
        {
          id: "parameter-management",
          pageId: "system-management.parameter-management",
          label: "参数管理",
          icon: "☷",
          href: "pages/system-management/parameter-management/parameter-management.html",
          ready: true
        },
        {
          id: "permission-management",
          pageId: "system-management.permission-management",
          label: "权限管理",
          icon: "◉",
          href: "pages/system-management/permission-management/permission-management.html",
          ready: true
        },
        {
          id: "platform-monitoring",
          pageId: "system-management.platform-monitoring",
          label: "平台监控",
          icon: "◌",
          href: "pages/system-management/platform-monitoring/platform-monitoring.html",
          ready: true
        },
        {
          id: "platform-audit",
          pageId: "system-management.platform-audit",
          label: "平台审计",
          icon: "◫",
          href: "pages/system-management/platform-audit/platform-audit.html",
          ready: false
        }
      ]
    }
  ];

  /*
   * 根据 <body data-page-id="..."> 找到当前页面属于哪个一级菜单和二级功能。
   * 如果未来新增页面，只要在 navigation 数组中补充对应信息即可。
   */
  function getPageContext(pageId) {
    for (const group of navigation) {
      if (group.pageId === pageId) {
        return { group: group, item: null };
      }

      for (const item of group.children) {
        if (item.pageId === pageId) {
          return { group: group, item: item };
        }
      }
    }

    /*
     * 根目录首页使用 data-page-id="home"，不隶属于任一一级功能。
     * 返回 null 可避免首页把“安全全景监测”错误显示为当前选中菜单。
     */
    return null;
  }

  window.PlatformNavigation = Object.freeze({
    navigation: navigation,
    getPageContext: getPageContext
  });
}());
