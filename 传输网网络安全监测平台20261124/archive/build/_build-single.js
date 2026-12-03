/* ============================================================
   一次性构建脚本：把 archive 中的原型合并为单文件 index.html
   运行：node _build-single.js     （构建完成后本文件与 _glue.* 一并删除）
   ============================================================ */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const A = (p) => path.join(ROOT, "archive", p);
const read = (p) => fs.readFileSync(p, "utf8");

// 内联进 <script> 前必须转义：源码里若含字面 </script>（注释示例等）会截断脚本
const escJs = (s) => s.replace(/<\/script/gi, "<\\/script");

/* ---------- 读取素材 ---------- */

const tokens = read(A("shared/design-tokens.css"));
const proto = read(A("shared/prototype.css"));
const navCfg = escJs(read(A("shared/navigation.config.js")));
const resourceCss = read(A("shared/resource-engine.css"));
const resourceJs = escJs(read(A("shared/resource-engine.js")));
const glueCss = read(path.join(__dirname, "_glue.css"));
const glueJs = escJs(read(path.join(__dirname, "_glue.js")));

let listSrc = read(A("pages/resource-management/asset-management.html"));
/* 资产管理 20261124 备份副本：由 asset-management.html 克隆，DOM id 统一 bak- 前缀、脚本独立 IIFE */
let bakSrc = read(A("pages/resource-management/asset-management-20261124.html"));
let addSrc = read(A("pages/resource-management/asset-add.html"));
let nmsSrc = read(A("pages/resource-management/transmission-nms-sync.html"));
let regionSrc = read(A("pages/resource-management/region-management.html"));
let siteSrc = read(A("pages/resource-management/site-management.html"));
let apSrc = read(A("pages/resource-management/asset-profile.html"));
let orgSrc = read(A("pages/system-management/organization-management.html"));

/* 安全审计20261026（安全管理二级页，改名归档版）：源页面为独立 HTML + 外链 css/js，整体迁入单文件 */
const AUDIT_DIR = "pages/security-management/security-audit-20261026/";
const auditHtmlSrc = read(A(AUDIT_DIR + "security-audit.html"));
const auditCssRaw = read(A(AUDIT_DIR + "security-audit.css"));
const auditCompatCss = read(A(AUDIT_DIR + "_audit-compat.css"));
const auditInvJs = read(A("shared/site-inventory-demo.js"));
const auditLabelsJs = read(A(AUDIT_DIR + "security-audit-labels.js"));
const auditDataJs = read(A(AUDIT_DIR + "security-audit-data.js"));
const auditJsRaw = read(A(AUDIT_DIR + "security-audit.js"));

/* ---------- 提取工具 ---------- */

function styleOf(src) {
  const m = src.match(/<style>([\s\S]*?)<\/style>/);
  return m ? m[1].trim() : "";
}

function canvasInner(src) {
  const marker = src.indexOf('class="prototype-canvas"');
  const open = src.indexOf(">", marker) + 1;
  const end = src.lastIndexOf("</div><!-- /.prototype-canvas -->");
  return src.slice(open, end).trim();
}

function stripShell(html) {
  return html
    .replace(/<div id="shared-header"[^>]*>\s*<\/div>/, "")
    .replace(/<div id="sub-nav"[^>]*>\s*<\/div>/, "")
    .trim();
}

// 从 html 中切出第一个以 startMarker 开头的完整 div 块
function cutDiv(html, startMarker) {
  const i = html.indexOf(startMarker);
  if (i < 0) return null;
  const re = /<div\b|<\/div>/g;
  re.lastIndex = i;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[0] === "</div>") {
      depth--;
      if (depth === 0) {
        const end = re.lastIndex;
        return { block: html.slice(i, end), rest: html.slice(0, i) + html.slice(end) };
      }
    } else {
      depth++;
    }
  }
  return null;
}

function lastScript(src) {
  const blocks = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return blocks[blocks.length - 1] || "";
}

