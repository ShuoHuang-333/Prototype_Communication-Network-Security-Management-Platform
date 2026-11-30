/* Independent test-device records for the weak-password interface; no device scanning. */
(function () {
  'use strict';
  const { inventory, escapeHtml } = window.SecurityMonitoringDemo;
  const layers = window.PlatformContentLayers;
  const referenceRecords = [
    { id: 'weak-test-01', site: '测试节点', type: '服务器', name: '测试服务器 01', ip: '192.0.2.11', checkedAt: '2019-07-11 18:29:18', findings: [{ username: 'abc', password: '123456', description: '口令过于简单' }] },
    { id: 'weak-test-02', site: '测试节点', type: '网管终端', name: '测试网管终端 01', ip: '192.0.2.12', checkedAt: '2019-07-11 18:30:18', findings: [] }
  ];
  const assetIds = ["shanghai-ict-asset-server-01", "shanghai-dispatch-asset-terminal-01"];
  const assets = new Map(inventory.sites.flatMap(site => inventory.getSiteAssets(site)).map(asset => [asset.id, asset]));
  const records = (inventory.region === "shanghai" ? assetIds.flatMap((id, index) => {
    const asset = assets.get(id);
    return asset ? [{ ...referenceRecords[index], ...asset, checkedAt: "2026-11-30 09:25:00" }] : [];
  }) : referenceRecords).filter(asset => window.PlatformBaselineChecks.supportFor(asset).category === "host");
  const result = row => row.findings.length ? '存在弱口令' : '无弱口令';
  const columns = window.TableColumnControls.create([
    { label: '序号', controls: false },
    { label: '所属节点', key: 'site', filterKind: 'enum' },
    { label: '设备类型', key: 'type', filterKind: 'enum' },
    { label: '设备名称', key: 'name', filterKind: 'text' },
    { label: '核查结果', value: result, filterKind: 'enum' },
    { label: '操作', controls: false }
  ]);
  const detailColumns = window.TableColumnControls.create([
    { label: '用户名', key: 'username', filterKind: 'text' },
    { label: '密码', key: 'password', filterKind: 'text' },
    { label: '描述', key: 'description', filterKind: 'text' }
  ]);
  let detailRecord = null;
  const table = document.querySelector('[data-weak-table]');
  const detailTable = document.querySelector('[data-weak-detail-table]');
  const layer = document.querySelector('[data-weak-detail]');
  const display = value => escapeHtml(value == null || value === '' ? '—' : String(value));
  function render() {
    const visible = columns.apply(records);
    table.querySelector('thead').outerHTML = columns.header();
    table.querySelector('tbody').innerHTML = visible.length ? visible.map((row, index) =>
      '<tr data-weak-row="' + display(row.id) + '"><td>' + (index + 1) + '</td><td>' + display(row.site) + '</td><td>' + display(row.type) + '</td><td class="monitor-asset-name">' + display(row.name) + '</td><td><span class="status-tag status-tag--' + (row.findings.length ? 'danger' : 'success') + '">' + result(row) + '</span></td><td><button type="button" class="monitor-link" data-weak-open="' + display(row.id) + '">查看详情</button></td></tr>'
    ).join('') : '<tr><td class="monitor-empty" colspan="6">当前条件下没有弱口令核查记录。</td></tr>';
    document.querySelector('[data-weak-count]').textContent = '显示 ' + visible.length + ' / ' + records.length + ' 台';
    columns.bind(table, render);
    layers.paginate(table, { label: '弱口令扫描结果分页' }).update(true);
  }
  function close() { detailColumns.close(false); detailRecord = null; layers.close(layer); }
  function renderDetail() {
    if (!detailRecord) return;
    const findings = detailColumns.apply(detailRecord.findings);
    detailTable.querySelector('thead').outerHTML = detailColumns.header();
    detailTable.querySelector('tbody').innerHTML = findings.length ? findings.map(finding =>
      '<tr><td>' + display(finding.username) + '</td><td>' + display(finding.password) + '</td><td>' + display(finding.description) + '</td></tr>'
    ).join('') : '<tr><td class="monitor-empty" colspan="3">' + (detailRecord.findings.length ? '当前条件下没有匹配的弱口令。' : '未发现弱口令。') + '</td></tr>';
    detailColumns.bind(detailTable, renderDetail);
    layers.paginate(detailTable, { label: '弱口令详情分页' }).update(true);
  }
  function open(row, trigger) {
    columns.close(false);
    detailColumns.close(false);
    detailColumns.reset();
    detailRecord = row;
    document.querySelector('[data-weak-detail-name]').textContent = row.name;
    document.querySelector('[data-weak-detail-ip]').textContent = row.ip || '—';
    document.querySelector('[data-weak-detail-time]').textContent = row.checkedAt || '—';
    document.querySelector('[data-weak-detail-state]').textContent = result(row);
    renderDetail();
    layers.open(layer, { trigger, onClose: close, focus: layer.querySelector('button[data-weak-close]') });
  }
  table.addEventListener('click', event => {
    const button = event.target.closest('[data-weak-open]');
    if (!button) return;
    const row = records.find(item => item.id === button.dataset.weakOpen);
    if (row) open(row, button);
  });
  document.querySelector('[data-weak-reset]').addEventListener('click', () => { columns.close(false); columns.reset(); render(); });
  document.querySelectorAll('[data-weak-close]').forEach(button => button.addEventListener('click', close));
  document.querySelectorAll('[data-baseline-view]').forEach(button => button.addEventListener('click', () => columns.close(false)));
  render();
}());
