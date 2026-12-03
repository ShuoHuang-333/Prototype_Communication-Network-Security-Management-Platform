const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto("http://127.0.0.1:8774/index.html#/organization-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.click("#btn-doc-spec");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/doc-modal-org.png" });
  await browser.close();
  console.log("done");
})();
