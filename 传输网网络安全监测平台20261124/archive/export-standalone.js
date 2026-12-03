/* 一次性脚本：把页面导出为单文件 HTML（内联全部 CSS/JS，无外部依赖） */
const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "export");
const SRC = "pages/resource-management/asset-management.html";

function read(p) { return fs.readFileSync(path.join(ROOT, p), "utf8"); }
// 内联进 <script> 时，必须转义源码中出现的 </script（例如注释里的示例代码）
function escapeForInline(code) { return code.replace(/<\/script/gi, "<\\/script"); }

let html = read(SRC);

const tokens = read("shared/design-tokens.css");
const proto = read("shared/prototype.css");
const navCfg = escapeForInline(read("shared/navigation.config.js"));
const appJs = escapeForInline(read("shared/app.js"));

// 1) 内联样式表
html = html.replace(/<link rel="stylesheet" href="[^"]*shared\/(design-tokens|prototype)\.css"[^>]*>\s*/g, "");
const styleTag =
  "<style>\n/* ===== design-tokens.css ===== */\n" + tokens +
  "\n/* ===== prototype.css ===== */\n" + proto + "\n</style>";
html = html.replace("</head>", styleTag + "\n</head>");

// 2) 内联 shared 脚本
html = html.replace(
  /<script src="[^"]*shared\/navigation\.config\.js"><\/script>\s*/g,
  "<script>\n/* ===== navigation.config.js ===== */\n" + navCfg + "\n</script>\n"
);
html = html.replace(
  /<script src="[^"]*shared\/app\.js"><\/script>\s*/g,
  "<script>\n/* ===== app.js ===== */\n" + appJs + "\n</script>\n"
);

// 3) 单文件模式下「添加」按钮改为原型提示（子页面不在导出包内）
html = html.replace(
  /<a class="btn btn-primary" href="asset-add\.html" id="btn-add" title="添加资产">/,
  '<a class="btn btn-primary" href="#" id="btn-add" title="添加资产">'
);

// 标注单文件版本
html = html.replace("<title>", "<title>【单文件】");

fs.mkdirSync(OUT_DIR, { recursive: true });
const outPath = path.join(OUT_DIR, "asset-management-standalone.html");
fs.writeFileSync(outPath, html, "utf8");

const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
const count = (re) => (html.match(re) || []).length;
console.log("导出成功: " + outPath);
console.log("大小: " + kb + " KB");
console.log("残留外链 <link>: " + count(/<link rel="stylesheet" href="[^"]*shared/g));
console.log("残留外链 <script src>: " + count(/<script src=/g));
