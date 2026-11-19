/*
 * 画像的固定前端行为集合。没有设备采集、实时发现、规则分析或后端写入。
 * 模型依据：系列规范第2部分表151、159、178、188、192、193、199、204、
 * 205，及组件表10、26、29、32、41、50、附录A.3、B.28、C.1。
 * 组件记录为明确配置的场景实例；所属资产只使用本次传入的现有资产。
 * CODE是模型类型，recordId是界面记录键；上报设备身份与SOURCE位掩码分开。
 * 仅为下文明确编制的固定场景配置LBL；其余保留未分析，不由告警数或ER补标签。
 */
(function () {
  "use strict";

  const REPORTING_DEVICE_NAME = "二代监测装置高性能版";
  const CATEGORIES = ["物理硬件类", "系统软件类", "网络通信类", "业务应用类", "连接行为", "复合行为"];
  const LEGACY_NETWORK_ACTIONS = { 0: "通信建立", 1: "通信发现", 2: "通信持续", 3: "通信断开", 4: "通信超时", 5: "通信阻断" };
  // 按实际DOCX逐表提取：英文全名和缩写都可读取，不修改调用者的EXT对象。
  const EXT_SCHEMAS = {"0x0101":[],"0x0102":[],"0x0103":[],"0x0104":[],"0x0105":[],"0x0106":[],"0x0107":[],"0x0108":[],"0x0109":[{"label":"恢复时间","field":"TIME_T0_RECOVER","key":"TTR","required":false},{"label":"状态类型","field":"STATUS_TYPE","key":"STYPE","required":true},{"label":"异常描述","field":"DESR","key":"DESR","required":false}],"0x0201":[],"0x0202":[],"0x0203":[],"0x0204":[{"label":"变更前组名","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0205":[],"0x0206":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false},{"label":"变更命令","field":"CHANGE_CMD","key":"CHCMD","required":false}],"0x0207":[{"label":"阻断来源IP","field":"BLOCK_IP","key":"BLKIP","required":false}],"0x0208":[],"0x0209":[],"0x020a":[{"label":"可移动存储设备标识","field":"REMOVABLE","key":"RABLE","required":false}],"0x020b":[],"0x020c":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x020d":[],"0x020e":[],"0x020f":[],"0x0210":[],"0x0211":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0212":[],"0x0213":[{"label":"来源文件名","field":"SRC_FILE_NAME","key":"SFNAME","required":true},{"label":"来源文件目录","field":"SRC_FILE_DIR","key":"SFDIR","required":true},{"label":"拷贝方向","field":"COPY_DIRECTION","key":"CP_DIR","required":false}],"0x0214":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0215":[{"label":"变更前文件HASH","field":"PRE_FILE_HASH","key":"PREHASH","required":false},{"label":"变更内容","field":"DIFF_VALUE","key":"DIFFVA","required":false}],"0x0216":[],"0x0217":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0218":[{"label":"阻断来源IP","field":"BLOCK_IP","key":"BLKIP","required":false}],"0x0219":[{"label":"系统调用名","field":"SYSTEM_CALL_NAME","key":"SYSCALL","required":true}],"0x021a":[],"0x021b":[{"label":"阻断来源IP","field":"BLOCK_IP","key":"BLKIP","required":false}],"0x021c":[{"label":"操作目录","field":"OPERATION_DIR","key":"OPPATH","required":false},{"label":"操作指令","field":"OPERATION_CMD","key":"OPCMD","required":false},{"label":"操作终端","field":"OPERATION_TTY","key":"OPTTY","required":false},{"label":"操作用户","field":"OPERATION_USER","key":"OPUSER","required":false}],"0x021d":[{"label":"恢复时间","field":"TIME_T0_RECOVER","key":"TTR","required":false},{"label":"状态类型","field":"STATUS_TYPE","key":"STYPE","required":true},{"label":"判定阈值","field":"THRESHOLD","key":"TH","required":false},{"label":"异常描述","field":"DESR","key":"DESR","required":false}],"0x0302":[],"0x0303":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0304":[{"label":"阻断来源IP","field":"BLOCK_IP","key":"BLKIP","required":false}],"0x0305":[],"0x0306":[{"label":"应用类型","field":"OPER_APP","key":"OAPP","required":true},{"label":"应用账号","field":"APP_ACCOUNT","key":"ACCOUNT","required":false},{"label":"操作类型","field":"OPER_TYPE","key":"OPTYPE","required":true},{"label":"操作子类型","field":"OPER_SUBTYPE","key":"OPSTYPE","required":true},{"label":"操作内容","field":"DESR","key":"DESR","required":false}],"0x0307":[{"label":"变更前","field":"PRE_VALUE","key":"PREVA","required":false}],"0x0308":[],"0x0309":[{"label":"恢复时间","field":"TIME_T0_RECOVER","key":"TTR","required":false},{"label":"状态类型","field":"STATUS_TYPE","key":"STYPE","required":true},{"label":"异常描述","field":"DESR","key":"DESR","required":false}],"0x0401":[],"0x0402":[{"label":"应用类型","field":"OPER_APP","key":"OAPP","required":true},{"label":"应用账号","field":"APP_ACCOUNT","key":"ACCOUNT","required":false},{"label":"操作类型","field":"OPER_TYPE","key":"OPTYPE","required":true},{"label":"操作子类型","field":"OPER_SUBTYPE","key":"OPSTYPE","required":true}],"0x0403":[{"label":"异常原因","field":"ERROR_REASON","key":"EREASON","required":false}],"0x0404":[{"label":"恢复时间","field":"TIME_T0_RECOVER","key":"TTR","required":false},{"label":"状态类型","field":"STATUS_TYPE","key":"STYPE","required":true},{"label":"异常描述","field":"DESR","key":"DESR","required":false}],"0x0501":[{"label":"节点唯一标识","field":"ATAG","key":"ATAG","required":true},{"label":"设备类型","field":"TYPE","key":"TYPE","required":true},{"label":"确认状态","field":"CONFIRM","key":"CONFIRM","required":true}],"0x0502":[],"0x0503":[{"label":"访问标识","field":"SESSION_UNIQUE_ID","key":"SESSEQ","required":false},{"label":"源进程标识","field":"SRC_PROCESS_ID","key":"SPRID","required":false},{"label":"源进程PID","field":"SRC_PID","key":"SPID","required":false},{"label":"源进程关联可执行文件标识","field":"SRC_EID","key":"SEID","required":false},{"label":"源进程名","field":"SRC_PNAME","key":"SPNM","required":false},{"label":"源进程可执行文件全路径","field":"SRC_EXE_DIR","key":"SEXEDIR","required":false},{"label":"源进程启动参数","field":"SRC_START_PARAM","key":"SSPARAM","required":false},{"label":"源进程启动时间","field":"SRC_START_TIME","key":"SSTIME","required":false},{"label":"目的进程标识","field":"DST_PROCESS_ID","key":"DPRID","required":false},{"label":"目的进程PID","field":"DST_PID","key":"DPID","required":false},{"label":"目的进程关联可执行文件标识","field":"DST_EID","key":"DEID","required":false},{"label":"目的进程名","field":"DST_PNAME","key":"DPNM","required":false},{"label":"目的可执行文件全路径","field":"DST_EXE_DIR","key":"DEXEDIR","required":false},{"label":"目的进程启动参数","field":"DST_START_PARAM","key":"DSPARAM","required":false},{"label":"目的进程启动时间","field":"DST_START_TIME","key":"DSTIME","required":false},{"label":"链路层协议","field":"LINK_PROTO","key":"LPROTO","required":false},{"label":"网络层协议","field":"NET_PROTO","key":"NPROTO","required":false},{"label":"传输层协议","field":"TRANS_PROTO","key":"TPROTO","required":false},{"label":"应用层协议","field":"APP_PROTO","key":"APROTO","required":false},{"label":"目的端收包总数","field":"TO_SERVER_PKT","key":"TOSPKT","required":false},{"label":"源端收包总数","field":"TO_CLIENT_PKT","key":"TOCPKT","required":false},{"label":"目的端收包总字节数","field":"TO_SERVER_BYTES","key":"TOSBYTE","required":false},{"label":"源端收包总字节数","field":"TO_CLIENT_BYTES","key":"TOCBYTE","required":false},{"label":"描述","field":"DESR","key":"DESR","required":false}],"0x0504":[{"label":"访问标识","field":"SEESION_UNIQUE_ID","key":"SESSEQ","required":false},{"label":"传输协议","field":"FILE_PROTOCOL","key":"FILEPROTO","required":false},{"label":"源端口","field":"SOURCE_PORT","key":"SRCPORT","required":false},{"label":"目的端口","field":"DEST_PORT","key":"DSTPORT","required":false},{"label":"传输账号","field":"TRANSFER_ACCOUNT","key":"TRANSACCOUT","required":false},{"label":"传输文件名","field":"FILE_NAME","key":"FNAME","required":false},{"label":"文件hash","field":"HASH","key":"HASH","required":false},{"label":"传输文件大小","field":"TRANS_FILE_SIZE","key":"TSSIZE","required":false},{"label":"单位","field":"UNIT","key":"UNIT","required":false}],"0x0505":[],"0x0506":[],"0x1000":[{"label":"生成时间","field":"CREAT_TIME","key":"CREATT","required":true},{"label":"最新时间","field":"LATEST_TIME","key":"LATEST","required":true},{"label":"属性列表","field":"ATTR_LIST","key":"ATTRL","required":false},{"label":"关联行为","field":"BEHAVIOR_LIST","key":"BLIST","required":false}]};

  function list(value) { return value instanceof Map ? Array.from(value.values()) : Array.isArray(value) ? value : []; }
  function pad(value) { return String(value).padStart(2, "0"); }
  function valid(value) { return value != null && value !== "" && value !== "未取得" && value !== "—"; }
  function assetName(asset) { return asset && (asset.name || asset.label || asset.id) || "未取得"; }
  function assetKey(asset) { return asset && (asset.id || asset.gid || asset.GID || asset.deviceInfo?.assetId || asset.assetId); }
  function gid(asset) { return asset && (asset.gid || asset.GID || asset.deviceInfo?.assetId || asset.assetId || asset.id); }
  function ip(asset) { return asset && (asset.networkInfo?.managementIp || asset.ip || asset.IP) || ""; }
  function endpoint(asset) {
    const value = {};
    if (valid(gid(asset))) value.GID = String(gid(asset));
    if (valid(ip(asset))) value.IP = ip(asset);
    return value;
  }
  function codeOf(value) {
    const raw = value && typeof value === "object" ? value.CODE == null ? value.code : value.CODE : value;
    const number = typeof raw === "number" || /^(?:0x[\da-f]+|\d+)$/i.test(String(raw)) ? Number(raw) : NaN;
    return Number.isInteger(number) && number >= 0 && number <= 0xffff ? "0x" + number.toString(16).padStart(4, "0") : "";
  }
  function getCategory(value) {
    const code = codeOf(value), number = Number(code);
    if (number >= 0x0101 && number <= 0x0109) return CATEGORIES[0];
    if (number >= 0x0201 && number <= 0x021d) return CATEGORIES[1];
    if (number >= 0x0301 && number <= 0x0309) return CATEGORIES[2];
    if (number >= 0x0401 && number <= 0x0404) return CATEGORIES[3];
    if (number >= 0x0501 && number <= 0x0506) return CATEGORIES[4];
    if (number >= 0x1000 && number <= 0xffff) return CATEGORIES[5];
    return "未取得";
  }

  // SM3用于固定组件标识，符合表41“接口名、接口MAC地址计算SM3”的定义。
  function rotate(value, bits) { bits &= 31; return (value << bits | value >>> (32 - bits)) >>> 0; }
  function sm3(text) {
    const bytes = Array.from(unescape(encodeURIComponent(String(text))), function (char) { return char.charCodeAt(0); });
    const bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let shift = 56; shift >= 0; shift -= 8) bytes.push(shift >= 32 ? 0 : bitLength >>> shift & 255);
    const hash = [0x7380166f,0x4914b2b9,0x172442d7,0xda8a0600,0xa96f30bc,0x163138aa,0xe38dee4d,0xb0fb0e4e];
    for (let offset = 0; offset < bytes.length; offset += 64) {
      const words = [], expanded = [];
      for (let index = 0; index < 16; index++) words[index] = (bytes[offset + index * 4] << 24 | bytes[offset + index * 4 + 1] << 16 | bytes[offset + index * 4 + 2] << 8 | bytes[offset + index * 4 + 3]) >>> 0;
      for (let index = 16; index < 68; index++) {
        const value = (words[index - 16] ^ words[index - 9] ^ rotate(words[index - 3], 15)) >>> 0;
        words[index] = (value ^ rotate(value, 15) ^ rotate(value, 23) ^ rotate(words[index - 13], 7) ^ words[index - 6]) >>> 0;
      }
      for (let index = 0; index < 64; index++) expanded[index] = words[index] ^ words[index + 4];
      let [a,b,c,d,e,f,g,h] = hash;
      for (let index = 0; index < 64; index++) {
        const a12 = rotate(a,12), ss1 = rotate((a12 + e + rotate(index < 16 ? 0x79cc4519 : 0x7a879d8a,index)) >>> 0,7);
        const ff = index < 16 ? a ^ b ^ c : a & b | a & c | b & c;
        const gg = index < 16 ? e ^ f ^ g : e & f | ~e & g;
        const tt1 = (ff + d + (ss1 ^ a12) + expanded[index]) >>> 0;
        const tt2 = (gg + h + ss1 + words[index]) >>> 0;
        d = c; c = rotate(b,9); b = a; a = tt1;
        h = g; g = rotate(f,19); f = e; e = (tt2 ^ rotate(tt2,9) ^ rotate(tt2,17)) >>> 0;
      }
      [a,b,c,d,e,f,g,h].forEach(function (value,index) { hash[index] = (hash[index] ^ value) >>> 0; });
    }
    return hash.map(function (value) { return value.toString(16).padStart(8,"0"); }).join("");
  }
  function fixedTime(index, slot) { return "2026-10-" + pad(16 + (index + slot * 2) % 7) + " " + pad(8 + (index * 3 + slot * 2) % 13) + ":" + pad((index * 7 + slot * 11) % 60) + ":00"; }
  function componentBase(time, source) { return { CREATET: time, UPDATET: time, SOURCE: source }; }
  function fixtureMac(asset) {
    const given = asset.MAC || asset.mac || asset.networkInfo?.mac;
    if (valid(given)) return given;
    const digest = sm3("mac:" + assetKey(asset));
    return "02:" + digest.slice(0,10).match(/../g).join(":");
  }
  function interfaceName(asset) { return /交换机|路由器|网元/.test(asset.type || "") ? "GigabitEthernet1/0/1" : "eth0"; }
  function networkInterface(asset, time, status) {
    const name = interfaceName(asset);
    const mac = fixtureMac(asset), value = Object.assign(componentBase(time,1), { IFID: sm3(name + mac), ETHID: mac, IFNM: name, CLASS: 1, LINKSTA: status || 2, MAC: mac, TYPE: 1 });
    if (valid(ip(asset))) value.IP = [{ IP: ip(asset), MASK: "255.255.255.0" }];
    return value;
  }
  function process(asset,time,name,index) {
    const path = "/usr/sbin/" + name, pid = String(1200 + index * 17);
    return Object.assign(componentBase(time,1), { PRID: sm3(gid(asset) + path + pid + time.slice(0,10)), PID: pid, NAME: name, FNAME: path, STIME: time, USER: "operator", WDIR: "/usr/sbin" });
  }
  function session(source,target,time,index) {
    const value = Object.assign(componentBase(time,1), { SESSID: sm3([gid(source),ip(source),22000 + index,gid(target),ip(target),22,time.slice(0,13),"operator"].join("|")), LUNAME: "operator", LMETHOD: source === target ? 2 : 5, SGID: String(gid(source)), DGID: String(gid(target)), SPORT: 22000 + index, DPORT: 22, SSTAT: 1, TNUM: "pts/" + index % 4, LTIME: time });
    if (valid(ip(source))) value.SIP = ip(source);
    if (valid(ip(target))) value.DIP = ip(target);
    return value;
  }
  function application(asset,time,index) {
    const name = /网管终端/.test(asset.type || "") ? "网管客户端" : /网管服务器/.test(asset.type || "") ? "传输网管服务" : "业务管理服务";
    return Object.assign(componentBase(time,1), { APPID: "A000000BAPP" + String(index + 1).padStart(5,"0"), NAME: name, TYPE: 90, STYPE: "BAPP", STATUS: 2, STIME: time });
  }
  function record(scope,asset,code,time,type,result,subject,object,ext,suffix) {
    const value = { recordId: "PB-" + scope + "-" + assetKey(asset) + "-" + code.slice(2) + "-" + (suffix || "1"), CODE: code, TIME: time, SUB: subject, TYPE: type, RET: { ER: result }, SOURCE: 1, EXT: ext || {}, subjectAssetId: assetKey(asset), subjectName: assetName(asset), reportingDeviceName: REPORTING_DEVICE_NAME, _frontendScenario: true };
    if (object) { value.OBJ = object; value.objectAssetId = assetKey(asset); value.objectName = assetName(asset); }
    return value;
  }

  // 用户授权的固定标签场景。以下为逐项编制的规则命中，不由ER或告警数推导。
  // C.2使用S/L/R；D.1包含运行风险与行为特征，标签本身不等于恶意结论。
  function curateRiskFixtures(records) {
    const latest = records.slice().sort(function (a,b) { return b.TIME.localeCompare(a.TIME) || a.recordId.localeCompare(b.recordId); });
    const cases = [
      { code:"T0103-006", key:"node-offline", basis:"固定节点下线事件", match:function (item) { return item.CODE === "0x0502" && item.TYPE === 1; } },
      { code:"T0803-000", key:"network-configuration-query", basis:"固定会话指令ip addr show", match:function (item) { return item.CODE === "0x021c" && item.EXT.OPCMD === "ip addr show"; } },
      { code:"T0801-000", key:"system-service-query", basis:"固定会话指令systemctl status network", match:function (item) { return item.CODE === "0x021c" && item.EXT.OPCMD === "systemctl status network"; } }
    ];
    cases.forEach(function (item) {
      // 每类仅选最近三条既有事件，便于首屏检视，不改变事件时间或记录身份。
      latest.filter(item.match).slice(0,3).forEach(function (found) {
        found.RET.LBL = [{ S:"RL", L:item.code, R:sm3("fixed-portrait-rule:" + item.key).slice(0,32) }];
        found._riskFixture = { rule:item.key, basis:item.basis, sourceBasis:"用户授权的固定前端标签配置" };
      });
    });

    // 单独配置四组固定访问允许关系，明确保存允许对象与本次对象；
    // 仅此处配置的偏离场景使用D.1 T0203-001，不把所有网络访问都视为越基线。
    // 允许对象也必须来自当前集合的现有资产，不假造真实白名单或规则执行结果。
    const accesses = latest.filter(function (item) { return item.CODE === "0x0503" && valid(item.subjectAssetId) && valid(item.objectAssetId) && item.SUB && item.OBJ; });
    const configuredPairs = new Set();
    accesses.forEach(function (found) {
      if (configuredPairs.size >= 4) return;
      const pair = String(found.subjectAssetId) + "\u0000" + String(found.objectAssetId);
      if (configuredPairs.has(pair)) return;
      const allowed = accesses.find(function (item) { return item.objectAssetId !== found.objectAssetId && item.objectAssetId !== found.subjectAssetId; });
      if (!allowed) return;
      configuredPairs.add(pair);
      found.RET.LBL = [{ S:"BL", L:"T0203-001" }];
      found._riskFixture = {
        rule:"fixed-network-access-baseline",
        basis:"固定允许对象集合不含本条网络访问的实际目的资产",
        sourceBasis:"用户授权的固定前端访问基线配置；未运行真实分析引擎",
        baseline:{
          dimension:"源资产与目的资产允许关系",
          sourceAssetId:found.subjectAssetId,
          source:Object.assign({},found.SUB),
          allowedObjects:[Object.assign({ assetId:allowed.objectAssetId },allowed.OBJ)],
          actualObject:Object.assign({ assetId:found.objectAssetId },found.OBJ)
        }
      };
    });
    records.filter(function (item) { return !Object.prototype.hasOwnProperty.call(item.RET,"LBL") && (item.CODE === "0x0212" || item.CODE === "0x0303" || item.CODE === "0x0503"); }).slice(0,4).forEach(function (item) {
      item.RET.LBL = [];
      item._riskFixture = { rule:"fixed-unmatched", basis:"固定分析未匹配场景" };
    });
    return records;
  }
  function assignNumericRecordIds(records) {
    const used = new Map();
    // 先按原键排序，使极少见的截断哈希冲突也按固定顺序加盐解决。
    records.slice().sort(function (a,b) { return a.recordId.localeCompare(b.recordId); }).forEach(function (item) {
      const legacyKey = item.recordId;
      let salt = 0, value;
      do {
        const key = "portrait-behavior:" + legacyKey + (salt ? ":collision:" + salt : "");
        value = BigInt("0x" + sm3(key).slice(0,16)).toString(10).padStart(20,"0");
        salt++;
      } while (used.has(value) && used.get(value) !== legacyKey);
      used.set(value,legacyKey);
      item.legacyRecordId = legacyKey;
      item.recordId = value;
    });
    return records;
  }

  function getRecords(assets,links,site) {
    assets = list(assets).filter(function (asset) { return asset && !asset.missing && !asset.isMissing && !asset.placeholder && valid(assetKey(asset)); });
    const scope = typeof site === "string" ? site : site && site.id || assets[0]?.siteId || "space", lookup = new Map(), records = [];
    assets.forEach(function (asset) { [asset.id,asset.templateId,asset.gid,asset.GID,asset.deviceInfo?.assetId,asset.assetId].filter(valid).forEach(function (key) { lookup.set(String(key),asset); }); });
    list(links).filter(function (link) { return link && link.kind !== "monitor"; }).forEach(function (link,edgeIndex) {
      const source = lookup.get(String(link.sourceId || link.source || link.from)), target = lookup.get(String(link.targetId || link.target || link.to));
      if (!source || !target || source === target) return;
      [1,0,2].forEach(function (type,actionIndex) {
        const time = fixedTime(edgeIndex,actionIndex), sub = endpoint(source), obj = endpoint(target);
        records.push({ recordId: "PB-" + scope + "-" + pad(edgeIndex + 1) + "-" + (actionIndex + 1), CODE: "0x0503", TIME: time, SUB: sub, OBJ: obj, TYPE: type, RET: { ER: 0 }, SOURCE: 0x0400,
          EXT: { SESSEQ: sm3(scope + ":" + edgeIndex + ":" + actionIndex).slice(0,32), NPROTO: "IPv4", TPROTO: "TCP", TOSPKT: type === 0 ? 0 : 12 + edgeIndex * 3, TOCPKT: type === 0 ? 0 : 10 + edgeIndex * 2, TOSBYTE: type === 0 ? 0 : 1024 + edgeIndex * 128, TOCBYTE: type === 0 ? 0 : 768 + edgeIndex * 96 },
          subjectAssetId: assetKey(source), objectAssetId: assetKey(target), subjectName: assetName(source), objectName: assetName(target), reportingDeviceName: REPORTING_DEVICE_NAME, _frontendScenario: true,
          description: LEGACY_NETWORK_ACTIONS[type] + "成功；源 IP：" + (sub.IP || "未取得") + "；目的 IP：" + (obj.IP || "未取得") + "。" });
      });
    });
    assets.forEach(function (asset,index) {
      const physicalTime = fixedTime(index,3), portMac = fixtureMac(asset);
      const physical = Object.assign(componentBase(physicalTime,1), { ETHID: portMac, NAME: interfaceName(asset), MAC: portMac, ETHTYP: 1, CONCSTA: index % 3 === 0 ? 2 : 1 });
      records.push(record(scope,asset,"0x0108",physicalTime,index % 3 === 0 ? 1 : 0,0,physical,null,{}));
      const changeTime = fixedTime(index,4), iface = networkInterface(asset,changeTime,2);
      const before = { MAC: "02:" + sm3("previous:" + assetKey(asset)).slice(0,10).match(/../g).join(":") };
      const octets = String(ip(asset)).split(".");
      const beforeIp = valid(ip(asset)) && /^\d+\.\d+\.\d+\.\d+$/.test(ip(asset)) ? octets.slice(0,3).concat(String((Number(octets[3]) + 37) % 254 + 1)).join(".") : "";
      if (beforeIp) before.IP = [{ IP: beforeIp, MASK: "255.255.255.0" }];
      records.push(record(scope,asset,"0x0303",changeTime,beforeIp ? 0x09 : 0x08,0,process(asset,changeTime,"network-manager",index),iface,{ PREVA: before }));
      const portTime = fixedTime(index,5), portAction = index % 3;
      const port = record(scope,asset,"0x0304",portTime,portAction,index % 7 === 0 ? 2 : 0,process(asset,portTime,"network-manager",index),networkInterface(asset,portTime,portAction ? 3 : 2),{});
      if (portAction === 2 && valid(ip(asset))) port.EXT.BLKIP = ip(asset);
      records.push(port);
      if (valid(ip(asset))) {
        const nodeTime = fixedTime(index,6), nodeAction = index % 5 === 0 ? 1 : 0;
        const node = Object.assign(componentBase(nodeTime,0x40),endpoint(asset), { ID: 1, TYPE: ip(asset).includes(":") ? 2 : 1, STATUS: nodeAction ? 2 : 1 });
        const online = record(scope,asset,"0x0502",nodeTime,nodeAction,0,node,null,{}); online.SOURCE = 0x40; records.push(online);
      }
      if (!/服务器|终端/.test(asset.type || "")) return;
      const serviceTime = fixedTime(index,7), serviceType = index % 2;
      const service = Object.assign(componentBase(serviceTime,1), { SVID: sm3(gid(asset) + "network|/usr/sbin/network-service"), NAME: "network", UNAME: "operator", STARTCMD: "/usr/sbin/network-service", STAT: serviceType ? 2 : 1 });
      records.push(record(scope,asset,"0x0212",serviceTime,serviceType,index % 4 === 0 ? 1 : 0,process(asset,serviceTime,"systemd",index),service,{}));
      const sessionTime = fixedTime(index,8), terminal = assets.find(function (candidate) {
        return candidate.siteId === asset.siteId && /终端/.test(candidate.type || "");
      }) || asset;
      const operation = record(scope,asset,"0x021c",sessionTime,0,index % 6 === 0 ? 2 : 0,session(terminal,asset,sessionTime,index),null,{ OPPATH: index % 2 ? "/etc" : "/var/log", OPCMD: index % 2 ? "ip addr show" : "systemctl status network", OPTTY: "pts/" + index % 4, OPUSER: "operator" });
      operation.subjectAssetId = assetKey(terminal); operation.subjectName = assetName(terminal);
      // 会话操作没有客体；SUB.SGID/DGID保留参与资产，画像按明确关联筛选。
      records.push(operation);
      const appTime = fixedTime(index,9);
      records.push(record(scope,asset,"0x0401",appTime,index % 2,index % 5 === 0 ? 1 : 0,process(asset,appTime,"business-service",index),application(asset,appTime,index),{}));
    });
    curateRiskFixtures(records);
    assignNumericRecordIds(records);
    return records.sort(function (a,b) { return b.TIME.localeCompare(a.TIME) || a.recordId.localeCompare(b.recordId); });
  }

  const VALUE_LABELS = { IP:"IP地址",IPV6:"IPv6地址",MAC:"MAC地址",MASK:"掩码",MASK6:"IPv6前缀",DHCP:"地址分配模式",ALLOCATION_MODE_TYPE:"地址分配模式",BONDIF:"绑定接口",BOND_INTERFACE:"绑定接口",BONDM:"绑定模式",BOND_MODE:"绑定模式",IFNM:"接口名",INTERFACE_NAME:"接口名",IFID:"接口标识",PERM:"权限",UID:"用户标识",GID:"资产标识",UNAME:"用户名",UHOME:"用户主目录",STARTCMD:"启动命令",RESCMD:"重启命令",STOPCMD:"终止命令",SELFSSTAT:"自启动状态",NAME:"名称",VER:"版本",VERSION:"版本" };
  function parsed(value) { if (typeof value !== "string") return value; try { return JSON.parse(value); } catch (_) { return value; } }
  function displayValue(value) {
    value = parsed(value);
    if (!valid(value)) return "未取得";
    if (Array.isArray(value)) return value.map(displayValue).filter(function (item) { return item !== "未取得"; }).join("、") || "未取得";
    if (value && typeof value === "object") return Object.keys(value).filter(function (key) { return VALUE_LABELS[key]; }).map(function (key) {
      if ((key === "IP" || key === "IPV6") && Array.isArray(value[key])) return value[key].map(function (address) { return VALUE_LABELS[key] + " " + displayValue(address[key]) + (valid(address.MASK || address.MASK6) ? "（" + (key === "IP" ? "掩码 " : "前缀 ") + displayValue(address.MASK || address.MASK6) + "）" : ""); }).join("、");
      return VALUE_LABELS[key] + " " + displayValue(value[key]);
    }).join("、") || "未取得";
    if (typeof value === "boolean") return value ? "是" : "否";
    // 防止把无法解析的原始JSON字符串直接送入业务说明。
    return /^[\s]*[\[{]/.test(String(value)) ? "未取得" : String(value);
  }
  function describeExtensions(record) {
    const code = codeOf(record), schema = EXT_SCHEMAS[code] || (Number(code) >= 0x1000 ? EXT_SCHEMAS["0x1000"] : null);
    if (!schema) return "未取得";
    if (!schema.length) return "无扩展信息";
    const ext = parsed(record && record.EXT), value = ext && typeof ext === "object" && !Array.isArray(ext) ? ext : {};
    const fields = schema.filter(function (field) { return field.required || valid(value[field.key]) || valid(value[field.field]); });
    if (!fields.length) return "未取得";
    return fields.map(function (field) { const given = value[field.key] == null ? value[field.field] : value[field.key]; return field.label + "：" + displayValue(given); }).join("；");
  }

  window.PortraitBehaviorData = Object.freeze({ getRecords:getRecords, describeExtensions:describeExtensions, getCategory:getCategory, categories:Object.freeze(CATEGORIES.slice()), extensionSchemas:Object.freeze(EXT_SCHEMAS), reportingDeviceName:REPORTING_DEVICE_NAME });
}());
