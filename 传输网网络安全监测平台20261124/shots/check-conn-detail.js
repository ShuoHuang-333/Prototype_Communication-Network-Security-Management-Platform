/* 目检：SDH 连接模型详情弹窗两端机框 + 无方向连线 + 网络可达设备名称 */
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("http://127.0.0.1:8901/index.html#/", { waitUntil: "networkidle" });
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
    const item = [...document.querySelectorAll("#am-ctx-menu li, #am-ctx-menu [data-act]")].find(e => e.textContent.includes("查看") || e.textContent.includes("查看设备"));
    if (item) item.click();
  });
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const t = document.querySelector('#ap-tabbar .ap-tab[data-ap-tab="face"]');
    if (t) t.click();
  });
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector("#ap-panel-face .fp-conn").click());
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => {
    const m = document.getElementById("link-detail-modal");
    const devs = [...m.querySelectorAll(".rsc-topo-dev")].map(d => ({
      name: d.querySelector(".rsc-topo-dev-name").textContent,
      sub: d.querySelector(".rsc-topo-dev-sub").textContent,
      boards: d.querySelectorAll(".rsc-topo-board").length
    }));
    const svg = m.querySelector("#link-topo .rsc-topo-svg");
    return { devs, lines: svg ? svg.querySelectorAll("path").length : -1,
      markers: svg ? svg.querySelectorAll("marker").length : -1,
      text: (m.querySelector("[id=link-detail-chain]") || m).textContent.includes("纤芯一") };
  });
  console.log("详情弹窗两端:", JSON.stringify(info.devs, null, 1));
  console.log("连线数:", info.lines, "箭头 marker 数:", info.markers, "新图例:", info.text);
  await page.screenshot({ path: "shots/sdh-conn-detail-frames.png" });
  // 网络可达
  await page.evaluate(() => document.getElementById("link-detail-close").click());
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const box = document.querySelector('#ap-panel-face [data-role="reach-svg"]');
    box.scrollIntoView({ block: "center" });
  });
  await page.waitForTimeout(400);
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll('#ap-panel-face [data-role="reach-svg"] text')]
      .map(t => t.textContent.trim()).filter(s => s.includes("SDH传输设备") || s.includes("本网元") || s.includes("变电站"))
  );
  console.log("网络可达标签:", JSON.stringify(labels, null, 1));
  const box = await page.evaluate(() => {
    const el = document.querySelector('#ap-panel-face [data-role="reach-svg"]');
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.x - 20), y: Math.max(0, r.y - 90), w: Math.min(1920, r.width + 40), h: Math.min(1080, r.height + 120) };
  });
  await page.screenshot({ path: "shots/sdh-reach-devnames.png", clip: box });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