// 页内业务脚本（跳过顶部的 window.PAGE_CONFIG 声明块）
function pageScript(src) {
  const blocks = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1])
    .filter((b) => b.indexOf("window.PAGE_CONFIG") === -1);
  return blocks[blocks.length - 1] || "";
}

// 页内全部业务脚本（页面可拆多个 <script> 块，按出现顺序拼接）
function pageScripts(src) {
  const blocks = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1])
    .filter((b) => b.indexOf("window.PAGE_CONFIG") === -1);
  if (!blocks.length) throw new Error("页面未找到业务脚本");
  return blocks.join("\n");
}

/* ---------- 资产管理（列表）视图 ---------- */

const listStyle = styleOf(listSrc);
let listView = stripShell(canvasInner(listSrc));
listView = listView
  .replace(/（84px）由 shared\/app\.js 渲染/, "（84px）")
  .replace(/<a class="btn btn-primary" href="asset-add\.html" id="btn-add"/,
    '<a class="btn btn-primary" href="#/asset-add" id="btn-add" data-page-id="asset-add"');
const listSection =
  '<section class="app-view" id="view-asset-management" data-page-id="asset-management">\n' + listView + "\n</section>";

let listJs = escJs(pageScripts(listSrc));

/* ---------- 资产管理 20261124（备份副本，结构与交互同原页） ---------- */

let bakView = stripShell(canvasInner(bakSrc)).replace(/（84px）由 shared\/app\.js 渲染/, "（84px）");
const bakSection =
  '<section class="app-view" id="view-asset-management-20261124" data-page-id="asset-management-20261124">\n' +
  bakView + "\n</section>";
/* 类样式与原页完全一致，仅需补偿唯一的 id 级规则 */
const bakStyle = "#bak-trx-status-sync { color: var(--color-primary, #00695C); font-weight: 600; }";
let bakJs = escJs(pageScripts(bakSrc));

/* ---------- 资产添加（表单）视图 ---------- */

const addStyle = styleOf(addSrc);
let addRest = addSrc;

// 提示条（在原页面中位于 canvas 之外），单独抽出放到画布层
const toastCut = cutDiv(addRest, '<div class="toast-message" id="toast"');
const toastHtml = toastCut ? toastCut.block : "";
addRest = toastCut ? toastCut.rest : addRest;

let addCanvas = stripShell(canvasInner(addRest));

// 两个浮层弹窗需要脱离视图容器（否则随视图一起被隐藏）
const nodeModalCut = cutDiv(addCanvas, '<div class="modal-overlay node-modal"');
const nodeModalHtml = nodeModalCut.block;
addCanvas = nodeModalCut.rest;

const unknownModalCut = cutDiv(addCanvas, '<div class="modal-overlay unknown-modal"');
const unknownModalHtml = unknownModalCut.block;
addCanvas = unknownModalCut.rest;

// 「取消 / ×」由跳转改为页内返回
addCanvas = addCanvas
  .replace(/<a class="btn btn-secondary" href="asset-management\.html"([^>]*)>取消<\/a>/,
    '<button class="btn btn-secondary" type="button" data-go-back="asset-management"$1>取消</button>')
  .replace(/<a class="close-btn" href="asset-management\.html"([^>]*)>×<\/a>/,
    '<button class="close-btn" type="button" data-go-back="asset-management"$1>×</button>');

const addSection =
  '<section class="app-view" id="view-asset-add" data-page-id="asset-add">\n' + addCanvas + "\n</section>";

let addJs = escJs(lastScript(addRest));
// 提交成功后回到列表页（用字符串切分，避免正则转义踩坑）
const submitTail = '已提交，请等待系统确认", "success");';
if (addJs.indexOf(submitTail) === -1) {
  throw new Error("未找到资产提交成功语句，构建中止");
}
addJs = addJs.split(submitTail).join(
  submitTail + '\n    window.App && window.App.showView("asset-management");'
);
// 暴露 toast 给公共层（铃铛提示等）
addJs = addJs.replace(/\}\)\(\);\s*$/, "  window.__showToast = showToast;\n})();\n");

