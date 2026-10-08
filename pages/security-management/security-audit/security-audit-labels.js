/* Appendix D, Table D.1: transcribed from the local Part 2 V7-1 draft.
 * These are dictionary definitions, not detected or collected behavior. */
(function () {
  'use strict';
  const entries = {
  "T0101-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "000",
    "name": "设备硬件故障"
  },
  "T0101-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "001",
    "name": "电路板故障"
  },
  "T0101-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "002",
    "name": "电源故障"
  },
  "T0101-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "003",
    "name": "风扇故障"
  },
  "T0101-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "004",
    "name": "温度异常"
  },
  "T0101-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0101",
    "technique": "设备硬件故障",
    "subtechniqueCode": "005",
    "name": "网络设备端口故障"
  },
  "T0102-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "000",
    "name": "设备功能异常"
  },
  "T0102-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "001",
    "name": "网络安全监测装置-装置异常"
  },
  "T0102-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "002",
    "name": "网络安全监测装置-对时异常"
  },
  "T0102-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "003",
    "name": "网络安全监测装置-验签错误"
  },
  "T0102-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "004",
    "name": "主备状态异常"
  },
  "T0102-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0102",
    "technique": "设备功能异常",
    "subtechniqueCode": "005",
    "name": "备机心跳丢失"
  },
  "T0103-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "000",
    "name": "设备运行异常"
  },
  "T0103-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "001",
    "name": "CPU超阈值"
  },
  "T0103-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "002",
    "name": "内存超阈值"
  },
  "T0103-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "003",
    "name": "磁盘空间使用率超过阈值"
  },
  "T0103-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "004",
    "name": "装置CPU长时间负载异常"
  },
  "T0103-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "005",
    "name": "装置内存长时间负载异常"
  },
  "T0103-006": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "006",
    "name": "资产离线"
  },
  "T0103-007": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "007",
    "name": "设备重启"
  },
  "T0103-008": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "008",
    "name": "加密芯片硬件异常"
  },
  "T0103-009": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "009",
    "name": "安防应用重启"
  },
  "T0103-010": {
    "tactic": "安全防御",
    "techniqueCode": "T0103",
    "technique": "设备运行异常",
    "subtechniqueCode": "010",
    "name": "装置磁盘长时间负载异常"
  },
  "T0104-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0104",
    "technique": "纵向加密隧道异常",
    "subtechniqueCode": "000",
    "name": "纵向加密隧道异常"
  },
  "T0104-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0104",
    "technique": "纵向加密隧道异常",
    "subtechniqueCode": "001",
    "name": "加密隧道密通中断"
  },
  "T0104-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0104",
    "technique": "纵向加密隧道异常",
    "subtechniqueCode": "002",
    "name": "隧道建立错误"
  },
  "T0104-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0104",
    "technique": "纵向加密隧道异常",
    "subtechniqueCode": "003",
    "name": "隧道频繁协商"
  },
  "T0105-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "000",
    "name": "业务应用异常"
  },
  "T0105-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "001",
    "name": "锁表-sql语句长时间未提交"
  },
  "T0105-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "002",
    "name": "数据计划任务执行失败"
  },
  "T0105-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "003",
    "name": "数据库SQL语句执行时间过长"
  },
  "T0105-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "004",
    "name": "反向隔离业务传输异常"
  },
  "T0105-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0105",
    "technique": "业务应用异常",
    "subtechniqueCode": "005",
    "name": "业务系统多点登录"
  },
  "T0106-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0106",
    "technique": "特征库未更新",
    "subtechniqueCode": "000",
    "name": "特征库未更新"
  },
  "T0106-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0106",
    "technique": "特征库未更新",
    "subtechniqueCode": "001",
    "name": "恶意代码监测－特征库未更新"
  },
  "T0106-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0106",
    "technique": "特征库未更新",
    "subtechniqueCode": "002",
    "name": "入侵检测－特征库未更新"
  },
  "T0107-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "000",
    "name": "安防类设备及应用离线"
  },
  "T0107-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "001",
    "name": "纵向加密设备离线"
  },
  "T0107-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "002",
    "name": "可信模块离线"
  },
  "T0107-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "003",
    "name": "恶意代码监测离线"
  },
  "T0107-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "004",
    "name": "主机探针离线"
  },
  "T0107-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "005",
    "name": "运维网关离线"
  },
  "T0107-006": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "006",
    "name": "隔离设备离线"
  },
  "T0107-007": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "007",
    "name": "入侵检测离线"
  },
  "T0107-008": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "008",
    "name": "网络安全监测装置离线"
  },
  "T0107-009": {
    "tactic": "安全防御",
    "techniqueCode": "T0107",
    "technique": "安防类设备及应用离线",
    "subtechniqueCode": "009",
    "name": "防火墙离线"
  },
  "T0108-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0108",
    "technique": "暴露面风险",
    "subtechniqueCode": "000",
    "name": "暴露面风险"
  },
  "T0108-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0108",
    "technique": "暴露面风险",
    "subtechniqueCode": "001",
    "name": "存在危险端口"
  },
  "T0108-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0108",
    "technique": "暴露面风险",
    "subtechniqueCode": "002",
    "name": "存在漏洞"
  },
  "T0108-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0108",
    "technique": "暴露面风险",
    "subtechniqueCode": "003",
    "name": "启用新网络接口"
  },
  "T0109-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "000",
    "name": "结构安全风险"
  },
  "T0109-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "001",
    "name": "纵向缺失"
  },
  "T0109-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "002",
    "name": "隔离缺失"
  },
  "T0109-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "003",
    "name": "纵向绕过"
  },
  "T0109-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "004",
    "name": "隔离绕过"
  },
  "T0109-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0109",
    "technique": "结构安全风险",
    "subtechniqueCode": "005",
    "name": "违规外联"
  },
  "T0110-000": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "000",
    "name": "本体安全风险"
  },
  "T0110-001": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "001",
    "name": "存在不合规配置"
  },
  "T0110-002": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "002",
    "name": "存在不合规元器件"
  },
  "T0110-003": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "003",
    "name": "存在漏洞业务程序未更新"
  },
  "T0110-004": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "004",
    "name": "安全策略配置变更"
  },
  "T0110-005": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "005",
    "name": "启用USB存储功能"
  },
  "T0110-006": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "006",
    "name": "IPV6协议未关闭"
  },
  "T0110-007": {
    "tactic": "安全防御",
    "techniqueCode": "T0110",
    "technique": "本体安全风险",
    "subtechniqueCode": "007",
    "name": "IPV6协议访问"
  },
  "T0201-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0201",
    "technique": "利用有效账户",
    "subtechniqueCode": "000",
    "name": "利用有效账户"
  },
  "T0201-001": {
    "tactic": "初始访问",
    "techniqueCode": "T0201",
    "technique": "利用有效账户",
    "subtechniqueCode": "001",
    "name": "获取和滥用默认账户的凭据"
  },
  "T0201-002": {
    "tactic": "初始访问",
    "techniqueCode": "T0201",
    "technique": "利用有效账户",
    "subtechniqueCode": "002",
    "name": "获取和滥用域账户的凭据"
  },
  "T0201-003": {
    "tactic": "初始访问",
    "techniqueCode": "T0201",
    "technique": "利用有效账户",
    "subtechniqueCode": "003",
    "name": "获取和滥用本地账户的凭据"
  },
  "T0201-004": {
    "tactic": "初始访问",
    "techniqueCode": "T0201",
    "technique": "利用有效账户",
    "subtechniqueCode": "004",
    "name": "滥用云环境中的有效账户的凭据"
  },
  "T0202-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0202",
    "technique": "利用可移动介质",
    "subtechniqueCode": "000",
    "name": "利用可移动介质"
  },
  "T0202-001": {
    "tactic": "初始访问",
    "techniqueCode": "T0202",
    "technique": "利用可移动介质",
    "subtechniqueCode": "001",
    "name": "利用可移动介质复制恶意文件"
  },
  "T0202-002": {
    "tactic": "初始访问",
    "techniqueCode": "T0202",
    "technique": "利用可移动介质",
    "subtechniqueCode": "002",
    "name": "利用可移动介质通信"
  },
  "T0203-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0203",
    "technique": "利用外部远程服务",
    "subtechniqueCode": "000",
    "name": "利用外部远程服务"
  },
  "T0203-001": {
    "tactic": "初始访问",
    "techniqueCode": "T0203",
    "technique": "利用外部远程服务",
    "subtechniqueCode": "001",
    "name": "网络访问（越基线）"
  },
  "T0204-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "000",
    "name": "添加硬件"
  },
  "T0204-001": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "001",
    "name": "接入设备IP地址冲突"
  },
  "T0204-002": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "002",
    "name": "接入设备MAC地址冲突"
  },
  "T0204-003": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "003",
    "name": "接入设备MAC地址不合法"
  },
  "T0204-004": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "004",
    "name": "接入手机设备"
  },
  "T0204-007": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "007",
    "name": "接入电子钥匙"
  },
  "T0204-008": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "008",
    "name": "接入键盘鼠标"
  },
  "T0204-009": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "009",
    "name": "接入打印机、音响等其他类型外设"
  },
  "T0204-010": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "010",
    "name": "新增网络接口"
  },
  "T0204-011": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "011",
    "name": "新增存储设备"
  },
  "T0204-012": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "012",
    "name": "串口接入"
  },
  "T0204-013": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "013",
    "name": "并口接入"
  },
  "T0204-014": {
    "tactic": "初始访问",
    "techniqueCode": "T0204",
    "technique": "添加硬件",
    "subtechniqueCode": "014",
    "name": "光口接入"
  },
  "T0205-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0205",
    "technique": "注入恶意内容",
    "subtechniqueCode": "000",
    "name": "注入恶意内容"
  },
  "T0205-001": {
    "tactic": "初始访问",
    "techniqueCode": "T0205",
    "technique": "注入恶意内容",
    "subtechniqueCode": "001",
    "name": "感染恶意代码"
  },
  "T0206-000": {
    "tactic": "初始访问",
    "techniqueCode": "T0206",
    "technique": "社会工程学",
    "subtechniqueCode": "000",
    "name": "使用社会工程学"
  },
  "T0301-000": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "000",
    "name": "利用计划任务"
  },
  "T0301-002": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "002",
    "name": "滥用at实用程序"
  },
  "T0301-003": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "003",
    "name": "滥用cron实用程序"
  },
  "T0301-005": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "005",
    "name": "滥用windows计划任务"
  },
  "T0301-006": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "006",
    "name": "滥用systemd计时器"
  },
  "T0301-007": {
    "tactic": "执行",
    "techniqueCode": "T0301",
    "technique": "利用计划任务",
    "subtechniqueCode": "007",
    "name": "滥用容器编排工具提供的任务调度功能"
  },
  "T0302-000": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "000",
    "name": "使用命令和脚本解释器"
  },
  "T0302-001": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "001",
    "name": "执行PowerShell"
  },
  "T0302-002": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "002",
    "name": "执行AppleScript"
  },
  "T0302-003": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "003",
    "name": "执行Windows Command Shell"
  },
  "T0302-004": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "004",
    "name": "执行Unix Shell"
  },
  "T0302-005": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "005",
    "name": "执行Visual Basic"
  },
  "T0302-006": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "006",
    "name": "执行Python"
  },
  "T0302-007": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "007",
    "name": "执行JavaScript"
  },
  "T0302-008": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "008",
    "name": "调用网络设备CLI"
  },
  "T0302-009": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "009",
    "name": "调用云API"
  },
  "T0302-010": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "010",
    "name": "执行AutoIT和AutoHotKey"
  },
  "T0302-011": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "011",
    "name": "执行Lua"
  },
  "T0302-012": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "012",
    "name": "调用虚拟机CLI"
  },
  "T0302-013": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "013",
    "name": "进程启动（越基线）"
  },
  "T0302-014": {
    "tactic": "执行",
    "techniqueCode": "T0302",
    "technique": "利用命令和脚本解释器",
    "subtechniqueCode": "014",
    "name": "系统调用（越基线）"
  },
  "T0303-000": {
    "tactic": "执行",
    "techniqueCode": "T0303",
    "technique": "利用具备集中管理功能的软件套件",
    "subtechniqueCode": "000",
    "name": "利用具备集中管理功能的软件套件"
  },
  "T0304-000": {
    "tactic": "执行",
    "techniqueCode": "T0304",
    "technique": "利用共享模块",
    "subtechniqueCode": "000",
    "name": "利用共享模块"
  },
  "T0305-000": {
    "tactic": "执行",
    "techniqueCode": "T0305",
    "technique": "利用客户端漏洞",
    "subtechniqueCode": "000",
    "name": "利用客户端漏洞"
  },
  "T0306-000": {
    "tactic": "执行",
    "techniqueCode": "T0306",
    "technique": "欺骗用户执行操作",
    "subtechniqueCode": "000",
    "name": "欺骗用户执行操作"
  },
  "T0306-001": {
    "tactic": "执行",
    "techniqueCode": "T0306",
    "technique": "欺骗用户执行操作",
    "subtechniqueCode": "001",
    "name": "恶意链接"
  },
  "T0306-002": {
    "tactic": "执行",
    "techniqueCode": "T0306",
    "technique": "欺骗用户执行操作",
    "subtechniqueCode": "002",
    "name": "恶意文件"
  },
  "T0306-003": {
    "tactic": "执行",
    "techniqueCode": "T0306",
    "technique": "欺骗用户执行操作",
    "subtechniqueCode": "003",
    "name": "恶意镜像"
  },
  "T0306-004": {
    "tactic": "执行",
    "techniqueCode": "T0306",
    "technique": "欺骗用户执行操作",
    "subtechniqueCode": "004",
    "name": "恶意复制和粘贴"
  },
  "T0307-000": {
    "tactic": "执行",
    "techniqueCode": "T0307",
    "technique": "利用进程间通信",
    "subtechniqueCode": "000",
    "name": "利用进程间通信"
  },
  "T0307-001": {
    "tactic": "执行",
    "techniqueCode": "T0307",
    "technique": "利用进程间通信",
    "subtechniqueCode": "001",
    "name": "篡改组件对象模型"
  },
  "T0307-002": {
    "tactic": "执行",
    "techniqueCode": "T0307",
    "technique": "利用进程间通信",
    "subtechniqueCode": "002",
    "name": "破坏动态数据交换"
  },
  "T0307-003": {
    "tactic": "执行",
    "techniqueCode": "T0307",
    "technique": "利用进程间通信",
    "subtechniqueCode": "003",
    "name": "滥用XPC服务"
  },
  "T0308-000": {
    "tactic": "执行",
    "techniqueCode": "T0308",
    "technique": "利用系统服务",
    "subtechniqueCode": "000",
    "name": "利用系统服务"
  },
  "T0308-001": {
    "tactic": "执行",
    "techniqueCode": "T0308",
    "technique": "利用系统服务",
    "subtechniqueCode": "001",
    "name": "滥用 launchctl 服务"
  },
  "T0308-002": {
    "tactic": "执行",
    "techniqueCode": "T0308",
    "technique": "利用系统服务",
    "subtechniqueCode": "002",
    "name": "滥用 Windows 服务控制管理器"
  },
  "T0308-003": {
    "tactic": "执行",
    "techniqueCode": "T0308",
    "technique": "利用系统服务",
    "subtechniqueCode": "003",
    "name": "滥用 systemctl 服务"
  },
  "T0308-004": {
    "tactic": "执行",
    "techniqueCode": "T0308",
    "technique": "利用系统服务",
    "subtechniqueCode": "004",
    "name": "服务启用（越基线）"
  },
  "T0309-000": {
    "tactic": "执行",
    "techniqueCode": "T0309",
    "technique": "利用输入注入",
    "subtechniqueCode": "000",
    "name": "利用输入注入"
  },
  "T0401-000": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "000",
    "name": "利用系统启动或登录的初始化脚本"
  },
  "T0401-001": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "001",
    "name": "利用自动执行的Windows登录脚本"
  },
  "T0401-002": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "002",
    "name": "利用登陆钩子"
  },
  "T0401-003": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "003",
    "name": "利用网络登录脚本"
  },
  "T0401-004": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "004",
    "name": "篡改RC脚本"
  },
  "T0401-005": {
    "tactic": "持久化",
    "techniqueCode": "T0401",
    "technique": "利用系统启动或登录的初始化脚本",
    "subtechniqueCode": "005",
    "name": "利用启动项"
  },
  "T0402-000": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "000",
    "name": "操纵账户"
  },
  "T0402-001": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "001",
    "name": "修改凭据"
  },
  "T0402-002": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "002",
    "name": "授予额外的权限级别（电子邮件账户）"
  },
  "T0402-003": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "003",
    "name": "添加其他角色或权限（云账户）"
  },
  "T0402-004": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "004",
    "name": "篡改SSH配置文件"
  },
  "T0402-005": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "005",
    "name": "恶意注册设备"
  },
  "T0402-006": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "006",
    "name": "添加其他角色或权限（用户或服务账户）"
  },
  "T0402-007": {
    "tactic": "持久化",
    "techniqueCode": "T0402",
    "technique": "操纵账户",
    "subtechniqueCode": "007",
    "name": "新增本地或域组"
  },
  "T0403-000": {
    "tactic": "持久化",
    "techniqueCode": "T0403",
    "technique": "创建账户",
    "subtechniqueCode": "000",
    "name": "创建账户"
  },
  "T0403-001": {
    "tactic": "持久化",
    "techniqueCode": "T0403",
    "technique": "创建账户",
    "subtechniqueCode": "001",
    "name": "创建本地账户"
  },
  "T0403-002": {
    "tactic": "持久化",
    "techniqueCode": "T0403",
    "technique": "创建账户",
    "subtechniqueCode": "002",
    "name": "创建域账户"
  },
  "T0403-003": {
    "tactic": "持久化",
    "techniqueCode": "T0403",
    "technique": "创建账户",
    "subtechniqueCode": "003",
    "name": "创建云账户"
  },
  "T0404-000": {
    "tactic": "持久化",
    "techniqueCode": "T0404",
    "technique": "滥用流量信令",
    "subtechniqueCode": "000",
    "name": "滥用流量信令"
  },
  "T0404-001": {
    "tactic": "持久化",
    "techniqueCode": "T0404",
    "technique": "滥用流量信令",
    "subtechniqueCode": "001",
    "name": "利用端口敲击"
  },
  "T0404-002": {
    "tactic": "持久化",
    "techniqueCode": "T0404",
    "technique": "滥用流量信令",
    "subtechniqueCode": "002",
    "name": "利用套接字过滤器"
  },
  "T0405-000": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "000",
    "name": "植入服务器扩展组件"
  },
  "T0405-001": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "001",
    "name": "劫持SQL存储过程执行链"
  },
  "T0405-002": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "002",
    "name": "劫持邮件传输管道"
  },
  "T0405-003": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "003",
    "name": "利用web shell 建立服务器后门"
  },
  "T0405-004": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "004",
    "name": "劫持IIS处理管道"
  },
  "T0405-005": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "005",
    "name": "劫持RDP服务链"
  },
  "T0405-006": {
    "tactic": "持久化",
    "techniqueCode": "T0405",
    "technique": "植入服务器扩展组件",
    "subtechniqueCode": "006",
    "name": "劫持ESXi启动链"
  },
  "T0406-000": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "000",
    "name": "篡改系统开机自检与引导过程"
  },
  "T0406-001": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "001",
    "name": "恶意篡改硬件接口层"
  },
  "T0406-002": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "002",
    "name": "劫持设备组件固件"
  },
  "T0406-003": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "003",
    "name": "劫持固件层启动链"
  },
  "T0406-004": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "004",
    "name": "劫持ROMMON固件攻击"
  },
  "T0406-005": {
    "tactic": "持久化",
    "techniqueCode": "T0406",
    "technique": "篡改系统开机自检与引导过程",
    "subtechniqueCode": "005",
    "name": "劫持TFTP引导攻击"
  },
  "T0407-000": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "000",
    "name": "恶意创建或篡改系统进程"
  },
  "T0407-001": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "001",
    "name": "创建或篡改启动代理"
  },
  "T0407-002": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "002",
    "name": "创建或篡改Systemd服务单元"
  },
  "T0407-003": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "003",
    "name": "创建或篡改Windows服务"
  },
  "T0407-004": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "004",
    "name": "创建或篡改Launch守护程序"
  },
  "T0407-005": {
    "tactic": "持久化",
    "techniqueCode": "T0407",
    "technique": "恶意创建或篡改系统进程",
    "subtechniqueCode": "005",
    "name": "创建或篡改容器或容器集群管理工具"
  },
  "T0408-000": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "000",
    "name": "滥用事件触发机制"
  },
  "T0408-001": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "001",
    "name": "篡改默认文件关联机制"
  },
  "T0408-002": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "002",
    "name": "劫持屏幕保护触发机制"
  },
  "T0408-003": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "003",
    "name": "劫持WMI事件订阅机制"
  },
  "T0408-004": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "004",
    "name": "篡改Shell初始化脚本"
  },
  "T0408-005": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "005",
    "name": "劫持信号中断处理"
  },
  "T0408-006": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "006",
    "name": "劫持Mach-O二进制加载"
  },
  "T0408-007": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "007",
    "name": "注册 Netsh Helper 后门"
  },
  "T0408-008": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "008",
    "name": "劫持辅助功能启动机制"
  },
  "T0408-009": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "009",
    "name": "劫持进程创建 API 加载链"
  },
  "T0408-010": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "010",
    "name": "劫持全局DLL强制注入机制"
  },
  "T0408-011": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "011",
    "name": "劫持应用兼容性填充引擎"
  },
  "T0408-012": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "012",
    "name": "劫持映像执行触发恶意负载"
  },
  "T0408-013": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "013",
    "name": "植入 PowerShell 启动脚本"
  },
  "T0408-014": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "014",
    "name": "劫持Emond事件触发机制"
  },
  "T0408-015": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "015",
    "name": "篡改 COM 组件注册表项"
  },
  "T0408-016": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "016",
    "name": "篡改安装包后门植入"
  },
  "T0408-017": {
    "tactic": "持久化",
    "techniqueCode": "T0408",
    "technique": "滥用事件触发机制",
    "subtechniqueCode": "017",
    "name": "劫持Udev硬件事件触发机制"
  },
  "T0409-000": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "000",
    "name": "利用系统启动或登录的自启程序"
  },
  "T0409-001": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "001",
    "name": "篡改注册表运行键与启动文件夹"
  },
  "T0409-002": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "002",
    "name": "篡改LSA认证包加载项"
  },
  "T0409-003": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "003",
    "name": "劫持时间服务加载链"
  },
  "T0409-004": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "004",
    "name": "劫持Winlogon登录链"
  },
  "T0409-005": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "005",
    "name": "劫持LSA安全支持提供程序"
  },
  "T0409-006": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "006",
    "name": "篡改内核模块加载链"
  },
  "T0409-007": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "007",
    "name": "劫持macOS登录恢复链"
  },
  "T0409-008": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "008",
    "name": "篡改LSA安全子系统驱动链"
  },
  "T0409-009": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "009",
    "name": "篡改启动快捷方式链"
  },
  "T0409-010": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "010",
    "name": "篡改端口监视器配置加载恶意模块"
  },
  "T0409-012": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "012",
    "name": "劫持打印后台服务处理器链"
  },
  "T0409-013": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "013",
    "name": "篡改XDG自动启动链"
  },
  "T0409-014": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "014",
    "name": "劫持Active Setup初始化链"
  },
  "T0409-015": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "015",
    "name": "劫持macOS用户登录项链"
  },
  "T0409-016": {
    "tactic": "持久化",
    "techniqueCode": "T0409",
    "technique": "利用系统启动或登录的自启程序",
    "subtechniqueCode": "016",
    "name": "驱动加载（越基线）"
  },
  "T0410-000": {
    "tactic": "持久化",
    "techniqueCode": "T0410",
    "technique": "篡改主机二进制文件",
    "subtechniqueCode": "000",
    "name": "篡改主机二进制文件"
  },
  "T0410-001": {
    "tactic": "持久化",
    "techniqueCode": "T0410",
    "technique": "篡改主机二进制文件",
    "subtechniqueCode": "001",
    "name": "程序文件可信验证未通过"
  },
  "T0411-000": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "000",
    "name": "篡改身份验证过程"
  },
  "T0411-001": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "001",
    "name": "篡改域控制器认证"
  },
  "T0411-002": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "002",
    "name": "篡改密码过滤 DLL"
  },
  "T0411-003": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "003",
    "name": "篡改可插拔模块"
  },
  "T0411-004": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "004",
    "name": "篡改网络设备认证"
  },
  "T0411-005": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "005",
    "name": "滥用可逆密码加密"
  },
  "T0411-006": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "006",
    "name": "篡改多因素身份认证"
  },
  "T0411-007": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "007",
    "name": "篡改混合身份配置"
  },
  "T0411-008": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "008",
    "name": "篡改网络提供程序 DLL"
  },
  "T0411-009": {
    "tactic": "持久化",
    "techniqueCode": "T0411",
    "technique": "篡改身份验证过程",
    "subtechniqueCode": "009",
    "name": "篡改条件访问策略"
  },
  "T0412-000": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "000",
    "name": "劫持执行流程"
  },
  "T0412-001": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "001",
    "name": "劫持DLL加载"
  },
  "T0412-004": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "004",
    "name": "劫持动态库加载"
  },
  "T0412-005": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "005",
    "name": "利用安装文件权限漏洞"
  },
  "T0412-006": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "006",
    "name": "劫持动态链接器"
  },
  "T0412-007": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "007",
    "name": "劫持环境变量"
  },
  "T0412-008": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "008",
    "name": "劫持搜索顺序"
  },
  "T0412-009": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "009",
    "name": "利用未引号路径拦截执行"
  },
  "T0412-010": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "010",
    "name": "利用服务文件权限漏洞"
  },
  "T0412-011": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "011",
    "name": "利用服务注册表权限漏洞"
  },
  "T0412-012": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "012",
    "name": "劫持 COR_PROFILER 环境变量"
  },
  "T0412-013": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "013",
    "name": "劫持内核回调表"
  },
  "T0412-014": {
    "tactic": "持久化",
    "techniqueCode": "T0412",
    "technique": "劫持执行流程",
    "subtechniqueCode": "014",
    "name": "劫持应用程序域管理程序"
  },
  "T0413-000": {
    "tactic": "持久化",
    "techniqueCode": "T0413",
    "technique": "篡改电源设置",
    "subtechniqueCode": "000",
    "name": "篡改电源设置"
  },
  "T0414-000": {
    "tactic": "持久化",
    "techniqueCode": "T0414",
    "technique": "独占控制权",
    "subtechniqueCode": "000",
    "name": "独占控制权"
  },
  "T0501-000": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "000",
    "name": "利用进程注入"
  },
  "T0501-001": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "001",
    "name": "利用动态链接库（DLL）"
  },
  "T0501-002": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "002",
    "name": "利用可移植的可执行文件（PE）"
  },
  "T0501-003": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "003",
    "name": "注入恶意代码到被劫持的进程"
  },
  "T0501-004": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "004",
    "name": "利用异步过程调用（APC）队列"
  },
  "T0501-005": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "005",
    "name": "利用线程本地存储（TLS）回调"
  },
  "T0501-008": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "008",
    "name": "利用ptrace（进程跟踪）系统调用"
  },
  "T0501-009": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "009",
    "name": "利用 /proc 文件系统"
  },
  "T0501-011": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "011",
    "name": "利用额外窗口内存（EWM）"
  },
  "T0501-012": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "012",
    "name": "利用进程掏空"
  },
  "T0501-013": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "013",
    "name": "利用进程分身"
  },
  "T0501-014": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "014",
    "name": "利用VDSO劫持"
  },
  "T0501-015": {
    "tactic": "提升权限",
    "techniqueCode": "T0501",
    "technique": "利用进程注入",
    "subtechniqueCode": "015",
    "name": "滥用列表视图空间"
  },
  "T0502-000": {
    "tactic": "提升权限",
    "techniqueCode": "T0502",
    "technique": "利用软件漏洞提升权限",
    "subtechniqueCode": "000",
    "name": "利用软件漏洞提升权限"
  },
  "T0503-000": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "000",
    "name": "滥用权限提升控制机制"
  },
  "T0503-001": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "001",
    "name": "篡改Setuid/Setgid配置"
  },
  "T0503-002": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "002",
    "name": "绕过用户账户控制（UAC）"
  },
  "T0503-003": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "003",
    "name": "滥用sudo缓存和/或使用sudoers文件"
  },
  "T0503-004": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "004",
    "name": "利用API通过提示用户输入凭据"
  },
  "T0503-005": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "005",
    "name": "滥用临时提升的云访问权限"
  },
  "T0503-006": {
    "tactic": "提升权限",
    "techniqueCode": "T0503",
    "technique": "滥用权限提升控制机制",
    "subtechniqueCode": "006",
    "name": "滥用透明度、同意和控制（TCC）服务或数据库"
  },
  "T0601-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0601",
    "technique": "利用Rootkit",
    "subtechniqueCode": "000",
    "name": "利用Rootkit"
  },
  "T0602-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "000",
    "name": "混淆/编码文件或信息"
  },
  "T0602-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "001",
    "name": "滥用二进制垃圾数据"
  },
  "T0602-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "002",
    "name": "滥用软件打包或虚拟机软件"
  },
  "T0602-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "003",
    "name": "滥用隐写术"
  },
  "T0602-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "004",
    "name": "混淆源代码到可执行文件"
  },
  "T0602-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "005",
    "name": "删除攻击者工具的指示器"
  },
  "T0602-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "006",
    "name": "利用HTML走私"
  },
  "T0602-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "007",
    "name": "混淆并动态解析API函数"
  },
  "T0602-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "008",
    "name": "利用剥离式载荷"
  },
  "T0602-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "009",
    "name": "利用嵌入式负载"
  },
  "T0602-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "010",
    "name": "混淆命令"
  },
  "T0602-011": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "011",
    "name": "利用无文件存储"
  },
  "T0602-012": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "012",
    "name": "利用LNK走私"
  },
  "T0602-013": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "013",
    "name": "利用加密或编码文件"
  },
  "T0602-014": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "014",
    "name": "利用多态代码"
  },
  "T0602-015": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "015",
    "name": "利用压缩"
  },
  "T0602-016": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "016",
    "name": "利用垃圾代码或死代码"
  },
  "T0602-017": {
    "tactic": "规避防御",
    "techniqueCode": "T0602",
    "technique": "混淆/编码文件或信息",
    "subtechniqueCode": "017",
    "name": "利用SVG走私"
  },
  "T0603-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "000",
    "name": "伪装自身"
  },
  "T0603-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "001",
    "name": "模仿有效代码签名"
  },
  "T0603-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "002",
    "name": "滥用从右到左覆盖"
  },
  "T0603-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "003",
    "name": "重命名为合法程序"
  },
  "T0603-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "004",
    "name": "伪装为合法任务或服务"
  },
  "T0603-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "005",
    "name": "伪装为合法的资源名称或位置"
  },
  "T0603-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "006",
    "name": "篡改文件的扩展名"
  },
  "T0603-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "007",
    "name": "滥用文件的双扩展名"
  },
  "T0603-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "008",
    "name": "伪装文件类型"
  },
  "T0603-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "009",
    "name": "断开与父进程的关联关系"
  },
  "T0603-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "010",
    "name": "伪装为合法账户名称"
  },
  "T0603-011": {
    "tactic": "规避防御",
    "techniqueCode": "T0603",
    "technique": "伪装自身",
    "subtechniqueCode": "011",
    "name": "篡改进程的内存参数"
  },
  "T0604-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "000",
    "name": "清除入侵痕迹"
  },
  "T0604-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "001",
    "name": "清除 Windows 事件日志"
  },
  "T0604-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "002",
    "name": "清除 Linux 或 Mac 系统日志"
  },
  "T0604-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "003",
    "name": "清除命令历史记录"
  },
  "T0604-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "004",
    "name": "删除文件"
  },
  "T0604-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "005",
    "name": "删除网络共享连接"
  },
  "T0604-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "006",
    "name": "篡改时间戳"
  },
  "T0604-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "007",
    "name": "清除网络连接历史记录和配置"
  },
  "T0604-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "008",
    "name": "清除邮箱数据"
  },
  "T0604-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "009",
    "name": "清除持久性关联"
  },
  "T0604-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0604",
    "technique": "清除入侵痕迹",
    "subtechniqueCode": "010",
    "name": "重新定位恶意软件"
  },
  "T0605-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0605",
    "technique": "反混淆/解码文件或信息",
    "subtechniqueCode": "000",
    "name": "反混淆/解码文件或信息"
  },
  "T0606-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0606",
    "technique": "利用系统和应用程序漏洞",
    "subtechniqueCode": "000",
    "name": "利用系统和应用程序漏洞"
  },
  "T0607-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "000",
    "name": "滥用受信任的二进制文件代理执行"
  },
  "T0607-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "001",
    "name": "利用编译型HTML文件"
  },
  "T0607-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "002",
    "name": "利用控制面板执行"
  },
  "T0607-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "003",
    "name": "利用CMSTP代理执行"
  },
  "T0607-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "004",
    "name": "利用.NET工具代理执行"
  },
  "T0607-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "005",
    "name": "利用MSHTA代理执行"
  },
  "T0607-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "007",
    "name": "利用MSIEXEC代理执行"
  },
  "T0607-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "008",
    "name": "利用ODBCCONF代理执行"
  },
  "T0607-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "009",
    "name": "劫持.NET COM 注册机制"
  },
  "T0607-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "010",
    "name": "利用Regsvr32代理执行"
  },
  "T0607-011": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "011",
    "name": "利用Rundll32代理执行"
  },
  "T0607-012": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "012",
    "name": "利用Verclsid代理执行"
  },
  "T0607-013": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "013",
    "name": "利用Mavinject代理执行"
  },
  "T0607-014": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "014",
    "name": "利用MMC文件代理执行"
  },
  "T0607-015": {
    "tactic": "规避防御",
    "techniqueCode": "T0607",
    "technique": "滥用受信任的二进制文件代理执行",
    "subtechniqueCode": "015",
    "name": "利用Electron应用代理执行"
  },
  "T0608-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0608",
    "technique": "篡改文件和目录权限",
    "subtechniqueCode": "000",
    "name": "篡改文件和目录权限"
  },
  "T0608-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0608",
    "technique": "篡改文件和目录权限",
    "subtechniqueCode": "001",
    "name": "篡改Windows文件和目录权限"
  },
  "T0608-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0608",
    "technique": "篡改文件和目录权限",
    "subtechniqueCode": "002",
    "name": "篡改Linux和Mac文件和目录权限"
  },
  "T0608-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0608",
    "technique": "篡改文件和目录权限",
    "subtechniqueCode": "003",
    "name": "文件变更（越基线）"
  },
  "T0609-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0609",
    "technique": "利用执行护栏",
    "subtechniqueCode": "000",
    "name": "利用执行护栏"
  },
  "T0609-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0609",
    "technique": "利用执行护栏",
    "subtechniqueCode": "001",
    "name": "利用环境监控"
  },
  "T0609-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0609",
    "technique": "利用执行护栏",
    "subtechniqueCode": "002",
    "name": "利用互斥锁状态"
  },
  "T0610-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0610",
    "technique": "规避虚拟化/沙箱防御",
    "subtechniqueCode": "000",
    "name": "规避虚拟化/沙箱防御"
  },
  "T0610-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0610",
    "technique": "规避虚拟化/沙箱防御",
    "subtechniqueCode": "001",
    "name": "利用系统检查"
  },
  "T0610-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0610",
    "technique": "规避虚拟化/沙箱防御",
    "subtechniqueCode": "002",
    "name": "利用基于用户活动的检查"
  },
  "T0610-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0610",
    "technique": "规避虚拟化/沙箱防御",
    "subtechniqueCode": "003",
    "name": "利用延时"
  },
  "T0611-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "000",
    "name": "破坏信任机制"
  },
  "T0611-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "001",
    "name": "绕过 Gatekeeper"
  },
  "T0611-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "002",
    "name": "伪造代码签名"
  },
  "T0611-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "003",
    "name": "劫持 SIP 与信任组件"
  },
  "T0611-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "004",
    "name": "安装恶意根证书"
  },
  "T0611-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "005",
    "name": "绕过网页标记检测"
  },
  "T0611-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0611",
    "technique": "破坏信任机制",
    "subtechniqueCode": "006",
    "name": "篡改代码签名策略"
  },
  "T0612-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "000",
    "name": "恶意修改组件"
  },
  "T0612-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "001",
    "name": "禁用或修改安全工具"
  },
  "T0612-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "002",
    "name": "禁用 Windows 事件日志"
  },
  "T0612-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "003",
    "name": "破坏命令历史记录"
  },
  "T0612-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "004",
    "name": "禁用或修改系统防火墙"
  },
  "T0612-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "006",
    "name": "收集和分析传感器的指标或时间"
  },
  "T0612-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "007",
    "name": "关闭或修改云防火墙"
  },
  "T0612-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "008",
    "name": "禁用或修改 Cloud Logs"
  },
  "T0612-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "009",
    "name": "滥用启动安全模式"
  },
  "T0612-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "010",
    "name": "利用降级攻击"
  },
  "T0612-011": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "011",
    "name": "伪造安全警报"
  },
  "T0612-012": {
    "tactic": "规避防御",
    "techniqueCode": "T0612",
    "technique": "恶意修改组件",
    "subtechniqueCode": "012",
    "name": "恶意禁用或修改 Linux 审计系统"
  },
  "T0613-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "000",
    "name": "隐藏恶意行为相关的工件"
  },
  "T0613-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "001",
    "name": "隐藏文件和目录"
  },
  "T0613-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "002",
    "name": "隐藏用户账户"
  },
  "T0613-003": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "003",
    "name": "隐藏程序窗口"
  },
  "T0613-004": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "004",
    "name": "修改NTFS文件属性"
  },
  "T0613-005": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "005",
    "name": "隐藏文件系统"
  },
  "T0613-006": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "006",
    "name": "运行虚拟实例"
  },
  "T0613-007": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "007",
    "name": "篡改VBA代码隐藏"
  },
  "T0613-008": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "008",
    "name": "设置电子邮件隐藏规则"
  },
  "T0613-009": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "009",
    "name": "利用资源分叉隐藏"
  },
  "T0613-010": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "010",
    "name": "欺骗进程参数"
  },
  "T0613-011": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "011",
    "name": "利用忽略进程中断信号"
  },
  "T0613-012": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "012",
    "name": "添加安全软件白名单路径"
  },
  "T0613-013": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "013",
    "name": "挂载伪装目录"
  },
  "T0613-014": {
    "tactic": "规避防御",
    "techniqueCode": "T0613",
    "technique": "隐藏恶意行为相关的工件",
    "subtechniqueCode": "014",
    "name": "篡改扩展属性"
  },
  "T0614-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0614",
    "technique": "恶意桥接网络边界",
    "subtechniqueCode": "000",
    "name": "恶意桥接网络边界"
  },
  "T0614-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0614",
    "technique": "恶意桥接网络边界",
    "subtechniqueCode": "001",
    "name": "篡改网络地址转换（NAT）配置"
  },
  "T0615-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0615",
    "technique": "破坏网络设备的加密功能",
    "subtechniqueCode": "000",
    "name": "破坏网络设备的加密功能"
  },
  "T0615-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0615",
    "technique": "破坏网络设备的加密功能",
    "subtechniqueCode": "001",
    "name": "降低加密信道的密钥强度"
  },
  "T0615-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0615",
    "technique": "破坏网络设备的加密功能",
    "subtechniqueCode": "002",
    "name": "恶意禁用加密硬件"
  },
  "T0616-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0616",
    "technique": "篡改系统镜像",
    "subtechniqueCode": "000",
    "name": "篡改系统镜像"
  },
  "T0616-001": {
    "tactic": "规避防御",
    "techniqueCode": "T0616",
    "technique": "篡改系统镜像",
    "subtechniqueCode": "001",
    "name": "篡改网络设备的操作系统"
  },
  "T0616-002": {
    "tactic": "规避防御",
    "techniqueCode": "T0616",
    "technique": "篡改系统镜像",
    "subtechniqueCode": "002",
    "name": "利用降级系统映像"
  },
  "T0617-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0617",
    "technique": "利用反射式代码加载",
    "subtechniqueCode": "000",
    "name": "利用反射式代码加载"
  },
  "T0618-000": {
    "tactic": "规避防御",
    "techniqueCode": "T0618",
    "technique": "检测及规避调试器",
    "subtechniqueCode": "000",
    "name": "检测及规避调试器"
  },
  "T0701-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "000",
    "name": "窃取操作系统凭据"
  },
  "T0701-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "001",
    "name": "转储LSASS内存敏感数据"
  },
  "T0701-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "002",
    "name": "转储SAM凭据"
  },
  "T0701-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "003",
    "name": "转储NTDS.dit文件"
  },
  "T0701-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "004",
    "name": "转储LAS机密"
  },
  "T0701-005": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "005",
    "name": "转储缓存的域凭据"
  },
  "T0701-006": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "006",
    "name": "采用DCSync攻击技术"
  },
  "T0701-007": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "007",
    "name": "利用Proc文件系统获取凭据"
  },
  "T0701-008": {
    "tactic": "凭据访问",
    "techniqueCode": "T0701",
    "technique": "窃取操作系统凭据",
    "subtechniqueCode": "008",
    "name": "转储/etc/passwd和/etc/shadow"
  },
  "T0702-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0702",
    "technique": "利用网络嗅探",
    "subtechniqueCode": "000",
    "name": "利用网络嗅探"
  },
  "T0703-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0703",
    "technique": "捕获输入",
    "subtechniqueCode": "000",
    "name": "捕获输入"
  },
  "T0703-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0703",
    "technique": "捕获输入",
    "subtechniqueCode": "001",
    "name": "捕获键盘记录"
  },
  "T0703-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0703",
    "technique": "捕获输入",
    "subtechniqueCode": "002",
    "name": "捕获GUI输入"
  },
  "T0703-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0703",
    "technique": "捕获输入",
    "subtechniqueCode": "003",
    "name": "捕获Web门户输入"
  },
  "T0703-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0703",
    "technique": "捕获输入",
    "subtechniqueCode": "004",
    "name": "捕获API调用"
  },
  "T0704-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0704",
    "technique": "利用口令爆破",
    "subtechniqueCode": "000",
    "name": "暴力破解密码"
  },
  "T0704-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0704",
    "technique": "利用口令爆破",
    "subtechniqueCode": "001",
    "name": "密码猜测"
  },
  "T0704-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0704",
    "technique": "利用口令爆破",
    "subtechniqueCode": "002",
    "name": "密码破解"
  },
  "T0704-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0704",
    "technique": "利用口令爆破",
    "subtechniqueCode": "003",
    "name": "密码喷洒"
  },
  "T0704-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0704",
    "technique": "利用口令爆破",
    "subtechniqueCode": "004",
    "name": "撞库攻击"
  },
  "T0705-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0705",
    "technique": "拦截和绕过多因素验证",
    "subtechniqueCode": "000",
    "name": "绕过多因素身份验证"
  },
  "T0706-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0706",
    "technique": "利用漏洞窃取凭据",
    "subtechniqueCode": "000",
    "name": "利用漏洞窃取凭据"
  },
  "T0707-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0707",
    "technique": "窃取应用程序访问令牌",
    "subtechniqueCode": "000",
    "name": "窃取应用程序访问令牌"
  },
  "T0708-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "000",
    "name": "利用未安全存储的凭据"
  },
  "T0708-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "001",
    "name": "窃取配置文件凭据"
  },
  "T0708-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "002",
    "name": "窃取注册表凭据"
  },
  "T0708-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "003",
    "name": "窃取Bash历史凭据"
  },
  "T0708-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "004",
    "name": "窃取未加密私钥"
  },
  "T0708-005": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "005",
    "name": "滥用调控云元数据API"
  },
  "T0708-006": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "006",
    "name": "窃取组策略凭据"
  },
  "T0708-007": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "007",
    "name": "提取容器运行时凭据"
  },
  "T0708-008": {
    "tactic": "凭据访问",
    "techniqueCode": "T0708",
    "technique": "窃取未安全存储的凭据",
    "subtechniqueCode": "008",
    "name": "窃取协作网安平台底座通信凭据"
  },
  "T0709-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "000",
    "name": "提取密码存储凭据"
  },
  "T0709-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "001",
    "name": "提取 Keychain 凭据"
  },
  "T0709-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "002",
    "name": "读取securityd内存"
  },
  "T0709-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "003",
    "name": "窃取Web浏览器凭据"
  },
  "T0709-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "004",
    "name": "读取 Windows 凭据存储"
  },
  "T0709-005": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "005",
    "name": "破解密码管理器"
  },
  "T0709-006": {
    "tactic": "凭据访问",
    "techniqueCode": "T0709",
    "technique": "窃取密码存储库中的凭据",
    "subtechniqueCode": "006",
    "name": "窃取云密钥管理存储"
  },
  "T0710-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "000",
    "name": "劫持通信链路"
  },
  "T0710-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "001",
    "name": "伪造 LLMNR/NBT-NS 响应并中继 SMB 流量"
  },
  "T0710-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "002",
    "name": "劫持 ARP 缓存重定向流量"
  },
  "T0710-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "003",
    "name": "伪造 DHCP 服务器分配恶意网关"
  },
  "T0710-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "004",
    "name": "伪造同名无线接入点"
  },
  "T0710-005": {
    "tactic": "凭据访问",
    "techniqueCode": "T0710",
    "technique": "利用中间敌手攻击",
    "subtechniqueCode": "005",
    "name": "ARP学习（越基线）"
  },
  "T0711-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "000",
    "name": "窃取或伪造 Kerberos 票证"
  },
  "T0711-001": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "001",
    "name": "伪造黄金票据"
  },
  "T0711-002": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "002",
    "name": "伪造银票据"
  },
  "T0711-003": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "003",
    "name": "获取服务票据（Kerberoast）"
  },
  "T0711-004": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "004",
    "name": "获取AS-REP哈希"
  },
  "T0711-005": {
    "tactic": "凭据访问",
    "techniqueCode": "T0711",
    "technique": "窃取或伪造Kerberos票据",
    "subtechniqueCode": "005",
    "name": "窃取票据缓存文件"
  },
  "T0712-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0712",
    "technique": "生成多因素验证请求",
    "subtechniqueCode": "000",
    "name": "生成多重身份验证请求"
  },
  "T0713-000": {
    "tactic": "凭据访问",
    "techniqueCode": "T0713",
    "technique": "窃取或伪造身份验证证书",
    "subtechniqueCode": "000",
    "name": "窃取或伪造身份验证证书"
  },
  "T0801-000": {
    "tactic": "发现",
    "techniqueCode": "T0801",
    "technique": "发现系统服务",
    "subtechniqueCode": "000",
    "name": "发现系统服务"
  },
  "T0802-000": {
    "tactic": "发现",
    "techniqueCode": "T0802",
    "technique": "发现已经打开的应用程序窗口",
    "subtechniqueCode": "000",
    "name": "发现应用程序窗口列表"
  },
  "T0803-000": {
    "tactic": "发现",
    "techniqueCode": "T0803",
    "technique": "发现系统网络配置",
    "subtechniqueCode": "000",
    "name": "发现系统网络配置"
  },
  "T0803-001": {
    "tactic": "发现",
    "techniqueCode": "T0803",
    "technique": "发现系统网络配置",
    "subtechniqueCode": "001",
    "name": "发现internet配置"
  },
  "T0803-002": {
    "tactic": "发现",
    "techniqueCode": "T0803",
    "technique": "发现系统网络配置",
    "subtechniqueCode": "002",
    "name": "发现Wi-Fi配置"
  },
  "T0804-000": {
    "tactic": "发现",
    "techniqueCode": "T0804",
    "technique": "发现远程存活系统",
    "subtechniqueCode": "000",
    "name": "发现远程系统"
  },
  "T0805-000": {
    "tactic": "发现",
    "techniqueCode": "T0805",
    "technique": "枚举系统用户",
    "subtechniqueCode": "000",
    "name": "枚举系统用户"
  },
  "T0806-000": {
    "tactic": "发现",
    "techniqueCode": "T0806",
    "technique": "发现网络服务",
    "subtechniqueCode": "000",
    "name": "发现网络服务"
  },
  "T0807-000": {
    "tactic": "发现",
    "techniqueCode": "T0807",
    "technique": "探测网络拓扑结构",
    "subtechniqueCode": "000",
    "name": "探测网络拓扑结构"
  },
  "T0808-000": {
    "tactic": "发现",
    "techniqueCode": "T0808",
    "technique": "发现活动进程",
    "subtechniqueCode": "000",
    "name": "发现活动进程"
  },
  "T0809-000": {
    "tactic": "发现",
    "techniqueCode": "T0809",
    "technique": "发现组及其权限",
    "subtechniqueCode": "000",
    "name": "发现组及其权限"
  },
  "T0809-001": {
    "tactic": "发现",
    "techniqueCode": "T0809",
    "technique": "发现组及其权限",
    "subtechniqueCode": "001",
    "name": "发现本地组"
  },
  "T0809-002": {
    "tactic": "发现",
    "techniqueCode": "T0809",
    "technique": "发现组及其权限",
    "subtechniqueCode": "002",
    "name": "发现域组"
  },
  "T0809-003": {
    "tactic": "发现",
    "techniqueCode": "T0809",
    "technique": "发现组及其权限",
    "subtechniqueCode": "003",
    "name": "发现云组"
  },
  "T0810-000": {
    "tactic": "发现",
    "techniqueCode": "T0810",
    "technique": "发现系统信息",
    "subtechniqueCode": "000",
    "name": "发现系统信息"
  },
  "T0811-000": {
    "tactic": "发现",
    "techniqueCode": "T0811",
    "technique": "发现文件和目录",
    "subtechniqueCode": "000",
    "name": "发现文件目录信息"
  },
  "T0811-001": {
    "tactic": "发现",
    "techniqueCode": "T0811",
    "technique": "发现文件和目录",
    "subtechniqueCode": "001",
    "name": "文件访问（越基线）"
  },
  "T0812-000": {
    "tactic": "发现",
    "techniqueCode": "T0812",
    "technique": "发现账户",
    "subtechniqueCode": "000",
    "name": "发现账户信息"
  },
  "T0812-001": {
    "tactic": "发现",
    "techniqueCode": "T0812",
    "technique": "发现账户",
    "subtechniqueCode": "001",
    "name": "发现本地账户信息"
  },
  "T0812-002": {
    "tactic": "发现",
    "techniqueCode": "T0812",
    "technique": "发现账户",
    "subtechniqueCode": "002",
    "name": "发现域账户信息"
  },
  "T0812-003": {
    "tactic": "发现",
    "techniqueCode": "T0812",
    "technique": "发现账户",
    "subtechniqueCode": "003",
    "name": "发现电子邮件账户信息"
  },
  "T0812-004": {
    "tactic": "发现",
    "techniqueCode": "T0812",
    "technique": "发现账户",
    "subtechniqueCode": "004",
    "name": "发现云账户信息"
  },
  "T0813-000": {
    "tactic": "发现",
    "techniqueCode": "T0813",
    "technique": "发现外设设备",
    "subtechniqueCode": "000",
    "name": "发现外设设备"
  },
  "T0814-000": {
    "tactic": "发现",
    "techniqueCode": "T0814",
    "technique": "收集系统时间",
    "subtechniqueCode": "000",
    "name": "收集系统时间"
  },
  "T0815-000": {
    "tactic": "发现",
    "techniqueCode": "T0815",
    "technique": "发现网络共享",
    "subtechniqueCode": "000",
    "name": "发现网络共享"
  },
  "T0816-000": {
    "tactic": "发现",
    "techniqueCode": "T0816",
    "technique": "发现密码策略",
    "subtechniqueCode": "000",
    "name": "探测密码策略"
  },
  "T0817-000": {
    "tactic": "发现",
    "techniqueCode": "T0817",
    "technique": "发现软件列表",
    "subtechniqueCode": "000",
    "name": "发现软件列表"
  },
  "T0817-001": {
    "tactic": "发现",
    "techniqueCode": "T0817",
    "technique": "发现软件列表",
    "subtechniqueCode": "001",
    "name": "测绘防护设备资产拓扑"
  },
  "T0818-000": {
    "tactic": "发现",
    "techniqueCode": "T0818",
    "technique": "发现系统的地理位置",
    "subtechniqueCode": "000",
    "name": "发现系统位置"
  },
  "T0818-001": {
    "tactic": "发现",
    "techniqueCode": "T0818",
    "technique": "发现系统的地理位置",
    "subtechniqueCode": "001",
    "name": "发现系统语言"
  },
  "T0819-000": {
    "tactic": "发现",
    "techniqueCode": "T0819",
    "technique": "发现设备驱动程序",
    "subtechniqueCode": "000",
    "name": "发现设备驱动程序"
  },
  "T0820-000": {
    "tactic": "发现",
    "techniqueCode": "T0820",
    "technique": "发现系统和服务日志",
    "subtechniqueCode": "000",
    "name": "枚举日志"
  },
  "T0821-000": {
    "tactic": "发现",
    "techniqueCode": "T0821",
    "technique": "进行主动扫描",
    "subtechniqueCode": "000",
    "name": "进行主动扫描"
  },
  "T0821-001": {
    "tactic": "发现",
    "techniqueCode": "T0821",
    "technique": "进行主动扫描",
    "subtechniqueCode": "001",
    "name": "扫描IP"
  },
  "T0821-002": {
    "tactic": "发现",
    "techniqueCode": "T0821",
    "technique": "进行主动扫描",
    "subtechniqueCode": "002",
    "name": "扫描漏洞"
  },
  "T0821-003": {
    "tactic": "发现",
    "techniqueCode": "T0821",
    "technique": "进行主动扫描",
    "subtechniqueCode": "003",
    "name": "扫描单词列表"
  },
  "T0901-000": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "000",
    "name": "利用远程服务"
  },
  "T0901-001": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "001",
    "name": "利用远程桌面协议"
  },
  "T0901-002": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "002",
    "name": "利用SMB/Windows共享"
  },
  "T0901-003": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "003",
    "name": "利用DCOM"
  },
  "T0901-004": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "004",
    "name": "利用SSH"
  },
  "T0901-005": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "005",
    "name": "利用VNC"
  },
  "T0901-006": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "006",
    "name": "利用Windows远程管理"
  },
  "T0901-007": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "007",
    "name": "利用云服务"
  },
  "T0901-008": {
    "tactic": "横向移动",
    "techniqueCode": "T0901",
    "technique": "利用远程服务",
    "subtechniqueCode": "008",
    "name": "利用云VM连接"
  },
  "T0902-000": {
    "tactic": "横向移动",
    "techniqueCode": "T0902",
    "technique": "利用远程服务漏洞",
    "subtechniqueCode": "000",
    "name": "利用远程服务漏洞"
  },
  "T0902-001": {
    "tactic": "横向移动",
    "techniqueCode": "T0902",
    "technique": "利用远程服务漏洞",
    "subtechniqueCode": "001",
    "name": "不符合安全策略网络访问"
  },
  "T0902-002": {
    "tactic": "横向移动",
    "techniqueCode": "T0902",
    "technique": "利用远程服务漏洞",
    "subtechniqueCode": "002",
    "name": "网络访问（越基线）"
  },
  "T0903-000": {
    "tactic": "横向移动",
    "techniqueCode": "T0903",
    "technique": "利用内部鱼叉式网络钓鱼",
    "subtechniqueCode": "000",
    "name": "对内部横向钓鱼攻击"
  },
  "T0904-000": {
    "tactic": "横向移动",
    "techniqueCode": "T0904",
    "technique": "利用远程服务会话劫持",
    "subtechniqueCode": "000",
    "name": "劫持远程服务会话"
  },
  "T0904-001": {
    "tactic": "横向移动",
    "techniqueCode": "T0904",
    "technique": "利用远程服务会话劫持",
    "subtechniqueCode": "001",
    "name": "劫持SSH"
  },
  "T0904-002": {
    "tactic": "横向移动",
    "techniqueCode": "T0904",
    "technique": "利用远程服务会话劫持",
    "subtechniqueCode": "002",
    "name": "劫持RDP"
  },
  "T0905-000": {
    "tactic": "横向移动",
    "techniqueCode": "T0905",
    "technique": "传输工具和文件",
    "subtechniqueCode": "000",
    "name": "传输横向工具"
  },
  "T1001-000": {
    "tactic": "收集",
    "techniqueCode": "T1001",
    "technique": "收集本地系统数据",
    "subtechniqueCode": "000",
    "name": "收集本地系统数据"
  },
  "T1002-000": {
    "tactic": "收集",
    "techniqueCode": "T1002",
    "technique": "收集可移动介质中的数据",
    "subtechniqueCode": "000",
    "name": "收集可移动介质中的数据"
  },
  "T1003-000": {
    "tactic": "收集",
    "techniqueCode": "T1003",
    "technique": "收集网络共享数据",
    "subtechniqueCode": "000",
    "name": "收集网络共享数据"
  },
  "T1004-000": {
    "tactic": "收集",
    "techniqueCode": "T1004",
    "technique": "暂存窃取的数据",
    "subtechniqueCode": "000",
    "name": "暂存窃取的数据"
  },
  "T1004-001": {
    "tactic": "收集",
    "techniqueCode": "T1004",
    "technique": "暂存窃取的数据",
    "subtechniqueCode": "001",
    "name": "暂存数据至本地"
  },
  "T1004-002": {
    "tactic": "收集",
    "techniqueCode": "T1004",
    "technique": "暂存窃取的数据",
    "subtechniqueCode": "002",
    "name": "暂存数据至远端"
  },
  "T1005-000": {
    "tactic": "收集",
    "techniqueCode": "T1005",
    "technique": "截取桌面图像",
    "subtechniqueCode": "000",
    "name": "截取桌面图像"
  },
  "T1006-000": {
    "tactic": "收集",
    "techniqueCode": "T1006",
    "technique": "捕获剪贴板数据",
    "subtechniqueCode": "000",
    "name": "捕获剪贴板数据"
  },
  "T1007-000": {
    "tactic": "收集",
    "techniqueCode": "T1007",
    "technique": "自动化收集数据",
    "subtechniqueCode": "000",
    "name": "自动化收集数据"
  },
  "T1008-000": {
    "tactic": "收集",
    "techniqueCode": "T1008",
    "technique": "捕获音频中的敏感信息",
    "subtechniqueCode": "000",
    "name": "捕获音频中的敏感信息"
  },
  "T1009-000": {
    "tactic": "收集",
    "techniqueCode": "T1009",
    "technique": "捕获视频",
    "subtechniqueCode": "000",
    "name": "捕获视频"
  },
  "T1010-000": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "000",
    "name": "收集存储库中的数据"
  },
  "T1010-001": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "001",
    "name": "收集Confluence存储库中的数据"
  },
  "T1010-002": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "002",
    "name": "收集SharePoint存储库中的数据"
  },
  "T1010-003": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "003",
    "name": "收集代码库中的数据"
  },
  "T1010-004": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "004",
    "name": "利用客户关系管理软件（CRM）"
  },
  "T1010-005": {
    "tactic": "收集",
    "techniqueCode": "T1010",
    "technique": "收集存储库中的数据",
    "subtechniqueCode": "005",
    "name": "利用聊天应用"
  },
  "T1011-000": {
    "tactic": "收集",
    "techniqueCode": "T1011",
    "technique": "归档收集到的数据",
    "subtechniqueCode": "000",
    "name": "归档收集到的数据"
  },
  "T1011-001": {
    "tactic": "收集",
    "techniqueCode": "T1011",
    "technique": "归档收集到的数据",
    "subtechniqueCode": "001",
    "name": "利用实体归档数据"
  },
  "T1011-002": {
    "tactic": "收集",
    "techniqueCode": "T1011",
    "technique": "归档收集到的数据",
    "subtechniqueCode": "002",
    "name": "利用库归档数据"
  },
  "T1011-003": {
    "tactic": "收集",
    "techniqueCode": "T1011",
    "technique": "归档收集到的数据",
    "subtechniqueCode": "003",
    "name": "利用自定义方法归档数据"
  },
  "T1012-000": {
    "tactic": "收集",
    "techniqueCode": "T1012",
    "technique": "收集来自配置存储库的数据",
    "subtechniqueCode": "000",
    "name": "收集来自配置存储库的数据"
  },
  "T1012-001": {
    "tactic": "收集",
    "techniqueCode": "T1012",
    "technique": "收集来自配置存储库的数据",
    "subtechniqueCode": "001",
    "name": "转储MIB信息"
  },
  "T1012-002": {
    "tactic": "收集",
    "techniqueCode": "T1012",
    "technique": "收集来自配置存储库的数据",
    "subtechniqueCode": "002",
    "name": "转储网络设备配置信息"
  },
  "T1101-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1101",
    "technique": "混淆命令和控制的流量",
    "subtechniqueCode": "000",
    "name": "混淆命令和控制的流量"
  },
  "T1101-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1101",
    "technique": "混淆命令和控制的流量",
    "subtechniqueCode": "001",
    "name": "添加垃圾数据混淆"
  },
  "T1101-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1101",
    "technique": "混淆命令和控制的流量",
    "subtechniqueCode": "002",
    "name": "采用隐写术混淆"
  },
  "T1101-003": {
    "tactic": "命令和控制",
    "techniqueCode": "T1101",
    "technique": "混淆命令和控制的流量",
    "subtechniqueCode": "003",
    "name": "模拟合法协议混淆"
  },
  "T1102-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1102",
    "technique": "利用备用信道",
    "subtechniqueCode": "000",
    "name": "利用备用信道"
  },
  "T1103-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "000",
    "name": "利用应用层协议"
  },
  "T1103-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "001",
    "name": "利用web协议"
  },
  "T1103-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "002",
    "name": "利用文件传输协议"
  },
  "T1103-003": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "003",
    "name": "利用邮件协议"
  },
  "T1103-004": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "004",
    "name": "利用DNS协议"
  },
  "T1103-005": {
    "tactic": "命令和控制",
    "techniqueCode": "T1103",
    "technique": "利用应用层协议",
    "subtechniqueCode": "005",
    "name": "利用发布/订阅协议"
  },
  "T1104-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1104",
    "technique": "利用代理",
    "subtechniqueCode": "000",
    "name": "利用代理"
  },
  "T1104-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1104",
    "technique": "利用代理",
    "subtechniqueCode": "001",
    "name": "利用内部代理"
  },
  "T1104-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1104",
    "technique": "利用代理",
    "subtechniqueCode": "002",
    "name": "利用外部代理"
  },
  "T1104-003": {
    "tactic": "命令和控制",
    "techniqueCode": "T1104",
    "technique": "利用代理",
    "subtechniqueCode": "003",
    "name": "利用多级代理"
  },
  "T1104-004": {
    "tactic": "命令和控制",
    "techniqueCode": "T1104",
    "technique": "利用代理",
    "subtechniqueCode": "004",
    "name": "利用域名前置技术"
  },
  "T1105-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1105",
    "technique": "利用非应用层协议",
    "subtechniqueCode": "000",
    "name": "使用非应用层协议"
  },
  "T1106-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1106",
    "technique": "建立多段式命令和控制信道",
    "subtechniqueCode": "000",
    "name": "建立多段式命令和控制信道"
  },
  "T1107-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1107",
    "technique": "传输横向移动工具",
    "subtechniqueCode": "000",
    "name": "传输横向移动工具"
  },
  "T1108-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1108",
    "technique": "编码数据",
    "subtechniqueCode": "000",
    "name": "编码数据"
  },
  "T1108-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1108",
    "technique": "编码数据",
    "subtechniqueCode": "001",
    "name": "利用标准编码编码数据"
  },
  "T1108-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1108",
    "technique": "编码数据",
    "subtechniqueCode": "002",
    "name": "利用非标准编码编码数据"
  },
  "T1109-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1109",
    "technique": "利用远程访问工具",
    "subtechniqueCode": "000",
    "name": "利用远程访问工具"
  },
  "T1109-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1109",
    "technique": "利用远程访问工具",
    "subtechniqueCode": "001",
    "name": "利用IDE软件"
  },
  "T1109-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1109",
    "technique": "利用远程访问工具",
    "subtechniqueCode": "002",
    "name": "利用远程桌面软件"
  },
  "T1109-003": {
    "tactic": "命令和控制",
    "techniqueCode": "T1109",
    "technique": "利用远程访问工具",
    "subtechniqueCode": "003",
    "name": "利用远程访问硬件"
  },
  "T1110-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1110",
    "technique": "建立动态连接",
    "subtechniqueCode": "000",
    "name": "建立动态连接"
  },
  "T1110-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1110",
    "technique": "建立动态连接",
    "subtechniqueCode": "001",
    "name": "利用Fast Flux DNS"
  },
  "T1110-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1110",
    "technique": "建立动态连接",
    "subtechniqueCode": "002",
    "name": "利用域名生成算法"
  },
  "T1110-003": {
    "tactic": "命令和控制",
    "techniqueCode": "T1110",
    "technique": "建立动态连接",
    "subtechniqueCode": "003",
    "name": "窃取DNS返回结果"
  },
  "T1111-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1111",
    "technique": "利用非标准端口",
    "subtechniqueCode": "000",
    "name": "利用非标准端口"
  },
  "T1111-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1111",
    "technique": "利用非标准端口",
    "subtechniqueCode": "001",
    "name": "端口监听（越基线）"
  },
  "T1112-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1112",
    "technique": "利用隧道技术",
    "subtechniqueCode": "000",
    "name": "利用隧道技术"
  },
  "T1113-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1113",
    "technique": "利用加密技术",
    "subtechniqueCode": "000",
    "name": "利用加密技术"
  },
  "T1113-001": {
    "tactic": "命令和控制",
    "techniqueCode": "T1113",
    "technique": "利用加密技术",
    "subtechniqueCode": "001",
    "name": "利用对称加密技术"
  },
  "T1113-002": {
    "tactic": "命令和控制",
    "techniqueCode": "T1113",
    "technique": "利用加密技术",
    "subtechniqueCode": "002",
    "name": "利用非对称加密技术"
  },
  "T1114-000": {
    "tactic": "命令和控制",
    "techniqueCode": "T1114",
    "technique": "隐藏攻击者的基础设施",
    "subtechniqueCode": "000",
    "name": "隐藏攻击者的基础设施"
  },
  "T1201-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1201",
    "technique": "利用其他网络介质",
    "subtechniqueCode": "000",
    "name": "利用其他网络介质"
  },
  "T1201-001": {
    "tactic": "渗出数据",
    "techniqueCode": "T1201",
    "technique": "利用其他网络介质",
    "subtechniqueCode": "001",
    "name": "利用蓝牙"
  },
  "T1202-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1202",
    "technique": "自动化渗出数据",
    "subtechniqueCode": "000",
    "name": "自动化渗出数据"
  },
  "T1202-001": {
    "tactic": "渗出数据",
    "techniqueCode": "T1202",
    "technique": "自动化渗出数据",
    "subtechniqueCode": "001",
    "name": "利用流量镜像"
  },
  "T1203-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1203",
    "technique": "计划性的渗出数据",
    "subtechniqueCode": "000",
    "name": "计划性的渗出数据"
  },
  "T1204-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1204",
    "technique": "按阈值固定数据包",
    "subtechniqueCode": "000",
    "name": "按阈值固定数据包"
  },
  "T1205-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1205",
    "technique": "利用命令和控制信道",
    "subtechniqueCode": "000",
    "name": "利用命令和控制信道"
  },
  "T1206-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1206",
    "technique": "利用现有命令和控制信道的替代协议",
    "subtechniqueCode": "000",
    "name": "利用现有命令和控制信道的替代协议"
  },
  "T1206-001": {
    "tactic": "渗出数据",
    "techniqueCode": "T1206",
    "technique": "利用现有命令和控制信道的替代协议",
    "subtechniqueCode": "001",
    "name": "利用对称加密协议"
  },
  "T1206-002": {
    "tactic": "渗出数据",
    "techniqueCode": "T1206",
    "technique": "利用现有命令和控制信道的替代协议",
    "subtechniqueCode": "002",
    "name": "利用非对称加密协议"
  },
  "T1206-003": {
    "tactic": "渗出数据",
    "techniqueCode": "T1206",
    "technique": "利用现有命令和控制信道的替代协议",
    "subtechniqueCode": "003",
    "name": "利用未加密协议"
  },
  "T1207-000": {
    "tactic": "渗出数据",
    "techniqueCode": "T1207",
    "technique": "通过物理介质",
    "subtechniqueCode": "000",
    "name": "通过物理介质"
  },
  "T1207-001": {
    "tactic": "渗出数据",
    "techniqueCode": "T1207",
    "technique": "通过物理介质",
    "subtechniqueCode": "001",
    "name": "通过USB"
  },
  "T1301-000": {
    "tactic": "影响",
    "techniqueCode": "T1301",
    "technique": "导致数据损毁",
    "subtechniqueCode": "000",
    "name": "导致数据损毁"
  },
  "T1301-001": {
    "tactic": "影响",
    "techniqueCode": "T1301",
    "technique": "导致数据损毁",
    "subtechniqueCode": "001",
    "name": "导致云存储生命周期策略被篡改"
  },
  "T1302-000": {
    "tactic": "影响",
    "techniqueCode": "T1302",
    "technique": "导致数据加密",
    "subtechniqueCode": "000",
    "name": "导致数据加密"
  },
  "T1303-000": {
    "tactic": "影响",
    "techniqueCode": "T1303",
    "technique": "导致系统服务不可用",
    "subtechniqueCode": "000",
    "name": "导致系统服务不可用"
  },
  "T1304-000": {
    "tactic": "影响",
    "techniqueCode": "T1304",
    "technique": "导致系统内置恢复服务失效",
    "subtechniqueCode": "000",
    "name": "导致系统内置恢复服务失效"
  },
  "T1305-000": {
    "tactic": "影响",
    "techniqueCode": "T1305",
    "technique": "导致数据篡改",
    "subtechniqueCode": "000",
    "name": "导致数据篡改"
  },
  "T1305-001": {
    "tactic": "影响",
    "techniqueCode": "T1305",
    "technique": "导致数据篡改",
    "subtechniqueCode": "001",
    "name": "导致内部界面篡改"
  },
  "T1305-002": {
    "tactic": "影响",
    "techniqueCode": "T1305",
    "technique": "导致数据篡改",
    "subtechniqueCode": "002",
    "name": "导致对外页面篡改"
  },
  "T1306-000": {
    "tactic": "影响",
    "techniqueCode": "T1306",
    "technique": "导致底层固件损坏",
    "subtechniqueCode": "000",
    "name": "导致底层固件损坏"
  },
  "T1307-000": {
    "tactic": "影响",
    "techniqueCode": "T1307",
    "technique": "导致系统资源劫持",
    "subtechniqueCode": "000",
    "name": "导致系统资源劫持"
  },
  "T1307-001": {
    "tactic": "影响",
    "techniqueCode": "T1307",
    "technique": "导致系统资源劫持",
    "subtechniqueCode": "001",
    "name": "导致服务器算力劫持"
  },
  "T1307-002": {
    "tactic": "影响",
    "techniqueCode": "T1307",
    "technique": "导致系统资源劫持",
    "subtechniqueCode": "002",
    "name": "导致宽带资源劫持"
  },
  "T1307-003": {
    "tactic": "影响",
    "techniqueCode": "T1307",
    "technique": "导致系统资源劫持",
    "subtechniqueCode": "003",
    "name": "导致短信接口劫持"
  },
  "T1307-004": {
    "tactic": "影响",
    "techniqueCode": "T1307",
    "technique": "导致系统资源劫持",
    "subtechniqueCode": "004",
    "name": "导致云服务功能劫持"
  },
  "T1308-000": {
    "tactic": "影响",
    "techniqueCode": "T1308",
    "technique": "导致网络拒绝服务",
    "subtechniqueCode": "000",
    "name": "导致网络拒绝服务"
  },
  "T1308-001": {
    "tactic": "影响",
    "techniqueCode": "T1308",
    "technique": "导致网络拒绝服务",
    "subtechniqueCode": "001",
    "name": "导致直接泛洪攻击"
  },
  "T1308-002": {
    "tactic": "影响",
    "techniqueCode": "T1308",
    "technique": "导致网络拒绝服务",
    "subtechniqueCode": "002",
    "name": "导致间接泛洪攻击"
  },
  "T1309-000": {
    "tactic": "影响",
    "techniqueCode": "T1309",
    "technique": "导致终端拒绝服务",
    "subtechniqueCode": "000",
    "name": "导致终端拒绝服务"
  },
  "T1309-001": {
    "tactic": "影响",
    "techniqueCode": "T1309",
    "technique": "导致终端拒绝服务",
    "subtechniqueCode": "001",
    "name": "导致操作系统拒绝服务"
  },
  "T1309-002": {
    "tactic": "影响",
    "techniqueCode": "T1309",
    "technique": "导致终端拒绝服务",
    "subtechniqueCode": "002",
    "name": "导致服务拒绝服务"
  },
  "T1309-003": {
    "tactic": "影响",
    "techniqueCode": "T1309",
    "technique": "导致终端拒绝服务",
    "subtechniqueCode": "003",
    "name": "导致应用拒绝服务"
  },
  "T1309-004": {
    "tactic": "影响",
    "techniqueCode": "T1309",
    "technique": "导致终端拒绝服务",
    "subtechniqueCode": "004",
    "name": "利用应用程序或系统漏洞拒绝服务"
  },
  "T1310-000": {
    "tactic": "影响",
    "techniqueCode": "T1310",
    "technique": "导致系统关闭或重启",
    "subtechniqueCode": "000",
    "name": "导致系统关闭或重启"
  },
  "T1311-000": {
    "tactic": "影响",
    "techniqueCode": "T1311",
    "technique": "导致账户权限失效",
    "subtechniqueCode": "000",
    "name": "导致账户权限失效"
  },
  "T1312-000": {
    "tactic": "影响",
    "techniqueCode": "T1312",
    "technique": "导致磁盘擦除",
    "subtechniqueCode": "000",
    "name": "导致磁盘擦除"
  },
  "T1312-001": {
    "tactic": "影响",
    "techniqueCode": "T1312",
    "technique": "导致磁盘擦除",
    "subtechniqueCode": "001",
    "name": "导致磁盘内容擦除"
  },
  "T1312-002": {
    "tactic": "影响",
    "techniqueCode": "T1312",
    "technique": "导致磁盘擦除",
    "subtechniqueCode": "002",
    "name": "导致磁盘结构修改"
  },
  "T1313-000": {
    "tactic": "影响",
    "techniqueCode": "T1313",
    "technique": "导致数据被操纵",
    "subtechniqueCode": "000",
    "name": "导致数据被操纵"
  },
  "T1313-001": {
    "tactic": "影响",
    "techniqueCode": "T1313",
    "technique": "导致数据被操纵",
    "subtechniqueCode": "001",
    "name": "导致存储数据被操纵"
  },
  "T1313-002": {
    "tactic": "影响",
    "techniqueCode": "T1313",
    "technique": "导致数据被操纵",
    "subtechniqueCode": "002",
    "name": "导致传输数据被操纵"
  },
  "T1313-003": {
    "tactic": "影响",
    "techniqueCode": "T1313",
    "technique": "导致数据被操纵",
    "subtechniqueCode": "003",
    "name": "导致操作运行数据被操纵"
  },
  "T1314-000": {
    "tactic": "影响",
    "techniqueCode": "T1314",
    "technique": "导致财产损失",
    "subtechniqueCode": "000",
    "name": "导致财产损失"
  },
  "T1315-006": {
    "tactic": "影响",
    "techniqueCode": "T1315",
    "technique": "业务类设备及应用离线",
    "subtechniqueCode": "006",
    "name": "主机离线"
  },
  "T1315-007": {
    "tactic": "影响",
    "techniqueCode": "T1315",
    "technique": "业务类设备及应用离线",
    "subtechniqueCode": "007",
    "name": "交换机离线"
  }
};
  Object.values(entries).forEach(Object.freeze);
  window.SecurityAuditLabels = Object.freeze(entries);
}());
