/* 目检：资产画像页 tab 顺序 + 脆弱性评估页签展示脆弱性分析界面 */
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/", { waitUntil: "networkidle" });
  await page.evaluate(() => { location.hash = "#/asset-profile"; });
  await page.waitForTimeout(800);
  const tabs = await page.$$eval("#ap-tabbar .ap-tab", els => els.map(e => e.textContent.trim()));
  console.log("TABS:", tabs.join(" / "));
  // 点击「脆弱性评估」（baseline）
  await page.click('#ap-tabbar .ap-tab[data-ap-tab="baseline"]');
  await page.waitForTimeout(1200);
  const vulVisible = await page.evaluate(() => {
    const p = document.getElementById("ap-panel-vul");
    return p && !p.hidden && p.classList.contains("active");
  });
  const vulText = await page.evaluate(() => document.getElementById("ap-panel-vul").textContent.slice(0, 200));
  console.log("脆弱性评估页签 → vul 面板可见:", vulVisible);
  console.log("面板内容片段:", vulText.replace(/\s+/g, " ").slice(0, 120));
  await page.screenshot({ path: "shots/ap-vuln-eval-tab.png" });
  // 点击「连接模型」
  await page.click('#ap-tabbar .ap-tab[data-ap-tab="face"]');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "shots/ap-conn-model-tab.png" });
  // 抽屉目检：资产管理 → 右键 SDH 行查看设备
  await page.evaluate(() => { location.hash = "#/asset-management"; });
  await page.waitForTimeout(800);
  const ok = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("#view-asset-management tbody tr")];
    const row = rows.find(r => r.textContent.includes("SDH传输设备_01"));
    if (!row) return false;
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 600, clientY: 400 }));
    return true;
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll("#am-ctx-menu li, #am-ctx-menu [data-act]")].find(e => e.textContent.includes("查看设备") || e.textContent.includes("查看"));
    if (item) item.click();
  });
  await page.waitForTimeout(1200);
  const drawerTabs = await page.$$eval("#am-profile-host #ap-tabbar .ap-tab", els => els.filter(e => e.offsetParent !== null).map(e => e.textContent.trim()));
  console.log("抽屉可见 tab:", drawerTabs.join(" / "));
  await page.screenshot({ path: "shots/am-drawer-tabs.png" });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
