# 不同资产的运行态数据字段清单

来源为《新型电力系统网络安全运行管理平台 第2部分：网络空间基础模型》征求意见稿，核对日期为2026-10-01。表号、字段、类型和引文均来自该DOCX；不以当前产品能力替代规范字段。

“资产”表示设备类型或字段适用的组件归属；“名称”给出运行项中文名；“规范原字段”保留模型名、原英文名与类型；“原文依据”给出表号、引用链及原文说明。主表和字段分表均使用要求的四列。共用字段列一次，通过资产矩阵说明复用范围，避免把相同通用状态重复抄入十余种资产。

范围包括明确的运行状态表，以及组件属性表中确实描述当前运行的字段。投运状态、配置上限、版本信息不混入性能数据。带有“组件存在时”的字段仅在该资产确有并已采集对应对象时适用；规范模型存在字段不证明当前设备能返回该字段。

2026-10-10重新核对：现有运行字段字典的56个模型、362个原字段名称与类型均与源DOCX匹配。当前页面适用范围、分组与展示调整见[按类型运行态复核](operation-security-type-review-20261010.md)，完整字段清单仍按下文保留。

## 按资产展开的运行态组成

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 基础资产及所有派生设备 | 资产在线、硬件/软件/网络/应用异常、更新时间 | ASSET_STATUS 表104 | 表103 ASSET：“基础资产模型作为各类设备类型资产模型的基类，定义了网络空间中监控对象的集合和监控对象通用属性，同时定义了通用资产的组成结构，可用于表示一个未知类型的资产。基础资产模型用于描述空间资产的基本属性，模型结构见表103。”； |
| 主机（服务器、工作站；本项目网管服务器/网管终端） | 通用硬件资源与异常；CPU/核心、磁盘、系统负载/进程/内存、用户/分区/进程/线程、接口与应用运行；主机接口四率和监听连接状态 | 表2、4、5、8、21、22、24、28、30、31、39、40、42、51、112、113；部署监测应用时加表56、57、66 | 表106 HOST_ASSET：“继承基础资产模型属性”；展开 表106 → 表107 → 表108 → 表110 → 表112 → 表113。 |
| 交换机 | 通用硬件/软件/网络/应用状态；交换机接口丢包率、错包率；接口累计计数；VRRP主备 | 表2、21、22、24、39、40、42、49、51、118 | 表114 SW_ASSET：“继承基础资产模型属性”；展开 表114 → 表115 → 表116 → 表118。 |
| 路由器 | 通用硬件/软件/网络/应用状态；接口累计计数；VRRP主备 | 表2、21、22、24、39、40、42、49、51；没有路由器专属四率表 | 表120 ROUTE_ASSET：“继承基础资产模型属性”；展开 表120 → 表121 → 表122 → 表123。 |
| 网络安全监测装置 | 通用状态；监测应用运行状态与主备、注册认证链路状态 | 表2、21、22、24、39、40、42、51、64、65、66 | 表125 DCD_ASSET：“继承基础资产模型属性”；展开 表125 → 表126 → 表64 → 表65 → 表66。 |
| 纵向加密认证装置 | 通用状态；纵密应用主备；隧道协商/主从/平滑换钥、报文/字节/错误累计数、策略匹配计数、明密文数据量 | 表2、21、22、24、39、40、42、51、71–75 | 表127 VEAD_ASSET：“继承基础资产模型属性”；展开 表127 → 表128 → 表130 → 表70 → 表71 → 表72 → 表73 → 表74 → 表75。 |
| 隔离装置 | 通用状态；隔离应用运行状态、主备、隔离卡状态；保留双侧组件归属 | 表131：“硬件 &lt;FBID_HARDWARE&gt;[2]”；表77继承APP_RUNNING_STATUS并增加PRIMARY_STANDBY、CARD_STATUS | 表131 FBID_ASSET：“继承基础资产模型属性”；展开 表131 → 表132 → 表134 → 表76 → 表77。 |
| 隔离传输软件所在主机或装置 | 应用运行状态、主备、任务积压、业务通信异常、探测设备主备与运行状态 | 表80 TRANS_ERROR；表81 TASK_BACKLOG；表82 MASTER_STATUS、RUN_STATUS；属于应用扩展，不把它与隔离装置资产模型等同 | 表80 FBID_TRAN_APPLICATION：“继承应用模型属性”；展开 表80 → 表81 → 表82。 |
| 防火墙 | 通用状态；硬件防火墙应用运行状态、主备、资源和异常 | 表135 APPLICATION &lt;FW_APPLICATION&gt;[1]；表83继承APPLICATION；表84继承APP_RUNNING_STATUS | 表135 FW_ASSET：“继承基础资产模型属性”；展开 表135 → 表136 → 表137 → 表83 → 表84。 |
| 入侵检测设备 | 通用状态与检测应用运行状态/资源/异常 | 表139 APPLICATION &lt;IDS_APPLICATION&gt;[1]；表90“继承应用模型属性”，运行值继续关联表51；特征库版本属于属性 | 表139 IDS_ASSET：“继承基础资产模型属性”；展开 表139 → 表90。 |
| 网络流量恶意代码监测采集装置 | 通用状态及采集应用运行状态/资源/异常 | 表140 APPLICATION &lt;ACC_APPLICATION&gt;[1]；表93继承APPLICATION，运行状态关联表51 | 表140 ACC_ASSET：“继承基础资产模型属性”；展开 表140 → 表93。 |
| 运维网关 | 通用状态；运维应用运行/资源/异常；用户多点登录异常 | 表141 APPLICATION &lt;SASH_APPLICATION&gt;[1]；表89继承APP_RUNNING_STATUS并增加USER_NAME、MULTI_LOGIN_STATUS | 表141 SASH_ASSET：“继承基础资产模型属性”；展开 表141 → 表88 → 表89。 |
| 服务器密码机 | 通用状态；集群角色、密钥同步、算法状态、访问/会话/调用与失败统计 | 表142 APPLICATION &lt;CS_APPLICATION&gt;[1]；表97–99 | 表142 CS_ASSET：“继承基础资产模型属性”；展开 表142 → 表96 → 表97 → 表98 → 表99。 |
| 具有安全插件的资产 | 插件CPU/内存、磁盘用量、子进程数、文件描述符数、监听/访问端口与更新时点 | 表55 PLUGIN_CHANGE_STATUS；表53/54为资源配额，不是当前使用值 | 表52 PLUGIN_CHANGE：“安全插件模型用于描述安全插件的属性信息，其结构见表52。”；展开 表52 → 表55。 |
| 具有恶意代码监测或防护应用的资产 | 主机防护数、有效防护数、当日威胁/清除数量、特征库未更新天数、查杀结果 | 表92、94、95；表92/94继承APPLICATION，还可关联表51 | 表92 MCMS_APPLICATION：“继承应用模型属性”；展开 表92 → 表94 → 表95。 |
| 网关网元（本项目传输网元） | 可复用通用资产运行状态；第2部分没有SDH/OTN单板性能专用模型 | 表103、104；本清单不引用其他版本的厂商性能字段 | 表103 ASSET：“基础资产模型作为各类设备类型资产模型的基类，定义了网络空间中监控对象的集合和监控对象通用属性，同时定义了通用资产的组成结构，可用于表示一个未知类型的资产。基础资产模型用于描述空间资产的基本属性，模型结构见表103。”； |
| 日志审计设备、名称笼统的安全防护/安全数据采集设备 | 通用资产在线与四类异常；明确具体产品/应用角色后再使用对应专用模型 | 表103基础资产“可用于表示一个未知类型的资产”；不能仅按“采集”“审计”字样认定DCD/ACC/SASH | 表103 ASSET：“基础资产模型作为各类设备类型资产模型的基类，定义了网络空间中监控对象的集合和监控对象通用属性，同时定义了通用资产的组成结构，可用于表示一个未知类型的资产。基础资产模型用于描述空间资产的基本属性，模型结构见表103。”； |

## 通用运行状态字段

按实际组件归属展示；硬件总CPU与应用CPU不同，CPU/磁盘/网络接口的分项不可直接冒充整机指标。标识字段和更新时间一并列出，因为它们决定运行值属于谁、何时有效。

