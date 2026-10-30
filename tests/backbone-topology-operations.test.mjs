// Offline DOM regression only. This does not replace browser visual acceptance.
// Install happy-dom in your test environment, or set HAPPY_DOM_PATH to its entry.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installTopologyDomBridge } from './helpers/network-topology-dom-bridge.mjs';

const { Window } = await import(process.env.HAPPY_DOM_PATH || "happy-dom");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagePath = "pages/security-overview/network-architecture/network-architecture-security-monitoring.html";
const storageKey = "network-backbone-topology-business-v1";
let assertions = 0;
function check(condition, message) { assertions += 1; assert.ok(condition, message); }
function equal(actual, expected, message) { assertions += 1; assert.deepEqual(actual, expected, message); }

async function setup(saved, deniedStorage = false) {
  const win = new Window({ url: "https://offline-topology.test/", settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
  const errors = [];
  const downloads = [];
  win.addEventListener("error", function (event) { errors.push(String(event.error || event.message)); });
  if (saved) win.localStorage.setItem(storageKey, saved);
  if (deniedStorage) {
    const actualStorage = win.localStorage;
    Object.defineProperty(win, "localStorage", { configurable: true, value: {
      getItem: function (key) { return actualStorage.getItem(key); },
      setItem: function () { throw new Error("storage unavailable"); }
    } });
  }
  win.URL.createObjectURL = function (blob) { downloads.push({ blob: blob }); return "blob:offline-test"; };
  win.URL.revokeObjectURL = function () {};
  const anchorClick = win.HTMLAnchorElement.prototype.click;
  win.HTMLAnchorElement.prototype.click = function () {
    if (this.download) { downloads.at(-1).name = this.download; return; }
    return anchorClick.call(this);
  };
  const html = fs.readFileSync(path.join(root, pagePath), "utf8");
  win.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<link\b[^>]*>/g, ""));
  await win.happyDOM.whenAsyncComplete();
  const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)].map(function (match) { return match[1].split("?")[0]; });
  for (const script of scripts) {
    if (script.includes('/antv-g6-')) continue;
    if (script === 'network-topology.js') { installTopologyDomBridge(win); continue; }
    win.eval(fs.readFileSync(path.resolve(root, path.dirname(pagePath), script), "utf8"));
  }
  win.document.dispatchEvent(new win.Event("DOMContentLoaded"));
  const doc = win.document;
  const $ = function (selector) { const element = doc.querySelector(selector); assert.ok(element, "Missing " + selector); return element; };
  const $$ = function (selector) { return Array.from(doc.querySelectorAll(selector)); };
  const click = function (selector) { const element = typeof selector === "string" ? $(selector) : selector; assert.ok(!element.disabled, "Disabled " + selector); element.click(); };
  const key = function (key, target = doc, options = {}) { target.dispatchEvent(new win.KeyboardEvent("keydown", { key: key, bubbles: true, cancelable: true, ...options })); };
  const context = function (target) { (typeof target === "string" ? $(target) : target).dispatchEvent(new win.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 100, clientY: 150 })); };
  const change = function (selector, value) { const element = $(selector); if (typeof value === "boolean") element.checked = value; else element.value = value; element.dispatchEvent(new win.Event("change", { bubbles: true })); };
  const set = function (selector, value) { $(selector).value = value; };
  const menu = function (action) { context("[data-topology-canvas]"); click('[data-topology-menu-action="' + action + '"]'); };
  const assetMenu = function (action, index = 0) { context($$(".topology-router-node img")[index]); click('[data-asset-menu-action="' + action + '"]'); };
  const operationClose = function () { click('[data-topology-business-close="button"]'); };
  const portraitClose = function () { click('[data-asset-portrait-close="button"]'); };
  const businessText = function () { return $("[data-topology-business-content]").textContent; };
  const portraitText = function () { return $("[data-asset-portrait-content]").textContent; };
  const state = function () { return JSON.parse(win.localStorage.getItem(storageKey) || "null"); };
  click("[data-open-backbone-topology]");
  return { win, doc, $, $$, click, key, context, change, set, menu, assetMenu, operationClose, portraitClose, businessText, portraitText, state, errors, downloads };
}

