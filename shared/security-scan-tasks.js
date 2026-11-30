(function () {
  "use strict";

  const STORAGE_KEY = "security-monitoring-demo-scan-tasks-v1" + (window.PlatformSiteInventory?.region === "shanghai" ? "-shanghai" : "");
  const BASELINE_ITEM_COUNT = 8;
  const DEFAULT_DURATION_MS = 2000;
  let fallbackTasks = [];
  let memoryOnly = false;

  function readTasks() {
    if (memoryOnly) return fallbackTasks.slice();
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) {
        fallbackTasks = saved.filter(function (task) { return task && typeof task === "object"; });
        return fallbackTasks.slice();
      }
    } catch (_) {
      // Some file:// browser contexts deny storage; keep the running page usable.
    }
    return fallbackTasks.slice();
  }

  function writeTasks(tasks, requireStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      memoryOnly = false;
    } catch (_) {
      if (requireStorage) return false;
      memoryOnly = true;
    }
    fallbackTasks = tasks.slice();
    return true;
  }

  function progress(task) {
    if (!task) return null;
    const elapsed = Math.max(0, Date.now() - task.startedAt);
    const percent = Math.min(100, Math.floor(elapsed / task.durationMs * 100));
    const done = elapsed >= task.durationMs;
    return {
      percent: done ? 100 : percent,
      completedUnits: done ? task.totalUnits : Math.min(task.totalUnits, Math.floor(task.totalUnits * percent / 100)),
      done: done
    };
  }

  function matches(task, query) {
    return Object.keys(query).every(function (key) { return task[key] === query[key]; });
  }

  function latest(query, completedOnly) {
    const tasks = readTasks();
    for (let index = tasks.length - 1; index >= 0; index -= 1) {
      if (matches(tasks[index], query) && (!completedOnly || progress(tasks[index]).done)) return tasks[index];
    }
    return null;
  }

  function list(query, completedOnly) {
    return readTasks().filter(function (task) {
      return matches(task, query) && (!completedOnly || progress(task).done);
    }).reverse();
  }

  function start(options) {
    const query = { type: options.type, scope: options.scope, siteId: options.siteId };
    if (options.scope === "asset") query.assetId = options.assetId;
    const tasks = readTasks();
    const existing = options.id && tasks.find(task => task.id === options.id);
    if (existing) return existing;
    const current = tasks.findLast(task => matches(task, query));
    if (current && !progress(current).done) return current;
    const startedAt = Date.now();
    const task = {
      id: options.id || String(startedAt) + "-" + Math.random().toString(36).slice(2, 8),
      type: options.type,
      scope: options.scope,
      siteId: options.siteId,
      siteLabel: options.siteLabel,
      assetId: options.assetId || "",
      assetName: options.assetName || "",
      score: Number.isFinite(options.score) ? options.score : null,
      totalUnits: Math.max(1, Number(options.totalUnits) || 1),
      unitLabel: options.unitLabel,
      startedAt: startedAt,
      durationMs: Math.max(1000, Number(options.durationMs) || DEFAULT_DURATION_MS)
    };
    if (options.scope === "asset" || options.scope === "province") task.dispatchedAt = startedAt;
    if (options.targetAssetIds) task.targetAssetIds = options.targetAssetIds.slice();
    if (options.createDeviceResults) {
      task.deviceResults = options.createDeviceResults(task.id);
      task.resultsAvailableAt = startedAt + task.durationMs;
    }
    tasks.push(task);
    return writeTasks(tasks, options.requireStorage) ? task : null;
  }

  function withLock(action) {
    const locks = window.navigator?.locks;
    return locks ? locks.request(STORAGE_KEY, action) : Promise.resolve().then(action);
  }

  window.SecurityScanTasks = { BASELINE_ITEM_COUNT: BASELINE_ITEM_COUNT, storageKey: STORAGE_KEY, start: start, latest: latest, list: list, progress: progress, withLock: withLock };
}());
