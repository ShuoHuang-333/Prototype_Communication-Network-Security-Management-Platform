/* 网管台账快照，与资源管理内的传输设备画像共用。 */
(function () {
  "use strict";
  var NMS_SYSTEMS = [
    { name: "华为 U2000 传输网管",     vendor: "华为",     ver: "V200R019C10", ip: "10.180.20.11", port: "31943", proto: "TL1",  ne: 1286, last: "2026-09-15 10:20:03", status: "success", nb: "up" },
    { name: "中兴 ZXONM 传输网管",     vendor: "中兴",     ver: "V3.20.10",    ip: "10.180.20.12", port: "8080",  proto: "SNMP", ne: 942,  last: "2026-09-15 02:11:35", status: "success", nb: "up" },
    { name: "烽火 OTN 传输网管",       vendor: "烽火",     ver: "V2.5.1",      ip: "10.180.20.13", port: "31943", proto: "TL1",  ne: 536,  last: "2026-09-15 10:20:05", status: "success", nb: "up" },
    { name: "上海贝尔 1350OMS 网管",   vendor: "上海贝尔", ver: "V6.1.2",      ip: "10.180.20.14", port: "443",   proto: "REST", ne: 0,    last: "2026-09-15 03:02:18", status: "error", nb: "down" },
    { name: "华为 U2000 备用网管",     vendor: "华为",     ver: "V200R018C00", ip: "10.180.20.21", port: "31943", proto: "TL1",  ne: 0,    last: "2026-09-14 18:40:12", status: "pending", nb: "down" },
    { name: "中兴 ZXONM 备用网管",     vendor: "中兴",     ver: "V3.20.10",    ip: "10.180.20.22", port: "8080",  proto: "SNMP", ne: 0,    last: "—",                   status: "pending", nb: "down" }
  ];
  /* CORBA 北向接口网管系统属性补充：网管标识/类型/友好名称 + 附加信息（位置、
     管理网元数量、可管网元数量；网管地址由既有 ip 字段承担，不另设）。 */
  var NMS_LOCATIONS = ["省通信调度中心网管机房", "省检修中心通信机房", "省通信调度中心网管机房", "省通信调度中心网管机房", "省检修中心通信机房", "省检修中心通信机房"];
  var NMS_ABBR = ["U2000", "ZXONM", "OTNM", "1350OMS", "U2000B", "ZXONMB"];
  NMS_SYSTEMS.forEach(function (s, i) {
    s.emsId = "EMS-" + NMS_ABBR[i % NMS_ABBR.length] + "-" + (i < 9 ? "0" + (i + 1) : i + 1);
    s.nmsType = s.name.indexOf("备用") > -1 ? "备份网管" : "传输综合网管（SDH/OTN）";
    s.friendly = "省干 " + s.vendor + s.nmsType.replace("传输综合网管", "传输") + (s.name.indexOf("备用") > -1 ? "备" : "");
    s.location = NMS_LOCATIONS[i % NMS_LOCATIONS.length];
    s.managedNe = s.ne + [214, 158, 96, 0, 0, 0][i % 6];
    s.capNe = s.managedNe + 500 + (i % 3) * 120;
  });

  window.ResourceManagementNms = Object.freeze(NMS_SYSTEMS);
}());