const app = await setup();
const { win, doc, $, $$, click, key, context, change, set, menu, assetMenu, operationClose, portraitClose, businessText, portraitText, state } = app;
equal($$(".topology-router-node").length, 20, "20 router nodes");
equal($$("[data-backbone-link-id]").length, 31, "31 drawn logical links");
const nodeIds = new Set($$(".topology-router-node").map(function (node) { return node.dataset.deviceId; }));
check($$("[data-backbone-link-id]").every(function (line) { return nodeIds.has(line.dataset.sourceId) && nodeIds.has(line.dataset.targetId); }), "All link endpoints resolve");
check($("[data-detail-status]").textContent.includes("未完成"), "No unverified compliance conclusion");
check($("[data-detail-issue-total]").textContent === "—", "Missing assessment is not zero");
context("[data-topology-canvas]");
equal($$("[data-topology-context-menu] button").filter(function (button) { return !button.hidden; }).map(function (button) { return button.textContent; }), ["全局显示", "重新测绘", "全部测绘", "分步测绘", "批量确认", "一键确认", "测绘日志", "保存拓扑"], "Background menu matches request");
key("End"); equal(doc.activeElement.dataset.topologyMenuAction, "save-topology", "End focuses last visible item");
key("ArrowDown"); equal(doc.activeElement.dataset.topologyMenuAction, "global-view", "Menu arrows wrap");
key("Escape"); equal(doc.activeElement, $("[data-topology-viewport]"), "Escape restores topology focus");
context($$(".topology-router-node img")[9]);
equal($$("[data-asset-menu-action]").map(function (button) { return button.textContent; }), ["资产画像", "资产测绘", "安全评估", "节点信息", "节点确认"], "Router image opens exactly five actions");
key("Escape"); equal(doc.activeElement, $$(".topology-router-node")[9], "Escape restores router focus");
key("F10", $$(".topology-router-node")[9], { shiftKey: true });
check(!$("[data-asset-context-menu]").hidden, "Keyboard opens asset context menu"); key("Escape");

for (let index = 0; index < 20; index += 1) {
  assetMenu("portrait", index);
  check($("[data-asset-portrait-context]").textContent.includes($$(".topology-router-node")[index].querySelector(".topology-asset-hotspot__label").textContent), "Portrait uses selected router " + index);
  check($("[data-topology-detail-view]").inert, "Portrait blocks background " + index);
  portraitClose();
}
assetMenu("portrait");
click('[data-router-open="vulnerability"]');
check(portraitText().includes("规范中没有路由器核查项"), "Overview navigates to risk without losing original trigger");
portraitClose(); equal(doc.activeElement, $$(".topology-router-node")[0], "Internal portrait navigation preserves topology return focus");
assetMenu("portrait");
click('[data-asset-portrait-tab="model"]');
for (const tab of ["base", "hardware", "software", "network", "application"]) {
  click('[data-router-model-tab="' + tab + '"]');
  check(portraitText().length > 100, "Model tab has fields " + tab);
}
click('[data-router-model-tab="network"]');
for (const tab of ["interfaces", "routes", "neighbors", "vlan", "acl", "vrrp", "arp", "listening", "runtime"]) {
  click('[data-router-network-tab="' + tab + '"]');
  check(portraitText().includes("尚未取得"), "Missing network object stays explicit " + tab);
  equal($("[data-business-table='router-network-" + tab + "'] [data-business-page-size]").value, "20", "Network pagination defaults to 20 " + tab);
}
for (const [tab, tableKey] of [["behavior", "router-activity"], ["alerts", "router-alerts"], ["exposure", "router-exposure-service"]]) {
  click('[data-asset-portrait-tab="' + tab + '"]'); check(!!doc.querySelector('[data-business-table="' + tableKey + '"]'), "Portrait tab exists " + tab);
}
for (const tab of ["peripheral", "network", "service", "user", "region"]) {
  click('[data-router-exposure-tab="' + tab + '"]');
  check(portraitText().includes("暴露面结果"), "Five exposure types render " + tab);
  check(!portraitText().includes("低风险"), "No fabricated port risk " + tab);
}
portraitClose();