### 表104 资产运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 所有资产 | 资产标识 | ASSET_STATUS.ASSET_ID（VARCHAR(18)） | 表104“资产标识”：“关联资产模型”；约束：“NOT NULL” |
| 所有资产 | 在线状态 | ASSET_STATUS.ONLINE_STATUS（BOOL） | 表104“在线状态”：“资产的在线状态，当资产的所有网络节点均为离线状态时判定资产离线”；约束：“NOT NULL” |
| 所有资产 | 硬件异常 | ASSET_STATUS.HARDWARE_ERR（BOOL） | 表104“硬件异常”：“资产硬件存在有异常状态的项” |
| 所有资产 | 软件异常 | ASSET_STATUS.SOFTWARE_ERR（BOOL） | 表104“软件异常”：“资产软件存在有异常状态的项” |
| 所有资产 | 网络异常 | ASSET_STATUS.NETWORK_ERR（BOOL） | 表104“网络异常”：“资产网络存在有异常状态的项” |
| 所有资产 | 应用异常 | ASSET_STATUS.APP_ERR（BOOL） | 表104“应用异常”：“资产应用存在有异常状态的应用” |
| 所有资产 | 数据更新时间 | ASSET_STATUS.DATA_UPDATE_TIME（TIME） | 表104“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表2 硬件运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备对应硬件组件的资产 | 硬件标识 | HARDWARE_STATUS.HARDWARE_ID（VARCHAR(64)） | 表2“硬件标识”：“关联硬件模型”；约束：“NOT NULL” |
| 具备对应硬件组件的资产 | 总处理器使用率 | HARDWARE_STATUS.TOTAL_CPU_RATE（FLOAT） | 表2“总处理器使用率”：“CPU使用率的百分比，保留小数点后2位” |
| 具备对应硬件组件的资产 | 总物理内存使用率 | HARDWARE_STATUS.TOTAL_MEM_RATE（FLOAT） | 表2“总物理内存使用率”：“物理内存使用率的百分比，保留小数点后2位” |
| 具备对应硬件组件的资产 | 总磁盘使用率 | HARDWARE_STATUS.TOTAL_DISK_RATE（FLOAT） | 表2“总磁盘使用率”：“磁盘使用率的百分比，保留小数点后2位” |
| 具备对应硬件组件的资产 | 处理器异常 | HARDWARE_STATUS.CPU_ERR（INT） | 表2“处理器异常”：“处理器的异常状态，异常状态字典详见附录B的B.12的处理器异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 内存异常 | HARDWARE_STATUS.MEMORY_ERR（INT） | 表2“内存异常”：“内存的异常状态，异常状态字典详见附录B的B.12的内存异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 磁盘异常 | HARDWARE_STATUS.DISK_ERR（INT） | 表2“磁盘异常”：“磁盘的异常状态，异常状态字典详见附录B的B.12的磁盘异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 有线网卡异常 | HARDWARE_STATUS.NETWORK_CARD_ERR（INT） | 表2“有线网卡异常”：“有线网卡的异常状态，异常状态字典详见附录B的B.12的有线网卡异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 物理网口异常 | HARDWARE_STATUS.ETH_ERR（INT） | 表2“物理网口异常”：“物理网口的异常状态，异常状态字典详见附录B的B.12的物理网口异常部分，物理网口”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 无线网卡异常 | HARDWARE_STATUS.WIFILESS_ERR（INT） | 表2“无线网卡异常”：“无线网卡的异常状态，异常状态字典详见附录B的B.12的无线网卡异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 外设接口异常 | HARDWARE_STATUS.PERIPHERAL_INTERFACE_ERR（INT） | 表2“外设接口异常”：“外设接口的异常状态，异常状态字典详见附录B的B.12的外设接口异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 电源异常 | HARDWARE_STATUS.POWER_ERR（INT） | 表2“电源异常”：“电源的异常状态，异常状态字典详见附录B的B.12的电源异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 显卡异常 | HARDWARE_STATUS.GPU_ERR（INT） | 表2“显卡异常”：“显卡的异常状态，异常状态字典详见附录B的B.12的显卡异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 主机总线适配器异常 | HARDWARE_STATUS.HBA_ERR（INT） | 表2“主机总线适配器异常”：“主机总线适配器（HBA卡）的异常状态，异常状态字典详见附录B的B.12的主机总线适配器异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 磁盘冗余阵列异常 | HARDWARE_STATUS.RAID_ERR（INT） | 表2“磁盘冗余阵列异常”：“磁盘冗余阵列（RAID卡）的异常状态，异常状态字典详见附录B的B.12的磁盘冗余阵列异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 基板管理控制器异常 | HARDWARE_STATUS.BMC_ERR（INT） | 表2“基板管理控制器异常”：“基板管理控制器（BMC）的异常状态，异常状态字典详见附录B的B.12的基板管理控制器异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 传感器异常 | HARDWARE_STATUS.SENSOR_ERR（INT） | 表2“传感器异常”：“传感器监测到的异常状态，异常状态字典详见附录B的B.12的传感器异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 其他硬件异常 | HARDWARE_STATUS.HARDWARE_ERR（INT） | 表2“其他硬件异常”：“其他硬件方面的异常状态，异常状态字典详见附录B的B.12的其他异常部分”；约束：“&lt;硬件异常状态字典表&gt;” |
| 具备对应硬件组件的资产 | 数据更新时间 | HARDWARE_STATUS.DATA_UPDATE_TIME（TIME） | 表2“数据更新时间”：“数据最新一次更新时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表4 处理器状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备处理器组件的资产 | 处理器标识 | CPU_STATUS.CPU_ID（VARCHAR(64)） | 表4“处理器标识”：“关联处理器模型”；约束：“NOT NULL” |
| 具备处理器组件的资产 | 处理器使用率 | CPU_STATUS.CPU_RATE（FLOAT） | 表4“处理器使用率”：“处理器（CPU）的使用率百分比，保留小数点后2位”；约束：“NOT NULL” |
| 具备处理器组件的资产 | 运行总时长 | CPU_STATUS.TOTAL_TIME（INT） | 表4“运行总时长”：“处理器处于用户态、低优先级用户态、内核态、硬中断及软中断状态的时间总和” |
| 具备处理器组件的资产 | 用户时长 | CPU_STATUS.CPU_USER_TIME（INT） | 表4“用户时长”：“处理器处于用户态的时间，取自/proc/stat的 user字段” |
| 具备处理器组件的资产 | 低优先级用户 | CPU_STATUS.CPU_NICE_TIME（INT） | 表4“低优先级用户”：“处理器处于低优先级用户态（nice）的时间，取自/proc/stat的nice字段” |
| 具备处理器组件的资产 | 系统时长 | CPU_STATUS.CPU_SYSTEM_TIME（INT） | 表4“系统时长”：“处理器处于内核态的时间，取自/proc/stat的 system字段” |
| 具备处理器组件的资产 | 空闲时长 | CPU_STATUS.CPU_IDLE_TIME（INT） | 表4“空闲时长”：“处理器处于空闲状态的时间，取自/proc/stat的idle字段” |
| 具备处理器组件的资产 | IO 等待时长 | CPU_STATUS.IO_WAIT_TIME（INT） | 表4“IO 等待时长”：“处理器处于IO等待状态的时间，取自/proc/stat的iowait字段” |
| 具备处理器组件的资产 | 硬中断时长 | CPU_STATUS.CPU_HARD_IRQ（INT） | 表4“硬中断时长”：“处理器处于IO等待状态的时间，取自/proc/stat的irq字段” |
| 具备处理器组件的资产 | 软中断时长 | CPU_STATUS.CPU_SOFT_IRQ（INT） | 表4“软中断时长”：“处理器处于软中断状态的时间，/proc/stat的softirq字段” |
| 具备处理器组件的资产 | 虚拟化占用 | CPU_STATUS.CPU_STEAL_TIME（INT） | 表4“虚拟化占用”：“处理器处于虚拟化占用的时间，/proc/stat的steal字段” |
| 具备处理器组件的资产 | 虚拟机用户态时长 | CPU_STATUS.CPU_GUEST（INT） | 表4“虚拟机用户态时长”：“处理器处于虚拟机用户态的时间，/proc/stat的guest字段” |
| 具备处理器组件的资产 | 虚拟机低优先级用户态时长 | CPU_STATUS.CPU_GUEST_NICE（INT） | 表4“虚拟机低优先级用户态时长”：“处理器处于虚拟机低优先级用户态的时间/proc/stat的guest_nice字段” |
| 具备处理器组件的资产 | 数据更新时间 | CPU_STATUS.DATA_UPDATE_TIME（TIME） | 表4“数据更新时间”：“数据最新一次更新时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表5 逻辑核心运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备处理器逻辑核心的资产 | 处理器标识 | LCPU_STATUS.CPU_ID（VARCHAR(64)） | 表5“处理器标识”：“关联处理器模型”；约束：“NOT NULL” |
| 具备处理器逻辑核心的资产 | 逻辑核心标识 | LCPU_STATUS.LOGICAL_CORE_ID（VARCHAR(64)） | 表5“逻辑核心标识”：“逻辑核心编号”；约束：“NOT NULL” |
| 具备处理器逻辑核心的资产 | 逻辑核心使用率 | LCPU_STATUS.CPU_RATE（FLOAT） | 表5“逻辑核心使用率”：“逻辑核心使用率的百分比，保留小数点后2位”；约束：“NOT NULL” |
| 具备处理器逻辑核心的资产 | 运行总时长 | LCPU_STATUS.TOTAL_TIME（INT） | 表5“运行总时长”：“逻辑核心处于用户态、低优先级用户态、内核态、硬中断及软中断状态的时间总和” |
| 具备处理器逻辑核心的资产 | 用户时长 | LCPU_STATUS.CPU_USER_TIME（INT） | 表5“用户时长”：“逻辑核心处于用户态的时间，取自/proc/stat的 user字段” |
| 具备处理器逻辑核心的资产 | 低优先级用户 | LCPU_STATUS.CPU_NICE_TIME（INT） | 表5“低优先级用户”：“逻辑核心处于低优先级用户态（nice）的时间，取自/proc/stat的nice字段” |
| 具备处理器逻辑核心的资产 | 系统时长 | LCPU_STATUS.CPU_SYSTEM_TIME（INT） | 表5“系统时长”：“逻辑核心处于内核态的时间，取自/proc/stat的 system字段” |
| 具备处理器逻辑核心的资产 | 空闲时长 | LCPU_STATUS.CPU_IDLE_TIME（INT） | 表5“空闲时长”：“逻辑核心处于空闲状态的时间，取自/proc/stat的idle字段” |
| 具备处理器逻辑核心的资产 | IO 等待时长 | LCPU_STATUS.IO_WAIT_TIME（INT） | 表5“IO 等待时长”：“逻辑核心处于IO等待状态的时间，取自/proc/stat的iowait字段” |
| 具备处理器逻辑核心的资产 | 硬中断时长 | LCPU_STATUS.CPU_HARD_IRQ（INT） | 表5“硬中断时长”：“逻辑核心处于IO等待状态的时间，取自/proc/stat的irq字段” |
| 具备处理器逻辑核心的资产 | 软中断时长 | LCPU_STATUS.CPU_SOFT_IRQ（INT） | 表5“软中断时长”：“逻辑核心处于软中断状态的时间，/proc/stat的softirq字段” |
| 具备处理器逻辑核心的资产 | 虚拟化占用 | LCPU_STATUS.CPU_STEAL_TIME（INT） | 表5“虚拟化占用”：“逻辑核心处于虚拟化占用的时间，/proc/stat的steal字段” |
| 具备处理器逻辑核心的资产 | 虚拟机用户态时长 | LCPU_STATUS.CPU_GUEST（INT） | 表5“虚拟机用户态时长”：“逻辑核心处于虚拟机用户态的时间，/proc/stat的guest字段” |
| 具备处理器逻辑核心的资产 | 虚拟机低优先级用户态时长 | LCPU_STATUS.CPU_GUEST_NICE（INT） | 表5“虚拟机低优先级用户态时长”：“逻辑核心处于虚拟机低优先级用户态的时间/proc/stat的guest_nice字段” |
| 具备处理器逻辑核心的资产 | 数据更新时间 | LCPU_STATUS.DATA_UPDATE_TIME（TIME） | 表5“数据更新时间”：“数据最新一次更新时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表8 磁盘运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备磁盘组件的资产 | 硬件标识 | DISK_STATUS.DISKID（VARCHAR(512)） | 表8“硬件标识”：“关联磁盘模型”；约束：“NOT NULL” |
| 具备磁盘组件的资产 | 磁盘总使用量 | DISK_STATUS.DISK_USED（INT） | 表8“磁盘总使用量”：“磁盘总使用量的百分比，单位：MB”；约束：“NOT NULL” |
| 具备磁盘组件的资产 | 每秒读IO次数 | DISK_STATUS.READ_IO_PER_SECOND（FLOAT） | 表8“每秒读IO次数”：“每秒完成的读 IO 请求次数” |
| 具备磁盘组件的资产 | 每秒写IO次数 | DISK_STATUS.WRITE_IO_PER_SECOND（FLOAT） | 表8“每秒写IO次数”：“每秒完成的写 IO 请求次数” |
| 具备磁盘组件的资产 | 每秒内核合并读请求 | DISK_STATUS.READ_MERGE_PER_SECOND（FLOAT） | 表8“每秒内核合并读请求”：“内核每秒合并的读 IO 次数” |
| 具备磁盘组件的资产 | 每秒内核合并写请求 | DISK_STATUS.WRITE_MERGE_PER_SECOND（FLOAT） | 表8“每秒内核合并写请求”：“内核每秒合并的写 IO 次数” |
| 具备磁盘组件的资产 | 读吞吐量 | DISK_STATUS.READ_THROUGHPUT（FLOAT） | 表8“读吞吐量”：“每秒读取数据量，单位 MB/s” |
| 具备磁盘组件的资产 | 写吞吐量 | DISK_STATUS.WRITE_THROUGHPUT（FLOAT） | 表8“写吞吐量”：“每秒写入数据量，单位 MB/s” |
| 具备磁盘组件的资产 | 单次读平均耗时 | DISK_STATUS.READ_AVG_LATENCY（FLOAT） | 表8“单次读平均耗时”：“读 IO 平均响应时间，单位 ms” |
| 具备磁盘组件的资产 | 单次写平均耗时 | DISK_STATUS.WRITE_AVG_LATENCY（FLOAT） | 表8“单次写平均耗时”：“写 IO 平均响应时间，单位 ms” |
| 具备磁盘组件的资产 | 整体IO平均响应耗时 | DISK_STATUS.TOTAL_AVG_LATENCY（FLOAT） | 表8“整体IO平均响应耗时”：“读写 IO 综合平均响应时间，单位 ms” |
| 具备磁盘组件的资产 | 平均IO排队长度 | DISK_STATUS.AVG_QUEUE_SIZE（FLOAT） | 表8“平均IO排队长度”：“IO 请求平均等待队列长度” |
| 具备磁盘组件的资产 | 磁盘繁忙百分比 | DISK_STATUS.DISK_UTILIZATION（FLOAT） | 表8“磁盘繁忙百分比”：“磁盘繁忙时间占比，单位 %” |
| 具备磁盘组件的资产 | 磁盘异常状态 | DISK_STATUS.DISK_ERR_STATUS（INT） | 表8“磁盘异常状态”：“磁盘的异常状态”；约束：“正常=0x00，<br>SMART总体健康度异常=0x01” |
| 具备磁盘组件的资产 | 数据更新时间 | DISK_STATUS.DATA_UPDATE_TIME（TIME） | 表8“数据更新时间”：“最新一次数据的更新时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表21 系统软件运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备系统软件组件的资产 | 软件标识 | SOFTWARE_STATUS.SOFTWARE_ID（VARCHAR(64)） | 表21“软件标识”：“关联软件模型”；约束：“NOT NULL” |
| 具备系统软件组件的资产 | 系统启动时间 | SOFTWARE_STATUS.UPTIME（TIME） | 表21“系统启动时间”：“操作系统开机的时间” |
| 具备系统软件组件的资产 | 系统负载异常 | SOFTWARE_STATUS.AVERAGE_LOAD_ERR（INT） | 表21“系统负载异常”：“操作系统的负载异常状态，异常状态字典详见附录B的B.13的系统异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 用户异常 | SOFTWARE_STATUS.USER_ERR（INT） | 表21“用户异常”：“操作系统的用户异常状态，异常状态字典详见附录B的B.13的用户异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 会话异常 | SOFTWARE_STATUS.SESSION_ERR（INT） | 表21“会话异常”：“操作系统的会话异常状态，异常状态字典详见附录B的B.13的会话异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 分区异常 | SOFTWARE_STATUS.PARTITION_ERR（INT） | 表21“分区异常”：“操作系统的分区异常状态，异常状态字典详见附录B的B.13的分区异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 进程异常 | SOFTWARE_STATUS.PROCESS_ERR（INT） | 表21“进程异常”：“操作系统的进程异常状态，异常状态字典详见附录B的B.13的进程异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 服务异常 | SOFTWARE_STATUS.SERVICE_ERR（INT） | 表21“服务异常”：“操作系统的服务异常状态，异常状态字典详见附录B的B.13的服务异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 启动任务异常 | SOFTWARE_STATUS.BOOT_TASK_ERR（INT） | 表21“启动任务异常”：“操作系统的启动任务异常状态，异常状态字典详见附录B的B.13的启动任务异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 驱动异常 | SOFTWARE_STATUS.DRIVE_ERR（INT） | 表21“驱动异常”：“操作系统的驱动异常状态，异常状态字典详见附录B的B.13的驱动异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 文件异常 | SOFTWARE_STATUS.FILE_ERR（INT） | 表21“文件异常”：“操作系统的文件异常状态，异常状态字典详见附录B的B.13的文件异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 软件包异常 | SOFTWARE_STATUS.SOFT_PACKAGE_ERR（INT） | 表21“软件包异常”：“操作系统的软件包异常状态，异常状态字典详见附录B的B.13的软件包异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 其他软件异常 | SOFTWARE_STATUS.OTHER_ERR（INT） | 表21“其他软件异常”：“操作系统的非上述对象的异常状态，异常状态字典详见附录B的B.13的其他异常部分”；约束：“&lt;软件异常状态字典表&gt;” |
| 具备系统软件组件的资产 | 数据更新时间 | SOFTWARE_STATUS.DATA_UPDATE_TIME（TIME） | 表21“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表22 系统运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备系统软件组件的资产 | 软件标识 | SYSTEM_RUNTIME_STATUS.SOFTWARE_ID（VARCHAR(64)） | 表22“软件标识”：“关联软件模型”；约束：“NOT NULL” |
| 具备系统软件组件的资产 | 系统15分钟负载 | SYSTEM_RUNTIME_STATUS.15_MIN_LOAD（FLOAT） | 表22“系统15分钟负载”：“操作系统的15分钟负载值” |
| 具备系统软件组件的资产 | 系统5分钟负载 | SYSTEM_RUNTIME_STATUS.5_MIN_LOAD（FLOAT） | 表22“系统5分钟负载”：“操作系统的5分钟负载值” |
| 具备系统软件组件的资产 | 系统1分钟负载 | SYSTEM_RUNTIME_STATUS.1_MIN_LOAD（FLOAT） | 表22“系统1分钟负载”：“操作系统的1分钟负载值” |
| 具备系统软件组件的资产 | 进程数 | SYSTEM_RUNTIME_STATUS.SYS_USED_PROCESS_NUM（INT） | 表22“进程数”：“操作系统正在运行的进程的数量” |
| 具备系统软件组件的资产 | 僵尸进程数 | SYSTEM_RUNTIME_STATUS.SYS_ZOMBIE_PROCESS_NUM（INT） | 表22“僵尸进程数”：“操作系统上状态处于僵尸（Z）状态的进程的数量” |
| 具备系统软件组件的资产 | 不可中断进程数 | SYSTEM_RUNTIME_STATUS.SYS_UNINTERRUPTIBLE_PROCESS_NUM（INT） | 表22“不可中断进程数”：“操作系统上状态处于不可中断（D）状态的进程的数量” |
| 具备系统软件组件的资产 | 线程数 | SYSTEM_RUNTIME_STATUS.SYS_USED_THREAD_NUM（INT） | 表22“线程数”：“操作系统上运行进程开启的线程数量的总和” |
| 具备系统软件组件的资产 | 系统已使用句柄数 | SYSTEM_RUNTIME_STATUS.SYS_USED_HANDLER_NUM（INT） | 表22“系统已使用句柄数”：“操作系统已使用的文件描述符的数量” |
| 具备系统软件组件的资产 | 已使用内存 | SYSTEM_RUNTIME_STATUS.MEM_USED（INT） | 表22“已使用内存”：“操作系统已使用的内存容量，单位MB” |
| 具备系统软件组件的资产 | 空闲内存 | SYSTEM_RUNTIME_STATUS.MEM_FREE（INT） | 表22“空闲内存”：“操作系统空闲的内存容量，单位MB” |
| 具备系统软件组件的资产 | 共享内存 | SYSTEM_RUNTIME_STATUS.MEM_SHARED（INT） | 表22“共享内存”：“创建的共享内存的总大小，单位MB” |
| 具备系统软件组件的资产 | 内存缓存 | SYSTEM_RUNTIME_STATUS.MEM_CACHE（INT） | 表22“内存缓存”：“操作系统缓存的大小，单位MB” |
| 具备系统软件组件的资产 | 可用内存 | SYSTEM_RUNTIME_STATUS.MEM_AVAILABLE（INT） | 表22“可用内存”：“操作系统可用内存的总大小，单位MB” |
| 具备系统软件组件的资产 | 已使用交换区 | SYSTEM_RUNTIME_STATUS.SWAP_USED（INT） | 表22“已使用交换区”：“操作系统已使用交换区大小，单位MB” |
| 具备系统软件组件的资产 | 空闲交换区 | SYSTEM_RUNTIME_STATUS.SWAP_FREE（INT） | 表22“空闲交换区”：“操作系统空闲交换区大小，单位MB” |
| 具备系统软件组件的资产 | 交换分区每秒换入 | SYSTEM_RUNTIME_STATUS.SWAP_IN_RATE（INT） | 表22“交换分区每秒换入”：“操作系统交换机每秒换入大小，单位MB” |
| 具备系统软件组件的资产 | 交换分区每秒换出 | SYSTEM_RUNTIME_STATUS.SWAP_OUT_RATE（INT） | 表22“交换分区每秒换出”：“操作系统交换机每秒换出大小，单位MB” |
| 具备系统软件组件的资产 | 已打开文件描述符数量 | SYSTEM_RUNTIME_STATUS.OPEN_FD_COUNT（INT） | 表22“已打开文件描述符数量”：“操作系统已被打开的文件描述符的总数量” |
| 具备系统软件组件的资产 | 数据更新时间 | SYSTEM_RUNTIME_STATUS.DATA_UPDATE_TIME（TIME） | 表22“数据更新时间”：“最新一次数据更新的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表24 用户运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备用户对象的资产 | 用户标识 | USER_STATUS.USER_ID（VARCHAR(64)） | 表24“用户标识”：“关联用户模型”；约束：“NOT NULL” |
| 具备用户对象的资产 | 用户进程数 | USER_STATUS.USER_PROCESS_NUM（INT） | 表24“用户进程数”：“用户当前运行的进程的数量” |
| 具备用户对象的资产 | 用户僵尸进程数 | USER_STATUS.USER_ZOMBIE_PROCESS_NUM（INT） | 表24“用户僵尸进程数”：“用户当前运行的处于僵尸（Z）状态的进程的数量” |
| 具备用户对象的资产 | 用户不可中断进程数 | USER_STATUS.USER_UNINTERRUPTIBLE_PROCESS_NUM（INT） | 表24“用户不可中断进程数”：“用户当前运行的处于不可中断（D）状态的进程的数量” |
| 具备用户对象的资产 | 用户线程数 | USER_STATUS.USER_THREAD_NUM（INT） | 表24“用户线程数”：“用户当前运行进程创建的线程数量的总和” |
| 具备用户对象的资产 | 数据更新时间 | USER_STATUS.DATA_UPDATE_TIME（TIME） | 表24“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表28 分区使用状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备分区对象的资产（主机扩展） | 分区标识 | PARTITION_STATUS.PARTITION_ID（VARCHAR(64)） | 表28“分区标识”：“关联分区模型”；约束：“NOT NULL” |
| 具备分区对象的资产（主机扩展） | 分区使用率 | PARTITION_STATUS.PARTITION_USAGE_RATE（FLOAT） | 表28“分区使用率”：“分区的总使用率百分比，保留小数点后2位” |
| 具备分区对象的资产（主机扩展） | 分区写数量 | PARTITION_STATUS.PARTITION_WRITE_RATE（INT） | 表28“分区写数量”：“分区单位时间内的写入数据量，单位KB” |
| 具备分区对象的资产（主机扩展） | 分区读数量 | PARTITION_STATUS.PARTITION_READ_RATE（INT） | 表28“分区读数量”：“分区单位时间内的读取数据量，单位KB” |
| 具备分区对象的资产（主机扩展） | 分区已使用 | PARTITION_STATUS.PARTITION_USED（FLOAT） | 表28“分区已使用”：“分区已使用的容量，单位GB” |
| 具备分区对象的资产（主机扩展） | 分区未使用 | PARTITION_STATUS.PARTITION_UNUSED（FLOAT） | 表28“分区未使用”：“分区未使用的容量，单位GB” |
| 具备分区对象的资产（主机扩展） | 分区空闲率 | PARTITION_STATUS.PARTITION_FREE_RATE（FLOAT） | 表28“分区空闲率”：“分区剩余存储空间占分区总容量的百分比，保留小数点后2位” |
| 具备分区对象的资产（主机扩展） | 分区IO等待 | PARTITION_STATUS.PARTITION_IO_WAIT（FLOAT） | 表28“分区IO等待”：“平均IO响应耗时，单位：毫秒（ms）” |
| 具备分区对象的资产（主机扩展） | 分区IO使用率 | PARTITION_STATUS.PARTITION_UTIL_IO_USED_RATE（FLOAT） | 表28“分区IO使用率”：“分区处于忙碌状态的时间占比，保留小数点后2位” |
| 具备分区对象的资产（主机扩展） | 分区索引节点使用率 | PARTITION_STATUS.PARTITION_INODE_USAGE_RATE（FLOAT） | 表28“分区索引节点使用率”：“已用索引节点数占总节点数的百分比，保留小数点后2位” |
| 具备分区对象的资产（主机扩展） | 分区索引节点使用数 | PARTITION_STATUS.PARTITION_INODE_USAGE（INT） | 表28“分区索引节点使用数”：“分区索引已使用的节点数量” |
| 具备分区对象的资产（主机扩展） | 分区索引节点空闲数 | PARTITION_STATUS.PARTITION_INODE_FREE（INT） | 表28“分区索引节点空闲数”：“分区索引空闲的节点数量” |
| 具备分区对象的资产（主机扩展） | 读写异常 | PARTITION_STATUS.IO_ERROR（BOOL） | 表28“读写异常”：“分区读写异常” |
| 具备分区对象的资产（主机扩展） | 数据更新时间 | PARTITION_STATUS.DATA_UPDATE_TIME（TIME） | 表28“数据更新时间”：“最新一次数据更新的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表30 进程资源使用状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备进程对象的资产（主机扩展） | 进程标识 | PROCESS_USAGE_STATUS.PROCESS_ID（VARCHAR(64)） | 表30“进程标识”：“关联进程模型”；约束：“NOT NULL” |
| 具备进程对象的资产（主机扩展） | 进程文件名 | PROCESS_USAGE_STATUS.FILE_NAME（VARCHAR(4096)） | 表30“进程文件名”：“进程对应可执行文件全路径名” |
| 具备进程对象的资产（主机扩展） | 线程数量 | PROCESS_USAGE_STATUS.THREAD_NUM（INT） | 表30“线程数量”：“进程创建的最大线程数量” |
| 具备进程对象的资产（主机扩展） | 进程使用句柄数 | PROCESS_USAGE_STATUS.FILE_HANDLES_NUM（INT） | 表30“进程使用句柄数”：“进程使用的最大文件句柄数量” |
| 具备进程对象的资产（主机扩展） | CPU使用率 | PROCESS_USAGE_STATUS.CPU_USAGE_RATE（FLOAT） | 表30“CPU使用率”：“进程的CPU使用率百分比，保留小数点后2位” |
| 具备进程对象的资产（主机扩展） | 内存使用率 | PROCESS_USAGE_STATUS.MEM_USAGE_RATE（FLOAT） | 表30“内存使用率”：“进程的内存使用率百分比，保留小数点后2位” |
| 具备进程对象的资产（主机扩展） | 内存使用量 | PROCESS_USAGE_STATUS.MEM_USAGE（FLOAT） | 表30“内存使用量”：“进程内存使用量,单位MB” |
| 具备进程对象的资产（主机扩展） | 虚拟内存使用量 | PROCESS_USAGE_STATUS.VMEM_USAGE（FLOAT） | 表30“虚拟内存使用量”：“虚拟内存使用量,单位MB” |
| 具备进程对象的资产（主机扩展） | 进程IO读取量 | PROCESS_USAGE_STATUS.DISK_READ（FLOAT） | 表30“进程IO读取量”：“进程1秒的IO读取量” |
| 具备进程对象的资产（主机扩展） | 进程IO写入量 | PROCESS_USAGE_STATUS.DISK_WRITE（FLOAT） | 表30“进程IO写入量”：“进程1秒的IO写入量” |
| 具备进程对象的资产（主机扩展） | 数据更新时间 | PROCESS_USAGE_STATUS.DATA_UPDATE_TIME（TIME） | 表30“数据更新时间”：“最新一次数据更新的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表31 线程资源使用状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备线程运行记录的资产（主机扩展） | 进程标识 | THREAD_USAGE_STATUS.PROCESS_ID（VARCHAR(64)） | 表31“进程标识”：“关联进程模型”；约束：“NOT NULL” |
| 具备线程运行记录的资产（主机扩展） | 线程号 | THREAD_USAGE_STATUS.THREAD_ID（INT） | 表31“线程号”：“进程内线程的唯一标识” |
| 具备线程运行记录的资产（主机扩展） | CPU使用率 | THREAD_USAGE_STATUS.CPU_USAGE_RATE（FLOAT） | 表31“CPU使用率”：“进程的CPU使用率百分比，保留小数点后2位” |
| 具备线程运行记录的资产（主机扩展） | 内存使用率 | THREAD_USAGE_STATUS.MEM_USAGE_RATE（FLOAT） | 表31“内存使用率”：“进程的内存使用率百分比，保留小数点后2位” |
| 具备线程运行记录的资产（主机扩展） | 数据更新时间 | THREAD_USAGE_STATUS.DATA_UPDATE_TIME（TIME） | 表31“数据更新时间”：“最新一次数据更新的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表39 网络运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备网络组件的资产 | 网络标识 | NETWORK_STATUS.NETWORK_ID（VARCHAR(64)） | 表39“网络标识”：“关联网络模型”；约束：“NOT NULL” |
| 具备网络组件的资产 | 网络流量异常 | NETWORK_STATUS.NETFLOW_ERR（INT） | 表39“网络流量异常”：“资产的网络流量异常状态，异常状态字典详见附录B的B.14的网络流量异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 网络接口异常 | NETWORK_STATUS.NETWORK_INTERFACE（INT） | 表39“网络接口异常”：“资产的网络接口异常状态，异常状态字典详见附录B的B.14的网络接口异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 网络路由异常 | NETWORK_STATUS.ROUTE_ERR（INT） | 表39“网络路由异常”：“资产的网络路由异常状态，异常状态字典详见附录B的B.14的网络路由异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 地址学习表异常 | NETWORK_STATUS.ADDRESS_ERR（INT） | 表39“地址学习表异常”：“资产的地址学习表异常状态，异常状态字典详见附录B的B.14的地址学习表异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | VLAN异常 | NETWORK_STATUS.VLAN_ERR（INT） | 表39“VLAN异常”：“资产的VLAN异常状态，异常状态字典详见附录B的B.14的VLAN异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 网络监听异常 | NETWORK_STATUS.LISTENNING_PORT（INT） | 表39“网络监听异常”：“资产的网络监听异常状态，异常状态字典详见附录B的B.14的网络监听异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 网络访问控制策略异常 | NETWORK_STATUS.ACL_ERR（INT） | 表39“网络访问控制策略异常”：“资产的网络访问控制策略异常状态，异常状态字典详见附录B的B.14的网络访问控制策略异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 虚拟路由协议组异常 | NETWORK_STATUS.VRRP_ERR（INT） | 表39“虚拟路由协议组异常”：“资产的虚拟路由协议组异常状态，异常状态字典详见附录B的B.14的虚拟路由协议组异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 其他网络异常 | NETWORK_STATUS.NETWORK_ERR（INT） | 表39“其他网络异常”：“资产的其他网络方面的异常状态，异常状态字典详见附录B的B.14的其他网络异常部分”；约束：“&lt;网络异常状态字典表&gt;” |
| 具备网络组件的资产 | 数据更新时间 | NETWORK_STATUS.DATA_UPDATE_TIME（TIME） | 表39“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表40 网络流量状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备网络组件的资产 | 网络标识 | NETWORK_FLOW_STATUS.NETWORK_ID（VARCHAR(64)） | 表40“网络标识”：“关联网络模型”；约束：“NOT NULL” |
| 具备网络组件的资产 | 入站总流量 | NETWORK_FLOW_STATUS.IN（FLOAT） | 表40“入站总流量”：“统计周期内的入站流量大小,单位：Mb” |
| 具备网络组件的资产 | 出战总流量 | NETWORK_FLOW_STATUS.OUT（FLOAT） | 表40“出战总流量”：“统计周期内的出站流量大小,单位：Mb” |
| 具备网络组件的资产 | 入站的合法流量 | NETWORK_FLOW_STATUS.IN_LEGAL（FLOAT） | 表40“入站的合法流量”：“统计周期内的入站合法流量大小,单位：Mb” |
| 具备网络组件的资产 | 数据更新时间 | NETWORK_FLOW_STATUS.DATA_UPDATE_TIME（TIME） | 表40“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表42 网络接口运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备网络接口的资产 | 接口标识 | NETIF_RUNNING_STATUS.INTERFACE_ID（VARCHAR(64)） | 表42“接口标识”：“关联网络接口模型”；约束：“NOT NULL” |
| 具备网络接口的资产 | 接收字节数 | NETIF_RUNNING_STATUS.IN_BYTES（INT） | 表42“接收字节数”：“网络接口接收的总字节数” |
| 具备网络接口的资产 | 发送字节数 | NETIF_RUNNING_STATUS.OUT_BYTES（INT） | 表42“发送字节数”：“网络接口发送的总字节数” |
| 具备网络接口的资产 | 接收错包数 | NETIF_RUNNING_STATUS.IN_ERR（INT） | 表42“接收错包数”：“网络接口接收错误的数据包总数” |
| 具备网络接口的资产 | 发送错包数 | NETIF_RUNNING_STATUS.OUT_ERR（INT） | 表42“发送错包数”：“网络接口发送错误的数据包总数” |
| 具备网络接口的资产 | 接收丢包数 | NETIF_RUNNING_STATUS.IN_DROP（INT） | 表42“接收丢包数”：“网络接口接收时丢弃的数据包总数” |
| 具备网络接口的资产 | 发送丢包数 | NETIF_RUNNING_STATUS.OUT_DROP（INT） | 表42“发送丢包数”：“网络接口发送时丢弃的数据包总数” |
| 具备网络接口的资产 | 数据更新时间 | NETIF_RUNNING_STATUS.DATA_UPDATE_TIME（TIME） | 表42“数据更新时间”：“最新一次数据更新的时间，建议默认采集周期60秒”；约束：“NOT NULL” |
| 具备网络接口的资产 | 数据来源 | NETIF_RUNNING_STATUS.DATA_SOURCE（INT） | 表42“数据来源”：“数据的采集来源标识。多来源时，以按位或（OR）运算结果表示。<br>数据来源字典表详见附录B的B.1”；约束：“NOT NULL；<br>&lt;数据来源字典&gt;” |

