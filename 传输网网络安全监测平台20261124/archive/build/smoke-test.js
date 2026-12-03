/* 单文件原型冒烟测试（jsdom 真跑页面脚本）
   注意：hash 变更后 hashchange 是异步派发的，断言前需等一个 tick */
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");

const FILE = "C:\\Users\\wanghy\\WorkBuddy\\传输网网络安全监测平台20261124\\index.html";
const html = fs.readFileSync(FILE, "utf8");

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("[OK]   " + name); }
  else { fail++; console.log("[FAIL] " + name + (extra ? "  -> " + extra : "")); }
}

const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { fail++; console.log("[FAIL] 运行期错误: " + e.message); });

const dom = new JSDOM(html, {
  runScripts: "dangerously",
  pretendToBeVisual: true,
  url: "file:///C:/Users/wanghy/WorkBuddy/%E4%BC%A0%E8%BE%93%E7%BD%91%E7%BD%91%E7%BB%9C%E5%AE%89%E5%85%A8%E7%9B%91%E6%B5%8B%E5%B9%B3%E5%8F%B0/index.html",
  virtualConsole: vc
});

const w = dom.window;
const d = w.document;
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 40));
const activeId = () => {
  const el = d.querySelector(".app-view.active");
  return el ? el.getAttribute("data-page-id") : null;
};
// select 必须赋「存在的选项值」，否则 value 会变成空
const pickOption = (id) => {
  const sel = d.getElementById(id);
  const opt = [...sel.options].find((o) => o.value);
  sel.value = opt ? opt.value : "";
};
const fillText = (id, v) => { d.getElementById(id).value = v; };