/* ---------- 传输网管系统管理（页内双 tab）视图 ---------- */

const nmsStyle = styleOf(nmsSrc);
const nmsView = stripShell(canvasInner(nmsSrc));
const nmsSection =
  '<section class="app-view" id="view-transmission-nms-sync" data-page-id="transmission-nms-sync">\n' + nmsView + "\n</section>";

let nmsJs = escJs(pageScript(nmsSrc));
if (nmsJs.indexOf("__nmsModule") === -1) {
  throw new Error("传输网管系统同步脚本提取失败，构建中止");
}

/* ---------- 区域管理（左树右表）视图 ---------- */

const regionStyle = styleOf(regionSrc);
const regionView = stripShell(canvasInner(regionSrc));
const regionSection =
  '<section class="app-view" id="view-region-management" data-page-id="region-management">\n' + regionView + "\n</section>";

let regionJs = escJs(pageScript(regionSrc));
if (regionJs.indexOf("__regionModule") === -1) {
  throw new Error("区域管理脚本提取失败，构建中止");
}

/* ---------- 站点管理视图（通用设备管理范式） ---------- */

const siteStyle = styleOf(siteSrc);
const siteView = stripShell(canvasInner(siteSrc));
const siteSection =
  '<section class="app-view" id="view-site-management" data-page-id="site-management">\n' + siteView + "\n</section>";

let siteJs = escJs(pageScript(siteSrc));
if (siteJs.indexOf("__siteModule") === -1) {
  throw new Error("站点管理脚本提取失败，构建中止");
}

/* ---------- 资产画像（SDH 网元，页内 6 tab，自包含厚页）视图 ---------- */
/* 注：机房管理 / 机柜管理页已随平台范围裁剪移除（与传输网网络安全监测平台无关），
   不再构建其视图与脚本；资源引擎中站点→机房→机柜层级数据仍保留，
   供网元管理 / 物理连接 / 资产画像的资源链路展示使用。 */

const apStyle = styleOf(apSrc);
const apView = stripShell(canvasInner(apSrc));
const apSection =
  '<section class="app-view" id="view-asset-profile" data-page-id="asset-profile">\n' + apView + "\n</section>";

let apJs = escJs(pageScripts(apSrc));
if (apJs.indexOf("__assetProfileModule") === -1) {
  throw new Error("资产画像脚本提取失败，构建中止");
}

/* ---------- 组织机构管理（系统管理，左树右表，电力组织机构增删改查）视图 ---------- */

const orgStyle = styleOf(orgSrc);
const orgView = stripShell(canvasInner(orgSrc));
const orgSection =
  '<section class="app-view" id="view-organization-management" data-page-id="organization-management">\n' + orgView + "\n</section>";

let orgJs = escJs(pageScript(orgSrc));
if (orgJs.indexOf("__orgModule") === -1) {
  throw new Error("组织机构管理脚本提取失败，构建中止");
}

/* ---------- 安全审计（安全管理二级页，自包含厚页：查询 + 双维度 + 明细弹窗）视图 ---------- */

let auditRest = auditHtmlSrc;
const auditBgCut = cutDiv(auditRest, '<div id="audit-background"');
if (!auditBgCut) throw new Error("安全审计：未找到 #audit-background 块，构建中止");
auditRest = auditBgCut.rest;
const auditBgBlock = auditBgCut.block.replace(/<header id="app-header"><\/header>/, "");

const auditModalCut = cutDiv(auditRest, '<div class="audit-modal-layer"');
if (!auditModalCut) throw new Error("安全审计：未找到明细弹窗层，构建中止");

const auditDrawerCut = cutDiv(auditModalCut.rest, '<div class="audit-drawer-layer"');
if (!auditDrawerCut) throw new Error("安全审计：未找到主机详细信息抽屉层，构建中止");

const auditSection =
  '<section class="app-view" id="view-security-audit-20261026" data-page-id="security-audit-20261026">\n' +
  auditBgBlock.trim() + "\n\n" + auditModalCut.block.trim() + "\n\n" + auditDrawerCut.block.trim() + "\n</section>";