### 表51 应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备业务应用的资产 | 应用软件标识 | APP_RUNNING_STATUS.APP_ID（VARCHAR(64)） | 表51“应用软件标识”：“关联应用模型”；约束：“NOT NULL” |
| 具备业务应用的资产 | 运行状态 | APP_RUNNING_STATUS.RUNNING_STATUS（INT） | 表51“运行状态”：“应用的运行状态”；约束：“NOT NULL；<br>在线正常=1，<br>在线异常=2，<br>离线=3” |
| 具备业务应用的资产 | CPU使用率 | APP_RUNNING_STATUS.CPU_USAGE_RATE（FLOAT） | 表51“CPU使用率”：“应用的CPU使用率百分比，保留小数点后2位” |
| 具备业务应用的资产 | 内存使用率 | APP_RUNNING_STATUS.MEM_USAGE_RATE（FLOAT） | 表51“内存使用率”：“应用的内存使用率百分比，保留小数点后2位” |
| 具备业务应用的资产 | 磁盘使用率 | APP_RUNNING_STATUS.DISK_USAGE_RATE（FLOAT） | 表51“磁盘使用率”：“应用的磁盘使用率的百分比，保留小数点后2位” |
| 具备业务应用的资产 | 扩展信息 | APP_RUNNING_STATUS.INFO（VARCHAR(512)） | 表51“扩展信息”：“应用的扩展备注信息，记录应用异常时的错误描述信息等” |
| 具备业务应用的资产 | 运行时长 | APP_RUNNING_STATUS.RUNTIME（VARCHAR(64)） | 表51“运行时长”：“应用的运行时长” |
| 具备业务应用的资产 | 应用异常 | APP_RUNNING_STATUS.APP_ERR（INT） | 表51“应用异常”：“应用的异常状态，状态字典见附录B的B.15”；约束：“&lt;应用异常状态字典&gt;” |
| 具备业务应用的资产 | 更新时间 | APP_RUNNING_STATUS.UPDATE_TIME（TIME） | 表51“更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

