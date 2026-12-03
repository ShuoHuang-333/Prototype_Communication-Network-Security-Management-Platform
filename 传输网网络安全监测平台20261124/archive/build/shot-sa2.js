const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto("http://127.0.0.1:8775/index.html#/security-audit", { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.screenshot({ path: "shots/sa2-title-row.png", clip: { x: 0, y: 0, width: 1600, height: 480 } });
  await browser.close();
  console.log("done");
})();
