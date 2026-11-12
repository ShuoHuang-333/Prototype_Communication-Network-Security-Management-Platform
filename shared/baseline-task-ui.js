/* Local task records and per-device execution results. No backend dispatch is performed. */
(function () {
  'use strict';
  const key = 'communication-security-baseline-dispatch-v1';
  const esc = value => window.SecurityMonitoringDemo.escapeHtml(String(value ?? '未取得'));
  const layers = window.PlatformContentLayers;
  const labels = { success: '核查成功', failed: '核查失败', running: '核查中' };
  const taskLabels = { success: '核查成功', failed: '存在失败', running: '核查中' };
  let taskLayer, detailLayer, taskColumns, deviceColumns;
  let tasks = [], activeTask, listTrigger, detailTrigger;

  function time(value) {
    const stamp = value == null || value === '' ? NaN : new Date(value).getTime();
    return Number.isFinite(stamp) ? new Date(stamp).toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai', hour12: false, year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).replaceAll('/', '-') : '未取得';
  }

  function referenceTasks() {
    const inventory = window.PlatformSiteInventory;
    const site = inventory.sites.find(item => item.id === 'fuzhou');
    if (!site) return [];
    const assets = inventory.getSiteAssets(site).filter(asset => window.PlatformBaselineChecks.supportFor(asset).supported);
    const batches = [
      { id: 'BL-20261102-0800', dispatchedAt: '2026-11-02T08:00:00+08:00', states: ['success'] },
      { id: 'BL-20261102-0900', dispatchedAt: '2026-11-02T09:00:00+08:00', states: ['success', 'success', 'success', 'failed'] },
      { id: 'BL-20261102-0930', dispatchedAt: '2026-11-02T09:30:00+08:00', states: ['success', 'failed', 'running'] }
    ];
    return batches.map(batch => ({
      id: batch.id,
      name: '福州节点基线核查',
      source: 'local-reference',
      siteLabel: inventory.getSiteLabel(site),
      dispatchedAt: batch.dispatchedAt,
      targetAssetIds: assets.map(asset => asset.id),
      deviceResults: assets.map((asset, index) => {
        const status = batch.states[index % batch.states.length];
        return {
          assetId: asset.id,
          status,
          result: status === 'success' ? window.PlatformBaselineChecks.checkAsset(asset, batch.id) : null
        };
      })
    }));
  }

  function dispatchTime(task) {
    if (task.dispatchedAt != null && task.dispatchedAt !== '') return task.dispatchedAt;
    const times = (task.receipts || []).map(row => row.dispatchedAt)
      .filter(value => value != null && value !== '' && Number.isFinite(new Date(value).getTime()));
    return times.sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  }

  function normalizeTask(task, assets) {
    const receipts = Array.isArray(task.receipts) ? task.receipts.filter(row => row && typeof row === 'object') : [];
    const results = Array.isArray(task.deviceResults) ? task.deviceResults.filter(row => row && row.assetId) : [];
    const resultById = new Map(results.map(row => [row.assetId, row]));
    // Legacy collector acknowledgements identify targets but do not establish device execution results.
    const ids = [...new Set([
      ...(Array.isArray(task.targetAssetIds) ? task.targetAssetIds : []),
      ...receipts.flatMap(row => Array.isArray(row.targetAssetIds) ? row.targetAssetIds : []),
      ...resultById.keys(),
      task.assetId
    ].filter(id => typeof id === 'string' && id.trim()))];
    return {
      ...task,
      receipts,
      dispatchedAt: dispatchTime({ ...task, receipts }),
      targetAssetIds: ids.length || Array.isArray(task.targetAssetIds) ? ids : null,
      deviceResults: ids.map(id => {
        const row = resultById.get(id) || {};
        const asset = assets.get(id) || {
          id, name: row.assetName || id, type: '未取得',
          site: row.siteLabel || task.siteLabel || '未取得', sourceLabel: '未取得'
        };
        return {
          ...row, assetId: id, asset,
          siteLabel: row.siteLabel || asset.site || task.siteLabel || '未取得',
          status: Object.hasOwn(labels, row.status) ? row.status : 'running'
        };
      })
    };
  }

  function readTasks() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { /* Read-only fallback. */ }
    const list = (Array.isArray(saved) ? saved : referenceTasks()).filter(item => item && typeof item === 'object');
    const seen = new Set(list.map(item => item.id));
    (window.SecurityScanTasks?.list({ type: 'baseline' }, false) || []).forEach(task => {
      if (seen.has(task.id)) return;
      list.push({ ...task, name: task.assetName || '节点基线核查', createdAt: task.startedAt });
      seen.add(task.id);
    });
    const inventory = window.PlatformSiteInventory;
    const assets = new Map(inventory.sites.flatMap(site => inventory.getSiteAssets(site)).map(asset => [asset.id, asset]));
    return list.map(task => normalizeTask(task, assets)).sort((a, b) =>
      (new Date(b.dispatchedAt || b.createdAt).getTime() || 0) - (new Date(a.dispatchedAt || a.createdAt).getTime() || 0)
    );
  }

  function counts(task) {
    return (task.deviceResults || []).reduce((total, row) => {
      total[Object.hasOwn(labels, row.status) ? row.status : 'running'] += 1;
      return total;
    }, { success: 0, failed: 0, running: 0 });
  }

  function taskState(task) {
    const count = counts(task);
    if (count.running || !task.deviceResults?.length) return 'running';
    return count.failed ? 'failed' : 'success';
  }

  function taskLabel(task) { return taskLabels[taskState(task)]; }
  function targetCount(task) { return Array.isArray(task.targetAssetIds) ? task.targetAssetIds.length : null; }
  function number(value) { return value == null ? '未取得' : value + ' 台'; }
  function tag(status, text) {
    return '<span class="baseline-task-status baseline-task-status--' + status + '">' + esc(text || labels[status]) + '</span>';
  }
  function makeLayer(className, body) {
    const layer = document.createElement('div');
    layer.className = className;
    layer.hidden = true;
    layer.innerHTML = body;
    document.querySelector('main').appendChild(layer);
    return layer;
  }
  function closeTasks() {
    taskColumns.close(false);
    layers.close(taskLayer);
  }
  function returnToTasks() {
    deviceColumns.close(false);
    layers.close(detailLayer, false);
    layers.open(taskLayer, { trigger: listTrigger, onClose: closeTasks, focus: detailTrigger });
  }
  function showTaskDetail(focus) {
    layers.open(detailLayer, {
      trigger: listTrigger, onClose: returnToTasks,
      focus: focus || detailLayer.querySelector('button[data-task-detail-back]')
    });
  }

  function init() {
    if (taskLayer) return;
    taskLayer = makeLayer('content-layer baseline-task-layer', [
      '<div class="content-layer__backdrop" data-task-close></div>',
      '<section class="content-dialog baseline-task-dialog" role="dialog" aria-modal="true" aria-labelledby="baseline-task-title">',
      '<header class="content-dialog__header"><h3 id="baseline-task-title">核查任务</h3>',
      '<button type="button" class="content-dialog__close" data-task-close aria-label="关闭核查任务">×</button></header>',
      '<div class="content-dialog__body baseline-task-body">',
      '<div class="baseline-task-summary" data-task-summary></div>',
      '<div class="baseline-task-toolbar"><button type="button" class="button-secondary" data-task-reset>重置</button>',
      '<button type="button" class="button-secondary" data-task-refresh>刷新</button></div>',
      '<div data-task-conditions class="baseline-active-conditions" hidden></div>',
      '<div class="monitor-table-scroll"><table class="monitor-table baseline-task-table"><thead></thead><tbody></tbody></table></div>',
      '</div></section>'
    ].join(''));
    detailLayer = makeLayer('content-layer baseline-task-detail-layer', [
      '<div class="content-layer__backdrop" data-task-detail-back></div>',
      '<section class="content-dialog baseline-task-detail" role="dialog" aria-modal="true" aria-labelledby="baseline-task-detail-title">',
      '<header class="content-dialog__header"><h3 id="baseline-task-detail-title">核查任务详情</h3>',
      '<button type="button" class="button-secondary baseline-dialog-back" data-task-detail-back aria-label="返回核查任务">← 返回</button></header>',
      '<div class="content-dialog__body"><dl class="monitor-dl" data-task-meta></dl>',
      '<div class="baseline-task-summary" data-task-detail-summary></div>',
      '<div class="monitor-table-scroll"><table class="monitor-table baseline-task-table baseline-task-devices"><thead></thead><tbody></tbody></table></div>',
      '</div></section>'
    ].join(''));
    taskColumns = window.TableColumnControls.create([
      { label: '序号', controls: false },
      { label: '任务名称／编号', value: task => (task.name || '') + ' ' + task.id, filterKind: 'text' },
      { label: '下发时间', value: task => time(task.dispatchedAt), filterKind: 'date', sortable: true },
      { label: '核查范围', key: 'siteLabel', filterKind: 'enum' },
      { label: '目标设备数', value: targetCount, filterKind: false, sortable: true, kind: 'number' },
      { label: '任务情况', value: taskLabel, filterKind: 'enum' },
      { label: '操作', controls: false }
    ], { defaultSort: { index: 2, direction: 'desc' } });
    deviceColumns = window.TableColumnControls.create([
      { label: '序号', controls: false },
      { label: '所属节点', key: 'siteLabel', filterKind: 'enum' },
      { label: '设备名称', value: row => row.asset.name, filterKind: 'text' },
      { label: '执行状态', value: row => labels[row.status], filterKind: 'enum' },
      { label: '操作', controls: false }
    ]);
    taskLayer.querySelectorAll('[data-task-close]').forEach(node => node.addEventListener('click', closeTasks));
    detailLayer.querySelectorAll('[data-task-detail-back]').forEach(node => node.addEventListener('click', returnToTasks));
    taskLayer.querySelector('[data-task-reset]').addEventListener('click', () => {
      taskColumns.reset();
      renderTasks();
    });
    taskLayer.querySelector('[data-task-refresh]').addEventListener('click', () => {
      tasks = readTasks();
      renderTasks(false);
    });
    taskLayer.addEventListener('click', event => {
      const summary = event.target.closest('[data-task-state]');
      if (summary) {
        taskColumns.setFilter(5, summary.dataset.taskState ? [taskLabels[summary.dataset.taskState]] : undefined);
        renderTasks();
      }
      const button = event.target.closest('[data-task-detail]');
      if (button) openDetail(button.dataset.taskDetail, button);
      const condition = event.target.closest('[data-task-remove]');
      if (condition) {
        taskColumns.setFilter(Number(condition.dataset.taskRemove), undefined);
        renderTasks();
      }
    });
    detailLayer.addEventListener('click', event => {
      const button = event.target.closest('[data-task-result]');
      if (!button) return;
      const device = activeTask.deviceResults.find(row => row.assetId === button.dataset.taskResult);
      if (!device) return;
      deviceColumns.close(false);
      layers.close(detailLayer, false);
      window.PlatformBaselineMonitoring.openTaskResult(device, labels[device.status], button, () => showTaskDetail(button));
    });
  }

  function renderTasks(reset = true) {
    const table = taskLayer.querySelector('table');
    const shown = taskColumns.apply(tasks);
    const filter = taskColumns.getFilter(5) || [];
    const summaries = [
      ['', '全部任务', tasks.length],
      ['failed', '存在失败', tasks.filter(task => taskState(task) === 'failed').length],
      ['running', '核查中', tasks.filter(task => taskState(task) === 'running').length]
    ];
    taskLayer.querySelector('[data-task-summary]').innerHTML = summaries.map(([state, label, count]) => {
      const pressed = state ? filter.length === 1 && filter[0] === taskLabels[state] : !filter.length;
      return '<button type="button" class="baseline-task-summary__item" data-task-state="' + state + '" aria-pressed="' + pressed + '"><span>' + label + '</span><strong>' + count + '</strong></button>';
    }).join('');
    table.querySelector('thead').innerHTML = taskColumns.header().replace(/^<thead>|<\/thead>$/g, '');
    table.querySelector('tbody').innerHTML = shown.length ? shown.map((task, index) => {
      const count = counts(task);
      const status = taskState(task);
      const summary = status === 'running' ? '' : '<small>成功 ' + count.success + '、失败 ' + count.failed + '</small>';
      return [
        '<tr data-baseline-task-id="' + esc(task.id) + '"><td>' + (index + 1) + '</td>',
        '<td><strong>' + esc(task.name || '基线核查') + '</strong><small>' + esc(task.id) + '</small></td>',
        '<td>' + esc(time(task.dispatchedAt)) + '</td><td>' + esc(task.siteLabel) + '</td>',
        '<td>' + number(targetCount(task)) + '</td>',
        '<td>' + tag(status, taskLabels[status]) + summary + '</td>',
        '<td><button type="button" class="monitor-link" data-task-detail="' + esc(task.id) + '">查看详情</button></td></tr>'
      ].join('');
    }).join('') : '<tr><td colspan="7" class="monitor-empty">当前条件下没有核查任务</td></tr>';
    const host = taskLayer.querySelector('[data-task-conditions]');
    const conditions = taskColumns.conditions();
    host.hidden = !conditions.length;
    host.innerHTML = conditions.map(condition =>
      '<button type="button" data-task-remove="' + condition.index + '">' + esc(condition.label + '：' + condition.text) + ' ×</button>'
    ).join('');
    taskColumns.bind(table, renderTasks);
    layers.paginate(table, { label: '核查任务分页' }).update(reset === true);
  }

  function openDetail(id, button) {
    activeTask = tasks.find(item => item.id === id);
    if (!activeTask) return;
    detailTrigger = button;
    taskColumns.close(false);
    deviceColumns.reset();
    const count = counts(activeTask);
    detailLayer.querySelector('[data-task-meta]').innerHTML = [
      ['任务编号', activeTask.id], ['任务名称', activeTask.name],
      ['核查范围', activeTask.siteLabel], ['目标设备数', number(targetCount(activeTask))],
      ['下发时间', time(activeTask.dispatchedAt)]
    ].map(([label, value]) => '<dt>' + label + '</dt><dd>' + esc(value) + '</dd>').join('');
    detailLayer.querySelector('[data-task-detail-summary]').innerHTML = [
      ['success', '执行成功', count.success], ['failed', '执行失败', count.failed]
    ].map(([status, label, value]) =>
      '<div class="baseline-task-summary__item baseline-task-summary__item--' + status + '"><span>' + label + '</span><strong>' + value + '</strong><span>台</span></div>'
    ).join('');
    renderDevices();
    layers.close(taskLayer, false);
    showTaskDetail();
    detailLayer.querySelector('.content-dialog__body').scrollTop = 0;
    detailLayer.querySelector('.monitor-table-scroll').scrollTop = 0;
  }

  function renderDevices() {
    const table = detailLayer.querySelector('table');
    const rows = deviceColumns.apply(activeTask.deviceResults);
    table.querySelector('thead').innerHTML = deviceColumns.header().replace(/^<thead>|<\/thead>$/g, '');
    table.querySelector('tbody').innerHTML = rows.length ? rows.map((row, index) => [
      '<tr data-task-device-id="' + esc(row.assetId) + '"><td>' + (index + 1) + '</td>',
      '<td>' + esc(row.siteLabel) + '</td><td>' + esc(row.asset.name) + '</td>',
      '<td>' + tag(row.status) + '</td>',
      '<td><button type="button" class="monitor-link" data-task-result="' + esc(row.assetId) + '">核查详情</button></td></tr>'
    ].join('')).join('') : '<tr><td colspan="5" class="monitor-empty">' +
      (activeTask.deviceResults.length ? '当前条件下没有设备核查记录' : '尚未取得本次任务的设备核查记录') + '</td></tr>';
    deviceColumns.bind(table, renderDevices);
    layers.paginate(table, { label: '设备核查记录分页' }).update(true);
  }

  function open(button) {
    init();
    listTrigger = button;
    tasks = readTasks();
    taskColumns.reset();
    renderTasks();
    layers.open(taskLayer, { trigger: listTrigger, onClose: closeTasks });
  }
  document.addEventListener('DOMContentLoaded', () =>
    document.querySelector('[data-baseline-tasks-open]')?.addEventListener('click', event => open(event.currentTarget))
  );
  window.PlatformBaselineTaskUI = Object.freeze({ open, readTasks, taskLabel, dispatchLabel: taskLabel, storageKey: key });
}());