### 表55 插件运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备安全插件的资产 | 插件标识 | PLUGIN_CHANGE_STATUS.PLUGIN_ID（VARCHAR(12)） | 表55“插件标识”：“关联安全插件模型”；约束：“NOT NULL” |
| 具备安全插件的资产 | CPU使用率 | PLUGIN_CHANGE_STATUS.CPU_RATE（FLOAT） | 表55“CPU使用率”：“插件的CPU使用率，保留2位小数” |
| 具备安全插件的资产 | 内存使用率 | PLUGIN_CHANGE_STATUS.MEM_RATE（FLOAT） | 表55“内存使用率”：“插件的内存使用率，保留2位小数” |
| 具备安全插件的资产 | 磁盘使用量 | PLUGIN_CHANGE_STATUS.DISK_SIZE（INT） | 表55“磁盘使用量”：“插件已使用的磁盘容量大小，保留2位小数，单位：M” |
| 具备安全插件的资产 | 子进程数 | PLUGIN_CHANGE_STATUS.PROCESS_NUM（INT） | 表55“子进程数”：“插件创建的子进程数量” |
| 具备安全插件的资产 | 文件描述符数 | PLUGIN_CHANGE_STATUS.FILE_NUM（VARCHAR(64)） | 表55“文件描述符数”：“插件使用文件描述符的数量” |
| 具备安全插件的资产 | 监听端口 | PLUGIN_CHANGE_STATUS.LISTEN_PORT（TEXT） | 表55“监听端口”：“插件应用作为服务端监听端口,多个按英文逗号隔开,可缺省” |
| 具备安全插件的资产 | 访问端口 | PLUGIN_CHANGE_STATUS.REMOTE_PORT（TEXT） | 表55“访问端口”：“插件应用作为客户端访问端口,多个按英文逗号隔开，可缺省,“ALL”表示所有端口” |
| 具备安全插件的资产 | 数据更新时间 | PLUGIN_CHANGE_STATUS.DATA_UPDATE_TIME（TIME） | 表55“数据更新时间”：“最新一次更新数据的时间，建议默认采集周期60秒”；约束：“NOT NULL” |

