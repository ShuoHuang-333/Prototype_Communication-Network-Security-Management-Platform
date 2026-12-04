/* 区域台账快照，供区域管理与资产添加的区域选项共用。 */
(function () {
  "use strict";
  var RG_DISTRICTS = [
    ["浦东", 121.5440, 31.2215, "浦东供电公司"],
    ["市区", 121.4737, 31.2304, "市区供电公司"],
    ["市北", 121.4550, 31.3050, "市北供电公司"],
    ["市南", 121.4400, 31.1600, "市南供电公司"],
    ["嘉定", 121.2650, 31.3750, "嘉定供电公司"],
    ["松江", 121.2277, 31.0322, "松江供电公司"],
    ["青浦", 121.1244, 31.1511, "青浦供电公司"],
    ["奉贤", 121.4741, 30.9179, "奉贤供电公司"],
    ["崇明", 121.3970, 31.6267, "崇明供电公司"],
    ["长兴", 121.7000, 31.4000, "长兴供电公司"]
  ];

  var RG_SITES = [];

  function rgPush(name, type, voltage, d, org) {
    var dist = RG_DISTRICTS[d];
    var seq = RG_SITES.length + 1;
    RG_SITES.push({
      name: name,
      type: type,
      voltage: voltage,
      lng: (dist[1] + (((seq * 13) % 17) - 8) * 0.0107).toFixed(4),
      lat: (dist[2] + (((seq * 7) % 13) - 6) * 0.0073).toFixed(4),
      org: org || dist[3]
    });
  }

  /* 500kV 变电站（超高压输变电公司） */
  rgPush("500kV杨行变电站",   "变电站", "500kV", 2, "超高压输变电公司");
  rgPush("500kV虹杨变电站",   "变电站", "500kV", 1, "超高压输变电公司");
  rgPush("500kV远东变电站",   "变电站", "500kV", 0, "超高压输变电公司");
  rgPush("500kV南桥变电站",   "变电站", "500kV", 7, "超高压输变电公司");
  rgPush("500kV外高桥变电站", "变电站", "500kV", 0, "超高压输变电公司");
  rgPush("500kV漕泾变电站",   "变电站", "500kV", 3, "超高压输变电公司");

  /* ±800kV 换流站（超高压输变电公司） */
  rgPush("±800kV奉贤换流站", "换流站", "±800kV", 7, "超高压输变电公司");
  rgPush("±800kV崇明换流站", "换流站", "±800kV", 8, "超高压输变电公司");

  /* 发电厂（属地供电公司） */
  rgPush("石洞口第二电厂",   "发电厂", "500kV", 2);
  rgPush("外高桥第三电厂",   "发电厂", "500kV", 0);
  rgPush("吴泾热电厂",       "发电厂", "500kV", 3);
  rgPush("临港燃机电厂",     "发电厂", "500kV", 7);

  /* 中心站（信息通信公司） */
  rgPush("上海中心站",   "中心站", "—", 1, "信息通信公司");
  rgPush("浦东中心站",   "中心站", "—", 0, "信息通信公司");
  rgPush("市北中心站",   "中心站", "—", 2, "信息通信公司");
  rgPush("松江中心站",   "中心站", "—", 5, "信息通信公司");
  rgPush("嘉定中心站",   "中心站", "—", 4, "信息通信公司");
  rgPush("崇明中心站",   "中心站", "—", 8, "信息通信公司");

  /* 独立通信站（信息通信公司） */
  rgPush("张江独立通信站",   "独立通信站", "—", 0, "信息通信公司");
  rgPush("金桥独立通信站",   "独立通信站", "—", 0, "信息通信公司");
  rgPush("虹桥独立通信站",   "独立通信站", "—", 3, "信息通信公司");
  rgPush("佘山独立通信站",   "独立通信站", "—", 5, "信息通信公司");
  rgPush("临港独立通信站",   "独立通信站", "—", 7, "信息通信公司");
  rgPush("长兴独立通信站",   "独立通信站", "—", 9, "信息通信公司");

  /* 其他（信息通信公司） */
  rgPush("应急指挥中心站",   "其他", "—", 1, "信息通信公司");
  rgPush("数据容灾中心站",   "其他", "—", 6, "信息通信公司");

  /* 220kV 变电站：每家供电公司 2 座 */
  var RG_220 = [
    ["华山", 1], ["复兴", 1],
    ["张江", 0], ["龙阳", 0],
    ["新江湾", 2], ["彭浦", 2],
    ["漕溪", 3], ["龙华", 3],
    ["嘉定", 4], ["安亭", 4],
    ["松江", 5], ["九亭", 5],
    ["青浦", 6], ["徐泾", 6],
    ["奉贤", 7], ["奉城", 7],
    ["崇明", 8], ["堡镇", 8],
    ["长兴", 9], ["横沙", 9]
  ];
  RG_220.forEach(function (it) { rgPush("220kV" + it[0] + "变电站", "变电站", "220kV", it[1]); });

  /* 110kV 变电站：覆盖各区县 */
  var RG_110 = [
    ["静安", 1], ["豫园", 1],
    ["金桥", 0], ["康桥", 0], ["唐镇", 0],
    ["大宁", 2],
    ["梅陇", 3], ["莘庄", 3],
    ["马陆", 4],
    ["泗泾", 5],
    ["赵巷", 6],
    ["海湾", 7],
    ["陈家镇", 8],
    ["凤凰", 9]
  ];
  RG_110.forEach(function (it) { rgPush("110kV" + it[0] + "变电站", "变电站", "110kV", it[1]); });

  function rgShort(name) {
    return name.replace(/^(?:±?\d+kV)/, "")
      .replace(/(变电站|换流站|独立通信站|中心站|热电厂|燃机电厂|电厂)$/, "") || name;
  }

  function rgOrgShort(name) {
    return name.replace(/供电公司$/, "")
      .replace(/输变电公司$/, "")
      .replace(/信息通信公司$/, "信通") || name;
  }

  /* 组织机构数据：复制自「系统管理-组织机构管理」台账（公司根 + 12 家单位），用于区域树层级 */
  var RG_ORGS = [
    { name: "国网上海市电力公司", code: "SGCC-SH", parent: "" },
    { name: "市区供电公司",       code: "SGCC-SH-GD-01", parent: "国网上海市电力公司" },
    { name: "浦东供电公司",       code: "SGCC-SH-GD-02", parent: "国网上海市电力公司" },
    { name: "市北供电公司",       code: "SGCC-SH-GD-03", parent: "国网上海市电力公司" },
    { name: "市南供电公司",       code: "SGCC-SH-GD-04", parent: "国网上海市电力公司" },
    { name: "嘉定供电公司",       code: "SGCC-SH-GD-05", parent: "国网上海市电力公司" },
    { name: "松江供电公司",       code: "SGCC-SH-GD-06", parent: "国网上海市电力公司" },
    { name: "青浦供电公司",       code: "SGCC-SH-GD-07", parent: "国网上海市电力公司" },
    { name: "奉贤供电公司",       code: "SGCC-SH-GD-08", parent: "国网上海市电力公司" },
    { name: "崇明供电公司",       code: "SGCC-SH-GD-09", parent: "国网上海市电力公司" },
    { name: "长兴供电公司",       code: "SGCC-SH-GD-10", parent: "国网上海市电力公司" },
    { name: "超高压输变电公司",   code: "SGCC-SH-ZS-01", parent: "国网上海市电力公司" },
    { name: "信息通信公司",       code: "SGCC-SH-ZS-02", parent: "国网上海市电力公司" }
  ];
  var RG_COMPANY = RG_ORGS[0].name;
  var RG_UNITS = RG_ORGS.filter(function (o) { return o.parent === RG_COMPANY; }).map(function (o) { return o.name; });

  /* 台账数据：国家电网 → 国网上海市电力公司 → 12 家组织 → 60 条站点，与区域树四级一一对应 */
  var RG_DATA = [
    { name: "国家电网", short: "国家电网", parent: "", level: "本级节点", nodeType: "分组节点",
      voltage: "—", station: "—", siteAttr: "—" },
    { name: RG_COMPANY, short: "国网上海", parent: "国家电网", level: "本级节点", nodeType: "分组节点",
      voltage: "—", station: "—", siteAttr: "—" }
  ].concat(RG_ORGS.slice(1).map(function (o) {
    return {
      name: o.name,
      short: rgOrgShort(o.name),
      parent: RG_COMPANY,
      level: "下级节点",
      nodeType: "分组节点",
      voltage: "—",
      station: "—",
      siteAttr: "—"
    };
  })).concat(RG_SITES.map(function (s) {
    return {
      name: s.name,
      short: rgShort(s.name),
      parent: s.org,
      level: "下级节点",
      nodeType: "终端节点",
      voltage: s.voltage,
      station: s.type,
      siteAttr: "—"
    };
  }));

  window.ResourceRegionInventory = Object.freeze({ company: RG_COMPANY, units: RG_UNITS, sites: RG_SITES, rows: RG_DATA });
}());
