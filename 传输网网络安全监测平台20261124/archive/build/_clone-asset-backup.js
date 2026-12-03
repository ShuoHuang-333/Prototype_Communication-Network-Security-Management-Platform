/* ============================================================
   资产管理20261124 备份副本生成脚本（可重复执行以刷新备份）
   运行：node archive/build/_clone-asset-backup.js
   产物：archive/pages/resource-management/asset-management-20261124.html
   规则：
   1) 页面内所有 DOM id 统一加 bak- 前缀（HTML 属性 + JS 字符串引用 + # 选择器）；
   2) class 与元素自身 id 同名被误伤的，还原原 class 名；
   3) JS 中 "filter-"/"trx-confirm-"/"trx-edit-" 拼接 id 补前缀；
   4) switchAmTab 面板作用域限定 bak- 前缀；th-icon 处理器限定本页面板；
   5) window 导出改名 __amBakModule；PAGE_CONFIG.pageId 改为 asset-management-20261124；
   6) 「添加」跳转改单文件 hash 路由；apFitDrawer 指向自身视图。
   注意：原 asset-management.html 需保留两处作用域排除（switchAmTab 的
   .am-panel:not([id^='bak-am-panel-']) 与 #am-panel-general 限定的 th-icon）。
   ============================================================ */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const SRC = path.join(ROOT, "archive", "pages", "resource-management", "asset-management.html");
const OUT = path.join(ROOT, "archive", "pages", "resource-management", "asset-management-20261124.html");
const PREFIX = "bak-";
const KEEP = new Set(["shared-header", "sub-nav"]);

let s = fs.readFileSync(SRC, "utf8");
const ids = [...new Set([...s.matchAll(/\bid="([A-Za-z][\w-]*)"/g)].map((m) => m[1]))]
  .filter((id) => !KEEP.has(id));
ids.forEach((id) => {
  s = s.split(`"${id}"`).join(`"${PREFIX}${id}"`);
  s = s.split(`'${id}'`).join(`'${PREFIX}${id}'`);
  s = s.replace(new RegExp("#" + id.replace(/-/g, "\\-") + "(?![-\\w])", "g"), "#" + PREFIX + id);
});
/* 误伤还原：class 与元素自身 id 同名 */
s = s.replace(/class="bak-([A-Za-z][\w-]*)"/g, 'class="$1"');
/* 拼接 id 补前缀 */
s = s.replace('$("filter-" +', '$("bak-filter-" +');
s = s.replace('$("trx-confirm-" +', '$("bak-trx-confirm-" +');
s = s.replace('$("trx-edit-" +', '$("bak-trx-edit-" +');
/* 面板作用域 */
s = s.replace(
  'Array.prototype.forEach.call(document.querySelectorAll(".am-panel"), function (p) {\n      var m = /^am-panel-(.+)$/.exec(p.id);',
  'Array.prototype.forEach.call(document.querySelectorAll(".am-panel[id^=\'bak-am-panel-\']"), function (p) {\n      var m = /^bak-am-panel-(.+)$/.exec(p.id);'
);
s = s.replace(
  'document.querySelectorAll(".th-icon[data-filter]").forEach(function (icon) {',
  'document.querySelectorAll("#bak-am-panel-general .th-icon[data-filter]").forEach(function (icon) {'
);
/* 模块导出与页面标识 */
s = s.replace("window.__amTabModule = {", "window.__amBakModule = {");
s = s.replace('pageId: "asset-management",', 'pageId: "asset-management-20261124",');
/* 添加跳转与抽屉定位 */
s = s.replace('<a class="btn btn-primary" href="asset-add.html"',
  '<a class="btn btn-primary" href="#/asset-add" data-page-id="asset-add"');
s = s.replace('var body = document.querySelector("#view-asset-management .page-body");',
  'var body = document.querySelector("#view-asset-management-20261124 .page-body") || document.querySelector(".page-body");');
/* 头部注释 */
s = s.replace(
  "<script>\n/* ============================================================\n   资产管理页面逻辑",
  "<script>\n/* ============================================================\n   资产管理 20261124 备份副本（原「资产管理」页快照克隆，可由 _clone-asset-backup.js 重新生成）\n   —— 所有 DOM id 统一加 bak- 前缀、状态独立；window 导出为 __amBakModule\n   ============================================================ */\n/* ============================================================\n   资产管理页面逻辑"
);

fs.writeFileSync(OUT, s, "utf8");
console.log("生成 " + OUT + " (" + (Buffer.byteLength(s) / 1024).toFixed(1) + " KB), 前缀 id 数: " + ids.length);
console.log("残留 __amTabModule: " + (s.match(/__amTabModule/g) || []).length
  + "，残留 asset-add.html: " + (s.match(/asset-add\.html/g) || []).length);