## 专用模型增加的运行字段

继承部分已经在通用表中列出；以下只列本表新增的字段，配套标识与时间也保留。

### 表56 主机监测应用注册结果

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署对应监测应用的资产 | 资产注册 | AGENT.ASSET_REGISTER（INT） | 表56“资产注册”：“用于标识主机监测与装置的注册结果，主机监测应用生成时，默认为未注册状态，与网络安全监测装置完成注册流程变更为已注册，注册过程中出现错误为注册失败”；约束：“未注册=0，<br>已注册=1，<br>注册失败=2” |

### 表64 监测装置应用注册结果

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署对应监测应用的资产 | 资产注册 | DCD_APPLICATION.ASSET_REGISTER（INT） | 表64“资产注册”：“用于标识主机监测与装置的注册结果”；约束：“未注册=0，<br>已注册=1，<br>注册失败=2” |

### 表57 主机监测应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署主机监测应用的资产 | 链路状态 | AGENT_RUNNING_STATUS.LINK_STATUS（INT） | 表57“链路状态”：“链路正常，指主机监测与网络安全监测装置的通信链路正常；<br>主备模式单链路异常，指主机与网络安全监测装置的主备通信链路中有一条链路异常；<br>链路异常，指主机监测与网络安全监测装置的所有通信链接均为异常状态”；约束：“链路正常=0，<br>主备模式单链路异常=1，<br>链路异常=2” |

### 表66 主备链路状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 主机监测与网络安全监测装置的注册链路 | 应用软件标识 | DCD_LINK.APP_ID（VARCHAR(64)） | 表66“应用软件标识”：“关联网络安全监测应用”；约束：“NOT NULL” |
| 主机监测与网络安全监测装置的注册链路 | 消息通信IP地址 | DCD_LINK.MESSAGE_IP（VARCHAR(64)） | 表66“消息通信IP地址”：“应用的消息通信IP地址” |
| 主机监测与网络安全监测装置的注册链路 | 注册认证状态 | DCD_LINK.REGISTER_STATUS（VARCHAR(512)） | 表66“注册认证状态”：“用于标识当前主机监测接入网络安全监测装置的注册认证状态”；约束：“装置未注册=0，<br>装置注册失败=1，<br>上线认证失败=2，<br>密钥验证失败=3，<br>连接断开=4，<br>链路正常（主链路）=5，<br>链路正常（备链路）=6” |

### 表65 网络安全监测装置应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 网络安全监测装置 | 主备 | DCD_RUNNING_STATUS.PRIMARY_STANDBY（INT） | 表65“主备”；约束：“主机=1，<br>备机=2” |

### 表71 纵向加密应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 纵向加密认证装置 | 主备 | VEAD_RUNNING_STATUS.PRIMARY_STANDBY（INT） | 表71“主备”；约束：“主机=1，<br>备机=2” |

### 表72 隧道配置表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 纵向加密认证装置／隧道 | 应用软件标识 | VEAD_TUNNEL.APP_ID（VARCHAR(64)） | 表72“应用软件标识”：“关联纵向加密应用模型”；约束：“NOT NULL” |
| 纵向加密认证装置／隧道 | 隧道ID | VEAD_TUNNEL.TUNNEL_ID（VARCHAR(4)） | 表72“隧道ID”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 纵向加密认证装置／隧道 | 隧道平滑换钥及HMAC 校验生效状态 | VEAD_TUNNEL.SMOOTH_KEY_ENABLED（INT） | 表72“隧道平滑换钥及HMAC 校验生效状态”；约束：“未知=0，<br>未生效=1，<br>生效=2” |
| 纵向加密认证装置／隧道 | 主从状态 | VEAD_TUNNEL.DEVICESTATUS（INT） | 表72“主从状态”；约束：“本地从装置—对端从装置=0，<br>本地从装置—对端主装置=1，<br>本地主装置—对端从装置=2，<br>本地主装置—对端主装置=3” |
| 纵向加密认证装置／隧道 | 安全策略数目 | VEAD_TUNNEL.POLICY_COUNT（INT） | 表72“安全策略数目”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 隧道协商状态 | VEAD_TUNNEL.TUNNEL_STATUS（INT） | 表72“隧道协商状态”；约束：“初始状态(INIT)=0，<br>已发出协商请求状态（REQU_SENT）=1，<br>已发出响应包状态（RESP_SENT）=2，<br>会话密钥协商完成状态(OPENED)=3” |
| 纵向加密认证装置／隧道 | 上次协商成功时间 | VEAD_TUNNEL.LAST_OPEN_TIME（VARCHAR(64)） | 表72“上次协商成功时间”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 纵向加密认证装置／隧道 | 已加密数据包 | VEAD_TUNNEL.ENCRYPTED_PACKET_NUMBER（INT） | 表72“已加密数据包”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 已解密数据包数 | VEAD_TUNNEL.DECRYPTED_PACKET_NUMBER（INT） | 表72“已解密数据包数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 加密发生错误次数 | VEAD_TUNNEL.ENCRYPT_ERROR_NUMBER（INT） | 表72“加密发生错误次数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 解密发生错误次数 | VEAD_TUNNEL.DECRYPT_ERROR_NUMBER（INT） | 表72“解密发生错误次数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 已发送协商数据包总数 | VEAD_TUNNEL.SENDED_NEGOTIATED_PACKET_NUMBER（INT） | 表72“已发送协商数据包总数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 接收正确协商数据包总数 | VEAD_TUNNEL.RECEIVE_SUCCESS_NEGOTIATED_PACKET_NUMBER（INT） | 表72“接收正确协商数据包总数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 接收错误协商数据包总数 | VEAD_TUNNEL.RECEIVE_FAIL_NEGOTIATED_PACKET_NUMBER（INT） | 表72“接收错误协商数据包总数”：“4字节正整数” |
| 纵向加密认证装置／隧道 | 加密报文字节数 | VEAD_TUNNEL.ENCRYPTED_PACKET_BYTE_NUMBER（INT） | 表72“加密报文字节数”：“8字节正整数” |
| 纵向加密认证装置／隧道 | 解密报文字节数 | VEAD_TUNNEL.DECRYPTED_PACKET_BYTE_NUMBER（INT） | 表72“解密报文字节数”：“8字节正整数” |
| 纵向加密认证装置／隧道 | 数据更新时间 | VEAD_TUNNEL.DATA_UPDATE_TIME（TIME） | 表72“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表73 策略配置表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 纵向加密认证装置／策略 | 应用软件标识 | VEAD_POLICY.APP_ID（VARCHAR(64)） | 表73“应用软件标识”：“关联纵向加密应用模型”；约束：“NOT NULL” |
| 纵向加密认证装置／策略 | 隧道ID | VEAD_POLICY.TUNNEL_ID（VARCHAR(4)） | 表73“隧道ID”：“关联纵向加密隧道模型” |
| 纵向加密认证装置／策略 | 策略编号 | VEAD_POLICY.POLICY_ID（INT） | 表73“策略编号” |
| 纵向加密认证装置／策略 | 外网匹配计数 | VEAD_POLICY.EXTERNAL_MATCH_ COUNT（INT） | 表73“外网匹配计数”：“4字节正整数” |
| 纵向加密认证装置／策略 | 内网匹配计数 | VEAD_POLICY.INTERNAL_ MATCH_COUNT（INT） | 表73“内网匹配计数”：“4字节正整数” |
| 纵向加密认证装置／策略 | 外网匹配报文字节数 | VEAD_POLICY.EXTERNA_MATCH_BYTE_COUNT（INT） | 表73“外网匹配报文字节数”：“8字节正整数” |
| 纵向加密认证装置／策略 | 内网匹配报文字节数 | VEAD_POLICY.INTERNA_MATCH_BYTE_COUNT（INT） | 表73“内网匹配报文字节数”：“8字节正整数” |
| 纵向加密认证装置／策略 | 数据更新时间 | VEAD_POLICY.DATA_UPDATE_TIME（TIME） | 表73“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表74 业务类通信明密文数据量表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 纵向加密认证装置／业务应用 | 应用软件标识 | VEAD_TRAFFIC.APP_ID（VARCHAR(64)） | 表74“应用软件标识”：“关联纵向加密应用模型”；约束：“NOT NULL” |
| 纵向加密认证装置／业务应用 | 明文数据量 | VEAD_TRAFFIC.PLAINTEXT_DATA_VOLUME（INT） | 表74“明文数据量”：“数据量最大值为2的64次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／业务应用 | 密文数据量 | VEAD_TRAFFIC.CIPHERTEXT_DATA_VOLUME（INT） | 表74“密文数据量”：“数据量最大值为2的64次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／业务应用 | 数据更新时间 | VEAD_TRAFFIC.DATA_UPDATE_TIME（TIME） | 表74“数据更新时间”：“最新一次更新时间，默认每15分钟计算并更新一次”；约束：“NOT NULL” |

