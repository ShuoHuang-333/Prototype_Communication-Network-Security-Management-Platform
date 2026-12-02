/* Fixed, page-local values authorized for this prototype review.
 * No backend, network request, random timer, or shared asset mutation.
 * INT counters stay within the JavaScript safe-integer range; percentages are FLOAT.
 * Exact field types and mapping limits: docs/安全全景监测/运行安全监测/运行安全监测展示优先级与实现边界.md.
 */
(function () {
  "use strict";
  if (window.OperationRuntimeSnapshot !== undefined) return;
  const inventory = window.SecurityMonitoringDemo.inventory;
  const isShanghai = inventory.region === "shanghai";
  const at = isShanghai ? "2026-11-30T09:45:00+08:00" : "2026-10-01T01:40:00+08:00";
  const earlier = isShanghai ? "2026-11-30T09:30:00+08:00" : "2026-10-01T01:25:00+08:00";
  const expiry = isShanghai ? "2026-11-30T09:31:00+08:00" : "2026-10-01T01:26:00+08:00";
  const cpu = [18.62, 24.37, 21.08, 32.54, 28.16, 16.43, 35.72, 42.18];
  const memory = [42.35, 48.12, 39.46, 56.83, 51.24, 36.78, 58.41, 63.27];
  const disk = [38.46, 45.21, 33.18, 52.64, 41.73, 29.58, 48.32, 57.46];
  const syncedGatewayIds = new Set(["shanghai-ict-asset-gateway-sdh-01", "shanghai-dispatch-asset-gateway-sdh-01"]);
  const records = {};
  // Explicit front-end fixture interface inventory, not a physical-capacity inference.
  const switchInterfaceNames = Array.from({ length: 48 }, (_, index) => "GE1/0/" + (index + 1));
  const runtimeSchema = window.OperationRuntimeModels;
  const aliases = {};
  Object.values(window.OperationMetricCatalog.metrics).forEach(def => {
    if (def.field.includes(" / ")) return;
    aliases[def.field] = def.id;
  });
  const appId = (subtype, number = 1) => "P" + subtype.padStart(10, "0") + String(number).padStart(5, "0");
  function buildRuntime(asset, index, siteIndex, site, metrics, offline, issue) {
    const profile = window.OperationMetricCatalog.profileFor(asset.type);
    const key = Object.keys(window.OperationMetricCatalog.profiles).find(key => window.OperationMetricCatalog.profiles[key] === profile) || "generic";
    // Fixture objects are explicit per asset role. Inheritance is not an inventory.
    // Unknown product roles and transmission gateways have only asset-level evidence here.
    const fixtureTables = {
      host: [104,2,4,5,8,10,21,22,24,26,28,29,30,31,32,39,40,41,42,50,51,143,112,113],
      terminal: [104,2,4,5,8,10,21,22,24,26,28,29,30,31,32,39,40,41,42,50,51,143,112,113],
      switch: [104,2,39,40,41,42,49,51,118,143],
      router: [104,2,39,40,41,42,49,51,143],
      firewall: [104,2,39,41,42,51,84,143],
      encryption: [104,2,39,41,42,51,71,72,73,74,75,143],
      ids: [104,2,39,41,42,51,143]
    };
    const tables = fixtureTables[key] || [104];
    const position = index % cpu.length;
    const cpuRate = Number((cpu[position] + (siteIndex % 3) * 1.25).toFixed(2));
    const memRate = Number((memory[position] + (siteIndex % 3) * 1.25).toFixed(2));
    const diskRate = disk[position];
    const host = key === "host" || key === "terminal";
    const systemMemory = host ? key === "terminal" ? 16384 : 32768 : 8192;
    const usedMemory = Math.round(systemMemory * memRate / 100);
    const processes = 128 + position * 7;
    const threads = 486 + position * 19;
    const interfaces = asset.type === "交换机" ? switchInterfaceNames : asset.type === "路由器" ? ["GE1/0/1", "GE1/0/2"] : ["eth0", "eth1"];
    const subtype = { switch: "SW", router: "RT", firewall: "FW", encryption: "VEAD", ids: "IDS" }[key] || "BAPP";
    const mainApp = appId(subtype);
    const appName = { switch: "交换机应用", router: "路由应用", firewall: "防火墙应用", encryption: "纵密应用", ids: "检测应用" }[key] || "管理应用";
    // Fixed local identifiers preserve VARCHAR lengths and cross-model ownership.
    const specAssetId = String(siteIndex + 1).padStart(4, "0") + String(index + 1).padStart(14, "0");
    const runtime = {};
    const object = (id, name) => ({ objectId: id, objectName: name });
    function objects(n) {
      if (n === 4) return [object("CPU01", "CPU 01"), object("CPU02", "CPU 02")];
      if (n === 5) return [object("CPU01/core0", "CPU 01 / 核心 0"), object("CPU01/core1", "CPU 01 / 核心 1"), object("CPU02/core0", "CPU 02 / 核心 0"), object("CPU02/core1", "CPU 02 / 核心 1")];
      if (n === 8) return [object("DISK01", "磁盘 01"), object("DISK02", "磁盘 02")];
      if ([10,41,42,112,113,118].includes(n)) return interfaces.map(name => object(name, name));
      if (n === 12) return [object("USB01", "USB接口 01")];
      if (n === 13) return [object("PER01", "键盘设备")];
      if (n === 19) return [object("CPU_TEMP", "CPU温度传感器"), object("FAN_SPEED", "风扇转速传感器")];
      if (n === 24) return [object("USER01", "系统用户"), object("USER02", "运维用户")];
      if (n === 26) return [object("SESSION01", "当前运维会话"), object("SESSION02", "已退出会话")];
      if (n === 28) return [object("PART01", "系统分区 /"), object("PART02", "数据分区 /data")];
      if ([29,30].includes(n)) return [object("PROC01", "管理服务进程"), object("PROC02", "监测代理进程")];
      if (n === 31) return [object("PROC01/thread1", "管理服务 / 线程 1"), object("PROC02/thread1", "监测代理 / 线程 1")];
      if (n === 32) return [object("SERVICE01", "管理服务")];
      if (n === 49) return [object("VRRP01", "VRRP组 1")];
      if ([50,51].includes(n)) return [object(mainApp, appName), ...(host ? [object(appId("SVR"), "主机监测代理")] : [])];
      if (n === 55) return [object("PLUGIN000001", "安全插件 01")];
      if ([56,57].includes(n)) return [object(appId("SVR"), "主机监测代理")];
      if (n === 66) return [object(appId("DCDH"), "监测装置主链路")];
      if ([71,74,75,84].includes(n)) return [object(mainApp, appName)];
      if (n === 72) return [object("T01", "隧道 T01"), object("T02", "隧道 T02")];
      if (n === 73) return [object("T01/P01", "隧道 T01 / 策略 1"), object("T02/P01", "隧道 T02 / 策略 1")];
      if (n === 104) return [object(specAssetId, asset.name)];
      if (n === 143) return interfaces.map((name,i) => object(String(i+1), name + " / 网络节点"));
      if ([21,22].includes(n)) return [object("00", "单主板系统")];
      if ([39,40].includes(n)) return [object("00", "网络组件 00")];
      if (n === 2) return [object("00", "主板 00")];
      return [object("00", runtimeSchema.models[n].title)];
    }
    function value(n, f, obj, i) {
      const id = f.field;
      if (["DATA_UPDATE_TIME","UPDATE_TIME"].includes(id)) return offline && n !== 104 ? earlier : at;
      if (f.rawType === "TIME") {
        if (id === "END_TIME") return n === 29 || i === 0 ? null : "2026-09-30T17:40:00+08:00";
        if (id === "LOGIN_TIME") return i === 0 ? "2026-10-01T01:10:00+08:00" : "2026-09-30T16:30:00+08:00";
        return "2026-09-29T08:30:00+08:00";
      }
      if (id === "ASSET_ID") return specAssetId;
      if (["HARDWARE_ID","SOFTWARE_ID","NETWORK_ID"].includes(id)) return "00";
      if (id === "APP_ID") return n === 73 ? mainApp : n === 72 ? mainApp : obj.objectId;
      if (id === "CPU_ID") return obj.objectId.split("/")[0];
      if (id === "LOGICAL_CORE_ID") return obj.objectId.endsWith("core1") ? "1" : "0";
      if (id === "THREAD_ID") return 1;
      if (id === "PROCESS_ID") return n === 113 ? "PROC01" : obj.objectId.split("/")[0];
      if (id === "TUNNEL_ID") return obj.objectId.split("/")[0];
      if (id === "INTERFACE_ID") return n === 49 ? interfaces[0] : obj.objectId;
      if (id === "ETH_ID") return "ETH" + String(i+1).padStart(2,"0");
      if (id.endsWith("_ID") || id === "DISKID") return f.rawType === "INT" ? i+1 : obj.objectId;
      const values = {
        TOTAL_CPU_RATE:cpuRate, TOTAL_MEM_RATE:memRate, TOTAL_DISK_RATE:diskRate,
        ONLINE_STATUS:!offline, HARDWARE_ERR:n===104 ? false : 0, SOFTWARE_ERR:false, NETWORK_ERR:n===104 ? false : 0, APP_ERR:n===104 ? issue : n===51 && issue ? 4 : 0,
        RUNNING_STATUS:issue ? 2 : offline ? 3 : 1, PRIMARY_STANDBY:site.role === "备调" ? 2 : 1,
        CPU_RATE:n === 55 ? 2.18 : Number((cpuRate + (n===5 ? (obj.objectId.startsWith("CPU01") ? 1.2 : -1.2) + (obj.objectId.endsWith("core0") ? -0.4 : 0.4) : i % 2 ? -1.2 : 1.2)).toFixed(2)),
        CPU_USAGE_RATE:n===51 ? 8.24+index%4 : 4.26+i,
        MEM_USAGE_RATE:n===51 ? 12.36+index%5 : 2.14+i,
        DISK_USAGE_RATE:5.18, MEM_RATE:1.86,
        "1_MIN_LOAD":Number((0.36+position*0.08).toFixed(2)), "5_MIN_LOAD":Number((0.40+position*0.08).toFixed(2)), "15_MIN_LOAD":Number((0.44+position*0.08).toFixed(2)),
        SYS_USED_PROCESS_NUM:processes, SYS_USED_THREAD_NUM:threads, SYS_ZOMBIE_PROCESS_NUM:0, SYS_UNINTERRUPTIBLE_PROCESS_NUM:0,
        SYS_USED_HANDLER_NUM:1468+index*8, OPEN_FD_COUNT:1468+index*8,
        MEM_USED:usedMemory, MEM_FREE:systemMemory-usedMemory, MEM_SHARED:128, MEM_CACHE:1024, MEM_AVAILABLE:systemMemory-usedMemory+768,
        SWAP_USED:0, SWAP_FREE:2048, SWAP_IN_RATE:0, SWAP_OUT_RATE:0,
        USER_PROCESS_NUM:i===0 ? processes-12 : 12, USER_ZOMBIE_PROCESS_NUM:0, USER_UNINTERRUPTIBLE_PROCESS_NUM:0, USER_THREAD_NUM:i===0 ? threads-36 : 36,
        TOTAL_TIME:77000, CPU_USER_TIME:52000, CPU_NICE_TIME:600, CPU_SYSTEM_TIME:23600, CPU_IDLE_TIME:320000, IO_WAIT_TIME:820, CPU_HARD_IRQ:500, CPU_SOFT_IRQ:300, CPU_STEAL_TIME:0, CPU_GUEST:0, CPU_GUEST_NICE:0,
        DISK_USED:Math.round(512*1024*diskRate/100), READ_IO_PER_SECOND:24.36+i*3, WRITE_IO_PER_SECOND:16.82+i*2, READ_MERGE_PER_SECOND:1.24, WRITE_MERGE_PER_SECOND:2.15,
        READ_THROUGHPUT:6.42+i, WRITE_THROUGHPUT:4.28+i, READ_AVG_LATENCY:1.82, WRITE_AVG_LATENCY:2.36, TOTAL_AVG_LATENCY:2.09, AVG_QUEUE_SIZE:0.46, DISK_UTILIZATION:12.64+i,
        CONNECTION_STATUS:offline ? 2 : 1, LINK_STATUS:n===57 ? 0 : offline ? 3 : 2, SPEED:3,
        CONNECTION_NUM:1, LINK_NEGOTIATED_SPEED:12,
        SESSION_STATUS:i===0 ? 1 : 2, STATUS:n===143 ? offline ? 2 : 1 : n===29 ? "S" : 1,
        QUIT_TYPE:0, THREAD_NUM:18+i*4, FILE_HANDLES_NUM:84+i*12, FILE_NAME:i===0 ? "/opt/netmgmt/bin/service" : "/opt/monitor/bin/agent",
        MEM_USAGE:146.28+i*18, VMEM_USAGE:512.64+i*32, DISK_READ:2.36+i, DISK_WRITE:1.42+i,
        PARTITION_USAGE_RATE:diskRate, PARTITION_FREE_RATE:Number((100-diskRate).toFixed(2)), PARTITION_WRITE_RATE:4380+i*120, PARTITION_READ_RATE:6574+i*160,
        PARTITION_USED:Number((256*diskRate/100).toFixed(2)), PARTITION_UNUSED:Number((256*(100-diskRate)/100).toFixed(2)), PARTITION_IO_WAIT:2.18, PARTITION_UTIL_IO_USED_RATE:8.62, PARTITION_INODE_USAGE_RATE:6.24, PARTITION_INODE_USAGE:16384, PARTITION_INODE_FREE:246180,
        IN:84.26, OUT:62.18, IN_LEGAL:84.26,
        IN_BYTES:1246823010+i*120640, OUT_BYTES:1024856140+i*120640, IN_ERR:0, OUT_ERR:0, IN_DROP:3+index%4, OUT_DROP:1+index%3,
        IN_LOST_RATE:0.000008+i*0.000006, OUT_LOST_RATE:0.000012+i*0.000006, IN_ERR_RATE:0, OUT_ERR_RATE:0,
        RX_PACKAGES:1438264+i*6420, TX_PACKAGES:1248630+i*4830, RX_ERRORS:0, TX_ERRORS:0, FRAME:0, CARRIER:0, COLLISIONS:0, TX_QUEUE_LEN:1000, LOST_RATE:0.00001, ERR_RATE:0,
        CLIENT_CONNECT_NUM:18+i*2, CLOSE_WAIT_NUM:0, TIME_WAIT_NUM:2, SYN_RECV_NUM:0,
        SMOOTH_KEY_ENABLED:2, DEVICESTATUS:site.role === "备调" ? 1 : 3, POLICY_COUNT:1, TUNNEL_STATUS:3,
        LAST_OPEN_TIME:"2026-09-30 08:15:22", ENCRYPTED_PACKET_NUMBER:2435816, DECRYPTED_PACKET_NUMBER:2184620, ENCRYPT_ERROR_NUMBER:0, DECRYPT_ERROR_NUMBER:0,
        SENDED_NEGOTIATED_PACKET_NUMBER:12, RECEIVE_SUCCESS_NEGOTIATED_PACKET_NUMBER:12, RECEIVE_FAIL_NEGOTIATED_PACKET_NUMBER:0,
        ENCRYPTED_PACKET_BYTE_NUMBER:1630482560, DECRYPTED_PACKET_BYTE_NUMBER:1452940180,
        POLICY_ID:1, "EXTERNAL_MATCH_ COUNT":2568+i*10, "INTERNAL_ MATCH_COUNT":1264+i*8, EXTERNA_MATCH_BYTE_COUNT:1029384+i*2000, INTERNA_MATCH_BYTE_COUNT:301344+i*1000,
        PLAINTEXT_DATA_VOLUME:24680, CIPHERTEXT_DATA_VOLUME:18426500, TX_PLAINTEXT_BYTES:124680, TX_PLAINTEXT_PACKETS:248, RX_PLAINTEXT_BYTES:98640, RX_PLAINTEXT_PACKETS:192,
        ASSET_REGISTER:1, REGISTER_STATUS:"5", MESSAGE_IP:"10.32."+(siteIndex+1)+".10", RUNTIME:"1天17小时10分钟", INFO:issue ? "检测应用运行异常" : "运行正常",
        DISK_SIZE:128, PROCESS_NUM:2, FILE_NUM:"36", LISTEN_PORT:"8800", REMOTE_PORT:"8802",
        VRRP_ID:1, VRRP_IP:"10.32."+(siteIndex+1)+".1", VRRP_MASK:24, MASTER_STATUS:site.role === "备调" ? 2 : 1,
        NAME:obj.objectName, VALUE:i===0 ? "42.6" : "2860", UNIT:i===0 ? "°C" : "RPM", STATE:"正常", DATA_SOURCE:1,
        ID:i+1
      };
      if (Object.prototype.hasOwnProperty.call(values,id)) return values[id];
      if (f.kind === "boolean") return false;
      if (f.errorCode) return 0;
      if (f.kind === "enum") return f.rawType.startsWith("VARCHAR") ? Object.keys(f.values)[0] : Number(Object.keys(f.values)[0]);
      return f.kind === "number" ? 0 : "未见异常";
    }
    tables.forEach(n => {
      const model = runtimeSchema.models[n];
      runtime[n] = objects(n).map((obj,i) => {
        const entry = { ...obj, collectedAt:offline && n!==104 ? earlier : at, values:{} };
        if (offline && n!==104) entry.expiresAt = expiry;
        model.fields.forEach(f => { entry.values[f.field] = value(n,f,obj,i); });
        return entry;
      });
    });
    // Reuse the same readings for the list and dialog; retain the public metric contract.
    tables.forEach(n => {
      const model = runtimeSchema.models[n];
      model.fields.forEach(f => {
        const alias = aliases[model.code+"."+f.field];
        if (!alias || metrics[alias]) return;
        const def = window.OperationMetricCatalog.metrics[alias];
        const entries = runtime[n].map(obj => ({ value:obj.values[f.field], collectedAt:obj.collectedAt, ...(obj.expiresAt ? { expiresAt:obj.expiresAt } : {}), ...(def.objectRequired ? { objectId:obj.objectId, objectName:obj.objectName } : {}) }));
        metrics[alias] = def.objectRequired && entries.length>1 ? entries : entries[0];
      });
    });
    return runtime;
  }
  inventory.sites.forEach((site, siteIndex) => {
    inventory.getSiteAssets(site).forEach((asset, index) => {
      const offline = isShanghai ? asset.status === "离线" : site.id === "ningde" && asset.templateId === "terminal-06";
      const issue = isShanghai ? asset.id === "shanghai-dispatch-asset-server-02" : site.id === "ningde" && asset.templateId === "service-inspection";
      const metrics = {};
      const put = (id, value, objectId, objectName, history = false) => {
        const reading = { value, collectedAt: history ? earlier : at };
        if (objectId) Object.assign(reading, { objectId, objectName });
        if (history) reading.expiresAt = expiry;
        metrics[id] = reading;
      };
      const component = (id, value) => put(id, value, "00", "主板 00", offline);
      const position = index % cpu.length;
      const offset = (siteIndex % 3) * 1.25;
      ["hardware", "software", "network", "application"].forEach(kind => put("asset." + kind, issue && kind === "application"));
      const profile = window.OperationMetricCatalog.profileFor(asset.type);
      const profileKey = Object.keys(window.OperationMetricCatalog.profiles).find(key => window.OperationMetricCatalog.profiles[key] === profile);
      const hostRole = ["host","terminal"].includes(profileKey);
      const knownRole = ["host","terminal","switch","router","firewall","encryption","ids"].includes(profileKey);
      if (knownRole) {
        component("hardware.cpu", Number((cpu[position] + offset).toFixed(2)));
        component("hardware.memory", Number((memory[position] + offset).toFixed(2)));
        component("hardware.disk", disk[position]);
      }
      if (hostRole) {
        [1, 5, 15].forEach((minute, i) => put("system.load" + minute, Number((0.36 + position * 0.08 + i * 0.04).toFixed(2)), "00", "单主板系统", offline));
        put("system.zombies", 0, "00", "单主板系统", offline);
        put("system.uptime", "2026-09-29T08:30:00+08:00", "00", "单主板系统", offline);
      }
      if (knownRole) {
        const subtype = { ids:"IDS", firewall:"FW", encryption:"VEAD", router:"RT", switch:"SW" }[profileKey] || "BAPP";
        const app = "P" + subtype.padStart(10, "0") + "00001";
        const name = { ids:"检测应用", firewall:"防火墙应用", encryption:"纵密应用" }[profileKey] || "管理应用";
        put("app.status", issue ? 2 : offline ? 3 : 1, app, name);
        put("app.cpu", 8.24 + (index % 4), app, name, offline);
        put("app.memory", 12.36 + (index % 5), app, name, offline);
        put("app.disk", 5.18, app, name, offline);
        put("app.runtime", "1天17小时10分钟", app, name, offline);
        if (["防火墙", "纵向加密装置"].includes(asset.type)) put("app.primary", site.role === "备调" ? 2 : 1, app, name);
      }
      if (["交换机", "路由器"].includes(asset.type)) {
        const interfaces = asset.type === "交换机" ? switchInterfaceNames : ["GE1/0/1", "GE1/0/2"];
        const counts = { rxBytes: 1246823010, txBytes: 1024856140, rxErrors: 0, txErrors: 0, rxDrops: 3 + index % 4, txDrops: 1 + index % 3 };
        Object.entries(counts).forEach(([key, value]) => {
          metrics["interface." + key] = interfaces.map((name, i) => ({ value: value + (key.includes("Bytes") ? i * 120640 : 0), collectedAt: at, objectId: name, objectName: name }));
        });
        if (asset.type === "交换机") {
          ["rxLoss", "txLoss", "rxErrorRate", "txErrorRate"].forEach((key, i) => {
            metrics["switch." + key] = interfaces.map((name, j) => ({ value: i > 1 ? 0 : Number((0.000008 + i * 0.000004 + j * 0.000006).toFixed(6)), collectedAt: at, objectId: name, objectName: name }));
          });
        }
      }
      if (asset.type === "纵向加密装置") {
        const values = { status: 3, hmac: 2, encryptErrors: 0, decryptErrors: 0, encryptPackets: 2435816, decryptPackets: 2184620, encryptBytes: 1630482560, decryptBytes: 1452940180, lastOpen: "2026-09-30 08:15:22" };
        Object.entries(values).forEach(([key, value]) => {
          metrics["tunnel." + key] = ["T01", "T02"].map(name => ({ value, collectedAt: at, objectId: name, objectName: "隧道 " + name }));
        });
        put("traffic.plain", 24680, "P000000VEAD00001", "纵密应用");
        put("traffic.cipher", 18426500, "P000000VEAD00001", "纵密应用");
      }
      const runtime = buildRuntime(asset, index, siteIndex, site, metrics, offline, issue);
      records[asset.id] = { source: "page-local-fixed-snapshot", nmsSynced: syncedGatewayIds.has(asset.id), online: { value: !offline, collectedAt: at }, metrics, runtime };
    });
  });
  window.OperationRuntimeSnapshot = { mode: "preview", records };
}());