assetMenu("security-evaluation");
check(portraitText().includes("规范中没有路由器核查项"), "Required router rule note is visible");
equal($$("[data-business-table='router-baseline'] tbody tr").length, 12, "All H94 rules rendered");
equal($('[data-asset-portrait-tab="vulnerability"]').textContent,"基线核查","Router uses the same baseline tab name");
equal($('[data-router-baseline-start]').textContent,"核查当前资产","Router action uses the same current-asset label");
check($$("[data-business-table='router-baseline'] tbody tr").every(row=>row.cells[4].textContent==='—'),"Unperformed router checks do not fabricate binary conclusions");
check(portraitText().includes("password simple") && portraitText().includes("idle-timeout 0 0"), "Source judgement preserved");
click('[data-router-rule="H94-01"]');
equal($$('[name="ISCHECK"] option').filter(option=>option.value).map(option=>option.textContent),["合格","不合格"],"Router result enum has only two outcomes");
set('[name="PARSE"]', "核查项切换时保留的草稿");
change('[data-business-rule-select]', "H94-02"); change('[data-business-rule-select]', "H94-01");
equal($('[name="PARSE"]').value, "核查项切换时保留的草稿", "Rule switch preserves evidence drafts");
set('[name="PARSE"]', "");
click("[data-business-baseline-save]");
check(!$("[data-topology-business-modal]").hidden && $("[data-topology-business-status]").textContent.includes("请填写"), "Evidence required");
set('[name="applicability"]', "人工核对当前设备版本的服务配置");
set('[name="PARSE"]', "已核对配置；测试文本 <img src=x onerror=alert(1)>");
change('[name="ISCHECK"]', "1"); click("[data-business-baseline-save]");
check($("[data-topology-business-status]").textContent.includes("适用"), "Applicability confirmation required");
change('[name="applicable"]', true); click("[data-business-baseline-save]");
check($("[data-topology-business-modal]").hidden, "Baseline save closes editor");
equal(doc.activeElement.dataset.routerRule, "H94-01", "Baseline save restores the refreshed rule button");
equal(state().baselines.length, 1, "Saved one evidence record");
check(!("SUBTYPE" in state().baselines[0]), "No invented router result subtype");
check(portraitText().includes("100.0%"), "Rate calculated only from reviewed items");
check($("[data-detail-status]").textContent.includes("未完成"), "Partial baseline does not imply all compliance");
click('[data-router-rule="H94-02"]');
set('[name="applicability"]', "需核验设备SNMP配置与适用范围"); set('[name="PARSE"]', "未取得完整配置，需人工确认"); click("[data-business-baseline-save]");
check(portraitText().includes("需人工确认 1 项"), "Manual-confirmation result remains separate");
check(portraitText().includes("100.0%"), "Manual-confirmation result excluded from ratio");
click('[data-router-rule="H94-02"]'); change('[name="ISCHECK"]', "2"); change('[name="applicable"]', true); set('[name="PARSE"]', "已核验，当前配置不符合该项判定要求"); click("[data-business-baseline-save]");
check(portraitText().includes("50.0%"), "Latest per-item results used for ratio");
equal(state().baselines.length, 3, "Historical evidence preserved");
click('[data-router-risk-tab="history"]'); equal($$("[data-business-table='router-baseline-history'] tbody tr").length, 3, "History lists evidence revisions");
click($$("[data-router-evidence]")[2]);
check(businessText().includes("<img src=x onerror=alert(1)>"), "Evidence rendered as escaped text");
equal($$("[data-topology-business-content] img").length, 0, "No evidence HTML injection"); operationClose();
click('[data-router-risk-tab="vulnerabilities"]'); check(portraitText().includes("无法判断"), "No fabricated vulnerability-free result");
click('[data-router-risk-tab="passwords"]'); check(portraitText().includes("尚未取得"), "Missing weak password scan is explicit");
click('[data-router-export-baseline]'); equal(app.downloads.at(-1).name, "路由器基线核查记录.json", "Baseline download works"); portraitClose();
assetMenu("security-evaluation", 1); check(portraitText().includes("待核查 12 项"), "Baseline results scoped to router identity"); portraitClose();