### 表75 管理类业务通信明文数据量表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 纵向加密认证装置／管理应用 | 应用软件标识 | VEAD_MANAGE_TRAFFIC.APP_ID（VARCHAR(64)） | 表75“应用软件标识”：“关联纵向加密应用模型”；约束：“NOT NULL” |
| 纵向加密认证装置／管理应用 | 外网口发出明文数据量 | VEAD_MANAGE_TRAFFIC.TX_PLAINTEXT_BYTES（INT） | 表75“外网口发出明文数据量”：“数据量最大值为2的64次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／管理应用 | 外网口发出明文包数 | VEAD_MANAGE_TRAFFIC.TX_PLAINTEXT_PACKETS（INT） | 表75“外网口发出明文包数”：“数据量最大值为2的64次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／管理应用 | 外网口接收明文数据量 | VEAD_MANAGE_TRAFFIC.RX_PLAINTEXT_BYTES（INT） | 表75“外网口接收明文数据量”：“包数最大值为2的32次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／管理应用 | 外网口接收明文包数 | VEAD_MANAGE_TRAFFIC.RX_PLAINTEXT_PACKETS（INT） | 表75“外网口接收明文包数”：“包数最大值为2的32次方-1”；约束：“NOT NULL” |
| 纵向加密认证装置／管理应用 | 数据更新时间 | VEAD_MANAGE_TRAFFIC.DATA_UPDATE_TIME（TIME） | 表75“数据更新时间”：“最新一次更新时间，默认每15分钟计算并更新一次”；约束：“NOT NULL” |

### 表77 隔离应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 隔离装置 | 主备 | FBID_RUNNING_STATUS.PRIMARY_STANDBY（INT） | 表77“主备”；约束：“主机=1，<br>备机=2” |
| 隔离装置 | 隔离卡状态 | FBID_RUNNING_STATUS.CARD_STATUS（INT） | 表77“隔离卡状态”；约束：“异常=0，<br>正常=1” |

### 表80 隔离传输软件应用表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 隔离传输软件所在资产 | 业务通信状态异常 | FBID_TRAN_APPLICATION.TRANS_ERROR（INT） | 表80“业务通信状态异常”：“默认为正常状态，存在业务中断告警时设置为异常，5分钟内无告警，默认恢复”；约束：“正常=1，<br>异常=2” |

### 表81 隔离传输软件应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 隔离传输软件所在资产 | 主备 | FBID_TRAN_RUNNING_STATUS.PRIMARY_STANDBY（INT） | 表81“主备”；约束：“主机=1，<br>备机=2” |
| 隔离传输软件所在资产 | 传输任务积压 | FBID_TRAN_RUNNING_STATUS.TASK_BACKLOG（BOOL） | 表81“传输任务积压”：“业务待发送文件出现积压” |

### 表82 隔离设备探测表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 隔离传输软件探测的设备 | 应用软件标识 | FBID_TRAN_DETECT.APP_ID（VARCHAR(64)） | 表82“应用软件标识”：“关联应用模型”；约束：“NOT NULL” |
| 隔离传输软件探测的设备 | 资产标识 | FBID_TRAN_DETECT.ASSET_ID（VARCHAR(18)） | 表82“资产标识”：“关联资产模型” |
| 隔离传输软件探测的设备 | IP地址 | FBID_TRAN_DETECT.IP（VARCHAR(64)） | 表82“IP地址”：“隔离地址” |
| 隔离传输软件探测的设备 | 主备状态 | FBID_TRAN_DETECT.MASTER_STATUS（INT） | 表82“主备状态”；约束：“主=1，<br>备=0” |
| 隔离传输软件探测的设备 | 运行状态 | FBID_TRAN_DETECT.RUN_STATUS（INT） | 表82“运行状态”；约束：“正常=1，<br>异常=0” |
| 隔离传输软件探测的设备 | 数据生成时间 | FBID_TRAN_DETECT.DATA_CREATE_TIME（TIME） | 表82“数据生成时间”：“首次生成数据的时间”；约束：“NOT NULL” |
| 隔离传输软件探测的设备 | 数据更新时间 | FBID_TRAN_DETECT.DATA_UPDATE_TIME（TIME） | 表82“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表84 硬件防火墙应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 防火墙 | 主备 | FW_RUNNING_STATUS.PRIMARY_STANDBY（INT） | 表84“主备”：“主备”；约束：“主机=1，<br>备机=2” |

### 表89 运行网关应用用户多点登录异常状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 运维网关／用户 | 用户名 | SASH_USER_LOGIN_ERR_STATUS.USER_NAME（VARCHAR(64)） | 表89“用户名”：“用户名” |
| 运维网关／用户 | 多点登录异常 | SASH_USER_LOGIN_ERR_STATUS.MULTI_LOGIN_STATUS（BOOL） | 表89“多点登录异常”：“用户尝试多点登录” |
| 运维网关／用户 | 数据更新时间 | SASH_USER_LOGIN_ERR_STATUS.DATA_UPDATE_TIME（TIME） | 表89“数据更新时间”：“最新一次尝试登录时间”；约束：“NOT NULL” |

### 表92 恶意代码监测系统表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署恶意代码监测系统的资产 | 主机防护数 | MCMS_APPLICATION.PROTECT_AMOUNT（INT） | 表92“主机防护数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 部署恶意代码监测系统的资产 | 有效防护数 | MCMS_APPLICATION.VALID_PROTECT（INT） | 表92“有效防护数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 部署恶意代码监测系统的资产 | 当日威胁数量 | MCMS_APPLICATION.THREATS‌（INT） | 表92“当日威胁数量”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 部署恶意代码监测系统的资产 | 当日清除威胁数量 | MCMS_APPLICATION.CLEARED（INT） | 表92“当日清除威胁数量”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 部署恶意代码监测系统的资产 | 数据更新时间 | MCMS_APPLICATION.DATA_UPDATE_TIME（TIME） | 表92“数据更新时间”；约束：“NOT NULL” |

### 表94 防恶意代码客户端应用表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署防恶意代码客户端的资产 | 特征库未更新时长 | ANTI_MALICIOUS_CODE_CLIENT.LIBRARY_UPDATE_TIME（INT） | 表94“特征库未更新时长”：“单位：天” |
| 部署防恶意代码客户端的资产 | 客户端更新时间 | ANTI_MALICIOUS_CODE_CLIENT.CLIENT_UPDATE_TIME（VARCHAR(64)） | 表94“客户端更新时间”；该行仅列名称、字段及类型，单位/倍率未明确 |

### 表95 恶意代码查杀结果

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 部署防恶意代码客户端的资产 | 防恶意代码客户端应用标识 | MALICIOUS_CODE_SCAN_RECORDS.APP_ID（VARCHAR(64)） | 表95“防恶意代码客户端应用标识”：“关联防恶意代码客户端应用模型”；约束：“NOT NULL” |
| 部署防恶意代码客户端的资产 | 查杀方式 | MALICIOUS_CODE_SCAN_RECORDS.REMOVAL_METHOD（VARCHAR(32)） | 表95“查杀方式”；约束：“全盘查杀=1，<br>定时查杀=2，<br>高速查杀=3，<br>主动防御=4” |
| 部署防恶意代码客户端的资产 | 查杀结果 | MALICIOUS_CODE_SCAN_RECORDS.REMOVAL_RESULT（VARCHAR(32)） | 表95“查杀结果”；约束：“未处理=0，<br>已清除=1，<br>已隔离=2，<br>已信任=3” |
| 部署防恶意代码客户端的资产 | 数据更新时间 | MALICIOUS_CODE_SCAN_RECORDS.DATA_UPDATE_TIME（TIME） | 表95“数据更新时间”；约束：“NOT NULL” |

### 表97 服务器密码机应用运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 服务器密码机 | 集群状态 | CS_TRAN_RUNNING_STATUS.CLUSTER_STATUS（VARCHAR(64)） | 表97“集群状态”：“集群状态：master（主）、slave（备）、NULL（未部署集群）” |
| 服务器密码机 | 密钥同步状态 | CS_TRAN_RUNNING_STATUS.KEY_SYNCHRONIZATION_STATUS（INT） | 表97“密钥同步状态”；约束：“正常=0，<br>异常=1” |

