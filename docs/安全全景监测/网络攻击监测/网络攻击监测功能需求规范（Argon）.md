# 网络攻击监测功能需求规范（Argon）

> **来源标签**：`Argon`  
> **更新日期**：2026-11-20  
> **适用模块**：安全全景监测 / 网络攻击安全监视（导航显示名称：`网络攻击监测`）  
> **关联源码**：
> - 页面与交互：[network-attack-monitoring.html](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/network-attack/network-attack-monitoring.html)、[network-attack-monitoring.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/network-attack/network-attack-monitoring.js)
> - 共享数据与告警模型：[attack-events.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/attack-events.js)、[province-alerts-demo.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/province-alerts-demo.js)、[alarm-ui.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/alarm-ui.js)

---

自 2026-12-01 起，列表字段、筛选位置和分页以[告警规范](../../业务规范/告警规范.md)及[网络攻击监测页需求规范](网络攻击监测页需求规范.md)为准。下文的 7 列列表和顶部筛选条为 2026-11-20 版本记录。

## 1. 功能定位与业务范围

- **当前区域视角**：页面（`data-page-id="security-overview.network-attack"`）按所选区域（站点）展示网络攻击监测事件。右上角提供`当前区域`下拉选择器（`[data-site-select]`），初始化优先读取 URL 参数 `?site=`，缺省回落至首个站点；切换区域时同步更新导航中指向本页的 `?site=` 参数并重新加载事件。
- **告警口径严格过滤**：页面调用 `PlatformProvinceAlarms.list({ siteId: currentSite.id, categoryCode: "network_attack" })` 仅读取`网络攻击`类告警（例如 `PlatformAttackEvents` 中归属 `maintenance` 运维管理类的 `OPS-OFF-HOURS` 事件不会混入本页），并与平台统一告警的 `status`、`reasonCode`、`disposition` 状态保持双向同步。

---

## 2. 页面结构与页内交互约束

### 2.1 主体结构
1. **页头与区域切换（`.monitor-heading`）**：标题`网络攻击监测` + 右侧`当前区域`选择框。
2. **KPI 汇总条（`[data-attack-kpis]`）**：4 张状态计数卡片。
3. **当前区域攻击事件卡片（`.attack-list-card`）**：
   - 卡片标题 + 筛选计数（`显示 X / Y 条`）。
   - 工具栏筛选条：事件名称搜索框、告警级别下拉、处置状态下拉、`重置`按钮。
   - 7 列表格容器 + 底部分页栏。

### 2.2 原地详情弹窗（`[data-attack-detail]`）
- 点击行操作`查看详情`通过 `PlatformContentLayers.open(...)` 打开居中宽弹窗（`role="dialog"`，`aria-modal="true"`），支持背景遮罩关闭、`×` 按钮关闭、`Escape` 键关闭，关闭后恢复原触发行按钮焦点（若原按钮因刷新重建则回落至同事件 ID 按钮或搜索框）。
- **弹窗内流转原则**：告警确认与处置均通过 `PlatformAlarmUI.openConfirm` / `PlatformAlarmUI.openDisposition` 在当前弹窗内以 `openInline` 行内面板形式展开，不叠加第二层弹窗。

---

## 3. 概览统计逻辑

页面**不渲染独立统计图表**（仅在详情弹窗内提供攻击路径图），列表页顶部固定渲染 **4 张 KPI 计数卡片**（纯展示，无点击筛选）：

| 卡片标题 | 计算逻辑 | 辅助提示 | 样式状态 |
| :--- | :--- | :--- | :--- |
| **攻击事件** | `events.length`（当前区域网络攻击类告警总数） | `当前区域` | 默认 |
| **未确认** | `events.filter(item => item.status === "未确认").length` | `待人工核对` | `.is-warning` |
| **处置中** | `events.filter(item => item.status === "处置中").length` | `处置状态` | `.is-primary` |
| **处置完成** | `events.filter(item => item.status === "处置完成").length` | `处置状态` | 默认 |

---

## 4. 列表、筛选、排序与分页规范

### 4.1 攻击事件表（固定 7 列）
| 列序 | 列名 | 字段/展示 | 表头控件 |
| :---: | :--- | :--- | :--- |
| 1 | `序号` | 当前筛选排序后的 1-based 序号 | 无 |
| 2 | `事件名称` | `row.title` | 枚举多选筛选 |
| 3 | `关联资产` | `row.target.name` | 文本关键词筛选 |
| 4 | `级别` | `row.severity`（`.status-tag` 标签） | 枚举多选筛选 + 自定义排序（`紧急:4 > 重要:3 > 一般:2 > 告知:1`） |
| 5 | `最近发生时间` | `row.time` | 日期范围筛选 + 时间排序 |
| 6 | `处置状态` | `row.status`（`.status-tag` 标签） | 枚举多选筛选 |
| 7 | `操作` | `查看详情`按钮 | 无 |

