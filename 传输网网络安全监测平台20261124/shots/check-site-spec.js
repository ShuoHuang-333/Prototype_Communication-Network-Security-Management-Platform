/* 站点管理需求规范配图：截取站点管理整页界面 + 校验指标卡数值 */
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/", { waitUntil: "networkidle" });
  await page.evaluate(() => { location.hash = "#/site-management"; });
  await page.waitForTimeout(900);
  const metrics = await page.evaluate(() => ({
    total: document.getElementById("st-m-total").textContent,
    substation: document.getElementById("st-m-substation").textContent,
    converter: document.getElementById("st-m-converter").textContent,
    center: document.getElementById("st-m-center").textContent,
    comm: document.getElementById("st-m-commstation").textContent,
    plant: document.getElementById("st-m-plant").textContent,
    other: document.getElementById("st-m-other").textContent,
    count: document.getElementById("st-count").textContent,
    rows: document.querySelectorAll("#st-tbody tr").length
  }));
  console.log("指标卡:", JSON.stringify(metrics));
  await page.screenshot({ path: "doc/站点管理/图片/界面布局.png" });
  console.log("截图已保存 doc/站点管理/图片/界面布局.png");
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