### 表98 密码算法状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 服务器密码机／算法 | 应用软件标识 | CRYPTO_STATUS.APP_ID（VARCHAR(64)） | 表98“应用软件标识”：“关联应用模型”；约束：“NOT NULL” |
| 服务器密码机／算法 | 算法名 | CRYPTO_STATUS.NAME（VARCHAR(64)） | 表98“算法名”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机／算法 | 算法状态 | CRYPTO_STATUS.STATUS（INT） | 表98“算法状态”；约束：“正常=0，<br>异常=1” |
| 服务器密码机／算法 | 数据生成时间 | CRYPTO_STATUS.DATA_CREATE_TIME（TIME） | 表98“数据生成时间”：“首次生成数据的时间”；约束：“NOT NULL” |
| 服务器密码机／算法 | 数据更新时间 | CRYPTO_STATUS.DATA_UPDATE_TIME（TIME） | 表98“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表99 设备访问表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 服务器密码机 | 应用软件标识 | ACCESS_STATUS.APP_ID（VARCHAR(64)） | 表99“应用软件标识”：“关联应用模型”；约束：“NOT NULL” |
| 服务器密码机 | 注册的网络访问总数 | ACCESS_STATUS.TOTAL_REGISTERED_NETWORK_ACCESSES（INT） | 表99“注册的网络访问总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 用户密钥对总数 | ACCESS_STATUS.TOTAL_USER_KEY_PAIRS（INT） | 表99“用户密钥对总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 密钥加密密钥总数 | ACCESS_STATUS.TOTAL_KEY_ENCRYPTION_KEYS（INT） | 表99“密钥加密密钥总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 会话密钥总数 | ACCESS_STATUS.TOTAL_SESSION_KEYS（INT） | 表99“会话密钥总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 所有网络访问连接的会话总数 | ACCESS_STATUS.TOTAL_SESSIONS_OF_ALL_NETWORK_ACCESS_CONNECTIONS（INT） | 表99“所有网络访问连接的会话总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 已建立会话的网络访问总数&lt; | ACCESS_STATUS.TOTAL_NETWORK_ACCESSES_WITH_ESTABLISHED_SESSIONS（INT） | 表99“已建立会话的网络访问总数&lt;”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 调用对称密码运算的总数 | ACCESS_STATUS.TOTAL_CALLS_TO_SYMMETRIC_OPERATIONS（INT） | 表99“调用对称密码运算的总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 调用非对称密码运算的总次数 | ACCESS_STATUS.TOTAL_CALLS_TO_ASYMMETRIC_OPERATIONS（INT） | 表99“调用非对称密码运算的总次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 调用哈希密码运算的总次数 | ACCESS_STATUS.TOTAL_CALLS_TO_HASH_OPERATIONS（INT） | 表99“调用哈希密码运算的总次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 对称密码运算失败总次数 | ACCESS_STATUS.TOTAL_FAILURES_OF_SYMMETRIC_OPERATIONS（INT） | 表99“对称密码运算失败总次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 非对称密码运算失败总次数 | ACCESS_STATUS.TOTAL_FAILURES_OF_ASYMMETRIC_OPERATIONS（INT） | 表99“非对称密码运算失败总次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 哈希密码运算失败总次数 | ACCESS_STATUS.TOTAL_FAILURES_OF_HASH_OPERATIONS（INT） | 表99“哈希密码运算失败总次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 服务器密码机 | 数据生成时间 | ACCESS_STATUS.DATA_CREATE_TIME（TIME） | 表99“数据生成时间”：“首次生成数据的时间”；约束：“NOT NULL” |
| 服务器密码机 | 数据更新时间 | ACCESS_STATUS.DATA_UPDATE_TIME（TIME） | 表99“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表112 主机网络接口运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 主机／网络接口 | 接收丢包率 | HOST_NETIF_RUNNING_STATUS.IN_LOST_RATE（FLOAT） | 表112“接收丢包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发送丢包率 | HOST_NETIF_RUNNING_STATUS.OUT_LOST_RATE（FLOAT） | 表112“发送丢包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 接收错包率 | HOST_NETIF_RUNNING_STATUS.IN_ERR_RATE（FLOAT） | 表112“接收错包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发送错包率 | HOST_NETIF_RUNNING_STATUS.OUT_ERR_RATE（FLOAT） | 表112“发送错包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 接收包的数量 | HOST_NETIF_RUNNING_STATUS.RX_PACKAGES（INT） | 表112“接收包的数量”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发送包的数量 | HOST_NETIF_RUNNING_STATUS.TX_PACKAGES（INT） | 表112“发送包的数量”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 收到出错包数 | HOST_NETIF_RUNNING_STATUS.RX_ERRORS（INT） | 表112“收到出错包数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发送包出错数 | HOST_NETIF_RUNNING_STATUS.TX_ERRORS（INT） | 表112“发送包出错数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 接收到的帧错误总数 | HOST_NETIF_RUNNING_STATUS.FRAME（INT） | 表112“接收到的帧错误总数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发送时检测到的载波丢失次数 | HOST_NETIF_RUNNING_STATUS.CARRIER（INT） | 表112“发送时检测到的载波丢失次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 发生冲突次数 | HOST_NETIF_RUNNING_STATUS.COLLISIONS（INT） | 表112“发生冲突次数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 传输队列长度 | HOST_NETIF_RUNNING_STATUS.TX_QUEUE_LEN（INT） | 表112“传输队列长度”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 网络丢包率 | HOST_NETIF_RUNNING_STATUS.LOST_RATE（FLOAT） | 表112“网络丢包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／网络接口 | 网络错包率 | HOST_NETIF_RUNNING_STATUS.ERR_RATE（FLOAT） | 表112“网络错包率”；该行仅列名称、字段及类型，单位/倍率未明确 |

### 表113 主机网络监听表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 主机／监听对象 | 网络接口标识 | HOST_LISTENING_PORT.INTERFACE_ID（VARCHAR(64)） | 表113“网络接口标识”：“关联网络接口模型” |
| 主机／监听对象 | 进程标识 | HOST_LISTENING_PORT.PROCESS_ID（VARCHAR(64)） | 表113“进程标识”：“关联进程模型” |
| 主机／监听对象 | 客户端连接数 | HOST_LISTENING_PORT.CLIENT_CONNECT_NUM（INT） | 表113“客户端连接数”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 主机／监听对象 | 关闭等待数 | HOST_LISTENING_PORT.CLOSE_WAIT_NUM（INT） | 表113“关闭等待数”：“CLOSE_WAIT” |
| 主机／监听对象 | 等待关闭数 | HOST_LISTENING_PORT.TIME_WAIT_NUM（INT） | 表113“等待关闭数”：“TIME_WAIT” |
| 主机／监听对象 | 同步接收数 | HOST_LISTENING_PORT.SYN_RECV_NUM（INT） | 表113“同步接收数”：“SYN_RECV” |

### 表118 交换机网络接口运行状态表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 交换机／网络接口 | 接收丢包率 | SW_NETIF_RUNNING_STATUS.IN_LOST_RATE（FLOAT） | 表118“接收丢包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 交换机／网络接口 | 发送丢包率 | SW_NETIF_RUNNING_STATUS.OUT_LOST_RATE（FLOAT） | 表118“发送丢包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 交换机／网络接口 | 接收错包率 | SW_NETIF_RUNNING_STATUS.IN_ERR_RATE（FLOAT） | 表118“接收错包率”；该行仅列名称、字段及类型，单位/倍率未明确 |
| 交换机／网络接口 | 发送错包率 | SW_NETIF_RUNNING_STATUS.OUT_ERR_RATE（FLOAT） | 表118“发送错包率”；该行仅列名称、字段及类型，单位/倍率未明确 |

## 属性表内的当前运行值

这些字段不一定单独放在“运行状态表”中；它们与配置状态同表保存，本节只取当前运行部分。

