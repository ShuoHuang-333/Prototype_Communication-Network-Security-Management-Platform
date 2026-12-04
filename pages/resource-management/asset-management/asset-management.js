/* ===== 资产管理列表模块 ===== */

/* ============================================================
   资产管理页面逻辑
   ============================================================ */
(function () {
  "use strict";
  var ui = window.ResourceManagementUI;
  var layers = window.PlatformContentLayers;

  function paginateDialogTable(bodyId, label, onPageChange, resetPage) {
    var table = $(bodyId).closest("table");
    var pager = layers.paginate(table, { container: table.parentElement, label: label, onPageChange: onPageChange });
    if (resetPage) pager.update(true);
  }

  /* ---------- 数据 ---------- */

  var STATUS_META = {
    registered: { text: "注册完成", tag: "tag-success" },
    unconfirmed: { text: "未确认", tag: "tag-warning" }
  };

  // 投运状态颜色映射（颜色+文字双重表达）—— 枚举仅四态：预接入 / 在运 / 检修 / 退运
  var OP_META = {
    "预接入": "tag-info",
    "在运": "tag-success",
    "检修": "tag-warning",
    "退运": "tag-neutral"
  };

  var assetData = [
        { survey: true,  id: "ABCDEFGHIJKLMNOPQR", sn: "",    status: "registered",  shortName: "yhjc01",       name: "市区供电公司_500kV杨行变电站_网络安全监测装置_01",        ip: "10.200.111.226", mac: "",               type: "网络安全监测装置", runMode: "—", op: "在运", zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "北京科东", critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-02 15:18:36", updatedAt: "2026-09-02 15:18:36" },
        { survey: true,  id: "710100214170104439", sn: "",    status: "registered",  shortName: "hyfw01",          name: "浦东供电公司_500kV虹杨变电站_服务器_01",                     ip: "192.168.100.21", mac: "02:00:64:00:00:01", type: "服务器",      runMode: "—", op: "在运", zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "浪潮",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-02 09:12:33", updatedAt: "2026-09-03 10:57:33" },
        { survey: true,  id: "710100214170104336", sn: "1",   status: "unconfirmed", shortName: "ydsdh01",           name: "信息通信公司_500kV远东变电站_华为OptiX OSN 3500设备_01",                      ip: "10.200.102.187", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入", zone: "II区", org: "信息通信公司",   region: "500kV远东变电站", brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-09 17:59:56", updatedAt: "2026-08-09 17:59:56" },
        { survey: true,  id: "710100214170104327", sn: "",    status: "registered",  shortName: "yhsdh02",       name: "市区供电公司_500kV杨行变电站_华为OptiX OSN 3500设备_02",                  ip: "10.200.102.191", mac: "6c:b3:11:2f:10:a1", type: "SDH传输设备", runMode: "—", op: "在运",     zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "华为", model: "华为OptiX OSN 3500设备",  critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-06 09:12:44", updatedAt: "2026-09-15 10:02:18" },
        { survey: false, id: "710100214170104328", sn: "",    status: "registered",  shortName: "hysdh03",       name: "浦东供电公司_500kV虹杨变电站_中兴S385设备_03",                  ip: "10.200.102.192", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "中兴", model: "中兴S385设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-06 14:36:07", updatedAt: "2026-08-22 11:40:33" },
        { survey: true,  id: "710100214170105336", sn: "",    status: "registered",  shortName: "ydfw02",  name: "市北供电公司_500kV远东变电站_服务器_02",             ip: "10.200.101.46",  mac: "",               type: "服务器",      runMode: "—", op: "在运", zone: "II区", org: "市北供电公司",   region: "500kV远东变电站", brand: "华为",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-13 16:30:14", updatedAt: "2026-09-03 10:59:30" },
        { survey: false, id: "710100214170104394", sn: "",    status: "unconfirmed", shortName: "wgfw03",      name: "青浦供电公司_外高桥电厂_服务器_03",                     ip: "20.26.07.30",    mac: "",               type: "服务器",      runMode: "—", op: "预接入", zone: "II区", org: "青浦供电公司",   region: "外高桥电厂", brand: "华为",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-12 15:39:41", updatedAt: "2026-08-12 15:39:41" },
        { survey: true,  id: "710100214170104438", sn: "",    status: "registered",  shortName: "nqfw04",           name: "市南供电公司_500kV南桥变电站_服务器_04",                      ip: "192.168.100.20", mac: "02:00:64:00:00:00", type: "服务器",      runMode: "—", op: "在运",     zone: "II区", org: "市南供电公司",   region: "500kV南桥变电站", brand: "联想",  critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-13 10:37:19", updatedAt: "2026-08-13 10:37:19" },
        { survey: true,  id: "710100214170105336", sn: "",    status: "registered",  shortName: "fxjc02",  name: "嘉定供电公司_±800kV奉贤换流站_网络安全监测装置_02",   ip: "10.200.101.46",  mac: "",               type: "网络安全监测装置", runMode: "—", op: "在运",     zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "北京科东", critical: "是", level: "1级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-13 10:35:23", updatedAt: "2026-09-02 15:16:46" },
        { survey: false, id: "710100214170104422", sn: "",    status: "unconfirmed", shortName: "yhmm01",        name: "超高压输变电公司_500kV杨行变电站_服务器密码机_01",                   ip: "10.200.102.181", mac: "",               type: "服务器密码机",  runMode: "—", op: "预接入",     zone: "II区", org: "超高压输变电公司",   region: "500kV杨行变电站", brand: "三未信安",     critical: "否", level: "2级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-09 18:22:41", updatedAt: "2026-08-18 09:05:12" },
        { survey: false, id: "730500214170104406", sn: "",    status: "unconfirmed", shortName: "sdfh01",     name: "崇明供电公司_市调中心站_防火墙_01",             ip: "20.26.8.3",      mac: "",               type: "防火墙",      runMode: "—", op: "预接入", zone: "II区", org: "崇明供电公司", region: "市调中心站", brand: "天融信",   critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-09 22:10:05", updatedAt: "2026-08-09 22:10:05" },
        { survey: false, id: "710100214170104430", sn: "",    status: "registered",  shortName: "fjfw05",       name: "松江供电公司_±800kV枫泾换流站_服务器_05",                 ip: "5.2.7.9",        mac: "",               type: "服务器",      runMode: "—", op: "检修",     zone: "II区", org: "松江供电公司", region: "±800kV枫泾换流站", brand: "浪潮", critical: "是", level: "1级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-13 10:30:27", updatedAt: "2026-08-13 10:30:27" },
        { survey: false, id: "710100214170104393", sn: "",    status: "unconfirmed", shortName: "cjjh01",        name: "奉贤供电公司_漕泾电厂_交换机_01",                   ip: "10.200.101.190", mac: "",               type: "交换机",      runMode: "—", op: "预接入", zone: "II区", org: "奉贤供电公司",   region: "漕泾电厂", brand: "华为",   critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-10 01:47:30", updatedAt: "2026-08-10 01:47:30" },
        { survey: true,  id: "710100214170104329", sn: "",    status: "unconfirmed", shortName: "fxsdh04",       name: "嘉定供电公司_±800kV奉贤换流站_华为OptiX OSN 3500设备_04",                  ip: "10.200.102.193", mac: "",               type: "SDH传输设备",   runMode: "—", op: "检修",     zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "华为", model: "华为OptiX OSN 3500设备", critical: "是", level: "1级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-11 10:05:19", updatedAt: "2026-08-11 10:05:19" },
        { survey: false, id: "710100214170104330", sn: "",    status: "registered",  shortName: "nqsdh05",       name: "市南供电公司_500kV南桥变电站_阿朗1660设备_05",                  ip: "10.200.102.194", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "市南供电公司",   region: "500kV南桥变电站", brand: "阿朗", model: "阿朗1660设备",  critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-05 16:22:51", updatedAt: "2026-08-19 09:31:26" },
        { survey: false, id: "710100214170104331", sn: "",    status: "unconfirmed", shortName: "fjsdh06",       name: "松江供电公司_±800kV枫泾换流站_烽火780D设备_06",                  ip: "10.200.102.195", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入", zone: "II区", org: "松江供电公司",   region: "±800kV枫泾换流站", brand: "烽火", model: "烽火780D设备", critical: "否", level: "2级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-12 09:47:02", updatedAt: "2026-08-12 09:47:02" },
        { survey: true,  id: "710100214170104332", sn: "",    status: "unconfirmed", shortName: "cjsdh07",       name: "奉贤供电公司_漕泾电厂_华为OptiX OSN 3500设备_07",                  ip: "10.200.102.196", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入", zone: "II区", org: "奉贤供电公司",   region: "漕泾电厂",        brand: "华为", model: "华为OptiX OSN 3500设备",  critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-13 11:18:36", updatedAt: "2026-08-13 11:18:36" },
        { survey: true,  id: "710100214170104321", sn: "",    status: "registered",  shortName: "yhjh02",        name: "市区供电公司_500kV杨行变电站_交换机_02",                       ip: "10.200.103.201", mac: "28:db:02:4b:21:1c", type: "交换机",     runMode: "—", op: "在运",     zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "H3C",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-07 11:20:15", updatedAt: "2026-08-20 09:32:41" },
        { survey: false, id: "710100214170104322", sn: "",    status: "registered",  shortName: "hyjh03",        name: "浦东供电公司_500kV虹杨变电站_交换机_03",                       ip: "10.200.103.202", mac: "",               type: "交换机",      runMode: "—", op: "在运",     zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "H3C",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-07 14:05:52", updatedAt: "2026-08-21 16:18:09" },
        { survey: false, id: "710100214170104323", sn: "",    status: "unconfirmed", shortName: "fxjh04",        name: "嘉定供电公司_±800kV奉贤换流站_交换机_04",                       ip: "10.200.103.203", mac: "",               type: "交换机",      runMode: "—", op: "预接入", zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "中兴",    critical: "否", level: "1级", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-11 09:47:28", updatedAt: "2026-08-11 09:47:28" },
        { survey: true,  id: "710100214170104451", sn: "",    status: "registered",  shortName: "ydsdh08",       name: "信息通信公司_500kV远东变电站_华为OptiX OSN 3500设备_08",                    ip: "10.200.102.197", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "信息通信公司",   region: "500kV远东变电站", brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-14 09:12:41", updatedAt: "2026-08-14 09:12:41" },
        { survey: false, id: "710100214170104452", sn: "",    status: "registered",  shortName: "yhsdh09",       name: "市区供电公司_500kV杨行变电站_中兴S385设备_09",                  ip: "10.200.102.198", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "中兴", model: "中兴S385设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-14 10:05:12", updatedAt: "2026-08-20 14:22:36" },
        { survey: true,  id: "710100214170104453", sn: "",    status: "unconfirmed", shortName: "hysdh10",       name: "浦东供电公司_500kV虹杨变电站_烽火780D设备_10",                  ip: "10.200.102.199", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "烽火", model: "烽火780D设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-15 11:30:08", updatedAt: "2026-08-15 11:30:08" },
        { survey: false, id: "710100214170104454", sn: "",    status: "registered",  shortName: "fxsdh11",       name: "嘉定供电公司_±800kV奉贤换流站_阿朗1660设备_11",                  ip: "10.200.102.200", mac: "",               type: "SDH传输设备",   runMode: "—", op: "检修",     zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "阿朗", model: "阿朗1660设备", critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-16 15:41:27", updatedAt: "2026-08-28 09:10:53" },
        { survey: true,  id: "710100214170104455", sn: "",    status: "registered",  shortName: "nqsdh12",       name: "市南供电公司_500kV南桥变电站_华为OptiX OSN 3500设备_12",                  ip: "10.200.102.201", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "市南供电公司",   region: "500kV南桥变电站", brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-17 09:20:44", updatedAt: "2026-08-17 09:20:44" },
        { survey: false, id: "710100214170104456", sn: "",    status: "registered",  shortName: "fjsdh13",       name: "松江供电公司_±800kV枫泾换流站_中兴S385设备_13",                  ip: "10.200.102.202", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "松江供电公司",   region: "±800kV枫泾换流站", brand: "中兴", model: "中兴S385设备",     critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-18 14:08:19", updatedAt: "2026-08-24 16:35:02" },
        { survey: true,  id: "710100214170104457", sn: "",    status: "unconfirmed", shortName: "cjsdh14",       name: "奉贤供电公司_漕泾电厂_烽火780D设备_14",                          ip: "10.200.102.203", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "奉贤供电公司",   region: "漕泾电厂",        brand: "烽火", model: "烽火780D设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-19 10:55:36", updatedAt: "2026-08-19 10:55:36" },
        { survey: false, id: "710100214170104458", sn: "",    status: "registered",  shortName: "wgqsdh15",      name: "青浦供电公司_外高桥电厂_阿朗1660设备_15",                        ip: "10.200.102.204", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "青浦供电公司",   region: "外高桥电厂",      brand: "阿朗", model: "阿朗1660设备", critical: "否", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-20 16:12:50", updatedAt: "2026-08-26 10:48:15" },
        { survey: true,  id: "710100214170104459", sn: "",    status: "registered",  shortName: "sdsdh16",       name: "崇明供电公司_市调中心站_华为OptiX OSN 3500设备_16",                        ip: "10.200.102.205", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "崇明供电公司",   region: "市调中心站",      brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-21 09:47:23", updatedAt: "2026-08-21 09:47:23" },
        { survey: false, id: "710100214170104460", sn: "",    status: "unconfirmed", shortName: "ydsdh17",       name: "信息通信公司_500kV远东变电站_中兴S385设备_17",                    ip: "10.200.102.206", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "信息通信公司",   region: "500kV远东变电站", brand: "中兴", model: "中兴S385设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-22 13:33:57", updatedAt: "2026-08-22 13:33:57" },
        { survey: true,  id: "710100214170104461", sn: "",    status: "registered",  shortName: "yhsdh18",       name: "市区供电公司_500kV杨行变电站_烽火780D设备_18",                  ip: "10.200.102.207", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "烽火", model: "烽火780D设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-23 15:26:40", updatedAt: "2026-08-23 15:26:40" },
        { survey: false, id: "710100214170104462", sn: "",    status: "registered",  shortName: "hysdh19",       name: "浦东供电公司_500kV虹杨变电站_阿朗1660设备_19",                  ip: "10.200.102.208", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "阿朗", model: "阿朗1660设备", critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-24 10:18:31", updatedAt: "2026-09-01 11:52:09" },
        { survey: true,  id: "710100214170104463", sn: "",    status: "registered",  shortName: "fxsdh20",       name: "嘉定供电公司_±800kV奉贤换流站_华为OptiX OSN 3500设备_20",                  ip: "10.200.102.209", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-25 11:44:16", updatedAt: "2026-08-25 11:44:16" },
        { survey: false, id: "710100214170104464", sn: "",    status: "registered",  shortName: "nqsdh21",       name: "市南供电公司_500kV南桥变电站_中兴S385设备_21",                  ip: "10.200.102.210", mac: "",               type: "SDH传输设备",   runMode: "—", op: "检修",     zone: "II区", org: "市南供电公司",   region: "500kV南桥变电站", brand: "中兴", model: "中兴S385设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-26 14:37:58", updatedAt: "2026-09-08 09:23:44" },
        { survey: true,  id: "710100214170104465", sn: "",    status: "unconfirmed", shortName: "fjsdh22",       name: "松江供电公司_±800kV枫泾换流站_烽火780D设备_22",                  ip: "10.200.102.211", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "松江供电公司",   region: "±800kV枫泾换流站", brand: "烽火", model: "烽火780D设备",     critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-27 09:59:12", updatedAt: "2026-08-27 09:59:12" },
        { survey: false, id: "710100214170104466", sn: "",    status: "registered",  shortName: "cjsdh23",       name: "奉贤供电公司_漕泾电厂_阿朗1660设备_23",                          ip: "10.200.102.212", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "奉贤供电公司",   region: "漕泾电厂",        brand: "阿朗", model: "阿朗1660设备", critical: "否", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-28 16:20:35", updatedAt: "2026-09-03 14:07:28" },
        { survey: true,  id: "710100214170104467", sn: "",    status: "registered",  shortName: "wgqsdh24",      name: "青浦供电公司_外高桥电厂_华为OptiX OSN 3500设备_24",                        ip: "10.200.102.213", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "青浦供电公司",   region: "外高桥电厂",      brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-29 10:41:49", updatedAt: "2026-08-29 10:41:49" },
        { survey: false, id: "710100214170104468", sn: "",    status: "registered",  shortName: "sdsdh25",       name: "崇明供电公司_市调中心站_中兴S385设备_25",                        ip: "10.200.102.214", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "崇明供电公司",   region: "市调中心站",      brand: "中兴", model: "中兴S385设备",     critical: "否", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-30 13:15:22", updatedAt: "2026-09-05 10:39:07" },
        { survey: true,  id: "710100214170104469", sn: "",    status: "unconfirmed", shortName: "ydsdh26",       name: "信息通信公司_500kV远东变电站_烽火780D设备_26",                    ip: "10.200.102.215", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "信息通信公司",   region: "500kV远东变电站", brand: "烽火", model: "烽火780D设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-08-31 09:28:54", updatedAt: "2026-08-31 09:28:54" },
        { survey: false, id: "710100214170104470", sn: "",    status: "registered",  shortName: "yhsdh27",       name: "市区供电公司_500kV杨行变电站_阿朗1660设备_27",                  ip: "10.200.102.216", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "市区供电公司",   region: "500kV杨行变电站", brand: "阿朗", model: "阿朗1660设备", critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-01 14:52:37", updatedAt: "2026-09-12 16:24:11" },
        { survey: true,  id: "710100214170104471", sn: "",    status: "registered",  shortName: "hysdh28",       name: "浦东供电公司_500kV虹杨变电站_华为OptiX OSN 3500设备_28",                  ip: "10.200.102.217", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "浦东供电公司",   region: "500kV虹杨变电站", brand: "华为", model: "华为OptiX OSN 3500设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-02 10:36:20", updatedAt: "2026-09-02 10:36:20" },
        { survey: false, id: "710100214170104472", sn: "",    status: "registered",  shortName: "fxsdh29",       name: "嘉定供电公司_±800kV奉贤换流站_中兴S385设备_29",                  ip: "10.200.102.218", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "嘉定供电公司",   region: "±800kV奉贤换流站", brand: "中兴", model: "中兴S385设备",     critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-03 15:09:43", updatedAt: "2026-09-15 09:57:26" },
        { survey: true,  id: "710100214170104473", sn: "",    status: "unconfirmed", shortName: "nqsdh30",       name: "市南供电公司_500kV南桥变电站_烽火780D设备_30",                  ip: "10.200.102.219", mac: "",               type: "SDH传输设备",   runMode: "—", op: "预接入",   zone: "II区", org: "市南供电公司",   region: "500kV南桥变电站", brand: "烽火", model: "烽火780D设备",     critical: "是", level: "—",   netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-04 11:23:06", updatedAt: "2026-09-04 11:23:06" },
        { survey: false, id: "710100214170104474", sn: "",    status: "registered",  shortName: "fjsdh31",       name: "松江供电公司_±800kV枫泾换流站_阿朗1660设备_31",                  ip: "10.200.102.220", mac: "",               type: "SDH传输设备",   runMode: "—", op: "在运",     zone: "II区", org: "松江供电公司",   region: "±800kV枫泾换流站", brand: "阿朗", model: "阿朗1660设备", critical: "是", level: "—", netType: "骨干网-平面", source: "未知来源0", createdAt: "2026-09-05 16:47:29", updatedAt: "2026-09-16 13:31:52" },
        { survey: true,  id: "710100214170104335", sn: "",    status: "unconfirmed", shortName: "",              name: "",                                                   ip: "",               mac: "",               type: "",            runMode: "—", op: "预接入",     zone: "",     org: "",           region: "",          brand: "",        critical: "否", level: "",    netType: "",            source: "未知来源0", createdAt: "2026-08-09 17:59:56", updatedAt: "2026-08-20 15:41:02" }
  ];

  /* SDH 拓扑连接（演示口径，确定性派生）：全部 31 台 SDH 按 _01.._31 顺序组环 ——
     本机 OL64-5-1（槽5 口1）→ 环上下一台 OL64-4-2（槽4 口2），双向；
     另每隔 4 台加一条跨环 STM-16 短接（OL16-7-2 ↔ OL16-7-2）。
     端口标识统一「板卡-槽位-口号」全名（OL64-5-1），与画像本端端口命名规则一致；
     link() 入参为全名，map 键取末两段（槽位-口号）用于按本端端口匹配。
     资产画像「物理连接」tab 的拓扑连接/开放端口/物理连接详情均按此派生。 */
  window.AM_SDH_TOPO = (function () {
    var devs = assetData.filter(function (r) { return r.type === "SDH传输设备"; });
    var N = devs.length;
    function regionOf(name) { var m = /^[^_]+_([^_]+)_/.exec(String(name)); return m ? m[1] : String(name); }
    var BOARD = { OL64: "STM-64 光线路板", OL16: "STM-16 光线路板" };
    var map = {};
    function link(a, aFull, b, bFull) {
      var ak = aFull.replace(/^[A-Z0-9]+-/, ""), bk = bFull.replace(/^[A-Z0-9]+-/, "");
      (map[a] = map[a] || {})[ak] = { peer: b, peerPort: bFull, zRegion: regionOf(b), zBoard: BOARD[bFull.split("-")[0]] };
      (map[b] = map[b] || {})[bk] = { peer: a, peerPort: aFull, zRegion: regionOf(a), zBoard: BOARD[aFull.split("-")[0]] };
    }
    var i, j;
    for (i = 0; i < N; i++) link(devs[i].name, "OL64-5-1", devs[(i + 1) % N].name, "OL64-4-2");
    for (j = 1; j + 5 < N; j += 4) link(devs[j].name, "OL16-7-2", devs[j + 5].name, "OL16-7-2");
    return map;
  })();

  /* ---------- 状态 ---------- */

  var filters = { id: "", name: "", ip: "", status: "", type: "" };
  var nextKey = 0;
  assetData.forEach(function (row) { row.key = ++nextKey; });
  var pageSize = 20;
  var currentPage = 1;

  /* ---------- DOM ---------- */

  var tbody = document.getElementById("asset-tbody");
  var checkAll = document.getElementById("check-all");

  function $(id) { return document.getElementById(id); }

  /* ---------- 工具 ---------- */

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function cellText(value, className) {
    if (value === "" || value == null) {
      return '<td><span class="cell-empty">—</span></td>';
    }
    return '<td' + (className ? ' class="' + className + '"' : '') + '>' + escapeHtml(value) + "</td>";
  }

  /* ---------- 渲染 ---------- */

  function getFiltered() {
    return assetData.filter(function (row) {
      if (filters.id && row.id.toLowerCase().indexOf(filters.id.toLowerCase()) === -1) return false;
      if (filters.name && row.name.toLowerCase().indexOf(filters.name.toLowerCase()) === -1) return false;
      if (filters.ip && row.ip.indexOf(filters.ip) === -1) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.type && row.type !== filters.type) return false;
      return true;
    });
  }

  /* 设备类别口径：由资产类型归并到 7 类统计口径（主机 / 网络 / 专用安全 / 通用安全防护 / 密码 / 传输 / 其他） */
  /* 注意：顺序敏感——「服务器密码机」含“服务器”，须先按密码/专用安全类归并，再落入主机类 */
  var AM_DEV_CAT_RULES = [
    { cat: "special", keys: ["网络安全监测", "正向隔离", "反向隔离", "纵向加密", "恶意代码"] },
    { cat: "crypto",  keys: ["密码"] },
    { cat: "gensec",  keys: ["防火墙", "入侵检测", "运维网关"] },
    { cat: "trans",   keys: ["SDH", "OTN", "传输设备"] },
    { cat: "host",    keys: ["服务器", "工作站"] },
    { cat: "network", keys: ["交换机", "路由器"] }
  ];

  function amDevCat(type) {
    var t = String(type == null ? "" : type).trim();
    if (!t) return "other";
    for (var i = 0; i < AM_DEV_CAT_RULES.length; i++) {
      var rule = AM_DEV_CAT_RULES[i];
      for (var j = 0; j < rule.keys.length; j++) {
        if (t.indexOf(rule.keys[j]) > -1) return rule.cat;
      }
    }
    return "other";
  }

  function renderMetrics() {
    /* 通用设备统计面板口径：设备总数 + 按设备类别（主机 / 网络 / 专用安全 / 通用安全防护 / 密码 / 传输 / 其他） */
    var cnt = { host: 0, network: 0, special: 0, gensec: 0, crypto: 0, trans: 0, other: 0 };
    assetData.forEach(function (row) {
      cnt[amDevCat(row.type)]++;
    });
    $("metric-total").textContent = assetData.length;
    $("metric-host").textContent = cnt.host;
    $("metric-network").textContent = cnt.network;
    $("metric-special").textContent = cnt.special;
    $("metric-general-sec").textContent = cnt.gensec;
    $("metric-crypto").textContent = cnt.crypto;
    $("metric-trans").textContent = cnt.trans;
    $("metric-other").textContent = cnt.other;
  }

  function renderTable() {
    var rows = getFiltered();
    var totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    var start = (currentPage - 1) * pageSize;
    var pageRows = rows.slice(start, start + pageSize);

    tbody.innerHTML = pageRows.map(function (row, idx) {
      var meta = STATUS_META[row.status] || { text: row.status, tag: "tag-neutral" };
      var switchCls = row.survey ? "switch is-on" : "switch";
      var switchText = row.survey ? "开启" : "关闭";
      var sn = row.sn === "" ? "" : row.sn;

      return '<tr tabindex="0">' +
        '<td class="align-center"><input class="checkbox row-check" type="checkbox" data-id="' + row.key + '" aria-label="选择资产 ' + escapeHtml(row.name) + '"></td>' +
        '<td class="num">' + (start + idx + 1) + "</td>" +
        '<td class="align-center"><span class="' + switchCls + '" data-id="' + row.key + '" role="switch" aria-checked="' + row.survey + '" tabindex="0" title="点击切换测绘开关"><span class="switch-track"></span><span class="switch-text">' + switchText + "</span></span></td>" +
        '<td class="cell-mono">' + escapeHtml(row.id) + "</td>" +
        cellText(sn, "cell-mono") +
        '<td><span class="status-tag ' + meta.tag + '"><span class="status-dot"></span>' + meta.text + "</span></td>" +
        cellText(row.shortName, "cell-strong") +
        cellText(row.name, "cell-name") +
        cellText(row.ip, "cell-mono") +
        cellText(row.mac, "cell-mono") +
        (row.type ? '<td><span class="type-tag">' + escapeHtml(row.type) + "</span></td>" : '<td><span class="cell-empty">—</span></td>') +
        cellText(row.runMode === undefined ? "" : row.runMode) +
        '<td><span class="status-tag ' + (OP_META[row.op] || "tag-neutral") + '"><span class="status-dot"></span>' + escapeHtml(row.op || "—") + "</span></td>" +
        cellText(row.zone) +
        cellText(row.org) +
        cellText(row.region) +
        cellText(row.brand) +
        cellText(row.critical) +
        cellText(row.level) +
        cellText(row.netType) +
        cellText(row.source) +
        cellText(row.createdAt, "cell-mono") +
        cellText(row.updatedAt, "cell-mono") +
        "</tr>";
    }).join("");

    // 空状态
    if (!pageRows.length) {
      tbody.innerHTML = '<tr><td colspan="23"><div class="empty-state">' +
        '<div class="empty-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div>' +
        '<div class="empty-title">未找到符合条件的资产</div>' +
        '<div class="empty-desc">请调整筛选条件后重新查询，或点击重置恢复全部数据</div>' +
        "</div></td></tr>";
    }

    renderPagination(rows.length, totalPages);
    syncCheckAll();
  }

  function renderPagination(total, totalPages) {
    $("pagination-count").textContent = "总共 " + total + " 条数据";
    $("jump-page").value = currentPage;

    $("pagination-pages").innerHTML = ui.pages(currentPage, totalPages);
    $("jump-page").disabled = total === 0;
  }

  /* ---------- 交互 ---------- */

  function syncCheckAll() {
    var checks = tbody.querySelectorAll(".row-check");
    var checked = tbody.querySelectorAll(".row-check:checked");
    checkAll.disabled = !checks.length;
    checkAll.checked = checks.length > 0 && checked.length === checks.length;
    checkAll.indeterminate = checked.length > 0 && checked.length < checks.length;
  }

  function toggleSurvey(id) {
    assetData.forEach(function (row) {
      if (row.key === Number(id)) row.survey = !row.survey;
    });
    renderMetrics();
    renderTable();
  }

  // 测绘开关（含键盘可达）；行操作已改为右键菜单（见下方 am-ctx-menu）
  tbody.addEventListener("click", function (e) {
    var sw = e.target.closest(".switch");
    if (sw) {
      toggleSurvey(sw.getAttribute("data-id"));
    }
  });

  /* ---------- 行右键菜单（替代原操作列）：查看设备 / 修改设备 / 删除设备 / 节点管理 ---------- */
  var amCtxMenu = $("am-ctx-menu");
  var amCtxTrigger = null;
  var amCtxRow = null;    /* 当前右键命中的行数据 */
  var amCtxAnchor = null;

  function amCtxHide() {
    if (amCtxMenu.hidden) return;
    amCtxMenu.hidden = true;
    amCtxRow = null;
    amCtxAnchor = null;
  }

  function amCtxAct(act, row, trigger) {
    var label = row && row.name ? row.name : (row ? row.id : "");
    if (act === "view") {
      openAmProfile(row, trigger);
    } else if (act === "edit") {
      ui.notify("修改设备暂不可用");
    } else if (act === "delete") {
      ui.notify("删除设备暂不可用");
    } else if (act === "node") {
      openAmNodeModal(label, trigger);
    }
  }

  tbody.addEventListener("contextmenu", function (e) {
    var tr = e.target.closest ? e.target.closest("tr") : null;
    if (!tr || !tr.querySelector(".row-check")) { amCtxHide(); return; }
    e.preventDefault();
    var assetId = tr.querySelector(".row-check").getAttribute("data-id");
    var row = null;
    for (var i = 0; i < assetData.length; i++) {
      if (assetData[i].key === Number(assetId)) { row = assetData[i]; break; }
    }
    if (!row) { amCtxHide(); return; }
    amCtxRow = row;
    amCtxTrigger = tr;
    amCtxAnchor = tr.getBoundingClientRect();
    amCtxMenu.hidden = false;
    // 将鼠标与可见视口都换算为画布坐标，保证菜单在小窗口中也能完整显示。
    var canvas = $("prototype-canvas");
    var cr = canvas.getBoundingClientRect();
    var vr = $("prototype-viewport").getBoundingClientRect();
    var scale = cr.width && canvas.offsetWidth ? cr.width / canvas.offsetWidth : 1;
    var x = (e.clientX - cr.left) / scale + 2;
    var y = (e.clientY - cr.top) / scale + 2;
    var left = Math.max(0, (vr.left - cr.left) / scale);
    var top = Math.max(0, (vr.top - cr.top) / scale);
    var right = Math.min(canvas.offsetWidth, (vr.right - cr.left) / scale);
    var bottom = Math.min(canvas.offsetHeight, (vr.bottom - cr.top) / scale);
    amCtxMenu.style.left = Math.max(left, Math.min(x, right - amCtxMenu.offsetWidth - 8)) + "px";
    amCtxMenu.style.top = Math.max(top, Math.min(y, bottom - amCtxMenu.offsetHeight - 8)) + "px";
  });

  tbody.addEventListener("keydown", function (event) {
    if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
    var row = event.target.closest("tr");
    if (!row?.querySelector(".row-check")) return;
    event.preventDefault();
    var rect = row.getBoundingClientRect();
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: rect.left + 32, clientY: rect.top + 20 }));
    amCtxMenu.querySelector("button")?.focus({ preventScroll: true });
  });

  amCtxMenu.addEventListener("click", function (e) {
    var item = e.target.closest ? e.target.closest(".ctx-item") : null;
    if (item) {
      var act = item.getAttribute("data-act");
      var row = amCtxRow;
      amCtxHide();
      amCtxTrigger?.focus({ preventScroll: true });
      amCtxAct(act, row, amCtxTrigger);
    }
  });

  document.addEventListener("click", function (e) {
    if (!amCtxMenu.hidden && !amCtxMenu.contains(e.target)) amCtxHide();
  });
  document.addEventListener("contextmenu", function (e) {
    if (!amCtxMenu.hidden && !amCtxMenu.contains(e.target) && !tbody.contains(e.target)) amCtxHide();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !amCtxMenu.hidden) { amCtxHide(); amCtxTrigger?.focus({ preventScroll: true }); }
  });
  window.addEventListener("resize", amCtxHide);
  document.addEventListener("scroll", function () {
    if (!amCtxAnchor) return;
    // 浏览器可在右键事件之后才派发此前的滚动事件。只在行的位置实际移动后收起菜单。
    var rect = amCtxTrigger.getBoundingClientRect();
    if (rect.left !== amCtxAnchor.left || rect.top !== amCtxAnchor.top) amCtxHide();
  }, true);

  /* ---------- 资产画像 ---------- */
  var apProfileModal = $("am-profile-modal");
  var apProfileHost = $("am-profile-host");

  function apSetProfileHead(row) {
    var vm;
    if (row && row.type === "SDH传输设备") {
      var spec = amSdhSpecOf(row);
      vm = (row.brand || "") + " " + spec.model;
    } else {
      var hw = AM_HW_PROFILE && AM_HW_PROFILE[row.type];
      vm = hw ? hw.vendor + " " + hw.model : (row.brand || "");
    }
    $("am-profile-sub").textContent = row
      ? (row.name || row.id) + (vm ? " · " + vm : "") + " · " + (row.type || "未分类")
      : "";
  }

  /* SDH 机型库：按品牌 × 规模给不同型号 / 机槽数 / 板卡布局（演示口径，确定性派生）。
     环拓扑端口语义在三种布局中一致：槽4 / 槽5 均为 STM-64 光接口板（环边 4-2 / 5-1），
     槽7 为 STM-16 光接口板（跨环短接 7-2）——6 槽布局无槽7，对应行不参与跨环短接。 */
  var AM_SDH_FRAMES = {
    6: [
      { s: 1, n: "主控板", t: "SCC" },
      { s: 2, n: "时钟板", t: "STG" },
      { s: 3, n: "光接口板", t: "STM-64" },
      { s: 4, n: "光接口板", t: "STM-64" },
      { s: 5, n: "光接口板", t: "STM-16" },
      { s: 6, n: "电源板", t: "PWR" }
    ],
    8: [
      { s: 1, n: "主控板", t: "SCC" },
      { s: 2, n: "高阶交叉板", t: "XCS" },
      { s: 3, n: "时钟板", t: "STG" },
      { s: 4, n: "光接口板", t: "STM-64" },
      { s: 5, n: "光接口板", t: "STM-64" },
      { s: 6, n: "以太网板", t: "GE" },
      { s: 7, n: "光接口板", t: "STM-16" },
      { s: 8, n: "电源板", t: "PWR" }
    ],
    10: [
      { s: 1, n: "主控板", t: "SCC" },
      { s: 2, n: "高阶交叉板", t: "XCS" },
      { s: 3, n: "时钟板", t: "STG" },
      { s: 4, n: "光接口板", t: "STM-64" },
      { s: 5, n: "光接口板", t: "STM-64" },
      { s: 6, n: "以太网板", t: "GE" },
      { s: 7, n: "光接口板", t: "STM-16" },
      { s: 8, n: "光接口板", t: "STM-16" },
      { s: 9, n: "以太网板", t: "GE" },
      { s: 10, n: "电源板", t: "PWR" }
    ]
  };
  /* ZXMP S385 真实处理/控制子架：19 槽（处理 1–7/10–16、交叉时钟 8–9、公务 17、主控 18–19），
     上排出线板区 slot 61–72 在机型说明中体现；本演示装 16 板 + 3 空槽。
     环拓扑端口仍固定落在槽4/5（STM-64）与槽7（STM-16），保证物理连接口径不变。 */
  var AM_S385_FRAME = [
    { s: 1,  n: "OL64",  t: "STM-64" },
    { s: 2,  n: "OL16",  t: "STM-16" },
    { s: 3,  n: "EPE1C", t: "E1" },
    { s: 4,  n: "OL64",  t: "STM-64" },
    { s: 5,  n: "OL64",  t: "STM-64" },
    { s: 6,  n: "TGE2B", t: "GE" },
    { s: 7,  n: "OL16",  t: "STM-16" },
    { s: 8,  n: "CSA",   t: "CSA" },
    { s: 9,  n: "CSB",   t: "CSB" },
    { s: 10, n: "EPE1C", t: "E1" },
    { s: 11, n: "OL4",   t: "STM-4" },
    /* 12 / 15 / 16 空槽位 */
    { s: 13, n: "TGE2B", t: "GE" },
    { s: 14, n: "EPE1C", t: "E1" },
    { s: 17, n: "OW",    t: "OW" },
    { s: 18, n: "NCP",   t: "NCP" },
    { s: 19, n: "NCP",   t: "NCP" }
  ];

  /* 华为 OptiX OSN 3500 处理板区真实子架：18 槽（处理 1–8/11–16、交叉时钟 9–10、主控 17–18），
     上接口板区 slot 19–36 / 电源 27–28 / 风扇 38–40 在机型说明中体现；本演示装 18 板。
     槽4/5=SLD64（STM-64）、槽7=SL16（STM-16）与环拓扑端口口径对齐。 */
  var AM_OSN3500_FRAME = [
    { s: 1,  n: "SL16",  t: "STM-16" },
    { s: 2,  n: "SL4",   t: "STM-4" },
    { s: 3,  n: "SLO1",  t: "STM-1" },
    { s: 4,  n: "SLD64", t: "STM-64" },
    { s: 5,  n: "SLD64", t: "STM-64" },
    { s: 6,  n: "PEG8",  t: "GE" },
    { s: 7,  n: "SL16",  t: "STM-16" },
    { s: 8,  n: "SL4",   t: "STM-4" },
    { s: 9,  n: "SXCSB", t: "交叉时钟" },
    { s: 10, n: "SXCSB", t: "交叉时钟" },
    { s: 11, n: "SLO1",  t: "STM-1" },
    { s: 12, n: "PEX1",  t: "GE" },
    { s: 13, n: "SL4",   t: "STM-4" },
    { s: 14, n: "PEG8",  t: "GE" },
    { s: 15, n: "SL16",  t: "STM-16" },
    { s: 16, n: "SLO1",  t: "STM-1" },
    { s: 17, n: "GSCC",  t: "主控" },
    { s: 18, n: "GSCC",  t: "主控" }
  ];
  /* 烽火 FonsWeaver 780D 真实子架：5U 19 英寸，15 业务槽 + 交叉/时钟/网管/电源冗余槽，共 20 槽；
     槽4/5=S64（STM-64）、槽7=S16（STM-16）与环拓扑端口口径对齐。 */
  var AM_FW780D_FRAME = [
    { s: 1,  n: "S16",   t: "STM-16" },
    { s: 2,  n: "S4",    t: "STM-4" },
    { s: 3,  n: "GE8",   t: "GE" },
    { s: 4,  n: "S64",   t: "STM-64" },
    { s: 5,  n: "S64",   t: "STM-64" },
    { s: 6,  n: "E1-63", t: "E1" },
    { s: 7,  n: "S16",   t: "STM-16" },
    { s: 8,  n: "S16",   t: "STM-16" },
    { s: 9,  n: "GE8",   t: "GE" },
    { s: 10, n: "E1-63", t: "E1" },
    { s: 11, n: "S4",    t: "STM-4" },
    { s: 12, n: "GE8",   t: "GE" },
    { s: 13, n: "O155",  t: "STM-1" },
    { s: 14, n: "E1-63", t: "E1" },
    { s: 15, n: "S64",   t: "STM-64" },
    { s: 16, n: "XCU",   t: "交叉时钟" },
    { s: 17, n: "XCU",   t: "交叉时钟" },
    { s: 18, n: "CLK",   t: "时钟" },
    { s: 19, n: "NMU",   t: "网管" },
    { s: 20, n: "PWR",   t: "电源" }
  ];
  /* 阿朗 Alcatel-Lucent 1660 SM 真实子架：16 槽（业务 1–10、公务 11、CONGI 电源 12/15、
     MATRIX 交叉 13–14、EQUICO 设备控制 16），MATRIX/CONGI/SERVICE/EQUICO 均为实机盘名；
     槽4/5=S64（STM-64）、槽7=S16（STM-16）与环拓扑端口口径对齐。 */
  var AM_AL1660_FRAME = [
    { s: 1,  n: "A2S1",     t: "STM-1" },
    { s: 2,  n: "P4S1N",    t: "STM-1" },
    { s: 3,  n: "A21E1",    t: "E1" },
    { s: 4,  n: "S64",      t: "STM-64" },
    { s: 5,  n: "S64",      t: "STM-64" },
    { s: 6,  n: "ISA-GE",   t: "GE" },
    { s: 7,  n: "S16",      t: "STM-16" },
    { s: 8,  n: "S16",      t: "STM-16" },
    { s: 9,  n: "A21E1",    t: "E1" },
    { s: 10, n: "ISA-ES",   t: "GE" },
    { s: 11, n: "SERVICE",  t: "公务" },
    { s: 12, n: "CONGI-A",  t: "主控" },
    { s: 13, n: "MATRIX-A", t: "交叉时钟" },
    { s: 14, n: "MATRIX-B", t: "交叉时钟" },
    { s: 15, n: "CONGI-B",  t: "主控" },
    { s: 16, n: "EQUICO",   t: "主控" }
  ];

  /* 规模档位（按资产简称序号）：10 槽 9 台 / 6 槽 3 台 / 8 槽其余 19 台（S385 行不走此档位） */
  var AM_SDH_SIZE_BY_NO = { 2: 10, 6: 10, 11: 10, 15: 10, 17: 10, 19: 10, 23: 10, 27: 10, 30: 10,
    3: 6, 4: 6, 5: 6 };
  /* 品牌 × 规模 → 型号 / 软件版本（中兴 S385 行由 amSdhSpecOf 固定走真实子架） */
  var AM_SDH_MODELS = {
    "华为":       { 10: { model: "OptiX OSN 9800 U64", ver: "V100R019C10" },
                    8:  { model: "OptiX OSN 9800",       ver: "V100R019C10" },
                    6:  { model: "OptiX OSN 3500",       ver: "V100R017C05" } },
    "中兴":       { 10: { model: "ZXMP S385（扩展子架）", ver: "V4.20.20" },
                    8:  { model: "ZXMP S385",             ver: "V4.20.20" },
                    6:  { model: "ZXMP S330",             ver: "V4.16.00" } },
    "烽火":       { 10: { model: "FONST X600",  ver: "V3.10.05" },
                    8:  { model: "FONST 6000",  ver: "V3.10.05" },
                    6:  { model: "FONST 5000",  ver: "V2.90.03" } },
    "诺基亚贝尔": { 10: { model: "1830 PSS-32", ver: "R12.3" },
                    8:  { model: "1830 PSS-4",  ver: "R10.2" },
                    6:  { model: "1830 SMS-M",  ver: "R10.2" } }
  };
  /* 行级机型解析：各品牌替换后的真实子架；其余（无 model 的旧行）按品牌 + 简称序号派生 */
  function amSdhSpecOf(row) {
    if (row.model === "中兴S385设备" || (row.brand === "中兴" && /S385/.test(row.model || ""))) {
      return { size: 19, model: "ZXMP S385", ver: "V4.20.20", frame: AM_S385_FRAME, s385: true };
    }
    if (row.model === "华为OptiX OSN 3500设备") {
      return { size: 18, model: "OptiX OSN 3500", ver: "V100R017C05", frame: AM_OSN3500_FRAME, osn3500: true };
    }
    if (row.model === "烽火780D设备") {
      return { size: 20, model: "FonsWeaver 780D", ver: "V3.10.05", frame: AM_FW780D_FRAME, fw780d: true };
    }
    if (row.model === "阿朗1660设备") {
      return { size: 16, model: "1660 SM", ver: "R5.2", frame: AM_AL1660_FRAME, al1660: true };
    }
    var no = parseInt((/(\d+)\s*$/.exec(row.shortName || "") || [])[1] || "1", 10);
    var size = AM_SDH_SIZE_BY_NO[no] || 8;
    var m = (AM_SDH_MODELS[row.brand] || AM_SDH_MODELS["华为"])[size];
    return { size: size, model: m.model, ver: m.ver, frame: AM_SDH_FRAMES[size] };
  }
  /* 供资产画像「连接模型」解析对端设备机型（机槽数 / 板卡布局）：资产行按名称反查 */
  window.amSdhSpecByName = function (name) {
    for (var i = 0; i < assetData.length; i++) {
      if (assetData[i].name === name) return amSdhSpecOf(assetData[i]);
    }
    return null;
  };
  var AM_FRAME_PORTS = { "主控板": 0, "高阶交叉板": 0, "时钟板": 0, "电源板": 0,
    "光接口板": 4, "以太网板": 4, "OTU2线路板": 4, "OTS光终端板": 4, "光放大板": 2, "光监控板": 1,
    /* ZXMP S385 真实板卡 */
    "OL64": 4, "OL16": 4, "OL4": 4, "OL1": 2, "EPE1C": 8, "EPE1": 8, "TGE2B": 4,
    "CSA": 0, "CSB": 0, "OW": 1, "NCP": 2,
    /* 华为 OptiX OSN 3500 实机单板 */
    "SLD64": 4, "SL16": 4, "SL4": 4, "SLO1": 2, "PEG8": 4, "PEX1": 4, "SXCSB": 0, "GSCC": 2,
    /* 烽火 FonsWeaver 780D 实机单板 */
    "S64": 4, "S16": 4, "S4": 4, "O155": 2, "GE8": 4, "E1-63": 2, "XCU": 0, "CLK": 0, "NMU": 2,
    /* 阿朗 1660 SM 实机单板 */
    "A2S1": 2, "P4S1N": 2, "A21E1": 2, "ISA-GE": 4, "ISA-ES": 4,
    "SERVICE": 1, "CONGI-A": 2, "CONGI-B": 2, "MATRIX-A": 0, "MATRIX-B": 0, "EQUICO": 2 };

  /* 画像入参：优先取引擎台账同名网元（含站点/机房/槽位/板卡台账）；
     通用台账行（名称与传输网元不同）按 SDH 常规配置确定性合成 */
  function apResolveDev(row) {
    var E = window.ResourceTransmissionInventory;
    var i, eng = null;
    if (E) for (i = 0; i < E.devices.length; i++) { if (E.devices[i].name === row.name) { eng = E.devices[i]; break; } }
    if (eng) {
      return Object.assign({}, eng, {
        usedCap: String(eng.usedPorts || 0), maxCap: String(eng.ports || 0),
        runState: "运行", status: eng.status || "在用",
        /* 管理信息按资产行台账回填（资产简称/厂商/投运状态/关基/网络类型/调度机构/区域/数据来源） */
        amShortName: row.shortName || "", amBrand: row.brand || "", amOp: row.op || "",
        amCritical: row.critical || "", amNetType: row.netType || "", amZone: row.zone || "",
        amOrg: row.org || "", amRegion: row.region || "", amSource: row.source || ""
      });
    }
    var spec = amSdhSpecOf(row);
    var maxPorts = spec.frame.reduce(function (n, c) { return n + (AM_FRAME_PORTS[c.n] || 0); }, 0);
    return {
      name: row.name || row.id, neId: row.id || row.name, type: "SDH",
      ip: row.ip || "", vendor: row.brand || "华为", model: spec.model,
      site: row.region || "—", room: "通信机房", slots: spec.size,
      ver: spec.ver,
      usedCap: "0", maxCap: String(maxPorts), runState: "运行", status: "在用",
      amShortName: row.shortName || "", amBrand: row.brand || "", amOp: row.op || "",
      amCritical: row.critical || "", amNetType: row.netType || "", amZone: row.zone || "",
      amOrg: row.org || "", amRegion: row.region || "", amSource: row.source || "",
      linkMap: (window.AM_SDH_TOPO && window.AM_SDH_TOPO[row.name]) || null,
      frame: spec.frame
    };
  }

  /* ---------- 服务器资产画像（概览按参考截图三栏布局，浅色企业风） ---------- */
  var SRV_TAB_LABELS = { ov: "概览", model: "资产模型", conn: "连接模型", act: "资产行为", alm: "安全告警", feat: "运行特征", vul: "脆弱性分析", face: "暴露面" };

  function buildServerProfile(row) {
    var hw = (AM_HW_PROFILE && AM_HW_PROFILE["服务器"]) || {};
    /* 概览演示口径（确定性固定值，对齐参考截图；后续接北向数据后改为按行派生） */
    var dims = [
      { n: "漏洞风险",     v: 100, w: "100%权重" },
      { n: "系统配置合规", v: 0,   w: "0%权重" },
      { n: "安全防护",     v: 40,  w: "40%权重" },
      { n: "策略核查结果", v: 100, w: "100%权重" },
      { n: "运行情况",     v: 100, w: "100%权重" },
      { n: "自主可控",     v: 100, w: "100%权重" }
    ];
    var score = 77;

    var tabsHtml = Object.keys(SRV_TAB_LABELS).map(function (k) {
      return '<button class="srv-tab' + (k === "ov" ? " active" : "") + '" type="button" role="tab" aria-selected="' + (k === "ov") + '" data-srv-tab="' + k + '">' + SRV_TAB_LABELS[k] + "</button>";
    }).join("");

    var badgeHtml = dims.map(function (d) {
      return '<div class="bd"><div class="dm"><span>' + d.v + '</span></div><div class="nm">' + d.n + '</div><div class="wt">' + d.w + "</div></div>";
    }).join("");

    var meters = [
      { n: "CPU运行情况", v: "0.36%" },
      { n: "内存运行情况", v: "4.55%" },
      { n: "磁盘运行情况", v: "0%" }
    ].map(function (m) {
      var pct = parseFloat(m.v);
      return '<div class="srv-meter' + (pct > 80 ? " warn" : "") + '">'
        + '<div class="row"><span>' + m.n + '</span><span class="val">' + m.v + "</span></div>"
        + '<div class="bar"><i style="width:' + Math.max(2, pct) + '%"></i></div>'
        + "</div>";
    }).join("");

    var faceItems = [
      { l: "外设接口", n: 6 },
      { l: "端口服务", n: 18 },
      { l: "远程登录用户", n: 4 },
      { l: "网络层", n: 9 }
    ].map(function (f) {
      return '<div class="item"><span class="n">' + f.n + '</span><span class="l">' + f.l + "</span></div>";
    }).join("");

    var miniItems = [
      { t: "账号管控", d: "策略 2 条 · 覆盖 100%" },
      { t: "口令策略", d: "策略 2 条 · 覆盖 100%" },
      { t: "服务管控", d: "策略 1 条 · 覆盖 100%" },
      { t: "网络域管控", d: "策略 4 条 · 覆盖 100%" }
    ].map(function (m) {
      return '<div class="item"><div class="t">' + m.t + '</div><div class="d">' + m.d + "</div></div>";
    }).join("");

    var emptyPanel = function (key) {
      return '<div class="srv-panel" data-srv-panel="' + key + '">'
        + '<div class="ap-empty-state"><div class="tt">' + SRV_TAB_LABELS[key] + '</div><div class="dd">暂不可用</div></div>'
        + "</div>";
    };

    var nm = escapeHtml(row.name || row.id || "—");
    var svip = escapeHtml(row.ip || "—");

    /* --- 左侧设备卡（脆弱性分析 / 暴露面共用） --- */
    var sideCard = function (withStats) {
      var stHtml = "";
      if (withStats) {
        stHtml = '<div class="stt">暴露面统计</div><div class="stlist">'
          + [{ l: "暴露面", n: 0 }, { l: "开放端口", n: 0 }, { l: "危险端口", n: 0 }, { l: "外设接入", n: 0 }, { l: "远程用户", n: 10000 }, { l: "网络可达", n: 0 }]
            .map(function (s) { return '<div class="row"><span>' + s.l + '</span><span class="n">' + s.n + "</span></div>"; }).join("")
          + "</div>";
      }
      return '<div class="srv-side"><div class="devbox">'
        + '<div class="pic" aria-hidden="true">🖥</div>'
        + '<div class="srv-kv"><span class="k">设备名称</span><span class="v" title="' + nm + '">' + nm + "</span></div>"
        + '<div class="srv-kv"><span class="k">资产IP</span><span class="v">' + svip + "</span></div>"
        + '<div class="srv-kv"><span class="k">资产类型</span><span class="v">服务器</span></div>'
        + '<div class="srv-kv"><span class="k">运行状态</span><span class="v">-</span></div>'
        + '<div class="srv-kv"><span class="k">投运状态</span><span class="v"><i class="opdot"></i>' + escapeHtml(row.op || "在运") + "</span></div>"
        + stHtml
        + "</div></div>";
    };

    /* --- 彩虹仪表盘（240° 三段弧 + 指针，概览 / 脆弱性分析） --- */
    var ovGaugeSvg = '<svg width="128" height="80" viewBox="0 0 128 80" aria-hidden="true">'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#E05B4C" stroke-width="9" stroke-linecap="round" stroke-dasharray="71.2 999"/>'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#F0923B" stroke-width="9" stroke-dasharray="71.2 999" stroke-dashoffset="-71.2"/>'
      + '<path d="M18 72 A 52 52 0 1 1 110 72" fill="none" stroke="#3B82C4" stroke-width="9" stroke-dasharray="71.2 999" stroke-dashoffset="-142.4"/>'
      + '<line x1="64" y1="48" x2="97" y2="69" stroke="var(--color-on-surface)" stroke-width="2" stroke-linecap="round"/>'
      + "</svg>";
    var vulGaugeSvg = '<svg width="150" height="92" viewBox="0 0 150 92" aria-hidden="true">'
      + '<path d="M24 84 A 60 60 0 1 1 126 84" fill="none" stroke="#E05B4C" stroke-width="10" stroke-linecap="round" stroke-dasharray="83.8 999"/>'
      + '<path d="M24 84 A 60 60 0 1 1 126 84" fill="none" stroke="#F0923B" stroke-width="10" stroke-dasharray="83.8 999" stroke-dashoffset="-83.8"/>'
      + '<path d="M24 84 A 60 60 0 1 1 126 84" fill="none" stroke="#3B82C4" stroke-width="10" stroke-dasharray="83.8 999" stroke-dashoffset="-167.6"/>'
      + '<line x1="75" y1="52" x2="107" y2="78" stroke="var(--color-on-surface)" stroke-width="2" stroke-linecap="round"/>'
      + "</svg>";

    /* --- 资产模型：左树与右侧分组面板共用数据 --- */
    var tkv = function (k, v, lk, dot) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v"' + (v && String(v).length > 24 ? ' title="' + v + '"' : "") + ">" + v + (dot ? '<i class="dot"></i>' : "") + "</span>" + (lk ? '<span class="lk">查看</span>' : "") + "</div>";
    };
    var gkv = function (k, v, lk, dot) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v"' + (v && String(v).length > 30 ? ' title="' + v + '"' : "") + ">" + v + (dot ? '<i class="dot"></i>' : "") + "</span>" + (lk ? '<span class="lk">查看</span>' : "") + "</div>";
    };
    var treeGrp = function (title, rows) {
      return '<div class="grp"><div class="hd">' + title + '</div><div class="bd">' + rows + "</div></div>";
    };
    var sec = function (title, rows, sub, ed) {
      return '<div class="dvp-sec"><div class="hd"><span class="tt">' + title + "</span>"
        + (sub ? '<span class="sub">' + sub + "</span>" : "") + '<span class="sp"></span>' + (ed ? '<span class="ed">✎</span>' : "")
        + '</div><div class="grid">' + rows + "</div></div>";
    };
    var hwData = [
      ["硬件标识", "00"], ["CPU", "1颗CPU-总利用率0.36", 1], ["内存", "1个内存-总利用率4.55", 1], ["磁盘", "1块磁盘-总利用率0", 1],
      ["有线网卡", "2个有线网卡", 1], ["无线网卡", "0个无线网卡", 1], ["外设接口", "21个外设接口", 1], ["显卡", "1个显卡", 1],
      ["主机总线适配器", "0个主机总线适配器", 1], ["磁盘冗余阵列", "0个磁盘冗余阵列", 1], ["基板管理控制器", "0个基板管理控制器", 1], ["传感器", "0个传感器", 1]
    ];
    var swData = [
      ["软件标识", "00"], ["操作系统品牌", "Linx"], ["操作系统型号", "6.0.80"], ["操作系统版本", "LinOS 6.0.80 20180821"],
      ["内核信息", "4.9.0-0.bpo.1-linx-security-amd64"], ["内核路径", "/lib/modules/4.9.0-0.bpo.1-linx-security-amd64/kernel"],
      ["内核参数", "15-4-1-7"], ["主机名", "host190"], ["系统启动时间", "2026-10-13 11:31:30"], ["启动项数", "3"], ["时区", "PRC"],
      ["环境变量", "CLASSPATH=.:$JAVA_HOME/lib/dt.jar:$JAVA_HOME/lib/tools.jar CSMS_LIB=/bin/edrAgentGo/lib EDR=/bin/edrAgentGo HISTTIMEFORMAT=%Y%m%d-%H%M%S: _HOME_SATA=/sata JAVA_HOME=$HOME_SATA/java-x86_64-80 LANG=zh_CN.UTF-8 PATH=$HOME_SATA/java-x86_64-80/bin:$PATH PROMPT_COMMAND='history -a'"],
      ["环境变量哈希值", "41413dcc59d5bb6e13af541d8dfa299f02f2323bf3a90f0c19115ad9f1080d8"],
      ["超级用户启用", "是"], ["USB存储功能应用", "是"], ["强制访问控制启用", "是"],
      ["本地域名", "ff02::2 ip6-allrouters 192.168.100.111 testhost 192.168.1.100 linx.unassigned-domain ::1 ip6-loopback ff02::1 ip6-allnodes 10.200.101.190 host190 10.200.101.80 80 host ::1 ip6-localhost :1 localhost 192.168.1.100 linx 192.100.10.101 test1"],
      ["系统最大线程数", "253725"], ["系统最大进程数", "249856"], ["系统最大句柄数", "3239547"], ["对时方式", "1"],
      ["系统15分钟负载", "0.11"], ["系统5分钟负载", "0.07"], ["系统1分钟负载", "0.02"],
      ["进程数", "1724566"], ["僵尸进程数", "1"], ["不可中断进程数", "3"], ["线程数", "712"], ["系统已使用句柄数", "8480"],
      ["已使用内存", "1445"], ["空闲内存", "24413"], ["共享内存", "175"], ["内存缓存", "5157"], ["可用内存", "30294"],
      ["已使用交换区", "0"], ["空闲交换区", "15257"], ["交换区每秒换入", "0"], ["交换区每秒换出", "0"],
      ["打开的文件描述符数量", "0"], ["运行状态表数据", "16:52:13"], ["状态表数据更新时间", "16:52:13"],
      ["系统负载段异常", "1"], ["其他软件异常", "2"],
      ["用户信息", "150个用户信息", 1], ["用户组", "191个用户组", 1], ["会话", "13个会话", 1], ["分区", "3个分区", 1],
      ["进程", "416个进程", 1], ["服务", "184个服务", 1], ["启动任务", "288个启动任务", 1], ["驱动", "135个驱动", 1],
      ["文件", "8个文件", 1], ["可执行文件", "0个可执行文件", 1], ["软件包", "2200个软件包", 1], ["线程资源使用状态数", "476个线程资源使用状态数", 1]
    ];
    var netData = [
      ["网络标识", "00"], ["网络接口", "3个网络接口", 1], ["网络路由", "2个网络路由", 1], ["地址学习表", "4个地址学习表", 1],
      ["网络邻居", "0个网络邻居", 1], ["网络监听", "33个网络监听", 1], ["网络访问控制策略", "0个网络访问控制策略", 1]
    ];
    var mgtData = [
      ["资产简称", "-"], ["资产厂商", "-"], ["资产型号", "-"], ["校验状态", "-"], ["是否关基设备", "非关基"],
      ["网络类型", "-"], ["安全区", "-"], ["所属调度机构", "-"], ["所属区域", "-"], ["数据来源名称", "-"]
    ];
    var dataTree = function (arr) { return arr.map(function (r) { return tkv(r[0], r[1], r[2], r[3]); }).join(""); };
    var dataSec = function (arr) { return arr.map(function (r) { return gkv(r[0], r[1], r[2], r[3]); }).join(""); };
    var modelPanel = '<div class="srv-panel" data-srv-panel="model">'
      + '<div class="dvp-toolbar" style="margin-bottom:10px"><span style="font-weight:600;color:var(--color-primary);font-size:15px">资产模型</span><span style="color:var(--color-on-surface-secondary)">⟳</span><span class="sp"></span></div>'
      + '<div class="dvp-model-wrap">'
      + '<div class="dvp-tree">'
      + treeGrp("资产基础信息", tkv("资产总体状态", "正常", 0, 1) + tkv("资产节点", "0个资产节点", 1))
      + treeGrp("管理信息", '<div class="kv"><span class="v lk" style="flex:1">查看更多信息</span></div>')
      + treeGrp("硬件信息", dataTree(hwData))
      + treeGrp("软件信息", dataTree(swData))
      + treeGrp("网络信息", dataTree(netData))
      + treeGrp("应用信息", tkv("应用", "0个应用", 1))
      + "</div>"
      + '<div class="dvp-panels">'
      + sec("资产基础信息", gkv("IP", "-") + gkv("设备全称", "-") + gkv("资产类型", "-") + gkv("在线状态", "-") + gkv("资产总体状态", "正常", 0, 1) + gkv("资产节点", "0个资产节点", 1))
      + sec("管理信息", dataSec(mgtData), "查看更多信息", 1)
      + sec("硬件信息", dataSec(hwData))
      + sec("软件信息", dataSec(swData))
      + sec("网络信息", dataSec(netData))
      + sec("应用信息", gkv("应用", "0个应用", 1))
      + "</div></div></div>";

    /* --- 连接模型（有线连接关系 8 行 / 资产访问关系 空态，复用 swc 子 tab 委托） --- */
    var connA = "连接域(10.200.101.0/24)<br>（10.200.101.0）";
    var connB = "局域网wer_国调中心_服务器…<br>（10.200.101.190）";
    var srow = function (i, t1, t2) {
      return '<tr><td class="num">' + i + "</td><td>" + connA + "</td><td>-</td><td>" + connB + '</td><td class="link">a4:ae:11:1b:64:d7</td><td>连接</td><td>-</td><td>' + t1 + "</td><td>" + t2 + "</td><td>-</td></tr>";
    };
    var srows = srow(1, "2026/10/27 15:40:54", "2026/11/04 18:30:00")
      + srow(2, "2026/11/16 11:05:20", "2026/11/16 11:05:20")
      + srow(3, "2026/11/11 12:12:43", "2026/11/11 12:12:43")
      + srow(4, "2026/11/04 16:59:15", "2026/11/04 16:59:15")
      + srow(5, "2026/11/04 16:19:08", "2026/11/04 16:19:08")
      + srow(6, "2026/11/04 16:06:17", "2026/11/04 16:06:17")
      + srow(7, "2026/11/04 16:02:14", "2026/11/04 16:02:14")
      + srow(8, "2026/11/04 15:50:22", "2026/11/04 15:50:22");
    var connPanel = '<div class="srv-panel" data-srv-panel="conn">'
      + '<div class="dvp-subtabs swc-subtabs"><button type="button" class="active" data-swc="wired">有线连接关系</button><button type="button" data-swc="visit">资产访问关系</button></div>'
      + '<div class="swc-view" data-swc-view="wired">'
      + '<div class="dvp-toolbar"><span class="sp"></span><button type="button" class="dvp-btn">⟳ 更新</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>资产A</th><th>物理接口A</th><th>资产B</th><th>物理接口B</th><th>状态</th><th>可信度</th><th>数据生成时间</th><th>数据更新时间</th><th>数据来源</th></tr></thead><tbody>'
      + srows
      + "</tbody></table>"
      + '<div class="dvp-pg">总共 8 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
      + "</div>"
      + '<div class="swc-view" data-swc-view="visit" hidden>'
      + '<div class="dvp-toolbar"><span class="sp"></span><button type="button" class="dvp-btn">⟳ 更新</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>源资产</th><th>源网络接口</th><th>目标资产</th><th>目标网络接口</th><th>源端口</th><th>目的端口</th><th>访问协议</th><th>最大并发连接数</th><th>网络访问状态</th><th>数据生成时间</th><th>数据更新时间</th><th>数据来源</th></tr></thead><tbody></tbody></table>'
      + '<div class="ap-empty-state" style="padding:60px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">暂无数据</div></div>'
      + '<div class="dvp-pg">总共 0 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
      + "</div></div>";

    /* --- 运行特征（长页多节：运行特征分析 / 网络流量 / 进程 / 网络监听） --- */
    var fcard = function (t, tag, v, d, ic) {
      return '<div class="fc"><div class="t">' + t + " " + tag + '<span class="ic" style="float:right;color:var(--color-on-surface-secondary)">' + ic + "</span></div>"
        + '<div class="v">' + v + '</div><div class="d">' + d + "</div></div>";
    };
    var featNote = '<div class="srv-feat-note">🗓 <strong>2026/11/15</strong>&nbsp;资产运行特征信息基于历史数据的分析展示，可查看您不同时期的特征。</div>';
    var trendSvg = '<svg class="dvp-chart" viewBox="0 0 700 170" role="img" aria-label="CPU内存利用率趋势">'
      + '<g font-size="10" fill="var(--color-on-surface-secondary)">'
      + '<text x="620" y="16" fill="#34A46F">● CPU使用率</text><text x="620" y="30" fill="#3B82C4">● 内存使用率</text>'
      + '<text x="20" y="36" text-anchor="end">100</text><text x="20" y="62" text-anchor="end">80</text><text x="20" y="88" text-anchor="end">60</text>'
      + '<text x="20" y="114" text-anchor="end">40</text><text x="20" y="140" text-anchor="end">20</text><text x="26" y="162">0</text>'
      + '<text x="40" y="164">00:00</text><text x="152" y="164">04:00</text><text x="264" y="164">08:00</text><text x="376" y="164">12:00</text><text x="488" y="164">16:00</text><text x="600" y="164">20:00</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="34" y1="32" x2="696" y2="32"/><line x1="34" y1="58" x2="696" y2="58"/><line x1="34" y1="84" x2="696" y2="84"/>'
      + '<line x1="34" y1="110" x2="696" y2="110"/><line x1="34" y1="136" x2="696" y2="136"/><line x1="34" y1="158" x2="696" y2="158"/></g>'
      + '<line x1="34" y1="24" x2="34" y2="158" stroke="var(--color-border)"/>'
      + "</svg>";
    var packSvg = '<svg class="dvp-chart" viewBox="0 0 340 190" role="img" aria-label="包长分布">'
      + '<g font-size="9" fill="var(--color-on-surface-secondary)">'
      + '<text x="70" y="16">报文数量</text><text x="320" y="16" text-anchor="end" fill="#3B82C4">● 报文数量</text>'
      + '<text transform="rotate(-90 14 100)" x="14" y="100" text-anchor="middle">包长分布</text>'
      + '<text x="40" y="38" text-anchor="end">1</text><text x="40" y="72" text-anchor="end">0.8</text>'
      + '<text x="40" y="106" text-anchor="end">0.6</text><text x="40" y="140" text-anchor="end">0.4</text>'
      + '<text x="48" y="182">0-64</text><text x="88" y="182">65-128</text><text x="132" y="182">129-256</text><text x="176" y="182">257-512</text>'
      + '<text x="222" y="182">513-1024</text><text x="272" y="182">1025-1500</text><text x="324" y="182">&gt;1500</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="46" y1="34" x2="334" y2="34"/><line x1="46" y1="68" x2="334" y2="68"/><line x1="46" y1="102" x2="334" y2="102"/>'
      + '<line x1="46" y1="136" x2="334" y2="136"/><line x1="46" y1="158" x2="334" y2="158"/></g>'
      + '<line x1="46" y1="26" x2="46" y2="158" stroke="var(--color-border)"/>'
      + "</svg>";
    var ppsSvg = '<svg class="dvp-chart" viewBox="0 0 340 190" role="img" aria-label="每秒报文数">'
      + '<g font-size="9" fill="var(--color-on-surface-secondary)">'
      + '<text x="170" y="16" text-anchor="middle">数量</text><text x="320" y="16" text-anchor="end" fill="#3B82C4">● PPS</text>'
      + '<text transform="rotate(-90 14 100)" x="14" y="100" text-anchor="middle">每秒报文数</text>'
      + '<text x="40" y="38" text-anchor="end">12</text><text x="40" y="68" text-anchor="end">9</text>'
      + '<text x="40" y="98" text-anchor="end">6</text><text x="40" y="128" text-anchor="end">3</text><text x="44" y="158" text-anchor="end">0</text>'
      + '<text x="48" y="182">00:00</text><text x="106" y="182">04:00</text><text x="164" y="182">08:00</text><text x="222" y="182">12:00</text><text x="280" y="182">16:00</text><text x="322" y="182">20:00</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="46" y1="34" x2="334" y2="34"/><line x1="46" y1="64" x2="334" y2="64"/><line x1="46" y1="94" x2="334" y2="94"/>'
      + '<line x1="46" y1="124" x2="334" y2="124"/><line x1="46" y1="154" x2="334" y2="154"/></g>'
      + '<line x1="46" y1="26" x2="46" y2="158" stroke="var(--color-border)"/>'
      + "</svg>";
    var sessSvg = '<svg class="dvp-chart" viewBox="0 0 700 150" role="img" aria-label="进程会话数量趋势">'
      + '<g font-size="10" fill="var(--color-on-surface-secondary)">'
      + '<text x="660" y="16" fill="#3B82C4">● 会话数量</text>'
      + '<text x="20" y="32" text-anchor="end">12</text><text x="20" y="62" text-anchor="end">9</text><text x="20" y="92" text-anchor="end">6</text>'
      + '<text x="20" y="122" text-anchor="end">3</text><text x="26" y="142">0</text>'
      + '<text x="40" y="144">00:00</text><text x="152" y="144">04:00</text><text x="264" y="144">08:00</text><text x="376" y="144">12:00</text><text x="488" y="144">16:00</text><text x="600" y="144">20:00</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="34" y1="28" x2="696" y2="28"/><line x1="34" y1="58" x2="696" y2="58"/><line x1="34" y1="88" x2="696" y2="88"/>'
      + '<line x1="34" y1="118" x2="696" y2="118"/><line x1="34" y1="138" x2="696" y2="138"/></g>'
      + '<line x1="34" y1="20" x2="34" y2="138" stroke="var(--color-border)"/>'
      + "</svg>";
    var donutSvg = '<svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="var(--color-border)" stroke-width="12"/>'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="#3B82C4" stroke-width="12" stroke-dasharray="42.7 999" transform="rotate(-90 52 52)"/>'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="#34A46F" stroke-width="12" stroke-dasharray="42.7 999" stroke-dashoffset="-42.7" transform="rotate(-90 52 52)"/>'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="#7B61C4" stroke-width="12" stroke-dasharray="42.7 999" stroke-dashoffset="-85.4" transform="rotate(-90 52 52)"/>'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="#F0923B" stroke-width="12" stroke-dasharray="42.7 999" stroke-dashoffset="-128.1" transform="rotate(-90 52 52)"/>'
      + '<circle cx="52" cy="52" r="34" fill="none" stroke="#1F9D85" stroke-width="12" stroke-dasharray="42.7 999" stroke-dashoffset="-170.8" transform="rotate(-90 52 52)"/>'
      + '<text x="52" y="49" text-anchor="middle" font-size="16" font-weight="600" fill="var(--color-on-surface)">0</text>'
      + '<text x="52" y="63" text-anchor="middle" font-size="9" fill="var(--color-on-surface-secondary)">总数</text></svg>';
    var donutLegend = ["文件新增#3B82C4", "文件访问#34A46F", "文件变更#7B61C4", "核心文件变更#F0923B", "可执行文件变更#1F9D85"]
      .map(function (s) {
        var p = s.split("#");
        return '<span><i style="background:#' + p[1] + '"></i>' + p[0] + ' <span class="pct">0&nbsp;&nbsp;0%</span></span>';
      }).join("");
    var featPanel = '<div class="srv-panel" data-srv-panel="feat">'
      + featNote
      + '<div class="srv-feat-sec"><span class="cap">资产运行特征分析</span><div class="sub">ⓘ 基于 24 小时深度分析，分析资产 CPU/内存的运行负载与波动范围</div>'
      + '<div class="srv-exp-metrics" style="margin-bottom:12px">'
      + fcard("CPU 总体均值", "ⓘ", "数据不足", "采集日期: 0300-2400", "◔")
      + fcard("CPU 峰值", "ⓘ", "数据不足", "", "📈")
      + fcard("内存 稳态均值", "ⓘ", "数据不足", "采集日期: 0300-2400", "▤")
      + fcard("内存 峰值", "ⓘ", "数据不足", "", "📈")
      + "</div>"
      + '<div class="dvp-stat3" style="display:block"><div class="card"><div class="hd"><span class="tt">CPU / 内存 24 小时利用率趋势 ⓘ</span></div>' + trendSvg + "</div></div>"
      + "</div>"
      + '<div class="srv-feat-sec"><span class="cap">网络流量运行特征</span><div class="sub">ⓘ 受控资产在通信中的角色定位，流量规模以及不同的网络特征</div>'
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="srv-collapse"><span style="font-weight:600;font-size:var(--font-body-sm-size)">主动访问 ⓘ</span><span class="arrow">▲</span></div>'
      + '<div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary);margin:6px 0 10px">数据不足</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + packSvg + ppsSvg + "</div>"
      + "</div>"
      + '<div class="card" style="margin-top:12px"><div class="srv-collapse"><span style="font-weight:600;font-size:var(--font-body-sm-size)">被动访问 ⓘ</span><span class="arrow">▼</span></div>'
      + '<div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary);margin-top:6px">数据不足</div></div>'
      + "</div></div>"
      + '<div class="srv-feat-sec"><span class="cap">进程运行特征</span><div class="sub">ⓘ 通过运行计算分析，捕获进程启动、进程文件操作、进程网络访问等特征</div>'
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="hd"><span class="tt">常驻进程 ⓘ</span></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>进程名</th><th>可执行文件路径</th><th>关联用户</th><th>累计启动次数</th><th>累计存活时长</th><th>首次启动时间</th></tr></thead><tbody></tbody></table>'
      + '<div class="ap-empty-state" style="padding:36px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">数据不足</div></div>'
      + "</div></div>"
      + '<div class="dvp-stat3" style="display:block;margin-top:12px"><div class="card">'
      + '<div class="hd"><span class="tt">进程文件操作分布 ⓘ</span></div>'
      + '<div class="dvp-donut-wrap">' + donutSvg + '<div class="dvp-legend2">' + donutLegend + "</div></div>"
      + "</div>"
      + '<div class="card" style="margin-top:12px">'
      + '<div class="hd"><span class="tt">进程通信对话 ⓘ</span></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>进程名</th><th>可执行文件路径</th><th>IP+端口</th><th>时间</th></tr></thead><tbody></tbody></table>'
      + '<div class="ap-empty-state" style="padding:36px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">数据不足</div></div>'
      + "</div>"
      + '<div class="card" style="margin-top:12px">'
      + '<div class="hd"><span class="tt">进程会话数量趋势 ⓘ</span></div>' + sessSvg
      + "</div>"
      + '<div class="dvp-stat3" style="margin-top:12px">'
      + '<div class="card"><div class="hd"><span class="tt">进程访问端口分布 ⓘ</span></div><div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary)">◌ 数据不足</div></div>'
      + '<div class="card"><div class="hd"><span class="tt">进程系统调用 系统syscall TOP10 ⓘ</span></div><div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary)">◌ 数据不足</div></div>'
      + "</div></div></div>"
      + '<div class="srv-feat-sec"><span class="cap">网络监听运行特征</span><div class="sub">ⓘ 针对资产端口扫描、监测端口异常变化、端口通信行为，识别异常开放与端口通信风险</div>'
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="hd"><span class="tt">端口监听 ⓘ</span></div><div class="date" style="font-size:12px;color:var(--color-on-surface-secondary);margin-bottom:8px">2026/10/01-2026/11/01</div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>端口号</th><th>服务</th><th>进程/服务</th><th>协议</th></tr></thead><tbody></tbody></table>'
      + '<div class="ap-empty-state" style="padding:36px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">数据不足</div></div>'
      + "</div>"
      + '<div class="dvp-stat3" style="margin-top:12px">'
      + '<div class="card"><div class="hd"><span class="tt">新增监听端口 ⓘ</span><span class="ic" style="color:var(--color-on-surface-secondary)">⊞</span></div><div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary)">数据不足</div><div class="date" style="font-size:12px;color:var(--color-on-surface-secondary);margin-top:4px">对比上一周期 2026/10/01-2026/11/01</div></div>'
      + '<div class="card"><div class="hd"><span class="tt">关闭监听端口 ⓘ</span><span class="ic" style="color:var(--color-on-surface-secondary)">⊟</span></div><div style="font-size:var(--font-body-sm-size);color:var(--color-on-surface-secondary)">数据不足</div><div class="date" style="font-size:12px;color:var(--color-on-surface-secondary);margin-top:4px">对比上一周期 2026/10/01-2026/11/01</div></div>'
      + "</div></div></div></div>";

    /* --- 脆弱性分析（评分 + 资产核查 + 评估明细 + 详细维度雷达 + 评估历史） --- */
    var evRow = function (i, dim, risk, ana, pass) {
      return '<tr><td class="num">' + i + "</td><td>" + dim + "</td><td>" + risk + "</td><td>必检项</td><td>" + ana + '</td><td class="tag"><span class="' + (pass ? "ok" : "") + '">' + (pass ? "合格" : "不合格") + "</span></td></tr>";
    };
    var checkCard = function (t) {
      return '<div class="cc"><div class="t">' + t + '</div><div class="kv">核查结果：-<br>核查时间：-</div>'
        + '<div class="btns"><button type="button" class="dvp-btn primary">◷ 开始核查</button><button type="button" class="dvp-btn primary">🗎 核查结果</button></div></div>';
    };
    var radarSvg = '<svg width="230" height="222" viewBox="0 0 230 222" role="img" aria-label="详细维度">'
      + '<g stroke="var(--color-border)" fill="none">'
      + '<polygon points="115,35 175.6,70 175.6,140 115,175 54.4,140 54.4,70"/>'
      + '<polygon points="115,58.3 155.4,81.7 155.4,128.3 115,151.7 74.6,128.3 74.6,81.7"/>'
      + '<polygon points="115,81.7 135.2,93.4 135.2,116.7 115,128.3 94.8,116.7 94.8,93.4"/>'
      + '<line x1="115" y1="105" x2="115" y2="35"/><line x1="115" y1="105" x2="175.6" y2="70"/><line x1="115" y1="105" x2="175.6" y2="140"/>'
      + '<line x1="115" y1="105" x2="115" y2="175"/><line x1="115" y1="105" x2="54.4" y2="140"/><line x1="115" y1="105" x2="54.4" y2="70"/></g>'
      + '<polygon points="115,105 175.6,70 139.2,91 115,175 54.4,140 54.4,70" fill="rgba(19,138,114,0.22)" stroke="#138A72"/>'
      + '<g fill="#138A72"><circle cx="175.6" cy="70" r="2.5"/><circle cx="139.2" cy="91" r="2.5"/><circle cx="115" cy="175" r="2.5"/>'
      + '<circle cx="54.4" cy="140" r="2.5"/><circle cx="54.4" cy="70" r="2.5"/><circle cx="115" cy="105" r="2.5"/></g>'
      + '<g font-size="11" fill="var(--color-on-surface)" text-anchor="middle">'
      + '<text x="115" y="14">系统配置合规</text><text x="115" y="30" font-size="14" font-weight="600">0</text><text x="115" y="48" font-size="10" fill="var(--color-on-surface-secondary)">权重0%</text>'
      + '<text x="115" y="192">自主可控</text><text x="115" y="207" font-size="14" font-weight="600">100</text><text x="115" y="220" font-size="10" fill="var(--color-on-surface-secondary)">权重100%</text>'
      + '<text x="180" y="62" text-anchor="start">运行情况</text><text x="180" y="78" text-anchor="start" font-size="14" font-weight="600">100</text><text x="180" y="91" text-anchor="start" font-size="10" fill="var(--color-on-surface-secondary)">权重100%</text>'
      + '<text x="180" y="136" text-anchor="start">安全防护</text><text x="180" y="152" text-anchor="start" font-size="14" font-weight="600">40</text><text x="180" y="165" text-anchor="start" font-size="10" fill="var(--color-on-surface-secondary)">权重40%</text>'
      + '<text x="50" y="62" text-anchor="end">策略核查结果</text><text x="50" y="78" text-anchor="end" font-size="14" font-weight="600">100</text><text x="50" y="91" text-anchor="end" font-size="10" fill="var(--color-on-surface-secondary)">权重100%</text>'
      + '<text x="50" y="136" text-anchor="end">漏洞风险</text><text x="50" y="152" text-anchor="end" font-size="14" font-weight="600">100</text><text x="50" y="165" text-anchor="end" font-size="10" fill="var(--color-on-surface-secondary)">权重100%</text></g>'
      + "</svg>";
    var histSvg = '<svg class="dvp-chart" viewBox="0 0 230 150" role="img" aria-label="评估历史">'
      + '<g font-size="9" fill="var(--color-on-surface-secondary)">'
      + '<text x="24" y="22" text-anchor="end">100</text><text x="24" y="44" text-anchor="end">80</text><text x="24" y="66" text-anchor="end">60</text>'
      + '<text x="24" y="88" text-anchor="end">40</text><text x="24" y="110" text-anchor="end">20</text><text x="28" y="132">0</text>'
      + '<text x="36" y="144">11/10</text><text x="61" y="144">11/11</text><text x="86" y="144">11/12</text><text x="111" y="144">11/13</text>'
      + '<text x="136" y="144">11/14</text><text x="161" y="144">11/15</text><text x="186" y="144">11/16</text><text x="209" y="144">11/17</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="30" y1="18" x2="224" y2="18"/><line x1="30" y1="40" x2="224" y2="40"/><line x1="30" y1="62" x2="224" y2="62"/>'
      + '<line x1="30" y1="84" x2="224" y2="84"/><line x1="30" y1="106" x2="224" y2="106"/><line x1="30" y1="128" x2="224" y2="128"/></g>'
      + '<polyline fill="none" stroke="#3B82C4" stroke-width="1.6" points="113,106 138,106 163,106 188,106"/>'
      + '<g fill="#3B82C4"><circle cx="113" cy="106" r="3"/><circle cx="138" cy="106" r="3"/><circle cx="163" cy="106" r="3"/><circle cx="188" cy="106" r="3"/></g>'
      + "</svg>";
    var vulPanel = '<div class="srv-panel" data-srv-panel="vul"><div class="srv-vul-wrap">'
      + sideCard(false)
      + '<div class="srv-vul-main">'
      + '<div class="dvp-stat3" style="display:block;margin-bottom:12px"><div class="card">'
      + '<div class="hd"><span class="tt">安全评分</span></div>'
      + '<div style="text-align:center;padding:4px 0 8px">' + vulGaugeSvg
      + '<div style="font-size:20px;font-weight:600;line-height:1.1;margin-top:-58px;margin-bottom:34px">' + score + "</div>"
      + '<div style="font-size:12px;color:var(--color-on-surface-secondary);margin-bottom:10px">安全评分</div>'
      + '<button type="button" class="dvp-btn primary" style="min-width:96px">一键评估</button></div>'
      + '<div class="dvp-gauge-note"><strong>资产存在安全风险，请及时进行优化</strong><br><span style="font-size:12px;color:var(--color-on-surface-secondary)">评估时间：2026-11-16 17:45:43</span></div>'
      + "</div></div>"
      + '<div class="dvp-stat3" style="display:block;margin-bottom:12px"><div class="card">'
      + '<div class="hd"><span class="tt">资产核查</span></div>'
      + '<div class="srv-check-grid">' + checkCard("安全核查") + checkCard("漏洞扫描") + checkCard("策略核查") + checkCard("外联检测") + "</div>"
      + "</div></div>"
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="hd"><span class="tt">评估明细</span></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>评估维度</th><th>风险项</th><th>评估要求</th><th>安全风险分析</th><th>评估结果</th></tr></thead><tbody>'
      + evRow(1, "系统配置合规", "系统配置不合规", "发现26项不合规配置", false)
      + evRow(2, "策略核查结果", "存在不合规策略", "未发现不合规策略", true)
      + evRow(3, "漏洞风险", "存在安全漏洞", "未发现安全风险漏洞", true)
      + evRow(4, "自主可控", "非国产化设备", "设备为国产化设备", true)
      + evRow(5, "安全防护", "未部署 agent（2.0）", "未部署agent", false)
      + evRow(6, "安全防护", "未部署可信 / 恶意检测", "部署可信验证系统/恶意代码检测系统", true)
      + evRow(7, "运行情况", "设备发生离线", "设备当前处于在线状态", true)
      + evRow(8, "运行情况", "设备发生异常", "设备当前处于正常运行状态", true)
      + "</tbody></table>"
      + "</div></div>"
      + "</div>"
      + '<div class="srv-vul-right">'
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="hd"><span class="tt">详细维度</span></div><div style="text-align:center">' + radarSvg + "</div>"
      + "</div>"
      + '<div class="card" style="margin-top:12px">'
      + '<div class="hd"><span class="tt">评估历史</span><div class="srv-seg"><button type="button" class="active">近一周</button><button type="button">近一月</button><button type="button">自定义</button></div></div>'
      + '<div class="date" style="font-size:12px;color:var(--color-on-surface-secondary);margin-bottom:8px">2026/11/10-2026/11/16</div>'
      + histSvg
      + "</div></div>"
      + "</div></div>"
      + "</div>";

    /* --- 暴露面（4 指标卡 + 4 子 tab 明细 + 右侧网络可达） --- */
    var expMetric = function (t, v, red, d) {
      return '<div class="em"><div class="t">' + t + '</div><div class="v">' + v + (red ? "<small>" + red + "</small>" : "") + '</div><div class="d">' + d + "</div></div>";
    };
    var expTabBtn = function (k, label, n, active) {
      return '<button type="button"' + (active ? ' class="active"' : "") + ' data-exp="' + k + '">' + label + "（" + n + "）</button>";
    };
    var expView = function (k, heads, rows, total) {
      return '<div class="exp-view" data-exp-view="' + k + '"' + (k === "port" ? "" : " hidden") + ">"
        + '<table class="dvp-table"><thead><tr>' + heads + "</tr></thead><tbody>" + rows + "</tbody></table>"
        + '<div class="dvp-pg">总共 ' + total + ' 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
        + "</div>";
    };
    var portRows = [ "33|TCP|10.200.22.14/24|1024-65535|开放端口，存在高危端口", "80|TCP|0.0.0.0/0|1024-65535|Web 服务端口", "443|TCP|10.200.22.14/24|443|HTTPS 服务", "22|TCP|192.168.1.0/24|22|SSH 远程登录" ]
      .map(function (r, i) {
        var p = r.split("|");
        return '<tr><td class="num">' + (i + 1) + "</td><td>" + p[0] + "</td><td>10.200.22.14</td><td>" + p[1] + "</td><td>" + p[2] + "</td><td>" + p[3] + "</td><td>" + p[4] + "</td></tr>";
      }).join("");
    var userRows = [ "root|SSH|管理员|是", "admin|RDP|普通用户|是", "guest|本地|匿名用户|否", "operator|SSH|普通用户|否" ]
      .map(function (r, i) {
        var p = r.split("|");
        return '<tr><td class="num">' + (i + 1) + "</td><td>" + p[0] + "</td><td>" + p[1] + "</td><td>" + p[2] + "</td><td>" + p[3] + "</td></tr>";
      }).join("");
    var devRows = [ "USB0|USB|启用|未封堵", "USB1|USB|启用|已封堵", "ETH1|网口|禁用|已封堵", "COM1|串口|启用|未封堵" ]
      .map(function (r, i) {
        var p = r.split("|");
        return '<tr><td class="num">' + (i + 1) + "</td><td>" + p[0] + "</td><td>" + p[1] + "</td><td>" + p[2] + "</td><td>" + p[3] + "</td></tr>";
      }).join("");
    var netExpRows = [ "192.168.100.23|00:1A:2B:3C:4D:5E|内网|生产区", "10.200.22.14|AA:BB:CC:DD:EE:FF|专网|管控区" ]
      .map(function (r, i) {
        var p = r.split("|");
        return '<tr><td class="num">' + (i + 1) + "</td><td>" + p[0] + "</td><td>" + p[1] + "</td><td>" + p[2] + "</td><td>" + p[3] + "</td></tr>";
      }).join("");
    var facePanel = '<div class="srv-panel" data-srv-panel="face"><div class="srv-vul-wrap">'
      + sideCard(true)
      + '<div class="srv-vul-main">'
      + '<div class="srv-exp-metrics">'
      + expMetric("服务端口", "10000", "/2高危 2全开放", "存在高危端口开放、全开放端口")
      + expMetric("远程用户", "10000", "/2可远程 2匿名", "远程匿名登录用户")
      + expMetric("外设接口", "100", "/200启用 2未封堵", "命中外设接口启用未封堵规则")
      + expMetric("网络暴露面", "100000", "", "正常无互联网暴露")
      + "</div>"
      + '<div class="dvp-subtabs exp-subtabs">'
      + expTabBtn("port", "🌩 服务端口", 4, true) + expTabBtn("user", "👤 远程用户", 4) + expTabBtn("dev", "🔌 外设接入", 4) + expTabBtn("net", "🌐 网络暴露面", 2)
      + "</div>"
      + expView("port", '<th class="num">序号</th><th>端口号</th><th>IP地址</th><th>协议</th><th>对端IP/掩码</th><th>对端端口</th><th>描述</th>', portRows, 4)
      + expView("user", '<th class="num">序号</th><th>用户名</th><th>登录方式</th><th>用户类型</th><th>最近检测登录</th>', userRows, 4)
      + expView("dev", '<th class="num">序号</th><th>端口名</th><th>类型</th><th>启用状态</th><th>封堵状态</th>', devRows, 4)
      + expView("net", '<th class="num">序号</th><th>IP</th><th>MAC地址</th><th>网络类型</th><th>安全区</th>', netExpRows, 2)
      + "</div>"
      + '<div class="srv-vul-right">'
      + '<div class="dvp-stat3" style="display:block"><div class="card">'
      + '<div class="hd"><span class="tt">网络可达</span></div>'
      + '<div class="srv-reach"><div class="rt"><span>区内网络可达</span><span class="n">0</span></div>'
      + '<div class="ap-empty-state" style="padding:26px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">暂无数据</div></div></div>'
      + '<div class="srv-reach"><div class="rt"><span>区外网络可达</span><span class="n">0</span></div>'
      + '<div class="ap-empty-state" style="padding:26px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">暂无数据</div></div></div>'
      + "</div></div>"
      + "</div></div>"
      + "</div>";

    return '<div class="srv-profile">'
      + '<div class="srv-tabbar" id="srv-tabbar" role="tablist">' + tabsHtml + "</div>"
      + '<div class="srv-panels">'
      /* 概览：左（资产信息 / 运行状态 / 资源运行 / 资产行为）+ 中（网络空间地图 / 安全告警）+ 右（脆弱性评估 / 暴露面 / 资产管控） */
      + '<div class="srv-panel active" data-srv-panel="ov"><div class="srv-grid">'
      + '<div class="srv-col">'
      + '<div class="srv-card"><div class="srv-card-title">资产信息</div>'
      + '<div class="srv-kv"><span class="k">资产 IP</span><span class="v">' + svip + "</span></div>"
      + '<div class="srv-kv"><span class="k">设备名称</span><span class="v" title="' + nm + '">' + nm + "</span></div>"
      + '<div class="srv-kv"><span class="k">资产类型</span><span class="v">' + escapeHtml(row.type || "服务器") + "</span></div>"
      + '<div class="srv-kv"><span class="k">系统版本</span><span class="v">-</span></div>'
      + '<div class="srv-kv"><span class="k">系统架构</span><span class="v">-</span></div>'
      + "</div>"
      + '<div class="srv-card"><div class="srv-card-title">运行状态</div><div class="srv-stats">'
      + '<div class="srv-stat"><div class="num">100.00%</div><div class="lbl">设备在线率</div></div>'
      + '<div class="srv-stat"><div class="num">120 min</div><div class="lbl">离线时长</div></div>'
      + '<div class="srv-stat"><div class="num">130 min</div><div class="lbl">在线时长</div></div>'
      + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资源运行</div>' + meters + "</div>"
      + '<div class="srv-card"><div class="srv-card-title">资产行为</div>'
      + '<div class="srv-behavior">'
      + '<div class="item"><div class="n">0</div><div class="l">空间行为</div><div class="d">日环比 0%<br>周环比 0%</div></div>'
      + '<div class="item"><div class="n">0</div><div class="l">可疑行为</div><div class="d">日环比 0%<br>周环比 0%</div></div>'
      + '<div class="item"><div class="n">0</div><div class="l">越线行为</div><div class="d">日环比 0%<br>周环比 0%</div></div>'
      + "</div>"
      + '<svg viewBox="0 0 280 56" width="100%" height="56" aria-hidden="true">'
      + '<polyline points="0,52 40,52 80,52 120,52 160,52 200,52 240,52 280,52" fill="none" stroke="#1F9D85" stroke-width="1.5"/>'
      + '<polyline points="0,52 40,51 80,52 120,51 160,52 200,52 240,51 280,52" fill="none" stroke="#3B82C4" stroke-width="1.5"/>'
      + '<polyline points="0,52 40,52 80,51 120,52 160,51 200,52 240,52 280,52" fill="none" stroke="#D98B1C" stroke-width="1.5"/>'
      + "</svg>"
      + '<div class="srv-legend"><span><i style="background:#1F9D85"></i>今日趋势</span><span><i style="background:#3B82C4"></i>昨日趋势</span><span><i style="background:#D98B1C"></i>历史趋势</span></div>'
      + "</div>"
      + "</div>"
      + '<div class="srv-col">'
      + '<div class="srv-card" style="flex:1;display:flex;flex-direction:column"><div class="srv-card-title">网络空间地图</div>'
      + '<div class="srv-map">暂无拓扑数据</div>'
      + "</div>"
      + '<div class="srv-card"><div class="srv-alm-head"><div class="srv-card-title" style="margin-bottom:0">安全告警</div>'
      + '<div class="srv-seg"><button type="button" class="active">近一周</button><button type="button">近一月</button><button type="button">自定义</button></div></div>'
      + '<div class="srv-alm-total"><div class="box"><div class="n">0</div><div class="l">告警总数</div></div></div>'
      + '<div class="srv-alm-status">'
      + '<div class="box"><div class="n">0</div><div class="l">未确认</div></div>'
      + '<div class="box"><div class="n">0</div><div class="l">处置中</div></div>'
      + '<div class="box"><div class="n">0</div><div class="l">处置完成</div></div>'
      + "</div>"
      + '<div class="srv-alm-empty">暂无数据</div>'
      + "</div>"
      + "</div>"
      + '<div class="srv-col">'
      + '<div class="srv-card"><div class="srv-card-title">脆弱性评估</div>'
      + '<div class="srv-gauge-wrap">'
      + '<div class="srv-gauge">' + ovGaugeSvg
      + '<div class="g-score">' + score + "分</div>"
      + "</div>"
      + '<div class="srv-gauge-note"><strong>安全评分</strong><br>资产存在安全风险，请及时进行优化</div>'
      + "</div>"
      + '<div class="srv-badges">' + badgeHtml + "</div>"
      + "</div>"
      + '<div class="srv-card"><div class="srv-card-title">暴露面</div><div class="srv-face">' + faceItems + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资产管控</div><div class="srv-mini">' + miniItems + "</div></div>"
      + "</div>"
      + "</div></div>"
      + modelPanel
      + connPanel
      + emptyPanel("act")
      + emptyPanel("alm")
      + featPanel
      + vulPanel
      + facePanel
      + "</div>"
      + "</div>";
  }

  /* ---------- 网络安全监测装置资产画像（6 tab：概览/资产模型/连接模型/资产行为/安全告警/资产管控，按参考截图） ---------- */
  var DVP_TAB_LABELS = { ov: "概览", model: "资产模型", conn: "连接模型", act: "资产行为", alm: "安全告警", ctl: "资产管控" };

  function buildDeviceProfile(row) {
    var nm = escapeHtml(row.name || row.id || "—");
    var ip = escapeHtml(row.ip || "—");

    /* 概览/各 tab 演示口径固定对齐参考截图（华中二区装置），身份字段（IP/名称）取当前行 */
    var tabsHtml = Object.keys(DVP_TAB_LABELS).map(function (k) {
      return '<button class="srv-tab' + (k === "ov" ? " active" : "") + '" type="button" role="tab" aria-selected="' + (k === "ov") + '" data-srv-tab="' + k + '">' + DVP_TAB_LABELS[k] + "</button>";
    }).join("");

    /* --- 概览：左栏 --- */
    var slider = function (label, pct) {
      return '<div class="dvp-slider"><span class="name">' + label + '</span>'
        + '<span class="track"><i style="width:' + pct + '%"></i><b style="left:' + pct + '%"></b></span>'
        + '<span class="val">' + pct + "%</span></div>";
    };
    var leftCol = '<div class="srv-col">'
      + '<div class="srv-card">'
      + '<div class="dvp-devcard">'
      + '<div class="icon"><div class="cube">🖳</div><div class="st"><i></i>在线</div></div>'
      + '<div class="kv">'
      + '<div class="srv-kv"><span class="k">资产IP:</span><span class="v">' + ip + "</span></div>"
      + '<div class="srv-kv"><span class="k">设备名称:</span><span class="v" title="' + nm + '">' + nm + "</span></div>"
      + '<div class="srv-kv"><span class="k">资产类型:</span><span class="v">网络安全监测装置</span></div>'
      + '<div class="srv-kv"><span class="k">系统版本:</span><span class="v">KylinSec OS 3</span></div>'
      + '<div class="srv-kv"><span class="k">系统架构:</span><span class="v">ARM</span></div>'
      + "</div></div>"
      + '<div style="margin-top:14px">'
      + slider("CPU运行情况", 34.92) + slider("内存运行情况", 14.57) + slider("磁盘运行情况", 20.56)
      + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资产行为</div>'
      + '<div class="dvp-behavior">'
      + '<div class="item"><div class="l">空间行为</div><div class="n">224115</div><div class="d">日环比 76.37%<br>周环比 81.77%</div></div>'
      + '<div class="item"><div class="l">可疑行为</div><div class="n">0</div><div class="d">日环比 0%<br>周环比 100%</div></div>'
      + '<div class="item"><div class="l">越轨行为</div><div class="n">0</div><div class="d">日环比 0%<br>周环比 100%</div></div>'
      + "</div>"
      + '<svg class="dvp-chart" viewBox="0 0 560 190" role="img" aria-label="资产行为趋势">'
      + '<g font-size="10" fill="var(--color-on-surface-secondary)">'
      + '<text x="2" y="24">35,000</text><text x="2" y="56">30,000</text><text x="2" y="88">25,000</text><text x="2" y="120">20,000</text><text x="2" y="152">15,000</text><text x="2" y="180">10,000</text>'
      + '<text x="46" y="188">00:00:00</text><text x="140" y="188">04:00:00</text><text x="234" y="188">08:00:00</text><text x="328" y="188">12:00:00</text><text x="422" y="188">16:00:00</text><text x="516" y="188">20:00:00</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="36" y1="20" x2="556" y2="20"/><line x1="36" y1="52" x2="556" y2="52"/><line x1="36" y1="84" x2="556" y2="84"/><line x1="36" y1="116" x2="556" y2="116"/><line x1="36" y1="148" x2="556" y2="148"/><line x1="36" y1="180" x2="556" y2="180"/></g>'
      + '<line x1="36" y1="14" x2="36" y2="180" stroke="var(--color-border)"/>'
      + '<polyline fill="none" stroke="#34A46F" stroke-width="1.4" points="36,150 55,138 70,158 90,122 110,162 130,155 150,166 175,160 200,168 230,163 260,170 290,166 320,172 350,167 380,173 410,169 440,174 470,170 500,175 530,171 556,174"/>'
      + '<polyline fill="none" stroke="#3B82C4" stroke-width="1.4" points="36,152 55,142 70,156 90,130 110,160 130,150 150,163 175,158 200,166 230,160 260,169 290,163 320,169 350,164 380,170 410,166 440,172 470,167 500,173 530,168 556,172"/>'
      + '<polyline fill="none" stroke="#F0923B" stroke-width="1.4" points="36,120 50,92 60,138 75,62 90,148 105,102 120,158 140,155 160,164 185,158 210,167 240,160 270,169 300,162 330,170 360,165 390,171 420,167 450,173 480,169 510,174 540,170 556,172"/>'
      + "</svg>"
      + '<div class="srv-legend"><span><i style="background:#34A46F"></i>今日趋势</span><span><i style="background:#3B82C4"></i>昨日趋势</span><span><i style="background:#F0923B"></i>历史趋势</span></div>'
      + "</div>"
      + "</div>";

    /* --- 概览：中栏（网络空间图 + 告警统计） --- */
    var topoNode = function (x, y, w, label1, label2, hl) {
      var g = '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="30" rx="4" fill="rgba(0,105,92,0.10)" stroke="' + (hl ? "#D98B1C" : "var(--color-primary)") + '" stroke-width="' + (hl ? 1.5 : 1) + '"/>'
        + '<circle cx="' + (x + 15) + '" cy="' + (y + 15) + '" r="6" fill="' + (hl ? "var(--color-warning)" : "var(--color-success)") + '"/>'
        + '<text x="' + (x + 26) + '" y="' + (y + 19) + '" font-size="10" fill="var(--color-on-surface)">' + label1 + "</text>";
      if (label2) g += '<text x="' + x + '" y="' + (y + 44) + '" font-size="10" fill="var(--color-on-surface-secondary)">' + label2 + "</text>";
      return g + "</g>";
    };
    var topoSvg = '<svg class="dvp-chart" viewBox="0 0 620 300" style="flex:1;min-height:260px" role="img" aria-label="网络空间图">'
      + '<g stroke="var(--color-primary)" stroke-width="1.2" fill="none" opacity="0.75">'
      + '<line x1="310" y1="150" x2="250" y2="46"/><line x1="310" y1="150" x2="560" y2="46"/>'
      + '<line x1="310" y1="150" x2="96" y2="196"/><line x1="310" y1="150" x2="250" y2="222"/>'
      + '<line x1="250" y1="222" x2="470" y2="222"/><line x1="310" y1="150" x2="470" y2="222"/>'
      + '<line x1="560" y1="46" x2="560" y2="96"/><line x1="470" y1="222" x2="470" y2="258"/></g>'
      + '<rect x="466" y="96" width="140" height="70" rx="4" fill="none" stroke="var(--color-border)" stroke-dasharray="4 3"/>'
      + '<rect x="466" y="258" width="140" height="38" rx="4" fill="none" stroke="var(--color-border)" stroke-dasharray="4 3"/>'
      + '<circle cx="310" cy="150" r="18" fill="none" stroke="#D98B1C" stroke-width="1.5"/>'
      + topoNode(220, 30, 110, "…机_二区交换机2", "", false)
      + topoNode(506, 40, 108, "…站_工作站1 13", "", false)
      + topoNode(506, 122, 108, "…站_工作站1 14", "", false)
      + topoNode(280, 132, 134, "…安全监测_华中二区装置", "", true)
      + topoNode(48, 180, 100, "…机_交换机-21", "", false)
      + topoNode(210, 208, 100, "…40.60.", "12.254", false)
      + topoNode(440, 244, 108, "…中分部_服务器-库190", "", false)
      + "</svg>";
    var midCol = '<div class="srv-col">'
      + '<div class="srv-card" style="flex:1;display:flex;flex-direction:column"><div class="srv-card-title">网络空间图</div>' + topoSvg + "</div>"
      + '<div class="srv-card"><div class="srv-card-title">安全告警</div><div class="srv-alm-empty">暂无安全告警</div></div></div>';

    var gaugeSvg = '<svg width="150" height="86" viewBox="0 0 150 86" aria-hidden="true">'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#3B82C4" stroke-width="9" stroke-linecap="round" stroke-dasharray="35 100" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#34A46F" stroke-width="9" stroke-dasharray="20 100" stroke-dashoffset="-35" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#E7C93C" stroke-width="9" stroke-dasharray="20 100" stroke-dashoffset="-55" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#F0923B" stroke-width="9" stroke-dasharray="25 100" stroke-dashoffset="-75" transform="rotate(180 75 78)"/>'
      + '<line x1="75" y1="78" x2="56" y2="62" stroke="var(--color-on-surface-secondary)" stroke-width="1.5"/>'
      + '<circle cx="75" cy="78" r="3" fill="var(--color-on-surface-secondary)"/>'
      + "</svg>";
    var vulnCube = function (n) {
      return '<div class="cell"><div class="cube">▦</div><div class="n">' + n + '</div><div class="v">-</div></div>';
    };
    var rightCol = '<div class="srv-col">'
      + '<div class="srv-card"><div class="srv-card-title">脆弱性评估</div>'
      + '<div style="text-align:center"><span style="position:relative;display:inline-block">' + gaugeSvg
      + '<span style="position:absolute;left:0;right:0;top:34px;font-size:20px;font-weight:600;line-height:1">0</span></span>'
      + '<div style="font-size:12px;color:var(--color-on-surface-secondary);margin:4px 0 8px">安全评分</div></div>'
      + '<div class="dvp-gauge-note">-</div>'
      + '<div class="dvp-cubes">'
      + vulnCube("漏洞风险") + vulnCube("系统配置合规") + vulnCube("安全防护")
      + vulnCube("策略核查结果") + vulnCube("运行情况") + vulnCube("自主可控")
      + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">暴露面</div>'
      + '<div class="dvp-face"><div class="grid">'
      + '<div class="item"><span class="ic">⇥</span>外设接口<span class="n">24</span></div>'
      + '<div class="cube">◆<div class="t">高危暴露面 3</div></div>'
      + '<div class="item"><span class="ic">▤</span>服务端口<span class="n">22</span></div>'
      + '<div class="item"><span class="ic">☷</span>远程登录用户<span class="n">56</span></div>'
      + '<div class="item"><span class="ic">◈</span>网络层<span class="n">3</span></div>'
      + "</div></div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资产管控</div>'
      + '<div class="dvp-ctl-grid">'
      + '<div class="card"><div class="t">应用: 监测装置</div><div class="d">厂商: -</div><div class="link">高性能监测装置</div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + "</div></div>"
      + "</div>";

    /* --- 资产模型 --- */
    var treeKv = function (k, v, extra) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v" title="' + v + '">' + v + (extra || "") + "</span></div>";
    };
    var treeGrp = function (tt, rows) {
      return '<div class="grp"><div class="hd">' + tt + '</div><div class="bd">' + rows + "</div></div>";
    };
    var tree = '<div class="dvp-tree">'
      + treeGrp("资产基础信息",
        treeKv("IP", ip) + treeKv("设备全称", nm) + treeKv("资产类型", "网络安全监测")
        + treeKv("在线状态", "在线", '<span class="dot"></span>') + treeKv("资产总体状态", "正常", '<span class="dot"></span>')
        + '<div class="kv"><span class="k">资产节点:</span><span class="v">1个资产节点</span><span class="lk">查看</span></div>')
      + treeGrp("管理信息",
        treeKv("资产周期", "华中二区装置") + treeKv("资产厂商", "awef") + treeKv("资产型号", "awef")
        + treeKv("投运状态", "在运", '<span class="dot"></span>') + treeKv("是否关基设备", "非关基") + treeKv("网络类型", "局域网")
        + treeKv("安全区", "II区") + treeKv("所属调度机构", "华中分部") + treeKv("所属区域", "华中主站") + treeKv("数据来源名称", "未知来源0"))
      + treeGrp("硬件信息",
        treeKv("硬件标识", "00") + treeKv("品牌", "phyllum") + treeKv("型号", "S5000C") + treeKv("版本", "Not Set") + treeKv("硬件序列号", "Not Set")
        + '<div class="kv"><span class="k">CPU:</span><span class="v">1颗CPU_总利用率34.92</span><span class="lk">查看</span></div>'
        + '<div class="kv"><span class="k">内存:</span><span class="v">4个内存_总利用率14.57</span><span class="lk">查看</span></div>'
        + '<div class="kv"><span class="k">磁盘:</span><span class="v">1块磁盘_总利用率20.56</span><span class="lk">查看</span></div>')
      + treeGrp("软件信息",
        treeKv("软件标识", "00") + treeKv("操作系统品牌", "KylinSec OS") + treeKv("操作系统型号", "3") + treeKv("操作系统版本", "KylinSec OS 3")
        + treeKv("内核信息", "4.19.90-2408.1.0.0288.kb30.ky3_5.aarch64") + treeKv("内核路径", "/lib/modules/4.19.90-2408.1.0.0288.kb30.ky3_5.aarch64/kernel")
        + treeKv("内核参数", "1-4-1-7") + treeKv("主机名", "PSNTA") + treeKv("系统启动时间", "2026-11-15 14:27:27") + treeKv("启动项数", "3")
        + treeKv("时区", "Asia/Shanghai") + treeKv("环境变量", "CAPSERV_LIB=S(PSNTA)/lib HISTCONTROL=ignorerups HISTFILE=/v...")
        + treeKv("环境变量哈希值", "c6c8874f413a437dede5bbfd7f8157aaacbfa2b9a2b19") + treeKv("超级用户启用", "是") + treeKv("USB存储功能启用", "否")
        + treeKv("强制访问控制启用", "否") + treeKv("本地域名", "127.0.0.1 localhost localhost.domain")
        + treeKv("系统最大线程数", "1019463") + treeKv("系统最大进程数", "65536") + treeKv("系统最大句柄数", "6535600")
        + treeKv("对时方式", "1") + treeKv("系统15分钟负载", "12.73") + treeKv("系统5分钟负载", "12.74") + treeKv("系统1分钟负载", "12.71")
        + treeKv("进程数", "25260116") + treeKv("僵尸进程数", "3") + treeKv("不可中断进程数", "1") + treeKv("线程数", "1256")
        + treeKv("系统已使用句柄数", "7552") + treeKv("已使用内存", "18731") + treeKv("空闲内存", "108836") + treeKv("共享内存", "48")
        + treeKv("内存缓存", "34856") + treeKv("可用内存", "109815") + treeKv("已使用交换区", "1695") + treeKv("空闲交换区", "2400")
        + treeKv("交换分区每秒换入", "0") + treeKv("交换分区每秒换出", "0") + treeKv("打开的文件描述符数量", "0")
        + treeKv("运行状态表数据更新时间", "14:22:52") + treeKv("系统负载异常", "1") + treeKv("其他软件异常", "2"))
      + treeGrp("网络信息",
        treeKv("网络标识", "00")
        + '<div class="kv"><span class="k">网络接口:</span><span class="v">22个网络接口</span><span class="lk">查看</span></div>'
        + '<div class="kv"><span class="k">网络路由:</span><span class="v">7个网络路由</span><span class="lk">查看</span></div>'
        + '<div class="kv"><span class="k">地址学习表:</span><span class="v">18个地址学习表</span><span class="lk">查看</span></div>')
      + treeGrp("应用信息",
        '<div class="kv"><span class="k">应用:</span><span class="v">1个应用</span><span class="lk">查看</span></div>')
      + "</div>";
    var gkv = function (k, v, extra, wrap) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v' + (wrap ? " wrap" : "") + '" title="' + v + '">' + v + (extra || "") + "</span></div>";
    };
    var gDot = '<span class="dot"></span>';
    var gLook = '<span class="lk">查看</span>';
    var secGrid = function (tt, sub, rows) {
      return '<div class="dvp-sec"><div class="hd"><span class="tt">' + tt + "</span>" + (sub ? '<span class="sub">' + sub + "</span>" : "") + '<span class="sp"></span>' + (tt === "管理信息" ? '<span class="ed">✎</span>' : "") + '</div><div class="grid">' + rows + "</div></div>";
    };
    var modelHtml = '<div class="dvp-model-wrap">' + tree
      + '<div class="dvp-panels">'
      + secGrid("资产基础信息", "",
        gkv("IP", ip) + gkv("设备全称", nm, "", true) + gkv("资产类型", "网络安全监测") + gkv("在线状态", "在线", gDot)
        + gkv("资产总体状态", "正常", gDot) + gkv("资产节点", "1个资产节点", gLook) + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("管理信息", "查看更多信息",
        gkv("资产周期", "华中二区装置") + gkv("资产厂商", "awef") + gkv("资产型号", "awef") + gkv("投运状态", "在运", gDot)
        + gkv("是否关基设备", "非关基") + gkv("网络类型", "局域网") + gkv("安全区", "II区") + gkv("所属调度机构", "华中分部")
        + gkv("所属区域", "华中主站") + gkv("数据来源名称", "未知来源0") + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("硬件信息", "",
        gkv("硬件标识", "00") + gkv("品牌", "phyllum") + gkv("型号", "S5000C") + gkv("版本", "Not Set")
        + gkv("硬件序列号", "Not Set") + gkv("CPU", "1颗CPU 总利用率34.92", gLook) + gkv("内存", "4个内存 总利用率14.57", gLook) + gkv("磁盘", "1块磁盘 总利用率20.56", gLook))
      + secGrid("软件信息", "",
        gkv("软件标识", "00") + gkv("操作系统品牌", "KylinSec OS") + gkv("操作系统型号", "3") + gkv("操作系统版本", "KylinSec OS 3")
        + gkv("内核信息", "4.19.90-2408.1.0.0288.kb30.ky3_5.aarch64", "", true) + gkv("内核路径", "/lib/modules/4.19.90-2408.1.0.0288.kb30.ky3_5.aarch64/kernel", "", true) + gkv("内核参数", "1-4-1-7") + gkv("主机名", "PSNTA")
        + gkv("系统启动时间", "2026-11-15 14:27:27") + gkv("启动项数", "3") + gkv("时区", "Asia/Shanghai") + gkv("环境变量", "CAPSERV_LIB=S(PSNTA)/lib HISTCONTROL=ignorerups HISTFILE=/v...", "", true)
        + gkv("环境变量哈希值", "c6c8874f413a437dede5bbfd7f8157aaacbfa2b9a2b19", "", true) + gkv("超级用户启用", "是") + gkv("USB存储功能启用", "否") + gkv("强制访问控制启用", "否")
        + gkv("本地域名", "127.0.0.1 localhost localhost.domain 4::1 localhosts " + (row.ip || ""), "", true) + gkv("系统最大线程数", "1019463") + gkv("系统最大进程数", "65536") + gkv("系统最大句柄数", "6535600")
        + gkv("对时方式", "1") + gkv("系统15分钟负载", "12.73") + gkv("系统5分钟负载", "12.74") + gkv("系统1分钟负载", "12.71")
        + gkv("进程数", "25260116") + gkv("僵尸进程数", "3") + gkv("不可中断进程数", "1") + gkv("线程数", "1256")
        + gkv("系统已使用句柄数", "7552") + gkv("已使用内存", "18731") + gkv("空闲内存", "108836") + gkv("共享内存", "48")
        + gkv("内存缓存", "34856") + gkv("可用内存", "109815") + gkv("已使用交换区", "1695") + gkv("空闲交换区", "2400")
        + gkv("交换分区每秒换入", "0") + gkv("交换分区每秒换出", "0") + gkv("打开的文件描述符数量", "0") + '<div class="kv"></div>'
        + gkv("运行状态表数据更新时间", "14:22:52") + '<div class="kv"></div><div class="kv"></div><div class="kv"></div>'
        + gkv("系统负载异常", "1") + gkv("其他软件异常", "2") + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("网络信息", "",
        gkv("网络标识", "00") + gkv("网络接口", "22个网络接口", gLook) + gkv("网络路由", "7个网络路由", gLook) + gkv("地址学习表", "18个地址学习表", gLook))
      + secGrid("应用信息", "", gkv("应用", "1个应用", gLook) + '<div class="kv"></div><div class="kv"></div><div class="kv"></div>')
      + "</div></div>";

    /* --- 连接模型 --- */
    var connHtml = '<div class="dvp-subtabs"><button type="button" class="active">有线连接关系</button><button type="button">资产访问关系</button></div>'
      + '<div class="dvp-toolbar"><span class="sp"></span><button type="button" class="dvp-btn">⟳ 更新</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>资产A</th><th>物理接口A</th><th>资产B</th><th>物理接口B</th><th>状态</th><th>可信度</th><th>数据生成时间</th><th>数据更新时间</th><th>数据来源</th></tr></thead><tbody>'
      + '<tr><td class="num">1</td><td>华中主站_华中分部_交换机_…<br>（10.60.12.197）</td><td>28:db:02:4b:21:1c</td><td>华中主站_华中分部_网络安全…<br>（40.60.12.198）</td><td>5c:d2:0b:1f:ac:3</td><td>连接</td><td>50</td><td>2026/11/10 14:39:13</td><td>2026/11/19 11:10:52</td><td>-</td></tr>'
      + '<tr><td class="num">2</td><td>华中主站_华中分部_交换机_…<br>（10.200.103.24）</td><td>1e:9f:1f:ac:d4:00</td><td>华中主站_华中分部_网络安全…<br>（40.60.12.198）</td><td>-</td><td>连接</td><td>50</td><td>2026/10/29 17:04:15</td><td>2026/10/29 17:04:15</td><td>-</td></tr>'
      + "</tbody></table>"
      + '<div class="dvp-pg">总共 2 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>';

    var actHtml = ""; // 行为组件只接收当前资源明确关联的记录。

    /* 告警容器使用公共告警表。 */
    var almHtml = "";

    /* --- 资产管控 --- */
    var portRow = function (i, name, ip2, mtu, flow) {
      return '<tr><td class="num">' + i + "</td><td>" + name + "</td><td>" + (ip2 || "") + "</td><td>255.255.255.0</td><td>" + mtu + "</td><td>" + flow + "</td><td>安全I区</td><td class=\"link\">✎</td></tr>";
    };
    var ctlHtml = '<div class="dvp-ctl-wrap">'
      + '<div class="dvp-ctl-left">'
      + '<div class="dvp-card-title" style="margin-bottom:8px">部署应用</div>'
      + '<div class="app-card"><span class="ic">🖳</span><div style="min-width:0"><div class="tt">高性能监测装置</div><div class="d">所属厂商: -</div><div class="d">运行状态: 预接入</div></div></div>'
      + '<div class="dvp-card-title" style="margin-bottom:8px">配置维护</div>'
      + '<div class="tree"><div class="grp">参数配置 ▾</div>'
      + '<div class="nd on">网口参数</div><div class="nd">路由参数</div><div class="nd">SNTP参数</div><div class="nd">平台权限参数</div><div class="nd">设备运行参数</div><div class="nd">通知生成参数</div><div class="nd">证书配置</div>'
      + "</div></div>"
      + '<div class="dvp-ctl-main">'
      + '<div class="dvp-devline"><span class="ic">🖳</span>'
      + '<span class="kv"><span class="k">装置名称:</span><span class="v" title="' + nm + '">' + nm + '（版本 v1.0.0）</span></span>'
      + '<span class="kv"><span class="k">设备ID:</span><span class="v">730500210170000067</span></span>'
      + '<span class="kv"><span class="k">运行状态:</span><span class="v"><i class="dot"></i>在运</span></span>'
      + '<span class="kv"><span class="k">管理地址:</span><span class="v">' + ip + "</span></span>"
      + '<span class="kv"><span class="k">装置IP:</span><span class="v"><input class="dvp-input" style="width:140px" value="' + ip + '"></span></span>'
      + '<span class="sp"></span><button type="button" class="dvp-btn primary">切换</button></div>'
      + '<div class="dvp-toolbar"><input class="dvp-input" style="width:200px" placeholder="请输入关键字"><span class="sp"></span><button type="button" class="dvp-btn primary">🔍 查询</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>网口名称</th><th>网口IP</th><th>子网掩码</th><th>MTU值</th><th>流量采集口</th><th>所属区域</th><th style="text-align:center">操作</th></tr></thead><tbody>'
      + portRow(1, "eth1", "40.60.12.198", "1500", "是")
      + portRow(2, "eth2", "", "1500", "否")
      + portRow(3, "eth3", "", "1500", "否")
      + portRow(4, "eth4", "", "1500", "否")
      + portRow(5, "eth5", "6.3.3.3", "1488", "否")
      + portRow(6, "eth6", "5.6.5.44", "1495", "否")
      + portRow(7, "eth7", "2.2.2.2", "1500", "否")
      + portRow(8, "eth8", "", "1500", "否")
      + "</tbody></table>"
      + '<div class="dvp-pg">总共 20 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
      + "</div></div>";

    var ovPanel = '<div class="srv-panel active" data-srv-panel="ov"><div class="srv-grid">' + leftCol + midCol + rightCol + "</div></div>";
    var panel = function (key, inner) {
      return '<div class="srv-panel" data-srv-panel="' + key + '">' + inner + "</div>";
    };
    return '<div class="srv-profile">'
      + '<div class="srv-tabbar" id="srv-tabbar" role="tablist">' + tabsHtml + "</div>"
      + '<div class="srv-panels">'
      + ovPanel
      + panel("model", modelHtml)
      + panel("conn", connHtml)
      + panel("act", actHtml)
      + panel("alm", almHtml)
      + panel("ctl", ctlHtml)
      + "</div>"
      + "</div>";
  }

  /* ---------- 交换机画像（5 tab，按参考截图浅色重制，内容自包含、关闭即清空） ---------- */
  var SWP_TAB_LABELS = { ov: "概览", model: "资产模型", conn: "连接模型", act: "资产行为", alm: "安全告警" };

  function buildSwitchProfile(row) {
    var nm = escapeHtml(row.name || row.id || "—");
    var ip = escapeHtml(row.ip || "—");

    var tabsHtml = Object.keys(SWP_TAB_LABELS).map(function (k) {
      return '<button class="srv-tab' + (k === "ov" ? " active" : "") + '" type="button" role="tab" aria-selected="' + (k === "ov") + '" data-srv-tab="' + k + '">' + SWP_TAB_LABELS[k] + "</button>";
    }).join("");

    /* --- 概览：左栏 --- */
    var slider = function (label, pct) {
      return '<div class="dvp-slider"><span class="name">' + label + '</span>'
        + '<span class="track"><i style="width:' + pct + '%"></i><b style="left:' + pct + '%"></b></span>'
        + '<span class="val">' + pct + "%</span></div>";
    };
    var leftCol = '<div class="srv-col">'
      + '<div class="srv-card">'
      + '<div class="dvp-devcard">'
      + '<div class="icon"><div class="cube">▦</div><div class="st"><i></i>在线</div></div>'
      + '<div class="kv">'
      + '<div class="srv-kv"><span class="k">资产IP:</span><span class="v">' + ip + "</span></div>"
      + '<div class="srv-kv"><span class="k">设备名称:</span><span class="v" title="' + nm + '">' + nm + "</span></div>"
      + '<div class="srv-kv"><span class="k">资产类型:</span><span class="v">交换机</span></div>'
      + '<div class="srv-kv"><span class="k">系统版本:</span><span class="v">-</span></div>'
      + '<div class="srv-kv"><span class="k">系统架构:</span><span class="v">未知</span></div>'
      + "</div></div>"
      + '<div style="margin-top:14px">'
      + slider("CPU运行情况", 5.23) + slider("内存运行情况", 44.43) + slider("磁盘运行情况", 0)
      + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资产行为</div>'
      + '<div class="dvp-behavior">'
      + '<div class="item"><div class="l">空间行为</div><div class="n">89</div><div class="d">日环比 19.82%<br>周环比 44.99%</div></div>'
      + '<div class="item"><div class="l">可疑行为</div><div class="n">41</div><div class="d">日环比 8.89%<br>周环比 57.08%</div></div>'
      + '<div class="item"><div class="l">越线行为</div><div class="n">41</div><div class="d">日环比 8.89%<br>周环比 57.08%</div></div>'
      + "</div>"
      + '<svg class="dvp-chart" viewBox="0 0 560 190" role="img" aria-label="资产行为趋势">'
      + '<g font-size="10" fill="var(--color-on-surface-secondary)">'
      + '<text x="8" y="24">30</text><text x="8" y="56">25</text><text x="8" y="88">20</text><text x="8" y="120">15</text><text x="8" y="152">10</text><text x="12" y="180">0</text>'
      + '<text x="40" y="188">00:00:00</text><text x="134" y="188">04:00:00</text><text x="228" y="188">08:00:00</text><text x="322" y="188">12:00:00</text><text x="416" y="188">16:00:00</text><text x="510" y="188">20:00:00</text></g>'
      + '<g stroke="var(--color-border)" stroke-dasharray="3 3">'
      + '<line x1="34" y1="20" x2="556" y2="20"/><line x1="34" y1="52" x2="556" y2="52"/><line x1="34" y1="84" x2="556" y2="84"/><line x1="34" y1="116" x2="556" y2="116"/><line x1="34" y1="148" x2="556" y2="148"/><line x1="34" y1="180" x2="556" y2="180"/></g>'
      + '<line x1="34" y1="14" x2="34" y2="180" stroke="var(--color-border)"/>'
      + '<polyline fill="none" stroke="#34A46F" stroke-width="1.4" points="34,172 55,164 75,170 95,160 115,169 135,162 155,168 175,161 195,167 215,163 235,170 255,164 275,171 295,166 315,172 335,167 355,173 375,169 395,174 415,170 435,175 455,171 475,176 495,172 515,177 535,173 556,176"/>'
      + '<polyline fill="none" stroke="#3B82C4" stroke-width="1.4" points="34,174 55,168 75,172 95,165 115,171 135,166 155,170 175,165 195,169 215,166 235,171 255,167 275,172 295,169 315,173 335,170 355,174 375,171 395,175 415,172 435,176 455,173 475,177 495,174 515,178 535,175 556,177"/>'
      + '<polyline fill="none" stroke="#F0923B" stroke-width="1.4" points="34,160 48,140 62,168 78,120 92,158 108,128 122,162 140,150 158,160 178,144 198,158 218,148 238,162 258,152 278,160 298,146 318,158 338,150 358,162 378,152 398,160 418,150 438,160 458,152 478,162 498,155 518,164 538,157 556,163"/>'
      + "</svg>"
      + '<div class="srv-legend"><span><i style="background:#34A46F"></i>今日趋势</span><span><i style="background:#3B82C4"></i>昨日趋势</span><span><i style="background:#F0923B"></i>历史趋势</span></div>'
      + "</div>"
      + "</div>";

    /* --- 概览：中栏（网络空间图 + 告警统计） --- */
    var topoSvg = '<svg class="dvp-chart" viewBox="0 0 620 300" style="flex:1;min-height:260px" role="img" aria-label="网络空间图">'
      + '<g stroke="var(--color-primary)" stroke-width="1.4" fill="none" opacity="0.8">'
      + '<line x1="320" y1="120" x2="600" y2="120"/><line x1="470" y1="120" x2="470" y2="230"/>'
      + '<line x1="320" y1="120" x2="140" y2="250"/></g>'
      + '<rect x="480" y="170" width="132" height="80" rx="4" fill="none" stroke="var(--color-border)" stroke-dasharray="4 3"/>'
      + '<circle cx="320" cy="120" r="26" fill="none" stroke="#D98B1C" stroke-width="2"/>'
      + '<rect x="270" y="98" width="100" height="44" rx="4" fill="rgba(0,105,92,0.10)" stroke="var(--color-primary)"/>'
      + '<text x="292" y="118" font-size="13" fill="var(--color-primary)">弈雁</text>'
      + '<text x="276" y="158" font-size="10" fill="var(--color-on-surface-secondary)">…机_二区交换机2</text>'
      + '<text x="276" y="171" font-size="10" fill="var(--color-on-surface-secondary)">…机2</text>'
      + '<rect x="498" y="196" width="52" height="34" rx="3" fill="rgba(0,105,92,0.08)" stroke="var(--color-primary)" stroke-width="1"/>'
      + '<text x="486" y="244" font-size="10" fill="var(--color-on-surface)">…站_工作站1</text>'
      + '<text x="508" y="257" font-size="10" fill="var(--color-on-surface)">13</text>'
      + '<rect x="560" y="196" width="34" height="34" rx="3" fill="rgba(0,105,92,0.08)" stroke="var(--color-primary)" stroke-width="1"/>'
      + '<text x="548" y="244" font-size="10" fill="var(--color-on-surface)">…站</text>'
      + '<g transform="translate(444,222)"><rect x="-18" y="-12" width="36" height="24" rx="4" fill="rgba(59,130,196,0.15)" stroke="#3B82C4" stroke-width="1.2"/>'
      + '<circle cx="0" cy="-4" r="4" fill="var(--color-success)"/><path d="M-10 6 L10 6 M-10 10 L10 10" stroke="#3B82C4" stroke-width="1.4" fill="none"/></g>'
      + '<text x="418" y="258" font-size="10" fill="var(--color-on-surface-secondary)">…中分部_路由器</text>'
      + "</svg>";
    var midCol = '<div class="srv-col">'
      + '<div class="srv-card" style="flex:1;display:flex;flex-direction:column"><div class="srv-card-title">网络空间图</div>' + topoSvg + "</div>"
      + '<div class="srv-card"><div class="srv-card-title">安全告警</div><div class="srv-alm-empty">暂无安全告警</div></div></div>';

    var gaugeSvg = '<svg width="150" height="86" viewBox="0 0 150 86" aria-hidden="true">'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#3B82C4" stroke-width="9" stroke-linecap="round" stroke-dasharray="35 100" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#34A46F" stroke-width="9" stroke-dasharray="20 100" stroke-dashoffset="-35" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#E7C93C" stroke-width="9" stroke-dasharray="20 100" stroke-dashoffset="-55" transform="rotate(180 75 78)"/>'
      + '<path d="M25 78 A 50 50 0 0 1 125 78" pathLength="100" fill="none" stroke="#F0923B" stroke-width="9" stroke-dasharray="25 100" stroke-dashoffset="-75" transform="rotate(180 75 78)"/>'
      + '<line x1="75" y1="78" x2="56" y2="62" stroke="var(--color-on-surface-secondary)" stroke-width="1.5"/>'
      + '<circle cx="75" cy="78" r="3" fill="var(--color-on-surface-secondary)"/>'
      + "</svg>";
    var vulnCube = function (n) {
      return '<div class="cell"><div class="cube">▦</div><div class="n">' + n + '</div><div class="v">-</div></div>';
    };
    var rightCol = '<div class="srv-col">'
      + '<div class="srv-card"><div class="srv-card-title">脆弱性评估</div>'
      + '<div style="text-align:center"><span style="position:relative;display:inline-block">' + gaugeSvg
      + '<span style="position:absolute;left:0;right:0;top:34px;font-size:20px;font-weight:600;line-height:1">0</span></span>'
      + '<div style="font-size:12px;color:var(--color-on-surface-secondary);margin:4px 0 8px">安全评分</div></div>'
      + '<div class="dvp-gauge-note">-</div>'
      + '<div class="dvp-cubes">'
      + vulnCube("漏洞风险") + vulnCube("系统配置合规") + vulnCube("安全防护")
      + vulnCube("策略核查结果") + vulnCube("运行情况") + vulnCube("自主可控")
      + "</div></div>"
      + '<div class="srv-card"><div class="srv-card-title">暴露面</div>'
      + '<div class="dvp-face"><div class="grid">'
      + '<div class="item"><span class="ic">⇥</span>外设接口<span class="n">0</span></div>'
      + '<div class="cube">◆</div>'
      + '<div class="item"><span class="ic">▤</span>服务端口<span class="n">14</span></div>'
      + '<div class="item"><span class="ic">☷</span>远程登录用户<span class="n">0</span></div>'
      + '<div class="item"><span class="ic">◈</span>网络层<span class="n">55</span></div>'
      + "</div></div></div>"
      + '<div class="srv-card"><div class="srv-card-title">资产管控</div>'
      + '<div class="dvp-ctl-grid">'
      + '<div class="card"><div class="t">应用: 交换机</div><div class="d">厂商: -</div><div class="link">交换机</div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + '<div class="card"><div class="sk"><span class="sq"></span><span class="ln"><i></i><i></i></span></div></div>'
      + "</div></div>"
      + "</div>";

    /* --- 资产模型 --- */
    var treeKv = function (k, v, extra) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v" title="' + v + '">' + v + (extra || "") + "</span></div>";
    };
    var treeGrp = function (tt, rows) {
      return '<div class="grp"><div class="hd">' + tt + '</div><div class="bd">' + rows + "</div></div>";
    };
    var treeLook = '<div class="kv"><span class="k">{k}:</span><span class="v">{v}</span><span class="lk">查看</span></div>';
    var look = function (k, v) { return treeLook.replace("{k}", k).replace("{v}", v); };
    var tree = '<div class="dvp-tree">'
      + treeGrp("资产基础信息",
        treeKv("IP", ip) + treeKv("设备名称", nm) + treeKv("资产类型", "交换机")
        + treeKv("在线状态", "在线", '<span class="dot"></span>') + treeKv("资产总体状态", "正常", '<span class="dot"></span>')
        + '<div class="kv"><span class="k">资产节点:</span><span class="v">1个资产节点</span><span class="lk">查看</span></div>')
      + treeGrp("管理信息",
        treeKv("资产周期", "二区交换机2") + treeKv("资产厂商", "中兴") + treeKv("资产型号", "ZXR10 5900-E") + treeKv("资源状态", "在运", '<span class="dot"></span>')
        + treeKv("管理设备标识", "00") + treeKv("是否关基设备", "否") + treeKv("网络类型", "局域网")
        + treeKv("安全区", "II区") + treeKv("所属调度机构", "华中分部") + treeKv("所属区域", "华中主站") + treeKv("数据来源名称", "未知来源0"))
      + treeGrp("硬件信息",
        treeKv("硬件标识", "00") + treeKv("品牌", "ZTE") + treeKv("型号", "SST00") + treeKv("版本", "V3.07.04.03B16") + treeKv("硬件序列号", "-")
        + look("CPU", "0核CPU_总利用率5.23") + look("内存", "0个内存_总利用率44.43") + look("磁盘", "0块磁盘_总利用率0")
        + look("有线网卡", "0个有线网卡") + look("物理网口", "53个物理网口"))
      + treeGrp("软件信息",
        treeKv("软件标识", "00") + treeKv("操作系统品牌", "-") + treeKv("操作系统型号", "-") + treeKv("操作系统版本", "-")
        + treeKv("内存信息", "-") + treeKv("内核路径", "-") + treeKv("内核参数", "-") + treeKv("主机名", "-")
        + treeKv("系统启动时间", "-") + treeKv("启动项数", "0") + treeKv("时区", "-") + treeKv("环境变量", "-")
        + treeKv("环境变量哈希值", "-") + treeKv("超级用户启用", "否") + treeKv("USB存储功能启用", "否") + treeKv("强制访问控制启用", "否")
        + treeKv("本地域名", "-") + treeKv("系统最大线程数", "-") + treeKv("系统最大进程数", "-") + treeKv("系统最大句柄数", "-")
        + treeKv("对时方式", "0"))
      + treeGrp("网络信息",
        treeKv("网络标识", "00") + look("网络接口", "55个网络接口") + look("网络路由", "4个网络路由") + look("地址学习表", "31个地址学习表")
        + treeKv("网络邻居", "0个网络邻居") + treeKv("VLAN", "1个VLAN") + treeKv("网络访问控制策略", "0个网络访问控制策略")
        + treeKv("网络设备虚拟路由协议组", "0个网络设备虚拟路由协议组"))
      + treeGrp("应用信息",
        '<div class="kv"><span class="k">应用:</span><span class="v">1个应用</span><span class="lk">查看</span></div>')
      + "</div>";
    var gkv = function (k, v, extra, wrap) {
      return '<div class="kv"><span class="k">' + k + ':</span><span class="v' + (wrap ? " wrap" : "") + '" title="' + v + '">' + v + (extra || "") + "</span></div>";
    };
    var gDot = '<span class="dot"></span>';
    var gLook = '<span class="lk">查看</span>';
    var secGrid = function (tt, sub, rows) {
      return '<div class="dvp-sec"><div class="hd"><span class="tt">' + tt + "</span>" + (sub ? '<span class="sub">' + sub + "</span>" : "") + '<span class="sp"></span>' + (tt === "管理信息" ? '<span class="ed">✎</span>' : "") + '</div><div class="grid">' + rows + "</div></div>";
    };
    var modelHtml = '<div class="dvp-model-wrap">' + tree
      + '<div class="dvp-panels">'
      + secGrid("资产基础信息", "",
        gkv("IP", ip) + gkv("设备全称", nm, "", true) + gkv("资产类型", "交换机") + gkv("在线状态", "在线", gDot)
        + gkv("资产总体状态", "正常", gDot) + gkv("资产节点", "1个资产节点", gLook) + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("管理信息", "查看更多信息",
        gkv("资产周期", "二区交换机2") + gkv("资产厂商", "中兴") + gkv("资产型号", "ZXR10 5900-E") + gkv("投运状态", "在运", gDot)
        + gkv("管理设备标识", "00") + gkv("网络类型", "局域网") + gkv("安全区", "II区") + gkv("所属调度机构", "华中分部")
        + gkv("所属区域", "华中主站") + gkv("数据来源名称", "未知来源0") + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("硬件信息", "",
        gkv("硬件标识", "00") + gkv("品牌", "ZTE") + gkv("型号", "SST00") + gkv("版本", "V3.07.04.03B16")
        + gkv("硬件序列号", "-") + gkv("CPU", "0核CPU 总利用率5.23", gLook) + gkv("内存", "0个内存 总利用率44.43", gLook) + gkv("磁盘", "0块磁盘 总利用率0", gLook)
        + gkv("有线网卡", "0个有线网卡", gLook) + gkv("物理网口", "53个物理网口", gLook) + '<div class="kv"></div><div class="kv"></div>')
      + secGrid("软件信息", "",
        gkv("软件标识", "00") + gkv("操作系统品牌", "-") + gkv("操作系统型号", "-") + gkv("操作系统版本", "-")
        + gkv("内存信息", "-") + gkv("内核路径", "-") + gkv("内核参数", "-") + gkv("主机名", "-")
        + gkv("系统启动时间", "-") + gkv("启动项数", "0") + gkv("时区", "-") + gkv("环境变量", "-")
        + gkv("环境变量哈希值", "-") + gkv("超级用户启用", "否") + gkv("USB存储功能启用", "否") + gkv("强制访问控制启用", "否")
        + gkv("本地域名", "-") + gkv("系统最大线程数", "-") + gkv("系统最大进程数", "-") + gkv("系统最大句柄数", "-"))
      + secGrid("网络信息", "",
        gkv("网络标识", "00") + gkv("网络接口", "55个网络接口", gLook) + gkv("网络路由", "4个网络路由", gLook) + gkv("地址学习表", "31个地址学习表", gLook)
        + gkv("网络邻居", "0个网络邻居") + gkv("VLAN", "1个VLAN") + gkv("网络访问控制策略", "0个网络访问控制策略") + gkv("网络设备虚拟路由协议组", "0个网络设备虚拟路由协议组"))
      + secGrid("应用信息", "", gkv("应用", "1个应用", gLook) + '<div class="kv"></div><div class="kv"></div><div class="kv"></div>')
      + "</div></div>";

    /* --- 连接模型（有线连接关系 / 资产访问关系 两个子 tab） --- */
    var connA = "华中主站_华中分部_交换机_…<br>（40.60.12.197）";
    var connB = "华中主站_华中分部_服务器…<br>（40.60.12.197）";
    var wiredRow = function (i, a, ma, b, mb, t1, t2) {
      return '<tr><td class="num">' + i + "</td><td>" + a + "</td><td>" + ma + "</td><td>" + b + "</td><td>" + mb + "</td><td>连接</td><td>50</td><td>" + t1 + "</td><td>" + t2 + '</td><td>-</td></tr>';
    };
    var wiredRows = wiredRow(1, connA, "28:db:02:4b:21:1c", "华中主站_华中分部_网络安全…<br>（40.60.12.198）", "5c:d2:0b:1f:ac:c3", "2026/11/10 14:39:13", "2026/11/19 11:10:52")
      + wiredRow(2, "华中主站_华中分部_防火墙_F…<br>（10.200.101.23）", "40:bf:c5:4c:28:15", connA, "28:db:02:4b:21:1c", "2026/10/29 17:04:15", "2026/10/29 17:04:15")
      + wiredRow(3, connA, "28:db:02:4b:21:1c", connA, "28:db:02:4b:21:1c", "2026/10/29 17:04:15", "2026/10/29 17:04:15");
    [ "40.60.12.197", "40.60.12.196", "40.60.12.110", "40.60.12.109", "40.60.12.108", "40.60.12.112", "40.60.12.111", "40.60.12.103", "40.60.12.101" ].forEach(function (bip, idx) {
      wiredRows += wiredRow(idx + 4, connA, "28:db:02:4b:21:1c", "华中主站_华中分部_服务器…<br>（" + bip + "）", "-", "2026/11/10 14:39:13", "2026/11/19 11:10:52");
    });
    var wiredHtml = '<div class="swc-view" data-swc-view="wired">'
      + '<div class="dvp-toolbar"><span class="sp"></span><button type="button" class="dvp-btn">⟳ 更新</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>资产A</th><th>物理接口A</th><th>资产B</th><th>物理接口B</th><th>状态</th><th>可信度</th><th>数据生成时间</th><th>数据更新时间</th><th>数据来源</th></tr></thead><tbody>'
      + wiredRows
      + "</tbody></table>"
      + '<div class="dvp-pg">总共 26 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">2</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
      + "</div>";
    var visitHtml = '<div class="swc-view" data-swc-view="visit" hidden>'
      + '<div class="dvp-toolbar"><span class="sp"></span><button type="button" class="dvp-btn">⟳ 更新</button><button type="button" class="dvp-btn">↺ 重置</button><button type="button" class="dvp-btn">☴ 筛选</button></div>'
      + '<table class="dvp-table"><thead><tr><th class="num">序号</th><th>源资产</th><th>源网络接口</th><th>目标资产</th><th>目标网络接口</th><th>源端口</th><th>目的端口</th><th>访问协议</th><th>最大并发连接数</th><th>网络访问状态</th><th>数据生成时间</th><th>数据更新时间</th><th>数据来源</th></tr></thead><tbody></tbody></table>'
      + '<div class="ap-empty-state" style="padding:60px 0"><div class="ico" aria-hidden="true">▣</div><div class="tt">暂无数据</div></div>'
      + '<div class="dvp-pg">总共 0 条数据 <span class="pgbtn">‹</span><span class="pgbtn on">1</span><span class="pgbtn">›</span> 20条/页 跳至 <input class="dvp-input" style="width:44px;height:24px" value="1"> 页</div>'
      + "</div>";
    var connHtml = '<div class="dvp-subtabs swc-subtabs"><button type="button" class="active" data-swc="wired">有线连接关系</button><button type="button" data-swc="visit">资产访问关系</button></div>'
      + wiredHtml + visitHtml;

    var actHtml = ""; // 行为组件只接收当前资源明确关联的记录。

    /* 告警容器使用公共告警表。 */
    var almHtml = "";

    var ovPanel = '<div class="srv-panel active" data-srv-panel="ov"><div class="srv-grid">' + leftCol + midCol + rightCol + "</div></div>";
    var panel = function (key, inner) {
      return '<div class="srv-panel" data-srv-panel="' + key + '">' + inner + "</div>";
    };
    return '<div class="srv-profile">'
      + '<div class="srv-tabbar" id="srv-tabbar" role="tablist">' + tabsHtml + "</div>"
      + '<div class="srv-panels">'
      + ovPanel
      + panel("model", modelHtml)
      + panel("conn", connHtml)
      + panel("act", actHtml)
      + panel("alm", almHtml)
      + "</div>"
      + "</div>";
  }

  /* 服务器画像 tab 切换（事件委托，抽屉内容按行重建无需重复绑定） */
  apProfileHost.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".srv-tab[data-srv-tab]") : null;
    if (!t) return;
    var key = t.getAttribute("data-srv-tab");
    apProfileHost.querySelectorAll(".srv-tab").forEach(function (b) {
      var on = b === t;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    apProfileHost.querySelectorAll(".srv-panel").forEach(function (p) {
      p.classList.toggle("active", p.getAttribute("data-srv-panel") === key);
    });
  });

  /* 连接模型子 tab（有线连接关系 / 资产访问关系）切换：事件委托，作用于当前渲染的画像 */
  apProfileHost.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".swc-subtabs button[data-swc]") : null;
    if (!t) return;
    var key = t.getAttribute("data-swc");
    apProfileHost.querySelectorAll(".swc-subtabs button[data-swc]").forEach(function (b) {
      b.classList.toggle("active", b === t);
    });
    apProfileHost.querySelectorAll(".swc-view").forEach(function (v) {
      v.hidden = v.getAttribute("data-swc-view") !== key;
    });
  });

  /* 暴露面子 tab（服务端口 / 远程用户 / 外设接入 / 网络暴露面）切换：事件委托 */
  apProfileHost.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".exp-subtabs button[data-exp]") : null;
    if (!t) return;
    var key = t.getAttribute("data-exp");
    apProfileHost.querySelectorAll(".exp-subtabs button[data-exp]").forEach(function (b) {
      b.classList.toggle("active", b === t);
    });
    apProfileHost.querySelectorAll(".exp-view").forEach(function (v) {
      v.hidden = v.getAttribute("data-exp-view") !== key;
    });
  });

  function openAmProfile(row, trigger) {
    if (row.type === "SDH传输设备" && !row.manuallyAdded) {
      window.ResourceSdhPortrait.mount(apProfileHost, apResolveDev(row));
    } else if (row.type === "服务器" && !row.manuallyAdded) {
      apProfileHost.innerHTML = buildServerProfile(row);
    } else if (row.type === "网络安全监测装置" && !row.manuallyAdded) {
      apProfileHost.innerHTML = buildDeviceProfile(row);
    } else if (row.type === "交换机" && !row.manuallyAdded) {
      apProfileHost.innerHTML = buildSwitchProfile(row);
    } else {
      openAmDetail(row, row.name);
      return;
    }
    apSetProfileHead(row);
    apProfileModal.classList.add("is-open");
    ui.open(apProfileModal, { trigger: trigger, onClose: closeAmProfile });
    var alarmPanel = apProfileHost.querySelector('[data-srv-panel="alm"], #almsub-sec');
    if (alarmPanel) renderResourceSecurityAlarms(alarmPanel);
    var behaviorPanel = apProfileHost.querySelector('[data-srv-panel="act"]');
    if (behaviorPanel) {
      behaviorPanel.innerHTML = window.PortraitBehaviors.render([], { scope: "asset" });
      window.PortraitBehaviors.bind(behaviorPanel);
    }
  }

  function renderResourceSecurityAlarms(panel) {
    var alarmUI = window.PlatformAlarmUI;
    panel.innerHTML = '<div class="resource-portrait-scroll"><table class="data-table resource-portrait-table" aria-label="资产安全告警">' +
      alarmUI.colgroupMarkup() + alarmUI.headerMarkup('<input type="checkbox" aria-label="选择当前页告警" disabled>') +
      '<tbody><tr><td colspan="' + alarmUI.columnCount + '">当前资产暂无安全告警</td></tr></tbody></table></div>';
    window.PlatformContentLayers.paginate(panel.querySelector("table"), { container: panel.firstElementChild, label: "资产安全告警分页" });
  }

  function closeAmProfile() {
    ui.close(apProfileModal);
    apProfileModal.classList.remove("is-open");
    apProfileHost.replaceChildren();
  }

  apProfileModal.addEventListener("click", function (e) {
    if (e.target === apProfileModal) closeAmProfile();   /* 点击遮罩关闭 */
  });
  $("am-profile-close").addEventListener("click", closeAmProfile);

  tbody.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var sw = e.target.closest(".switch");
    if (sw) {
      e.preventDefault();
      toggleSurvey(sw.getAttribute("data-id"));
    }
  });

  // 全选
  checkAll.addEventListener("change", function () {
    var checked = this.checked;
    tbody.querySelectorAll(".row-check").forEach(function (cb) { cb.checked = checked; });
    tbody.querySelectorAll("tr").forEach(function (tr) { tr.classList.toggle("row-selected", checked); });
  });

  // 行选中样式
  tbody.addEventListener("change", function (e) {
    if (e.target.classList.contains("row-check")) {
      e.target.closest("tr").classList.toggle("row-selected", e.target.checked);
      syncCheckAll();
    }
  });

  // 筛选
  $("filter-bar").addEventListener("submit", function (e) {
    e.preventDefault();
    filters.id = $("filter-id").value.trim();
    filters.name = $("filter-name").value.trim();
    filters.ip = $("filter-ip").value.trim();
    filters.status = $("filter-status").value;
    filters.type = $("filter-type").value;
    currentPage = 1;
    renderTable();
  });

  $("btn-filter-reset").addEventListener("click", function () {
    $("filter-id").value = "";
    $("filter-name").value = "";
    $("filter-ip").value = "";
    $("filter-status").value = "";
    $("filter-type").value = "";
    filters = { id: "", name: "", ip: "", status: "", type: "" };
    currentPage = 1;
    renderTable();
  });

  // 表头筛选图标：聚焦对应筛选输入框
  document.querySelectorAll("#am-panel-general .th-icon[data-filter]").forEach(function (icon) {
    icon.addEventListener("click", function () {
      var input = $("filter-" + this.getAttribute("data-filter"));
      if (input) {
        input.focus();
        input.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });

  // 分页
  $("pagination-pages").addEventListener("click", function (e) {
    var btn = e.target.closest(".page-btn");
    if (!btn || btn.disabled) return;
    currentPage += btn.dataset.page === "prev" ? -1 : 1;
    renderTable();
  });

  $("jump-page").addEventListener("keydown", function (event) {
    if (event.key === "Enter") event.currentTarget.dispatchEvent(new Event("change"));
  });
  $("jump-page").addEventListener("change", function () {
    var totalPages = Math.max(1, Math.ceil(getFiltered().length / pageSize));
    var page = parseInt(this.value, 10);
    if (isNaN(page) || page < 1) page = 1;
    if (page > totalPages) page = totalPages;
    currentPage = page;
    renderTable();
  });

  $("page-size").addEventListener("change", function () {
    pageSize = parseInt(this.value, 10) || 20;
    currentPage = 1;
    renderTable();
  });

  // 刷新：图标旋转反馈后重绘
  $("btn-refresh").addEventListener("click", function () {
    var icon = this.querySelector("svg");
    if (icon) {
      icon.classList.remove("icon-spin");
      void icon.offsetWidth; /* 重置动画 */
      icon.classList.add("icon-spin");
    }
    currentPage = 1;
    renderMetrics();
    renderTable();
  });


  $("btn-export").addEventListener("click", function () {
    var fields = [
      ["资产ID", "id"], ["SN", "sn"], ["确认状态", "status"], ["资产简称", "shortName"], ["资产名称", "name"],
      ["IP", "ip"], ["MAC", "mac"], ["资产类型", "type"], ["运行方式", "runMode"], ["投运状态", "op"],
      ["安全区", "zone"], ["调度机构", "org"], ["所属区域", "region"], ["品牌", "brand"], ["关基", "critical"],
      ["重要等级", "level"], ["网络类型", "netType"], ["数据来源", "source"], ["创建时间", "createdAt"], ["更新时间", "updatedAt"]
    ];
    ui.downloadCsv("资产台账.csv", [
      fields.map(function (field) { return field[0]; }),
      ...getFiltered().map(function (row) {
        return fields.map(function (field) {
          return field[1] === "status" ? STATUS_META[row.status]?.text : row[field[1]];
        });
      })
    ]);
  });

  /* ---------- 检修设置弹窗 ---------- */

  var maintModal = $("maint-modal");

  /* ---------- 通用设备批量状态设置（与传输设备管理同范式） ---------- */

  var amStatusModal = $("am-status-modal");
  var amStatusTargets = [];
  var AM_OP_LABEL = { running: "在运", repair: "检修", retired: "退运", pre: "预接入" };
  /* 投运状态 → 确认状态对应关系：与传输设备侧同口径 */
  var AM_OP_TO_CONFIRM = { running: "registered", repair: "registered", retired: "registered", pre: "unconfirmed" };
  /* 「预接入」不可在批量设置中指定（仅随确认状态「未确认」产生） */
  var AM_STATUS_PICKABLE = ["running", "repair", "retired"];
  var amStatusCur = "running";

  function amOpKey(text) {
    if (text === "检修") return "repair";
    if (text === "退运") return "retired";
    if (text === "预接入") return "pre";
    return "running";
  }

  function amNowText() {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    var t = new Date();
    return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + " "
      + p(t.getHours()) + ":" + p(t.getMinutes()) + ":" + p(t.getSeconds());
  }

  /* 当前勾选行（按当前页行位次映射回筛选后的台账，避免 id 重复导致串行） */
  function amCheckedRows() {
    var list = getFiltered();
    var start = (currentPage - 1) * pageSize;
    var trs = tbody.querySelectorAll("tr");
    var out = [];
    tbody.querySelectorAll(".row-check").forEach(function (cb) {
      if (!cb.checked) return;
      var idx = Array.prototype.indexOf.call(trs, cb.closest("tr"));
      var row = list[start + idx];
      if (row) out.push(row);
    });
    return out;
  }

  function amStatusSyncNote() {
    var val = $("am-status-select").value;
    var next = AM_OP_TO_CONFIRM[val] || "unconfirmed";
    var meta = STATUS_META[next];
    var n = amStatusTargets.filter(function (r) { return r.status !== next; }).length;
    $("am-status-sync").textContent = n
      ? "本次确定后，" + n + " 台设备的确认状态将同步为「" + meta.text + "」。"
      : "所选设备的确认状态与目标投运状态已一致，无需变更。";
  }

  function onAmStatusChange() {
    var sel = $("am-status-select");
    if (AM_STATUS_PICKABLE.indexOf(sel.value) === -1) {
      sel.value = amStatusCur;
      ui.notify("「预接入」不可在此设置（仅随确认状态「未确认」产生）", "error");
      return;
    }
    amStatusCur = sel.value;
    amStatusSyncNote();
  }

  function openAmStatus(rows) {
    amStatusTargets = rows || [];
    $("am-status-count").textContent = "（" + amStatusTargets.length + " 台）";
    $("am-status-names").innerHTML = amStatusTargets.length
      ? amStatusTargets.map(function (r) {
          return '<span class="trx-name-chip">' + escapeHtml(r.name || r.id) + "<em>" + (r.op || "预接入") + "</em></span>";
        }).join("")
      : "—";
    /* 下拉预置为所选设备中出现次数最多的当前状态（仅限可选状态） */
    var cnt = {};
    amStatusTargets.forEach(function (r) { var k = amOpKey(r.op); cnt[k] = (cnt[k] || 0) + 1; });
    var top = AM_STATUS_PICKABLE.filter(function (k) { return cnt[k]; })
      .sort(function (a, b) { return cnt[b] - cnt[a]; })[0] || "running";
    amStatusCur = top;
    $("am-status-select").value = top;
    amStatusSyncNote();
    ui.open(amStatusModal, { onClose: closeAmStatus });
  }

  function closeAmStatus() {
    ui.close(amStatusModal);
  }

  $("am-batch-status").addEventListener("click", function () {
    var rows = amCheckedRows();
    if (!rows.length) {
      ui.notify("请先勾选需要设置状态的通用设备", "error");
      return;
    }
    openAmStatus(rows);
  });

  $("am-status-select").addEventListener("change", onAmStatusChange);
  $("am-status-close").addEventListener("click", closeAmStatus);
  $("am-status-cancel").addEventListener("click", closeAmStatus);
  amStatusModal.addEventListener("click", function (e) {
    if (e.target === amStatusModal) closeAmStatus();
  });

  $("am-status-ok").addEventListener("click", function () {
    if (!amStatusTargets.length) return;
    var val = $("am-status-select").value;
    if (AM_STATUS_PICKABLE.indexOf(val) === -1) {
      val = "running";
      $("am-status-select").value = val;
      amStatusCur = val;
      ui.notify("「预接入」不可在此设置，已按「在运」处理", "error");
    }
    var label = AM_OP_LABEL[val];
    var next = AM_OP_TO_CONFIRM[val] || "unconfirmed";
    var meta = STATUS_META[next];
    var n = amStatusTargets.length, synced = 0, logged = 0, stamp = amNowText();
    amStatusTargets.forEach(function (row) {
      var prev = row.op || "预接入";
      if (prev !== label) {
        /* 投运状态流转写入通用设备变更记录（与列表操作同源） */
        changeData.unshift({
          name: row.name || row.id,
          type: row.type || "—",
          ip: row.ip || "—",
          zone: row.zone || "—",
          prev: prev,
          next: label,
          time: stamp,
          reason: val === "repair" ? "222（例行检修）" : "—",
          operator: "系统管理员"
        });
        logged++;
      }
      row.op = label;
      if (row.status !== next) synced++;
      row.status = next;
      row.updatedAt = stamp;
    });
    renderMetrics();
    renderTable();
    closeAmStatus();
    ui.notify("已将 " + n + " 台通用设备的投运状态设置为「" + label + "」"
      + (synced ? "，其中 " + synced + " 台确认状态同步为「" + meta.text + "」" : "")
      + (logged ? "，变更记录新增 " + logged + " 条" : ""), "success");
  });

  /* ---------- 采集开关：批量开启 / 关闭设备「测绘开关」 ---------- */
  var amSurveyModal = $("am-survey-modal");
  var amSurveyTargets = [];

  function amSurveyNote() {
    var on = $("am-survey-select").value !== "off";
    var n = amSurveyTargets.filter(function (r) { return !!r.survey !== on; }).length;
    $("am-survey-sync").textContent = n
      ? "本次确定后，" + n + " 台设备的测绘开关将切换为「" + (on ? "开启" : "关闭") + "」。"
      : "所选设备的测绘开关已全部为「" + (on ? "开启" : "关闭") + "」，无需变更。";
  }

  function openAmSurvey(rows, scopeText) {
    amSurveyTargets = rows || [];
    $("am-survey-scope").textContent = scopeText;
    $("am-survey-count").textContent = "（" + amSurveyTargets.length + " 台）";
    $("am-survey-names").innerHTML = amSurveyTargets.length
      ? amSurveyTargets.map(function (r) {
          return '<span class="trx-name-chip">' + escapeHtml(r.name || r.id || "—")
            + "<em>" + (r.survey ? "开启" : "关闭") + "</em></span>";
        }).join("")
      : "—";
    $("am-survey-select").value = "on";
    amSurveyNote();
    ui.open(amSurveyModal, { onClose: closeAmSurvey });
  }

  function closeAmSurvey() {
    ui.close(amSurveyModal);
  }

  $("btn-collect").addEventListener("click", function () {
    var checked = amCheckedRows();
    var rows = checked.length ? checked : getFiltered();
    if (!rows.length) {
      ui.notify("当前没有可设置采集开关的通用设备", "error");
      return;
    }
    openAmSurvey(rows, checked.length ? "已勾选设备" : "当前筛选结果全部设备");
  });

  $("am-survey-select").addEventListener("change", amSurveyNote);
  $("am-survey-close").addEventListener("click", closeAmSurvey);
  $("am-survey-cancel").addEventListener("click", closeAmSurvey);
  amSurveyModal.addEventListener("click", function (e) {
    if (e.target === amSurveyModal) closeAmSurvey();
  });

  $("am-survey-ok").addEventListener("click", function () {
    if (!amSurveyTargets.length) return;
    var on = $("am-survey-select").value !== "off";
    var stamp = amNowText(), changed = 0;
    amSurveyTargets.forEach(function (row) {
      if (!!row.survey !== on) {
        row.survey = on;
        row.updatedAt = stamp;
        changed++;
      }
    });
    renderTable();
    closeAmSurvey();
    ui.notify("已将 " + amSurveyTargets.length + " 台设备的采集开关设为「" + (on ? "开启" : "关闭") + "」"
      + (changed ? "，其中 " + changed + " 台发生变化" : "，状态未变化"), "success");
  });

  /* 检修 / 检修计划 / 变更记录三个弹窗由「通用设备管理」与「传输设备管理」共用：
     卡头带「通用设备」作用域标记。传输设备管理 tab 已移除（2026-11-24），
     三个弹窗现仅服务通用设备台账。 */
  /* 传输设备管理 tab 已移除（2026-11-24）：检修 / 检修计划 / 变更记录仅服务通用设备台账 */
  var maintData = [
    { name: "局沼中线海底光缆-1",  sub: "JCOE_1",   ip: "10.200.101.98", type: "海底光缆通信系统", zone: "I 区",  plan: "0", start: "—", end: "—", reason: "222" },
    { name: "局沼中线.海底光缆-2", sub: "JCOE_2",   ip: "10.200.102.19", type: "海底光缆分析",     zone: "I 区",  plan: "0", start: "—", end: "—", reason: "222" },
    { name: "局沼中线.海底光缆-3", sub: "JCOE_2/3", ip: "10.200.101.32", type: "海底光缆通信系统", zone: "II 区", plan: "0", start: "—", end: "—", reason: "222" }
  ];

  /* 当前作用域下的检修台账 */
  function maintRows() { return maintData; }

  function maintRowRun(row) { return row.run || "在运"; }



  var ICON_SET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var ICON_CLEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 2.6-6.4"/><path d="M3 3v6h6"/></svg>';

  function renderMaintTable() {
    var list = maintRows();
    $("maint-tbody").innerHTML = list.map(function (row, idx) {
      return "<tr>" +
        '<td class="align-center"><input class="checkbox maint-check" type="checkbox" data-idx="' + idx + '" aria-label="选择设备 ' + (idx + 1) + '"></td>' +
        '<td class="num">' + (idx + 1) + "</td>" +
        '<td><div>' + escapeHtml(row.name) + '</div><div class="cell-sub">' + escapeHtml(row.sub) + "</div></td>" +
        '<td class="cell-mono">' + escapeHtml(row.ip) + "</td>" +
        "<td>" + escapeHtml(row.type) + "</td>" +
        "<td>" + escapeHtml(row.zone) + "</td>" +
        '<td class="num">' + escapeHtml(row.plan) + "</td>" +
        '<td class="cell-mono">' + escapeHtml(row.start) + "</td>" +
        '<td class="cell-mono">' + escapeHtml(row.end) + "</td>" +
        "<td>" + escapeHtml(row.reason) + "</td>" +
        '<td><span class="maint-actions">' +
          '<button class="icon-btn" type="button" data-act="set" data-idx="' + idx + '" title="设置检修原因">' + ICON_SET + "</button>" +
          '<button class="icon-btn" type="button" data-act="clear" data-idx="' + idx + '" title="清除检修原因">' + ICON_CLEAR + "</button>" +
        "</span></td>" +
        "</tr>";
    }).join("");
    paginateDialogTable("maint-tbody", "设备检修分页", syncMaintCheckAll);
  }

  function syncMaintCheckAll() {
    var boxes = document.querySelectorAll("#maint-tbody tr:not([hidden]) .maint-check");
    var checked = document.querySelectorAll("#maint-tbody tr:not([hidden]) .maint-check:checked");
    var all = $("maint-check-all");
    all.disabled = !boxes.length;
    all.checked = boxes.length > 0 && checked.length === boxes.length;
    all.indeterminate = checked.length > 0 && checked.length < boxes.length;
  }

  function openMaintModal() {
    renderMaintTable();
    ui.open(maintModal, { onClose: closeMaintModal });
  }

  function closeMaintModal() {
    ui.close(maintModal);
  }

  $("btn-maintain").addEventListener("click", function () {
    openMaintModal();
  });
  $("maint-modal-close").addEventListener("click", closeMaintModal);
  maintModal.addEventListener("click", function (e) {
    if (e.target === maintModal) closeMaintModal();
  });

  // 批量设置检修原因：需先勾选（作用于当前作用域：通用设备 / 传输设备）
  $("maint-batch-set").addEventListener("click", function () {
    var reason = $("maint-reason-select").value;
    if (!reason) {
      ui.notify("请先选择检修原因", "error");
      return;
    }
    var checked = document.querySelectorAll("#maint-tbody tr:not([hidden]) .maint-check:checked");
    if (!checked.length) {
      ui.notify("请先勾选要设置的设备", "error");
      return;
    }
    var list = maintRows();
    checked.forEach(function (c) {
      list[Number(c.getAttribute("data-idx"))].reason = reason;
    });
    renderMaintTable();
    ui.notify("已为 " + checked.length + " 台" + "通用设备" + "设置检修原因 " + reason, "success");
  });

  /* ---------- 检修原因配置弹窗 ---------- */

  var reasonModal = $("reason-modal");
  var backFromReason;
  var reasonData = ["222", "测试u", "测试", "111", "12", "292929", "检修检修手动改为在运"];
  var editingIdx = -1; // 当前行内编辑的下标，-1 表示无

  function syncReasonCheckAll() {
    var boxes = document.querySelectorAll("#reason-tbody tr:not([hidden]) .reason-check");
    var checked = document.querySelectorAll("#reason-tbody tr:not([hidden]) .reason-check:checked");
    var all = $("reason-check-all");
    all.disabled = !boxes.length;
    all.checked = boxes.length > 0 && checked.length === boxes.length;
    all.indeterminate = checked.length > 0 && checked.length < boxes.length;
  }

  function renderReasonTable() {
    $("reason-tbody").innerHTML = reasonData.map(function (val, idx) {
      var nameCell;
      if (idx === editingIdx) {
        nameCell = '<input class="reason-edit-input" type="text" value="' + escapeHtml(val) + '" aria-label="编辑检修原因">';
      } else {
        nameCell = escapeHtml(val);
      }
      return "<tr>" +
        '<td class="align-center"><input class="checkbox reason-check" type="checkbox" data-idx="' + idx + '" aria-label="选择检修原因 ' + (idx + 1) + '"></td>' +
        '<td class="num align-center">' + (idx + 1) + "</td>" +
        "<td>" + nameCell + "</td>" +
        "</tr>";
    }).join("");
    paginateDialogTable("reason-tbody", "检修原因分页", syncReasonCheckAll);
    if (editingIdx > -1) {
      var input = document.querySelector("#reason-tbody .reason-edit-input");
      if (input) { input.focus(); input.select(); }
    }
  }

  function openReasonModal() {
    editingIdx = -1;
    renderReasonTable();
    backFromReason = ui.drill(maintModal, reasonModal);
  }

  function closeReasonModal() {
    backFromReason?.();
    backFromReason = null;
  }

  // 行内编辑：Enter 提交，Esc 取消，失焦提交
  function commitReasonEdit() {
    if (editingIdx < 0) return;
    var input = document.querySelector("#reason-tbody .reason-edit-input");
    if (!input) { editingIdx = -1; renderReasonTable(); return; }
    var val = input.value.trim();
    if (!val) {
      ui.notify("检修原因不能为空", "error");
      input.focus();
      return;
    }
    reasonData[editingIdx] = val;
    editingIdx = -1;
    renderReasonTable();
    ui.notify("已保存检修原因 " + val, "success");
  }

  function cancelReasonEdit() {
    if (editingIdx < 0) return;
    editingIdx = -1;
    renderReasonTable();
  }

  $("reason-check-all").addEventListener("change", function () {
    document.querySelectorAll("#reason-tbody tr:not([hidden]) .reason-check").forEach(function (c) { c.checked = this.checked; }, this);
  });

  $("reason-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("reason-check")) syncReasonCheckAll();
  });

  $("reason-tbody").addEventListener("keydown", function (e) {
    var input = e.target.closest ? e.target.closest(".reason-edit-input") : null;
    if (!input) return;
    if (e.key === "Enter") {
      e.preventDefault();
      commitReasonEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancelReasonEdit();
    }
  });

  $("reason-tbody").addEventListener("focusout", function (e) {
    if (e.target.classList && e.target.classList.contains("reason-edit-input")) commitReasonEdit();
  });

  // 双击行文字直接编辑
  $("reason-tbody").addEventListener("dblclick", function (e) {
    var td = e.target.closest ? e.target.closest("td:nth-child(3)") : null;
    if (!td) return;
    var tr = td.closest("tr");
    var cb = tr.querySelector(".reason-check");
    editingIdx = Number(cb.getAttribute("data-idx"));
    renderReasonTable();
  });

  // 添加：新增空行并进入编辑
  $("reason-add").addEventListener("click", function () {
    if (editingIdx > -1) commitReasonEdit();
    reasonData.push("");
    editingIdx = reasonData.length - 1;
    renderReasonTable();
  });

  // 删除：需先勾选
  $("reason-delete").addEventListener("click", function () {
    var checked = Array.prototype.slice.call(document.querySelectorAll("#reason-tbody tr:not([hidden]) .reason-check:checked"));
    if (!checked.length) {
      ui.notify("请先勾选要删除的检修原因", "error");
      return;
    }
    var delIdx = checked.map(function (c) { return Number(c.getAttribute("data-idx")); }).sort(function (a, b) { return b - a; });
    delIdx.forEach(function (i) { reasonData.splice(i, 1); });
    editingIdx = -1;
    renderReasonTable();
    ui.notify("已删除 " + delIdx.length + " 条检修原因", "success");
  });

  // 编辑：需勾选且仅勾选一条
  $("reason-edit").addEventListener("click", function () {
    var checked = document.querySelectorAll("#reason-tbody tr:not([hidden]) .reason-check:checked");
    if (checked.length !== 1) {
      ui.notify("请勾选一条检修原因进行编辑", "error");
      return;
    }
    editingIdx = Number(checked[0].getAttribute("data-idx"));
    renderReasonTable();
  });

  $("maint-knowledge").addEventListener("click", openReasonModal);
  $("reason-modal-close").addEventListener("click", closeReasonModal);
  $("reason-modal-ok").addEventListener("click", closeReasonModal);
  reasonModal.addEventListener("click", function (e) {
    if (e.target === reasonModal) closeReasonModal();
  });

  /* ---------- 设置定时检修任务弹窗 ---------- */

  var scheduleModal = $("schedule-modal");
  var backFromSchedule;

  function openScheduleModal() {
    // 检修原因下拉联动检修原因配置列表
    var sel = $("schedule-reason");
    var options = reasonData.filter(function (v) { return v !== ""; });
    if (!options.length) options = ["222", "223", "224"];
    sel.innerHTML = options.map(function (v) {
      return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + "</option>";
    }).join("");
    if (options.indexOf("测试u") > -1) sel.value = "测试u";
    backFromSchedule = ui.drill(maintModal, scheduleModal);
  }

  function closeScheduleModal() {
    backFromSchedule?.();
    backFromSchedule = null;
  }

  $("maint-polling").addEventListener("click", openScheduleModal);
  $("schedule-modal-close").addEventListener("click", closeScheduleModal);
  $("schedule-cancel").addEventListener("click", closeScheduleModal);
  scheduleModal.addEventListener("click", function (e) {
    if (e.target === scheduleModal) closeScheduleModal();
  });

  $("schedule-ok").addEventListener("click", function () {
    var start = $("schedule-start").value;
    var end = $("schedule-end").value;
    if (!start) { ui.notify("请选择开始时间", "error"); return; }
    if (!end) { ui.notify("请选择结束时间", "error"); return; }
    if (new Date(end).getTime() <= new Date(start).getTime()) {
      ui.notify("结束时间必须晚于开始时间", "error");
      return;
    }
    var reason = $("schedule-reason").value;
    var s = start.replace("T", " ");
    var e = end.replace("T", " ");
    var hours = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 3600000));

    /* 作用对象：检修台账中已勾选的设备；未勾选则默认全部列示设备 */
    var rows = maintRows();
    var checked = document.querySelectorAll("#maint-tbody tr:not([hidden]) .maint-check:checked");
    var targets = checked.length
      ? Array.prototype.map.call(checked, function (c) { return rows[Number(c.getAttribute("data-idx"))]; }).filter(Boolean)
      : rows.slice();

    /* 回写检修台账：当前计划置 1，并写入计划起止时间与检修原因 */
    targets.forEach(function (row) {
      row.reason = reason;
      row.plan = "1";
      row.start = s;
      row.end = e;
    });

    /* 同步生成检修计划台账（待执行），与「检修计划」弹窗同源 */
    var plans = planList();
    targets.forEach(function (row) {
      plans.push({
        status: "pending",
        name: row.name,
        ip: row.ip,
        type: row.type,
        region: row.region || "—",
        zone: row.zone,
        run: maintRowRun(row),
        planStart: s,
        planEnd: e,
        actualEnd: "",
        hours: hours
      });
    });

    renderMaintTable();
    renderPlanTable();
    closeScheduleModal();
    ui.notify("定时检修任务已创建：" + s + " 至 " + e + "，检修原因 " + reason
      + "；已为 " + targets.length + " 台" + "通用设备" + "生成检修计划", "success");
  });

  /* ---------- 变更记录弹窗 ---------- */

  var changeModal = $("change-modal");
  var changeData = []; // 通用设备变更记录（当前为空，展示暂无数据）

  var CHANGE_FILTER_START = "2026-09-01T00:00:00";

  function changeList() { return changeData; }

  /* 按筛选条过滤：变更前/后状态精确匹配，操作时间区间，关键字全文匹配 */
  function changeFiltered() {
    var prev = $("change-filter-prev").value;
    var next = $("change-filter-next").value;
    var kw = $("change-filter-keyword").value.trim().toLowerCase();
    var s = $("change-filter-start").value;
    var e = $("change-filter-end").value;
    var lo = s ? new Date(s).getTime() : -Infinity;
    var hi = e ? new Date(e).getTime() : Infinity;
    return changeList().filter(function (r) {
      if (prev && r.prev !== prev) return false;
      if (next && r.next !== next) return false;
      if (kw && (r.name + r.ip + r.type + r.reason + r.operator).toLowerCase().indexOf(kw) < 0) return false;
      var t = new Date(String(r.time).replace(/-/g, "/")).getTime();
      return t >= lo && t <= hi;
    });
  }

  /* 时间区间的默认右端跟随台账最新一条，保证打开即完整可见 */
  function syncChangeFilterRange() {
    var rows = changeList();
    $("change-filter-start").value = CHANGE_FILTER_START;
    var latest = CHANGE_FILTER_START.replace(/T.*$/, "T16:01:36");
    if (rows.length) {
      latest = rows.map(function (r) { return String(r.time); }).sort().pop().replace(" ", "T");
    }
    $("change-filter-end").value = latest;
  }

  function renderChangeTable() {
    var tbody = $("change-tbody");
    var rows = changeFiltered();
    if (!rows.length) {
      var all = changeList().length;
      tbody.innerHTML = '<tr><td colspan="9"><div class="change-empty">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10v11H3V10"/><path d="M3 6h18v4H3z"/><path d="M10 14h4"/></svg>' +
        "<span>" + (all ? "无符合条件的记录（共 " + all + " 条）" : "暂无数据") + "</span></div></td></tr>";
    } else {
      tbody.innerHTML = rows.map(function (row) {
        return "<tr>" +
          "<td>" + escapeHtml(row.name) + "</td>" +
          "<td>" + escapeHtml(row.type) + "</td>" +
          '<td class="cell-mono">' + escapeHtml(row.ip) + "</td>" +
          "<td>" + escapeHtml(row.zone) + "</td>" +
          "<td>" + escapeHtml(row.prev) + "</td>" +
          "<td>" + escapeHtml(row.next) + "</td>" +
          '<td class="cell-mono">' + escapeHtml(row.time) + "</td>" +
          "<td>" + escapeHtml(row.reason) + "</td>" +
          "<td>" + escapeHtml(row.operator) + "</td>" +
          "</tr>";
      }).join("");
    }
    paginateDialogTable("change-tbody", "变更记录分页", undefined, true);
  }

  function openChangeModal() {
    syncChangeFilterRange();
    renderChangeTable();
    ui.open(changeModal, { onClose: closeChangeModal });
  }

  function closeChangeModal() {
    ui.close(changeModal);
  }

  $("btn-change-record").addEventListener("click", function () {
    openChangeModal();
  });
  $("change-modal-close").addEventListener("click", closeChangeModal);
  $("change-modal-ok").addEventListener("click", closeChangeModal);
  changeModal.addEventListener("click", function (e) {
    if (e.target === changeModal) closeChangeModal();
  });

  $("change-filter-query").addEventListener("click", function () {
    renderChangeTable();
    ui.notify("查询完成，共 " + changeFiltered().length + " 条数据", "success");
  });

  $("change-refresh").addEventListener("click", function () {
    renderChangeTable();
    ui.notify("已刷新", "success");
  });

  $("change-filter-reset").addEventListener("click", function () {
    $("change-filter-prev").value = "";
    $("change-filter-next").value = "";
    $("change-filter-keyword").value = "";
    syncChangeFilterRange();
    renderChangeTable();
    ui.notify("筛选条件已重置", "success");
  });

  $("change-reset").addEventListener("click", function () {
    $("change-filter-prev").value = "";
    $("change-filter-next").value = "";
    $("change-filter-keyword").value = "";
    syncChangeFilterRange();
    renderChangeTable();
    ui.notify("列表已重置", "success");
  });

  $("change-toggle-filter").addEventListener("click", function () {
    var bar = $("change-filter-bar");
    bar.style.display = bar.style.display === "none" ? "" : "none";
  });

  // 单行操作：设置 / 清除检修原因（作用于当前作用域）
  $("maint-tbody").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".icon-btn") : null;
    if (!btn) return;
    var idx = Number(btn.getAttribute("data-idx"));
    var list = maintRows();
    if (!list[idx]) return;
    if (btn.getAttribute("data-act") === "set") {
      var reason = $("maint-reason-select").value;
      if (!reason) {
        ui.notify("请先选择检修原因", "error");
        return;
      }
      list[idx].reason = reason;
      ui.notify("已设置检修原因 " + reason, "success");
    } else {
      list[idx].reason = "—";
      ui.notify("已清除检修原因", "success");
    }
    renderMaintTable();
  });

  // 全选/单选联动
  $("maint-check-all").addEventListener("change", function () {
    document.querySelectorAll("#maint-tbody tr:not([hidden]) .maint-check").forEach(function (c) { c.checked = this.checked; }, this);
    syncMaintCheckAll();
  });
  $("maint-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("maint-check")) syncMaintCheckAll();
  });

  /* ---------- 资产感知弹窗 ---------- */

  var senseModal = $("sense-modal");
  var SENSE_ICON_VIEW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  var SENSE_EMPTY_HTML = '<tr><td colspan="9"><div class="sense-empty">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10v11H3V10"/><path d="M3 6h18v4H3z"/><path d="M10 14h4"/></svg>' +
    "<span>暂无数据</span></div></td></tr>";

  var senseData = [
    { ip: "10.200.111.226",  mac: "",                 name: "局域网web_国调中心_网络安全监测装置_226dcd",       summary: "226dcd",      type: "网络安全监测装置", org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "192.168.100.21",  mac: "02:00:64:00:00:01", name: "局域网web_国调中心_服务器_qy22",                   summary: "qy22",        type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "192.168.100.22",  mac: "02:00:64:00:00:02", name: "局域网web_国调中心_服务器_qy23",                   summary: "qy23",        type: "服务器",           org: "未知",       plane: "未知",         zone: "未知" },
    { ip: "192.168.100.20",  mac: "02:00:64:00:00:00", name: "局域网web_国调中心_服务器_qy1",                    summary: "qy1",         type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "10.200.101.48",   mac: "",                 name: "局域网web_国调中心_网络安全监测装置_qymockdevice", summary: "qymockdevice", type: "网络安全监测装置", org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "5.2.7.9",         mac: "",                 name: "局域网web_国调中心_服务器_啊啊啊啊",               summary: "啊啊啊啊",     type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "20.26.07.30",     mac: "",                 name: "局域网web_国调中心_服务器_aweg",                   summary: "awegaweg",    type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "10.200.101.190",  mac: "",                 name: "局域网web_国调中心_服务器_190svr",                 summary: "190svr",      type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "20.26.8.3",       mac: "",                 name: "局域网web_华北分中心_网络安全监测装置_20.26.8.3",  summary: "20.26.8.3",   type: "网络安全监测装置", org: "华北分中心", plane: "骨干网二平面", zone: "I 区" },
    { ip: "10.200.102.181",  mac: "",                 name: "局域网web_国调中心_服务器_181SVR",                 summary: "181SVR",      type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" },
    { ip: "20.26.8.4",       mac: "",                 name: "局域网web_华北分中心_网络安全监测装置_20.26.8.4",  summary: "20.26.8.4",   type: "网络安全监测装置", org: "华北分中心", plane: "骨干网二平面", zone: "II 区" },
    { ip: "192.168.100.30",  mac: "02:00:64:00:00:04", name: "局域网web_国调中心_服务器_qy30",                   summary: "qy30",        type: "服务器",           org: "国调中心",   plane: "骨干网一平面", zone: "I 区" }
  ];
  var senseState = { tab: "probe", sortKey: null, sortAsc: true };

  function senseFiltered() {
    if (senseState.tab !== "probe") return [];
    var ip = $("sense-filter-ip").value.trim().toLowerCase();
    var type = $("sense-filter-type").value;
    var org = $("sense-filter-org").value;
    var plane = $("sense-filter-plane").value;
    var zone = $("sense-filter-zone").value;
    var kw = $("sense-filter-keyword").value.trim().toLowerCase();
    var rows = senseData.filter(function (r) {
      if (ip && r.ip.toLowerCase().indexOf(ip) < 0) return false;
      if (type && r.type !== type) return false;
      if (org && r.org !== org) return false;
      if (plane && r.plane !== plane) return false;
      if (zone && r.zone !== zone) return false;
      if (kw && r.name.toLowerCase().indexOf(kw) < 0 && r.summary.toLowerCase().indexOf(kw) < 0) return false;
      return true;
    });
    if (senseState.sortKey) {
      var key = senseState.sortKey, asc = senseState.sortAsc;
      rows = rows.slice().sort(function (a, b) {
        return asc ? String(a[key]).localeCompare(String(b[key]), "zh") : String(b[key]).localeCompare(String(a[key]), "zh");
      });
    }
    return rows;
  }

  function renderSenseTable() {
    var rows = senseFiltered();
    var tbody = $("sense-tbody");
    if (!rows.length) {
      tbody.innerHTML = SENSE_EMPTY_HTML;
    } else {
      tbody.innerHTML = rows.map(function (row) {
        var idx = senseData.indexOf(row);
        return "<tr>" +
          '<td><span class="sense-actions"><button class="icon-btn" type="button" data-act="detail" data-idx="' + idx + '" title="详情">' + SENSE_ICON_VIEW + "</button></span></td>" +
          '<td class="cell-mono">' + escapeHtml(row.ip) + "</td>" +
          '<td class="cell-mono">' + escapeHtml(row.mac || "—") + "</td>" +
          "<td>" + escapeHtml(row.name) + "</td>" +
          "<td>" + escapeHtml(row.summary) + "</td>" +
          "<td>" + escapeHtml(row.type) + "</td>" +
          "<td>" + escapeHtml(row.org) + "</td>" +
          "<td>" + escapeHtml(row.plane) + "</td>" +
          "<td>" + escapeHtml(row.zone) + "</td>" +
          "</tr>";
      }).join("");
    }
    paginateDialogTable("sense-tbody", "资产感知分页", undefined, true);
    document.querySelectorAll("#sense-modal .sense-sort").forEach(function (s) {
      s.classList.toggle("active", s.getAttribute("data-key") === senseState.sortKey);
    });
  }

  function renderSenseSummary() {
    var unknown = senseData.filter(function (r) { return r.isUnknown; }).length;
    $("sense-total-num").textContent = String(senseData.length);
    $("sense-formal-num").textContent = String(senseData.length - unknown);
    $("sense-unknown-num").textContent = String(unknown);
  }

  function openSenseModal() {
    renderSenseSummary();
    renderSenseTable();
    ui.open(senseModal, { onClose: closeSenseModal });
  }

  function closeSenseModal() {
    ui.close(senseModal);
  }

  $("btn-sense").addEventListener("click", openSenseModal);
  $("sense-modal-close").addEventListener("click", closeSenseModal);
  $("sense-modal-ok").addEventListener("click", closeSenseModal);
  senseModal.addEventListener("click", function (e) {
    if (e.target === senseModal) closeSenseModal();
  });

  // tab 切换
  $("sense-tabs").addEventListener("click", function (e) {
    var tab = e.target.closest ? e.target.closest(".sense-tab") : null;
    if (!tab) return;
    senseState.tab = tab.getAttribute("data-tab");
    document.querySelectorAll("#sense-tabs .sense-tab").forEach(function (t) {
      t.classList.toggle("active", t === tab);
    });
    renderSenseTable();
  });

  // 表头排序
  document.querySelectorAll("#sense-modal .sense-sort").forEach(function (s) {
    s.addEventListener("click", function () {
      var key = s.getAttribute("data-key");
      if (senseState.sortKey === key) {
        senseState.sortAsc = !senseState.sortAsc;
      } else {
        senseState.sortKey = key;
        senseState.sortAsc = true;
      }
      renderSenseTable();
    });
  });

  // 操作列：详情
  $("sense-tbody").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".icon-btn") : null;
    if (!btn || btn.getAttribute("data-act") !== "detail") return;
    var row = senseData[Number(btn.getAttribute("data-idx"))];
    if (row) openAmDetail(row, row.name, senseModal);
  });

  // 查询 / 重置 / 刷新 / 筛选
  $("sense-filter-query").addEventListener("click", function () {
    renderSenseTable();
    ui.notify("查询完成，共 " + senseFiltered().length + " 条数据", "success");
  });

  $("sense-filter-reset").addEventListener("click", function () {
    $("sense-filter-ip").value = "";
    $("sense-filter-type").value = "";
    $("sense-filter-org").value = "";
    $("sense-filter-plane").value = "";
    $("sense-filter-zone").value = "";
    $("sense-filter-keyword").value = "";
    renderSenseTable();
    ui.notify("筛选条件已重置", "success");
  });

  $("sense-refresh").addEventListener("click", function () {
    renderSenseTable();
    ui.notify("已刷新", "success");
  });

  $("sense-reset").addEventListener("click", function () {
    renderSenseTable();
    ui.notify("列表已重置", "success");
  });

  $("sense-toggle-filter").addEventListener("click", function () {
    var bar = $("sense-filter-bar");
    bar.style.display = bar.style.display === "none" ? "" : "none";
  });

  /* ---------- 检修计划弹窗 ---------- */

  var planModal = $("plan-modal");
  var planData = [];                    // 通用设备检修计划
  var PLAN_STATUS_META = {
    pending:    { text: "待执行", tag: "tag-warning" },
    running:    { text: "执行中", tag: "tag-info" },
    done:       { text: "已完成", tag: "tag-success" },
    cancelled:  { text: "已取消", tag: "tag-neutral" }
  };

  function planList() { return planData; }
  function setPlanList(arr) { planData = arr; }



  function renderPlanTable() {
    var list = planList();
    var tbody = $("plan-tbody");
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="12"><div class="empty-state plan-empty">' +
        '<div class="empty-icon"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 13 3 8.5"/><path d="m3 8.5 9-4.5 9 4.5V16l-9 4.5L3 16z"/><path d="M12 13v7.5"/></svg></div>' +
        '<div class="empty-title">暂无数据</div>' +
        "</div></td></tr>";
    } else {
      tbody.innerHTML = list.map(function (row, idx) {
        var meta = PLAN_STATUS_META[row.status] || PLAN_STATUS_META.pending;
        return "<tr>" +
          '<td class="align-center"><input class="checkbox plan-check" type="checkbox" data-idx="' + idx + '" aria-label="选择检修计划 ' + (idx + 1) + '"></td>' +
          '<td><span class="status-tag ' + meta.tag + '"><span class="status-dot"></span>' + meta.text + "</span></td>" +
          "<td>" + escapeHtml(row.name) + "</td>" +
          '<td class="cell-mono">' + escapeHtml(row.ip) + "</td>" +
          "<td>" + escapeHtml(row.type) + "</td>" +
          "<td>" + escapeHtml(row.region) + "</td>" +
          "<td>" + escapeHtml(row.zone) + "</td>" +
          '<td><span class="status-tag ' + (row.run === "在运" ? "tag-success" : "tag-warning") + '"><span class="status-dot"></span>' + row.run + "</span></td>" +
          '<td class="cell-mono">' + row.planStart + "</td>" +
          '<td class="cell-mono">' + row.planEnd + "</td>" +
          '<td class="cell-mono">' + (row.actualEnd || "—") + "</td>" +
          "<td>" + row.hours + " 小时</td>" +
          "</tr>";
      }).join("");
    }
    paginateDialogTable("plan-tbody", "检修计划分页", syncPlanCheckAll);
  }

  function syncPlanCheckAll() {
    var boxes = document.querySelectorAll("#plan-tbody tr:not([hidden]) .plan-check");
    var checked = document.querySelectorAll("#plan-tbody tr:not([hidden]) .plan-check:checked");
    var all = $("plan-check-all");
    all.disabled = !boxes.length;
    all.checked = boxes.length > 0 && checked.length === boxes.length;
    all.indeterminate = checked.length > 0 && checked.length < boxes.length;
  }

  function openPlanModal() {
    renderPlanTable();
    ui.open(planModal, { onClose: closePlanModal });
  }

  function closePlanModal() {
    ui.close(planModal);
  }

  $("btn-plan").addEventListener("click", function () {
    openPlanModal();
  });
  $("plan-modal-close").addEventListener("click", closePlanModal);
  $("plan-modal-ok").addEventListener("click", closePlanModal);
  planModal.addEventListener("click", function (e) {
    if (e.target === planModal) closePlanModal();
  });

  $("plan-refresh").addEventListener("click", function () {
    renderPlanTable();
    ui.notify("通用设备检修计划已刷新", "success");
  });

  // 重置：清空勾选与持续时间
  $("plan-reset").addEventListener("click", function () {
    document.querySelectorAll("#plan-tbody tr:not([hidden]) .plan-check:checked").forEach(function (c) { c.checked = false; });
    $("plan-duration").value = "";
    $("plan-hours").value = "0";
    syncPlanCheckAll();
    ui.notify("已重置", "success");
  });

  // 筛选：原型占位反馈
  $("plan-filter").addEventListener("click", function () {
    ui.notify("筛选暂不可用");
  });

  // 批量取消：需先勾选，取消后从列表移除
  $("plan-batch-cancel").addEventListener("click", function () {
    var list = planList();
    var checked = document.querySelectorAll("#plan-tbody tr:not([hidden]) .plan-check:checked");
    if (!list.length || !checked.length) {
      ui.notify("请先勾选要取消的检修计划", "success");
      return;
    }
    var idxSet = {};
    checked.forEach(function (c) { idxSet[c.getAttribute("data-idx")] = true; });
    setPlanList(list.filter(function (_, i) { return !idxSet[String(i)]; }));
    renderPlanTable();
    ui.notify("已取消 " + checked.length + " 条" + "通用设备" + "检修计划", "success");
  });

  // 持续时间：下拉与步进器联动
  $("plan-duration").addEventListener("change", function () {
    if (this.value) $("plan-hours").value = this.value;
  });
  $("plan-step-up").addEventListener("click", function () {
    $("plan-hours").value = (parseInt($("plan-hours").value, 10) || 0) + 1;
  });
  $("plan-step-down").addEventListener("click", function () {
    var v = (parseInt($("plan-hours").value, 10) || 0) - 1;
    $("plan-hours").value = v < 0 ? 0 : v;
  });

  // 全选/单选联动
  $("plan-check-all").addEventListener("change", function () {
    document.querySelectorAll("#plan-tbody tr:not([hidden]) .plan-check").forEach(function (c) { c.checked = this.checked; }, this);
    syncPlanCheckAll();
  });
  $("plan-tbody").addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("plan-check")) syncPlanCheckAll();
  });

  /* ---------- 初始化 ---------- */

  renderMetrics();
  renderTable();
  renderPlanTable();
  renderMaintTable();



  /* ---------- 节点信息管理弹窗（通用设备管理-操作列-节点管理） ---------- */

  var amNodeModal = $("am-node-modal");
  var amNodeEntryList = $("am-node-entry-list");
  var amNodeModalEmpty = $("am-node-modal-empty");
  var amNodeStore = {};   // 按资产名称暂存已保存节点，重新打开时回显

  function amSyncNodeEmpty() {
    amNodeModalEmpty.style.display = amNodeEntryList.children.length ? "none" : "";
  }

  function amCreateNodeEntry(data) {
    data = data || {};
    var entry = document.createElement("div");
    entry.className = "node-entry";
    entry.innerHTML =
      '<div class="node-entry-head">' +
        '<button class="entry-delete" type="button" title="删除节点" aria-label="删除节点">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>' +
        "</button>" +
        '<div class="node-entry-grid">' +
          '<div class="form-field"><label class="field-label">IP地址类型<span class="required-mark">*</span></label>' +
            '<select class="form-control" name="amNodeIpType">' +
              '<option value="IPV4"' + (data.ipType !== "IPV6" ? " selected" : "") + ">IPV4</option>" +
              '<option value="IPV6"' + (data.ipType === "IPV6" ? " selected" : "") + ">IPV6</option>" +
            "</select></div>" +
          '<div class="form-field"><label class="field-label">IP<span class="required-mark">*</span></label>' +
            '<input class="form-control" type="text" name="amNodeIp" placeholder="请填写IP" value="' + (data.ip || "") + '"></div>' +
          '<div class="form-field"><label class="field-label">MAC</label>' +
            '<input class="form-control" type="text" name="amNodeMac" placeholder="请填写MAC" value="' + (data.mac || "") + '"></div>' +
          '<div class="form-field"><label class="field-label">掩码</label>' +
            '<input class="form-control" type="text" name="amNodeMask" placeholder="请填写掩码" value="' + (data.mask != null ? data.mask : "24") + '"></div>' +
        "</div>" +
      "</div>" +
      '<div class="node-entry-row2">' +
        '<div class="form-field"><label class="field-label">网络接口</label>' +
          '<input class="form-control" type="text" name="amNodeNetIf" placeholder="请填写网络接口" value="' + (data.netIf || "") + '"></div>' +
      "</div>";

    entry.querySelector(".entry-delete").addEventListener("click", function () {
      entry.remove();
      amSyncNodeEmpty();
    });
    return entry;
  }

  function openAmNodeModal(assetLabel, trigger) {
    amNodeEntryList.innerHTML = "";
    var saved = amNodeStore[assetLabel] || [];
    if (!saved.length) {
      amNodeEntryList.appendChild(amCreateNodeEntry());   // 默认一条空白节点
    } else {
      saved.forEach(function (n) { amNodeEntryList.appendChild(amCreateNodeEntry(n)); });
    }
    amNodeModal.setAttribute("data-asset", assetLabel);
    amSyncNodeEmpty();
    ui.open(amNodeModal, { onClose: closeAmNodeModal, trigger: trigger });
  }

  function closeAmNodeModal() {
    ui.close(amNodeModal);
  }

  function amReadNodeEntries() {
    var list = [];
    amNodeEntryList.querySelectorAll(".node-entry").forEach(function (entry) {
      var get = function (name) {
        var el = entry.querySelector('[name="' + name + '"]');
        return el ? el.value.trim() : "";
      };
      list.push({ ipType: get("amNodeIpType"), ip: get("amNodeIp"), mac: get("amNodeMac"), mask: get("amNodeMask"), netIf: get("amNodeNetIf") });
    });
    return list;
  }

  $("am-btn-add-node").addEventListener("click", function () {
    amNodeEntryList.appendChild(amCreateNodeEntry());
    amSyncNodeEmpty();
  });

  $("am-node-modal-close").addEventListener("click", closeAmNodeModal);
  $("am-node-modal-cancel").addEventListener("click", closeAmNodeModal);
  amNodeModal.addEventListener("click", function (e) {
    if (e.target === amNodeModal) closeAmNodeModal();   // 点击遮罩关闭
  });

  $("am-node-modal-ok").addEventListener("click", function () {
    var invalid = false;
    amNodeEntryList.querySelectorAll('.node-entry input[name="amNodeIp"]').forEach(function (input) {
      input.style.borderColor = "";
      if (!input.value.trim()) {
        input.style.borderColor = "var(--color-error)";
        invalid = true;
      }
    });
    if (invalid) {
      ui.notify("请填写所有节点的 IP 地址", "error");
      return;
    }
    amNodeStore[amNodeModal.getAttribute("data-asset") || ""] = amReadNodeEntries();
    closeAmNodeModal();
    ui.notify("节点信息已保存", "success");
  });

  /* ---------- 通用设备详情弹窗：添加页全部信息 + 设备自身硬件信息 ---------- */

  var backFromAssetDetail;
  var amDetailModal = $("am-detail-modal");

  /* 硬件档案：按资产类型给出贴近实机的配置 */
  var AM_HW_PROFILE = {
    "服务器": {
      vendor: "浪潮", model: "NF5280M6", chassis: "2U 机架式",
      cpu: "Intel Xeon Silver 4314", cores: "16 核 × 2", domain: "网管服务器域",
      mem: [64, 128, 32], diskType: "SSD", diskCount: 2, diskCap: "960 GB",
      os: "麒麟 V10 SP2（Linux 5.10）", nicCount: 4, nicRate: "1000 Mbps",
      apps: [
        { name: "电力监控系统数据采集服务", ver: "3.2.1", port: "8080", state: "运行中" },
        { name: "主机安全防护 Agent", ver: "2.6.0", port: "—", state: "运行中" }
      ]
    },
    "网络安全监测装置": {
      vendor: "南瑞", model: "NARI-SM3000", chassis: "2U 机架式",
      cpu: "兆芯 ZX-C+ 6780A", cores: "8 核", domain: "网关网元域",
      mem: [32, 16, 64], diskType: "SSD", diskCount: 1, diskCap: "480 GB",
      os: "麒麟 V10 SP1（Linux 4.19）", nicCount: 6, nicRate: "1000 Mbps",
      apps: [
        { name: "网络安全监测装置主机程序", ver: "4.1.0", port: "2404", state: "运行中" },
        { name: "网络流量采集服务", ver: "1.9.3", port: "6343", state: "运行中" }
      ],
      devices: [
        { name: "网络安全监测装置", model: "NARI-SM3000", remark: "厂站侧监测装置" }
      ]
    },
    "网络设备": {
      vendor: "华为", model: "S5720-28X-SI", chassis: "1U 机架式",
      cpu: "ARM Cortex-A53", cores: "4 核", domain: "网关网元域",
      mem: [8, 16], diskType: "Flash", diskCount: 1, diskCap: "1 GB",
      os: "VRP V200R019C10", nicCount: 24, nicRate: "1000 Mbps"
    },
    "安防设备": {
      vendor: "启明星辰", model: "USG-6000", chassis: "2U 机架式",
      cpu: "Intel Xeon E-2224", cores: "4 核", domain: "网管服务器域",
      mem: [16, 32], diskType: "SSD", diskCount: 1, diskCap: "240 GB",
      os: "SecOS V5.6", nicCount: 8, nicRate: "1000 Mbps"
    },
    "SDH传输设备": {
      vendor: "华为", model: "OptiX OSN 9800", chassis: "21U 机架式（16 槽位）",
      cpu: "PowerPC P2020", cores: "2 核", domain: "网关网元域",
      mem: [4, 8], diskType: "Flash", diskCount: 1, diskCap: "2 GB",
      os: "TND2 V100R019C10", nicCount: 8, nicRate: "10 Gbps"
    }
  };

  function amMac(seed, k) {
    var hex = function (n) { return ("0" + (n % 256).toString(16)).slice(-2).toUpperCase(); };
    return "02:00:64:" + hex(seed * 7 + 11) + ":" + hex(k * 13 + 3) + ":" + hex(seed + k * 5);
  }

  /* 由资产行推导硬件明细（同一行结果稳定，不同行有差异） */
  function amHwOf(row) {
    var p = AM_HW_PROFILE[row.type] || AM_HW_PROFILE["服务器"];
    var i = Math.max(0, assetData.indexOf(row));
    var used = 30 + (i * 11) % 55;
    var disks = [];
    for (var d = 1; d <= p.diskCount; d++) {
      disks.push({
        name: p.diskCount > 1 ? "Disk " + d + (d === 1 ? "（系统盘）" : "（数据盘）") : "Disk 1（系统盘）",
        cap: p.diskCap,
        type: p.diskType,
        usage: Math.min(92, used + d * 6) + "%"
      });
    }
    var ifaces = [];
    var n = Math.min(p.nicCount, 4);
    for (var k = 0; k < n; k++) {
      ifaces.push({
        name: "eth" + k,
        rate: p.nicRate,
        mac: k === 0 && row.mac ? row.mac : amMac(i + 4, k),
        ip: k === 0 ? (row.ip || "—") : "—",
        state: k < 2 ? "UP" : "DOWN"
      });
    }
    return {
      p: p,
      mem: p.mem[i % p.mem.length],
      uptime: (12 + (i * 5) % 60) + " 天 " + ((i * 3) % 24) + " 小时",
      temp: 32 + (i % 6),
      disks: disks,
      ifaces: ifaces
    };
  }

  function amKvGrid(items) {
    return '<div class="detail-grid">' + items.map(function (it) {
      var val = it.tag
        ? '<span class="status-tag ' + it.tag.tag + '"><span class="status-dot"></span>' + it.tag.text + "</span>"
        : '<span class="detail-value' + (it.mono ? " is-mono" : "") + '">' +
          escapeHtml(it.value == null || it.value === "" ? "—" : it.value) + "</span>";
      return '<div class="detail-item' + (it.wide ? " is-wide" : "") + '">' +
        '<span class="detail-label">' + it.label + "</span>" + val + "</div>";
    }).join("") + "</div>";
  }

  function amDetailTable(headers, rows, emptyText, tableId) {
    if (!rows || !rows.length) {
      return '<div class="am-detail-empty">' + (emptyText || "暂无数据") + "</div>";
    }
    var out = '<table class="data-table am-detail-table"' + (tableId ? ' id="' + tableId + '"' : "") + "><thead><tr>";
    headers.forEach(function (h) { out += "<th>" + h + "</th>"; });
    out += "</tr></thead><tbody>";
    rows.forEach(function (r) {
      out += "<tr>";
      r.forEach(function (c) {
        out += "<td>" + (c === "" || c == null ? '<span class="cell-empty">—</span>' : escapeHtml(String(c))) + "</td>";
      });
      out += "</tr>";
    });
    return out + "</tbody></table>";
  }

  function openAmDetail(row, label, parentLayer) {
    if (!row) return;
    label = label || row.name || row.id;
    var hw = row.manuallyAdded || parentLayer ? null : amHwOf(row);
    var p = hw?.p || { model: row.model, domain: row.deviceDomain };
    var sMeta = STATUS_META[row.status] || STATUS_META.registered;
    var oTag = OP_META[row.op] || "tag-neutral";

    var html = "";

    /* 顶部：设备名称 + 状态 */
    html += '<div class="am-detail-head">' +
      '<span class="am-detail-name">' + escapeHtml(label) + "</span>" +
      '<span class="status-tag ' + sMeta.tag + '"><span class="status-dot"></span>' + sMeta.text + "</span>" +
      '<span class="status-tag ' + oTag + '"><span class="status-dot"></span>' + escapeHtml(row.op || "预接入") + "</span>" +
      "</div>";

    /* 基本信息（对应添加页「基本信息」） */
    html += '<div class="detail-section-title">基本信息</div>' + amKvGrid([
      { label: "资产名称", value: row.name, wide: true },
      { label: "资产简称", value: row.shortName },
      { label: "备注", value: row.remark },
      { label: "资产编号", value: row.id, mono: true, wide: true },
      { label: "序列号 SN", value: row.sn },
      { label: "数据来源", value: row.source }
    ]);

    /* 所属信息 */
    html += '<div class="detail-section-title">所属信息</div>' + amKvGrid([
      { label: "所属区域", value: row.region },
      { label: "调度机构", value: row.org }
    ]);

    /* 设备信息 */
    html += '<div class="detail-section-title">设备信息</div>' + amKvGrid([
      { label: "资产类型", value: row.type },
      { label: "资产品牌", value: row.brand },
      { label: "资产型号", value: p.model }
    ]);

    /* 管理信息 */
    html += '<div class="detail-section-title">管理信息</div>' + amKvGrid([
      { label: "设备域", value: p.domain, wide: true },
      { label: "安全区", value: row.zone },
      { label: "关键基础设施", value: row.critical },
      { label: "是否国产设备", value: row.domestic },
      { label: "资产重要性等级", value: row.level }
    ]);

    /* 网络信息 */
    html += '<div class="detail-section-title">网络信息</div>' + amKvGrid([
      { label: "管理 IP", value: row.ip, mono: true },
      { label: "MAC 地址", value: row.mac, mono: true },
      { label: "网络类型", value: row.netType },
      { label: "运行方式", value: row.runMode }
    ]);

    /* 节点信息：优先取节点管理弹窗保存的数据 */
    var nodes = amNodeStore[label];
    if (!nodes) nodes = row.ip ? [{ ipType: row.ip.includes(":") ? "IPV6" : "IPV4", ip: row.ip, mac: row.mac }] : [];
    html += '<div class="detail-section-title">节点信息</div>' +
      amDetailTable(["IP地址类型", "IP", "MAC", "掩码", "网络接口"],
        nodes.map(function (n) { return [n.ipType, n.ip, n.mac, n.mask, n.netIf]; }),
        "暂无节点信息", "am-detail-node-table");

    /* 应用信息 */
    html += '<div class="detail-section-title">应用信息</div>' +
      amDetailTable(["应用名称", "版本", "端口", "运行状态"],
        (p.apps || []).map(function (a) { return [a.name, a.ver, a.port, a.state]; }),
        "暂无应用信息", "am-detail-app-table");

    /* 装置信息 */
    html += '<div class="detail-section-title">装置信息</div>' +
      amDetailTable(["装置名称", "装置型号", "装置 IP", "备注"],
        row.devices ? row.devices.map(function (d) { return [d.deviceName, d.deviceModel, d.deviceIp, d.deviceRemark]; }) : (p.devices || []).map(function (d) { return [d.name, d.model, row.ip, d.remark]; }),
        "暂无装置信息", "am-detail-device-table");

    if (hw) {
      /* 设备自身硬件信息 */
      html += '<div class="detail-section-title">设备硬件信息</div>' + amKvGrid([
        { label: "设备序列号", value: row.sn || ("SN" + String(row.id).slice(-8)), mono: true, wide: true },
        { label: "硬件厂商", value: p.vendor },
        { label: "硬件型号", value: p.model },
        { label: "机箱规格", value: p.chassis },
        { label: "CPU 型号", value: p.cpu, wide: true },
        { label: "CPU 核数", value: p.cores },
        { label: "内存容量", value: hw.mem + " GB" },
        { label: "磁盘容量", value: p.diskCap + " " + p.diskType + " × " + p.diskCount },
        { label: "网卡数量", value: p.nicCount + " 个" },
        { label: "操作系统/固件", value: p.os },
        { label: "连续运行时长", value: hw.uptime },
        { label: "进风温度", value: hw.temp + " ℃" },
        { label: "电源状态", value: "双电源 · 正常" },
        { label: "风扇状态", value: "正常" }
      ]);

      /* 存储与网口明细 */
      html += '<div class="detail-2col">' +
        "<div>" +
          '<div class="am-detail-subtitle">存储设备</div>' +
          amDetailTable(["磁盘", "容量", "类型", "使用率"],
            hw.disks.map(function (d) { return [d.name, d.cap, d.type, d.usage]; }), "暂无存储信息", "am-detail-disk-table") +
        "</div>" +
        "<div>" +
          '<div class="am-detail-subtitle">网络接口（前 4 个）</div>' +
          amDetailTable(["网口", "速率", "MAC", "IP", "状态"],
            hw.ifaces.map(function (f) { return [f.name, f.rate, f.mac, f.ip, f.state]; }), "暂无网络接口信息", "am-detail-nic-table") +
        "</div>" +
        "</div>";
    }
    $("am-detail-body").innerHTML = html;
    amDetailModal.setAttribute("data-name", label);
    if (parentLayer) backFromAssetDetail = ui.drill(parentLayer, amDetailModal);
    else {
      backFromAssetDetail = null;
      ui.open(amDetailModal, { onClose: closeAmDetail });
    }
    layers.paginateTables($("am-detail-body"));
  }

  function closeAmDetail() {
    if (backFromAssetDetail) backFromAssetDetail();
    else ui.close(amDetailModal);
    backFromAssetDetail = null;
  }

  $("am-detail-close").addEventListener("click", closeAmDetail);
  $("am-detail-close2").addEventListener("click", closeAmDetail);
  amDetailModal.addEventListener("click", function (e) {
    if (e.target === amDetailModal) closeAmDetail();   // 点击遮罩关闭
  });

  $("asset-add-form").addEventListener("resource-asset-submit", function (event) {
    var values = event.detail;
    var key = ++nextKey;
    if (assetData.some(function (row) { return row.name === values.assetName; })) {
      ui.notify("台账已存在同名资产", "error");
      event.preventDefault();
      return;
    }
    var node = values.nodes[0];
    var stamp = amNowText();
    assetData.unshift({
      key: key, id: "RM-" + String(key).padStart(5, "0"), sn: "", survey: false,
      name: values.assetName, shortName: values.assetShortName, ip: node?.ip || "", mac: node?.mac || "",
      type: values.deviceType, brand: values.brand, org: values.dispatchOrg, region: values.region,
      zone: values.securityZone, level: values.importanceLevel, critical: values.criticalInfra, netType: "",
      createdAt: stamp, updatedAt: stamp, source: "手工录入", status: "unconfirmed", op: "预接入",
      model: values.model, deviceDomain: values.deviceDomain, domestic: values.domestic, remark: values.assetRemark, devices: values.devices, manuallyAdded: true
    });
    if (values.nodes.length) amNodeStore[values.assetName] = values.nodes;
    $("btn-filter-reset").click();
    renderMetrics();
  });
})();