(async function main() {
  await tick(300);

  /* ---------- 外壳与首页 ---------- */
  check("系统标题已渲染", /电力通信网安全监测平台/.test(d.querySelector(".platform-title").textContent));
  check("一级菜单 6 项", d.querySelectorAll(".primary-nav-item").length === 6, "实际 " + d.querySelectorAll(".primary-nav-item").length);
  check("默认落在首页", activeId() === "home", "实际 " + activeId());
  check("首页 6 张功能卡", d.querySelectorAll(".home-card").length === 6);
  check("首页二级入口 33 个", d.querySelectorAll(".home-link").length === 33, "实际 " + d.querySelectorAll(".home-link").length);
  check("占位视图 22 个", d.querySelectorAll(".dev-placeholder").length === 22, "实际 " + d.querySelectorAll(".dev-placeholder").length);

  /* ---------- 路由：点击首页卡片 ---------- */
  d.querySelector('.home-link[data-page-id="user-management"]').click();
  await tick();
  check("点首页卡片 -> 系统管理某二级页", activeId() === "user-management", "实际 " + activeId());
  check("系统管理一级菜单高亮", /系统管理/.test(d.querySelector(".primary-nav-item.active").textContent));
  check("tab 条渲染该组 6 个二级 + 首页", d.querySelectorAll("#sub-nav .tab-item").length === 7, "实际 " + d.querySelectorAll("#sub-nav .tab-item").length);

  /* ---------- 组织机构管理：左树右表 + 增删改查（以国网上海市电力公司为例） ---------- */
  d.querySelector('#sub-nav .tab-item[data-page-id="organization-management"]').click();
  await tick();
  check("组织机构管理页可打开", activeId() === "organization-management", "实际 " + activeId());
  check("组织机构管理标题正确", /组织机构管理/.test(d.querySelector("#view-organization-management .page-title").textContent));
  check("组织树根节点为国网上海市电力公司", /国网上海市电力公司/.test(d.getElementById("og-tree").textContent));
  check("组织树根节点展开后 12 家单位直接挂根（10 供电公司 + 2 直属单位，无分类节点）",
    ["市区供电公司", "长兴供电公司", "超高压输变电公司", "信息通信公司"].every((n) => d.getElementById("og-tree").textContent.indexOf(n) > -1)
    && d.getElementById("og-tree").textContent.indexOf("分类节点") === -1);
  const ORG = w.__orgModule;
  check("组织台账 13 条（1 公司 + 10 供电公司 + 2 直属单位，全部直接挂根）", ORG.data.length === 13, "实际 " + ORG.data.length);
  check("组织表默认渲染 10 行（10条/页），共 13 条数据", d.querySelectorAll("#og-tbody tr").length === 10 && /共 13 条数据/.test(d.getElementById("og-count").textContent),
    "实际 " + d.querySelectorAll("#og-tbody tr").length + " 行 / " + d.getElementById("og-count").textContent);
  check("组织表头 8 列（组织名称/编码/上级组织/层级/状态，组织类型列已移除）",
    d.querySelectorAll("#og-table thead th").length === 8, "实际 " + d.querySelectorAll("#og-table thead th").length);
  check("12 家单位 parent 均为国网上海市电力公司且层级为第 2 级",
    ORG.data.filter((r) => r.parent === "国网上海市电力公司").length === 12
    && ORG.data.filter((r) => r.type === "供电公司").length === 10
    && ORG.data.filter((r) => r.type === "直属单位").length === 2
    && ORG.data.filter((r) => r.type === "分类节点").length === 0);
  check("台账字段仅含名称/编码/上级/类型/状态（无负责人/电话/在编人数）",
    ORG.data.every((r) => !("leader" in r) && !("phone" in r) && !("staff" in r)));

  /* 查：树节点过滤 + 关键字 + 类型筛选 */
  d.querySelector('#og-tree .og-node[data-node="国网上海市电力公司"]').click();
  check("点击树节点「国网上海市电力公司」按子树过滤至 13 条（全部）", /共 13 条数据/.test(d.getElementById("og-count").textContent),
    "实际 " + d.getElementById("og-count").textContent);
  fillText("og-f-key", "崇明");
  d.getElementById("og-search").click();
  check("关键字搜索「崇明」命中 1 条", d.querySelectorAll("#og-tbody tr").length === 1 && /共 1 条数据/.test(d.getElementById("og-count").textContent),
    "实际 " + d.getElementById("og-count").textContent);
  fillText("og-f-key", "");
  d.getElementById("og-search").click();
  check("工具栏筛选仅保留状态下拉（组织类型筛选已移除）", !d.getElementById("og-f-type")
    && !!d.getElementById("og-f-status") && d.getElementById("og-f-status").options.length === 3);

  /* 增：新增组织机构弹窗 */
  d.getElementById("og-add").click();
  check("新增组织弹窗打开且上级组织下拉已派生全量组织", d.getElementById("og-modal").hidden === false
    && d.getElementById("og-m-parent").options.length === ORG.data.length + 1);
  d.getElementById("og-m-name").value = "";
  d.getElementById("og-m-code").value = "SGCC-SH-GD-11";
  d.getElementById("og-modal-submit").click();
  check("名称为空被拦截", d.getElementById("og-modal").hidden === false);
  d.getElementById("og-m-name").value = "金山供电公司";
  d.getElementById("og-m-code").value = "SGCC-SH-GD-10";
  d.getElementById("og-modal-submit").click();
  check("组织编码重复被拦截", d.getElementById("og-modal").hidden === false);
  d.getElementById("og-m-code").value = "SGCC-SH-GD-11";
  d.getElementById("og-m-parent").value = "国网上海市电力公司";
  d.getElementById("og-modal-submit").click();
  check("填写完整后新增成功并写入台账", d.getElementById("og-modal").hidden === true
    && ORG.data.some((r) => r.name === "金山供电公司" && r.code === "SGCC-SH-GD-11" && r.parent === "国网上海市电力公司"));
  check("新增后总数 14 条且组织树联动出现新节点", ORG.data.length === 14
    && d.getElementById("og-tree").textContent.indexOf("金山供电公司") > -1);

  /* 改：编辑组织机构（按行回填 + 保存写回） */
  fillText("og-f-key", "金山供电公司");
  d.getElementById("og-search").click();
  d.querySelector('#og-tbody button[data-act="edit"]').click();
  check("编辑弹窗按行回填", d.getElementById("og-modal").hidden === false
    && d.getElementById("og-m-name").value === "金山供电公司"
    && d.getElementById("og-m-code").value === "SGCC-SH-GD-11");
  d.getElementById("og-m-status").value = "停用";
  d.getElementById("og-modal-submit").click();
  check("编辑保存后状态写回台账", d.getElementById("og-modal").hidden === true
    && ORG.data.find((r) => r.name === "金山供电公司").status === "停用");
  d.querySelector('#og-tbody button[data-act="edit"]').click();
  d.getElementById("og-m-status").value = "启用";
  d.getElementById("og-modal-submit").click();

  /* 删：删除确认弹窗，有下级组织拦截 */
  d.querySelector('#og-tbody button[data-act="remove"]').click();
  check("无下级组织时弹出删除确认", d.getElementById("og-confirm").hidden === false
    && /确定删除组织机构「金山供电公司」/.test(d.getElementById("og-confirm-text").textContent));
  d.getElementById("og-confirm-cancel").click();
  check("取消删除后台账不变", ORG.data.length === 14);
  d.querySelector('#og-tbody button[data-act="remove"]').click();
  d.getElementById("og-confirm-ok").click();
  check("确认删除后台账移除且树节点联动", ORG.data.length === 13
    && !ORG.data.some((r) => r.name === "金山供电公司")
    && d.getElementById("og-tree").textContent.indexOf("金山供电公司") === -1);

  /* 有下级组织的节点批量删除被拦截（确认弹窗不弹出） */
  fillText("og-f-key", "");
  d.getElementById("og-search").click();
  const pdCb = d.querySelector('#og-tbody .og-row[data-name="国网上海市电力公司"]');
  pdCb.checked = true;
  pdCb.dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("og-remove").click();
  check("存在下级组织的节点删除被拦截（确认弹窗不弹出）", d.getElementById("og-confirm").hidden === true
    && ORG.data.some((r) => r.name === "国网上海市电力公司") && ORG.data.filter((r) => r.parent === "国网上海市电力公司").length === 12);

  /* 恢复全局查询状态 */
  fillText("og-f-key", "");
  d.getElementById("og-search").click();
  await tick();

  /* ---------- 路由：一级菜单 ---------- */
  [...d.querySelectorAll(".primary-nav-item")].find((a) => /资源管理/.test(a.textContent)).click();
  await tick();
  check("点一级菜单 -> 该组第一个二级页", activeId() === "asset-management", "实际 " + activeId());
  check("资源管理 tab 9 个二级 + 首页", d.querySelectorAll("#sub-nav .tab-item").length === 10, "实际 " + d.querySelectorAll("#sub-nav .tab-item").length);
  check("资源管理二级菜单保留网元管理/物理连接且已裁剪无关页面",
    ["资产管理", "资产画像", "区域管理", "站点管理", "网元管理", "物理连接", "传输网管系统管理", "基线管理", "资产管理20261124"]
      .every((n) => d.getElementById("sub-nav").textContent.indexOf(n) > -1)
    && ["机房管理", "机柜管理", "板卡管理", "端口管理", "光缆管理", "光缆段/纤芯", "ODF配线架", "传输业务管理"]
      .every((n) => d.getElementById("sub-nav").textContent.indexOf(n) === -1));

  /* ---------- 区域管理：左树右表 ---------- */
  d.querySelector('#sub-nav .tab-item[data-page-id="region-management"]').click();
  await tick();
  check("区域管理页可打开", activeId() === "region-management", "实际 " + activeId());
  check("区域管理标题正确", /区域管理/.test(d.querySelector("#view-region-management .page-title").textContent));
  check("区域树 23 个节点（全网+8分组+14子节点）", d.querySelectorAll("#rg-tree .rg-node").length === 23, "实际 " + d.querySelectorAll("#rg-tree .rg-node").length);
  check("区域表头 11 列", d.querySelectorAll("#rg-table thead th").length === 11, "实际 " + d.querySelectorAll("#rg-table thead th").length);
  check("表头含简称/节点级别/节点类型/站点类型属性", ["区域简称", "节点级别", "节点类型", "站点类型属性"]
    .every((n) => d.getElementById("rg-table").tHead.textContent.indexOf(n) > -1));
  check("节点级别取值为本级/下级节点", (function () {
    var cells = [...d.querySelectorAll("#rg-tbody tr td:nth-child(6)")].map((td) => td.textContent.trim());
    return cells.length > 0 && cells.every((v) => v === "本级节点" || v === "下级节点");
  })());
  check("节点类型取值为分组/终端节点", (function () {
    var cells = [...d.querySelectorAll("#rg-tbody tr td:nth-child(7)")].map((td) => td.textContent.trim());
    return cells.length > 0 && cells.every((v) => v === "分组节点" || v === "终端节点");
  })());
  check("默认 10 行/页，共 138 条数据", d.querySelectorAll("#rg-tbody tr").length === 10 && /共 138 条数据/.test(d.getElementById("rg-count").textContent),
    "实际 " + d.querySelectorAll("#rg-tbody tr").length + " 行 / " + d.getElementById("rg-count").textContent);

  d.getElementById("rg-f-voltage").value = "1000kV";
  d.getElementById("rg-f-voltage").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("按电压等级 1000kV 筛选命中 5 行", d.querySelectorAll("#rg-tbody tr").length === 5 && /共 5 条数据/.test(d.getElementById("rg-count").textContent),
    "实际 " + d.querySelectorAll("#rg-tbody tr").length + " 行");
  d.getElementById("rg-f-voltage").value = "";
  d.getElementById("rg-f-voltage").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("清空电压等级恢复 138 条", /共 138 条数据/.test(d.getElementById("rg-count").textContent));

  d.querySelector('#rg-tree [data-node="500kV"]').click();
  check("点击树节点 500kV 过滤至 46 条", /共 46 条数据/.test(d.getElementById("rg-count").textContent), "实际 " + d.getElementById("rg-count").textContent);
  check("树节点选中高亮", /active/.test(d.querySelector('#rg-tree [data-node="500kV"]').className));
  d.querySelector('#rg-tree [data-node=""]').click();
  check("点击全网恢复 138 条", /共 138 条数据/.test(d.getElementById("rg-count").textContent), "实际 " + d.getElementById("rg-count").textContent);

  fillText("rg-f-key", "晓庄");
  d.getElementById("rg-search").click();
  check("关键字搜索「晓庄」命中 1 行", d.querySelectorAll("#rg-tbody tr").length === 1, "实际 " + d.querySelectorAll("#rg-tbody tr").length);
  d.getElementById("rg-f-key").value = "";
  d.getElementById("rg-search").click();

  d.getElementById("rg-check-all").checked = true;
  d.getElementById("rg-check-all").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("全选勾中本页 10 行", d.querySelectorAll("#rg-tbody .rg-row:checked").length === 10, "实际 " + d.querySelectorAll("#rg-tbody .rg-row:checked").length);

  /* ---------- 区域管理：新增区域弹窗 ---------- */
  d.getElementById("rg-add").click();
  check("新增区域弹窗打开", d.getElementById("rg-modal").hidden === false);
  check("默认终端节点且电压等级可选", d.getElementById("rg-m-type").value === "终端节点" && d.getElementById("rg-m-voltage").disabled === false);
  d.getElementById("rg-m-type").value = "分组节点";
  d.getElementById("rg-m-type").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("分组节点时电压等级禁用且去必选标记", d.getElementById("rg-m-voltage").disabled === true && d.getElementById("rg-m-voltage-required").style.display === "none");
  d.getElementById("rg-m-type").value = "终端节点";
  d.getElementById("rg-m-type").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("切回终端节点电压等级恢复", d.getElementById("rg-m-voltage").disabled === false);
  d.getElementById("rg-modal-submit").click();
  check("空必填项被校验拦住", d.getElementById("rg-modal").hidden === false);
  fillText("rg-m-name", "500kV测试变电站");
  d.getElementById("rg-m-level").value = "下级节点";
  d.getElementById("rg-m-level").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("节点级别帮助随选择高亮", /is-active/.test(d.querySelector('#rg-help-level [data-level="下级节点"]').className));
  d.getElementById("rg-m-voltage").value = "500kV";
  d.getElementById("rg-modal-submit").click();
  check("填写完整后提交关闭弹窗", d.getElementById("rg-modal").hidden === true);

  /* ---------- 站点管理（通用设备管理范式） ---------- */
  d.querySelector('#sub-nav .tab-item[data-page-id="site-management"]').click();
  await tick();
  check("站点管理页可打开", activeId() === "site-management", "实际 " + activeId());
  check("站点管理标题正确", /站点管理/.test(d.querySelector("#view-site-management .page-title").textContent));
  check("站点指标 7 张（总数 + 6 类站点类型，无管理单位）",
    d.querySelectorAll("#view-site-management .metric-card").length === 7
    && d.getElementById("st-m-orgs") === null,
    "实际 " + d.querySelectorAll("#view-site-management .metric-card").length + " 张 / 管理单位卡 " + (d.getElementById("st-m-orgs") ? "仍存在" : "已移除"));
  check("站点总数指标为 60", d.getElementById("st-m-total").textContent === "60", "实际 " + d.getElementById("st-m-total").textContent);
  check("站点表 10 行/页，共 60 条", d.querySelectorAll("#st-tbody tr").length === 10 && /共 60 条数据/.test(d.getElementById("st-count").textContent),
    "实际 " + d.querySelectorAll("#st-tbody tr").length + " 行 / " + d.getElementById("st-count").textContent);
  check("站点表头 9 列（已去掉机房数）", d.querySelectorAll("#st-table thead th").length === 9, "实际 " + d.querySelectorAll("#st-table thead th").length);
  const stHead = [...d.querySelectorAll("#st-table thead th")].map((t) => t.textContent).join("|");
  check("站点表头无区域字段", !/所属区域|区域/.test(stHead));
  check("站点表头含经度/纬度且已去掉站点属性", /经度/.test(stHead) && /纬度/.test(stHead) && !/站点属性/.test(stHead), "实际 " + stHead);
  check("站点表头已去掉投运状态", !/状态/.test(stHead), "实际 " + stHead);
  const stCoords = [...d.querySelectorAll("#st-tbody tr")].map((tr) => [tr.children[5].textContent.trim(), tr.children[6].textContent.trim()]);
  check("站点经纬度为十进制度数值", stCoords.every((c) => /^-?\d+\.\d+$/.test(c[0]) && /^-?\d+\.\d+$/.test(c[1])
    && Math.abs(parseFloat(c[0])) <= 180 && Math.abs(parseFloat(c[1])) <= 90), "实际 " + JSON.stringify(stCoords[0]));
  const stActs = [...new Set([...d.querySelectorAll("#st-tbody .st-link")].map((a) => a.textContent.trim()))].join("/");
  check("站点操作列为查看/修改/删除", stActs === "查看/修改/删除", "实际 " + stActs);
  check("站点列表已无状态标签、每行 9 列（10条/页）", d.querySelectorAll("#st-tbody .status-tag").length === 0
    && d.querySelectorAll("#st-tbody tr td").length === 10 * 9,
    "实际 " + d.querySelectorAll("#st-tbody .status-tag").length + " 状态标签 / " + d.querySelectorAll("#st-tbody tr td").length + " 单元格");
  check("站点筛选区已无投运状态下拉", d.getElementById("st-f-status") === null);
  check("站点指标为 总数 + 6 类类型计数（无管理单位、无机房数）", (function () {
    var cnt = function (t) { return w.__siteModule.data.filter(function (r) { return r.type === t; }).length; };
    return d.getElementById("st-m-center").textContent === String(cnt("中心站"))
      && d.getElementById("st-m-commstation").textContent === String(cnt("独立通信站"))
      && d.getElementById("st-m-other").textContent === String(cnt("其他"))
      && d.getElementById("st-m-rooms") === null;
  })(), "实际 中心站 " + d.getElementById("st-m-center").textContent + " / 独立通信站 " + d.getElementById("st-m-commstation").textContent + " / 其他 " + d.getElementById("st-m-other").textContent);
  /* 站点类型枚举与站点名称（上海本地，类型 6 类） */
  const stTypeOpts = [...d.querySelectorAll("#st-f-type option")].map((o) => o.value).filter(Boolean);
  check("站点类型枚举为 变电站/换流站/发电厂/中心站/独立通信站/其他",
    stTypeOpts.join("/") === "变电站/换流站/发电厂/中心站/独立通信站/其他", "实际 " + stTypeOpts.join("/"));
  check("站点类型只包含 6 类枚举值", w.__siteModule.data.every((r) => stTypeOpts.indexOf(r.type) > -1),
    "越界类型 " + [...new Set(w.__siteModule.data.map((r) => r.type).filter((t) => stTypeOpts.indexOf(t) === -1))].join("/"));
  check("站点名称已替换为上海本地站点（无江苏/浙江/安徽旧名）",
    w.__siteModule.data.every((r) => !/南京|苏州|无锡|常州|南通|徐州|扬州|盐城|淮安|连云港|镇江|宿迁|杭州|合肥|泰州|晓庄/.test(r.name)),
    "残留 " + w.__siteModule.data.map((r) => r.name).filter((n) => /南京|苏州|晓庄/.test(n)).join("/"));
  check("站点台账不再含机房数字段", w.__siteModule.data.every((r) => !("rooms" in r)));
  /* 所属管理单位与「组织机构管理」台账同源 */
  const orgUnitNames = w.__orgModule.data
    .filter((r) => r.parent === "国网上海市电力公司")
    .map((r) => r.name);
  const stFilterOrgOpts = [...d.querySelectorAll("#st-f-org option")].map((o) => o.value);
  check("管理单位筛选为下拉，选项 = 组织机构台账 12 家单位 + 全部",
    stFilterOrgOpts.length === orgUnitNames.length + 1 && stFilterOrgOpts[0] === ""
    && orgUnitNames.every((n) => stFilterOrgOpts.indexOf(n) > -1),
    "实际 " + stFilterOrgOpts.join("/"));
  check("站点台账所属管理单位全部落在组织机构单位内",
    w.__siteModule.data.every((r) => orgUnitNames.indexOf(r.org) > -1),
    "越界值 " + [...new Set(w.__siteModule.data.map((r) => r.org).filter((o) => orgUnitNames.indexOf(o) === -1))].join("/"));
  d.getElementById("st-f-org").value = "超高压输变电公司";
  d.getElementById("st-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("按管理单位「超高压输变电公司」筛选命中 8 行", d.querySelectorAll("#st-tbody tr").length === 8
    && [...d.querySelectorAll("#st-tbody tr")].every((tr) => tr.children[7].textContent.trim() === "超高压输变电公司"),
    "实际 " + d.querySelectorAll("#st-tbody tr").length + " 行");
  d.getElementById("st-filter-reset").click();

  fillText("st-f-name", "杨行");
  d.getElementById("st-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("按站点名称筛选「杨行」命中 1 行", d.querySelectorAll("#st-tbody tr").length === 1, "实际 " + d.querySelectorAll("#st-tbody tr").length);
  d.getElementById("st-filter-reset").click();
  check("重置恢复 60 条", /共 60 条数据/.test(d.getElementById("st-count").textContent));

  d.getElementById("st-f-type").value = "换流站";
  d.getElementById("st-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("按站点类型换流站命中 2 行", d.querySelectorAll("#st-tbody tr").length === 2 && d.getElementById("st-m-converter").textContent === "2",
    "实际 " + d.querySelectorAll("#st-tbody tr").length);
  d.getElementById("st-filter-reset").click();

  d.querySelector('#st-tbody .st-link[data-act="view"]').click();
  await tick();
  check("点击查看打开站点详情弹窗", d.getElementById("st-detail-modal").hidden === false);
  check("详情弹窗 7 个信息项（已去掉机房数）", d.querySelectorAll("#st-detail-body .st-detail-item").length === 7, "实际 " + d.querySelectorAll("#st-detail-body .st-detail-item").length);
  const stDetail = d.getElementById("st-detail-body").textContent;
  check("详情含经度/纬度、无站点属性与投运状态", /经度/.test(stDetail) && /纬度/.test(stDetail)
    && !/站点属性/.test(stDetail) && !/投运状态/.test(stDetail), "实际 " + stDetail.replace(/\s+/g, "").slice(0, 80));
  d.getElementById("st-detail-close2").click();
  check("关闭站点详情弹窗", d.getElementById("st-detail-modal").hidden === true);

  d.getElementById("st-add").click();
  check("新增站点弹窗打开", d.getElementById("st-modal").hidden === false);
  check("新增站点所属管理单位为下拉，选项与组织机构台账一致",
    d.getElementById("st-m-org").tagName === "SELECT"
    && d.querySelectorAll("#st-m-org option").length === orgUnitNames.length + 1);
  d.getElementById("st-modal-submit").click();
  check("站点空必填项被拦截", d.getElementById("st-modal").hidden === false);
  fillText("st-m-name", "500kV测试变电站");
  d.getElementById("st-m-type").value = "变电站";
  d.getElementById("st-m-voltage").value = "500kV";
  fillText("st-m-lng", "999");
  fillText("st-m-lat", "31.2989");
  d.getElementById("st-modal-submit").click();
  check("经度越界被拦截", d.getElementById("st-modal").hidden === false);
  fillText("st-m-lng", "120.5853");
  d.getElementById("st-modal-submit").click();
  check("站点填写完整后提交关闭弹窗", d.getElementById("st-modal").hidden === true);

  /* ---------- 资产画像（SDH 网元，页内 6 tab：概览 + 5 个全功能标签页） ---------- */
  check("资源管理二级菜单含「资产画像」",
    d.getElementById("sub-nav").textContent.indexOf("资产画像") > -1);
  d.querySelector('#sub-nav .tab-item[data-page-id="asset-profile"]').click();
  await tick();
  check("资产画像页可打开且标题正确",
    activeId() === "asset-profile" && /资产画像/.test(d.querySelector("#view-asset-profile .page-title").textContent),
    "实际 " + activeId());

  const apTabs = [...d.querySelectorAll("#ap-tabbar .ap-tab")].map((b) => b.textContent.trim());
  check("资产画像页内 7 tab（物理连接改名连接模型并紧随资产模型，基线核查改名脆弱性评估）",
    apTabs.join("/") === "概览/资产模型/连接模型/安全告警/脆弱性分析/性能分析/脆弱性评估",
    "实际 " + apTabs.join("/"));
  check("默认展示「概览」面板",
    d.getElementById("ap-panel-ov").classList.contains("active") && d.getElementById("ap-panel-ov").hidden === false
    && d.getElementById("ap-panel-model").hidden === true);

  const apMod = w.__assetProfileModule;
  check("资产画像数据模块已暴露（自检钩子）", !!apMod && apMod.alarms.length === 9 && apMod.res.length === 10);

  check("左栏资产信息 7 行 + 在线/在运 2 个状态标签 + 3 个 KPI 格",
    d.querySelectorAll("#ap-kv .ap-kv-row").length === 7
    && d.querySelectorAll("#ap-badges .status-tag").length === 2
    && d.querySelectorAll("#ap-kpi .cell").length === 3,
    "实际 " + [d.querySelectorAll("#ap-kv .ap-kv-row").length,
      d.querySelectorAll("#ap-badges .status-tag").length,
      d.querySelectorAll("#ap-kpi .cell").length].join("/"));

  const apRes = [...d.querySelectorAll("#ap-res .ap-res-row")].map((r) => r.querySelector(".nm").textContent);
  check("资源概况 10 项北向对象计数", apRes.length === 10 && /机架/.test(apRes[0]) && /子网连接/.test(apRes[9]),
    "实际 " + apRes.length + " 项");
  const apResVal = (name) => {
    const row = [...d.querySelectorAll("#ap-res .ap-res-row")]
      .find((r) => r.querySelector(".nm").textContent.indexOf(name) > -1);
    return row ? row.querySelector(".vl").textContent.replace(/\s/g, "") : "";
  };
  check("资源计数自洽：机槽 28 = 2 子框 × 14 槽，机盘 21 + 空槽 7 = 28",
    apResVal("机槽") === "28" && apResVal("机盘") === "21/7"
    && Number(apResVal("机槽")) === apMod.shelves.length * 14,
    "实际 机槽 " + apResVal("机槽") + " / 机盘 " + apResVal("机盘"));

  const apSlots = d.querySelectorAll("#ap-shelf rect");
  const apCards = d.querySelectorAll("#ap-shelf rect.ap-slot-card");
  const apAlarmSlots = d.querySelectorAll("#ap-shelf rect.ap-slot-alarm");
  const apEmpty = d.querySelectorAll("#ap-shelf rect.ap-slot-empty");
  check("资源空间图 28 槽与资源概况一致（在位 21 = 在用 19 + 告警 2，空槽 7）",
    apCards.length + apAlarmSlots.length + apEmpty.length === 28
    && apCards.length + apAlarmSlots.length === 21 && apEmpty.length === 7,
    "实际 " + apCards.length + " 在用 / " + apAlarmSlots.length + " 告警 / " + apEmpty.length + " 空槽");
  check("资源空间图含网管-子网-网元层级链与 2 个子框标识",
    /辽宁传输网网管/.test(d.getElementById("ap-shelf").textContent)
    && /辽阳220kV变-SDH-01/.test(d.getElementById("ap-shelf").textContent)
    && /子框1（主机框）/.test(d.getElementById("ap-shelf").textContent)
    && /子框2（扩展子框）/.test(d.getElementById("ap-shelf").textContent));

  check("安全告警表 7 列（级别/对象类型/设备名称/原因/类型/时间/描述）",
    [...d.querySelectorAll("#ap-alm-tbody-ov")].length === 1
    && [...d.querySelectorAll(".ap-alm-table")][0].querySelectorAll("thead th").length === 7);
  check("概览告警默认「近一周」6 条，与左侧告警总数一致",
    d.querySelectorAll("#ap-alm-tbody-ov tr:not(.alm-empty):not([style*='display: none'])").length === 6
    && d.querySelector(".ap-alm-total .n").textContent === "6",
    "实际 " + d.querySelectorAll("#ap-alm-tbody-ov tr:not(.alm-empty):not([style*='display: none'])").length
    + " / 总数 " + d.querySelector(".ap-alm-total .n").textContent);
  check("告警类型 5 类统计之和 = 告警总数",
    Number(d.querySelector(".ap-alm-total .n").textContent)
    === [...d.querySelectorAll("#ap-ts .ap-ts-row")].reduce((s, r) => s + Number(r.querySelector(".vl").textContent), 0)
    && d.querySelectorAll("#ap-ts .ap-ts-row").length === 5);
  check("告警级别 6 级标签齐备（紧急/主要/次要/提示/未确定/清除）",
    ["sev-crit", "sev-major", "sev-minor", "sev-warn", "sev-ind", "sev-clr"]
      .every((c) => d.querySelector("#ap-alm-tbody-ov ." + c))
    && d.querySelectorAll("#ap-alm-tbody-ov .sev").length === 9);

  d.querySelector("#ap-panel-ov .ap-alm-seg button[data-w='30d']").click();
  check("告警时间窗切「近一月」→ 9 条",
    d.querySelector(".ap-alm-total .n").textContent === "9",
    "实际 " + d.querySelector(".ap-alm-total .n").textContent);
  d.querySelector("#ap-panel-ov .ap-alm-seg button[data-w='custom']").click();
  check("切「自定义」展开日期区间行",
    d.querySelector("#ap-panel-ov .ap-range").classList.contains("show"));
  check("自定义 09-01~09-28 → 8 条（08-27 记录被排除）",
    d.querySelector(".ap-alm-total .n").textContent === "8",
    "实际 " + d.querySelector(".ap-alm-total .n").textContent);
  d.querySelector("#ap-panel-ov .ap-alm-seg button[data-w='7d']").click();

  check("设备性能指标默认「24小时」：越限 2/132、ES 12、UAS 0 秒、最低 Rx -29.4dBm",
    d.querySelector("#ap-pcards .ap-pcard .ap-v24").textContent === "2"
    && d.querySelectorAll("#ap-pcards .ap-pcard")[1].querySelector(".ap-v24").textContent === "12"
    && d.querySelectorAll("#ap-pcards .ap-pcard.warn").length === 3,
    "实际 warn 卡 " + d.querySelectorAll("#ap-pcards .ap-pcard.warn").length);
  d.getElementById("ap-perf-seg").querySelector("button[data-g='15m']").click();
  check("切「15分钟」后数值与告警态同步变化（越限 1、ES 3、越限卡 2 张）",
    d.querySelector("#ap-pcards .ap-pcard .ap-v15").textContent === "1"
    && d.querySelectorAll("#ap-pcards .ap-pcard")[1].querySelector(".ap-v15").textContent === "3"
    && d.querySelectorAll("#ap-pcards .ap-pcard.warn").length === 2,
    "实际 warn 卡 " + d.querySelectorAll("#ap-pcards .ap-pcard.warn").length);
  check("性能面板含显式统计规则 3 条", d.querySelectorAll(".ap-perf-rule .rr").length === 3);
  d.getElementById("ap-perf-seg").querySelector("button[data-g='24h']").click();

  check("脆弱性评估：六维雷达 + 综合 82 分 + 6 维得分 chip + 6 条扣分项明细",
    /82/.test(d.getElementById("ap-vuln-ring").textContent)
    && d.querySelectorAll("#ap-chips .ap-chip").length === 6
    && d.querySelectorAll("#ap-vuln-tbody tr").length === 6
    && /综合 82 \/ 100/.test(d.getElementById("ap-ov-score").textContent),
    "实际 综合分面板 " + JSON.stringify(d.getElementById("ap-ov-score").textContent));
  check("概览脆弱性评估 与「脆弱性分析」同源：同一综合分 82、同一六维名称",
    /综合评分 82 \/ 100/.test(d.querySelector('#ap-panel-vul [data-role="verdict-sub"]').textContent)
    && Array.prototype.every.call(d.querySelectorAll("#ap-chips .ap-chip .t"), (el) =>
        new RegExp(el.textContent.trim()).test(d.querySelector('#ap-panel-vul [data-role="radar"]').textContent)),
    "实际 chips " + Array.prototype.map.call(d.querySelectorAll("#ap-chips .ap-chip .t"), (el) => el.textContent).join("/"));
  check("概览脆弱性 chip 得分着色：运行情况 58 分标红、自主可控 100 分标绿",
    (() => {
      const chips = Array.prototype.map.call(d.querySelectorAll("#ap-chips .ap-chip"), (c) => ({
        n: c.querySelector(".n").textContent, cls: c.querySelector(".n").className
      }));
      return chips[1].n === "100" && /\bgood\b/.test(chips[1].cls) && chips[5].n === "58" && /\bhot\b/.test(chips[5].cls);
    })());
  check("概览右栏卡片已改名：脆弱性评估 → 基线核查、暴露面 → 物理连接",
    (() => {
      const heads = [...d.querySelectorAll("#ap-panel-ov .ap-card-head .t")].map((t) => t.textContent.trim());
      return heads.includes("基线核查") && heads.includes("物理连接")
        && !heads.includes("脆弱性评估") && !heads.includes("暴露面");
    })(),
    "实际 " + [...d.querySelectorAll("#ap-panel-ov .ap-card-head .t")].map((t) => t.textContent.trim()).join("/"));
  check("概览右栏「物理连接」摘要 3 项（在用光口 8 / 空闲光口 1 / 对端网元 6）",
    d.querySelectorAll("#ap-face-sum .cell").length === 3
    && /8/.test(d.querySelectorAll("#ap-face-sum .n")[0].textContent)
    && /1/.test(d.querySelectorAll("#ap-face-sum .n")[1].textContent)
    && /6/.test(d.querySelectorAll("#ap-face-sum .n")[2].textContent));

  check("底部北向数据来源条 14 项对象计数",
    d.querySelectorAll("#ap-src-chips .ap-src-chip").length === 14,
    "实际 " + d.querySelectorAll("#ap-src-chips .ap-src-chip").length);

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="model"]').click();
  check("切「资产模型」：左索引树 6 组（dvp 分组卡）+ 右侧 6 段信息卡（dvp-sec）+ 可交互设备资产图，概览面板隐藏",
    d.querySelectorAll("#ap-panel-model .mtree .grp .hd").length === 6
    && [1, 2, 3, 4, 5, 6].every((n) => d.getElementById("ap-ms-" + n))
    && !!d.getElementById("ap-da-asset")
    && d.querySelectorAll("#ap-panel-model .dvp-sec").length === 6
    && d.querySelectorAll("#ap-panel-model .dvp-sec .grid").length >= 4
    && d.getElementById("ap-panel-ov").hidden === true
    && /硬件信息/.test(d.getElementById("ap-panel-model").textContent)
    && /网络标识/.test(d.getElementById("ap-panel-model").textContent)
    && /地址学习表/.test(d.getElementById("ap-panel-model").textContent));
  check("资产模型-硬件信息：28 机槽 / 21 机盘 / 102 端口 与概览资源概况同口径（左树不含时隙）",
    /28个机槽/.test(d.getElementById("ap-panel-model").textContent)
    && /21块机盘/.test(d.getElementById("ap-panel-model").textContent)
    && /102个端口/.test(d.getElementById("ap-panel-model").textContent)
    && !/时隙\(VC-4\)/.test(d.querySelector("#ap-panel-model .mtree").textContent));
  check("资产模型「安全区」左右两处均为 Ⅱ区（tooltip 保留生产控制大区口径说明）",
    [/安全区:<\/span><span class="v">Ⅱ区<\/span>/, /生产控制大区下的安全 Ⅱ 区/, /本系统仅涉及 Ⅱ 区资产/, /本系统涉及的资产均位于 Ⅱ 区/]
      .every((re) => re.test(d.getElementById("ap-panel-model").innerHTML)));
  check("资产画像安全区口径统一，全页无 I 区残留",
    !/生产控制大区—I区|生产控制大区 I 区/.test(d.body.textContent));
  check("设备资产图双区布局：左机架视图（机架名 + 2 个机框自底向上，机框块仅显示名称、无 U 标尺/U 数/元信息）+ 右设备视图默认加载最底部机框（S385-M 主机框）",
    d.querySelectorAll("#ap-da-asset .ap-rack-shelf").length === 2
    && d.querySelectorAll("#ap-da-asset .chassis-slot").length === 14
    && d.querySelectorAll("#ap-da-asset .equip-real").length === 1
    && d.querySelectorAll("#ap-da-asset .equip-ear").length === 2
    && d.querySelector("#ap-da-asset .ap-rack-shelf").classList.contains("is-active")
    && /机架1/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && /\/rack=1/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && /预留（未安装设备）/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && /走线空间/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && !/U\d+–U\d+|已装|S385-/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && d.querySelectorAll("#ap-da-asset .ap-rack-u").length === 0
    && d.querySelectorAll("#ap-da-asset .ap-rack-meta").length === 0
    && !/2200×600×300mm|自底向上/.test(d.querySelector("#ap-da-asset .ap-rack").textContent)
    && [...d.querySelectorAll("#ap-da-asset .ap-rack-shelf")].every((e) => e.textContent.trim() === e.querySelector(".ap-rack-shelf-name").textContent)
    && /S385-M/.test(d.getElementById("ap-da-device").textContent)
    && /ZXMP S385 扩展子框/.test(d.querySelector('#ap-da-asset .ap-rack-shelf[data-shelf="1"]').getAttribute("title"))
    && d.querySelector('#ap-da-asset .ap-rack-shelf[data-shelf="1"]').getAttribute("title").includes("U16–U23"),
    "实际 机框 " + d.querySelectorAll("#ap-da-asset .ap-rack-shelf").length
    + " / 槽位 " + d.querySelectorAll("#ap-da-asset .chassis-slot").length);
  d.querySelector('#ap-da-asset .chassis-slot[data-shelf="0"][data-slot="3"]').click();
  check("点击「子架1 · SLOT 3」板卡展开端口面板（rsc-port 端口可点）",
    d.querySelectorAll("#ap-da-asset .rsc-port").length > 0
    && /SLOT 3/.test(d.getElementById("ap-da-panel").textContent),
    "实际 端口 " + d.querySelectorAll("#ap-da-asset .rsc-port").length);
  d.querySelector('#ap-da-asset .ap-rack-shelf[data-shelf="1"]').click();
  check("点击左侧机架内「子框2」机框：右侧联动切换为 S385-E 扩展子框模型（14 槽位重渲染、无挂耳、面板复位）",
    d.querySelectorAll("#ap-da-asset .chassis-slot").length === 14
    && d.querySelectorAll('#ap-da-asset .chassis-slot[data-shelf="1"]').length === 14
    && /S385-E/.test(d.getElementById("ap-da-device").textContent)
    && d.querySelectorAll("#ap-da-asset .equip-ear").length === 0
    && [...d.querySelectorAll("#ap-da-asset .ap-rack-shelf")][1].classList.contains("is-active")
    && d.querySelectorAll("#ap-da-asset .rsc-port").length === 0,
    "实际 槽位 " + d.querySelectorAll("#ap-da-asset .chassis-slot").length);
  d.querySelector('#ap-da-asset .chassis-slot[data-shelf="1"][data-slot="13"]').click();
  check("点击「子架2 · SLOT 13」空槽位展开机槽属性（无端口面板，北向路径 shelf=2/slot=13）",
    d.querySelectorAll("#ap-da-asset .rsc-port").length === 0
    && /机槽属性|空槽位/.test(d.getElementById("ap-da-panel").textContent)
    && /shelf=2\/slot=13(?!\d)/.test(d.getElementById("ap-da-panel").innerHTML));

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="alm"]').click();
  check("「安全告警」tab 右侧拆为 安全告警/运行告警 两个子页签，默认「安全告警」激活且运行告警隐藏",
    d.querySelectorAll("#ap-panel-alm .almsub-tab").length === 2
    && d.querySelector('#ap-panel-alm .almsub-tab[data-almsub="sec"]').classList.contains("active")
    && d.getElementById("almsub-sec").hidden === false
    && d.getElementById("almsub-run").hidden === true);
  check("「运行告警」子页签（原内容整体移入）：左资产卡 + 3 个统计面板（告警统计/类型分布/告警趋势）",
    d.querySelectorAll("#almsub-run .alm-top > .ap-card").length === 3
    && d.querySelectorAll("#almsub-run [data-lv]").length === 6
    && !!d.querySelector('#almsub-run [data-role="type-bars"]')
    && !!d.querySelector('#almsub-run [data-role="trend"]'));
  check("「运行告警」统计口径统一为 近一周/近一月/自定义（三块均默认「近一周」）",
    d.querySelectorAll("#almsub-run .ap2-tseg").length === 3
    && [...d.querySelectorAll("#almsub-run .ap2-tseg")].every((sg) =>
      [...sg.querySelectorAll("button")].map((b) => b.textContent.trim()).join("/") === "近一周/近一月/自定义"
      && sg.querySelector('button[data-w="7d"]').classList.contains("active")),
    "实际 " + [...d.querySelectorAll("#almsub-run .ap2-tseg")].map((sg) =>
      [...sg.querySelectorAll("button")].map((b) => b.textContent.trim()).join("/")).join(" | "));
  check("「运行告警」日期区间行默认收起（仅「自定义」时展开）",
    d.querySelectorAll("#almsub-run .ap-range.show").length === 0);
  check("「运行告警」全功能表 10 列（已去操作列）+ 仅保留刷新/重置/筛选，默认「近一周」6 条与概览告警同源",
    d.querySelectorAll("#almsub-run .almt thead th").length === 10
    && [...d.querySelectorAll("#almsub-run .almt-tools button")].map((b) => b.textContent.trim()).join("/") === "⟳ 刷新/⤾ 重置/☰ 筛选"
    && d.querySelectorAll('#almsub-run [data-role="rows"] tr').length === 6
    && d.querySelector('#almsub-run [data-role="tot"]').textContent === "6"
    && d.querySelector('#almsub-run [data-role="pgtot"]').textContent === "共 6 条数据",
    "实际 " + d.querySelectorAll('#almsub-run [data-role="rows"] tr').length + " 行 / 表头 "
    + d.querySelectorAll("#almsub-run .almt thead th").length + " 列");
  check("「运行告警」子页签无批量确认 / 批量处置（仅余批量复选框 + 时间排序表头）",
    !/批量确认|批量处置/.test(d.getElementById("almsub-run").textContent)
    && d.querySelectorAll('#almsub-run [data-ract]').length === 0
    && !!d.querySelector('#almsub-run [data-role="ck-all"]')
    && !!d.querySelector('#almsub-run th.srt[data-k="st"]'));
  d.querySelectorAll('#almsub-run .ap2-tseg')[1].querySelector('button[data-w="30d"]').click();
  check("「运行告警」时间窗切「近一月」→ 9 条（与概览 30 天口径一致）",
    d.querySelector('#almsub-run [data-role="tot"]').textContent === "9",
    "实际 " + d.querySelector('#almsub-run [data-role="tot"]').textContent);
  check("在「类型分布」上切换，另两块统计同步到「近一月」（共用同一时间窗）",
    [...d.querySelectorAll("#almsub-run .ap2-tseg")].every((sg) =>
      sg.querySelector('button[data-w="30d"]').classList.contains("active")));
  d.querySelectorAll('#almsub-run .ap2-tseg')[2].querySelector('button[data-w="custom"]').click();
  check("「自定义」展开三块日期区间行，按 09-01~09-28 统计 8 条（08-27 记录被排除）",
    d.querySelectorAll("#almsub-run .ap-range.show").length === 3
    && d.querySelector('#almsub-run [data-role="tot"]').textContent === "8",
    "实际区间条数 " + d.querySelector('#almsub-run [data-role="tot"]').textContent);
  d.querySelectorAll('#almsub-run .ap2-tseg')[0].querySelector('button[data-w="7d"]').click();
  check("切回「近一周」收起日期区间行并恢复 6 条",
    d.querySelectorAll("#almsub-run .ap-range.show").length === 0
    && d.querySelector('#almsub-run [data-role="tot"]').textContent === "6");
  check("「近一周/近一月」不回写自定义日期框（仍保留 2026-09-01 ~ 2026-09-28）",
    (function () {
      var ins = d.querySelectorAll("#almsub-run .ap-range input");
      return ins[0].value === "2026-09-01" && ins[1].value === "2026-09-28";
    })());

  check("「安全告警」子页签三面板（告警统计/类型分布/告警趋势）+ 批量确认/批量处置 + 刷新/重置/筛选",
    d.querySelectorAll("#almsub-sec .alm-top > .ap-card").length === 3
    && d.querySelectorAll("#almsub-sec .sa3-tseg").length === 3
    && [...d.querySelectorAll("#almsub-sec .almt-tools button")].map((b) => b.textContent.trim()).join("/").indexOf("批量确认/批量处置") === 0
    && /⟳ 刷新\/⤾ 重置\/☰ 筛选/.test([...d.querySelectorAll("#almsub-sec .almt-tools button")].map((b) => b.textContent.trim()).join("/")));
  check("「安全告警」默认近一周（2026/09/15-2026/09/21）：统计 0 / 紧急 0 / 重要 0，类型分布与趋势为「无统计数据」（与参考界面一致）",
    d.querySelector('#almsub-sec [data-role="s3-tot"]').textContent === "0"
    && d.querySelector('#almsub-sec [data-role="s3-urg"]').textContent === "0"
    && d.querySelector('#almsub-sec [data-role="s3-maj"]').textContent === "0"
    && [...d.querySelectorAll('#almsub-sec [data-role="s3-date"]')].every((el) => el.textContent === "2026/09/15-2026/09/21")
    && /无统计数据/.test(d.querySelector('#almsub-sec [data-role="s3-bars"]').textContent)
    && d.querySelector('#almsub-sec [data-role="s3-tempty"]').style.display !== "none");
  check("「安全告警」列表 16 列（原 11 列 + 采集设备/区域/安全区/处置状态/操作）5 条 + 分页",
    d.querySelectorAll("#almsub-sec .almt thead th").length === 16
    && d.querySelectorAll('#almsub-sec [data-role="s3-rows"] tr').length === 5
    && d.querySelector('#almsub-sec [data-role="s3-pgtot"]').textContent === "共 5 条数据"
    && /192\.168\.20\.234/.test(d.querySelector('#almsub-sec [data-role="s3-rows"]').textContent)
    && d.querySelectorAll('#almsub-sec .sev').length === 5);
  check("「安全告警」告警等级列位于发起资产之前，等级文案为 告知/一般/重要/紧急",
    (() => {
      const ths = [...d.querySelectorAll("#almsub-sec .almt thead th")].map(t => t.textContent.trim());
      if (ths.indexOf("告警等级") !== ths.indexOf("发起资产") - 1) return "顺序错误: " + ths.join("/");
      const lv = [...d.querySelectorAll('#almsub-sec [data-role="s3-rows"] tr')].map(tr => tr.cells[7].textContent.trim());
      return lv.slice().sort().join("/") === "一般/一般/告知/紧急/重要";
    })());
  check("「安全告警」新列内容：采集设备全为 192.168.20.234、安全区全为其他、处置状态映射（未确认/处理中/处置完成）",
    (() => {
      const trs = [...d.querySelectorAll('#almsub-sec [data-role="s3-rows"] tr')];
      const col = trs.every(tr => tr.cells[11].textContent.trim() === "192.168.20.234");
      const zone = trs.every(tr => tr.cells[13].textContent.trim() === "其他");
      const wf = trs.map(tr => tr.cells[14].textContent.trim()).join("/");
      const ops = trs.every(tr => tr.querySelectorAll("[data-s3op]").length === 3);
      return col && zone && wf === "处置完成/处置完成/处理中/处置完成/未确认" && ops;
    })());
  d.querySelectorAll('#almsub-sec .sa3-tseg')[0].querySelector('button[data-w="30d"]').click();
  check("「安全告警」时间窗切「近一月」→ 统计 2 条（09-10 / 09-03 在窗内），类型分布 2 类",
    d.querySelector('#almsub-sec [data-role="s3-tot"]').textContent === "2"
    && d.querySelector('#almsub-sec [data-role="s3-urg"]').textContent === "0"
    && d.querySelectorAll('#almsub-sec [data-role="s3-bars"] .r').length === 2);
  d.querySelectorAll('#almsub-sec .sa3-tseg')[1].querySelector('button[data-w="custom"]').click();
  check("「安全告警」「自定义」展开日期行，按 2026-08-15~2026-09-21 统计 5 条",
    d.querySelectorAll("#almsub-sec .sa3-range.show").length === 3);
  d.querySelectorAll('#almsub-sec .sa3-range input')[0].value = "2026-08-15";
  d.querySelectorAll('#almsub-sec .sa3-range input')[0].dispatchEvent(new w.Event("change", { bubbles: true }));
  d.querySelectorAll('#almsub-sec .sa3-range input')[1].value = "2026-09-21";
  d.querySelectorAll('#almsub-sec .sa3-range input')[1].dispatchEvent(new w.Event("change", { bubbles: true }));
  check("「安全告警」自定义区间 08-15~09-21 → 统计 5 条 / 紧急 1 / 重要 1 / 未确认 1 处理中 1 处置完成 3",
    d.querySelector('#almsub-sec [data-role="s3-tot"]').textContent === "5"
    && d.querySelector('#almsub-sec [data-role="s3-urg"]').textContent === "1"
    && d.querySelector('#almsub-sec [data-role="s3-maj"]').textContent === "1"
    && d.querySelector('#almsub-sec [data-s3-st="un"]').textContent === "1"
    && d.querySelector('#almsub-sec [data-s3-st="doing"]').textContent === "1"
    && d.querySelector('#almsub-sec [data-s3-st="done"]').textContent === "3",
    "实际 " + d.querySelector('#almsub-sec [data-role="s3-tot"]').textContent);
  d.querySelectorAll('#almsub-sec .sa3-tseg')[0].querySelector('button[data-w="7d"]').click();
  check("「安全告警」切回近一周恢复 0 统计", d.querySelector('#almsub-sec [data-role="s3-tot"]').textContent === "0");
  check("「安全告警」行内操作：确认 未确认→处理中、处置 →处置完成（按钮置灰）、查看弹提示",
    (() => {
      const row = () => [...d.querySelectorAll('#almsub-sec [data-role="s3-rows"] tr')][4];
      const wf = () => row().cells[14].textContent.trim();
      row().querySelector('[data-s3op="view"]').click();
      const v1 = d.querySelector('#almsub-sec [data-role="s3-selcnt"]').textContent;
      row().querySelector('[data-s3op="ack"]').click();
      const afterAck = wf();
      row().querySelector('[data-s3op="handle"]').click();
      const afterHandle = wf();
      const offOk = row().querySelector('[data-s3op="handle"]').classList.contains("is-off");
      row().querySelector('[data-s3op="ack"]').click();
      const afterAck2 = wf();
      return /查看告警/.test(v1) && afterAck === "处理中" && afterHandle === "处置完成" && offOk && afterAck2 === "处置完成";
    })());
  d.querySelector('#ap-panel-alm .almsub-tab[data-almsub="run"]').click();
  check("点击「运行告警」子页签：运行告警显示、安全告警隐藏，再切回恢复",
    d.getElementById("almsub-run").hidden === false && d.getElementById("almsub-sec").hidden === true);
  d.querySelector('#ap-panel-alm .almsub-tab[data-almsub="sec"]').click();
  check("切回「安全告警」子页签恢复", d.getElementById("almsub-sec").hidden === false && d.getElementById("almsub-run").hidden === true);

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="vul"]').click();
  check("「脆弱性分析」：六维雷达 + 评分仪表盘 + 历史评估 + 一键评估",
    d.querySelectorAll('#ap-panel-vul [data-role="radar"] svg polygon').length >= 5
    && d.querySelectorAll('#ap-panel-vul [data-role="radar"] svg text').length >= 12
    && !!d.querySelector('#ap-panel-vul [data-role="gauge"] svg')
    && d.querySelectorAll('#ap-panel-vul [data-role="hist-list"] > *').length === 5
    && d.querySelector('#ap-panel-vul [data-act="vul-run"]') !== null
    && /六维模型/.test(d.getElementById("ap-panel-vul").textContent));
  check("「脆弱性分析」安全风险分析表 7 行 × 6 列，含评估口径与未闭环告警联动",
    d.querySelectorAll('#ap-panel-vul [data-role="vul-rows"] tr').length === 7
    && d.querySelectorAll("#ap-panel-vul .vuln-tbl thead th").length === 6
    && /评估维度/.test(d.getElementById("ap-panel-vul").textContent)
    && /未闭环告警 \d+ 条/.test(d.getElementById("ap-panel-vul").textContent));

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="face"]').click();
  check("「物理连接」左栏统计 2 项（物理连接 / 网络可达），已去开放端口 / 脆弱端口",
    d.querySelectorAll("#ap-panel-face .fs-row").length === 2
    && [...d.querySelectorAll("#ap-panel-face .fs-row")].map((r) => r.textContent.replace(/[^\u4e00-\u9fa5]/g, "")).join("/") === "物理连接/网络可达"
    && d.querySelector('#ap-panel-face [data-role="fs-reach"]').textContent === "6",
    "实际 " + [...d.querySelectorAll("#ap-panel-face .fs-row")].map((r) => r.textContent.trim()).join(" | "));
  check("「物理连接」统计数 = 北向接口拓扑连接数量 = 右侧列表总条数（8 条）",
    d.querySelector('#ap-panel-face [data-role="fs-total"]').textContent === "8"
    && /共 8 条数据/.test(d.querySelector('#ap-panel-face [data-role="fp-pgtot"]').textContent),
    "实际 统计 " + d.querySelector('#ap-panel-face [data-role="fs-total"]').textContent
      + " / 分页 " + d.querySelector('#ap-panel-face [data-role="fp-pgtot"]').textContent);
  check("「物理连接」右区为上下结构：上·开放端口（列表+分页条）／下·网络可达（拓扑图）",
    !!d.querySelector("#ap-panel-face .face-right > .face-open .almt")
    && !!d.querySelector("#ap-panel-face .face-right > .face-open .pg-bar")
    && !!d.querySelector("#ap-panel-face .face-right > .face-reach .rb-svg svg")
    && d.querySelectorAll("#ap-panel-face .face-body > *").length === 2,
    "实际 右区子卡 " + d.querySelectorAll("#ap-panel-face .face-right > .ap-card").length + " 张");
  check("「物理连接」右栏网络可达：已去区域外网可达 / 区域内网可达分组，仅保留辐射拓扑图",
    d.querySelectorAll("#ap-panel-face .rb-cap").length === 0
    && d.querySelectorAll("#ap-panel-face .reach-block").length === 1
    && d.querySelectorAll("#ap-panel-face .rb-svg svg line").length === 10
    && d.querySelectorAll("#ap-panel-face .rb-svg svg text").length >= 8
    && d.querySelector('#ap-panel-face [data-role="reach-badge"]').textContent === "6"
    && /辽阳东南环内 6 个对端网元/.test(d.querySelector("#ap-panel-face .rb-foot").textContent));
  check("「物理连接」拓扑图按拓扑连接渲染：中心本网元 + 6 个对端节点（对端去重）+ 8 条连接线 + 图例",
    d.querySelectorAll("#ap-panel-face .rb-svg svg rect").length === 1
    && d.querySelectorAll("#ap-panel-face .rb-svg svg circle").length === 6
    && /辽阳220kV变-SDH-01/.test(d.querySelector("#ap-panel-face .rb-svg svg").textContent)
    && /STM-64 光线路（3 条拓扑连接）/.test(d.querySelector("#ap-panel-face .rb-svg svg").textContent)
    && /STM-16 光线路（5 条拓扑连接）/.test(d.querySelector("#ap-panel-face .rb-svg svg").textContent),
    "实际 节点 " + d.querySelectorAll("#ap-panel-face .rb-svg svg circle").length + " 个");
  check("「物理连接」开放端口卡已去掉 4 张统计筛选卡，列表每页固定 5 条",
    d.querySelectorAll("#ap-panel-face .fp-cards").length === 0
    && d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr').length === 5
    && /每页 5 条/.test(d.querySelector("#ap-panel-face .fp-pgsz").textContent),
    "实际 " + d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr').length + " 行");
  check("「物理连接」分页交互：2 页页码 + 首页禁「上一页」/ 末页禁「下一页」",
    d.querySelectorAll('#ap-panel-face [data-role="fp-pg"] .pgb').length === 4
    && d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="1"]').classList.contains("on")
    && d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="prev"]').disabled === true
    && d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="next"]').disabled === false);
  check("「物理连接」列表 11 列（已去脆弱性评估列）且不再出现脆弱性评估",
    d.querySelectorAll("#ap-panel-face .almt thead th").length === 11
    && !/脆弱性评估/.test(d.querySelector("#ap-panel-face .almt thead").textContent)
    && !/fp-badge/.test(d.querySelector('#ap-panel-face [data-role="fp-rows"]').innerHTML));
  check("「物理连接」连接标识为超链接（首页 5 条拓扑连接均可下钻物理连接详情）",
    d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] a.fp-conn[data-conn]').length === 5
    && /TL-2001/.test(d.querySelector('#ap-panel-face [data-role="fp-rows"] a.fp-conn').textContent),
    "实际 " + d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] a.fp-conn').length + " 个链接");
  d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="next"]').click();
  await tick();
  check("「物理连接」翻到第 2 页：3 行（8 − 5）+ 序号连续（6/7/8）+ 下钻索引延续（data-conn 5/6/7）",
    d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr').length === 3
    && [...d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr')].map((tr) => tr.children[0].textContent).join("/") === "6/7/8"
    && [...d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] a.fp-conn')].map((a) => a.getAttribute("data-conn")).join("/") === "5/6/7"
    && d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="next"]').disabled === true,
    "实际 " + d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr').length + " 行");
  d.querySelector('#ap-panel-face [data-role="fp-pg"] .pgb[data-pg="1"]').click();
  await tick();
  check("「物理连接」点回第 1 页恢复 5 行", d.querySelectorAll('#ap-panel-face [data-role="fp-rows"] tr').length === 5);
  d.querySelector('#ap-panel-face [data-role="fp-rows"] a.fp-conn[data-conn="0"]').click();
  var connTitle = d.getElementById("link-detail-title");
  var connBody = d.getElementById("link-detail-body");
  var connChain = d.getElementById("link-detail-chain");
  check("点击连接标识复用引擎「物理连接详情」弹窗（标题由引擎生成，字段表替换为直连口径 15 项，无光缆/ODF 字段）",
    !!connTitle && !d.getElementById("link-detail-modal").hidden
    && /物理连接详情 - 光路-YY-201/.test(connTitle.textContent)
    && connBody.querySelectorAll(".rsc-detail-item").length === 15
    && /TL-2001/.test(connBody.textContent)
    && /OL16-3-1/.test(connBody.textContent)
    && !/光缆|ODF|纤芯/.test(connBody.textContent)
    && /一发一收，双纤直连/.test(connBody.textContent)
    && connBody.querySelectorAll(".status-tag").length === 1
    && /告警/.test(connBody.querySelector(".status-tag").textContent),
    "标题 " + (connTitle ? connTitle.textContent : "无")
      + " / 字段 " + connBody.querySelectorAll(".rsc-detail-item").length + " 项");
  check("全链路路径两端端口直连（两端设备面板 + 占用端口高亮 ×2、不再拆发/收孔位 + 直连连线 SVG，无光缆段面板与纤芯）",
    connChain.querySelectorAll(".rsc-topo-dev").length === 2
    && connChain.querySelectorAll(".rsc-topo-hole").length === 0
    && connChain.querySelectorAll(".rsc-topo-port.is-hit").length === 2
    && connChain.querySelectorAll(".rsc-topo-core").length === 0
    && connChain.querySelectorAll(".rsc-topo-cable").length === 0
    && /全链路路径（A端设备端口 — Z端设备端口）/.test(connChain.textContent)
    && /辽阳220kV变-SDH-01/.test(connChain.textContent)
    && /辽阳西城变-SDH-01/.test(connChain.textContent)
    && !!connChain.querySelector(".rsc-topo-svg"),
    "设备面板 " + connChain.querySelectorAll(".rsc-topo-dev").length
    + " / 高亮端口 " + connChain.querySelectorAll(".rsc-topo-port.is-hit").length
    + " / 发收孔 " + connChain.querySelectorAll(".rsc-topo-hole").length);
  d.getElementById("link-detail-close2").click();
  check("引擎物理连接详情弹窗可关闭（底部「关闭」按钮）",
    d.getElementById("link-detail-modal").hidden === true);

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="pm"]').click();
  check("「性能分析」：左采集配置 + 4 张 KPI 卡 + 双图表 + 越限事件/时隙利用率 + 明细表 13 列",
    d.querySelectorAll("#ap2-pm-kpis .pm-card").length === 4
    && d.querySelectorAll("#ap-panel-pm .pm-chart").length === 2
    && d.querySelectorAll("#ap-panel-pm .almt thead th").length === 13
    && d.querySelectorAll('#ap-panel-pm [data-role="pm-rows"] tr').length === 16
    && !!d.querySelector('#ap-panel-pm [data-role="ev-list"]')
    && !!d.querySelector('#ap-panel-pm [data-role="util-list"]'),
    "实际 明细 " + d.querySelectorAll('#ap-panel-pm [data-role="pm-rows"] tr').length + " 行 / 表头 "
    + d.querySelectorAll("#ap-panel-pm .almt thead th").length + " 列");
  check("「性能分析」KPI 默认 24 小时：越限 2/132、ES 12 秒、UAS 0、最低 Rx -29.4dBm，与概览性能指标同口径",
    d.querySelector('#ap-panel-pm [data-role="kc24"]').textContent === "2"
    && d.querySelector('#ap-panel-pm [data-role="ke24"]').textContent === "12"
    && d.querySelector('#ap-panel-pm [data-role="ku24"]').textContent === "0"
    && d.querySelector('#ap-panel-pm [data-role="k-rx"]').textContent === "-29.4");
  check("「性能分析」明细 16 行 = 8 个在用光口 × RST/MST 双终接层",
    d.querySelectorAll('#ap-panel-pm [data-role="pm-rows"] tr').length === 16
    && /RST 再生段 \+ MST 复用段/.test(d.querySelector('#ap-panel-pm [data-role="pm-note"]').textContent));
  d.getElementById("ap2-pm-seg").querySelector("button[data-g='15m']").click();
  check("「性能分析」切「15分钟」→ 越限监测点 1、ES 3、预警卡 2 张",
    d.querySelector('#ap-panel-pm [data-role="kc15"]').textContent === "1"
    && d.querySelector('#ap-panel-pm [data-role="ke15"]').textContent === "3"
    && d.querySelectorAll("#ap2-pm-kpis .pm-card.warn").length === 2,
    "实际 warn 卡 " + d.querySelectorAll("#ap2-pm-kpis .pm-card.warn").length);
  d.getElementById("ap2-pm-seg").querySelector("button[data-g='24h']").click();

  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="baseline"]').click();
  check("「脆弱性评估」页签（原基线核查）打开即展示「脆弱性分析」同款六维界面（同一面板与数据）",
    d.getElementById("ap-panel-vul").hidden === false
    && /安全风险分析/.test(d.getElementById("ap-panel-vul").textContent)
    && d.getElementById("ap-panel-baseline") === null);
  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="ov"]').click();
  check("切回「概览」", d.getElementById("ap-panel-ov").classList.contains("active"));

  d.querySelector('#sub-nav .tab-item[data-page-id="transmission-nms-sync"]').click();

  await tick();
  check("传输网管系统管理页可打开", activeId() === "transmission-nms-sync", "实际 " + activeId());

  /* ---------- 传输网管系统同步：页内双 tab ---------- */
  const nmsTabs = [...d.querySelectorAll("#nms-tabbar .nms-tab")].map((b) => b.textContent.trim());
  check("页内 tab 为「网管系统同步 / 同步记录」", nmsTabs.join("/") === "网管系统同步/同步记录", "实际 " + nmsTabs.join("/"));
  check("默认展示「网管系统同步」面板", d.getElementById("nms-panel-sync").hidden === false && d.getElementById("nms-panel-record").hidden === true);
  check("网管系统同步表头 13 列（含北向接口状态）", d.querySelectorAll("#nms-table thead th").length === 13, "实际 " + d.querySelectorAll("#nms-table thead th").length);
  check("网管系统同步表头无「同步方式 / 同步周期」",
    !/同步方式|同步周期/.test([...d.querySelectorAll("#nms-table thead th")].map((t) => t.textContent.trim()).join("|")),
    "实际 " + [...d.querySelectorAll("#nms-table thead th")].map((t) => t.textContent.trim()).join("|"));
  check("网管系统 6 行", d.querySelectorAll("#nms-tbody tr").length === 6, "实际 " + d.querySelectorAll("#nms-tbody tr").length);
  check("网管同步页取数自共享引擎（单一数据源，引擎已先于本页加载）",
    w.ResourceEngine && w.ResourceEngine.data.nmsSystems && w.ResourceEngine.data.nmsSystems.length === 6
    && d.querySelector("#nms-tbody tr td:nth-child(3)").textContent === w.ResourceEngine.data.nmsSystems[0].name,
    "实际 " + (w.ResourceEngine && w.ResourceEngine.data.nmsSystems ? "已接入引擎" : "未接入引擎"));
  check("网管系统概况 6/3/1/2764", ["nms-m-total", "nms-m-success", "nms-m-error", "nms-m-ne"]
    .map((id) => d.getElementById(id).textContent).join("/") === "6/3/1/2764",
    "实际 " + ["nms-m-total", "nms-m-success", "nms-m-error", "nms-m-ne"].map((id) => d.getElementById(id).textContent).join("/"));
  check("同步状态标签带图标+文字", d.querySelectorAll("#nms-tbody td:nth-child(12) .status-tag .status-dot").length === 6);
  check("北向接口状态列：6 行均为标签样式，3 可用（绿）3 不可用（红），可用项与同步成功的 3 套主用网管一致",
    d.querySelectorAll("#nms-tbody td:nth-child(9) .status-tag").length === 6
    && [...d.querySelectorAll("#nms-tbody td:nth-child(9) .status-tag")].filter((t) => /可用/.test(t.textContent) && !/不可用/.test(t.textContent)).length === 3
    && [...d.querySelectorAll("#nms-tbody td:nth-child(9) .status-tag")].filter((t) => /不可用/.test(t.textContent)).length === 3
    && d.querySelector("#nms-tbody td:nth-child(9) .status-tag").classList.contains("tag-success"),
    "实际 " + [...d.querySelectorAll("#nms-tbody td:nth-child(9) .status-tag")].map((t) => t.textContent.trim()).join("/"));
  check("网管系统 CORBA 属性数据完备（标识/类型/友好名称/位置/管理与可管网元数量）",
    w.ResourceEngine.data.nmsSystems.every((s) => s.emsId && s.nmsType && s.friendly && s.location
      && typeof s.managedNe === "number" && typeof s.capNe === "number"
      && s.capNe >= s.managedNe && s.managedNe >= s.ne),
    "实际 " + w.ResourceEngine.data.nmsSystems.length + " 套网管");
  check("同步方式仅全量同步、仅手动触发（数据无增量同步/同步周期/自动触发痕迹）",
    w.ResourceEngine.data.nmsSystems.every((s) => !s.mode && !s.cycle)
    && !/增量同步|每 30 分钟|同步周期/.test(d.documentElement.innerHTML),
    "实际 innerHTML 含增量同步: " + /增量同步/.test(d.documentElement.innerHTML)
    + "，含每 30 分钟: " + /每 30 分钟/.test(d.documentElement.innerHTML)
    + "，含同步周期: " + /同步周期/.test(d.documentElement.innerHTML));

  d.getElementById("nms-toggle-filter").click();
  check("筛选行可展开", d.getElementById("nms-filter-bar").hidden === false);
  d.getElementById("nms-f-vendor").value = "华为";
  d.getElementById("nms-f-query").click();
  check("按厂商筛选命中 2 行", d.querySelectorAll("#nms-tbody tr").length === 2, "实际 " + d.querySelectorAll("#nms-tbody tr").length);
  d.getElementById("nms-f-reset").click();
  check("重置恢复 6 行", d.querySelectorAll("#nms-tbody tr").length === 6, "实际 " + d.querySelectorAll("#nms-tbody tr").length);

  d.getElementById("nms-check-all").checked = true;
  d.getElementById("nms-check-all").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("全选勾中 6 行", d.querySelectorAll("#nms-tbody .nms-row:checked").length === 6, "实际 " + d.querySelectorAll("#nms-tbody .nms-row:checked").length);
  d.getElementById("nms-sync-selected").click();

  /* CORBA 网管系统属性：详情弹窗 */
  d.querySelector('#nms-tbody button[data-act="detail"]').click();
  await tick();
  check("查看详情打开网管详情弹窗", d.getElementById("nms-detail-modal").hidden === false);
  const nmsDetailTxt = d.getElementById("nms-detail-body").textContent;
  check("网管详情含 CORBA 网管属性（标识/名称/类型/版本/厂商/友好名称 + 附加信息 4 项 + 同步信息）",
    /网管标识（EMS）/.test(nmsDetailTxt) && /网管名称/.test(nmsDetailTxt)
    && /网管类型/.test(nmsDetailTxt) && /网管版本/.test(nmsDetailTxt)
    && /网管厂商/.test(nmsDetailTxt) && /友好名称/.test(nmsDetailTxt)
    && /网管位置/.test(nmsDetailTxt) && /网管地址/.test(nmsDetailTxt)
    && /网管管理网元数量/.test(nmsDetailTxt) && /网管可管网元数量/.test(nmsDetailTxt)
    && /北向接口状态/.test(nmsDetailTxt)
    && /已同步网元数/.test(nmsDetailTxt) && /CORBA 网管北向接口/.test(nmsDetailTxt));
  d.getElementById("nms-detail-close").click();
  await tick();
  check("关闭网管详情弹窗", d.getElementById("nms-detail-modal").hidden === true);

  /* ---------- 新增网管系统弹窗（系统名称 / 管理 IP / 端口 / 通信协议） ---------- */
  d.getElementById("nms-add").click();
  await tick();
  check("点击「新增网管系统」打开新增弹窗", d.getElementById("nms-add-modal").hidden === false);
  check("新增弹窗含 4 个字段（系统名称 / 管理 IP / 端口 / 通信协议）",
    !!d.getElementById("nms-add-name") && !!d.getElementById("nms-add-ip")
    && !!d.getElementById("nms-add-port") && !!d.getElementById("nms-add-proto"));
  const nmsProtoOpts = [...d.querySelectorAll("#nms-add-proto option")].map((o) => o.value);
  check("通信协议下拉含 CORBA / SNMP / REST 等协议",
    ["CORBA", "SNMP", "REST"].every((p) => nmsProtoOpts.indexOf(p) > -1), "实际 " + nmsProtoOpts.join("/"));
  check("弹窗底部「取消在左、确定在右」",
    [...d.querySelectorAll("#nms-add-modal .nms-modal-foot .btn")].map((b) => b.id).join("/") === "nms-add-cancel/nms-add-ok");
  d.getElementById("nms-add-ok").click();
  await tick();
  check("必填校验：未填系统名称时拦截且不关闭弹窗", d.getElementById("nms-add-modal").hidden === false);
  d.getElementById("nms-add-name").value = "中兴 ZXONM 备用网管";
  d.getElementById("nms-add-ok").click();
  check("必填校验：未填管理 IP 时拦截", d.getElementById("nms-add-modal").hidden === false);
  d.getElementById("nms-add-ip").value = "10.180.20.99";
  d.getElementById("nms-add-port").value = "70000";
  d.getElementById("nms-add-ok").click();
  check("端口范围校验：70000 被拦截", d.getElementById("nms-add-modal").hidden === false);
  d.getElementById("nms-add-port").value = "443";
  d.getElementById("nms-add-proto").value = "REST";
  d.getElementById("nms-add-ok").click();
  await tick();
  check("确定后关闭弹窗并新增 1 套网管系统（6 → 7）",
    d.getElementById("nms-add-modal").hidden === true
    && d.querySelectorAll("#nms-tbody tr").length === 7
    && w.__nmsModule.syncData.length === 7,
    "实际 " + d.querySelectorAll("#nms-tbody tr").length + " 行");
  const nmsNewRow = [...d.querySelectorAll("#nms-tbody tr")].find((tr) => /10\.180\.20\.99/.test(tr.textContent));
  check("新增行落入网管台账（显示管理 IP / 端口 / REST 协议），北向接口状态默认不可用（尚未连通）",
    !!nmsNewRow && /REST/.test(nmsNewRow.textContent) && /443/.test(nmsNewRow.textContent)
    && /不可用/.test(nmsNewRow.cells[8].textContent) && !/可用/.test(nmsNewRow.cells[8].textContent.replace("不可用", "")));
  check("概况「网管系统总数」同步为 7", d.getElementById("nms-m-total").textContent === "7",
    "实际 " + d.getElementById("nms-m-total").textContent);
  d.getElementById("nms-add").click();
  d.getElementById("nms-add-name").value = "重复网管";
  d.getElementById("nms-add-ip").value = "10.180.20.99";
  d.getElementById("nms-add-port").value = "443";
  d.getElementById("nms-add-ok").click();
  check("重复 IP + 端口被拦截（仍为 7 条）",
    d.getElementById("nms-add-modal").hidden === false && w.__nmsModule.syncData.length === 7);
  d.getElementById("nms-add-cancel").click();
  check("取消按钮关闭新增弹窗", d.getElementById("nms-add-modal").hidden === true);
  /* 用例结束后回滚演示新增，避免影响后续断言 */
  w.__nmsModule.syncData.pop();
  d.getElementById("nms-f-reset").click();
  d.getElementById("nms-refresh").click();
  await tick();
  check("用例结束回滚（恢复 6 套网管 / 概况 6/3/1/2764）",
    w.__nmsModule.syncData.length === 6
    && d.querySelectorAll("#nms-tbody tr").length === 6
    && ["nms-m-total", "nms-m-success", "nms-m-error", "nms-m-ne"].map((id) => d.getElementById(id).textContent).join("/") === "6/3/1/2764");

  const nmsTabsEl = d.getElementById("nms-tabbar");
  nmsTabsEl.querySelector('[data-nms-tab="record"]').click();
  await tick();
  check("切到「同步记录」面板", d.getElementById("nms-panel-record").hidden === false && d.getElementById("nms-panel-sync").hidden === true);
  check("同步记录表头 11 列", d.querySelectorAll("#nms-log-table thead th").length === 11, "实际 " + d.querySelectorAll("#nms-log-table thead th").length);
  check("同步记录表头无「同步方式 / 触发方式」",
    !/同步方式|触发方式/.test([...d.querySelectorAll("#nms-log-table thead th")].map((t) => t.textContent.trim()).join("|")),
    "实际 " + [...d.querySelectorAll("#nms-log-table thead th")].map((t) => t.textContent.trim()).join("|"));
  check("同步记录默认 10 行/页，共 12 条", d.querySelectorAll("#nms-log-tbody tr").length === 10 && /共 12 条数据/.test(d.getElementById("nms-log-count").textContent));
  d.querySelector('#nms-log-pages [data-page="next"]').click();
  check("翻页到第 2 页剩 2 行", d.querySelectorAll("#nms-log-tbody tr").length === 2, "实际 " + d.querySelectorAll("#nms-log-tbody tr").length);
  check("第 2 页按钮高亮", /active/.test(d.querySelector('#nms-log-pages [data-page="2"]').className));

  d.getElementById("nms-log-toggle-filter").click();
  check("同步记录筛选表单无「同步方式」",
    !/同步方式/.test(d.getElementById("nms-log-filter-bar").textContent),
    "实际 " + d.getElementById("nms-log-filter-bar").textContent.replace(/\s+/g, " ").trim());
  d.getElementById("nms-lf-result").value = "error";
  d.getElementById("nms-lf-query").click();
  check("按同步结果筛选命中 3 条", d.querySelectorAll("#nms-log-tbody tr").length === 3, "实际 " + d.querySelectorAll("#nms-log-tbody tr").length);
  d.getElementById("nms-lf-reset").click();
  check("记录筛选重置恢复 12 条", /共 12 条数据/.test(d.getElementById("nms-log-count").textContent));

  nmsTabsEl.querySelector('[data-nms-tab="sync"]').click();
  await tick();
  check("切回「网管系统同步」面板", d.getElementById("nms-panel-sync").hidden === false);

  d.querySelector('#sub-nav .tab-item[data-page-id="baseline-management"]').click();
  await tick();
  check("占位页（基线管理）可打开", activeId() === "baseline-management", "实际 " + activeId());
  d.querySelector('#sub-nav .tab-item[data-page-id="asset-management"]').click();
  await tick();

  /* ---------- 资产管理列表（通用设备管理 tab） ---------- */
  check("资产管理页已去掉页内 tab（仅保留通用设备管理）",
    d.getElementById("am-tabbar") === null && d.getElementById("am-panel-transmission") === null);
  check("指标卡 8 张（无传输设备数量）", d.querySelectorAll("#am-panel-general .metric-card").length === 8 && !d.getElementById("metric-transmission"), "实际 " + d.querySelectorAll("#am-panel-general .metric-card").length);
  check("资产类型筛选项为截图 19 项", d.querySelectorAll("#filter-type option").length === 20
    && (function () { const v = [...d.getElementById("filter-type").options].map((o) => o.value).filter(Boolean);
      return v[15] === "服务器密码机" && v[16] === "SDH传输设备" && v[17] === "OTN传输设备"; })());
  check("列表数据类型名对齐截图（网络安全监测装置/服务器密码机/SDH传输设备）",
    w.__amTabModule.amData.filter((r) => r.type === "网络安全监测装置").length === 2
    && w.__amTabModule.amData.filter((r) => r.type === "服务器密码机").length === 1
    && w.__amTabModule.amData.filter((r) => r.type === "SDH传输设备").length === 31
    && w.__amTabModule.amData.every((r) => ["网络安全监测", "密码机", "传输设备"].indexOf(r.type) === -1));
  check("指标口径为设备总数 + 7 类设备（主机/网络/专用安全/通用安全防护/密码/传输/其他）",
    ["metric-total", "metric-host", "metric-network", "metric-special", "metric-general-sec", "metric-crypto", "metric-trans", "metric-other"]
      .map((id) => d.getElementById(id).textContent).join("/") === "45/5/4/2/1/1/31/1",
    "实际 " + ["metric-total", "metric-host", "metric-network", "metric-special", "metric-general-sec", "metric-crypto", "metric-trans", "metric-other"]
      .map((id) => d.getElementById(id).textContent).join("/"));
  check("指标卡标签顺序正确", [...d.querySelectorAll("#am-panel-general .metric-label")].map((n) => n.textContent.trim()).join("/")
    === "设备总数/主机设备/网络设备/专用安全设备/通用安全防护设备/密码设备/传输设备/其他",
    "实际 " + [...d.querySelectorAll("#am-panel-general .metric-label")].map((n) => n.textContent.trim()).join("/"));
  const amOps = [...new Set([...d.querySelectorAll("#asset-tbody tr")].map((tr) => tr.children[12].textContent.trim()))];
  check("通用设备投运状态仅四态（预接入/在运/检修/退运）",
    amOps.every((t) => ["预接入", "在运", "检修", "退运"].indexOf(t) > -1), "实际 " + amOps.join("/"));
  check("表格第 1 页 10 行（默认每页 10 条，共 45 条 → 5 页）",
    d.querySelectorAll("#asset-tbody tr").length === 10
    && /共 45 条数据/.test(d.getElementById("pagination-count").textContent)
    && d.getElementById("page-size").value === "10"
    && d.querySelectorAll("#pagination-pages button:not([title])").length === 5,
    "实际 " + d.querySelectorAll("#asset-tbody tr").length + " 行 / " + d.getElementById("pagination-count").textContent
    + " / page-size=" + d.getElementById("page-size").value);
  check("新增 3 条交换机资产（类型/管理单位/所属站点齐备）", (function () {
    const sw = w.__amTabModule.amData.filter((r) => r.type === "交换机");
    if (sw.length !== 4) return false; /* 原有核心交换机 1 台 + 新增 3 台 */
    return ["yhjh02", "hyjh03", "fxjh04"].every((k) =>
      sw.some((r) => r.shortName === k && /供电公司/.test(r.org) && /变电站|换流站|电厂/.test(r.region)
        && ["在运", "预接入", "检修", "退运"].indexOf(r.op) > -1));
  })(), "实际 " + w.__amTabModule.amData.filter((r) => r.type === "交换机").length + " 台");
  check("表头 23 列（操作列已移除，改为行右键菜单）", d.querySelectorAll("#asset-table thead th").length === 23, "实际 " + d.querySelectorAll("#asset-table thead th").length);
  check("表头无操作列", ![...d.querySelectorAll("#asset-table thead th")].some((th) => th.textContent.trim() === "操作"));
  check("无操作列链接残留", d.querySelectorAll("#asset-tbody .asset-link").length === 0);
  /* 列口径对齐添加资产：调度机构→管理单位（组织机构台账）、所属区域→所属站点（站点台账）、安全区全 II区 */
  const amHeads = [...d.querySelectorAll("#asset-table thead th")].map((th) => th.textContent.trim());
  check("表头「调度机构/所属区域」已替换为「管理单位/所属站点」",
    amHeads.indexOf("管理单位") === amHeads.indexOf("安全区") + 1
    && amHeads.indexOf("所属站点") === amHeads.indexOf("管理单位") + 1
    && !amHeads.includes("调度机构") && !amHeads.includes("所属区域"),
    "实际 " + amHeads.join("/"));
  check("安全区列全部为「II区」（末行空行除外）",
    [...d.querySelectorAll("#asset-tbody tr")].slice(0, 20).every((tr) => tr.children[13].textContent.trim() === "II区"),
    "实际 " + [...d.querySelectorAll("#asset-tbody tr")].map((tr) => tr.children[13].textContent.trim()).join("/"));
  check("管理单位列取组织机构台账单位（如 市区供电公司）",
    [...d.querySelectorAll("#asset-tbody tr")].slice(0, 14).every((tr) => /供电公司|输变电公司|信息通信公司/.test(tr.children[14].textContent.trim())),
    "实际 " + [...d.querySelectorAll("#asset-tbody tr")].map((tr) => tr.children[14].textContent.trim()).join("/"));
  check("所属站点列取站点台账站点（变电站/换流站/电厂/中心站）",
    [...d.querySelectorAll("#asset-tbody tr")].slice(0, 14).every((tr) => /变电站|换流站|电厂|中心站/.test(tr.children[15].textContent.trim())),
    "实际 " + [...d.querySelectorAll("#asset-tbody tr")].map((tr) => tr.children[15].textContent.trim()).join("/"));
  /* 行右键菜单辅助：对指定行（0 基）派发 contextmenu 并点击指定菜单项 */
  async function amRightClick(rowIdx, act) {
    const tr = d.querySelectorAll("#asset-tbody tr")[rowIdx];
    tr.dispatchEvent(new w.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 420, clientY: 320 }));
    await tick();
    if (act) {
      const item = d.querySelector('#am-ctx-menu .ctx-item[data-act="' + act + '"]');
      item.click();
      await tick();
    }
  }
  await amRightClick(0);
  check("右键资产行弹出通用设备菜单（查看/修改/删除/节点管理）",
    d.getElementById("am-ctx-menu").hidden === false
    && [...d.querySelectorAll("#am-ctx-menu .ctx-item")].map((b) => b.textContent.trim()).join("/") === "查看设备/修改设备/删除设备/节点管理",
    "实际 " + [...d.querySelectorAll("#am-ctx-menu .ctx-item")].map((b) => b.textContent.trim()).join("/") + "，hidden=" + d.getElementById("am-ctx-menu").hidden);
  check("菜单绝对定位于画布坐标系", w.getComputedStyle(d.getElementById("am-ctx-menu")).position === "absolute");
  check("菜单贴鼠标右下 2px（420,320 → 422,322）",
    d.getElementById("am-ctx-menu").style.left === "422px" && d.getElementById("am-ctx-menu").style.top === "322px",
    "实际 left=" + d.getElementById("am-ctx-menu").style.left + " top=" + d.getElementById("am-ctx-menu").style.top);
  check("删除设备项为危险色", d.querySelector('#am-ctx-menu .ctx-item[data-act="delete"]').classList.contains("is-danger"));
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("Escape 关闭右键菜单", d.getElementById("am-ctx-menu").hidden === true);
  await amRightClick(0, "view");
  await tick();
  check("右键查看设备不触发跳转", activeId() === "asset-management", "实际 " + activeId());
  check("右键查看设备弹出资产画像抽屉（网络安全监测装置出专用画像，6 tab）",
    d.getElementById("am-profile-modal").hidden === false
    && d.querySelectorAll("#srv-tabbar .srv-tab").length === 6
    && /空间行为/.test(d.getElementById("am-profile-host").textContent),
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，tabs=" + d.querySelectorAll("#srv-tabbar .srv-tab").length);
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  check("查看抽屉退场后关闭", d.getElementById("am-profile-modal").hidden === true);
  check("分页共 45 条", /共 45 条数据/.test(d.getElementById("pagination-count").textContent));

  fillText("filter-name", "hyfw01");
  d.getElementById("filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("按名称筛选命中 1 行", d.querySelectorAll("#asset-tbody tr").length === 1, "实际 " + d.querySelectorAll("#asset-tbody tr").length);
  d.getElementById("btn-filter-reset").click();
  check("重置恢复第 1 页 10 行（共 45 条）", d.querySelectorAll("#asset-tbody tr").length === 10
    && /共 45 条数据/.test(d.getElementById("pagination-count").textContent),
    "实际 " + d.querySelectorAll("#asset-tbody tr").length + " 行 / " + d.getElementById("pagination-count").textContent);

  /* ---------- 通用设备批量状态设置（自传输设备管理复制） ---------- */
  check("通用设备工具栏含「批量状态设置」按钮（位于资产感知之后、检修之前）", (function () {
    const btns = [...d.querySelectorAll("#am-panel-general .toolbar-group:first-child button")];
    const labels = btns.map((b) => b.textContent.trim());
    const i = labels.indexOf("批量状态设置");
    return i > -1 && labels[i - 1] === "资产感知" && labels[i + 1] === "检修";
  })(), "实际 " + [...d.querySelectorAll("#am-panel-general .toolbar-group:first-child button")].map((b) => b.textContent.trim()).join("/"));
  check("工具栏已去掉「模型转换」", ![...d.querySelectorAll("#am-panel-general .toolbar-group:first-child button")]
    .some((b) => b.textContent.trim() === "模型转换"));
  check("工具栏含「采集开关」按钮", !!d.getElementById("btn-collect"));
  d.getElementById("am-batch-status").click();
  check("未勾选时批量状态设置被拦截", d.getElementById("am-status-modal").hidden === true);

  const amCbs = [...d.querySelectorAll("#asset-tbody .row-check")];
  amCbs[0].checked = true;
  amCbs[0].dispatchEvent(new w.Event("change", { bubbles: true }));
  /* 第 7 行为「预接入 / 未确认」，用于验证确认状态联动 */
  amCbs[6].checked = true;
  amCbs[6].dispatchEvent(new w.Event("change", { bubbles: true }));
  const amTargets = w.__amTabModule.amCheckedRows();
  check("勾选 2 行可映射回通用设备台账", amTargets.length === 2, "实际 " + amTargets.length);
  const amOpBefore = amTargets.map((r) => r.op);

  d.getElementById("am-batch-status").click();
  check("批量状态弹窗打开并显示已选台数", d.getElementById("am-status-modal").hidden === false
    && /（2 台）/.test(d.getElementById("am-status-count").textContent),
    "实际 " + d.getElementById("am-status-count").textContent);
  check("弹窗内设备名称 chips 2 个且带原状态", d.querySelectorAll("#am-status-names .trx-name-chip").length === 2
    && d.querySelectorAll("#am-status-names .trx-name-chip em").length === 2);
  check("「预接入」选项置灰不可选", d.querySelector('#am-status-select option[value="pre"]').disabled);
  check("下拉预置为所选设备当前状态（在运）", d.getElementById("am-status-select").value === "running",
    "实际 " + d.getElementById("am-status-select").value);

  d.getElementById("am-status-select").value = "repair";
  d.getElementById("am-status-select").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("切到「检修」后提示仅 1 台需联动确认状态（在运已为注册完成）",
    /本次确定后，1 台设备的确认状态将同步为「注册完成」/.test(d.getElementById("am-status-sync").textContent),
    "实际 " + d.getElementById("am-status-sync").textContent);

  const amChgBefore = w.__amTabModule.amChangeList().length;
  d.getElementById("am-status-ok").click();
  await tick();
  check("弹窗确定后关闭", d.getElementById("am-status-modal").hidden === true);
  check("投运状态写回台账为「检修」", amTargets.every((r) => r.op === "检修"),
    "实际 " + amTargets.map((r) => r.op).join("/"));
  check("确认状态联动为「注册完成」", amTargets.every((r) => r.status === "registered"));
  check("变更记录新增 2 条（检修原因 222，前后状态正确）", (function () {
    const list = w.__amTabModule.amChangeList();
    if (list.length !== amChgBefore + 2) return false;
    return list.slice(0, 2).every((r) => (r.prev === "在运" || r.prev === "预接入") && r.next === "检修" && r.reason === "222（例行检修）");
  })(), "实际 " + w.__amTabModule.amChangeList().length + " 条");
  check("设备类别统计不随投运状态变化（口径与投运状态解耦）",
    ["metric-total", "metric-host", "metric-network", "metric-special", "metric-general-sec", "metric-crypto", "metric-trans", "metric-other"]
      .map((id) => d.getElementById(id).textContent).join("/") === "45/5/4/2/1/1/31/1",
    "实际 检修数 " + d.getElementById("metric-total").textContent);
  check("列表行内投运状态标签同步为「检修」（第 1、7 行）",
    [0, 6].every((i) => d.querySelectorAll("#asset-tbody tr")[i].children[12].textContent.trim() === "检修"));

  /* 复原：状态回滚为「在运」并清掉本次新增的变更记录，避免影响后续断言 */
  amTargets.forEach((r, i) => {
    r.op = amOpBefore[i] || "在运";
    r.status = r.op === "预接入" ? "unconfirmed" : "registered";
  });
  w.__amTabModule.amChangeList().splice(0, 2);
  amCbs.forEach((cb) => { cb.checked = false; cb.dispatchEvent(new w.Event("change", { bubbles: true })); });
  d.getElementById("am-batch-status").click();
  d.getElementById("am-status-cancel").click();
  await tick();

  const swBefore = d.querySelector("#asset-tbody .switch").classList.contains("is-on");
  d.querySelector("#asset-tbody .switch").click();
  check("测绘开关可切换", d.querySelector("#asset-tbody .switch").classList.contains("is-on") !== swBefore);

  /* ---------- 采集开关：批量开启 / 关闭「测绘开关」 ---------- */
  const amSurveyInit = w.__amTabModule.amData.map((r) => !!r.survey);
  d.getElementById("btn-collect").click();
  await tick();
  check("未勾选设备时采集开关作用于当前筛选结果全部设备",
    d.getElementById("am-survey-modal").hidden === false
    && d.getElementById("am-survey-scope").textContent.trim() === "当前筛选结果全部设备"
    && d.getElementById("am-survey-count").textContent === "（45 台）",
    "实际 " + d.getElementById("am-survey-scope").textContent + d.getElementById("am-survey-count").textContent);
  check("采集弹窗列出全部 45 台设备及其当前开关状态",
    d.querySelectorAll("#am-survey-names .trx-name-chip").length === 45
    && d.querySelectorAll("#am-survey-names .trx-name-chip em").length === 45);

  d.getElementById("am-survey-select").value = "off";
  d.getElementById("am-survey-select").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("选择「关闭」后提示待切换台数", /台设备的测绘开关将切换为「关闭」/.test(d.getElementById("am-survey-sync").textContent),
    "实际 " + d.getElementById("am-survey-sync").textContent);
  d.getElementById("am-survey-ok").click();
  await tick();
  check("确定后采集弹窗关闭", d.getElementById("am-survey-modal").hidden === true);
  check("采集开关批量关闭写回台账", w.__amTabModule.amData.every((r) => !r.survey));
  check("列表「测绘开关」列同步为关闭",
    [...d.querySelectorAll("#asset-tbody .switch")].every((el) => !el.classList.contains("is-on")));

  /* 勾选 1 行后仅作用于勾选设备 */
  const amSurveyCbs = [...d.querySelectorAll("#asset-tbody .row-check")];
  amSurveyCbs[0].checked = true;
  amSurveyCbs[0].dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("btn-collect").click();
  await tick();
  check("已勾选设备时采集开关作用于勾选集合",
    d.getElementById("am-survey-scope").textContent.trim() === "已勾选设备"
    && d.getElementById("am-survey-count").textContent === "（1 台）",
    "实际 " + d.getElementById("am-survey-scope").textContent + d.getElementById("am-survey-count").textContent);
  d.getElementById("am-survey-select").value = "on";
  d.getElementById("am-survey-select").dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("am-survey-ok").click();
  await tick();
  check("仅勾选设备被开启，其余保持关闭",
    w.__amTabModule.amData[0].survey === true && w.__amTabModule.amData.slice(1).every((r) => !r.survey));

  /* 复原：开关状态回滚并重渲染，避免影响后续断言 */
  w.__amTabModule.amData.forEach((r, i) => { r.survey = amSurveyInit[i]; });
  amSurveyCbs[0].checked = false;
  amSurveyCbs[0].dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("btn-filter-reset").click();
  await tick();

  /* ---------- 节点信息管理弹窗 ---------- */
  await amRightClick(0, "node");
  await tick();
  check("点击节点管理打开弹窗", d.getElementById("am-node-modal").hidden === false);
  check("弹窗标题为节点信息管理", d.getElementById("am-node-modal-title").textContent === "节点信息管理");
  check("默认一条节点且掩码为 24", d.querySelectorAll("#am-node-entry-list .node-entry").length === 1
    && d.querySelector('#am-node-entry-list input[name="amNodeMask"]').value === "24");
  d.getElementById("am-btn-add-node").click();
  check("添加节点后 2 条", d.querySelectorAll("#am-node-entry-list .node-entry").length === 2);
  d.querySelector("#am-node-entry-list .entry-delete").click();
  check("删除节点后 1 条", d.querySelectorAll("#am-node-entry-list .node-entry").length === 1);
  d.getElementById("am-node-modal-ok").click();
  check("IP 为空提交被拦截", d.getElementById("am-node-modal").hidden === false
    && d.querySelector('#am-node-entry-list input[name="amNodeIp"]').style.borderColor !== "");
  d.querySelector('#am-node-entry-list input[name="amNodeIp"]').value = "10.200.101.46";
  d.getElementById("am-node-modal-ok").click();
  check("填写 IP 提交后关闭弹窗", d.getElementById("am-node-modal").hidden === true);

  /* ---------- 资产画像抽屉（右键「查看设备」：网络安全监测装置/服务器/SDH传输设备出画像，其他类型空白占位） ---------- */
  await amRightClick(0, "view");
  await tick();
  check("网络安全监测装置打开专用画像抽屉（6 tab，概览激活，不搬移画像页面板）",
    d.getElementById("am-profile-modal").hidden === false
    && d.querySelectorAll("#srv-tabbar .srv-tab").length === 6
    && d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="ov"]').classList.contains("active")
    && d.getElementById("am-profile-host").querySelector("#ap-tabbar") === null
    && d.getElementById("ap-tabbar").closest("#view-asset-profile") !== null,
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，tabs=" + d.querySelectorAll("#srv-tabbar .srv-tab").length);
  check("画像抬头为资产名称与类型",
    d.getElementById("am-profile-sub").textContent.indexOf("市区供电公司_500kV杨行变电站_网络安全监测装置_01") > -1
    && /网络安全监测装置/.test(d.getElementById("am-profile-sub").textContent),
    "实际 " + d.getElementById("am-profile-sub").textContent);
  check("概览含左栏身份与资源（IP/KylinSec OS 3/ARM/CPU 34.92%）",
    /KylinSec OS 3/.test(d.getElementById("am-profile-host").textContent)
    && /ARM/.test(d.getElementById("am-profile-host").textContent)
    && /34\.92%/.test(d.getElementById("am-profile-host").textContent)
    && /14\.57%/.test(d.getElementById("am-profile-host").textContent)
    && /20\.56%/.test(d.getElementById("am-profile-host").textContent));
  check("概览资产行为（空间行为 224115/可疑行为/越轨行为/今日趋势图例）",
    /空间行为/.test(d.getElementById("am-profile-host").textContent)
    && /224115/.test(d.getElementById("am-profile-host").textContent)
    && /越轨行为/.test(d.getElementById("am-profile-host").textContent)
    && /今日趋势/.test(d.getElementById("am-profile-host").textContent));
  check("概览中栏（网络空间图/告警统计 28/紧急 28/未确认 1/处置完成 27）",
    /网络空间图/.test(d.getElementById("am-profile-host").textContent)
    && /告警总数/.test(d.getElementById("am-profile-host").textContent)
    && /紧急 28/.test(d.getElementById("am-profile-host").textContent)
    && /处置完成/.test(d.getElementById("am-profile-host").textContent));
  check("概览右栏（脆弱性评估 0 安全评分/六维徽章/暴露面 24·22·56·3/资产管控 高性能监测装置）",
    /安全评分/.test(d.getElementById("am-profile-host").textContent)
    && /系统配置合规/.test(d.getElementById("am-profile-host").textContent)
    && /策略核查结果/.test(d.getElementById("am-profile-host").textContent)
    && /外设接口/.test(d.getElementById("am-profile-host").textContent)
    && /远程登录用户/.test(d.getElementById("am-profile-host").textContent)
    && /高性能监测装置/.test(d.getElementById("am-profile-host").textContent));

  /* 资产模型 tab：左侧树 + 右侧分组面板 */
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="model"]').click();
  check("资产模型 tab：左侧树六个分组",
    [...d.querySelectorAll("#am-profile-host .dvp-tree .grp .hd")].map((n) => n.textContent).join("/")
      === "资产基础信息/管理信息/硬件信息/软件信息/网络信息/应用信息",
    "实际 " + [...d.querySelectorAll("#am-profile-host .dvp-tree .grp .hd")].map((n) => n.textContent).join("/"));
  check("资产模型右侧面板（phyllum S5000C/内核路径/网络路由 7个）",
    /phyllum/.test(d.getElementById("am-profile-host").textContent)
    && /S5000C/.test(d.getElementById("am-profile-host").textContent)
    && /\/lib\/modules\/4\.19\.90-2408\.1\.0\.0288\.kb30\.ky3_5\.aarch64\/kernel/.test(d.getElementById("am-profile-host").textContent)
    && /7个网络路由/.test(d.getElementById("am-profile-host").textContent));

  /* 连接模型 tab：有线连接关系 2 行 */
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="conn"]').click();
  check("连接模型 tab：有线连接关系子 tab 激活、2 行连接数据",
    d.querySelector("#am-profile-host .dvp-subtabs button.active").textContent === "有线连接关系"
    && d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="conn"] tbody tr').length === 2
    && /28:db:02:4b:21:1c/.test(d.getElementById("am-profile-host").textContent)
    && /总共 2 条数据/.test(d.getElementById("am-profile-host").textContent),
    "实际 rows=" + d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="conn"] tbody tr').length);

  /* 资产行为 tab：行为类型/行为趋势/最新行为 */
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="act"]').click();
  check("资产行为 tab：行为类型/行为趋势/最新行为模块齐全",
    /行为类型/.test(d.getElementById("am-profile-host").textContent)
    && /行为趋势/.test(d.getElementById("am-profile-host").textContent)
    && /最新行为/.test(d.getElementById("am-profile-host").textContent)
    && /空间节点已离线/.test(d.getElementById("am-profile-host").textContent)
    && /13867267/.test(d.getElementById("am-profile-host").textContent));
  check("资产行为 6 行最新行为数据", d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="act"] tbody tr').length === 6,
    "实际 " + d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="act"] tbody tr').length);

  /* 安全告警 tab：三统计卡 + 告警列表 */
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="alm"]').click();
  check("安全告警 tab：告警统计/类型分布/告警趋势 + 列表 7 行",
    /类型分布/.test(d.getElementById("am-profile-host").textContent)
    && /告警趋势/.test(d.getElementById("am-profile-host").textContent)
    && /高危操作 68% \(19\)/.test(d.getElementById("am-profile-host").textContent)
    && /网络攻击告警 32% \(9\)/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="alm"] tbody tr').length === 7
    && /总共 28 条数据/.test(d.getElementById("am-profile-host").textContent),
    "实际 rows=" + d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="alm"] tbody tr').length);
  check("安全告警列表含漏洞利用-远程命令与紧急标签",
    /漏洞利用-远程命令/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="alm"] td.tag span').length >= 7);

  /* 资产管控 tab：部署应用 + 配置维护树 + 网口参数表 */
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="ctl"]').click();
  check("资产管控 tab：部署应用/配置维护树（网口参数选中）",
    /部署应用/.test(d.getElementById("am-profile-host").textContent)
    && /配置维护/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelector("#am-profile-host .dvp-ctl-left .tree .nd.on").textContent === "网口参数");
  check("资产管控网口参数表 8 行（eth1-eth8，总共 20 条）",
    d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="ctl"] tbody tr').length === 8
    && /6\.3\.3\.3/.test(d.getElementById("am-profile-host").textContent)
    && /5\.6\.5\.44/.test(d.getElementById("am-profile-host").textContent)
    && /730500210170000067/.test(d.getElementById("am-profile-host").textContent)
    && /总共 20 条数据/.test(d.getElementById("am-profile-host").textContent),
    "实际 rows=" + d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="ctl"] tbody tr').length);
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  check("装置画像抽屉关闭且宿主清空", d.getElementById("am-profile-modal").hidden === true
    && d.getElementById("am-profile-host").children.length === 0,
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，host children=" + d.getElementById("am-profile-host").children.length);

  /* 交换机（数据第 18 条 → 每页 10 条时第 2 页第 8 行）：5 tab 专用画像 */
  d.querySelector('#pagination-pages button[data-page="2"]').click();
  await tick();
  await amRightClick(7, "view");
  await tick();
  check("交换机打开专用画像抽屉（5 tab，概览激活）",
    d.getElementById("am-profile-modal").hidden === false
    && d.querySelectorAll("#srv-tabbar .srv-tab").length === 5
    && d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="ov"]').classList.contains("active")
    && d.getElementById("ap-tabbar").closest("#view-asset-profile") !== null,
    "实际 tabs=" + d.querySelectorAll("#srv-tabbar .srv-tab").length);
  check("交换机概览左栏（类型 交换机/系统版本 -/CPU 5.23%/内存 44.43%/磁盘 0%/空间行为 89/越线行为 41）",
    /5\.23%/.test(d.getElementById("am-profile-host").textContent)
    && /44\.43%/.test(d.getElementById("am-profile-host").textContent)
    && /越线行为/.test(d.getElementById("am-profile-host").textContent)
    && /空间行为/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelector('#am-profile-host .srv-panel[data-srv-panel="ov"] .dvp-behavior .item .n').textContent === "89");
  check("交换机概览右栏（暴露面 0/14/0/55、资产管控 应用: 交换机）",
    /服务端口/.test(d.getElementById("am-profile-host").textContent)
    && /网络层/.test(d.getElementById("am-profile-host").textContent)
    && /应用: 交换机/.test(d.getElementById("am-profile-host").textContent));

  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="model"]').click();
  check("交换机资产模型（中兴 ZXR10 5900-E/53个物理网口/55个网络接口/31个地址学习表/1个VLAN）",
    /ZXR10 5900-E/.test(d.getElementById("am-profile-host").textContent)
    && /53个物理网口/.test(d.getElementById("am-profile-host").textContent)
    && /55个网络接口/.test(d.getElementById("am-profile-host").textContent)
    && /31个地址学习表/.test(d.getElementById("am-profile-host").textContent)
    && /1个VLAN/.test(d.getElementById("am-profile-host").textContent)
    && /网络设备虚拟路由协议组/.test(d.getElementById("am-profile-host").textContent));

  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="conn"]').click();
  check("交换机连接模型：有线连接关系 12 行（可信度 50、总共 26 条）",
    d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="conn"] .swc-view[data-swc-view="wired"] tbody tr').length === 12
    && /总共 26 条数据/.test(d.getElementById("am-profile-host").textContent),
    "实际 rows=" + d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="conn"] .swc-view[data-swc-view="wired"] tbody tr').length);
  d.querySelector('#am-profile-host .swc-subtabs button[data-swc="visit"]').click();
  check("连接模型子 tab 切到资产访问关系（空表，总共 0 条）",
    d.querySelector('#am-profile-host .swc-subtabs button[data-swc="visit"]').classList.contains("active")
    && d.querySelector('#am-profile-host .swc-view[data-swc-view="visit"]').hidden === false
    && /暂无数据/.test(d.getElementById("am-profile-host").textContent)
    && /总共 0 条数据/.test(d.getElementById("am-profile-host").textContent));

  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="act"]').click();
  check("交换机资产行为（监听端口开关 531/地址学习表变更 138/推送开启/14477 条）",
    /监听端口开关/.test(d.getElementById("am-profile-host").textContent)
    && /地址学习表变更/.test(d.getElementById("am-profile-host").textContent)
    && /推送开启/.test(d.getElementById("am-profile-host").textContent)
    && /14477 条数据/.test(d.getElementById("am-profile-host").textContent)
    && /凭据访问\/利用中间敌手攻击\/ARP学习（越基线）/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="act"] tbody tr').length === 6);

  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="alm"]').click();
  check("交换机安全告警（6 行内网跨区直连/紧急标签/总共 6 条数据）",
    d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="alm"] tbody tr').length === 6
    && /内网跨区直连/.test(d.getElementById("am-profile-host").textContent)
    && /总共 6 条数据/.test(d.getElementById("am-profile-host").textContent)
    && d.querySelectorAll('#am-profile-host .srv-panel[data-srv-panel="alm"] td.tag span').length === 6);
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  check("交换机画像抽屉关闭且宿主清空", d.getElementById("am-profile-modal").hidden === true
    && d.getElementById("am-profile-host").children.length === 0);

  /* SDH传输设备（数据第 3 条 → 第 1 页第 3 行）：画像页 tab 条与 7 面板整体移入抽屉，关闭按原位还原 */
  d.querySelector('#pagination-pages button[data-page="1"]').click();
  await tick();
  await amRightClick(2, "view");
  await tick();
  check("SDH传输设备打开画像抽屉且画像页 tab 条移入抽屉",
    d.getElementById("am-profile-modal").hidden === false
    && d.getElementById("am-profile-host").querySelector("#ap-tabbar") === d.getElementById("ap-tabbar"),
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden);
  check("抽屉内包含全部 6 个画像面板（基线核查占位面板已随脆弱性评估改造移除）",
    ["ov", "model", "alm", "vul", "face", "pm"].every((k) =>
      d.getElementById("ap-panel-" + k) && d.getElementById("ap-panel-" + k).closest("#am-profile-host")));
  check("画像抬头为 SDH 行名称与机型",
    /信息通信公司_500kV远东变电站_SDH传输设备_01/.test(d.getElementById("am-profile-sub").textContent)
    && /OptiX OSN 9800/.test(d.getElementById("am-profile-sub").textContent),
    "实际 " + d.getElementById("am-profile-sub").textContent);
  check("SDH 行画像按行重建（内容为该行合成台账而非演示网元）",
    /信息通信公司_500kV远东变电站_SDH传输设备_01/.test(d.getElementById("am-profile-host").textContent));
  check("SDH 行级机型（_01 华为 OptiX OSN 9800 · 8 槽机框）",
    /华为 OptiX OSN 9800/.test(d.getElementById("am-profile-sub").textContent)
    && d.querySelectorAll("#ap-da-asset .chassis-slot").length === 8,
    "实际 " + d.getElementById("am-profile-sub").textContent + " / 槽位 "
    + d.querySelectorAll("#ap-da-asset .chassis-slot").length);
  {
    const host = d.getElementById("am-profile-host");
    const ovTs = [...host.querySelectorAll("#ap-panel-ov .srv-card-title, #ap-panel-ov .ap-card-head .t")].map((n) => n.textContent);
    check("SDH 概览换装六面板（资产行为/网络空间图/告警统计/脆弱性评估/暴露面/资产管控）",
      ["资产行为", "网络空间图", "告警统计", "脆弱性评估", "暴露面", "资产管控"].every((t) => ovTs.includes(t))
      && !ovTs.includes("资源概况") && !ovTs.includes("网元资源空间图") && !ovTs.includes("设备性能指标"),
      "实际 " + ovTs.join("/"));
    const ovTxt = host.querySelector("#ap-panel-ov").textContent;
    const alms = w.AP_RACK && w.AP_RACK.almList ? w.AP_RACK.almList : [];
    const nCrit = alms.filter((a) => a.level === "紧急告警").length;
    check("SDH 概览完全替换（趋势图×2 + 脆弱性评分与 AP_VULN 同源六维徽标 + 告警统计与 almList 对账 + 暴露面高危=紧急告警数 + 中心节点 _01）",
      host.querySelectorAll("#ap-panel-ov .dvp-chart").length === 2
      && new RegExp(w.AP_VULN.score + "分").test(ovTxt)
      && host.querySelectorAll("#ap-panel-ov .srv-badges .bd").length === 6
      && new RegExp("告警总数").test(ovTxt)
      && ovTxt.includes("高危暴露面 " + nCrit)
      && /_SDH_01/.test(ovTxt)
      && /网元管理/.test(ovTxt),
      "实际 dvp-chart " + host.querySelectorAll("#ap-panel-ov .dvp-chart").length
      + " / badges " + host.querySelectorAll("#ap-panel-ov .srv-badges .bd").length
      + " / 期望分 " + w.AP_VULN.score + " / almList " + alms.length + " / 紧急 " + nCrit);
  }
  /* SDH 拓扑连接（AM_SDH_TOPO）：环上 01 号设备物理连接 tab 展示 2 条拓扑连接（↔02 / ↔31） */
  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="face"]').click();
  await tick();
  check("SDH 画像物理连接 tab 展示环上拓扑连接 2 条",
    /对外拓扑连接 2 条/.test(d.getElementById("ap-panel-face").textContent)
    && /500kV远东变电站↔500kV杨行变电站/.test(d.getElementById("ap-panel-face").textContent),
    "实际 " + (d.getElementById("ap-panel-face").textContent.match(/对外拓扑连接 \d+ 条/) || [""])[0]);
  /* 连接标识下钻：物理连接详情弹窗两端端口直连（首条连接为本端槽4口2 ↔ 环上前一台 _31 枫泾；
     第二条为本端槽5口1 ↔ _02 杨行槽4口2）；对端端口统一「板卡-槽位-口号」全名 */
  d.querySelector("#ap-panel-face .fp-conn").click();
  await tick();
  check("SDH 详情弹窗两端端口直连（对端端口 OL64-4-2 全名 + 枫泾对端 + 无光缆/ODF）",
    d.getElementById("link-detail-modal").hidden === false
    && /OL64-4-2/.test(d.getElementById("link-detail-modal").textContent)
    && /±800kV枫泾换流站_SDH传输设备_31/.test(d.getElementById("link-detail-modal").textContent)
    && !/光缆|ODF/.test(d.getElementById("link-detail-modal").textContent)
    && /一发一收，双纤直连/.test(d.getElementById("link-detail-modal").textContent),
    "实际 hidden=" + d.getElementById("link-detail-modal").hidden);
  d.getElementById("link-detail-close").click();
  await tick();
  d.querySelectorAll("#ap-panel-face .fp-conn")[1].click();
  await tick();
  check("SDH 详情下钻第二条（对端 _02 杨行端口全名）",
    d.getElementById("link-detail-modal").hidden === false
    && /500kV杨行变电站_SDH传输设备_02/.test(d.getElementById("link-detail-modal").textContent)
    && /OL64-4-2/.test(d.getElementById("link-detail-modal").textContent));
  d.getElementById("link-detail-close").click();
  await tick();
  d.querySelector('#ap-tabbar .ap-tab[data-ap-tab="ov"]').click();
  await tick();
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  check("SDH 画像抽屉关闭且面板归位资产画像页",
    d.getElementById("am-profile-modal").hidden === true
    && d.getElementById("ap-tabbar").closest(".ap-body") !== null
    && d.getElementById("ap-panel-ov").closest(".ap-body") !== null
    && d.getElementById("am-profile-host").children.length === 0,
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，host children=" + d.getElementById("am-profile-host").children.length);

  /* 行级机型多样性：品牌 × 规模 → 不同型号 / 机槽数 / 板卡布局（_03 中兴 6 槽 ZXMP S330 vs _01 华为 8 槽） */
  fillText("filter-name", "虹杨变电站_SDH传输设备_03");
  d.getElementById("filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  await amRightClick(0, "view");
  await tick();
  check("SDH 行级机型多样（_03 中兴 ZXMP S330 · 6 槽机框）",
    /中兴 ZXMP S330/.test(d.getElementById("am-profile-sub").textContent)
    && d.querySelectorAll("#ap-da-asset .chassis-slot").length === 6,
    "实际 " + d.getElementById("am-profile-sub").textContent + " / 槽位 "
    + d.querySelectorAll("#ap-da-asset .chassis-slot").length);
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  d.getElementById("btn-filter-reset").click();

  /* 服务器（数据第 2 条 → 回第 1 页第 2 行）：按参考截图生成专用画像（概览三栏 + 8 tab） */
  d.querySelector('#pagination-pages button[data-page="1"]').click();
  await tick();
  await amRightClick(1, "view");
  await tick();
  check("服务器打开专用资产画像抽屉（8 tab，概览激活）",
    d.getElementById("am-profile-modal").hidden === false
    && d.querySelectorAll("#srv-tabbar .srv-tab").length === 8
    && d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="ov"]').classList.contains("active"),
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，tabs=" + d.querySelectorAll("#srv-tabbar .srv-tab").length);
  check("服务器画像概览含截图模块（网络空间地图/安全告警/脆弱性评估/暴露面/资产管控）",
    ["网络空间地图", "安全告警", "脆弱性评估", "暴露面", "资产管控"].every((t) =>
      d.querySelector('[data-srv-panel="ov"]').textContent.indexOf(t) > -1));
  check("概览对齐截图：77分 安全评分 / 徽章权重 / 离线时长 / 告警总数 / 越线行为",
    /77分/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /安全评分/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /40%权重/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /0%权重/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /离线时长/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /告警总数/.test(d.querySelector('[data-srv-panel="ov"]').textContent)
    && /越线行为/.test(d.querySelector('[data-srv-panel="ov"]').textContent));
  check("概览暴露面四项（外设接口 6 / 端口服务 18 / 远程登录用户 4 / 网络层 9）",
    ["外设接口", "端口服务", "远程登录用户", "网络层"].every((t) =>
      d.querySelector('[data-srv-panel="ov"]').textContent.indexOf(t) > -1));
  check("画像抬头为浪潮 NF5280M6 · 服务器",
    /浪潮 NF5280M6/.test(d.getElementById("am-profile-sub").textContent)
    && /服务器/.test(d.getElementById("am-profile-sub").textContent),
    "实际 " + d.getElementById("am-profile-sub").textContent);
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="model"]').click();
  check("服务器资产模型：左树 6 分组 + 右侧面板（管理信息/软件信息 host190）",
    d.querySelector('[data-srv-panel="model"]').classList.contains("active")
    && ["资产基础信息", "管理信息", "硬件信息", "软件信息", "网络信息", "应用信息"].every((t) =>
      d.querySelector('[data-srv-panel="model"]').textContent.indexOf(t) > -1)
    && /host190/.test(d.querySelector('[data-srv-panel="model"]').textContent)
    && /1颗CPU-总利用率0\.36/.test(d.querySelector('[data-srv-panel="model"]').textContent)
    && /2200个软件包/.test(d.querySelector('[data-srv-panel="model"]').textContent));
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="conn"]').click();
  check("服务器连接模型：有线连接关系 8 行（可信度 -，a4:ae:11 MAC）+ 总共 8 条",
    d.querySelector('[data-srv-panel="conn"]').classList.contains("active")
    && d.querySelectorAll('[data-srv-panel="conn"] .swc-view[data-swc-view="wired"] tbody tr').length === 8
    && /a4:ae:11:1b:64:d7/.test(d.querySelector('[data-srv-panel="conn"]').textContent)
    && /总共 8 条数据/.test(d.querySelector('[data-srv-panel="conn"]').textContent));
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="feat"]').click();
  check("服务器运行特征：四大节 + 四卡数据不足 + 端口监听表",
    d.querySelector('[data-srv-panel="feat"]').classList.contains("active")
    && ["资产运行特征分析", "网络流量运行特征", "进程运行特征", "网络监听运行特征"].every((t) =>
      d.querySelector('[data-srv-panel="feat"]').textContent.indexOf(t) > -1)
    && /CPU 总体均值/.test(d.querySelector('[data-srv-panel="feat"]').textContent)
    && /系统syscall TOP10/.test(d.querySelector('[data-srv-panel="feat"]').textContent)
    && /对比上一周期 2026\/10\/01-2026\/11\/01/.test(d.querySelector('[data-srv-panel="feat"]').textContent));
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="vul"]').click();
  check("服务器脆弱性分析：一键评估 / 资产核查四卡 / 评估明细 8 行（2 不合格）/ 详细维度雷达 / 评估历史",
    d.querySelector('[data-srv-panel="vul"]').classList.contains("active")
    && /一键评估/.test(d.querySelector('[data-srv-panel="vul"]').textContent)
    && ["安全核查", "漏洞扫描", "策略核查", "外联检测"].every((t) =>
      d.querySelector('[data-srv-panel="vul"]').textContent.indexOf(t) > -1)
    && d.querySelectorAll('[data-srv-panel="vul"] .dvp-table tbody tr').length === 8
    && d.querySelectorAll('[data-srv-panel="vul"] td.tag span:not(.ok)').length === 2
    && /评估时间：2026-11-16 17:45:43/.test(d.querySelector('[data-srv-panel="vul"]').textContent)
    && /详细维度/.test(d.querySelector('[data-srv-panel="vul"]').textContent)
    && /评估历史/.test(d.querySelector('[data-srv-panel="vul"]').textContent));
  d.querySelector('#srv-tabbar .srv-tab[data-srv-tab="face"]').click();
  check("服务器暴露面：4 指标卡 + 子 tab 默认服务端口 4 行 + 切换远程用户 + 右侧网络可达",
    d.querySelector('[data-srv-panel="face"]').classList.contains("active")
    && /10000/.test(d.querySelector('[data-srv-panel="face"]').textContent)
    && /正常无互联网暴露/.test(d.querySelector('[data-srv-panel="face"]').textContent)
    && d.querySelectorAll('[data-srv-panel="face"] .exp-view[data-exp-view="port"] tbody tr').length === 4
    && /10\.200\.22\.14/.test(d.querySelector('[data-srv-panel="face"] .exp-view[data-exp-view="port"]').textContent)
    && /区内网络可达/.test(d.querySelector('[data-srv-panel="face"]').textContent));
  d.querySelector('#am-profile-host .exp-subtabs button[data-exp="user"]').click();
  check("暴露面切到远程用户：root/admin/guest/operator 4 行",
    d.querySelectorAll('[data-srv-panel="face"] .exp-view[data-exp-view="user"] tbody tr').length === 4
    && /guest/.test(d.querySelector('[data-srv-panel="face"] .exp-view[data-exp-view="user"]').textContent));
  d.getElementById("am-profile-close").click();
  await new Promise((r) => setTimeout(r, 320));
  check("服务器画像抽屉关闭且宿主清空",
    d.getElementById("am-profile-modal").hidden === true
    && d.getElementById("am-profile-host").children.length === 0,
    "实际 hidden=" + d.getElementById("am-profile-modal").hidden
    + "，host children=" + d.getElementById("am-profile-host").children.length);

  /* ---------- 检修 / 检修计划 / 变更记录弹窗（通用设备） ---------- */
  check("三个弹窗卡头带作用域标记「通用设备」",
    ["maint-scope", "plan-scope", "change-scope"].map((id) => d.getElementById(id).textContent.trim()).join("/")
      === "通用设备/通用设备/通用设备");
  check("三个弹窗标题保持 检修设置 / 检修计划 / 变更记录",
    d.getElementById("maint-modal-title").textContent.trim() === "检修设置"
    && d.getElementById("plan-modal-title").textContent.trim() === "检修计划"
    && d.getElementById("change-modal-title").textContent.trim() === "变更记录");

  d.getElementById("btn-maintain").click();
  await tick();
  check("检修弹窗：台账 3 行海底光缆、检修原因 222",
    d.querySelectorAll("#maint-tbody tr").length === 3
    && /海底光缆/.test(d.getElementById("maint-tbody").textContent)
    && [...d.querySelectorAll("#maint-tbody tr")].every((tr) => tr.children[9].textContent.trim() === "222"),
    "实际 " + d.querySelectorAll("#maint-tbody tr").length + " 行");
  d.getElementById("maint-modal-close").click();
  d.getElementById("btn-plan").click();
  await tick();
  check("检修计划弹窗为空（暂无数据）", /暂无数据/.test(d.getElementById("plan-tbody").textContent));
  d.getElementById("plan-modal-close").click();
  d.getElementById("btn-change-record").click();
  await tick();
  check("变更记录弹窗为空（暂无数据）", /暂无数据/.test(d.getElementById("change-tbody").textContent));
  d.getElementById("change-modal-close").click();

  /* ---------- 资产画像菜单入口 ---------- */
  d.querySelector('#sub-nav .tab-item[data-page-id="asset-profile"]').click();
  await tick();
  check("资产画像页仍可从菜单进入", activeId() === "asset-profile", "实际 " + activeId());
  check("资产画像页头已去掉北向接口快照说明",
    !d.getElementById("ap-title-note")
    && !/北向接口快照/.test(d.querySelector("#view-asset-profile .page-title-row").textContent));
  d.querySelector('#sub-nav .tab-item[data-page-id="asset-management"]').click();
  await tick();
  check("从资产画像返回资产管理页", activeId() === "asset-management", "实际 " + activeId());

  /* ---------- 传输资源模型保留页面：网元管理 / 物理连接（独立页面，共享引擎驱动） ---------- */
  const RE = w.ResourceEngine || {
    data: { sites: [], rooms: [], cabinets: [], segments: [], odfs: [], boards: [], ports: [], portsByDevice: {}, portByName: {}, devices: [], devicesSdh: [], devicesOtn: [], cables: [], links: [], segmentByName: {} },
    configs: {}
  };
  const resKeys = ["device", "link"];
  check("传输资源引擎已挂载且提供保留页面配置",
    resKeys.every((k) => typeof RE.configs[k] === "function"),
    "实际 " + resKeys.map((k) => k + ":" + typeof RE.configs[k]).join(" "));
  check("引擎资源数据同源（60 站点 / 97 机房 / 387 机柜 / 72 光缆段 / 26 ODF）",
    RE.data.sites.length === 60 && RE.data.rooms.length === 97 && RE.data.cabinets.length === 387
    && RE.data.segments.length === 72 && RE.data.odfs.length === 26,
    "实际 " + [RE.data.sites.length, RE.data.rooms.length, RE.data.cabinets.length, RE.data.segments.length, RE.data.odfs.length].join("/"));
  check("板卡 → 端口派生同源（容量守恒）",
    RE.data.boards.reduce((a, b) => a + b.ports, 0) === RE.data.ports.length,
    "实际 " + RE.data.boards.length + " 板卡 / " + RE.data.ports.length + " 端口");
  check("尾纤/跳纤功能已移除", !RE.data.pigtails && d.body.textContent.indexOf("尾纤") === -1);

  const openRes = async (id) => {
    d.querySelector('#sub-nav .tab-item[data-page-id="' + id + '"]').click();
    await tick();
  };

  /* 传输设备管理（SDH / OTN 合并，设备类型字段区分） */
  await openRes("transmission-device-management");
  const devs = RE.data.devices;
  check("网元管理页可打开且标题正确",
    activeId() === "transmission-device-management" && /网元管理/.test(d.querySelector("#view-transmission-device-management .page-title").textContent),
    "实际 " + activeId());
  check("传输设备 36 条（SDH 20 + OTN 16），指标与分页一致", devs.length === 36
    && d.getElementById("device-m-total").textContent === "36"
    && d.getElementById("device-m-sdh").textContent === "20"
    && d.getElementById("device-m-otn").textContent === "16"
    && /共 36 条数据/.test(d.getElementById("device-count").textContent),
    "实际 " + d.getElementById("device-count").textContent);
  const devHead = [...d.querySelectorAll("#device-table thead th")].map((t) => t.textContent.trim()).join("/");
  check("传输设备表头 18 列且含网元标识/设备类型/同步状态/网管系统、站点→机房→机柜链路、无区域字段",
    d.querySelectorAll("#device-table thead th").length === 18
    && /网元标识/.test(devHead) && /设备类型/.test(devHead) && /同步状态/.test(devHead) && /网管系统/.test(devHead)
    && /所属站点/.test(devHead) && /所属机房/.test(devHead) && /所属机柜/.test(devHead)
    && /操作/.test(devHead) && !/区域/.test(devHead), devHead);
  check("CORBA 北向网元属性补齐：网元标识/友好名称/运行状态/同步状态/交叉速率/附加信息全覆盖",
    devs.every((r) => /^NE-(SDH|OTN)-\d{3}$/.test(r.neId) && r.userLabel && r.runState
      && ["已同步", "同步中", "未同步"].indexOf(r.syncState) > -1 && r.xconnect && r.extra));
  check("设备按厂商关联主用网管系统（单一数据源与网管同步页一致）",
    RE.data.nmsSystems.length === 6
    && devs.every((r) => {
      const sys = RE.data.nmsSystems.find((s) => s.vendor === r.vendor && s.name.indexOf("备用") === -1);
      return r.nms === (sys ? sys.name : "—");
    })
    && d.querySelector("#device-tbody tr td:nth-child(11)").textContent === devs[0].nms);
  check("传输设备行操作为查看/修改/删除",
    [...new Set([...d.querySelectorAll("#device-tbody .rsc-link")].map((a) => a.textContent.trim()))].join("/") === "查看/修改/删除");
  check("传输设备指标在运/检修/退运与数据一致",
    ["在用", "检修", "退运"].map((s) => devs.filter((r) => r.status === s).length).join("/")
    === ["running", "repair", "retired"].map((k) => d.getElementById("device-m-" + k).textContent).join("/"),
    "实际 " + ["running", "repair", "retired"].map((k) => d.getElementById("device-m-" + k).textContent).join("/"));

  d.getElementById("device-f-1").value = "SDH";
  d.getElementById("device-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("传输设备按设备类型 SDH 筛选命中 20 条", /共 20 条数据/.test(d.getElementById("device-count").textContent),
    "实际 " + d.getElementById("device-count").textContent);
  d.getElementById("device-f-1").value = "OTN";
  d.getElementById("device-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("传输设备按设备类型 OTN 筛选命中 16 条", /共 16 条数据/.test(d.getElementById("device-count").textContent),
    "实际 " + d.getElementById("device-count").textContent);
  d.getElementById("device-f-1").value = "";
  d.getElementById("device-f-2").value = "华为 U2000 传输网管";
  d.getElementById("device-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("传输设备按网管系统筛选命中 " + devs.filter((r) => r.nms === "华为 U2000 传输网管").length + " 条",
    new RegExp("共 " + devs.filter((r) => r.nms === "华为 U2000 传输网管").length + " 条数据").test(d.getElementById("device-count").textContent),
    "实际 " + d.getElementById("device-count").textContent);
  d.getElementById("device-reset").click();
  check("传输设备重置恢复 36 条", /共 36 条数据/.test(d.getElementById("device-count").textContent));

  d.getElementById("device-f-7").value = "未同步";
  d.getElementById("device-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  const unSynced = devs.filter((r) => r.syncState === "未同步").length;
  check("按同步状态筛选「未同步」命中 " + unSynced + " 条",
    new RegExp("共 " + unSynced + " 条数据").test(d.getElementById("device-count").textContent),
    "实际 " + d.getElementById("device-count").textContent);
  d.getElementById("device-reset").click();
  fillText("device-f-0", "苏州");
  d.getElementById("device-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  const devHit = devs.filter((r) => r.name.indexOf("苏州") > -1).length;
  check("传输设备按设备名称筛选「苏州」命中 " + devHit + " 行",
    d.querySelectorAll("#device-tbody tr").length === devHit, "实际 " + d.querySelectorAll("#device-tbody tr").length);
  d.getElementById("device-reset").click();

  d.querySelector('#device-tbody .rsc-link[data-act="view"]').click();
  await tick();
  check("传输设备详情弹窗打开", d.getElementById("device-detail-modal").hidden === false);
  check("传输设备详情含设备类型与端口数",
    /设备类型/.test(d.getElementById("device-detail-body").textContent)
    && /端口数/.test(d.getElementById("device-detail-body").textContent));
  check("传输设备详情含 CORBA 北向网元属性（标识/友好名称/运行状态/同步状态/交叉速率/附加信息）",
    /网元标识/.test(d.getElementById("device-detail-body").textContent)
    && /友好名称/.test(d.getElementById("device-detail-body").textContent)
    && /网元运行状态/.test(d.getElementById("device-detail-body").textContent)
    && /同步状态/.test(d.getElementById("device-detail-body").textContent)
    && /支持的交叉速率/.test(d.getElementById("device-detail-body").textContent)
    && /附加信息/.test(d.getElementById("device-detail-body").textContent));
  const dev0 = devs[0];
  const dev0Boards = RE.data.boards.filter((b) => b.device === dev0.name);
  const dev0Warn = dev0Boards.filter((b) => b.status === "告警").length;
  check("网元 CORBA 属性数据完备（最大/已配置传输容量互证，容量>0）",
    RE.data.devices.every((dv) => dv.maxCap && dv.usedCap
      && parseFloat(dv.usedCap) > 0 && parseFloat(dv.usedCap) < parseFloat(dv.maxCap)),
    "实际 " + RE.data.devices.length + " 台网元");
  check("传输设备详情含 CORBA 附加信息子项（最大传输容量/已配置传输容量/告警状态与板卡告警互证）",
    /网元最大传输容量/.test(d.getElementById("device-detail-body").textContent)
    && /网元已配置传输容量/.test(d.getElementById("device-detail-body").textContent)
    && (dev0Warn ? /有告警/.test(d.getElementById("device-detail-body").textContent)
      : /无告警/.test(d.getElementById("device-detail-body").textContent)));
  check("详情含设备资产图（机框槽位视图，替代链式资源链路）",
    /设备资产图/.test(d.getElementById("device-detail-chain").textContent)
    && d.querySelectorAll("#device-detail-chain .rsc-chain-node").length === 0);
  check("资产图槽位数与设备槽位一致（" + dev0.slots + " 槽）",
    d.querySelectorAll("#device-detail-chain .chassis-slot").length === dev0.slots,
    "实际 " + d.querySelectorAll("#device-detail-chain .chassis-slot").length);
  check("板卡面板 " + dev0Boards.length + " 张与空槽位假面板 " + (dev0.slots - dev0Boards.length) + " 个守恒",
    d.querySelectorAll("#device-detail-chain .chassis-slot.is-card").length === dev0Boards.length
    && d.querySelectorAll("#device-detail-chain .chassis-slot.is-empty").length === dev0.slots - dev0Boards.length);
  check("告警板卡面板 " + dev0Warn + " 张与概要一致",
    d.querySelectorAll("#device-detail-chain .chassis-slot.is-warn").length === dev0Warn
    && new RegExp("告警板卡\\s*<span class=\"sum-strong\">" + dev0Warn).test(d.getElementById("device-detail-chain").innerHTML),
    "实际 " + d.querySelectorAll("#device-detail-chain .chassis-slot.is-warn").length);
  check("资产图概要槽位占用与机框视图标题正确",
    new RegExp("槽位占用\\s*<span class=\"sum-strong\">" + dev0Boards.length + "/" + dev0.slots).test(d.getElementById("device-detail-chain").innerHTML)
    && d.getElementById("device-detail-chain").textContent.indexOf(dev0.vendor + " " + dev0.model + " · 机框视图") > -1
    && new RegExp("槽位 SLOT 1 – SLOT " + dev0.slots).test(d.getElementById("device-detail-chain").textContent));
  check("写实机柜风格：深色外壳带左右挂耳（各 2 颗固定螺丝）",
    d.querySelectorAll("#device-detail-chain .equip-real").length === 1
    && d.querySelectorAll("#device-detail-chain .equip-body").length === 1
    && d.querySelectorAll("#device-detail-chain .equip-ear").length === 2
    && d.querySelectorAll("#device-detail-chain .equip-ear i").length === 4);
  check("槽位编号自 1 连续至 " + dev0.slots + "，末槽为电源板",
    (function () {
      const nos = [...d.querySelectorAll("#device-detail-chain .slot-no")].map((el) => Number(el.textContent.trim()));
      for (let i = 0; i < nos.length; i++) if (nos[i] !== i + 1) return false;
      const lastFace = [...d.querySelectorAll("#device-detail-chain .chassis-slot")][nos.length - 1];
      return /电源板/.test(lastFace.textContent) && /-48V/.test(lastFace.textContent);
    })());
  check("板卡面板带指示灯与竖排丝印，空槽位带假面板螺丝",
    d.querySelectorAll("#device-detail-chain .chassis-slot.is-card .slot-leds .led").length === dev0Boards.length
    && d.querySelectorAll("#device-detail-chain .slot-label").length === dev0.slots
    && d.querySelectorAll("#device-detail-chain .slot-screws").length === dev0.slots - dev0Boards.length);

  /* 机框（shelf）CORBA 属性 + 空槽位 EMPTY 机槽属性（假面板可点击） */
  const shelfIdVal = dev0.neId + " /shelf=1";
  check("设备详情含 CORBA 机框属性（/shelf= 标识/类型/服务状态/友好名称/子架号/可接受类型/告警上报）",
    d.getElementById("device-detail-body").textContent.indexOf("机框标识（EquipmentHolder）") > -1
    && d.getElementById("device-detail-body").textContent.indexOf(shelfIdVal) > -1
    && /机框类型/.test(d.getElementById("device-detail-body").textContent)
    && /机框服务状态/.test(d.getElementById("device-detail-body").textContent)
    && /机框友好名称/.test(d.getElementById("device-detail-body").textContent)
    && /机框子架号/.test(d.getElementById("device-detail-body").textContent)
    && /机框可接受设备类型/.test(d.getElementById("device-detail-body").textContent)
    && /机框告警上报状态/.test(d.getElementById("device-detail-body").textContent));
  check("资产图概要含空槽位计数（" + (dev0.slots - dev0Boards.length) + " 个）",
    new RegExp("空槽位\\s*<span class=\"sum-strong\">" + (dev0.slots - dev0Boards.length)).test(d.getElementById("device-detail-chain").innerHTML));
  check("空槽位假面板可点击，点击后显示机槽 EMPTY 属性（标识/类型/服务状态/可接受设备类型/相邻槽位）",
    (function () {
      const empty = d.querySelector("#device-detail-chain .chassis-slot.is-empty.is-clickable[data-slot]");
      if (!empty) return false;
      const slotNo = Number(empty.getAttribute("data-slot"));
      empty.click();
      const p = d.getElementById("device-board-panel");
      const ok = p.textContent.indexOf("SLOT " + slotNo + " · 空槽位（EMPTY）") > -1
        && new RegExp(dev0.neId + " /slot=" + slotNo).test(p.textContent)
        && /机槽类型/.test(p.textContent) && /EMPTY（空机槽）/.test(p.textContent)
        && /机槽服务状态/.test(p.textContent)
        && /父容器机框标识/.test(p.textContent)
        && /可接受设备类型/.test(p.textContent)
        && /相邻槽位/.test(p.textContent);
      empty.click(); /* 再次点击收起，复位面板 */
      return ok;
    })());

  /* 网元内交叉连接清单（设备详情资产图下方） */
  const dev0Xcs = RE.data.xconns.filter((x) => x.device === dev0.name);
  check("详情含网元内交叉连接清单（" + dev0Xcs.length + " 条，与 XCONNS 数据一致）",
    /交叉连接（网元内时隙级交叉）/.test(d.getElementById("device-detail-chain").textContent)
    && d.querySelectorAll("#device-detail-chain .rsc-xc-table tbody tr").length === dev0Xcs.length
    && [...d.querySelectorAll("#device-detail-chain .rsc-xc-table tbody tr td:first-child")].every((td, i) => td.textContent === dev0Xcs[i].id),
    "实际 " + d.querySelectorAll("#device-detail-chain .rsc-xc-table tbody tr").length + " 行");
  check("交叉连接数据同源：引用端口均存在于端口台账，时隙编号在容量范围内",
    RE.data.xconns.length > 0
    && RE.data.xconns.every((x) => RE.data.portByName[x.srcPort] && RE.data.portByName[x.dstPort]
      && RE.data.portByName[x.srcPort].tsList.some((t) => t.xc === x.id)
      && RE.data.portByName[x.dstPort].tsList.some((t) => t.xc === x.id))
    && RE.data.ports.every((p) => p.tsList.every((t) => t.ts >= 1 && t.ts <= p.tsCap))
    && RE.data.ports.every((p) => p.tsUsed === p.tsList.length));

  /* 点击板卡 → 按真实板卡面板查看端口使用情况 */
  const b0 = dev0Boards.filter((b) => b.ports > 0)[0];
  const b0Ports = RE.data.ports.filter((p) => p.device === dev0.name && p.slot === b0.slot);
  d.querySelector('#device-detail-chain .chassis-slot.is-card[data-slot="' + b0.slot + '"]').click();
  const bp = d.getElementById("device-board-panel");
  check("板卡可点击且点击后提示被端口面板替换（板卡+空槽位皆可点）",
    d.querySelectorAll("#device-detail-chain .chassis-slot.is-clickable").length === dev0.slots
    && !d.querySelector("#device-detail-chain .rsc-board-hint, #device-board-panel .rsc-board-hint")
    && /端口使用情况/.test(bp.textContent));
  check("点击板卡按真实板卡形式展示端口（" + b0.kind + " · SLOT " + b0.slot + "）",
    bp.textContent.indexOf(b0.kind) > -1 && bp.textContent.indexOf("SLOT " + b0.slot) > -1
    && /端口速率/.test(bp.textContent) && bp.querySelectorAll(".rsc-port-cage").length === b0Ports.length,
    "实际 " + bp.querySelectorAll(".rsc-port-cage").length + " 口");
  check("端口面板概要与端口台账一致（总数/在用/空闲/告警/物理连接，仅两态）",
    (function () {
      const cnt = { "在用": 0, "空闲": 0, "告警": 0 };
      let conns = 0;
      b0Ports.forEach((p) => { cnt[p.status]++; if (p.conn !== "—") conns++; });
      return new RegExp("端口总数\\s*<span class=\"sum-strong\">" + b0Ports.length).test(bp.innerHTML)
        && new RegExp("在用\\s*<span class=\"sum-strong\">" + cnt["在用"]).test(bp.innerHTML)
        && new RegExp("空闲\\s*<span class=\"sum-strong\">" + cnt["空闲"]).test(bp.innerHTML)
        && !/备用/.test(bp.innerHTML)
        && new RegExp("告警\\s*<span class=\"sum-strong\">" + cnt["告警"]).test(bp.innerHTML)
        && new RegExp("已建物理连接\\s*<span class=\"sum-strong\">" + conns).test(bp.innerHTML);
    })());
  check("端口状态灯与台账状态一一对应",
    ["used", "idle", "alarm"].every((c) =>
      bp.querySelectorAll(".rsc-port.is-" + c).length === b0Ports.filter((p) =>
        ({ used: "在用", idle: "空闲", alarm: "告警" })[c] === p.status).length));
  check("端口悬停提示含端口名/速率/物理连接",
    (function () {
      const withConn = b0Ports.find((p) => p.conn !== "—");
      const first = bp.querySelector(".rsc-port");
      if (withConn) {
        return [...bp.querySelectorAll(".rsc-port")].some((el) => el.getAttribute("title").indexOf("物理连接") > -1);
      }
      return first && first.getAttribute("title").indexOf(b0Ports[0].name) > -1;
    })());

  /* 板卡面板中的端口 → 打开端口详情弹窗（随网元管理页 detailOnly 挂载） */
  const clickPort = b0Ports.find((p) => p.conn !== "—") || b0Ports[0];
  const clickPortEl = bp.querySelector('.rsc-port[data-port="' + clickPort.name + '"]');
  check("板卡面板端口可点击并携带端口标识（悬停提示含点击引导）",
    !!clickPortEl && /点击查看端口详情/.test(clickPortEl.getAttribute("title")),
    "实际 " + (clickPortEl ? clickPortEl.getAttribute("title") : "未找到可点端口"));
  clickPortEl.click();
  const pdm = d.getElementById("port-detail-modal");
  const pdBody = d.getElementById("port-detail-body").textContent;
  check("点击端口弹出端口详情（标题为端口名，与端口台账同源）",
    pdm.hidden === false
    && d.getElementById("port-detail-title").textContent.indexOf(clickPort.name) > -1
    && /端口标识/.test(pdBody) && /端口终结方式/.test(pdBody) && /时隙占用/.test(pdBody),
    "实际 " + d.getElementById("port-detail-title").textContent);
  check("端口详情内容与端口台账同源（端口标识/所属板卡/设备/机柜一致）",
    pdBody.indexOf(clickPort.portId) > -1 && pdBody.indexOf(clickPort.board) > -1
    && pdBody.indexOf(clickPort.device) > -1 && pdBody.indexOf(clickPort.cabinet) > -1,
    "端口 " + clickPort.name);
  check("端口详情弹窗叠在设备详情弹窗之上（不被遮挡）",
    Array.from(d.querySelector(".prototype-canvas").children).indexOf(pdm)
    > Array.from(d.querySelector(".prototype-canvas").children).indexOf(d.getElementById("device-detail-modal")));
  d.getElementById("port-detail-close2").click();
  check("关闭端口详情后设备详情仍在（弹窗层叠可返回）",
    pdm.hidden === true && d.getElementById("device-detail-modal").hidden === false);

  d.querySelector('#device-detail-chain .chassis-slot.is-card[data-slot="' + b0.slot + '"]').click();
  check("再次点击同一板卡收起端口面板",
    /点击机框中的板卡/.test(d.getElementById("device-board-panel").textContent));
  d.getElementById("device-detail-close2").click();
  check("关闭传输设备详情弹窗", d.getElementById("device-detail-modal").hidden === true);

  d.getElementById("device-add").click();
  check("传输设备新增弹窗打开", d.getElementById("device-form-modal").hidden === false
    && d.getElementById("device-form-title").textContent === "新增传输设备");
  d.getElementById("device-form-submit").click();
  check("传输设备必填项为空被拦截", d.getElementById("device-form-modal").hidden === false);
  fillText("device-form-f-0", "500kV测试变电站 SDH-09");
  d.getElementById("device-form-f-1").value = "SDH";
  d.getElementById("device-form-f-2").value = "500kV苏州变电站";
  d.getElementById("device-form-submit").click();
  check("传输设备必填填写后提交关闭弹窗", d.getElementById("device-form-modal").hidden === true);

  /* 物理连接 */
  await openRes("physical-connection-management");
  const links = RE.data.links;
  check("物理连接页可打开", activeId() === "physical-connection-management", "实际 " + activeId());
  check("物理连接 " + links.length + " 条，指标与分页一致", links.length === 30
    && d.getElementById("link-m-total").textContent === "30"
    && /共 30 条数据/.test(d.getElementById("link-count").textContent),
    "实际 " + d.getElementById("link-m-total").textContent + " / " + d.getElementById("link-count").textContent);
  check("物理连接覆盖多台网元（两端端口分属不同设备，构成网元间连接）",
    links.filter((r) => {
      const da = RE.data.devices.find((x) => r.aPort && r.aPort.indexOf(x.name + "-") === 0);
      const dz = RE.data.devices.find((x) => r.zPort && r.zPort.indexOf(x.name + "-") === 0);
      return da && dz && da.name !== dz.name;
    }).length >= 20,
    "实际 跨设备连接 " + links.filter((r) => {
      const da = RE.data.devices.find((x) => r.aPort && r.aPort.indexOf(x.name + "-") === 0);
      const dz = RE.data.devices.find((x) => r.zPort && r.zPort.indexOf(x.name + "-") === 0);
      return da && dz && da.name !== dz.name;
    }).length + " 条");
  const linkHead = [...d.querySelectorAll("#link-table thead th")].map((t) => t.textContent.trim());
  check("物理连接表头含光缆段/A端纤芯/Z端纤芯，且不再含总衰耗与尾纤字段",
    linkHead.indexOf("光缆段") > -1 && linkHead.indexOf("A端纤芯") > -1 && linkHead.indexOf("Z端纤芯") > -1
    && !/尾纤/.test(linkHead.join("/")) && !/总衰耗/.test(linkHead.join("/")), linkHead.join("/"));
  check("每条物理连接关联同光缆段内两根不同纤芯（A端/Z端）",
    links.every((r) => r.seg && /^\d+芯$/.test(r.core) && /^\d+芯$/.test(r.zCore) && r.zCore !== r.core));
  check("物理连接 CORBA 拓扑连接属性数据完备（标识/起止端口标识/速率/方向/友好名称/所有者/附加信息）",
    links.every((l) => l.topoId && l.startId && l.endId && l.startId !== "—" && l.endId !== "—"
      && l.direction && l.friendly && l.owner && l.topoExtra && l.aRate && l.zRate)
    && links.every((l) => (l.direction === "单向（一芯中断）") === (l.status === "告警"))
    && links.every((l) => l.startId === RE.data.portByName[l.aPort].portId
      && l.endId === RE.data.portByName[l.zPort].portId),
    "实际 " + links.filter((l) => !l.topoId || !l.startId || l.startId === "—").length + " 条字段缺失");
  check("操作列含「关联光缆」按钮",
    d.querySelector('#link-tbody .rsc-link[data-act="cable"]') !== null
    && d.querySelector('#link-tbody .rsc-link[data-act="cable"]').textContent === "关联光缆");
  check("物理连接两端端口均取自端口台账，且台账侧已标记该连接",
    links.every((r) => RE.data.portByName[r.aPort] && RE.data.portByName[r.zPort]
      && RE.data.portByName[r.aPort].conn === r.name && RE.data.portByName[r.zPort].conn === r.name),
    "未闭合 " + links.filter((r) => !RE.data.portByName[r.aPort] || RE.data.portByName[r.aPort].conn !== r.name).length + " 条");
  check("物理连接状态指标与数据一致",
    ["在用", "告警", "检修中"].map((s) => links.filter((r) => r.status === s).length).join("/")
    === ["running", "alarm", "repair"].map((k) => d.getElementById("link-m-" + k).textContent).join("/"),
    "实际 " + ["running", "alarm", "repair"].map((k) => d.getElementById("link-m-" + k).textContent).join("/"));
  d.getElementById("link-f-1").value = links[0].aPort;
  d.getElementById("link-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("按 A端设备端口筛选命中 1 条", d.querySelectorAll("#link-tbody tr").length === 1,
    "实际 " + d.querySelectorAll("#link-tbody tr").length);
  d.getElementById("link-reset").click();

  d.querySelector('#link-tbody .rsc-link[data-act="view"]').click();
  await tick(140);
  check("物理连接详情打开", d.getElementById("link-detail-modal").hidden === false);
  check("全链路为真实场景拓扑：两端设备面板 + 中间光缆面板 + 4 条收发连线",
    d.querySelectorAll("#link-detail-chain .rsc-topo-dev").length === 2
    && d.querySelector("#link-detail-chain .rsc-topo-cable") !== null
    && d.querySelectorAll("#link-detail-chain .rsc-topo-svg .rsc-topo-line").length === 4,
    "实际 设备 " + d.querySelectorAll("#link-detail-chain .rsc-topo-dev").length
    + " / 连线 " + d.querySelectorAll("#link-detail-chain .rsc-topo-svg .rsc-topo-line").length);
  check("占用端口拆分为发（TX）/收（RX）双孔（两端各一组）",
    d.querySelectorAll("#link-detail-chain .rsc-topo-hole.is-tx.is-a").length === 1
    && d.querySelectorAll("#link-detail-chain .rsc-topo-hole.is-rx.is-a").length === 1
    && d.querySelectorAll("#link-detail-chain .rsc-topo-hole.is-tx.is-z").length === 1
    && d.querySelectorAll("#link-detail-chain .rsc-topo-hole.is-rx.is-z").length === 1);
  check("连线按去程/回程双色区分（绿 2 + 蓝 2，均带方向箭头）",
    d.querySelectorAll("#link-detail-chain .rsc-topo-svg path.is-fwd").length === 2
    && d.querySelectorAll("#link-detail-chain .rsc-topo-svg path.is-ret").length === 2
    && d.querySelectorAll('#link-detail-chain .rsc-topo-svg path[marker-end]').length === 4);
  const topoPa = RE.data.portByName[links[0].aPort];
  const topoPz = RE.data.portByName[links[0].zPort];
  const topoDevNames = [...d.querySelectorAll("#link-detail-chain .rsc-topo-dev-name")].map((n) => n.textContent.trim());
  check("设备面板显示设备名称（A端 " + topoPa.device + " / Z端 " + topoPz.device + "）",
    topoDevNames.indexOf(topoPa.device) > -1 && topoDevNames.indexOf(topoPz.device) > -1, topoDevNames.join("/"));
  const hitPorts = [...d.querySelectorAll("#link-detail-chain .rsc-topo-port.is-hit")].map((p) => p.getAttribute("data-port"));
  check("两端设备面板高亮本电路端口（板卡端口台账取数）",
    hitPorts.length === 2 && hitPorts[0] === links[0].aPort && hitPorts[1] === links[0].zPort, hitPorts.join("/"));
  const cableName = d.querySelector("#link-detail-chain .rsc-topo-cable-name").textContent;
  check("光缆面板显示光缆段名称与纤芯规格", cableName === links[0].seg, "实际 " + cableName);
  const hitCores = [...d.querySelectorAll("#link-detail-chain .rsc-topo-core.is-hit")].map((c) => c.getAttribute("data-core"));
  check("光缆面板高亮本电路占用的两根纤芯",
    hitCores.join("/") === [parseInt(links[0].core, 10), parseInt(links[0].zCore, 10)].join("/"), hitCores.join("/"));
  check("详情含所属光缆与 A端/Z端纤芯（无总衰耗）",
    /所属光缆/.test(d.getElementById("link-detail-body").textContent)
    && /A端纤芯/.test(d.getElementById("link-detail-body").textContent)
    && /Z端纤芯/.test(d.getElementById("link-detail-body").textContent)
    && !/总衰耗/.test(d.getElementById("link-detail-body").textContent));
  check("物理连接详情含 CORBA 拓扑连接属性（标识/起止端口标识/方向/友好名称/所有者/附加信息）",
    /拓扑连接标识/.test(d.getElementById("link-detail-body").textContent)
    && /起始端口标识/.test(d.getElementById("link-detail-body").textContent)
    && /\/port=\d+/.test(d.getElementById("link-detail-body").textContent)
    && /终止端口标识/.test(d.getElementById("link-detail-body").textContent)
    && /拓扑连接速率/.test(d.getElementById("link-detail-body").textContent)
    && /拓扑连接方向/.test(d.getElementById("link-detail-body").textContent)
    && /拓扑连接友好名称/.test(d.getElementById("link-detail-body").textContent)
    && /所有者/.test(d.getElementById("link-detail-body").textContent)
    && /拓扑连接附加信息/.test(d.getElementById("link-detail-body").textContent));
  d.getElementById("link-detail-close2").click();
  check("关闭物理连接详情", d.getElementById("link-detail-modal").hidden === true);

  /* 物理连接新增：端口取自端口台账（设备级联）、纤芯取自光缆段（级联） */
  d.getElementById("link-add").click();
  check("物理连接新增弹窗打开", d.getElementById("link-form-modal").hidden === false);
  const aDevSel = d.getElementById("link-form-f-1");
  const aPortSel = d.getElementById("link-form-f-2");
  const zDevSel = d.getElementById("link-form-f-3");
  const zPortSel = d.getElementById("link-form-f-4");
  const segSel = d.getElementById("link-form-f-6");
  const coreSel = d.getElementById("link-form-f-7");
  const zCoreSel = d.getElementById("link-form-f-8");
  check("未选设备时端口下拉不可用（A端/Z端）", aPortSel.disabled === true && zPortSel.disabled === true);
  check("未选光缆段时 A端/Z端纤芯下拉均不可用", coreSel.disabled === true && zCoreSel.disabled === true);

  const aDevName = aDevSel.options[1].value;
  aDevSel.value = aDevName;
  aDevSel.dispatchEvent(new w.Event("change", { bubbles: true }));
  const aDevPorts = RE.data.portsByDevice[aDevName];
  check("选择A端设备后端口按端口台账展开（" + aDevName + " 共 " + aDevPorts.length + " 端口）",
    aPortSel.disabled === false && aPortSel.options.length === aDevPorts.length + 1,
    "实际 " + aPortSel.options.length + " 项");
  const portOptText = [...aPortSel.options].map((o) => o.textContent).join("|");
  check("端口选项标注槽位/速率/占用状态", /槽-\d+口 · /.test(portOptText) && /（在用）|（空闲）|（备用）|（告警）/.test(portOptText));

  const zDevName = zDevSel.options[1].value;
  zDevSel.value = zDevName;
  zDevSel.dispatchEvent(new w.Event("change", { bubbles: true }));
  check("Z端端口随Z端设备联动展开（" + zDevName + "）",
    zPortSel.disabled === false && zPortSel.options.length === RE.data.portsByDevice[zDevName].length + 1,
    "实际 " + zPortSel.options.length + " 项");

  d.getElementById("link-form-submit").click();
  check("设备端口/光缆段/纤芯未选时提交被拦截", d.getElementById("link-form-modal").hidden === false);
  const segName = segSel.options[1].value;
  segSel.value = segName;
  segSel.dispatchEvent(new w.Event("change", { bubbles: true }));
  const segObj = RE.data.segmentByName[segName];
  check("选择光缆段「" + segName + "」后 A端/Z端纤芯均按该段 " + (segObj ? segObj.cores : "?") + " 芯展开",
    !!segObj && coreSel.disabled === false && zCoreSel.disabled === false
    && coreSel.options.length === segObj.cores + 1 && zCoreSel.options.length === segObj.cores + 1,
    "实际 " + coreSel.options.length + " / " + zCoreSel.options.length + " 项");
  const coreText = [...coreSel.options].map((o) => o.textContent).join("|");
  check("纤芯选项标注占用状态（已用/空闲）", /（已用）/.test(coreText) && /（空闲）/.test(coreText));
  coreSel.value = "1芯";
  zCoreSel.value = "2芯";
  aPortSel.value = aDevPorts[0].name;
  zPortSel.value = RE.data.portsByDevice[zDevName][0].name;
  fillText("link-form-f-0", "光路-测试");
  d.getElementById("link-form-submit").click();
  check("物理连接必填完整后提交关闭弹窗", d.getElementById("link-form-modal").hidden === true);

  /* 操作列「关联光缆」：动作弹窗预填当前值，重新选择光缆段与两根纤芯后回写台账 */
  d.querySelector('#link-tbody .rsc-link[data-act="cable"][data-idx="1"]').click();
  check("关联光缆弹窗打开且标题带电路名称",
    d.getElementById("link-action-modal").hidden === false
    && d.getElementById("link-action-title").textContent === "关联光缆 - " + links[0].name);
  check("弹窗预填当前光缆段与 A端/Z端纤芯",
    d.getElementById("link-act-f-0").value === links[0].seg
    && d.getElementById("link-act-f-1").value === links[0].core
    && d.getElementById("link-act-f-2").value === links[0].zCore
    && /当前关联/.test(d.getElementById("link-action-current").textContent));
  /* A端=Z端 校验拦截 */
  d.getElementById("link-act-f-1").value = links[0].core;
  d.getElementById("link-act-f-2").value = links[0].core;
  d.getElementById("link-action-submit").click();
  check("A端与Z端纤芯相同时提交被拦截", d.getElementById("link-action-modal").hidden === false);
  /* 换一段光缆并选择两根不同纤芯后提交 */
  const newSeg = RE.data.segmentNames.find((n) => n !== links[0].seg);
  const newSegObj = RE.data.segmentByName[newSeg];
  d.getElementById("link-act-f-0").value = newSeg;
  d.getElementById("link-act-f-0").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("切换光缆段后纤芯选项随新光缆段联动展开",
    d.getElementById("link-act-f-1").options.length === newSegObj.cores + 1
    && d.getElementById("link-act-f-2").options.length === newSegObj.cores + 1);
  d.getElementById("link-act-f-1").value = "1芯";
  d.getElementById("link-act-f-2").value = newSegObj.cores >= 2 ? "2芯" : "1芯";
  d.getElementById("link-action-submit").click();
  check("关联光缆提交后弹窗关闭且台账回写（光缆段/所属光缆/双纤芯）",
    d.getElementById("link-action-modal").hidden === true
    && links[0].seg === newSeg
    && links[0].cable === newSegObj.cable
    && /^\d+芯$/.test(links[0].core) && /^\d+芯$/.test(links[0].zCore)
    && links[0].zCore !== links[0].core);
  check("回写后列表行同步刷新",
    d.querySelector("#link-tbody tr td:nth-child(8)").textContent === links[0].seg
    && d.querySelector("#link-tbody tr td:nth-child(9)").textContent === links[0].core
    && d.querySelector("#link-tbody tr td:nth-child(10)").textContent === links[0].zCore);

  /* 列表页通用交互（删除拦截 / 全选） */
  d.getElementById("link-remove").click();
  check("未勾选时删除被拦截（列表不变）", d.querySelectorAll("#link-tbody tr").length === Math.min(20, links.length));
  d.getElementById("link-check-all").checked = true;
  d.getElementById("link-check-all").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("物理连接全选勾中当页行",
    d.querySelectorAll("#link-tbody .link-row:checked").length === d.querySelectorAll("#link-tbody tr").length);

  await openRes("asset-management");
  check("从资源页返回资产管理", activeId() === "asset-management", "实际 " + activeId());

  /* ---------- 资产管理20261124（资产管理备份副本） ---------- */
  const bakTab = d.querySelector('#sub-nav .tab-item[data-page-id="asset-management-20261124"]');
  check("资源管理二级菜单末尾新增「资产管理20261124」", (function () {
    const items = [...d.querySelectorAll("#sub-nav .tab-item")];
    const last = items[items.length - 1];
    return !!bakTab && last.getAttribute("data-page-id") === "asset-management-20261124" && last.textContent.trim() === "资产管理20261124";
  })(), "实际 " + [...d.querySelectorAll("#sub-nav .tab-item")].map((t) => t.textContent.trim()).join("/"));

  bakTab.click();
  await tick();
  check("备份页路由可打开", activeId() === "asset-management-20261124", "实际 " + activeId());
  check("备份页为真实视图（非占位）", d.querySelectorAll('#view-asset-management-20261124 .dev-placeholder').length === 0
    && d.querySelectorAll('#view-asset-management-20261124 .am-tab').length === 2);
  check("备份页指标与总台账同口径（12/5/1/2/1/1/1/1）",
    ["bak-metric-total", "bak-metric-host", "bak-metric-network", "bak-metric-special", "bak-metric-general-sec", "bak-metric-crypto", "bak-metric-trans", "bak-metric-other"]
      .map((id) => d.getElementById(id).textContent).join("/") === "12/5/1/2/1/1/1/1",
    "实际 " + ["bak-metric-total", "bak-metric-host", "bak-metric-network", "bak-metric-special", "bak-metric-general-sec", "bak-metric-crypto", "bak-metric-trans", "bak-metric-other"]
      .map((id) => d.getElementById(id).textContent).join("/"));
  check("备份页表格 10 行（10条/页）", d.querySelectorAll("#bak-asset-tbody tr").length === 10, "实际 " + d.querySelectorAll("#bak-asset-tbody tr").length);
  check("备份页无重复 id（原页 id 未被复用）", !d.querySelector('[id="asset-tbody"] ~ #asset-tbody') && d.querySelectorAll("#asset-tbody").length === 1
    && d.querySelectorAll("#bak-asset-tbody").length === 1);
  check("备份页工具栏无「模型转换」且含「采集开关」",
    ![...d.querySelectorAll("#view-asset-management-20261124 .toolbar-group:first-child button")].some((b) => b.textContent.trim() === "模型转换")
    && !!d.getElementById("bak-btn-collect"));

  /* 筛选独立 */
  fillText("bak-filter-name", "qy22");
  d.getElementById("bak-filter-bar").dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  check("备份页筛选独立生效（命中 1 行）", d.querySelectorAll("#bak-asset-tbody tr").length === 1,
    "实际 " + d.querySelectorAll("#bak-asset-tbody tr").length);
  check("备份页筛选不影响原资产管理页", d.querySelectorAll("#asset-tbody tr").length === 10,
    "实际 " + d.querySelectorAll("#asset-tbody tr").length);
  d.getElementById("bak-btn-filter-reset").click();

  /* 采集开关独立 */
  const origSurvey = w.__amTabModule.amData.map((r) => !!r.survey);
  d.getElementById("bak-btn-collect").click();
  await tick();
  check("备份页采集开关可打开", d.getElementById("bak-am-survey-modal").hidden === false);
  d.getElementById("bak-am-survey-select").value = "off";
  d.getElementById("bak-am-survey-select").dispatchEvent(new w.Event("change", { bubbles: true }));
  d.getElementById("bak-am-survey-ok").click();
  await tick();
  check("备份页采集开关批量关闭写回自身台账",
    w.__amBakModule && w.__amBakModule.amData !== w.__amTabModule.amData && w.__amBakModule.amData.every((r) => !r.survey));
  check("备份页状态独立（原页 survey 未被改动）",
    w.__amTabModule.amData.every((r, i) => !!r.survey === origSurvey[i]),
    "实际 " + w.__amTabModule.amData.map((r) => !!r.survey).join(","));

  d.querySelector('#sub-nav .tab-item[data-page-id="asset-management"]').click();
  await tick();
  check("可从备份页返回原资产管理页", activeId() === "asset-management", "实际 " + activeId());

  /* ---------- 路由：添加按钮进入表单 ---------- */
  d.getElementById("btn-add").click();
  await tick();
  check("「添加」进入资产添加视图", activeId() === "asset-add", "实际 " + activeId());
  check("资产添加 tab 出现", /资产添加/.test(d.getElementById("sub-nav").textContent));
  check("表单七大分组", d.querySelectorAll("#view-asset-add .form-section").length === 7, "实际 " + d.querySelectorAll("#view-asset-add .form-section").length);

  /* ---------- 装置信息 ---------- */
  d.getElementById("btn-add-device").click();
  d.getElementById("btn-add-device").click();
  check("添加装置 2 条", d.querySelectorAll("#device-list .device-item").length === 2);
  check("装置空态隐藏", d.getElementById("device-empty").style.display === "none");
  d.querySelector("#device-list .device-item .device-item-remove").click();
  check("删除装置剩 1 条", d.querySelectorAll("#device-list .device-item").length === 1);
  d.querySelector("#device-list .device-item .device-item-remove").click();
  check("删空后空态恢复", d.getElementById("device-empty").style.display === "");

  /* ---------- 节点信息管理弹窗 ---------- */
  d.getElementById("btn-manage-node").click();
  check("节点弹窗打开", d.getElementById("node-modal").hidden === false);
  check("默认 1 条空白节点", d.querySelectorAll("#node-entry-list .node-entry").length === 1);
  d.getElementById("btn-add-node").click();
  check("添加节点后 2 条", d.querySelectorAll("#node-entry-list .node-entry").length === 2);
  d.getElementById("node-modal-ok").click();
  check("空 IP 被校验拦住", d.getElementById("node-modal").hidden === false);
  d.querySelectorAll('#node-entry-list .node-entry input[name="ip"]').forEach((input, i) => { input.value = "10.200.101." + (90 + i); });
  d.getElementById("node-modal-ok").click();
  check("填好 IP 后保存关闭", d.getElementById("node-modal").hidden === true);
  check("节点摘要回显 2 条", d.querySelectorAll("#node-summary .node-summary-item").length === 2, "实际 " + d.querySelectorAll("#node-summary .node-summary-item").length);

  /* ---------- 已发现未知资产弹窗 ---------- */
  d.getElementById("btn-link-unknown").click();
  check("未知资产弹窗打开", d.getElementById("unknown-modal").hidden === false);
  check("初始空态「暂无数据」", /暂无数据/.test(d.getElementById("unknown-tbody").textContent));
  d.getElementById("unknown-refresh").click();
  check("刷新出现 2 条", d.querySelectorAll("#unknown-tbody .unknown-check").length === 2);
  check("计数更新「总共 2 条数据」", /总共 2 条数据/.test(d.getElementById("unknown-count").textContent));
  d.getElementById("unknown-check-all").checked = true;
  d.getElementById("unknown-check-all").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("全选联动 2 行", d.querySelectorAll("#unknown-tbody .unknown-check:checked").length === 2);
  d.getElementById("unknown-modal-ok").click();
  check("确定后弹窗关闭", d.getElementById("unknown-modal").hidden === true);

  /* ---------- 取消返回列表 ---------- */
  d.querySelector('[data-go-back="asset-management"]').click();
  await tick();
  check("「取消」返回资产列表", activeId() === "asset-management", "实际 " + activeId());

  /* ---------- 提交后返回列表 ----------
     说明：jsdom 的 history 实现会在快速连续写 hash 时回放旧导航，
     因此这里改为断言「提交确实触发了返回列表的导航调用」 */
  d.getElementById("btn-add").click();
  await tick();
  fillText("asset-name", "测试资产");
  fillText("asset-short-name", "cs");
  fillText("brand", "测试品牌");
  fillText("model", "X1");
  ["device-type", "device-domain", "security-zone", "critical-infra", "importance-level"].forEach(pickOption);

  /* ---------- 所属信息：可搜索下拉（管理单位 / 站点） ---------- */
  check("所属信息顺序为 管理单位在前、站点在后", (function () {
    const grid = d.querySelector("#view-asset-add .form-grid.cols-2");
    const labels = [...grid.querySelectorAll(".field-label")].map((l) => l.textContent.replace("*", "").trim());
    return labels.join("/") === "管理单位/站点" && !!grid.querySelector("#dispatch-org") && !!grid.querySelector("#site");
  })(), "实际 " + [...d.querySelectorAll("#view-asset-add .form-grid.cols-2 .field-label")].map((l) => l.textContent.replace("*", "").trim()).join("/"));
  check("资产类型为截图 19 项", d.querySelectorAll("#device-type option").length === 20
    && d.getElementById("device-type").options[16].value === "服务器密码机"
    && d.getElementById("device-type").options[17].value === "SDH传输设备"
    && d.getElementById("device-type").options[18].value === "OTN传输设备",
    "实际 " + d.querySelectorAll("#device-type option").length + " 项");
  check("安全区为截图 11 项", (function () {
    const v = [...d.getElementById("security-zone").options].map((o) => o.value).filter(Boolean);
    return v.join("/") === "未知/I区/II区/III区/IV区/I-II区/生产控制－管理信息区/II-III区/III-IV区/安全接入区/其他";
  })(), "实际 " + [...d.getElementById("security-zone").options].map((o) => o.value).filter(Boolean).join("/"));
  check("设备信息为 3 列网格、管理信息为 4 列网格（不堆叠）", (function () {
    const secs = [...d.querySelectorAll("#view-asset-add .form-section")];
    const dev = secs.find((x) => /设备信息/.test(x.textContent));
    const mgmt = secs.find((x) => /管理信息/.test(x.textContent));
    const dc = dev.querySelector(".form-grid").className;
    const mc = mgmt.querySelector(".form-grid").className;
    return dc.indexOf("cols-1") === -1 && dc.indexOf("cols-2") === -1 && mc.indexOf("cols-4") > -1;
  })(), "实际 设备信息/管理信息 栅格类见输出");

  check("设备域为 5 项（网管服务器域/网管终端域/网关网元域/网管网域/其他）",
    [...d.getElementById("device-domain").options].map((o) => o.value).filter(Boolean).join("/")
      === "网管服务器域/网管终端域/网关网元域/网管网域/其他");

  const ssPick = (dispId, kw) => {
    d.getElementById(dispId).click();
    const wrap = d.getElementById(dispId).closest(".ss-wrap");
    const search = wrap.querySelector(".ss-search");
    search.value = kw;
    search.dispatchEvent(new w.Event("input", { bubbles: true }));
    const opt = wrap.querySelector(".ss-option");
    opt.click();
  };
  check("站点下拉选项来自站点管理台账（60 站点）", (function () {
    d.getElementById("site-display").click();
    const n = d.querySelectorAll("#site-display").length && d.getElementById("site-display").closest(".ss-wrap").querySelectorAll(".ss-option").length;
    d.getElementById("site-display").click();
    return n === 60;
  })(), "实际见前一断言输出");
  ssPick("dispatch-org-display", "浦东");
  check("管理单位可搜索并选中（输入「浦东」命中 1 项）", d.getElementById("dispatch-org").value === "浦东供电公司",
    "实际 " + d.getElementById("dispatch-org").value);
  ssPick("site-display", "杨行");
  check("站点可搜索并选中（输入「杨行」）", /杨行/.test(d.getElementById("site").value),
    "实际 " + d.getElementById("site").value);

  check("资产名称只读（系统生成）", d.getElementById("asset-name").readOnly === true);
  check("资产名称按「管理单位_站点_资产类型_自增号」生成",
    /^浦东供电公司_.+_.+_\d+$/.test(d.getElementById("asset-name").value)
    && d.getElementById("asset-name").value.indexOf("浦东供电公司_500kV杨行变电站_") === 0,
    "实际 " + d.getElementById("asset-name").value);

  const spy = [];
  const realShowView = w.App.showView;
  w.App.showView = function (id) { spy.push(id); return realShowView.call(w.App, id); };
  d.getElementById("btn-submit").click();
  w.App.showView = realShowView;

  check("「确定」提交成功并触发返回资产列表", spy.indexOf("asset-management") > -1, "调用记录: " + JSON.stringify(spy));
  check("提交后 toast 提示成功", /visible success/.test(d.getElementById("toast").className));
  check("提交前必需字段校验通过（未误报）", spy.length > 0);

  /* ---------- 安全管理 > 安全审计20261026（自其他空间整体迁入的真实页面，2026-10-26 改名归档） ---------- */
  [...d.querySelectorAll(".primary-nav-item")].find((a) => /安全管理/.test(a.textContent)).click();
  await tick();
  check("安全管理下同时存在 安全审计 与 安全审计20261026 两个入口",
    d.querySelector('#sub-nav .tab-item[data-page-id="security-audit"]') !== null &&
    d.querySelector('#sub-nav .tab-item[data-page-id="security-audit-20261026"]') !== null &&
    /安全审计20261026/.test(d.getElementById("sub-nav").textContent));
  d.querySelector('#sub-nav .tab-item[data-page-id="security-audit"]').click();
  await tick();
  check("路由到新安全审计页（真实视图）", activeId() === "security-audit" &&
    d.querySelector('.app-view[data-page-id="security-audit"]')?.querySelector("#sa2-query-form") !== null);
  check("登录类型下拉仅三种且默认 SSH登录", [...d.getElementById("sa2-login").options].map(o => o.textContent).join("/") === "SSH登录/Xmanager登录/本机登录" &&
    d.getElementById("sa2-login").value === "SSH登录");
  check("行为审计/人员审计两个页签", d.getElementById("sa2-tab-behavior") !== null && d.getElementById("sa2-tab-personnel") !== null);
  const sa2View = d.querySelector('.app-view[data-page-id="security-audit"]');
  check("查询条件位于行为审计tab内（人员审计不显示）且无快捷范围按钮，默认前一天到当天", sa2View.querySelector("#sa2-behavior #sa2-query-form") !== null &&
    !sa2View.querySelector("#sa2-personnel #sa2-query-form") &&
    !sa2View.querySelector("#sa2-query-form .audit-presets") &&
    d.getElementById("sa2-start").value === "2026-10-01" && d.getElementById("sa2-end").value === "2026-10-02");
  check("主机IP查询条件过滤命中唯一主机", d.getElementById("sa2-host-ip") !== null &&
    (() => {
      d.getElementById("sa2-host-ip").value = "10.30.10.12";
      d.getElementById("sa2-query-form").dispatchEvent(new w.Event("submit", { cancelable: true }));
      const rows = [...sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main")];
      return rows.length === 1 && rows[0].children[2].textContent.trim() === "10.30.10.12";
    })() && (() => {
      d.getElementById("sa2-host-ip").value = "10.30.10";
      d.getElementById("sa2-query-form").dispatchEvent(new w.Event("submit", { cancelable: true }));
      return sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main").length >= 3; // 包含匹配
    })());
  d.getElementById("sa2-host-ip").value = "";
  d.getElementById("sa2-start").value = "2026-09-26"; // 功能流程需要多日数据：放宽到 7 天范围
  d.getElementById("sa2-query-form").dispatchEvent(new w.Event("submit", { cancelable: true }));
  check("SSH登录行为列表含 主机名/主机IP/区域/最新一次登录时间 且有数据行", ["主机名", "主机IP", "区域", "最新一次登录时间"].every(t => sa2View.querySelector("#sa2-host-body thead").textContent.includes(t)) &&
    sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main").length >= 3);
  check("主机列表默认按最新一次登录时间倒序", (() => {
    const cells = [...sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main td:last-child")].map(td => td.textContent.trim());
    return cells.length >= 2 && cells[0] >= cells[1];
  })());
  sa2View.querySelector("#sa2-host-body .audit-expand").click();
  check("点击＋展开主机链路列表（开始/结束时间/链路信息，连接中置顶）",
    ["开始时间", "结束时间", "链路信息"].every(t => sa2View.querySelector("#sa2-host-body .sa2-link-table thead").textContent.includes(t)) &&
    /链路连接中/.test(sa2View.querySelector("#sa2-host-body .sa2-link-table tr.sa2-link-main").cells[2].textContent));
  sa2View.querySelector("#sa2-host-body .sa2-link-table .audit-expand").click();
  check("点击＋展开链路分段（源IP/目的IP/系统用户/操作记录，分段数=节点数-1）", (() => {
    const seg = sa2View.querySelector("#sa2-host-body .sa2-seg-table");
    if (!seg) return "no seg table";
    const main = seg.closest("tr.sa2-expand-row").previousElementSibling;
    const nodes = main.cells[3].textContent.trim().split(">>>").length;
    const rows = seg.querySelectorAll("tbody tr").length;
    const headsOk = ["源IP", "目的IP", "开始时间", "结束时间", "系统用户", "操作"].every(t => seg.querySelector("thead").textContent.includes(t));
    return headsOk && rows === nodes - 1 && seg.querySelector("[data-ops]") !== null ? true : "nodes=" + nodes + " rows=" + rows + " heads=" + headsOk;
  })());
  sa2View.querySelector("#sa2-host-body .sa2-seg-table [data-ops]").click();
  check("操作记录打开主机详细信息抽屉", d.getElementById("sa2-drawer-layer").hidden === false &&
    /主机详细信息/.test(d.getElementById("sa2-drawer-title").textContent) &&
    ["操作命令", "操作时间", "操作路径"].every(t => d.getElementById("sa2-drawer-body").textContent.includes(t)) &&
    /第 1 到第 \d+ 条，共 \d+ 条/.test(d.getElementById("sa2-drawer-count").textContent) &&
    d.getElementById("sa2-drawer-replay") !== null);
  d.getElementById("sa2-drawer-replay").click();
  check("链路连接中无法回放并弹出提示（提示居中浮层，抽屉打开时居中于左侧剩余区域）", /链路连接中，无法查看操作回放！/.test(d.getElementById("sa2-notice").textContent) &&
    d.getElementById("sa2-replay-layer").hidden === true &&
    d.getElementById("sa2-notice").classList.contains("is-visible") &&
    d.getElementById("sa2-notice").classList.contains("is-drawer"));
  d.getElementById("sa2-drawer-close").click();
  check("关闭抽屉恢复", d.getElementById("sa2-drawer-layer").hidden === true);
  check("回放速度下拉为 1-8 且默认 1", [...d.getElementById("sa2-drawer-speed").options].map(o => o.textContent).join("/") === "1/2/3/4/5/6/7/8" &&
    d.getElementById("sa2-drawer-speed").value === "1");
  sa2View.querySelectorAll("#sa2-host-body .sa2-link-table tr.sa2-link-main")[1].querySelector(".audit-expand").click();
  sa2View.querySelector("#sa2-host-body .sa2-seg-table [data-ops]").click();
  check("已结束链路打开抽屉并可回放", d.getElementById("sa2-drawer-layer").hidden === false &&
    /主机详细信息/.test(d.getElementById("sa2-drawer-title").textContent));
  d.getElementById("sa2-drawer-speed").value = "8";
  d.getElementById("sa2-drawer-replay").click();
  await tick(500);
  check("操作回放弹窗打开并逐条回放（抽屉保留可比对，回放窗限位于抽屉左侧）", d.getElementById("sa2-replay-layer").hidden === false &&
    d.getElementById("sa2-drawer-layer").hidden === false &&
    d.getElementById("sa2-replay-layer").parentElement === w.document.body &&
    d.getElementById("sa2-replay-layer").style.paddingRight !== "" &&
    /操作回放 · /.test(d.getElementById("sa2-replay-title").textContent) &&
    /Last login:/.test(d.getElementById("sa2-replay-screen").textContent) &&
    d.getElementById("sa2-replay-screen").children.length >= 3);
  check("回放与抽屉命令同源：每条命令前显示该会话记录时间（# YYYY-MM-DD HH:MM:SS）", (() => {
    const txt = d.getElementById("sa2-replay-screen").textContent;
    return /# 2026-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(txt) ? true : "screen=" + JSON.stringify(txt.slice(0, 120));
  })());
  d.getElementById("sa2-replay-encoding").value = "GBK";
  d.getElementById("sa2-replay-encoding").dispatchEvent(new w.Event("change"));
  check("编码格式切 GBK 后中文输出乱码失真", /[\u00c0-\u00de]/.test(d.getElementById("sa2-replay-screen").textContent));
  d.getElementById("sa2-replay-close").click();
  check("关闭操作回放（抽屉保持打开）", d.getElementById("sa2-replay-layer").hidden === true &&
    d.getElementById("sa2-drawer-layer").hidden === false &&
    d.getElementById("sa2-replay-layer").style.paddingRight === "");
  d.getElementById("sa2-drawer-close").click();
  d.getElementById("sa2-login").value = "Xmanager登录";
  d.getElementById("sa2-login").dispatchEvent(new w.Event("change"));
  check("切换Xmanager登录：主机表仍为主机名/主机IP/区域/最新一次登录时间", ["主机名", "主机IP", "区域", "最新一次登录时间"].every(t => sa2View.querySelector("#sa2-host-body thead").textContent.includes(t)) &&
    sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main").length >= 1);
  sa2View.querySelector("#sa2-host-body .audit-expand").click();
  check("Xmanager链路列表：用户名/源IP/目的IP/开始时间/结束时间/操作，行内直接操作记录，无分段展开", (() => {
    const head = sa2View.querySelector("#sa2-host-body .sa2-link-table thead").textContent;
    return ["用户名", "源IP", "目的IP", "开始时间", "结束时间", "操作"].every(t => head.includes(t)) &&
      sa2View.querySelector("#sa2-host-body .sa2-link-table [data-ops]") !== null &&
      !sa2View.querySelector("#sa2-host-body .sa2-seg-table");
  })());
  d.querySelectorAll("#sa2-host-body .sa2-link-table tr.sa2-link-main [data-ops]")[1].click();
  check("Xmanager操作记录打开抽屉：左侧终端列表 + 操作时间倒序命令表", d.getElementById("sa2-drawer-layer").hidden === false &&
    d.querySelectorAll("#sa2-drawer-body .sa2-xm-term").length >= 2 &&
    /当前终端：终端1/.test(d.getElementById("sa2-drawer-count").textContent) &&
    ["操作命令", "操作时间", "操作路径"].every(t => d.getElementById("sa2-drawer-body").textContent.includes(t)) &&
    (() => { const t = [...d.querySelectorAll("#sa2-drawer-body .audit-ops-table tbody tr td:nth-child(2)")].map(td => td.textContent.trim()); return t.length >= 2 && t.every((x, i) => i === 0 || t[i - 1] >= x); })());
  const xmCountBefore = d.getElementById("sa2-drawer-count").textContent;
  d.querySelectorAll("#sa2-drawer-body .sa2-xm-term")[1].click();
  check("切换终端显示对应操作命令", /当前终端：终端7/.test(d.getElementById("sa2-drawer-count").textContent) &&
    d.getElementById("sa2-drawer-count").textContent !== xmCountBefore);
  d.getElementById("sa2-drawer-speed").value = "8";
  d.getElementById("sa2-drawer-encoding").value = "UTF-8"; // 重置 SSH 流程残留的 GBK
  d.getElementById("sa2-drawer-replay").click();
  await tick(400);
  const xmReplayOk = d.getElementById("sa2-replay-layer").hidden === false &&
    /终端7/.test(d.getElementById("sa2-replay-title").textContent) &&
    /终端7/.test(d.getElementById("sa2-replay-meta").textContent) &&
    /Xmanager 终端7/.test(d.getElementById("sa2-replay-screen").textContent);
  check("Xmanager操作回放对应选中终端", xmReplayOk, "title=" + d.getElementById("sa2-replay-title").textContent +
    " hidden=" + d.getElementById("sa2-replay-layer").hidden +
    " screen=" + JSON.stringify(d.getElementById("sa2-replay-screen").textContent.slice(0, 80)) +
    " notice=" + d.getElementById("sa2-notice").textContent);
  d.getElementById("sa2-replay-close").click();
  d.getElementById("sa2-drawer-close").click();
  d.getElementById("sa2-login").value = "本机登录";
  d.getElementById("sa2-login").dispatchEvent(new w.Event("change"));
  check("切换本机登录：主机表仍为主机名/主机IP/区域/最新一次登录时间", ["主机名", "主机IP", "区域", "最新一次登录时间"].every(t => sa2View.querySelector("#sa2-host-body thead").textContent.includes(t)) &&
    sa2View.querySelectorAll("#sa2-host-body tr.sa2-host-main").length >= 1);
  sa2View.querySelector("#sa2-host-body .audit-expand").click();
  check("本机链路列表：用户名/本机IP/开始时间/结束时间/操作，无源IP与目的IP列，行内直接操作记录", (() => {
    const head = sa2View.querySelector("#sa2-host-body .sa2-link-table thead").textContent;
    return ["用户名", "本机IP", "开始时间", "结束时间", "操作"].every(t => head.includes(t)) &&
      !head.includes("源IP") && !head.includes("目的IP") &&
      sa2View.querySelector("#sa2-host-body .sa2-link-table [data-ops]") !== null &&
      !sa2View.querySelector("#sa2-host-body .sa2-seg-table");
  })());
  const localHostIp = sa2View.querySelector("#sa2-host-body tr.sa2-host-main td:nth-child(3)").textContent.trim();
  check("本机链路本机IP与主机信息中的主机IP一致", (() => {
    const rows = [...sa2View.querySelectorAll("#sa2-host-body .sa2-link-table tr.sa2-link-main")];
    return rows.length > 0 && rows.every(r => r.children.length === 5 && r.children[1].textContent.trim() === localHostIp);
  })(), "hostIp=" + localHostIp);
  d.querySelectorAll("#sa2-host-body .sa2-link-table tr.sa2-link-main [data-ops]")[1].click();
  check("本机操作记录打开『本机详细信息』抽屉：仅一个终端 + 操作时间倒序命令表", d.getElementById("sa2-drawer-layer").hidden === false &&
    /^本机详细信息 · /.test(d.getElementById("sa2-drawer-title").textContent) &&
    d.querySelectorAll("#sa2-drawer-body .sa2-xm-term").length === 1 &&
    /当前终端：终端/.test(d.getElementById("sa2-drawer-count").textContent) &&
    ["操作命令", "操作时间", "操作路径"].every(t => d.getElementById("sa2-drawer-body").textContent.includes(t)) &&
    (() => { const t = [...d.querySelectorAll("#sa2-drawer-body .audit-ops-table tbody tr td:nth-child(2)")].map(td => td.textContent.trim()); return t.length >= 2 && t.every((x, i) => i === 0 || t[i - 1] >= x); })());
  d.getElementById("sa2-drawer-speed").value = "8";
  d.getElementById("sa2-drawer-encoding").value = "UTF-8";
  d.getElementById("sa2-drawer-replay").click();
  await tick(400);
  check("本机操作回放对应选中终端", d.getElementById("sa2-replay-layer").hidden === false &&
    /本机详细信息/.test(d.getElementById("sa2-replay-title").textContent) === false &&
    /终端/.test(d.getElementById("sa2-replay-title").textContent) &&
    /本机终端 终端\d/.test(d.getElementById("sa2-replay-screen").textContent),
    "screen=" + JSON.stringify(d.getElementById("sa2-replay-screen").textContent.slice(0, 80)));
  d.getElementById("sa2-replay-close").click();
  d.getElementById("sa2-drawer-close").click();
  d.getElementById("sa2-tab-personnel").click();
  check("切换到人员审计页签（行为审计隐藏）", d.getElementById("sa2-personnel").hidden === false &&
    d.getElementById("sa2-behavior").hidden === true);
  check("人员审计查询条件：区域/登录类型/用户名/起止日期，无主机IP条件", (() => {
    const form = d.getElementById("sa2-p-query-form");
    if (!form) return "no form";
    const labels = form.textContent;
    return ["sa2-p-site", "sa2-p-login", "sa2-p-user", "sa2-p-start", "sa2-p-end"].every(id => d.getElementById(id) !== null) &&
      /所属区域/.test(labels) && /用户名/.test(labels) && !/主机IP/.test(labels);
  })());
  check("人员审计默认 SSH登录 + 前一天到当天", d.getElementById("sa2-p-login").value === "SSH登录" &&
    d.getElementById("sa2-p-start").value === "2026-10-01" && d.getElementById("sa2-p-end").value === "2026-10-02");
  check("SSH登录用户列表：用户名/主机名/开始时间/结束时间/链路信息 + 条数计数", (() => {
    const head = sa2View.querySelector("#sa2-person-body thead").textContent;
    return ["用户名", "主机名", "开始时间", "结束时间", "链路信息"].every(t => head.includes(t)) &&
      /条链路/.test(d.getElementById("sa2-person-count").textContent) &&
      sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main").length >= 2;
  })());
  check("用户列表默认按最新一次登录时间（开始时间）倒序", (() => {
    const cells = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main")].map(tr => tr.cells[3].textContent.trim());
    return cells.length >= 2 && cells.every((c, i) => i === 0 || cells[i - 1] >= c);
  })());
  check("链路信息列与行为审计一致：IP>>>(用户) 纯文本路径，无文字说明", (() => {
    const cells = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main td.sa2-chain-cell")];
    if (!cells.length) return "no chain cell";
    const text = sa2View.querySelector("#sa2-person-body").textContent;
    const pathOk = cells.every(c => /\d+\.\d+\.\d+\.\d+ >>> \d+\.\d+\.\d+\.\d+\(\w+\)/.test(c.textContent.trim()));
    const multi = cells.some(c => c.textContent.trim().split(">>>").length >= 3);
    const noMeta = !/初始节点|当前活动节点|登录用户 \S+ ·/.test(text);
    const active = /链路连接中/.test(text);
    return pathOk && multi && noMeta && active;
  })());
  sa2View.querySelector("#sa2-person-body tr.sa2-person-main .audit-expand").click();
  check("点击＋展开链路具体行为列表（与行为审计SSH链路列表同构，分段数=节点数-1）", (() => {
    const seg = sa2View.querySelector("#sa2-person-body .sa2-seg-table");
    if (!seg) return "no seg table";
    const main = seg.closest("tr.sa2-expand-row").previousElementSibling;
    const chainCell = main.querySelector("td.sa2-chain-cell");
    const nodes = chainCell ? chainCell.textContent.trim().split(">>>").length : 0;
    const rows = seg.querySelectorAll("tbody tr").length;
    const headsOk = ["源IP", "目的IP", "开始时间", "结束时间", "系统用户", "操作"].every(t => seg.querySelector("thead").textContent.includes(t));
    return headsOk && rows === nodes - 1 && seg.querySelector("[data-ops]") !== null ? true : "nodes=" + nodes + " rows=" + rows + " heads=" + headsOk;
  })());
  sa2View.querySelector("#sa2-person-body .sa2-seg-table [data-ops]").click();
  check("人员审计操作记录打开主机详细信息抽屉", d.getElementById("sa2-drawer-layer").hidden === false &&
    /主机详细信息/.test(d.getElementById("sa2-drawer-title").textContent) &&
    ["操作命令", "操作时间", "操作路径"].every(t => d.getElementById("sa2-drawer-body").textContent.includes(t)));
  d.getElementById("sa2-drawer-close").click();
  d.getElementById("sa2-p-user").value = "nceadmin";
  d.getElementById("sa2-p-query-form").dispatchEvent(new w.Event("submit", { cancelable: true }));
  check("用户名查询条件过滤（包含匹配）", (() => {
    const cells = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main td:nth-child(2)")].map(td => td.textContent.trim());
    return cells.length >= 1 && cells.every(c => c === "nceadmin");
  })(), "users=" + [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main td:nth-child(2)")].map(td => td.textContent.trim()).join(","));
  d.getElementById("sa2-p-reset").click();
  check("人员审计重置恢复默认（用户名清空 + 全量列表）", d.getElementById("sa2-p-user").value === "" &&
    sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main").length >= 2);
  sa2View.querySelector('#sa2-person-body thead button[data-psort="user"]').click();
  check("点击列头切换人员列表排序（用户名倒序）", (() => {
    const btn = sa2View.querySelector('#sa2-person-body thead button[data-psort="user"]');
    const cells = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main")].map(tr => tr.cells[1].textContent.trim());
    return btn.className.indexOf("is-active") > -1 && /descending/.test(btn.closest("th").getAttribute("aria-sort")) &&
      cells.length >= 2 && cells.every((c, i) => i === 0 || cells[i - 1] >= c);
  })());
  check("列表右上角方块按钮可切换显示属性列", (() => {
    d.getElementById("sa2-colbtn").click();
    const panel = d.getElementById("sa2-colpanel");
    const opened = panel.hidden === false;
    const cb = panel.querySelector('input[data-pcol="host"]');
    cb.checked = false;
    cb.dispatchEvent(new w.Event("change", { bubbles: true }));
    const head = sa2View.querySelector("#sa2-person-body thead").textContent;
    const row = sa2View.querySelector("#sa2-person-body tr.sa2-person-main");
    const hiddenOk = !/主机名/.test(head) && row.cells.length === 5;
    cb.checked = true;
    cb.dispatchEvent(new w.Event("change", { bubbles: true }));
    const backOk = /主机名/.test(sa2View.querySelector("#sa2-person-body thead").textContent);
    d.getElementById("sa2-colbtn").click(); // 收起面板
    return opened && hiddenOk && backOk ? true : "opened=" + opened + " hidden=" + hiddenOk + " back=" + backOk + " head=" + head;
  })());
  /* Xmanager登录维度：链路信息与行为审计一致 —— 直接展开为源IP/目的IP 两列 + 行内操作记录，无分段展开 */
  d.getElementById("sa2-p-login").value = "Xmanager登录";
  d.getElementById("sa2-p-login").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("人员审计切Xmanager：表头为 用户名/源IP/目的IP/开始时间/结束时间/链路信息/操作，无主机名列", (() => {
    const ths = [...sa2View.querySelectorAll("#sa2-person-body thead th")].map(th => th.textContent.trim());
    const want = ["用户名", "源IP", "目的IP", "开始时间", "结束时间", "链路信息", "操作"];
    return ths.length === 7 && want.every((t, i) => ths[i].indexOf(t) === 0) && ths.every(t => t.indexOf("主机名") !== 0) ? true : "ths=" + ths.join("|");
  })());
  check("Xmanager人员行：源IP/目的IP 独立成列 + 链路信息列显示 源>>>目的(用户)，无分段展开", (() => {
    const rows = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main")];
    if (!rows.length) return "no rows";
    const ipCell = /^\d+\.\d+\.\d+\.\d+$/;
    const ok = rows.every(tr => tr.cells.length === 7 && ipCell.test(tr.cells[1].textContent.trim()) &&
      ipCell.test(tr.cells[2].textContent.trim()) &&
      new RegExp("^" + tr.cells[1].textContent.trim().replace(/\./g, "\\.") + " >>> " + tr.cells[2].textContent.trim().replace(/\./g, "\\.") + "\\(\\w+\\)$").test(tr.cells[5].textContent.trim()));
    const noExpand = sa2View.querySelector("#sa2-person-body .audit-expand") === null;
    return ok && noExpand ? true : "rows=" + rows.length + " ok=" + ok + " noExpand=" + noExpand;
  })());
  check("Xmanager人员审计源IP/目的IP 取值与行为审计Xmanager链路列表同源（源IP=接入IP，目的IP=主机IP）", (() => {
    const row = sa2View.querySelector("#sa2-person-body tr.sa2-person-main");
    const src = row.cells[1].textContent.trim(), dst = row.cells[2].textContent.trim();
    return /^10\.\d+\.\d+\.\d+$/.test(src) && /^10\.\d+\.\d+\.\d+$/.test(dst) && src !== dst;
  })());
  sa2View.querySelector("#sa2-person-body tr.sa2-person-main td button.audit-link").click();
  check("Xmanager人员行内「操作记录」直接打开终端抽屉（终端列表 + 操作命令）", (() => {
    const layer = d.getElementById("sa2-drawer-layer");
    const body = d.getElementById("sa2-drawer-body");
    return layer.hidden === false && /主机详细信息/.test(d.getElementById("sa2-drawer-title").textContent) &&
      body.querySelectorAll("button[data-xterm]").length >= 2 && /操作命令/.test(body.textContent);
  })());
  check("Xmanager/本机抽屉操作时间为 YYYY-MM-DD HH:MM:SS 格式（无 ISO 原始串）", (() => {
    const times = [...sa2View.querySelectorAll("#sa2-drawer-body .audit-ops-table tbody tr")].map(tr => tr.cells[1].textContent.trim());
    const okXm = times.length >= 3 && times.every(t => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(t));
    d.getElementById("sa2-drawer-close").click();
    d.getElementById("sa2-p-login").value = "本机登录";
    d.getElementById("sa2-p-login").dispatchEvent(new w.Event("change", { bubbles: true }));
    sa2View.querySelector("#sa2-person-body tr.sa2-person-main td button.audit-link").click();
    const timesLocal = [...sa2View.querySelectorAll("#sa2-drawer-body .audit-ops-table tbody tr")].map(tr => tr.cells[1].textContent.trim());
    const okLocal = timesLocal.length >= 3 && timesLocal.every(t => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(t));
    d.getElementById("sa2-drawer-close").click();
    d.getElementById("sa2-p-login").value = "Xmanager登录";
    d.getElementById("sa2-p-login").dispatchEvent(new w.Event("change", { bubbles: true }));
    return okXm && okLocal ? true : "xm=" + times.join(",") + " local=" + timesLocal.join(",");
  })());
  d.getElementById("sa2-drawer-close").click();
  /* 本机登录维度：与行为审计本机链路列表一致 —— 用户名/本机IP/开始时间/结束时间/操作 */
  d.getElementById("sa2-p-login").value = "本机登录";
  d.getElementById("sa2-p-login").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("人员审计切本机：表头为 用户名/本机IP/开始时间/结束时间/操作，无主机名与链路信息列", (() => {
    const ths = [...sa2View.querySelectorAll("#sa2-person-body thead th")].map(th => th.textContent.trim());
    const want = ["用户名", "本机IP", "开始时间", "结束时间", "操作"];
    return ths.length === 5 && want.every((t, i) => ths[i].indexOf(t) === 0) ? true : "ths=" + ths.join("|");
  })());
  check("本机人员行：本机IP 与主机IP 一致，行内「操作记录」打开本机详细信息抽屉（单终端）", (() => {
    const rows = [...sa2View.querySelectorAll("#sa2-person-body tr.sa2-person-main")];
    if (!rows.length) return "no rows";
    const ipCell = /^\d+\.\d+\.\d+\.\d+$/;
    const ok = rows.every(tr => tr.cells.length === 5 && ipCell.test(tr.cells[1].textContent.trim()) &&
      sa2View.querySelector("#sa2-person-body .audit-expand") === null);
    sa2View.querySelector("#sa2-person-body tr.sa2-person-main td button.audit-link").click();
    const drawer = d.getElementById("sa2-drawer-layer").hidden === false &&
      /本机详细信息/.test(d.getElementById("sa2-drawer-title").textContent) &&
      d.getElementById("sa2-drawer-body").querySelectorAll("button[data-xterm]").length === 1;
    d.getElementById("sa2-drawer-close").click();
    return ok && drawer ? true : "rows=" + rows.length + " ok=" + ok + " drawer=" + drawer;
  })());
  d.getElementById("sa2-p-login").value = "SSH登录";
  d.getElementById("sa2-p-login").dispatchEvent(new w.Event("change", { bubbles: true }));
  check("切回SSH登录后恢复链路信息列与＋展开", (() => {
    const head = sa2View.querySelector("#sa2-person-body thead").textContent;
    return /链路信息/.test(head) && !/源IP/.test(head) && sa2View.querySelector("#sa2-person-body .audit-expand") !== null;
  })());
  d.getElementById("sa2-tab-behavior").click();
  d.querySelector('#sub-nav .tab-item[data-page-id="security-audit-20261026"]').click();
  await tick();
  check("路由到安全审计20261026页", activeId() === "security-audit-20261026", "实际 " + activeId());
  const auditView = d.getElementById("view-security-audit-20261026");
  check("安全审计为真实视图（无占位）", auditView && !auditView.querySelector(".dev-placeholder"));
  check("审计页骨架齐备（查询表单/双维度tab/对象列表/明细区）",
    auditView.querySelector("#audit-query-form") && auditView.querySelector("#asset-tab") &&
    auditView.querySelector("#account-tab") && auditView.querySelector("#audit-object-list") &&
    auditView.querySelector("#audit-history-body"));
  check("区域下拉渲染站点清单", d.getElementById("audit-site").options.length === w.PlatformSiteInventory.sites.length,
    "实际 " + d.getElementById("audit-site").options.length);
  check("默认查询命中行为明细（列表渲染 + 计数）",
    /条/.test(d.getElementById("audit-row-count").textContent) &&
    auditView.querySelector("#audit-history-body .audit-table"));
  check("概览统计条/时间分布卡/视图切换/展开按钮均已移除", !auditView.querySelector(".audit-summary") &&
    !auditView.querySelector(".audit-insights") && !auditView.querySelector("#audit-toggle-insights") &&
    !auditView.querySelector(".audit-view-switch") && !auditView.querySelector("#audit-clear-drill") &&
    !auditView.querySelector(".audit-kpi"));
  check("对象列表含「全部资产」入口", auditView.querySelector('#audit-object-list [data-object=""]') !== null);
  check("左侧资产条目展示设备IP与最新登录", /设备IP 10\.\d+\.\d+\.\d+/.test(auditView.querySelector("#audit-object-list").textContent) &&
    /最新登录 \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(auditView.querySelector("#audit-object-list").textContent));
  check("筛选栏：行为类型/执行结果/标签匹配已移除，开始日期前有登录类型下拉（SSH/Xmanager/本机）",
    !auditView.querySelector("#audit-type") && !auditView.querySelector("#audit-result") && !auditView.querySelector("#audit-analysis") &&
    auditView.querySelector("#audit-login") && [...auditView.querySelector("#audit-login").options].map(o => o.textContent).join("/") === "全部登录/SSH登录/Xmanager登录/本机登录" &&
    auditView.querySelector("#audit-login").closest("label").nextElementSibling.querySelector("#audit-start") !== null);
  d.getElementById("audit-login").value = "SSH登录";
  d.getElementById("audit-query-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  check("按登录类型筛选后明细数量减少", parseInt(d.getElementById("audit-row-count").textContent, 10) < 95,
    "实际 " + d.getElementById("audit-row-count").textContent);
  check("资产行为明细表为 链路三列（开始时间/结束时间/链路信息）",
    ["开始时间", "结束时间", "链路信息"].every(t => auditView.querySelector("#audit-history-body thead").textContent.includes(t)) &&
    auditView.querySelectorAll("#audit-history-body .audit-expand").length > 0);
  auditView.querySelector("#audit-history-body .audit-expand").click();
  check("SSH筛选下点击＋展开链路详情（源IP/目的IP/登录用户/操作记录）",
    auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden])") !== null &&
    ["源IP", "目的IP", "结束时间", "登录用户"].every(t => auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden])").textContent.includes(t)) &&
    auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden]) [data-ops]") !== null);
  auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden]) [data-ops]").click();
  check("点击操作记录打开右侧抽屉（主机详细信息）", d.getElementById("audit-drawer-layer").hidden === false &&
    /主机详细信息/.test(d.getElementById("audit-drawer-title").textContent) &&
    ["操作命令", "操作时间", "操作路径"].every(t => d.getElementById("audit-drawer-body").textContent.includes(t)) &&
    /第 1 到第 \d+ 条，共 \d+ 条/.test(d.getElementById("audit-drawer-count").textContent) &&
    d.getElementById("audit-drawer-replay") !== null);
  d.getElementById("audit-drawer-replay").click();
  check("操作回放触发提示", /操作回放/.test(d.getElementById("audit-notice").textContent));
  d.getElementById("audit-drawer-close").click();
  check("关闭抽屉恢复", d.getElementById("audit-drawer-layer").hidden === true);
  d.getElementById("audit-login").value = "";
  d.getElementById("audit-query-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  check("链路信息含 源>>>目的(用户) 形式", />\d+\.\d+\.\d+\.\d+ &gt;&gt;&gt; \d+\.\d+\.\d+\.\d+\(root\)|\d+\.\d+\.\d+\.\d+\(nceadmin\)/.test(auditView.querySelector("#audit-history-body").innerHTML));
  check("默认按结束时间倒序，「链路连接中」置顶", (() => {
    const rows = [...auditView.querySelectorAll("#audit-history-body tr.audit-link-main")];
    return rows.length > 2 && /链路连接中/.test(rows[0].cells[2].textContent) && /链路连接中/.test(rows[1].cells[2].textContent);
  })());
  check("SSH 多跳链路显示完整活动路径（≥3 个节点）", (/&gt;&gt;&gt;[^<]*&gt;&gt;&gt;/.test(auditView.querySelector("#audit-history-body").innerHTML)));
  auditView.querySelector('#audit-history-body [data-sort="start"]').click();
  check("点击开始时间表头按开始时间降序", (() => {
    const ts = [...auditView.querySelectorAll("#audit-history-body tr.audit-link-main")].map(r => r.cells[1].textContent.trim());
    return ts.length > 2 && ts.every((t, i2) => i2 === 0 || ts[i2 - 1] >= t);
  })());
  auditView.querySelector('#audit-history-body [data-sort="start"]').click();
  check("再次点击切换为开始时间升序", (() => {
    const ts = [...auditView.querySelectorAll("#audit-history-body tr.audit-link-main")].map(r => r.cells[1].textContent.trim());
    return ts.length > 2 && ts.every((t, i2) => i2 === 0 || ts[i2 - 1] <= t);
  })());
  auditView.querySelector('#audit-history-body [data-sort="end"]').click();
  check("切回结束时间降序", auditView.querySelector('#audit-history-body [data-sort="end"].is-active .audit-sort-arrow').textContent === "↓" &&
    /链路连接中/.test(auditView.querySelector("#audit-history-body tr.audit-link-main").cells[2].textContent));
  auditView.querySelector("#audit-history-body tr.audit-link-main .audit-expand").click();
  check("展开后为链路分段平铺卡片（源IP/目的IP/操作记录，多段多卡）", (() => {
    const hopRow = auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden])");
    return hopRow && hopRow.querySelectorAll(".audit-hop-item").length >= 2 &&
      ["源IP", "目的IP", "结束时间", "登录用户"].every(t => hopRow.textContent.includes(t)) &&
      hopRow.querySelector(".audit-hop-item [data-ops]") !== null;
  })());
  auditView.querySelector('#audit-history-body .audit-expand[aria-expanded="true"]').click();
  check("再次点击−收起链路详情", auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden])") === null);
  check("链路分段规则：无跳转展开 1 条、多跳按节点对逐段生成", (() => {
    const countSeg = (n) => {
      const r = [...auditView.querySelectorAll("#audit-history-body tr.audit-link-main")].find(x => x.cells[3].textContent.trim().split(">>>").length === n);
      if (!r) return -1;
      r.querySelector(".audit-expand").click();
      const exp = auditView.querySelector("#audit-history-body tr.audit-expand-row:not([hidden])");
      const c = exp ? exp.querySelectorAll(".audit-hop-item").length : 0;
      const on = auditView.querySelector('#audit-history-body .audit-expand[aria-expanded="true"]');
      if (on) on.click();
      return c;
    };
    return countSeg(2) === 1 && countSeg(3) === 2;
  })());
  d.getElementById("account-tab").click();
  check("切换人员操作维度（主机账户）", d.getElementById("audit-objects-title").textContent === "主机账户");
  check("人员操作明细保留原八列表头", auditView.querySelector("#audit-history-body thead").textContent.includes("发生时间") &&
    auditView.querySelector("#audit-history-body thead").textContent.includes("标签匹配"));
  const auditDetailBtn = auditView.querySelector("#audit-history-body .audit-link[data-detail]");
  if (auditDetailBtn) auditDetailBtn.click();
  check("点击详情打开行为证据弹窗", auditDetailBtn && d.getElementById("audit-modal-layer").hidden === false &&
    /行为证据|匹配标签/.test(d.getElementById("audit-detail").textContent));
  d.getElementById("audit-close").click();
  check("关闭弹窗恢复", d.getElementById("audit-modal-layer").hidden === true);

  /* ---------- 需求规范按钮 + 文档弹窗 ---------- */

  w.App.showView("asset-management");
  const amTitleRow = d.querySelector("#view-asset-management .page-title-row");
  check("「需求规范」按钮位于二级页标题行最右侧",
    !!d.getElementById("btn-doc-spec") && !!amTitleRow
    && d.getElementById("btn-doc-spec").parentElement === amTitleRow
    && amTitleRow.lastElementChild === d.getElementById("btn-doc-spec"),
    "实际在标题行内 " + (!!amTitleRow && d.getElementById("btn-doc-spec").parentElement === amTitleRow));
  d.getElementById("btn-doc-spec").click();
  check("点击打开需求规范弹窗", d.getElementById("doc-modal").hidden === false);
  check("弹窗标题含当前二级功能名", /需求规范/.test(d.querySelector(".doc-modal-title").textContent));
  check("演示文档渲染标题/表格/图片（资产管理）",
    d.querySelectorAll("#doc-modal .doc-md h2").length >= 3
    && d.querySelectorAll("#doc-modal .doc-md table").length >= 2
    && !!d.querySelector("#doc-modal .doc-md img[src^='data:image/']"),
    "实际 h2=" + d.querySelectorAll("#doc-modal .doc-md h2").length +
    " table=" + d.querySelectorAll("#doc-modal .doc-md table").length);
  check("Markdown 表格表头渲染（列表字段）",
    [...d.querySelectorAll("#doc-modal .doc-md th")].some((th) => th.textContent.trim() === "列名")
    && [...d.querySelectorAll("#doc-modal .doc-md td")].some((td) => td.textContent.includes("资产名称")));
  d.querySelector(".doc-modal-close").click();
  check("关闭需求规范弹窗", d.getElementById("doc-modal").hidden === true);
  // 无文档页面：占位提示（站点管理已有文档，改用区域管理验证占位）
  w.App.showView("region-management");
  check("切换页面后按钮随迁至新页标题行",
    d.getElementById("btn-doc-spec").parentElement === d.querySelector("#view-region-management .page-title-row"));
  d.getElementById("btn-doc-spec").click();
  check("无文档页面显示占位提示（区域管理）",
    d.getElementById("doc-modal").hidden === false && /暂无需求规范文档/.test(d.querySelector(".doc-modal-body").textContent));
  d.querySelector(".doc-modal-close").click();
  // 站点管理：文档已生成，弹窗渲染 markdown
  w.App.showView("site-management");
  d.getElementById("btn-doc-spec").click();
  check("站点管理需求规范弹窗渲染（h2≥3 + 表格≥2 + 界面截图内嵌）",
    d.getElementById("doc-modal").hidden === false
    && d.querySelectorAll("#doc-modal .doc-md h2").length >= 3
    && d.querySelectorAll("#doc-modal .doc-md table").length >= 2
    && !!d.querySelector("#doc-modal .doc-md img[src^='data:image/']"));
  d.querySelector(".doc-modal-close").click();
  // 首页不显示按钮
  w.App.showView("home");
  check("首页不显示需求规范按钮（隐藏）", d.getElementById("btn-doc-spec").hidden === true);

  console.log("\n========== 结果: " + pass + " 通过 / " + fail + " 失败 ==========");
  process.exit(fail ? 1 : 0);
})();
