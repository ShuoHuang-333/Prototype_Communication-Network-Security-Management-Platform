const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto("http://127.0.0.1:8774/index.html#/organization-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const el = page.locator("#view-organization-management .page-body");
  await el.screenshot({ path: "doc/组织机构管理/图片/界面布局.png" });
  await browser.close();
  console.log("done");
})();