/* 页面脚本适配：缩放由单文件公共层（_glue.js fit）统一负责，去掉页内 scaleCanvas；
   全局 click 代理限定在审计视图内，避免误处理其他页面的按钮。 */
let auditJs = auditJsRaw;
auditJs = auditJs.replace(
  /  function scaleCanvas\(\) \{.*\}\n/,
  "  /* 页内画布缩放已移除：由单文件公共层统一负责 */\n"
);
auditJs = auditJs.replace(
  /  window\.addEventListener\('resize', scaleCanvas\); window\.addEventListener\('load', scaleCanvas\);\n/,
  ""
);
auditJs = auditJs.replace(
  "  setRange(7); applyQuery(); scaleCanvas();",
  "  setRange(7); applyQuery();"
);
if (auditJs.indexOf("scaleCanvas") !== -1) {
  throw new Error("安全审计：scaleCanvas 清理不彻底，构建中止");
}
const AUDIT_CLICK_ANCHOR = "const b = e.target.closest('button'); if (!b) return;";
if (auditJs.indexOf(AUDIT_CLICK_ANCHOR) === -1) {
  throw new Error("安全审计：未找到全局 click 代理锚点，构建中止");
}
auditJs = auditJs.replace(
  AUDIT_CLICK_ANCHOR,
  "const b = e.target.closest('button'); if (!b || !b.closest('#view-security-audit-20261026')) return;"
);
auditJs = escJs(auditJs);

/* ---------- 新安全审计（安全管理二级页，2026-10-26 重建：主机→链路→分段三级钻取） ---------- */
const SA2_DIR = "pages/security-management/security-audit/";
const sa2HtmlSrc = read(A(SA2_DIR + "security-audit.html"));
const sa2CssRaw = read(A(SA2_DIR + "security-audit.css"));
const sa2JsRaw = read(A(SA2_DIR + "security-audit.js"));

const sa2DrawerCut = cutDiv(sa2HtmlSrc, '<div class="audit-drawer-layer"');
if (!sa2DrawerCut) throw new Error("新安全审计：未找到抽屉层，构建中止");
const sa2Section =
  '<section class="app-view" id="view-security-audit" data-page-id="security-audit">\n' +
  sa2DrawerCut.rest.trim() + "\n\n" + sa2DrawerCut.block.trim() + "\n</section>";
const sa2Js = escJs(sa2JsRaw);
/* 兼容层样式同时覆盖新旧两个审计视图（20261026 版 + 重建版） */
const auditCompatCssBoth = auditCompatCss.replaceAll(
  "#view-security-audit-20261026",
  ":is(#view-security-audit-20261026, #view-security-audit)"
);

/* ---------- 传输资源页面（共享引擎驱动）----------
   资源管理组保留 2 个引擎驱动二级功能：网元管理（SDH/OTN 合并）与 物理连接。
   板卡 / 端口 / 光缆 / 光缆段·纤芯 / ODF配线架 / 传输业务管理 列表页已随平台裁剪移除；
   端口详情弹窗由网元管理页以 detailOnly 方式挂载（引擎 configs 全量保留）。
   页面为薄壳，数据与列表页渲染统一由 shared/resource-engine.js 提供。 */

const RES_PAGES = [
  { file: "transmission-device-management.html", marker: "configs.device()" },
  { file: "physical-connection-management.html", marker: "configs.link()" }
];

const resViews = RES_PAGES.map((p) => {
  const pageId = p.file.replace(/\.html$/, "");
  const src = read(A("pages/resource-management/" + p.file));
  const view = stripShell(canvasInner(src)).replace(/（84px）由 shared\/app\.js 渲染/, "（84px）");
  let js = escJs(pageScript(src));
  if (js.indexOf(p.marker) === -1) {
    throw new Error(p.file + " 脚本提取失败，构建中止");
  }
  return {
    pageId,
    style: styleOf(src),
    section: '<section class="app-view" id="view-' + pageId + '" data-page-id="' + pageId + '">\n' + view + "\n</section>",
    js
  };
});

