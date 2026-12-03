/* 传输网管系统管理需求规范配图：默认页签「网管系统同步」整页截图 + 指标校验 */
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/", { waitUntil: "networkidle" });
  await page.evaluate(() => { location.hash = "#/transmission-nms-sync"; });
  await page.waitForTimeout(900);
  const metrics = await page.evaluate(() => ({
    total: document.getElementById("nms-m-total").textContent,
    success: document.getElementById("nms-m-success").textContent,
    error: document.getElementById("nms-m-error").textContent,
    ne: document.getElementById("nms-m-ne").textContent,
    neLabel: document.querySelector("#nms-m-ne")?.parentElement?.querySelector(".metric-label")?.textContent,
    count: document.getElementById("nms-count").textContent,
    rows: document.querySelectorAll("#nms-tbody tr").length
  }));
  console.log("页签一指标:", JSON.stringify(metrics));
  await page.screenshot({ path: "doc/传输网管系统管理/图片/界面布局.png" });
  console.log("截图已保存 doc/传输网管系统管理/图片/界面布局.png");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
