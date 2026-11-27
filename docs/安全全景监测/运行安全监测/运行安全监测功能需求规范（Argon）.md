# 运行安全监测功能需求规范（Argon）

> **来源标签**：`Argon`  
> **更新日期**：2026-11-20  
> **适用模块**：安全全景监测 / 运行安全监视（导航显示名称：`运行安全监测`）  
> **关联源码**：
> - 页面与控制：[operation-security-monitoring.html](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-security-monitoring.html)、[operation-security-monitoring.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-security-monitoring.js)
> - 指标目录与模型：[operation-metric-catalog.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-metric-catalog.js)、[operation-runtime-models.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-runtime-models.js)、[operation-runtime-preview.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-runtime-preview.js)
> - 策略配置管理：[operation-configuration.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/operation-security/operation-configuration.js)

---

## 1. 功能定位与业务范围

- **全省全量加载**：页面（`data-page-id="security-overview.operation-security"`）遍历全省所有站点台账加载全量资产，不支持按单站点过滤。初始化若 URL 含 `?site=` 参数，通过 `window.history.replaceState` 原地清除，且导航栏指向本页的链接自动剥离 `site` 参数。
- **主视图页签（`[data-operation-tab]`）**：
  1. `runtime`（**运行指标监测**，默认选中）：展示全省资产概览 KPI、左侧 12 类资产分类导航、右侧分类型运行状态表。
  2. `configuration`（**策略配置监测**）：面向全省`纵向加密装置`提供隧道配置与策略配置管理，支持右侧滑出抽屉新增/编辑。
  3. `redundancy`（**冗余监测**）：HTML 预留页签容器（`[data-operation-redundancy]`），当前无渲染逻辑。

---

## 2. 资产分类导航与 Profile 映射规则

### 2.1 左侧资产分类导航（`OperationMetricCatalog.assetViews`，12 类）
默认选中 `host`（工作站/服务器）：
- **主机**：`host`（工作站/服务器：主机、服务器、网管服务器、工作站、终端、网管终端）
- **网络设备**：`switch`（交换机）、`router`（路由器）
- **安防设备**：`firewall`（防火墙）、`encryption`（纵向加密装置）、`ids`（入侵检测 IDS）、`ips`（入侵防御 IPS，`optional: true`）、`bastion`（堡垒机/运维网关）、`monitoring`（监测装置）、`collector`（流量采集装置，`optional: true`）
- **传输设备**：`gateway`（网关网元）
- **其他资产**：`other`（其他资产，`optional: true`）

> `optional: true` 的分类仅当存在对应资产或当前正处于该视图时显示。若资产类型为“监测装置”或“安全数据采集设备”且 `profile === "collector"`，则分流至`collector`；未匹配任何分类归入`other`。

### 2.2 设备 Profile 判定（`profileFor`）
按基础类型与记录属性映射为 `host`、`terminal`、`switch`、`router`、`firewall`、`encryption`、`ids`、`bastion`、`monitoring`、`collector`、`gateway`（需 `type === "网关网元" && record.profile === "nceGateway"`）、`protection`/`generic`（标有 `mappingPending: true`）。

---

## 3. 概览统计与异常判定规则

### 3.1 顶部 KPI 卡片（5 张纯计数卡片）
固定展示全省资产分布数量（无点击联动与独立图表）：
1. **全省资产**：`records.length` 台
2. **主机**：`section === "主机"` 资产数
3. **网络设备**：`section === "网络设备"` 资产数
4. **安防设备**：`section === "安防设备"` 资产数
5. **传输网元设备**：`section === "传输设备"` 资产数