/* ---------- 需求规范文档（doc/<二级功能中文名>/*.md，图片内联 base64） ---------- */

function collectDocSpecs() {
  const docRoot = path.join(ROOT, "doc");
  const specs = {};
  if (!fs.existsSync(docRoot)) return specs;

  // 二级功能中文名 → pageId（与 navigation.config.js 菜单名称对齐；资产添加为页内操作页单独注册）
  const name2id = { "资产添加": "asset-add" };
  const navSrc = read(A("shared/navigation.config.js"));
  for (const m of navSrc.matchAll(/id:\s*"([a-z0-9\-]+)",\s*name:\s*"([^"]+)"/g)) name2id[m[2]] = m[1];

  for (const dir of fs.readdirSync(docRoot, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const pageId = name2id[dir.name];
    if (!pageId) {
      console.warn("[doc] 警告：doc/" + dir.name + " 不匹配任何二级功能菜单名称，已跳过");
      continue;
    }
    const files = [];
    (function walk(d) {
      for (const f of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "zh"))) {
        const fp = path.join(d, f.name);
        if (f.isDirectory()) walk(fp);
        else if (/\.md$/i.test(f.name)) files.push(fp);
      }
    })(path.join(docRoot, dir.name));
    if (!files.length) continue;

    specs[pageId] = files.map((fp) => {
      let md = read(fp);
      // md 中的相对图片引用 → base64 内联（保证单文件双击即开）
      md = md.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (all, alt, ref) => {
        if (/^(https?:|data:)/i.test(ref)) return all;
        const imgPath = path.resolve(path.dirname(fp), decodeURIComponent(ref.trim()));
        if (!fs.existsSync(imgPath)) {
          console.warn("[doc] 警告：图片不存在 " + imgPath);
          return all;
        }
        const ext = path.extname(imgPath).slice(1).toLowerCase() || "png";
        const mime = ext === "jpg" ? "jpeg" : ext === "svg" ? "svg+xml" : ext;
        return "![" + alt + "](data:image/" + mime + ";base64," +
          fs.readFileSync(imgPath).toString("base64") + ")";
      });
      return { name: path.basename(fp, path.extname(fp)), md };
    });
  }
  return specs;

}

const docSpecs = collectDocSpecs();

/* ---------- 组装单文件 ---------- */

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${"电力通信网安全监测平台"}</title>
<style>
/* ===== design-tokens.css ===== */
${tokens}

/* ===== prototype.css ===== */
${proto}

/* ===== 资产管理页样式 ===== */
${listStyle}

/* ===== 资产管理20261124（备份副本）样式补偿 ===== */
${bakStyle}

/* ===== 资产添加页样式 ===== */
${addStyle}

/* ===== 传输网管系统管理页样式 ===== */
${nmsStyle}

/* ===== 区域管理页样式 ===== */
${regionStyle}

/* ===== 站点管理页样式 ===== */
${siteStyle}

/* ===== 资产画像页样式 ===== */
${apStyle}

/* ===== 组织机构管理页样式 ===== */
${orgStyle}

/* ===== 安全审计20261026页样式（含本项目画布兼容层） ===== */
${auditCssRaw}

${auditCompatCssBoth}

/* ===== 新安全审计页样式（2026-10-26 重建：主机→链路→分段） ===== */
${sa2CssRaw}

/* ===== 传输资源页面通用样式（resource-engine.css） ===== */
${resourceCss}

/* ===== 单文件版样式（视图切换 / 首页总览） ===== */
${glueCss}
</style>
</head>
<body>

<div class="prototype-viewport">
  <div class="prototype-stage">
    <div class="prototype-canvas">

      <div id="shared-header"></div>
      <div id="sub-nav"></div>

      <div id="app-views">
${listSection}

${bakSection}

${addSection}

${nmsSection}

${regionSection}

${siteSection}

${apSection}

${orgSection}