assetMenu("node-info"); check(businessText().includes("资产内节点标识") && businessText().includes("INTERFACE_ID"), "Node info follows table143");
check($("[data-topology-detail-view]").inert, "Operation blocks background");
key("Tab", doc, { shiftKey: true }); equal(doc.activeElement, $$("[data-topology-business-footer] button").at(-1), "Operation focus trap");
key("Escape"); check($("[data-topology-business-modal]").hidden, "Escape closes operation");
assetMenu("node-confirm"); click("[data-business-confirm-submit]");
equal($$(".is-node-confirmed").length, 1, "Single node confirmation updates topology"); operationClose();
assetMenu("portrait"); check($("[data-asset-portrait-sidebar]").textContent.includes("资产注册状态未取得"), "Node confirmation does not register asset"); portraitClose();
menu("confirm-batch"); click("[data-business-select-page]");
equal($$("[data-business-select]:checked").length, 19, "Batch nodes exclude already confirmed");
click('[data-business-confirm-tab="links"]'); equal($$("[data-business-select]").length, 20, "Links paginate at 20");
click("[data-business-select-page]"); click('[data-business-page="2"]'); equal($$("[data-business-select]").length, 11, "Second link page has 11");
click("[data-business-select-page]"); check($("[data-business-confirm-submit]").textContent.includes("50"), "Cross-page and cross-tab selection preserved");
change("[data-business-page-jump]", "999"); equal($("[data-business-page-jump]").value, "2", "Page jump clamped");
click("[data-business-confirm-submit]"); equal($$(".is-node-confirmed").length, 20, "All 20 nodes confirmed"); equal($$(".is-link-confirmed").length, 31, "All drawn links confirmed"); operationClose();
menu("confirm-all"); check($("[data-business-confirm-submit]").disabled, "Confirm-all is idempotent when nothing pending"); operationClose();

menu("map-all"); equal($$("[data-business-table='mapping-targets'] tbody tr").length, 20, "Whole topology mapping covers all 20 routers");
click("[data-business-mapping-next]"); check(businessText().includes("4 / 4"), "All mapping stages complete");
const firstMapping = state().logs.find(function (log) { return log.kind === "全部测绘"; });
equal(state().mappings.all.securityAssociations.length, 20, "Mapping resolves per-asset security associations");
equal(firstMapping.details.delta.nodes.added.length, 20, "First mapping records node delta"); equal(firstMapping.details.delta.links.added.length, 31, "First mapping records link delta"); operationClose();
menu("remap"); click("[data-business-mapping-next]");
const remap = state().logs.filter(function (log) { return log.kind === "重新测绘"; }).at(-1);
equal(remap.details.delta.nodes.added.length, 0, "Repeated mapping compares same scope");
equal(remap.details.delta.links.changed.length, 0, "Confirmation not treated as discovered topology change"); operationClose();
menu("map-step"); for (let stage = 1; stage <= 4; stage += 1) { click("[data-business-mapping-next]"); check(businessText().includes(stage + " / 4"), "Step mapping advances one stage " + stage); } operationClose();
menu("map-step"); click("[data-business-mapping-next]"); key("Escape"); equal(state().logs.at(-1).kind, "测绘取消", "Interrupted mapping logged");
assetMenu("mapping", 10); equal($$("[data-business-table='mapping-targets'] tbody tr").length, 1, "Asset mapping stays within one router"); click("[data-business-mapping-next]"); equal(state().logs.at(-1).assetIds.length, 1, "Asset mapping log identity scoped"); operationClose();

