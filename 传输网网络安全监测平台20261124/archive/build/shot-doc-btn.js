const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto("http://127.0.0.1:8773/index.html#/asset-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/doc-btn-title-row.png", clip: { x: 0, y: 0, width: 1600, height: 420 } });
  // 无文档页也确认一下（站点管理）
  await page.goto("http://127.0.0.1:8773/index.html#/site-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/doc-btn-title-row-site.png", clip: { x: 0, y: 0, width: 1600, height: 420 } });
  await browser.close();
  console.log("done");
})();