### 3.2 指标目录与异常高亮规则
- **百分比微型进度条**：表格单元格中单位为 `%` 且为当前有效值（非历史过期）时，在数值下方渲染进度条轨道。
- **关键异常判定（标红 `.is-error` 并计入 `reportedIssues`）**：
  - **资产异常（M1 表104 `ASSET_STATUS`）**：硬件/软件/网络/应用异常为 `true` → 显示`异常`（标红），`false` → `未见异常`。
  - **应用运行状态（M1 表51 `RUNNING_STATUS`）**：`1: 在线正常`、`2: 在线异常`（标红且计入`应用异常`）、`3: 离线`（标红）。
  - **应用异常编码（M1 表51 `APP_ERR`）**：`0` → `未见异常`；非 `0` 标红且计入`应用异常`，按位掩码解析（`1: 备机心跳丢失`、`2: 备机异常`、`4: 其他异常`，`<=7` 组合拼接，否则显示 `异常编码 · 0xXX`）。
  - **接口状态（M1 表41 `LINK_STATUS`）**：`0: 未知`、`2: UP`、`3: DOWN`（标红）。
  - **多点登录异常（M1 表89 `SASH_USER_LOGIN_ERR_STATUS`）**：`true` → 标红并计入 `reportedIssues`。
  - **NCE 网关通信状态（`nce.communication`）**：`0: 通信正常`（在线）、`1: 通信中断`（离线）、`Unknown: 未知`。

---

## 4. 列表、筛选、排序与分页规范

### 4.1 资产运行状态表（`[data-operation-table]`）
- **固定首列**：`资产名称`（224px，文本筛选，支持按名称/ID/IP搜索；若含指标列且存在 `reportedIssues` 时追加红色异常标签）、`资产类型`（112px，枚举筛选）、`所属区域`（180px，枚举筛选）、`在线状态`（112px，枚举筛选：`在线`/`离线`/`未知`）。
- **动态中间列（按当前资产视图切换）**：
  - `host`/`terminal`：CPU使用率、物理内存使用率、磁盘使用率、5分钟负载、运行进程（均可数值排序）。
  - `switch`：已关联接口（可排序）、接口状态（UP/DOWN/未知/暂无当前状态计数）、接口运行明细（`全部接口（N）`按钮）。
  - `router`：同 `switch` + VRRP主备（枚举筛选：`Master`/`Backup`）。
  - `encryption`：应用运行状态、主备、隧道协商（汇总+`全部隧道`链接）、业务明文数据量、业务密文数据量、有加密错误记录、有解密错误记录。
  - `firewall`：应用运行状态、主备、应用CPU使用率、应用内存使用率、应用异常、运行时长。
  - `ids`/`ips`：设备CPU使用率、设备内存使用率、应用运行状态、应用异常、接口状态。
  - `bastion`：运维应用状态、应用异常、用户多点登录。
  - `monitoring`：应用运行状态、主备、资产注册、注册认证链路。
  - `collector`：采集应用状态、应用异常、应用CPU使用率、应用内存使用率。
  - `gateway`：网元管理状态、单板在位、端口接收光功率、端口发送光功率。
  - `other` 或无专属 profile 的通用视图：回退为`运行异常`（`已报异常`/`未见异常`/`状态不完整`/`未取得`）与`数据状态`（`有当前数据`/`仅历史数据`/`未取得`）。
- **固定尾列**：`最近数据时间`（190px，日期筛选+排序）、`操作`（100px，`查看详情`按钮）。
- **独立视图状态缓存**：每个 `assetView` 在 `listViews` Map 中独立缓存表头筛选、排序、页码及横向/纵向滚动位置；支持条件标签条单个清除与`重置`清空。
- **分页**：默认 `20 条/页`（可选 `20 / 50 / 100`），按标准顺序排布。

### 4.2 策略配置监测表（`operation-configuration.js`）
- 按全省`纵向加密装置`下拉选择设备，数据持久化至 `localStorage`（`operation-encryption-config-v1`），无数据时为每台装置初始化 2 条参考隧道（`T01`、`T02`）与 3 条参考策略。
- **隧道配置表**：展示隧道ID、本端装置IP、对端装置IP、启用状态、隧道模式、平滑换钥及 HMAC 校验、操作（`查看策略`/`已选择`、`编辑`），独立分页（默认 `20 条/页`）。
- **策略配置表**：按当前选中隧道过滤，展示策略编号、源IP范围、目的IP范围、方向、业务类型、协议、处理方式、启用状态、操作（`编辑`），独立分页（默认 `20 条/页`）。

