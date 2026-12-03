const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto("http://127.0.0.1:8776/index.html#/security-audit", { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const el = page.locator("#view-security-audit .page-content");
  await el.screenshot({ path: "doc/安全审计/图片/界面布局.png" });
  await browser.close();
  console.log("done");
})();
