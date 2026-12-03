const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/", { waitUntil: "networkidle" });
  await page.evaluate(() => { location.hash = "#/asset-management"; });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll("#view-asset-management tbody tr")];
    const row = rows.find(r => r.textContent.includes("SDH传输设备_01"));
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 600, clientY: 400 }));
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll("#am-ctx-menu li, #am-ctx-menu [data-act]")].find(e => e.textContent.includes("查看"));
    if (item) item.click();
  });
  await page.waitForTimeout(1000);
  await page.evaluate(() => document.querySelector('#ap-tabbar .ap-tab[data-ap-tab="face"]').click());
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector("#ap-panel-face .fp-conn").click());
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/sdh-conn-detail-frames.png" });
  await page.evaluate(() => document.getElementById("link-detail-close").click());
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#ap-panel-face [data-role="reach-svg"]').scrollIntoView({ block: "center" }));
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/sdh-reach-devnames.png" });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
