/* Reference states transcribed from the supplied screenshots, not a collection API.
 * Negative utilization and inconsistent connection counts are deliberately unknown.
 * list(view) is the read interface consumed by the page; no monitoring writes exist.
 */
(function () {
  'use strict';
  const lists = { application: [], process: [], service: [] };
  const summary = [
    { label: '服务器', icon: 'server', metrics: ['严重异常', '轻微异常', '断联'] },
    { label: '应用', icon: 'application', metrics: ['严重异常', '轻微异常', '停止'] },
    { label: '进程', icon: 'process', metrics: ['主进程异常', '备进程异常', 'LB进程异常'] },
    { label: '服务', icon: 'service', metrics: ['未接通'] }
  ];
  const database = {
    address: '10.200.102.180', role: '主', status: '预警', averageMs: 6,
    thresholdMs: 200, readMs: 9, writeMs: 4, maximumMs: 350,
    connections: null, activeConnections: null, idleConnections: null,
    tablespacePercent: 80.4, usedTablespace: 12357, freeTablespace: 3012
  };
  const serviceBus = [
    { name: 'Broker-0', address: '10.200.102.182:2479', nodeStatus: '正常', healthStatus: '正常' },
    { name: 'Broker-1', address: '10.200.102.183:2479', nodeStatus: '正常', healthStatus: '正常' },
    { name: 'Broker-2', address: '10.200.102.184:2479', nodeStatus: '异常', healthStatus: '正常' }
  ];
  const messageBus = [
    { name: 'Broker-0', address: '10.200.102.180:9094', nodeStatus: '异常', cpuPercent: null, memoryPercent: null, diskPercent: 0 },
    { name: 'Broker-1', address: '10.200.102.181:9094', nodeStatus: '正常', cpuPercent: 0, memoryPercent: 0, diskPercent: 0 },
    { name: 'Broker-2', address: '10.200.102.185:9094', nodeStatus: '正常', cpuPercent: 0, memoryPercent: 0, diskPercent: 0 }
  ];
  window.PlatformMonitoringData = Object.freeze({
    list(view) { return (lists[view] || []).map(row => ({ ...row })); },
    summary: summary.map(group => ({ ...group, metrics: group.metrics.map(label => ({ label, count: 0 })) })),
    database, serviceBus, messageBus
  });
}());
