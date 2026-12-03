(function () {
  'use strict';

  const panel = document.querySelector('[data-encryption-config]');
  if (!panel) return;

  const { inventory, escapeHtml: escape } = window.SecurityMonitoringDemo;
  const layers = window.PlatformContentLayers;
  const editable = panel.dataset.encryptionConfig === 'manage';
  const storageKey = 'operation-encryption-config-v1';
  const deviceKey = asset => asset.siteId + ':' + asset.id;
  const devices = new Map(inventory.sites.flatMap(site => inventory.getSiteAssets(site))
    .filter(asset => asset.type === '纵向加密装置').map(asset => [deviceKey(asset), asset]));
  const names = { tunnel: '隧道', policy: '策略' };
  let selectedDevice = devices.keys().next().value || '';
  let selectedTunnel = '';

  const fields = {
    tunnel: [
      ['id', '隧道ID', 'text', true],
      ['description', '隧道描述', 'text'],
      ['localIp', '本地设备协商 IP', 'text'],
      ['remoteIp', '远程设备协商 IP', 'text', true],
      ['remoteMask', '远程设备子网掩码', 'text'],
      ['standbyIp', '远程设备备用协商 IP', 'text'],
      ['standbyMask', '远程备用设备子网掩码', 'text'],
      ['timeout', '协商超时（秒，10–600）', 'number'],
      ['retry', '协商重试次数（2–15）', 'number'],
      ['mtu', '路径 MTU（字节，100–1500）', 'number'],
      ['replay', '抗重播窗口大小（包，8–255）', 'number'],
      ['lifetime', '硬生存周期（千包）', 'number'],
      ['padding', '填充字节（十六进制）', 'text'],
      ['enabled', '启用状态', 'select', true, [['1', '启用'], ['0', '关闭']]],
      ['mode', '隧道模式', 'select', true, [['0', '密通模式'], ['1', '选择性加密模式'], ['2', '明通模式']]],
      ['smooth', '平滑换钥及 HMAC 校验', 'select', true, [['2', '启用'], ['1', '不启用']]],
      ['remotePolicy', '自动生成远程管理策略', 'select', true, [['0', '不自动生成'], ['1', '自动生成']]],
      ['time', '重新协商时间阈值（小时）', 'number'],
      ['packets', '重新协商包数阈值', 'number']
    ],
    policy: [
      ['id', '策略编号', 'number', true],
      ['portId', '端口策略标识（2位字母或数字）', 'text'],
      ['description', '策略描述', 'text'],
      ['sourceStart', '本地源起始 IP', 'text'],
      ['sourceEnd', '本地源终止 IP', 'text'],
      ['destStart', '远程目的起始 IP', 'text'],
      ['destEnd', '远程目的终止 IP', 'text'],
      ['sourcePort', '源端口起始值', 'number'],
      ['sourceMax', '源端口最大值', 'number'],
      ['destPort', '目的端口起始值', 'number'],
      ['destMax', '目的端口最大值', 'number'],
      ['direction', '方向', 'select', true, [['0', '双向'], ['1', '正向'], ['2', '反向']]],
      ['business', '业务类型', 'select', true, [['0', '业务类'], ['1', '管理类']]],
      ['protocol', '协议', 'select', true, [['0', '全部'], ['1', 'ICMP'], ['2', 'TCP'], ['3', 'UDP'], ['5', '253&254']]],
      ['handle', '处理方式', 'select', true, [['0', '加密（密通）'], ['1', '明文（明通）'], ['2', '选择性加密'], ['discard', '丢弃']]],
      ['appProtocol', '应用协议', 'text'],
      ['nat', 'NAT 模式', 'select', false, [['', '未设置'], ['none', '不启用'], ['internal', '内网 NAT'], ['external', '外网 NAT'], ['both', '内外网 NAT']]],
      ['enabled', '启用状态', 'select', true, [['1', '启用'], ['0', '关闭']]]
    ]
  };

  function referenceConfiguration(device) {
    const common = { remoteMask: '255.255.255.0', standbyMask: '', enabled: '1', smooth: '2', remotePolicy: '0', timeout: '30', retry: '5', mtu: '1500', replay: '128', lifetime: '5000000', padding: '00', time: '1', packets: '10000000' };
    const tunnels = [
      { ...common, id: 'T01', description: '业务通信隧道', localIp: '192.0.2.10', remoteIp: '198.51.100.10', standbyIp: '198.51.100.11', mode: '0' },
      { ...common, id: 'T02', description: '管理通信隧道', localIp: '192.0.2.10', remoteIp: '203.0.113.10', standbyIp: '', mode: '1' }
    ];
    const base = { direction: '0', enabled: '1', nat: 'none', handle: '0', sourcePort: '1', sourceMax: '65535' };
    const policies = [
      { ...base, tunnel: 'T01', id: '1', portId: '01', description: '业务访问', sourceStart: '192.0.2.32', sourceEnd: '192.0.2.63', destStart: '198.51.100.32', destEnd: '198.51.100.63', destPort: '2404', destMax: '2404', business: '0', protocol: '2', appProtocol: '104' },
      { ...base, tunnel: 'T01', id: '2', portId: '02', description: '状态查询', sourceStart: '192.0.2.64', sourceEnd: '192.0.2.79', destStart: '198.51.100.64', destEnd: '198.51.100.79', destPort: '161', destMax: '161', business: '0', protocol: '3', appProtocol: '' },
      { ...base, tunnel: 'T02', id: '1', portId: '01', description: '管理访问', sourceStart: '192.0.2.80', sourceEnd: '192.0.2.95', destStart: '203.0.113.32', destEnd: '203.0.113.47', destPort: '443', destMax: '443', business: '1', protocol: '2', appProtocol: '' }
    ];
    if (inventory.region === 'shanghai') {
      const peers = [...devices.values()].filter(asset => deviceKey(asset) !== deviceKey(device));
      tunnels.forEach((tunnel, index) => {
        tunnel.localIp = device.ip;
        tunnel.remoteIp = peers[index]?.ip || '';
        tunnel.standbyIp = index === 0 ? peers[2]?.ip || '' : '';
      });
    }
    return { tunnels, policies };
  }

  function readStore() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
    } catch (_) { /* The reference configuration remains readable without storage. */ }
    return {};
  }

  function configuration(key, store = readStore()) {
    const saved = store[key];
    if (Array.isArray(saved?.tunnels) && Array.isArray(saved?.policies)) {
      return {
        tunnels: saved.tunnels.filter(row => row?.id != null),
        policies: saved.policies.filter(row => row?.id != null)
      };
    }
    return devices.has(key) ? referenceConfiguration(devices.get(key)) : { tunnels: [], policies: [] };
  }

  function options(items, selected) {
    return items.map(([value, label]) =>
      `<option value="${escape(value)}"${String(selected) === value ? ' selected' : ''}>${escape(label)}</option>`
    ).join('');
  }

  function displayValue(kind, key, value) {
    const choices = fields[kind].find(field => field[0] === key)?.[4];
    return choices?.find(([code]) => code === String(value))?.[1] ?? (value == null || value === '' ? '—' : value);
  }

  function range(start, end) {
    if (!end || start === end) return start || '—';
    return (start || '—') + ' 至 ' + end;
  }

  const columns = {
    tunnel: ['隧道ID', '隧道描述', '本端装置IP', '对端装置IP', '启用状态', '隧道模式', '平滑换钥及 HMAC 校验', '操作'],
    policy: ['策略编号', '策略描述', '源IP范围', '目的IP范围', '方向', '业务类型', '协议', '处理方式', '启用状态', '操作']
  };

  function table(kind) {
    return `<div class="policy-table-wrap" tabindex="0" aria-label="${names[kind]}配置表">
      <table class="policy-table" data-config-table="${kind}"><thead><tr>${columns[kind].map(title => `<th scope="col">${title}</th>`).join('')}</tr></thead><tbody></tbody></table>
    </div>`;
  }

  function addButton(kind) {
    return editable ? `<button class="button-primary" type="button" data-config-add="${kind}">新增${names[kind]}</button>` : '';
  }

  panel.innerHTML = `
    <header class="policy-toolbar">
      <label>纵向加密装置 <select data-config-device ${devices.size ? '' : 'disabled'}>
        ${devices.size ? options([...devices].map(([key, asset]) => [key, asset.name]), selectedDevice) : '<option>暂无纵向加密装置</option>'}
      </select></label>
      <span class="policy-device-address" data-config-address></span>
      ${editable ? '<p class="policy-status" data-config-status role="status"></p>' : ''}
    </header>
    <section class="policy-section">
      <div class="policy-section-heading"><h3>隧道配置</h3>${addButton('tunnel')}</div>
      ${table('tunnel')}
    </section>
    <section class="policy-section">
      <div class="policy-section-heading"><h3 data-config-policy-title>策略配置</h3>${addButton('policy')}</div>
      ${table('policy')}
    </section>`;

  const deviceSelect = panel.querySelector('[data-config-device]');
  const tables = Object.fromEntries(Object.keys(columns).map(kind => [kind, panel.querySelector('[data-config-table="' + kind + '"]')]));
  const pagers = Object.fromEntries(Object.entries(tables).map(([kind, node]) =>
    [kind, layers.paginate(node, { label: names[kind] + '配置分页', container: node.parentElement })]));

  function actionButton(action, kind, id, title) {
    return `<button class="policy-link" type="button" data-config-action="${action}" data-kind="${kind}" data-row-id="${escape(id)}">${title}</button>`;
  }

  function renderTable(kind, rows, empty, reset) {
    const body = tables[kind].tBodies[0];
    body.innerHTML = rows.map(row => {
      const get = key => displayValue(kind, key, row[key]);
      const isTunnel = kind === 'tunnel';
      const values = isTunnel
        ? [row.id, get('description'), get('localIp'), get('remoteIp'), get('enabled'), get('mode'), get('smooth')]
        : [row.id, get('description'), range(row.sourceStart, row.sourceEnd), range(row.destStart, row.destEnd),
          get('direction'), get('business'), get('protocol'), get('handle'), get('enabled')];
      const current = isTunnel && String(row.id) === selectedTunnel;
      const select = isTunnel ? `<button class="policy-link" type="button" data-config-select="${escape(row.id)}" aria-pressed="${current}">${current ? '当前隧道' : '查看策略'}</button>` : '';
      return `<tr${current ? ' class="is-selected"' : ''}>${values.map(value => `<td>${escape(value)}</td>`).join('')}
        <td><div class="policy-row-actions">${select}${actionButton('detail', kind, row.id, '查看详情')}
        ${editable ? actionButton('edit', kind, row.id, '编辑') + actionButton('delete', kind, row.id, '删除') : ''}</div></td></tr>`;
    }).join('') || `<tr data-content-empty><td class="policy-empty" colspan="${columns[kind].length}">${empty}</td></tr>`;
    pagers[kind].update(reset);
  }

  function render(reset) {
    const config = configuration(selectedDevice);
    if (!config.tunnels.some(row => String(row.id) === selectedTunnel)) selectedTunnel = String(config.tunnels[0]?.id ?? '');
    const device = devices.get(selectedDevice);
    panel.querySelector('[data-config-address]').textContent = device?.managementIp || device?.ip || '';
    panel.querySelector('[data-config-policy-title]').textContent = '策略配置' + (selectedTunnel ? ' · 隧道 ' + selectedTunnel : '');
    if (editable) {
      panel.querySelector('[data-config-add="tunnel"]').disabled = !selectedDevice;
      panel.querySelector('[data-config-add="policy"]').disabled = !selectedTunnel;
    }
    renderTable('tunnel', config.tunnels, '暂无隧道配置', reset === 'all');
    renderTable('policy', config.policies.filter(row => String(row.tunnel) === selectedTunnel),
      selectedTunnel ? '暂无策略配置' : '请先选择隧道', Boolean(reset));
  }

  function rowFor(config, kind, id, tunnel) {
    return config[kind === 'tunnel' ? 'tunnels' : 'policies'].find(row =>
      String(row.id) === id && (kind === 'tunnel' || String(row.tunnel) === tunnel));
  }

  function showDetails(kind, row, trigger) {
    const asset = devices.get(selectedDevice);
    const facts = [['纵向加密装置', asset.name], ['所属区域', asset.site]];
    if (kind === 'policy') facts.push(['所属隧道', row.tunnel]);
    facts.push(...fields[kind].map(([key, title]) => [title, displayValue(kind, key, row[key])]));
    layers.showDetail(names[kind] + '配置详情', '<dl class="policy-facts">' + facts.map(([label, value]) =>
      `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`
    ).join('') + '</dl>', trigger);
  }

  function validate(kind, values) {
    if (kind === 'tunnel' && !/^[A-Za-z0-9_-]{1,4}$/.test(values.id)) return '隧道ID须为 1 至 4 位字母、数字、下划线或连字符。';
    if (kind === 'policy' && (!/^\d+$/.test(values.id) || !Number.isSafeInteger(Number(values.id)))) return '策略编号须为非负整数。';
    if (values.portId && !/^[A-Za-z0-9]{2}$/.test(values.portId)) return '端口策略标识须为两位字母或数字。';
    const ipv4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
    const addresses = ['localIp', 'remoteIp', 'remoteMask', 'standbyIp', 'standbyMask', 'sourceStart', 'sourceEnd', 'destStart', 'destEnd'];
    if (addresses.some(key => values[key] && !ipv4.test(values[key]))) return '请输入有效的 IPv4 地址。';
    const limits = [
      ['sourcePort', 1, 65535, '源端口起始值'], ['sourceMax', 1, 65535, '源端口最大值'],
      ['destPort', 1, 65535, '目的端口起始值'], ['destMax', 1, 65535, '目的端口最大值'],
      ['timeout', 10, 600, '协商超时'], ['retry', 2, 15, '协商重试次数'], ['mtu', 100, 1500, '路径 MTU'],
      ['replay', 8, 255, '抗重播窗口大小'], ['lifetime', 200, 4294967295, '硬生存周期'],
      ['time', 1, 24, '重新协商时间阈值（小时）'], ['packets', 10000, 1000000000, '重新协商包数阈值']
    ];
    for (const [key, min, max, title] of limits) {
      const value = values[key];
      if (value && (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max)) return title + '须为 ' + min + ' 至 ' + max + ' 的整数。';
    }
    if (values.padding && !/^[0-9a-fA-F]{1,2}$/.test(values.padding)) return '填充字节须为一至两位十六进制数字。';
    const ipNumber = value => value.split('.').reduce((result, octet) => result * 256 + Number(octet), 0);
    for (const [start, end] of [['sourceStart', 'sourceEnd'], ['destStart', 'destEnd']]) {
      if (values[start] && values[end] && ipNumber(values[start]) > ipNumber(values[end])) return 'IP 起始地址不能大于终止地址。';
    }
    for (const [start, end] of [['sourcePort', 'sourceMax'], ['destPort', 'destMax']]) {
      if (values[start] && values[end] && Number(values[start]) > Number(values[end])) return '端口起始值不能大于最大值。';
    }
    return '';
  }

  function saveChange({ key, kind, tunnel, original, remove, linkedCount }, values) {
    const store = readStore();
    const config = configuration(key, store);
    const rows = config[kind === 'tunnel' ? 'tunnels' : 'policies'];
    const current = original && rowFor(config, kind, String(original.id), tunnel);
    if (original && JSON.stringify(current) !== JSON.stringify(original)) return '该记录已更新，请关闭窗口后重试。';
    if (kind === 'policy' && !rowFor(config, 'tunnel', tunnel)) return '所属隧道已删除，请关闭窗口后重新选择。';
    const index = rows.indexOf(current);
    if (remove) {
      if (kind === 'tunnel') {
        const related = config.policies.filter(row => String(row.tunnel) === String(original.id));
        if (related.length !== linkedCount) return '关联策略数量已变化，请重新确认。';
        config.policies = config.policies.filter(row => !related.includes(row));
      }
      rows.splice(index, 1);
    } else {
      const newId = kind === 'policy' ? String(Number(values.id)) : values.id;
      const duplicate = rows.some(row => row !== current && (kind === 'tunnel'
        ? String(row.id) === newId : String(row.tunnel) === tunnel && Number(row.id) === Number(newId)));
      if (duplicate) return '该编号已存在。';
      const next = { ...current, ...values, id: newId };
      if (kind === 'policy') next.tunnel = tunnel;
      if (current) rows[index] = next;
      else rows.push(next);
      if (kind === 'tunnel' && current && String(current.id) !== newId) {
        config.policies.forEach(row => {
          if (String(row.tunnel) === String(current.id)) row.tunnel = newId;
        });
      }
    }
    store[key] = config;
    localStorage.setItem(storageKey, JSON.stringify(store));
    return '';
  }

  function formFields(kind, row) {
    return fields[kind].map(([key, title, type, required, choices]) => {
      const value = row[key] ?? '';
      const input = type === 'select'
        ? `<select name="${key}">${options(choices, row[key] ?? choices[0][0])}</select>`
        : `<input name="${key}" type="${type}" value="${escape(value)}"${required ? ' required' : ''}${key === 'id' && kind === 'tunnel' ? ' maxlength="4"' : ''}>`;
      return `<label><span>${title}${required ? ' *' : ''}</span>${input}</label>`;
    }).join('');
  }

  function openEditor(kind, original, trigger, remove = false) {
    if (!editable || !selectedDevice || (kind === 'policy' && !selectedTunnel)) return;
    const config = configuration(selectedDevice);
    const linkedCount = remove && kind === 'tunnel'
      ? config.policies.filter(row => String(row.tunnel) === String(original.id)).length : 0;
    const context = { key: selectedDevice, kind, tunnel: selectedTunnel, original, remove, linkedCount };
    const title = (remove ? '删除' : original ? '编辑' : '新增') + names[kind];
    const initial = original || (kind === 'policy' ? { sourcePort: '1', sourceMax: '65535', destPort: '1', destMax: '65535' } : {});
    const message = remove ? `<p>确认删除${names[kind]} ${escape(original.id)}？${linkedCount ? '该隧道下的 ' + linkedCount + ' 条策略将一并删除。' : ''}</p>` : '';
    const form = remove ? message : `<div class="policy-fields">${formFields(kind, initial)}</div>
      ${kind === 'tunnel' ? '<div class="policy-certificate"><span>对端证书</span><button class="button-secondary" type="button" data-config-certificate>选择证书</button><span role="status" data-config-certificate-status></span></div>' : ''}`;
    const layer = document.createElement('div');
    layer.className = 'content-layer ' + (remove ? 'policy-confirm' : 'content-layer--drawer policy-editor');
    layer.hidden = true;
    layer.innerHTML = `<div class="content-layer__backdrop" data-config-close></div>
      <section class="content-dialog" role="${remove ? 'alertdialog' : 'dialog'}" aria-modal="true" aria-labelledby="encryption-editor-title">
        <header class="content-dialog__header"><h3 id="encryption-editor-title">${title}</h3><button class="content-dialog__close" type="button" data-config-close aria-label="关闭">×</button></header>
        <form class="policy-form" data-config-form>
          <div class="content-dialog__body">${form}<p class="policy-error" role="alert" data-config-error></p></div>
          <footer class="policy-form-actions"><button class="button-secondary" type="button" data-config-close>取消</button>
            <button class="${remove ? 'policy-delete' : 'button-primary'}" type="submit">${remove ? '确认删除' : '保存'}</button></footer>
        </form>
      </section>`;
    panel.parentElement.append(layer);
    const formElement = layer.querySelector('form');
    const submit = formElement.querySelector('[type="submit"]');
    const errorNode = layer.querySelector('[data-config-error]');
    const close = () => { layers.close(layer); layer.remove(); };
    layer.querySelectorAll('[data-config-close]').forEach(button => button.addEventListener('click', () => {
      if (!submit.disabled) close();
    }));
    layer.querySelector('[data-config-certificate]')?.addEventListener('click', () => {
      layer.querySelector('[data-config-certificate-status]').textContent = '暂不可用';
    });
    formElement.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const values = Object.fromEntries(new FormData(formElement));
      errorNode.textContent = remove ? '' : validate(kind, values);
      if (errorNode.textContent) return;
      submit.disabled = true;
      try {
        const write = () => saveChange(context, values);
        errorNode.textContent = navigator.locks ? await navigator.locks.request(storageKey, write) : write();
      } catch (_) {
        errorNode.textContent = '保存失败，请检查浏览器存储空间。';
      } finally {
        submit.disabled = false;
      }
      if (errorNode.textContent) return;
      if (kind === 'tunnel' && !remove) selectedTunnel = values.id;
      close();
      render(kind === 'tunnel' ? 'policy' : false);
      panel.querySelector('[data-config-status]').textContent = names[kind] + (remove ? '已删除' : '已保存');
      const focusId = kind === 'tunnel' ? selectedTunnel : String(Number(values.id));
      const replacement = [...panel.querySelectorAll('[data-config-action="detail"][data-kind="' + kind + '"]')]
        .find(button => button.dataset.rowId === focusId && !button.closest('[hidden]'));
      (replacement || deviceSelect).focus({ preventScroll: true });
    });
    layers.open(layer, {
      trigger, focus: remove ? formElement.querySelector('[data-config-close]') : formElement.querySelector('input, select'),
      onClose: () => { if (!submit.disabled) close(); }
    });
  }

  deviceSelect.addEventListener('change', () => {
    selectedDevice = deviceSelect.value;
    selectedTunnel = '';
    render('all');
  });
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.configSelect != null) {
      selectedTunnel = button.dataset.configSelect;
      render('policy');
      [...panel.querySelectorAll('[data-config-select]')].find(item => item.dataset.configSelect === selectedTunnel)
        ?.focus({ preventScroll: true });
    } else if (editable && button.dataset.configAdd) {
      openEditor(button.dataset.configAdd, null, button);
    } else if (button.dataset.configAction) {
      const { configAction, kind, rowId } = button.dataset;
      const row = rowFor(configuration(selectedDevice), kind, rowId, selectedTunnel);
      if (!row) return;
      if (configAction === 'detail') showDetails(kind, row, button);
      if (editable && configAction === 'edit') openEditor(kind, row, button);
      if (editable && configAction === 'delete') openEditor(kind, row, button, true);
    }
  });
  panel.addEventListener('operation-view-open', () => render());
  window.addEventListener('pageshow', () => render());
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) render();
  });
  render();
}());
