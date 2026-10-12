(function () {
  "use strict";

  const STORAGE_KEY = "security-monitoring-demo-scan-tasks-v1";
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

  function writeTasks(tasks) {
    fallbackTasks = tasks.slice();
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallbackTasks)); } catch (_) { memoryOnly = true; }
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
    const current = latest(query);
    if (current && !progress(current).done) return current;
    const task = {
      id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8),
      type: options.type,
      scope: options.scope,
      siteId: options.siteId,
      siteLabel: options.siteLabel,
      assetId: options.assetId || "",
      assetName: options.assetName || "",
      score: Number.isFinite(options.score) ? options.score : null,
      totalUnits: Math.max(1, Number(options.totalUnits) || 1),
      unitLabel: options.unitLabel,
      startedAt: Date.now(),
      durationMs: Math.max(1000, Number(options.durationMs) || DEFAULT_DURATION_MS)
    };
    const tasks = readTasks();
    tasks.push(task);
    writeTasks(tasks);
    return task;
  }

  window.SecurityScanTasks = { BASELINE_ITEM_COUNT: BASELINE_ITEM_COUNT, start: start, latest: latest, list: list, progress: progress };
}());
