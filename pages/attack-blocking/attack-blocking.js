(function () {
  'use strict';
  const table = document.querySelector('[data-blocking-table]');
  const columns = window.TableColumnControls.create([
    { label: '序号', controls: false },
    { label: '区域', key: 'region', filterKind: 'enum' },
    { label: '设备名称', key: 'name' },
    { label: 'IP', key: 'ip' },
    { label: '安全区', key: 'zone', filterKind: 'enum' },
    { label: '资产类型', key: 'type', filterKind: 'enum' },
    { label: '告警', key: 'alarms', kind: 'number', filterKind: false, sortable: true },
    { label: '运行状态', key: 'status', filterKind: 'enum' },
    { label: '阻断方式', key: 'mode', filterKind: 'enum' },
    { label: '最近一次阻断时间', key: 'lastBlockedAt', filterKind: 'date', sortable: true },
    { label: '近三个月阻断次数', key: 'blockCount', kind: 'number', filterKind: false, sortable: true },
    { label: '操作', controls: false }
  ]);
  const pager = window.PlatformContentLayers.paginate(table);
  const status = document.querySelector('[data-blocking-status]');

  function render(resetPage) {
    columns.apply([]);
    table.tHead.outerHTML = columns.header();
    pager.update(resetPage);
  }

  columns.bind(table, () => render(true));
  columns.bindToolbar(document.querySelector('[data-blocking-filter]'), table, () => render(true));
  document.querySelector('[data-blocking-refresh]').addEventListener('click', () => {
    columns.close(false);
    render(false);
    status.textContent = '已刷新';
  });
  document.querySelector('[data-blocking-reset]').addEventListener('click', () => {
    columns.close(false);
    columns.reset();
    render(true);
    status.textContent = '';
  });
  render(true);
}());