---

## 5. 核心业务流程与详情交互

### 5.1 运行态详情弹窗（`[data-operation-modal]`）
点击`查看详情`、`全部隧道`或`全部接口（N）`打开居中模态弹窗（背景 `inert = true`，支持 `Escape` 关闭）：
1. **全部运行态视图（默认）**：
   - 顶部展示资产编号、在线状态徽章、最近数据时间及右上角`关联告警`按钮（调用 `PlatformAlarmUI.openList` 联动打开该资产的告警列表）。
   - 左侧分组导航按模型业务分组统计项数，支持点击切换分组。
   - 工具栏支持运行项/对象名称模糊搜索、`值状态`多选筛选（`有当前值`/`历史值`/`未取得`/`不支持`）及`重置`。
   - 内容区按 `表名 + 对象标识` 聚合展示全部运行态字段键值对。
2. **全部接口视图（仅 `switch` 与 `router`）**：
   - 工具栏提供`接口查询`、表头`筛选`、分页器（默认 `20 条/页`）及`全部运行态`返回按钮，展示所有已关联接口的启用状态、协商速率、交换机四率（仅 `switch`）及收发字节/丢包/错包统计。

### 5.2 策略配置新增/编辑抽屉（`[data-config-drawer]`）
- 右侧滑出抽屉支持隧道配置与策略配置的新增和编辑，保存前执行严格字段校验：
  - 隧道ID（1–4位字母/数字/`_`/`-`）、策略编号（非负整数）、端口策略标识（2位字母或数字）、同范围唯一性校验。
  - IPv4 格式与起止大小比较、端口（1–65535）及起止比较、超时（10–600秒）、重试次数（2–15）、MTU（100–1500）、抗重播窗口（8–255）、硬生存周期（200–4294967295）、填充字节（1–2位十六进制）、重协商时间（1–24小时）及包数阈值（10000–1000000000）。
  - 隧道抽屉中点击`选择证书`在状态区提示“暂不可用”。

---

## 6. 数据模型、过期机制与边缘状态

- **33 张 M1 运行态模型**：覆盖资产（104）、硬件（2/4/5/8/10/12/13/19）、系统（21/22/24/26/28/29/30/31/32）、网络（39/40/41/42/49/112/113/118）、应用（50/51/55/56/57/64/65/66/71–75/77/80–82/84/89/92/94/95/97–100）及关联（143/144/145/150）；自动过滤主键/上下文冗余字段。
- **严格值校验与自动过期降级**：
  - 数值、布尔、枚举、带时区 ISO 时间字符串均需通过 `validValue` 校验，不通过或缺失统一显示`未取得`；在 `record.unsupported` 中显示`不支持`；活动会话/进程 `END_TIME === null` 显示`尚未退出`。
  - 系统根据各指标 `expiresAt` 注册定时刷新（+20ms），到期后自动将指标降级为`历史值 · 采集时间`（`.is-history`）；同一对象行或接口行所有指标均为相同时间的历史值时合并为单条时间提示。
- **多归属歧义过滤**：对隧道（表72）、用户（表89）、VRRP（表49），若同一 `objectId` 关联多个不同父对象且自身未指定 `parentId`，则过滤以防串数据。
- **空状态**：各列表与详情视图在无匹配数据时均保留完整表头并展示明确空状态提示。

---

## 7. 当前实现边界与待接入项

- **冗余监测页签**：`redundancy` 页签在页面框架中已预留容器，当前尚未实现数据模型与界面渲染逻辑。
- **策略配置证书选择**：隧道配置抽屉中的`选择证书`操作当前提示“暂不可用”。
- **静态资源阈值**：CPU、内存、磁盘使用率等数值当前仅做格式化与进度条展示，未配置独立的百分比阈值告警规则（异常状态以设备上报的 `ASSET_STATUS`、`RUNNING_STATUS` 及 `APP_ERR` 为准）。