### 表10 物理网口表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 物理网口 | 物理网卡标识 | ETHERNET.ETH_ID（VARCHAR(64)） | 表10“物理网卡标识”：“物理网卡标识，网口的MAC地址。<br>MAC地址无法采集时，以自定义编码替代；自定义编码由前缀CSN和序号编码组成，在同一资产内唯一，且再次采集时保持不变”；约束：“NOT NULL” |
| 物理网口 | 连接状态 | ETHERNET.CONNECTION_STATUS（INT） | 表10“连接状态”：“网口的连接状态”；约束：“连接=1，<br>断开=2” |
| 物理网口 | 数据更新时间 | ETHERNET.DATA_UPDATE_TIME（TIME） | 表10“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表12 外设接口表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 外设接口 | 外设接口标识 | PERIPHERAL_INTERFACE.PERIPHERAL_INTERFACE_ID（VARCHAR(64)） | 表12“外设接口标识”：“接口编号”；约束：“NOT NULL” |
| 外设接口 | 接入数量 | PERIPHERAL_INTERFACE.CONNECTION_NUM（INT） | 表12“接入数量”：“接入设备的数量” |
| 外设接口 | 数据更新时间 | PERIPHERAL_INTERFACE.DATA_UPDATE_TIME（TIME） | 表12“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表13 外设设备表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 外设设备 | 外设设备标识 | PERIPHERAL.PERIPHERAL_ID（VARCHAR(64)） | 表13“外设设备标识”：“外设设备标识，采用设备编码、厂商编码计算SM3哈希。<br>资产范围内唯一，且后续重复采集不得变更。”；约束：“NOT NULL” |
| 外设设备 | 链路协商速率 | PERIPHERAL.LINK_NEGOTIATED_SPEED（INT） | 表13“链路协商速率”：“USB设备的链路协商速率，单位：MBit/s” |
| 外设设备 | 数据更新时间 | PERIPHERAL.DATA_UPDATE_TIME（TIME） | 表13“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表19 传感器表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 传感器 | 名称 | SENSOR.NAME（VARCHAR(64)） | 表19“名称”：“传感器名称.”；约束：“NOT NULL” |
| 传感器 | 数值 | SENSOR.VALUE（VARCHAR(64)） | 表19“数值”：“传感器的数值” |
| 传感器 | 单位 | SENSOR.UNIT（VARCHAR(64)） | 表19“单位”：“传感器显示数值的单位” |
| 传感器 | 状态 | SENSOR.STATE（VARCHAR(64)） | 表19“状态”：“传感器的状态” |
| 传感器 | 数据更新时间 | SENSOR.DATA_UPDATE_TIME（TIME） | 表19“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表26 会话表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 登录会话 | 会话标识 | SESSION.SESSION_ID（VARCHAR(64)） | 表26“会话标识”：“会话的标识，采用源IP，源端口，目的IP，目的端口,登录日期，登录时间（精确到小时位），用户名计算哈希”；约束：“NOT NULL” |
| 登录会话 | 当前状态 | SESSION.SESSION_STATUS（INT） | 表26“当前状态”：“登录会话当前的登录状态，其中会话因会话阻断功能退出时为“阻断”状态”；约束：“登录=1，<br>退出=2，<br>阻断=3” |
| 登录会话 | 登录时间 | SESSION.LOGIN_TIME（TIME） | 表26“登录时间”：“会话登录的实际登录时间” |
| 登录会话 | 退出时间 | SESSION.END_TIME（TIME） | 表26“退出时间”：“会话登录的退出时间” |
| 登录会话 | 数据更新时间 | SESSION.DATA_UPDATE_TIME（TIME） | 表26“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表29 进程表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 进程 | 进程标识 | PROCESS.PROCESS_ID（VARCHAR(64)） | 表29“进程标识”：“进程全路径、进程PID、启动日期、计算哈希值”；约束：“NOT NULL” |
| 进程 | 进程状态 | PROCESS.STATUS（VARCHAR(8)） | 表29“进程状态”：“进程的运行状态” |
| 进程 | 启动时间 | PROCESS.START_TIME（TIME） | 表29“启动时间”：“进程启动的时间” |
| 进程 | 退出时间 | PROCESS.END_TIME（TIME） | 表29“退出时间”：“进程退出的时间” |
| 进程 | 退出方式 | PROCESS.QUIT_TYPE（INT） | 表29“退出方式”：“进程的退出方式。<br>主动退出指进程正常退出；<br>被动退出指进程接收到外部中断信号退出”；约束：“未知=0，<br>主动退出=1，<br>被动退出=2” |
| 进程 | 线程数量 | PROCESS.THREAD_NUM（INT） | 表29“线程数量”：“进程创建的最大线程数量” |
| 进程 | 进程使用句柄数 | PROCESS.FILE_HANDLES_NUM（INT） | 表29“进程使用句柄数”：“进程使用的最大文件句柄数量” |
| 进程 | 数据更新时间 | PROCESS.DATA_UPDATE_TIME（TIME） | 表29“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表32 服务表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 服务 | 服务标识 | SERVICE.SERVICE_ID（VARCHAR(64)） | 表32“服务标识”：“服务名、启动命令计算哈希”；约束：“NOT NULL” |
| 服务 | 运行状态 | SERVICE.STATUS（INT） | 表32“运行状态”：“服务的运行状态”；约束：“启动=1，<br>停止=2” |
| 服务 | 数据更新时间 | SERVICE.DATA_UPDATE_TIME（TIME） | 表32“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表41 网络接口表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 具备网络接口的资产（启用现态） | 接口标识 | NETWORK_INTERFACE.INTERFACE_ID（VARCHAR(64)） | 表41“接口标识”：“网络接口标识，采用接口名、接口MAC地址计算SM3哈希值”；约束：“NOT NULL” |
| 具备网络接口的资产（启用现态） | 启用状态 | NETWORK_INTERFACE.LINK_STATUS（INT） | 表41“启用状态”：“网络接口的启用状态”；约束：“NOT NULL；<br>未知=0，<br>UP=2,<br>DOWN=3” |
| 具备网络接口的资产（协商现态） | 协商速率 | NETWORK_INTERFACE.SPEED（INT） | 表41“协商速率”：“网络接口自动协商后最终达成的传输速率，单位：Mbps”；约束：“10m=1，<br>100m=2，<br>1000m=3，<br>10000m=4” |
| 具备网络接口的资产（启用现态） | 数据更新时间 | NETWORK_INTERFACE.DATA_UPDATE_TIME（TIME） | 表41“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表49 网络设备虚拟路由协议表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 交换机/路由器等设备的VRRP组 | 网络接口标识 | VRRP.INTERFACE_ID（VARCHAR(64)） | 表49“网络接口标识”：“关联网络接口模型”；约束：“NOT NULL” |
| 交换机/路由器等设备的VRRP组 | VRRP组标识 | VRRP.VRRP_ID（INT） | 表49“VRRP组标识”：“VRRP的组ID标识” |
| 交换机/路由器等设备的VRRP组 | 虚拟IP | VRRP.VRRP_IP（VARCHAR(16)） | 表49“虚拟IP”：“VRRP的虚拟IP地址” |
| 交换机/路由器等设备的VRRP组 | 掩码 | VRRP.VRRP_MASK（INT） | 表49“掩码”：“IP对应的研发” |
| 交换机/路由器等设备的VRRP组 | 主备状态 | VRRP.MASTER_STATUS（INT） | 表49“主备状态”：“本机的主备状态”；约束：“Master=1，<br>Backup=2” |
| 交换机/路由器等设备的VRRP组 | 数据生成时间 | VRRP.DATA_CREATE_TIME（TIME） | 表49“数据生成时间”：“首次生成数据的时间”；约束：“NOT NULL” |
| 交换机/路由器等设备的VRRP组 | 数据更新时间 | VRRP.DATA_UPDATE_TIME（TIME） | 表49“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |
| 交换机/路由器等设备的VRRP组 | 数据来源 | VRRP.DATA_SOURCE（INT） | 表49“数据来源”：“数据的采集来源标识。多来源时，以按位或（OR）运算结果表示。<br>数据来源字典表详见附录B的B.1”；约束：“NOT NULL；<br>&lt;数据来源字典&gt;” |

### 表50 业务应用模型表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 业务应用 | 应用软件标识 | APPLICATION.APP_ID（VARCHAR(64)） | 表50“应用软件标识”：“应用软件的标识，由1字节生成位置、10字节应用子类型缩写（不足10字节使用0占位）、5字节自定义序号组成。<br>生成位置由字母标识，其中网安平台底座采用字母“P”，装置采用字母“D”，监测代理软件采用字母“A”；<br>应用类型取应用子类型缩写，详见附录B的B.17；<br>自定义序号，为从1开始递增的数字，重复采集时，应保持应用的序号不变。”；约束：“NOT NULL” |
| 业务应用 | 启动时间 | APPLICATION.START_TIME（TIME） | 表50“启动时间”：“应用的启动时间” |

### 表100 数据库应用表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 数据库应用 | 启动时间 | DATABASE.STTIME（TIME） | 表100“启动时间”；该行仅列名称、字段及类型，单位/倍率未明确 |

### 表143 空间节点表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 资产网络节点 | 资产标识 | CYBERSPACE_NODE.ASSET_ID（VARCHAR(18)） | 表143“资产标识”：“关联资产模型，空间节点对应的资产的标识”；约束：“NOT NULL” |
| 资产网络节点 | 节点标识 | CYBERSPACE_NODE.ID（INT） | 表143“节点标识”：“自定义节点标识，需要资产内唯一”；约束：“NOT NULL” |
| 资产网络节点 | 节点状态 | CYBERSPACE_NODE.STATUS（INT） | 表143“节点状态”：“节点新增时默认为在线状态，<br>离线判断依据<br>节点对应网络接口启用状态变为DOWN，超过1分钟未恢复时；<br>通过日志、主动探测、流量等手段连续多次无法探测到对应节点；”；约束：“在线=1，<br>离线=2” |
| 资产网络节点 | 数据更新时间 | CYBERSPACE_NODE.DATA_UPDATE_TIME（TIME） | 表143“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表144 有线网络连接表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 资产物理连接 | 有线网络连接标识 | PHYSICAL_CONNECTIVITY.PHYSICAL_CONNECT_ID（INT） | 表144“有线网络连接标识”：“序号”；约束：“NOT NULL” |
| 资产物理连接 | 状态 | PHYSICAL_CONNECTIVITY.CONNECT_STATUS（INT） | 表144“状态”：“连接断开判断依据<br>连接两端均为物理网口时，有一端变为DOWN；<br>连接两端有一端为物理网口时，物理网络状态变为DOWN；<br>两端均非物理网口时，有一端节点状态变为离线；”；约束：“连接=1，<br>断开=2” |
| 资产物理连接 | 数据更新时间 | PHYSICAL_CONNECTIVITY.DATA_UPDATE_TIME（TIME） | 表144“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表145 无线网络连接表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 无线连接 | 接口标识 | WIRELESS_CONNECT.INTERFACE_ID（VARCHAR(64)） | 表145“接口标识”：“关联网络接口模型”；约束：“NOT NULL” |
| 无线连接 | 信号质量 | WIRELESS_CONNECT.QUALITY（VARCHAR(64)） | 表145“信号质量”：“信号质量” |
| 无线连接 | 信号强度 | WIRELESS_CONNECT.SIGNAL_LEVEL（VARCHAR(64)） | 表145“信号强度”：“信号强度” |
| 无线连接 | 连接状态 | WIRELESS_CONNECT.CONNECT_STATUS（INT） | 表145“连接状态”：“无线热点连接状态”；约束：“连接=1，<br>断开=2” |
| 无线连接 | 数据更新时间 | WIRELESS_CONNECT.DATA_UPDATE_TIME（TIME） | 表145“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

### 表150 资产访问表

| 资产 | 名称 | 规范原字段 | 原文依据 |
| --- | --- | --- | --- |
| 真实业务访问关系 | 源资产 | NETWORK_ACCESS.SOURCE_ASSET_ID（VARCHAR(18)） | 表150“源资产”：“关联资产模型”；约束：“NOT NULL” |
| 真实业务访问关系 | 目标资产 | NETWORK_ACCESS.DEST_ASSET_ID（VARCHAR(18)） | 表150“目标资产”：“关联资产模型”；约束：“NOT NULL” |
| 真实业务访问关系 | 最大并发连接数 | NETWORK_ACCESS.ACCESS_NUM（INT） | 表150“最大并发连接数”：“TCP协议访问时，按源IP，目的IP，访问协议统计网络访问数量；0表示已断开<br>UDP协议访问时，取按统计周期内交换数量” |
| 真实业务访问关系 | 通信连接次数 | NETWORK_ACCESS.COUNT（INT） | 表150“通信连接次数”：“统计周期内业务交互的次数的和”；约束：“NOT NULL” |
| 真实业务访问关系 | 访问状态 | NETWORK_ACCESS.STATUS（INT） | 表150“访问状态”；约束：“正常=1，<br>报文异常=2” |
| 真实业务访问关系 | 数据更新时间 | NETWORK_ACCESS.DATA_UPDATE_TIME（TIME） | 表150“数据更新时间”：“最新一次数据更新的时间”；约束：“NOT NULL” |

## 展示及取值约束

- `INT`在附录E.1中定义为最大支持64位的数值；计数使用整数。BOOL保留true/false，不用0替代缺失值。FLOAT按字段原单位展示；表2/51百分比保留两位小数。
- 资产在线：BOOL；应用运行：1在线正常、2在线异常、3离线；节点在线：1在线、2离线；网络接口启用：0未知、2UP、3DOWN；这些数字不能相互套用。
- 资产级四类异常为BOOL；硬件/系统软件/网络/应用组件异常为INT字典编码，异常字典通过位“或”表达多个异常。0x00与未采集不是同一状态。
- 表66 `REGISTER_STATUS` 原类型为VARCHAR(512)，虽然约束用0–6描述状态，构造数据时保留字符串；表55 `FILE_NUM` 为VARCHAR(64)，不能因中文是数量就改成INT。
- 表74、75数据量为INT，默认每15分钟计算更新；其他多张状态表“建议默认采集周期60秒”。累计包数和字节数不改写为每秒速率。表74字段未明确单位时不自行补单位。
- 表112、118的“率”未明确单位/倍率，保留原值并在接入契约中确认；不能根据实例自动乘100或追加%。
- 表19传感器 `VALUE`/`UNIT`/`STATE` 都是VARCHAR，应组合读取；不能把所有传感器统一解释成温度。
- 隔离装置的双侧组件、多个接口、隧道、用户、算法、单块CPU都保留对象归属。规范没有要求的平均值、在线率、会话利用率、日志接收速率不自行写成规范字段。
- `MANAGEMENT.STATUS`及`APPLICATION.STATUS`是投运状态；端口启用、用户锁定、资源配额等属于配置或管理现态，不充当性能数据。

完整的逐表用途、字段和引用关系见 [模型设计与引用关系解读](space-security-model-guide.md) 与 [218个表模型的字段索引](space-security-model-field-reference.md)。