// happy-dom's WheelEvent omits modifier keys; supply the DOM event property.
const zoomEvent = new win.WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 });
Object.defineProperty(zoomEvent, "ctrlKey", { value: true });
$("[data-topology-viewport]").dispatchEvent(zoomEvent);
menu("save-topology"); set("[data-business-snapshot-name]", ""); click("[data-business-save]"); check($("[data-topology-business-status]").textContent.includes("请输入"), "Topology name required");
set("[data-business-snapshot-name]", "传输网管网审核版本"); click("[data-business-save]");
equal(state().snapshots[0].assets.length, 20, "Snapshot stores all nodes"); equal(state().snapshots[0].logicalLinks.length, 31, "Snapshot stores all links");
equal(state().snapshots[0].view.scale, 1.1, "Snapshot stores view scale");
click("[data-business-save]"); equal(state().snapshots[1].version, 2, "Versions increase"); click($$("[data-business-export-snapshot]")[0]);
const downloadedSnapshot = JSON.parse(await app.downloads.at(-1).blob.text()); equal(downloadedSnapshot.version, 2, "Export contains selected version"); operationClose();
menu("global-view"); equal($("[data-topology-scale]").textContent, "100%", "Global display resets view");
menu("save-topology"); click($$("[data-business-load-snapshot]")[0]); equal($("[data-topology-scale]").textContent, "110%", "Saved view can be loaded"); operationClose();
for (let index = 0; index < 12; index += 1) { menu("remap"); click("[data-business-mapping-next]"); operationClose(); }
menu("mapping-log"); equal($$("[data-business-table='mapping-logs'] tbody tr").length, 20, "Logs paginate at 20");
change("[data-business-page-jump]", "1.9"); equal($("[data-business-page-jump]").value, "1", "Fractional page numbers normalize to integers");
change("[data-business-page-size]", "50"); check($$("[data-business-table='mapping-logs'] tbody tr").length > 20, "Log page size selectable");
set("[data-business-search]", "基线"); click("[data-business-query]"); equal($$("[data-business-table='mapping-logs'] tbody tr").length, 3, "Log search works");
const logTrigger = $$("[data-business-log-detail]")[0];
click(logTrigger); check($(".content-layer .content-dialog__body").textContent.includes("recordId"), "Log detail modal contains result identity");
check(!$("[data-topology-business-modal]").hidden, "Log drawer stays mounted behind detail modal");
click('.content-layer button[data-content-dismiss]'); equal(win.document.activeElement, logTrigger, "Closing log detail restores row focus");
click("[data-business-export-logs]"); check((JSON.parse(await app.downloads.at(-1).blob.text())).length >= 20, "Log export contains records"); operationClose();

const serialized = win.localStorage.getItem(storageKey);
const reloaded = await setup(serialized);
equal(reloaded.$$(".is-node-confirmed").length, 20, "Confirmation persists across DOM reload");
reloaded.assetMenu("security-evaluation"); check(reloaded.portraitText().includes("50.0%"), "Baseline persists across DOM reload"); reloaded.portraitClose();
reloaded.menu("save-topology"); equal(reloaded.$$("[data-business-load-snapshot]").length, 2, "Topology versions persist"); reloaded.operationClose();
equal(reloaded.errors, [], "No runtime errors after reload");

