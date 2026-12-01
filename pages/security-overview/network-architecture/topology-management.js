(function () {
  "use strict";

  const titles = { nodes: "资产数据", connections: "连接关系管理" };
  const column = (key, label, filterKind = false, sortable = false) => ({ key, label, filterKind, sortable });
  const assetColumns = [
    column("ordinal", "序号"), column("assetId", "资产ID", "text"), column("name", "资产", "text"),
    column("mac", "MAC", "text"), column("type", "类型", "enum"), column("zone", "安全区", "enum"),
    column("created", "数据生成时间", "date", true), column("updated", "数据更新时间", "date", true),
    column("status", "状态", "enum"), column("action", "操作")
  ];
  const linkColumns = [
    column("check", "选择"), column("ordinal", "序号"),
    column("sourceName", "资产A", "text"), column("physicalA", "物理网口A", "text"),
    column("portA", "端口A", false, true), column("targetName", "资产B", "text"),
    column("physicalB", "物理网口B", "text"), column("portB", "端口B", false, true),
    column("status", "状态", "enum"), { ...column("confidence", "可信度", false, true), kind: "number" },
    column("created", "数据生成时间", "date", true), column("updated", "数据更新时间", "date", true),
    column("source", "数据来源", "enum"), column("lock", "锁定状态", "enum"), column("action", "操作")
  ];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const keyword = value => value.trim().toLocaleLowerCase();
  const storageKey = "communication-topology-relationships-v1";
  let root, list, form, heading, closeButton, viewport, bridge;
  let scope, assets, links, edits, trigger, mode, controls, pager;
  let draft, picker, confirmation, busy = false;
  let visibleRows = [];
  const checked = new Set();

  function loadEdits(id) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || "{}")[id];
      if (value && Array.isArray(value.added) && Array.isArray(value.deleted) && value.locks) return value;
    } catch (_) {}
    return { added: [], deleted: [], locks: {} };
  }

  function persistEdits() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
      data[scope] = edits;
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function portName(asset, index) {
    if (/交换机|路由器/.test(asset.type)) return "GigabitEthernet1/0/" + (index + 1);
    const port = asset.assetModel?.physicalPortRows?.[index];
    return port?.name || "eth" + index;
  }

  function makePort(asset, index) {
    const sample = asset.assetModel?.sample;
    const mac = asset.assetModel?.physicalPortRows?.[index]?.mac ||
      [sample?.mac, sample?.secondaryMac][index] ||
      ("02" + bridge.seed(asset.id).toString(16).padStart(8, "0") + index.toString(16).padStart(2, "0")).match(/../g).join(":");
    return { name: portName(asset, index), mac };
  }

  function prepare(id, devices, baseline, shanghai) {
    scope = id;
    edits = loadEdits(id);
    assets = new Map(devices.map((asset, index) => {
      const sample = asset.assetModel?.sample;
      const created = sample?.created !== "未取得" && sample?.created || "2026-11-06 09:30:00";
      const stamp = "2026-11-30 09:" + String(index % 60).padStart(2, "0") + ":00";
      return [asset.id, {
        id: asset.id, name: asset.name, ip: asset.networkInfo.managementIp, assetId: asset.deviceInfo.assetId,
        mac: makePort(asset, 0).mac, type: asset.type, zone: shanghai ? "管理信息大区" : "II 区",
        created, updated: sample?.updated !== "未取得" && sample?.updated || stamp,
        status: "已确认", online: asset.onlineStatus !== "离线", ports: [], device: asset
      }];
    }));
    links = baseline.filter(edge => assets.has(edge.sourceId) && assets.has(edge.targetId)).map(edge => {
      const a = assets.get(edge.sourceId), b = assets.get(edge.targetId);
      const aPort = makePort(a.device, a.ports.length), bPort = makePort(b.device, b.ports.length);
      a.ports.push(aPort);
      b.ports.push(bPort);
      const isMonitor = edge.kind === "monitor";
      return { ...edge, aPort, bPort, status: a.online && b.online ? "已接入" : "已断开",
        confidence: isMonitor ? 80 : 95, created: a.created, updated: a.updated,
        source: isMonitor ? "监测装置" : /交换机|路由器/.test(a.type + b.type) ? "交换机" : "拓扑测绘" };
    });
    for (const asset of assets.values()) {
      const count = Math.max(4, asset.ports.length + 4);
      while (asset.ports.length < count) asset.ports.push(makePort(asset.device, asset.ports.length));
    }
    return currentLinks();
  }

  function currentLinks(state = edits, newestFirst = false) {
    const deleted = new Set(state.deleted);
    const added = state.added.filter(edge => assets.has(edge.sourceId) && assets.has(edge.targetId));
    const retained = links.filter(edge => !deleted.has(edge.id));
    return newestFirst ? added.concat(retained) : retained.concat(added.reverse());
  }

  function linkRow(edge) {
    const a = assets.get(edge.sourceId), b = assets.get(edge.targetId);
    const lock = edits.locks[edge.id];
    return { ...edge, a, b, sourceName: a.name + " " + a.ip + " " + a.assetId, targetName: b.name + " " + b.ip + " " + b.assetId,
      physicalA: edge.aPort.mac, portA: edge.aPort.name, physicalB: edge.bPort.mac, portB: edge.bPort.name,
      updated: lock?.updated || edge.updated, lock: lock?.locked ? "已锁定" : "未锁定" };
  }

  function assetCell(asset) {
    return '<span class="topology-management__asset">' + esc(asset.name) + '</span><span class="topology-management__ip">(' + esc(asset.ip) + ')</span>';
  }

  function tableCell(row, key, index) {
    if (key === "ordinal") return index + 1;
    if (key === "name") return assetCell(row);
    if (key === "sourceName") return assetCell(row.a);
    if (key === "targetName") return assetCell(row.b);
    if (key === "portA" || key === "portB") return esc(row[key]).replace(/^GigabitEthernet/, "GigabitEthernet<wbr>");
    if (key === "check") return '<input type="checkbox" data-management-check="' + esc(row.id) + '" aria-label="选择连接 ' +
      esc(row.a.name + " 与 " + row.b.name) + '"' + (checked.has(row.id) ? " checked" : "") + '>';
    if (key === "action") return '<button type="button" class="topology-management__locate" data-management-locate="' + esc(row.id) + '">查找</button>';
    if (key === "status" || key === "lock") return '<span class="topology-management__status' +
      (["已确认", "已接入", "已锁定"].includes(row[key]) ? " is-positive" : "") + '">' + esc(row[key]) + '</span>';
    return esc(row[key]);
  }

  function updateSelection() {
    if (mode !== "connections") return;
    const pageChecks = visibleRows.map(row => row.querySelector("[data-management-check]"));
    const count = pageChecks.filter(input => checked.has(input.dataset.managementCheck)).length;
    const all = list.querySelector("[data-management-all]");
    all.checked = count > 0 && count === pageChecks.length;
    all.indeterminate = count > 0 && !all.checked;
    all.disabled = busy || !pageChecks.length;
    list.querySelectorAll("[data-management-check]").forEach(input => {
      input.checked = checked.has(input.dataset.managementCheck);
      input.disabled = busy;
    });
    const selected = [...checked];
    const allLocked = selected.every(id => edits.locks[id]?.locked);
    const anyLocked = selected.some(id => edits.locks[id]?.locked);
    list.querySelector('[data-management-action="new"]').disabled = busy;
    list.querySelector('[data-management-action="delete"]').disabled = busy || !selected.length || anyLocked;
    list.querySelector('[data-management-action="lock"]').disabled = busy || !selected.length || allLocked;
    list.querySelector('[data-management-action="unlock"]').disabled = busy || !anyLocked;
    list.querySelector("[data-management-selected]").textContent = selected.length ? "已选 " + selected.length + " 条" : "";
  }

  function renderRows(reset = false) {
    const columns = mode === "nodes" ? assetColumns : linkColumns;
    const rows = mode === "nodes" ? [...assets.values()] : currentLinks(edits, true).map(linkRow);
    const matches = controls.apply(rows);
    const table = list.querySelector("table");
    table.innerHTML = controls.header() + "<tbody>" + matches.map((row, index) =>
      "<tr>" + columns.map(item => "<td>" + tableCell(row, item.key, index) + "</td>").join("") + "</tr>"
    ).join("") + "</tbody>";
    if (mode === "connections") {
      table.querySelector("th").innerHTML = '<input type="checkbox" data-management-all aria-label="选择本页全部连线">';
    }
    if (reset) table.parentElement.scrollTop = 0;
    if (pager) pager.update(reset);
    else pager = window.PlatformContentLayers.paginate(table, {
      container: table.parentElement,
      onPageChange: page => { visibleRows = page; updateSelection(); }
    });
  }

  function initList() {
    const columns = mode === "nodes" ? assetColumns.map(item => item.key === "name"
      ? { ...item, searchValue: asset => asset.name + " " + asset.ip + " " + asset.assetId } : item) :
      linkColumns.map(item => item.key === "check" ? { ...item, controls: false } : item);
    controls = window.TableColumnControls.create(columns);
    list.innerHTML = (mode === "connections" ?
      '<div class="topology-management__toolbar"><button type="button" class="button-primary" data-management-action="new">新建</button>' +
      '<button type="button" class="button-secondary is-danger" data-management-action="delete">删除</button>' +
      '<button type="button" class="button-secondary" data-management-action="lock">锁定</button>' +
      '<button type="button" class="button-secondary" data-management-action="unlock">解锁</button>' +
      '<span data-management-selected></span><span data-management-message role="status"></span></div>' +
      '<div class="topology-management__confirm" data-management-confirm hidden></div>' : "") +
      '<div class="topology-management__scroll" tabindex="0" role="region" aria-label="' + titles[mode] + '表格">' +
      '<table class="topology-management__table is-' + mode + '"></table></div>';
    pager = null;
    renderRows();
    controls.bind(list.querySelector("table"), () => {
      checked.clear();
      cancelDelete();
      renderRows(true);
    });
  }

  function position() {
    if (root.hidden) return;
    const bounds = root.getBoundingClientRect(), view = viewport.getBoundingClientRect();
    const scale = bounds.width / root.offsetWidth;
    if (!scale) return;
    const left = Math.max(bounds.left, view.left), top = Math.max(bounds.top, view.top);
    const width = Math.min(bounds.right, view.left + viewport.clientWidth) - left;
    const height = Math.min(bounds.bottom, view.top + viewport.clientHeight) - top;
    const style = root.querySelector(".topology-management__frame").style;
    style.left = (left - bounds.left) / scale + "px";
    style.top = (top - bounds.top) / scale + "px";
    style.width = Math.max(0, width) / scale + "px";
    style.height = Math.max(0, height) / scale + "px";
  }

  function open(button) {
    trigger = button;
    mode = button.dataset.topologyFilterOpen;
    heading.textContent = titles[mode];
    closeButton.setAttribute("aria-label", "关闭");
    checked.clear();
    initList();
    button.setAttribute("aria-expanded", "true");
    window.PlatformContentLayers.open(root, { trigger: button, focus: closeButton, onClose: back });
    position();
  }

  function close(restoreFocus = true) {
    if (root.hidden) return;
    controls.close(false);
    window.PlatformContentLayers.close(root, restoreFocus);
    trigger.setAttribute("aria-expanded", "false");
    draft = null;
    picker = null;
    confirmation = null;
    delete root.dataset.step;
    form.hidden = true;
    form.replaceChildren();
    list.hidden = false;
  }

  function back() {
    if (busy) return;
    if (picker) return finishPicking();
    if (draft) return finishForm();
    if (confirmation) return cancelDelete(true);
    close();
  }

  function occupiedPorts(id) {
    return new Set(currentLinks().flatMap(link => [
      ...(link.sourceId === id ? [link.aPort.name] : []),
      ...(link.targetId === id ? [link.bPort.name] : [])
    ]));
  }

  function endpointFields(key) {
    const end = draft[key], asset = assets.get(end.id);
    const other = key === "a" ? "A" : "B";
    const label = key === "a" ? "当前资产" : "连接资产";
    const occupied = occupiedPorts(end.id);
    const port = asset?.ports.find(item => item.name === end.port);
    return '<fieldset class="topology-management__endpoint"><legend>节点' + other + '</legend>' +
      '<div class="topology-management__field"><span id="management-asset-label-' + key + '">' + label + '</span>' +
      '<button type="button" class="button-secondary topology-management__asset-input" data-management-pick="' + key + '" aria-labelledby="management-asset-label-' + key + ' management-asset-value-' + key + '">' +
      '<span id="management-asset-value-' + key + '">' + (asset ? esc(asset.name + " (" + asset.ip + ")") : "请选择资产") + '</span><span aria-hidden="true">›</span></button></div>' +
      '<label class="topology-management__field" for="management-port-' + key + '"><span>物理网口</span><select id="management-port-' + key +
      '" data-management-port="' + key + '"' + (asset ? "" : " disabled") + '><option value="">' +
      (asset ? "请选择物理网口" : "请先选择资产") + "</option>" + (asset ? asset.ports.map(item =>
        '<option value="' + esc(item.name) + '"' + (item.name === end.port ? " selected" : "") + (occupied.has(item.name) ? " disabled" : "") +
        ">" + esc(item.name) + (occupied.has(item.name) ? "（已占用）" : "") + "</option>").join("") : "") +
      '</select></label><label class="topology-management__field"><span>对应MAC</span><input readonly value="' +
      esc(port?.mac || "") + '" placeholder="选择网口后显示"></label></fieldset>';
  }

  function renderForm() {
    heading.textContent = "新建连接关系";
    closeButton.setAttribute("aria-label", "返回连接关系管理");
    form.innerHTML = '<form data-management-create><div class="topology-management__endpoints">' + endpointFields("a") + endpointFields("b") +
      '</div><p class="topology-management__error" data-management-error role="alert" hidden></p>' +
      '<footer class="topology-management__footer"><button type="button" class="button-secondary" data-management-cancel>取消</button>' +
      '<button type="submit" class="button-primary">保存</button></footer></form>';
  }

  function startForm() {
    controls.close(false);
    cancelDelete();
    draft = { a: { id: "", port: "" }, b: { id: "", port: "" } };
    list.hidden = true;
    form.hidden = false;
    root.dataset.step = "create";
    renderForm();
    form.querySelector('[data-management-pick="a"]').focus();
  }

  function finishForm() {
    draft = null;
    picker = null;
    form.hidden = true;
    form.replaceChildren();
    delete root.dataset.step;
    list.hidden = false;
    heading.textContent = titles[mode];
    closeButton.setAttribute("aria-label", "关闭");
    list.querySelector('[data-management-action="new"]').focus({ preventScroll: true });
  }

  function pickAsset(key) {
    picker = key;
    heading.textContent = "选择资产";
    closeButton.setAttribute("aria-label", "返回新建连接关系");
    form.innerHTML = '<div class="topology-management__picker"><label>资产名称或 IP<input type="search" data-management-search placeholder="输入资产名称或 IP"></label>' +
      '<div class="topology-management__options" data-management-options></div>' +
      '<footer class="topology-management__footer"><button type="button" class="button-secondary" data-management-picker-back>返回新建</button></footer></div>';
    renderChoices("");
    form.querySelector("input").focus();
  }

  function renderChoices(query) {
    const opposite = draft[picker === "a" ? "b" : "a"].id;
    const options = [...assets.values()].filter(asset => asset.id !== opposite && keyword(asset.name + " " + asset.ip).includes(keyword(query)));
    form.querySelector("[data-management-options]").innerHTML = options.map(asset =>
      '<button type="button" data-management-choice="' + esc(asset.id) + '">' + esc(asset.name) + '<span>' + esc(asset.ip) + "</span></button>"
    ).join("") || '<p class="content-pagination-empty">未找到符合条件的资产</p>';
  }

  function finishPicking(id) {
    const key = picker;
    if (id && draft[key].id !== id) draft[key] = { id, port: "" };
    picker = null;
    renderForm();
    const target = id ? form.querySelector('[data-management-port="' + key + '"]') : form.querySelector('[data-management-pick="' + key + '"]');
    target.focus({ preventScroll: true });
  }

  function setError(text, focus) {
    const message = form.querySelector("[data-management-error]");
    message.hidden = false;
    message.textContent = text;
    focus?.focus();
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !draft) return;
    for (const key of ["a", "b"]) {
      const end = draft[key], label = key.toUpperCase();
      if (!end.id) return setError("请选择节点" + label + "的资产。", form.querySelector('[data-management-pick="' + key + '"]'));
      if (!end.port) return setError("请选择节点" + label + "的物理网口。", form.querySelector('[data-management-port="' + key + '"]'));
    }
    const a = assets.get(draft.a.id), b = assets.get(draft.b.id);
    if (a.id === b.id || occupiedPorts(a.id).has(draft.a.port) || occupiedPorts(b.id).has(draft.b.port)) {
      return setError("请选择不同的资产及各自可用的物理网口。");
    }
    const now = bridge.now();
    const edge = { id: "manual-" + crypto.randomUUID(), kind: "physical", label: "人工连接",
      sourceId: a.id, targetId: b.id, aPort: a.ports.find(port => port.name === draft.a.port), bPort: b.ports.find(port => port.name === draft.b.port),
      status: a.online && b.online ? "已接入" : "已断开", confidence: 100, created: now, updated: now, source: "人工维护" };
    const next = { ...edits, added: [edge, ...edits.added] };
    const submit = event.submitter || form.querySelector('[type="submit"]');
    submit.disabled = true;
    busy = true;
    try {
      await window.NetworkTopology.updateLinks(currentLinks(next));
    } catch (_) {
      setError("当前布局无法绘制这条连线，请调整资产位置后重试。");
      return;
    } finally {
      busy = false;
      submit.disabled = false;
    }
    edits = next;
    const saved = persistEdits();
    controls.reset();
    checked.clear();
    finishForm();
    renderRows(true);
    list.querySelector("[data-management-message]").textContent = saved ? "连接关系已保存" : "连接关系已保存至当前页面";
  }

  function cancelDelete(focus = false) {
    if (!confirmation) return;
    confirmation = null;
    list.querySelector("[data-management-confirm]").hidden = true;
    if (focus) list.querySelector('[data-management-action="delete"]').focus({ preventScroll: true });
  }

  function askDelete() {
    confirmation = [...checked];
    const panel = list.querySelector("[data-management-confirm]");
    panel.innerHTML = '<span>确定删除所选 ' + confirmation.length + ' 条连接关系？</span>' +
      '<button type="button" class="button-secondary" data-management-delete="cancel">取消</button>' +
      '<button type="button" class="button-secondary is-danger" data-management-delete="confirm">确定删除</button>';
    panel.hidden = false;
    panel.querySelector("button").focus({ preventScroll: true });
  }

  async function deleteLinks() {
    if (busy || !confirmation) return;
    const ids = new Set(confirmation);
    const next = { added: edits.added.filter(edge => !ids.has(edge.id)),
      deleted: [...new Set(edits.deleted.concat(links.filter(edge => ids.has(edge.id)).map(edge => edge.id)))],
      locks: Object.fromEntries(Object.entries(edits.locks).filter(([id]) => !ids.has(id))) };
    busy = true;
    updateSelection();
    const button = list.querySelector('[data-management-delete="confirm"]');
    button.disabled = true;
    try {
      await window.NetworkTopology.updateLinks(currentLinks(next));
      edits = next;
      const saved = persistEdits();
      checked.clear();
      cancelDelete();
      renderRows();
      list.querySelector("[data-management-message]").textContent = "已删除 " + ids.size + " 条连接关系" + (saved ? "" : "，当前页面有效");
      list.querySelector('[data-management-action="new"]').focus({ preventScroll: true });
    } catch (_) {
      list.querySelector("[data-management-message]").textContent = "删除失败，请重试。";
    } finally {
      busy = false;
      button.disabled = false;
      updateSelection();
    }
  }

  function lockLinks(locked) {
    const now = bridge.now();
    const changed = [...checked].filter(id => Boolean(edits.locks[id]?.locked) !== locked);
    for (const id of changed) edits.locks[id] = { locked, updated: now };
    const saved = persistEdits();
    cancelDelete();
    renderRows();
    list.querySelector("[data-management-message]").textContent =
      "已" + (locked ? "锁定 " : "解锁 ") + changed.length + " 条连接关系" + (saved ? "" : "，当前页面有效");
    const next = list.querySelector('[data-management-action="' + (locked ? "unlock" : "lock") + '"]');
    (next.disabled ? list.querySelector('[data-management-action="new"]') : next).focus({ preventScroll: true });
  }

  function bind(callbacks) {
    bridge = callbacks;
    viewport = document.getElementById("prototype-viewport");
    root = document.querySelector("[data-topology-management]");
    list = root.querySelector("[data-management-list]");
    form = root.querySelector("[data-management-form]");
    heading = root.querySelector("h2");
    closeButton = root.querySelector("header button");
    viewport.addEventListener("scroll", position);
    new ResizeObserver(position).observe(viewport);
    root.addEventListener("click", event => {
      if (busy) return;
      const button = event.target.closest("button, [data-topology-management-dismiss]");
      if (!button) return;
      if (button.hasAttribute("data-topology-management-dismiss")) {
        if (button === closeButton) back();
        else if (!draft && !confirmation) close();
      } else if (button.dataset.managementLocate) {
        const id = button.dataset.managementLocate;
        close();
        bridge.selectAsset(mode === "nodes" ? id : "");
        window.NetworkTopology.locate(id, mode === "connections").catch(() => bridge.toast("定位失败，请重试。"));
      } else if (button.dataset.managementAction === "new") startForm();
      else if (button.dataset.managementAction === "delete") askDelete();
      else if (button.dataset.managementAction === "lock") lockLinks(true);
      else if (button.dataset.managementAction === "unlock") lockLinks(false);
      else if (button.dataset.managementDelete === "cancel") cancelDelete(true);
      else if (button.dataset.managementDelete === "confirm") deleteLinks();
      else if (button.dataset.managementPick) pickAsset(button.dataset.managementPick);
      else if (button.dataset.managementChoice) finishPicking(button.dataset.managementChoice);
      else if (button.hasAttribute("data-management-picker-back")) finishPicking();
      else if (button.hasAttribute("data-management-cancel")) finishForm();
    });
    root.addEventListener("change", ({ target }) => {
      if (target.matches("[data-management-port]")) {
        const key = target.dataset.managementPort;
        draft[key].port = target.value;
        renderForm();
        form.querySelector('[data-management-port="' + key + '"]').focus({ preventScroll: true });
      } else if (target.matches("[data-management-check], [data-management-all]")) {
        cancelDelete();
        const inputs = target.hasAttribute("data-management-all") ? visibleRows.map(row => row.querySelector("[data-management-check]")) : [target];
        for (const input of inputs) {
          if (target.checked) checked.add(input.dataset.managementCheck);
          else checked.delete(input.dataset.managementCheck);
        }
        updateSelection();
      }
    });
    form.addEventListener("input", event => { if (event.target.matches("[data-management-search]")) renderChoices(event.target.value); });
    form.addEventListener("submit", save);
  }

  window.TopologyManagement = Object.freeze({ bind, prepare, open, close });
}());
