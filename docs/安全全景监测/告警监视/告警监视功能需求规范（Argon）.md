# 告警监视功能需求规范（Argon）

> **来源标签**：`Argon`  
> **更新日期**：2026-11-20  
> **适用模块**：安全全景监测 / 告警监视  
> **关联源码**：
> - 页面与交互：[alarm-monitoring.html](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/alarm-monitoring/alarm-monitoring.html)、[alarm-monitoring.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/pages/security-overview/alarm-monitoring/alarm-monitoring.js)
> - 共享告警组件与汇总：[alarm-ui.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/alarm-ui.js)、[province-alerts-demo.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/province-alerts-demo.js)、[table-column-controls.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/table-column-controls.js)、[table-filter-popover.js](file:///Users/huangshuo/WebstormProjects/Prototype_Communication%20Network%20Security%20Management%20Platform/shared/table-filter-popover.js)

---

## 1. 功能定位与业务范围

- **全省统一告警中心**：页面（`data-page-id="security-overview.alarm-monitoring"`）通过 `PlatformProvinceAlarms.list()` 汇聚全省所有站点的五类安全告警（`网络架构安全`、`基线安全`、`运行安全`、`运维管理安全`、`网络攻击`）以及骨干双平面拓扑业务告警（`network-backbone-topology-business-v1`），实现去重观测、统一确认、处置闭环与原因归类。
- **实时自动刷新与深链定位**：
  - 页面每 `1000ms` 轮询一次并监听 `platform-alarms-changed` 与窗口 `focus` 事件，通过行内容签名比对避免无变更重绘。
  - 支持通过 URL 参数 `?alarmId=<id>` 或自定义事件 `platform-open-alarm` 自动清空筛选、定位到目标告警所在页码、滚动高亮并打开详情弹窗，同时清理 URL 中的 `alarmId` 参数。

---

## 2. 页面结构与页内交互约束

1. **全省告警概览区（`section.alarm-overview[data-alarm-overview]`）**：4 列并排展示 4 张交互式汇总图表卡片（告警统计、级别分布、类型占比、区域分布 TOP5）。
2. **告警列表卡片（`section.alarm-list-card`）**：
   - **统一工具栏（`.unified-alarm-toolbar`）**：左侧为批量操作区（`批量确认`、`批量处置`、`已选择 N 条告警`）；右侧为状态与操作区（`最近发现 <time>`、`刷新`、`重置`、`筛选`）。
   - **已选条件栏（`[data-alarm-conditions]`）**：存在激活筛选条件时显示可点击 `×` 移除的条件芯片。
   - **横向滚动表格容器（`[data-alarm-scroll]`）**：承载 16 列固定宽表，容器内横向滚动，不撑大画布。
   - **分页栏（`nav[data-alarm-pagination]`）**：常驻显示，即使空态或异常态亦保留结构。
3. **居中告警详情弹窗（`[data-alarm-drawer]`）**：点击行内`查看详情`打开模态弹窗；所有二次操作（确认、处置、原因保存、分析区展开）均在弹窗内部原位完成，严禁弹窗叠弹窗。

---

## 3. 概览统计与图表联动逻辑

4 张图表卡片中的所有数据项均为可点击按钮（`[data-alarm-chart-filter]`），点击后联动设置表格对应列的单值筛选条件并重置到第 1 页（再次点击已激活项则清除该列筛选；计数为 0 且未激活的项置灰禁用）：

| 图表卡片 | 图形类型 | 统计维度与映射列 | 展示指标与底部摘要 |
| :--- | :--- | :--- | :--- |
| **告警统计** | 环形图 + 图例 | 按`处置状态`（第 14 列）统计：`未确认`（橙）、`处置中`（蓝）、`处置完成`（绿） | 中心显示总告警数（0 条显示`暂无告警`）；图例显示数量与占比；底部显示`未完成 X 条`与`完成率 Y%` |
| **级别分布** | 纵向柱状图 | 按`告警等级`（第 7 列）统计：`紧急`（红）、`重要`（橙）、`一般`（蓝）、`告知`（绿） | 柱高按组内最大值等比缩放；底部显示`紧急未确认 X 条`、`紧急处置中 Y 条` |
| **类型占比** | 横向条形图 | 按`告警类型`（第 5 列）统计五类安全告警 | 展示各类别告警数量及占全省总数百分比 |
| **区域分布 TOP5** | 堆叠横向条形图 | 按`区域`（第 12 列）分组，按总数降序（同数按名称 `zh-CN` 升序）取前 5 | 展示排名 1–5、红色`紧急`段与蓝色`其他`段、总数及`紧急 N`；无数据提示`暂无区域告警` |

---

## 4. 列表、筛选、排序与分页规范

### 4.1 固定 16 列定义（遵循 `PlatformAlarmUI.colgroupMarkup`）
严禁删列、改名、合并或调整顺序：

| 列序 | 列名 | 宽度 | 映射字段 | 表头筛选类型 | 排序支持 |
| :---: | :--- | :---: | :--- | :--- | :---: |
| 1 | 选择框 | 44px | 行复选框（表头全选当前页，支持半选态） | 无 | 否 |
| 2 | `序号` | 60px | `(page - 1) * pageSize + index + 1` | 无 | 否 |
| 3 | `开始时间` | 210px | `occurredAt` | 日期范围（`date`） | 是 |
| 4 | `最新时间` | 210px | `lastOccurredAt` | 日期范围（`date`） | 是（**默认降序**） |
| 5 | `告警名称` | 200px | `title` | 枚举多选（`enum`） | 否 |
| 6 | `告警类型` | 180px | `categoryLabel` | 枚举多选（`enum`） | 否 |
| 7 | `描述` | 300px | `description` | 文本搜索（`text`） | 否 |
| 8 | `告警等级` | 170px | `severity` | 枚举多选（`enum`） | 是（`紧急:4>重要:3>一般:2>告知:1`） |
| 9 | `发起资产` | 170px | `initiatingAsset \|\| sourceAsset`（显示 IP/名称或`未取得`） | 文本搜索（`text`，匹配名称/ID/IP） | 否 |
| 10 | `受影响资产` | 170px | `affectedAsset \|\| asset`（显示 IP/名称或`未取得`） | 文本搜索（`text`，匹配名称/ID/IP） | 否 |
| 11 | `上报设备` | 170px | `reportingDevice` | 枚举多选（`enum`） | 否 |
| 12 | `采集设备` | 170px | `collectingDevice` | 枚举多选（`enum`） | 否 |
| 13 | `区域` | 160px | `siteLabel` | 枚举多选（`enum`） | 否 |
| 14 | `安全区` | 170px | `securityZone` | 枚举多选（`enum`） | 否 |
| 15 | `处置状态` | 170px | `status` | 枚举多选（`enum`） | 否 |
| 16 | `操作` | 150px | 行内图标按钮（确认 / 处置 / 查看详情） | 无 | 否 |

### 4.2 筛选浮层、排序与分页规则
- **表头与工具栏筛选**：
  - 使用原生 Popover API（`TableFilterPopover`）在视口边界内定位弹出（最大宽 300px、高 340px）。
  - 枚举筛选基于全量告警动态生成选项并支持选项内关键词搜索；日期筛选校验 `from <= to`（含起止日全天）；支持`清除此列`、`重置全部`与`应用`。
  - 工具栏`筛选`按钮打开 13 个可筛选字段的选择菜单，选中字段后下钻至该列筛选编辑器（带 `‹` 返回）。
- **排序**：仅`开始时间`、`最新时间`、`告警等级`支持排序；缺失值（`null`、`''`、`未取得`、`—`）始终置后，同值保持原始顺序。
- **分页**：默认 `20 条/页`（可选 `20 / 50 / 100`），按“总共 N 条数据 → ‹ → 当前页 → › → 条数/页 → 跳至页码 → 页”排布；任何筛选、排序或重置操作均清空已勾选行并回到第 1 页。

---

## 5. 核心业务流程与详情弹窗交互

### 5.1 行内操作与批量操作
- **单行操作**：
  - `告警确认`：仅`未确认`状态可用，弹窗确认后流转为`处置中`。
  - `告警处置`：仅`处置中`状态可用（`未确认`时提示“请先确认告警”），弹窗选择`继续处理`（`处置中`）或`处置完成`并填写必填`处置说明`。
  - `查看告警详情`：全状态可用，在 `[data-alarm-drawer]` 中打开详情弹窗。
- **批量操作**：
  - `批量确认`：已选行中至少存在 1 条`未确认`告警时启用，仅对其中`未确认`告警批量确认。
  - `批量处置`：已选行非空且**全部**为`处置中`状态时启用，统一提交处置状态与说明。

### 5.2 告警详情弹窗内部结构（无嵌套弹窗）
- **顶部信息栏**：所属区域与来源功能、`告警编号 <id>`、以及`推送开关`（禁用状态，标注`暂不可用`）。
- **上部概览四分区**：
  1. **告警概况**：类型徽章、等级标签、状态标签、标题、描述、开始时间、最新时间。
  2. **告警原因**：绑定表 B.27 原因字典下拉与可展开`备注`（最长 1000 字符），点击`保存原因`独立持久化，不覆盖处置状态。
  3. **相关资产**：去重列出`发起资产`、`受影响资产`、`边界观测点`及`关联资产`。
  4. **处置流程**：3 步进度条（`未确认` → `处置中` → `处置完成`）；`未确认`提供原位`确认告警`按钮，`处置中`点击`告警处置`在当前卡片内展开行内处置表单，`处置完成`显示绿色`流程已完成`标签。
- **下部双栏分析区**：
  - **主分析区**：`资产分析`（展示空间行为聚合模板与分析空态提示“无告警分析数据”）与`告警行为`（“暂无关联行为记录”），支持`还原分析视图`与`展开/还原分析区域`（`Escape` 收起）。
  - **右侧辅助区**：`事件时序`（按开始、最新、确认、处置、原因更新及操作历史按时间序排列）与`处置建议和手段`（展示 `suggestion` 与 `disposition` 记录）。

---

## 6. 数据模型、持久化与边缘状态

- **状态持久化**：操作记录与原因归类持久化至 `localStorage`（`communication-security-alarm-actions-v1`）；首次发现时间、最新时间及出现次数持久化至 `communication-security-alarm-observations-v1`，并通过 `storage` 与 `platform-alarms-changed` 事件跨页面实时同步。
- **缺失字段与不推测原则**：缺失字段统一显示`未取得`（且不参与顶部`最近发现`时间计算），严禁由其他字段推测填补`发起资产`、`受影响资产`、`上报设备`、`采集设备`、`安全区`；缺失 `reasonCode` 默认回落至 `1999`（`其他`）。
- **空态与加载异常**：
  - 筛选无匹配时保留完整 16 列表头，表体提示“当前筛选条件下没有告警。”，全选框禁用，分页显示`总共 0 条数据`。
  - 数据加载异常时概览区显示`告警汇总暂不可用`与`重试`按钮，表格提示“告警数据暂不可用，请重试。”，分页控件禁用，`最近发现`显示`未取得`。
  - 通过 `?alarmId=` 请求的告警不存在时，弹出`告警提示`（“该告警暂不可用，请在告警列表中查询。”）。

---

## 7. 当前实现边界与待接入项

- **告警推送开关**：详情弹窗顶部的告警推送开关当前处于禁用状态并明确标注“暂不可用”，待后续对接外部推送通道。
- **深层行为聚合分析**：详情底部的`资产分析`与`告警行为`区当前展示标准聚合模板与空态文案，待接入空间行为与告警规则引擎明细数据后填充。