${auditSection}

${sa2Section}

${resViews.map((v) => v.section).join("\n\n")}
      </div>

${toastHtml}

${nodeModalHtml}

${unknownModalHtml}

    </div><!-- /.prototype-canvas -->
  </div><!-- /.prototype-stage -->
</div><!-- /.prototype-viewport -->

<script>
/* ===== navigation.config.js（导航数据，唯一数据源） ===== */
${navCfg}
</script>

<script>
/* ===== 需求规范文档库（doc/<pageId>/*.md 构建时内联，图片转 base64） ===== */
window.__DOC_SPECS = ${escJs(JSON.stringify(docSpecs))};
</script>

<script>
/* ===== 传输资源页面通用引擎（资源数据 + 列表页渲染，网元管理 / 物理连接共用） =====
   注意：需先于网管同步模块与资产管理列表模块加载——
   「传输网管系统管理」页从引擎取网管台账单一数据源；
   「资产管理-传输设备管理」的 TRX_DATA / TRX_FRAME 与引擎台账同名同序对齐（派生）。 */
${resourceJs}
</script>

<script>
/* ===== 资产管理列表模块 ===== */
${listJs}
</script>

<script>
/* ===== 资产管理 20261124 备份副本模块（DOM id 均为 bak- 前缀，状态独立） ===== */
${bakJs}
</script>

<script>
/* ===== 资产添加表单模块（含节点管理、未知资产两个弹窗） ===== */
${addJs}
</script>

<script>
/* ===== 传输网管系统同步模块（网管系统同步 / 同步记录 双 tab） ===== */
${nmsJs}
</script>

<script>
/* ===== 区域管理模块（左树右表） ===== */
${regionJs}
</script>

<script>
/* ===== 站点管理模块（通用设备管理范式） ===== */
${siteJs}
</script>

<script>
/* ===== 资产画像模块（SDH 网元：概览 / 资产模型 / 安全告警 / 脆弱性分析 / 暴露面） ===== */
${apJs}
</script>

<script>
/* ===== 组织机构管理模块（电力组织机构：左树右表 + 增删改查） ===== */
${orgJs}
</script>

<script>
/* ===== 站点清单演示数据（安全审计页依赖：区域下拉与资产清单） ===== */
${escJs(auditInvJs)}
</script>

<script>
/* ===== 安全审计标签库 ===== */
${escJs(auditLabelsJs)}
</script>

<script>
/* ===== 安全审计数据源（静态交互样例，非真实采集遥测） ===== */
${escJs(auditDataJs)}
</script>

<script>
/* ===== 安全审计模块（查询 / 资产行为·人员操作双维度 / 明细弹窗 / 导出） ===== */
${auditJs}
</script>

<script>
/* ===== 新安全审计模块（登录行为三级钻取：主机→链路→链路分段 + 主机详细信息抽屉） ===== */
${sa2Js}
</script>

${resViews.map((v) => `<script>\n/* ===== ${v.pageId} 页面脚本 ===== */\n${v.js}\n</script>`).join("\n\n")}

<script>
/* ===== 单文件版：路由 / 头部 / tab / 缩放 ===== */
${glueJs}
</script>

</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, "index.html"), html, "utf8");

const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
const count = (re) => (html.match(re) || []).length;
console.log("生成: index.html  (" + kb + " KB)");
console.log("残留 <script src>: " + count(/<script src=/g));
console.log("残留 <link stylesheet>: " + count(/<link rel="stylesheet"/g));
console.log("残留 shared/ 引用: " + count(/shared\//g));
console.log("视图 section 数（静态部分）: " + count(/<section class="app-view"/g));
console.log("需求规范文档: " + (Object.keys(docSpecs).map((k) => k + "×" + docSpecs[k].length).join(", ") || "无"));
console.log("弹窗: node=" + (nodeModalHtml ? "ok" : "MISSING") + ", unknown=" + (unknownModalHtml ? "ok" : "MISSING") + ", toast=" + (toastHtml ? "ok" : "MISSING"));
