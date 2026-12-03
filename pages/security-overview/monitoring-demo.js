(function () {
  "use strict";

  const inventory = window.PlatformSiteInventory;
  if (!inventory) throw new Error("主备调及地市拓扑资产清单未加载");

  function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  }

  function seedFor(value) {
    let seed = 0;
    for (const character of value) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
    return seed;
  }

  function familyFor(asset) {
    if (asset.type.includes("服务器")) return "server";
    if (asset.type.includes("终端")) return "terminal";
    if (asset.type.includes("纵向加密")) return "encryption";
    if (asset.type.includes("防火墙")) return "firewall";
    if (asset.type.includes("路由器")) return "router";
    if (asset.type.includes("交换机")) return "switch";
    if (asset.type.includes("网元")) return "gateway";
    if (asset.type.includes("检测") || asset.type.includes("审计") || asset.type.includes("采集")) return "security";
    return "device";
  }

  function getInitialSite() {
    const id = new URLSearchParams(window.location.search).get("site");
    return inventory.sites.find(function (site) { return site.id === id; }) || inventory.sites[0];
  }

  function renderSiteOptions(select, selectedId) {
    select.innerHTML = inventory.sites.map(function (site) {
      return '<option value="' + escapeHtml(site.id) + '"' + (site.id === selectedId ? ' selected' : '') + '>' +
        escapeHtml(inventory.getSiteLabel(site)) + '</option>';
    }).join("");
  }

  function syncNavigationSite(siteId) {
    document.querySelectorAll('.primary-dropdown__item[href]').forEach(function (link) {
      if (!/\/(security-assessment|operation-security|network-attack)\//.test(link.pathname)) return;
      const url = new URL(link.href);
      if (/\/(security-assessment|operation-security)\//.test(url.pathname)) url.searchParams.delete("site");
      else url.searchParams.set("site", siteId);
      link.href = url.href;
    });
  }

  function updateCanvasScale() {
    const viewport = document.getElementById("prototype-viewport");
    const stage = document.getElementById("prototype-stage");
    const canvas = document.getElementById("prototype-canvas");
    if (!viewport || !stage || !canvas) return;
    const scale = Math.max(0.68, Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080));
    stage.style.width = Math.round(1920 * scale) + "px";
    stage.style.height = Math.round(1080 * scale) + "px";
    canvas.style.transform = "scale(" + scale + ")";
  }

  document.addEventListener("DOMContentLoaded", updateCanvasScale);
  window.addEventListener("resize", updateCanvasScale);
  window.addEventListener("load", updateCanvasScale);

  window.SecurityMonitoringDemo = Object.freeze({
    inventory: inventory,
    escapeHtml: escapeHtml,
    seedFor: seedFor,
    familyFor: familyFor,
    getInitialSite: getInitialSite,
    renderSiteOptions: renderSiteOptions,
    syncNavigationSite: syncNavigationSite
  });
}());
