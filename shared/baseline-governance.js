(function () {
  "use strict";

  const storageKey = "communication-security-baseline-governance-v1";
  const core = window.PlatformBaselineChecks;
  let memoryState = null;

  function timestamp(date) {
    return date.toLocaleString("zh-CN", { hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function defaultRules() {
    return core.getRuleCatalog().map(function (rule) {
      return Object.assign({}, rule, {
        enabled: true,
        version: "1.0.0",
        versionHistory: [{ version: "1.0.0", updatedAt: "", note: "初始版本" }]
      });
    });
  }

  function defaults() {
    return {
      schedules: {
        baseline: { frequency: "7", customDays: 7 },
        vulnerability: { frequency: "7", customDays: 7 }
      },
      rules: defaultRules(),
      vulnerability: {
        version: "1.0.0",
        updatedAt: "",
        items: core.getVulnerabilityCatalog()
      }
    };
  }

  function read() {
    const base = defaults();
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "null");
      if (!saved || typeof saved !== "object") return memoryState || base;
      return {
        schedules: Object.assign({}, base.schedules, saved.schedules || {}),
        rules: Array.isArray(saved.rules) ? saved.rules : base.rules,
        vulnerability: Object.assign({}, base.vulnerability, saved.vulnerability || {}, {
          items: saved.vulnerability && Array.isArray(saved.vulnerability.items) ? saved.vulnerability.items : base.vulnerability.items
        })
      };
    } catch (_) { return memoryState || base; }
  }

  function write(state, { requireStorage = false } = {}) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
      memoryState = state;
      return true;
    } catch (_) {
      if (!requireStorage) memoryState = state;
      return false;
    }
  }

  function nextVersion(version) {
    const parts = String(version || "1.0.0").split(".").map(value => Math.max(0, Number.parseInt(value, 10) || 0));
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    return parts.slice(0, 3).join(".");
  }

  function updateVulnerabilityLibrary(catalog) {
    const state = read();
    if (Array.isArray(catalog)) state.vulnerability.items = catalog.map(function (item) { return Object.assign({}, item); });
    state.vulnerability.version = nextVersion(state.vulnerability.version);
    state.vulnerability.updatedAt = timestamp(new Date());
    write(state);
    return state.vulnerability;
  }

  window.PlatformBaselineGovernance = Object.freeze({ storageKey, defaults, read, write, timestamp, nextVersion, updateVulnerabilityLibrary });
}());