// Existing site menu and portraits retain their workflow and space-profile entry.
click("[data-back-overview]");
click('.site-card--city[data-site-id="xiamen"]');
context("[data-topology-canvas]"); check(!$("[data-topology-menu-action='spatial-profile']").hidden, "City retains space profile");
click('[data-topology-menu-action="spatial-profile"]'); check(!$("[data-space-portrait-modal]").hidden, "City space profile still opens");
click('[data-space-portrait-close="button"]');
const citySwitch = $$("[data-device-id]").find(function (button) { return button.getAttribute("aria-label").includes("交换机"); });
context(citySwitch); click('[data-asset-menu-action="portrait"]'); check(!$("[data-asset-portrait-modal]").classList.contains("is-router-portrait"), "City portrait unaffected"); portraitClose();
click("[data-back-overview]");
for (const siteId of $$(".site-card--control").map(function (card) { return card.dataset.siteId; })) {
  click('[data-open-site-id="' + siteId + '"][data-open-domain="service"]');
  context("[data-topology-canvas]"); check(!$("[data-topology-menu-action='spatial-profile']").hidden, "Control site retains space profile " + siteId);
  click('[data-topology-menu-action="spatial-profile"]'); check(!$("[data-space-portrait-modal]").hidden, "Control site space profile opens " + siteId);
  click('[data-space-portrait-close="button"]'); click("[data-back-overview]");
}

const denied = await setup(null, true);
denied.menu("save-topology"); denied.click("[data-business-save]"); check(denied.$("[data-topology-business-status]").textContent.includes("保存失败"), "Storage failure not reported as success");
denied.click("[data-business-export-current]"); equal(denied.downloads.length, 1, "File export survives storage denial"); denied.operationClose();
denied.assetMenu("node-confirm"); denied.click("[data-business-confirm-submit]"); check(denied.$("[data-topology-business-status]").textContent.includes("仅在当前页面"), "Memory-only confirmation clearly reported"); denied.operationClose();

const allConfirm = await setup();
allConfirm.menu("confirm-all"); check(allConfirm.$("[data-business-confirm-submit]").textContent.includes("51"), "One-click confirmation previews whole scope"); allConfirm.click("[data-business-confirm-submit]"); equal(allConfirm.$$(".is-node-confirmed").length, 20, "One-click confirms all nodes"); equal(allConfirm.$$(".is-link-confirmed").length, 31, "One-click confirms all links"); allConfirm.operationClose();
equal(app.errors, [], "No page runtime errors"); equal(denied.errors, [], "No errors on storage denial"); equal(allConfirm.errors, [], "No errors during one-click confirmation");
const malformed = await setup("invalid-json");
malformed.menu("mapping-log"); check(malformed.businessText().includes("尚无测绘日志"), "Malformed local storage leaves workflows usable"); malformed.operationClose();
equal(malformed.errors, [], "No errors from malformed local storage");
const historyState = JSON.parse(serialized);
for (let index = 0; index < 24; index += 1) historyState.baselines.push({ ...historyState.baselines[0], id: "offline-history-" + index });
const longHistory = await setup(JSON.stringify(historyState));
longHistory.assetMenu("security-evaluation"); longHistory.click('[data-router-risk-tab="history"]');
longHistory.click('[data-business-page="2"]'); equal(longHistory.$$("[data-business-table='router-baseline-history'] tbody tr").length, 7, "Long history has a second page");
longHistory.click(longHistory.$$("[data-router-evidence]")[0]); longHistory.operationClose();
longHistory.click('[data-business-page="1"]'); equal(longHistory.$$("[data-business-table='router-baseline-history'] tbody tr").length, 20, "Evidence dialog preserves underlying history pagination");
equal(longHistory.errors, [], "No runtime errors after evidence pagination"); longHistory.portraitClose();
for (const instance of [app, reloaded, denied, allConfirm, malformed, longHistory]) await instance.win.happyDOM.abort();
console.log(JSON.stringify({ assertions: assertions, routers: 20, logicalLinks: 31, baselineRules: 12, runtimeErrors: app.errors.length, acceptance: "offline DOM only" }, null, 2));
