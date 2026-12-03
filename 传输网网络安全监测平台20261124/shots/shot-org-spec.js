/* 组织机构管理界面截图（需求规范用图） */
const path = require("path");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/organization-management");
  await page.waitForTimeout(1800);
  const info = await page.evaluate(() => {
    const view = document.querySelector("#view-organization-management");
    return {
      hasTypeFilter: !!document.getElementById("og-f-type"),
      hasStatusFilter: !!document.getElementById("og-f-status"),
      ths: [...view.querySelectorAll("#og-table thead th")].map((t) => t.textContent.trim()),
      rows: view.querySelectorAll("#og-tbody tr").length,
      count: document.getElementById("og-count").textContent,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  if (info.hasTypeFilter) { console.log("NG: 组织类型筛选仍存在"); process.exit(1); }
  await page.screenshot({ path: path.join(__dirname, "..", "doc", "组织机构管理", "图片", "界面布局.png") });
  await browser.close();
  console.log("screenshot saved");
})();
