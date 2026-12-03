(function () {
  'use strict';

  const { inventory, escapeHtml: escape } = window.SecurityMonitoringDemo;
  const layers = window.PlatformContentLayers;
  const { models, snapshots } = window.OperationPolicyModels;
  const assets = inventory.sites.flatMap(site => inventory.getSiteAssets(site));
  const firewalls = assets.filter(asset => asset.type === '防火墙');
  const valueText = value => value == null || value === '' ? '—' : String(value);
  const fieldValue = ([key, , format], row) => typeof format === 'function'
    ? format(row[key]) : format?.[row[key]] ?? row[key];

  function ipRange(start, end) {
    if (!end || end === start) return start;
    return valueText(start) + ' 至 ' + end;
  }

  function modelColumns(model) {
    return model.columns.map(key => {
      if (key === 'sourceRange') return ['源IP范围', row => ipRange(row.SOURCE_BEGIN_IP, row.SOURCE_END_IP)];
      if (key === 'destRange') return ['目的IP范围', row => ipRange(row.DEST_BEGIN_IP, row.DEST_END_IP)];
      const field = model.fields.find(field => field[0] === key);
      return [field[1], row => fieldValue(field, row), key === 'ENABLE_STATUS' || key === 'STATUS'];
    });
  }

  function createTable(section, label, onDetails) {
    section.innerHTML = `<div class="policy-table-wrap" tabindex="0" aria-label="${label}">
      <table class="policy-table"><thead><tr></tr></thead><tbody></tbody></table></div>`;
    const table = section.querySelector('table');
    const head = table.querySelector('thead tr');
    const body = table.querySelector('tbody');
    const pager = layers.paginate(table, { container: table.parentElement, label: label + '分页' });
    let entries = [];
    if (onDetails) table.addEventListener('click', event => {
      const trigger = event.target.closest('[data-policy-detail]');
      if (trigger) onDetails(entries[Number(trigger.dataset.policyDetail)], trigger);
    });
    return {
      render(columns, rows, empty, reset = true) {
        entries = rows;
        const headings = columns.map(([title]) => title);
        if (onDetails) headings.push('操作');
        head.innerHTML = headings.map(title => `<th scope="col">${escape(title)}</th>`).join('');
        body.innerHTML = rows.map((row, index) => {
          const cells = columns.map(([, read, status]) => {
            const value = escape(valueText(read(row)));
            const style = value === '启用' ? ' status-tag--success' : '';
            const content = status && value !== '—' ? `<span class="status-tag policy-status-tag${style}">${value}</span>` : value;
            return '<td>' + content + '</td>';
          }).join('');
          const detail = onDetails ? `<td><button type="button" class="policy-link" data-policy-detail="${index}">查看详情</button></td>` : '';
          return '<tr>' + cells + detail + '</tr>';
        }).join('') || `<tr data-content-empty><td class="policy-empty" colspan="${headings.length}">${empty}</td></tr>`;
        pager.update(reset);
      }
    };
  }

  function showDetails(model, row, asset, trigger) {
    const wideFields = ['POLICY', 'ADDRESS_INFO', 'SERVICE_INFO', 'SOURCE_GROUP_NAME', 'TARGET_GROUP_NAME', 'SERVICE_GROUP_NAME'];
    const subject = [['设备名称', asset.name], ['所属区域', asset.site]];
    const facts = subject.map(([label, value]) => ({ label, value })).concat(model.fields.map(field => ({
      label: field[1], value: fieldValue(field, row), wide: wideFields.includes(field[0])
    })));
    layers.showDetail(model.label + '详情', '<dl class="policy-facts">' + facts.map(({ label, value, wide }) =>
      `<div${wide ? ' class="policy-facts-wide"' : ''}><dt>${escape(label)}</dt><dd>${escape(valueText(value))}</dd></div>`
    ).join('') + '</dl>', trigger);
  }

  function setupFirewall() {
    const panel = document.querySelector('[data-firewall-policy]');
    const options = firewalls.map(asset => `<option value="${escape(asset.id)}">${escape(asset.name)}</option>`).join('');
    panel.innerHTML = `<header class="policy-toolbar">
      <label>防火墙 <select data-policy-firewall ${options ? '' : 'disabled'}>${options || '<option>暂无防火墙</option>'}</select></label>
      <span class="policy-device-address" data-policy-firewall-ip></span>
    </header>
    <div class="policy-model-toolbar">
      <div class="policy-model-tabs" role="group" aria-label="防火墙策略模型">
        ${Object.entries(models).map(([key, model]) => `<button type="button" data-policy-model="${key}" aria-pressed="${key === 'acl'}">${model.label}</button>`).join('')}
      </div>
      <label>关键词 <input type="search" data-policy-search></label>
    </div>
    <div data-policy-firewall-table></div>`;
    let modelKey = 'acl';
    const select = panel.querySelector('[data-policy-firewall]');
    const search = panel.querySelector('[data-policy-search]');
    const asset = () => firewalls.find(item => item.id === select.value);
    const list = createTable(panel.querySelector('[data-policy-firewall-table]'), '防火墙策略表',
      (row, trigger) => showDetails(models[modelKey], row, asset(), trigger));
    function render() {
      const model = models[modelKey];
      const device = asset();
      panel.querySelector('[data-policy-firewall-ip]').textContent = device?.managementIp || device?.ip || '';
      const source = snapshots[device?.id]?.[modelKey] || [];
      const query = search.value.trim().toLowerCase();
      const rows = query ? source.filter(row => model.fields.some(field =>
        valueText(fieldValue(field, row)).toLowerCase().includes(query))) : source;
      list.render(modelColumns(model), rows, query ? '未找到符合条件的记录' : '暂无' + model.label + '记录');
    }
    panel.querySelectorAll('[data-policy-model]').forEach(button => button.addEventListener('click', () => {
      modelKey = button.dataset.policyModel;
      panel.querySelectorAll('[data-policy-model]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      search.value = '';
      render();
    }));
    select.addEventListener('change', () => { search.value = ''; render(); });
    search.addEventListener('input', render);
    render();
  }

  function setupTabs() {
    const tabs = Array.from(document.querySelectorAll('[data-operation-tab]'));
    function select(active) {
      tabs.forEach(tab => {
        const isActive = tab === active;
        tab.tabIndex = isActive ? 0 : -1;
        tab.setAttribute('aria-selected', String(isActive));
        const panel = document.getElementById(tab.getAttribute('aria-controls'));
        panel.hidden = !isActive;
        if (isActive) panel.dispatchEvent(new Event('operation-view-open'));
      });
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', event => {
        const positions = { ArrowLeft: index + tabs.length - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
        if (!Object.hasOwn(positions, event.key)) return;
        event.preventDefault();
        const target = tabs[positions[event.key] % tabs.length];
        select(target);
        target.focus();
      });
    });
  }

  setupTabs();
  setupFirewall();
}());