### 4.2 排序、筛选与分页规则
- **默认顺序**：底层 `PlatformProvinceAlarms.list` 已按 `lastOccurredAt` 降序（同时间按 `id` 升序）输出；支持点击`级别`或`最近发生时间`表头切换升/降序。
- **工具栏与表头组合筛选**：工具栏`事件名称`（不区分大小写子串匹配）、`告警级别`、`处置状态`与表头 `TableColumnControls` 多选/日期/文本筛选共同生效，取交集；点击`重置`同时清空工具栏输入与表头筛选/排序。
- **分页**：调用 `PlatformContentLayers.paginate(table)`，默认 `20 条/页`（可选 `20 / 50 / 100`），按“总共 N 条数据 → ‹ → 当前页 → › → 条数/页 → 跳至页码 → 页”排布；筛选条件变更后重置回第 1 页。
- **空态**：无匹配事件时保留完整 7 列表头，表体提示“当前筛选条件下没有事件。可重置筛选查看全部事件。”，分页显示`总共 0 条数据`且跳页输入框禁用。

---

## 5. 核心业务流程与详情弹窗交互

### 5.1 详情弹窗上部概览区（4 张卡片）
1. **告警概况**：级别徽章 + `事件名称`、`最近发生`、`关联资产`、`处置状态`。
2. **告警原因**：复用 `PlatformAlarmUI.reasonMarkup`，支持从表 B.27 原因字典单选及展开填写`备注`（最长 1000 字符），点击`保存原因`独立持久化至 `localStorage`（`communication-security-alarm-actions-v1`）并触发 `platform-alarms-changed` 同步刷新。
3. **相关资产**：并列展示`边界节点`、`目标资产`、`行为来源`。
4. **处置流程**：3 阶段进度指示（`未确认` → `处置中` → `处置完成`）及行内操作按钮：
   - `未确认` → 点击`确认告警`，在行内面板确认后流转为`处置中`。
   - `处置中` → 点击`告警处置`，在行内面板选择`继续处理`（`处置中`）或`处置完成`，并填写必填的`处置说明`后提交。
   - `处置完成` → 显示绿色`流程已完成`标签。

### 5.2 详情弹窗下部双栏分析区
- **左侧事件分析（3 个页签）**：
  - `攻击拓扑`（默认选中）：展示静态 3 节点横向路径图（`行为来源` → `边界观测点` → `关联目标资产`），并附提示“关联路径用于辅助分析，链路和流量方向应结合日志核验。”。
  - `资产分析`：展示`目标资产`（名称、类型、所属区域）与`边界观测点`。
  - `告警行为`：展示`行为证据`、`判定边界`及静态`后续核验`建议。
- **右侧辅助栏（2 个页签，支持左右方向键切换）**：
  - `事件时序`（默认选中）：按时间序展示`记录异常行为`、`关联边界节点与目标资产`及`当前状态`。
  - `处置建议和手段`：展示事件的 `advice` 处置建议文本。

---

## 6. 数据模型、字典与边缘状态

- **站点事件生成逻辑**：`PlatformAttackEvents.createForSite(site)` 基于站点台账中的 `operations-firewall`（边界）与 `terminal-01`、`gateway-sdh-01`（目标资产）生成网络攻击事件（如`管理口短时多次登录失败`、`网关管理端口探测行为`）；若站点缺少对应目标或边界资产，则自动过滤不生成该事件。
- **字典映射**：
  - 告警级别：`紧急`（`.status-tag--danger`）、`重要`（`.status-tag--warning`）、`一般`（`.status-tag--info`）、`告知`（`.status-tag--success`）。
  - 处置状态：`未确认`（`.status-tag--warning`）、`处置中`（`.status-tag--info`，兼容规范化历史`处理中`）、`处置完成`（`.status-tag--success`）。
  - 原因字典（表 B.27）：`1001 渗透测试`、`1002 运维检修`、`1003 软硬件缺陷`、`1004 运维操作不规范`、`1005 系统加固不到位或配置不当`、`1006 安防策略配置不当`、`1007 设备异常`、`1008 网络攻击`、`1999 其他`（缺省回退值）。
- **跨页同步**：监听 `platform-alarms-changed` 及 `storage` 事件，当在`告警监视`或画像中修改同一告警的状态或原因时，本页 KPI、列表及已打开的详情弹窗实时同步更新。

---

## 7. 当前实现边界与待接入项

- **攻击阻断与自动溯源**：当前页面仅提供人工告警确认、原因归类与处置闭环流转，未接入一键阻断（下发防火墙/纵密拦截策略）或自动化攻击溯源联动操作。
- **动态行为分析数据**：详情中的`攻击拓扑`与`告警行为`当前展示关联路径与证据摘要，深层流量抓包与行为聚合分析需结合外部日志平台核验。
