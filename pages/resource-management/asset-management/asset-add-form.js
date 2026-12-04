/* ===== 资产添加表单模块（含节点管理、未知资产两个弹窗） ===== */

(function () {
  "use strict";

  var form = document.getElementById("asset-add-form");
  var ui = window.ResourceManagementUI;
  var showToast = ui.notify;
  var addLayer = document.getElementById("asset-add-layer");
  var addButton = document.getElementById("btn-add");

  function closeAdd() { ui.close(addLayer); }

  addButton.addEventListener("click", function () {
    form.querySelectorAll("select").forEach(function (select) { select.dispatchEvent(new Event("change")); });
    ui.open(addLayer, { trigger: addButton, onClose: closeAdd });
  });
  addLayer.querySelectorAll("[data-close-asset-add]").forEach(function (button) {
    button.addEventListener("click", closeAdd);
  });

  function collectForm() {
    var data = {};
    var fd = new FormData(form);
    fd.forEach(function (value, key) {
      data[key] = typeof value === "string" ? value.trim() : value;
    });
    return data;
  }

  function validate() {
    var valid = form.checkValidity();
    if (!valid) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  /* ---------- 可搜索下拉（区域 / 调度机构） ---------- */

  function orgUnitNames() { return window.ResourceRegionInventory.units; }
  function regionNames() {
    return window.ResourceRegionInventory.rows.filter(function (row) { return row.nodeType === "终端节点"; })
      .map(function (row) { return row.name; });
  }

  /* 把普通 select 包装成「输入框 + 搜索面板」的可搜索下拉；
     select 保留在 DOM（透明覆盖）以参与 FormData 采集与 required 校验 */
  function makeSearchable(sel, placeholder) {
    var wrap = document.createElement("div");
    wrap.className = "ss-wrap";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);

    var disp = document.createElement("input");
    disp.type = "text";
    disp.readOnly = true;
    disp.className = "form-control ss-display";
    disp.placeholder = placeholder;
    disp.id = sel.id + "-display";
    disp.setAttribute("aria-label", placeholder);
    wrap.appendChild(disp);

    var panel = document.createElement("div");
    panel.className = "ss-panel";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="ss-search-row"><input class="ss-search" type="text" placeholder="输入关键字搜索"></div>' +
      '<ul class="ss-list"></ul>';
    wrap.appendChild(panel);

    var search = panel.querySelector(".ss-search");
    var list = panel.querySelector(".ss-list");

    function optionNames() {
      return sel.id === "dispatch-org" ? orgUnitNames() : regionNames();
    }

    function syncDisplay() {
      disp.value = sel.value || "";
    }

    function renderList(kw) {
      var all = optionNames();
      var k = String(kw || "").trim().toLowerCase();
      var shown = k ? all.filter(function (n) { return n.toLowerCase().indexOf(k) > -1; }) : all;
      list.innerHTML = shown.length
        ? shown.map(function (n) {
            return '<li class="ss-option' + (n === sel.value ? " is-active" : "") + '" data-value="' + n + '">' + n + "</li>";
          }).join("")
        : '<li class="ss-empty">无匹配结果</li>';
    }

    /* 打开面板时同步填充 select 选项（数据源与面板一致，保证 sel.value 可赋值、FormData 可采集） */
    function syncSelectOptions() {
      var names = optionNames();
      var html = '<option value="">' + placeholder + "</option>";
      names.forEach(function (n) {
        html += '<option value="' + n + '">' + n + "</option>";
      });
      sel.innerHTML = html;
      sel.value = disp.value && names.indexOf(disp.value) > -1 ? disp.value : "";
    }

    function openPanel() {
      syncSelectOptions();
      renderList("");
      search.value = "";
      panel.hidden = false;
      search.focus();
    }

    function closePanel() {
      panel.hidden = true;
    }

    disp.addEventListener("click", function () {
      if (panel.hidden) openPanel();
      else closePanel();
    });
    disp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePanel();
    });
    search.addEventListener("input", function () {
      renderList(search.value);
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest ? e.target.closest(".ss-option") : null;
      if (!li) return;
      sel.value = li.getAttribute("data-value");
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      syncDisplay();
      closePanel();
    });
    sel.addEventListener("change", syncDisplay);
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) closePanel();
    });

    syncDisplay();
  }

  makeSearchable(document.getElementById("region"), "请选择区域");
  makeSearchable(document.getElementById("dispatch-org"), "请选择调度机构");

  /* ---------- 资产名称：区域_调度机构_资产类型_自增号（系统生成，不可编辑） ---------- */

  var assetNameSeq = 1; // 当前设备自增号；提交成功后 +1

  function syncAssetName() {
    var region = document.getElementById("region").value;
    var org = document.getElementById("dispatch-org").value;
    var type = document.getElementById("device-type").value;
    document.getElementById("asset-name").value =
      region && org && type ? [region, org, type, assetNameSeq].join("_") : "";
  }

  ["region", "dispatch-org", "device-type"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", syncAssetName);
  });
  syncAssetName();

  document.getElementById("btn-submit").addEventListener("click", function () {
    if (!validate()) {
      showToast("请填写所有必填项", "error");
      return;
    }
    var data = collectForm();
    if (!data.assetShortName) {
      showToast("请填写资产简称", "error");
      document.getElementById("asset-short-name").focus();
      return;
    }
    data.nodes = nodeData.map(function (node) { return { ...node }; });
    if (!form.dispatchEvent(new CustomEvent("resource-asset-submit", { detail: data, cancelable: true }))) return;
    closeAdd();
    showToast("已添加资产「" + data.assetName + "」，状态为预接入", "success");
    assetNameSeq += 1;
    form.reset();
    nodeData = [];
    deviceList.replaceChildren();
    deviceSeq = 0;
    renderNodeSummary();
    syncDeviceEmpty();
    syncAssetName();
  });

  /* ---------- 已发现未知资产弹窗 ---------- */

  var backFromUnknown;
  var unknownModal = document.getElementById("unknown-modal");
  var unknownTbody = document.getElementById("unknown-tbody");
  var unknownCheckAll = document.getElementById("unknown-check-all");
  var unknownData = [];   // 已发现的未知资产（初始为空，与截图一致）

  function renderUnknownTable() {
    if (!unknownData.length) {
      unknownTbody.innerHTML = '<tr><td colspan="6"><div class="empty-state unknown-empty">' +
        '<div class="empty-icon"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 13 3 8.5"/><path d="m3 8.5 9-4.5 9 4.5V16l-9 4.5L3 16z"/><path d="M12 13v7.5"/></svg></div>' +
        '<div class="empty-title">暂无数据</div>' +
        "</div></td></tr>";
    } else {
      unknownTbody.innerHTML = unknownData.map(function (row, idx) {
        return "<tr>" +
          '<td class="align-center"><input class="checkbox unknown-check" type="checkbox" data-idx="' + idx + '" aria-label="选择未知资产 ' + idx + '"></td>' +
          '<td class="num">' + (idx + 1) + "</td>" +
          '<td class="cell-mono">' + row.id + "</td>" +
          '<td class="cell-mono">' + row.ip + "</td>" +
          '<td class="cell-mono">' + (row.mac || "—") + "</td>" +
          "<td>" + row.source + "</td>" +
          "</tr>";
      }).join("");
    }

    var table = unknownTbody.closest("table");
    window.PlatformContentLayers.paginate(table, { container: table.parentElement, label: "未知资产分页", onPageChange: syncUnknownAll });
  }

  function syncUnknownAll() {
    var checks = unknownTbody.querySelectorAll("tr:not([hidden]) .unknown-check");
    var checked = unknownTbody.querySelectorAll("tr:not([hidden]) .unknown-check:checked");
    unknownCheckAll.disabled = !checks.length;
    unknownCheckAll.checked = checks.length > 0 && checked.length === checks.length;
  }

  unknownCheckAll.addEventListener("change", function () {
    unknownTbody.querySelectorAll("tr:not([hidden]) .unknown-check").forEach(function (cb) {
      cb.checked = unknownCheckAll.checked;
    });
  });

  unknownTbody.addEventListener("change", function (e) {
    if (e.target.classList.contains("unknown-check")) syncUnknownAll();
  });

  document.getElementById("btn-link-unknown").addEventListener("click", function () {
    renderUnknownTable();
    backFromUnknown = ui.drill(addLayer, unknownModal);
  });

  document.getElementById("unknown-refresh").addEventListener("click", function () {
    if (!unknownData.length) {
      // 原型演示：模拟资产感知发现两条未知资产
      unknownData = [
        { id: "710100214170105001", ip: "10.200.101.77",  mac: "02:00:64:00:00:4D", source: "资产感知" },
        { id: "730500214170105002", ip: "20.26.8.66",     mac: "",                  source: "旁路侦测" }
      ];
    }
    renderUnknownTable();
    showToast("当前共有 " + unknownData.length + " 条未知资产", "success");
  });

  document.getElementById("unknown-reset").addEventListener("click", function () {
    unknownTbody.querySelectorAll("tr:not([hidden]) .unknown-check").forEach(function (cb) { cb.checked = false; });
    syncUnknownAll();
    showToast("已重置勾选状态", "success");
  });

  document.getElementById("unknown-filter").addEventListener("click", function () {
    showToast("筛选暂不可用");
  });


  function closeUnknownModal() {
    backFromUnknown?.();
    backFromUnknown = null;
  }

  document.getElementById("unknown-modal-close").addEventListener("click", closeUnknownModal);
  document.getElementById("unknown-modal-cancel").addEventListener("click", closeUnknownModal);
  unknownModal.addEventListener("click", function (e) {
    if (e.target === unknownModal) closeUnknownModal();
  });

  document.getElementById("unknown-modal-ok").addEventListener("click", function () {
    var checked = unknownTbody.querySelectorAll("tr:not([hidden]) .unknown-check:checked");
    if (!unknownData.length) {
      showToast("暂无可关联的未知资产，请先点击刷新", "error");
      return;
    }
    if (!checked.length) {
      showToast("请先勾选要关联的未知资产", "error");
      return;
    }
    var selected = Array.from(checked, function (box) { return unknownData[Number(box.dataset.idx)]; });
    selected.forEach(function (row) {
      if (!nodeData.some(function (node) { return node.ip === row.ip; })) {
        nodeData.push({ ipType: "IPV4", ip: row.ip, mac: row.mac, mask: "", netIf: "" });
      }
    });
    renderNodeSummary();
    closeUnknownModal();
    showToast("已将选中资产的地址填入节点信息", "success");
  });

  /* ---------- 节点信息管理弹窗 ---------- */

  var backFromNode;
  var nodeModal = document.getElementById("node-modal");
  var nodeEntryList = document.getElementById("node-entry-list");
  var nodeModalEmpty = document.getElementById("node-modal-empty");
  var nodeData = [];   // 已保存的节点（点「确定」后生效）

  function syncModalEmpty() {
    nodeModalEmpty.style.display = nodeEntryList.children.length ? "none" : "";
  }

  function createNodeEntry(data) {
    data = data || {};
    var entry = document.createElement("div");
    entry.className = "node-entry";
    entry.innerHTML =
      '<div class="node-entry-head">' +
        '<button class="entry-delete" type="button" title="删除节点" aria-label="删除节点">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>' +
        "</button>" +
        '<div class="node-entry-grid">' +
          '<div class="form-field"><label class="field-label">IP地址类型<span class="required-mark">*</span></label>' +
            '<select class="form-control" name="ipType">' +
              '<option value="IPV4"' + (data.ipType !== "IPV6" ? " selected" : "") + ">IPV4</option>" +
              '<option value="IPV6"' + (data.ipType === "IPV6" ? " selected" : "") + ">IPV6</option>" +
            "</select></div>" +
          '<div class="form-field"><label class="field-label">IP<span class="required-mark">*</span></label>' +
            '<input class="form-control" type="text" name="ip" placeholder="请填写IP" value="' + (data.ip || "") + '"></div>' +
          '<div class="form-field"><label class="field-label">MAC</label>' +
            '<input class="form-control" type="text" name="mac" placeholder="请填写MAC" value="' + (data.mac || "") + '"></div>' +
          '<div class="form-field"><label class="field-label">掩码</label>' +
            '<input class="form-control" type="text" name="mask" placeholder="请填写掩码" value="' + (data.mask != null ? data.mask : "24") + '"></div>' +
        "</div>" +
      "</div>" +
      '<div class="node-entry-row2">' +
        '<div class="form-field"><label class="field-label">网络接口</label>' +
          '<input class="form-control" type="text" name="netIf" placeholder="请填写网络接口" value="' + (data.netIf || "") + '"></div>' +
      "</div>";

    entry.querySelector(".entry-delete").addEventListener("click", function () {
      entry.remove();
      syncModalEmpty();
    });
    return entry;
  }

  function openNodeModal() {
    nodeEntryList.innerHTML = "";
    if (!nodeData.length) {
      nodeEntryList.appendChild(createNodeEntry());   // 默认给一条空白节点
    } else {
      nodeData.forEach(function (n) { nodeEntryList.appendChild(createNodeEntry(n)); });
    }
    syncModalEmpty();
    backFromNode = ui.drill(addLayer, nodeModal);
  }

  function closeNodeModal() {
    backFromNode?.();
    backFromNode = null;
  }

  function readEntries() {
    var list = [];
    nodeEntryList.querySelectorAll(".node-entry").forEach(function (entry) {
      var get = function (name) {
        var el = entry.querySelector('[name="' + name + '"]');
        return el ? el.value.trim() : "";
      };
      list.push({ ipType: get("ipType"), ip: get("ip"), mac: get("mac"), mask: get("mask"), netIf: get("netIf") });
    });
    return list;
  }

  function renderNodeSummary() {
    var holder = document.getElementById("node-summary");
    var emptyTip = document.getElementById("node-empty");
    if (!nodeData.length) {
      holder.innerHTML = "";
      holder.hidden = true;
      emptyTip.style.display = "";
      return;
    }
    emptyTip.style.display = "none";
    holder.hidden = false;
    holder.innerHTML = nodeData.map(function (n) {
      var parts = [n.ip + (n.mask ? "/" + n.mask : ""), n.ipType];
      if (n.mac) parts.push(n.mac);
      if (n.netIf) parts.push(n.netIf);
      return '<div class="node-summary-item"><span class="status-dot"></span>' +
        '<span class="cell-mono">' + escapeNodeText(parts[0]) + "</span>" +
        "<span>" + escapeNodeText(parts.slice(1).join(" · ")) + "</span></div>";
    }).join("");
  }

  function escapeNodeText(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  document.getElementById("btn-manage-node").addEventListener("click", openNodeModal);
  document.getElementById("btn-add-node").addEventListener("click", function () {
    nodeEntryList.appendChild(createNodeEntry());
    syncModalEmpty();
  });
  document.getElementById("node-modal-close").addEventListener("click", closeNodeModal);
  document.getElementById("node-modal-cancel").addEventListener("click", closeNodeModal);
  nodeModal.addEventListener("click", function (e) {
    if (e.target === nodeModal) closeNodeModal();   // 点击遮罩关闭
  });

  document.getElementById("node-modal-ok").addEventListener("click", function () {
    var invalid = false;
    nodeEntryList.querySelectorAll('.node-entry input[name="ip"]').forEach(function (input) {
      input.style.borderColor = "";
      if (!input.value.trim()) {
        input.style.borderColor = "var(--color-error)";
        invalid = true;
      }
    });
    if (invalid) {
      showToast("请填写所有节点的 IP 地址", "error");
      return;
    }
    nodeData = readEntries();
    renderNodeSummary();
    closeNodeModal();
    showToast("节点信息已保存，共 " + nodeData.length + " 条", "success");
  });

  /* ---------- 装置信息 ---------- */

  var deviceSeq = 0;
  var deviceList = document.getElementById("device-list");
  var deviceEmpty = document.getElementById("device-empty");

  function syncDeviceEmpty() {
    deviceEmpty.style.display = deviceList.children.length ? "none" : "";
  }

  document.getElementById("btn-add-device").addEventListener("click", function () {
    deviceSeq += 1;
    var item = document.createElement("div");
    item.className = "device-item";
    item.innerHTML =
      '<div class="device-item-head">' +
      '<span class="device-item-title">装置 ' + deviceSeq + "</span>" +
      '<button class="device-item-remove" type="button" title="删除装置">删除</button>' +
      "</div>" +
      '<div class="form-grid">' +
      '<div class="form-field"><label class="field-label">装置名称<span class="required-mark">*</span></label>' +
      '<input class="form-control" type="text" name="deviceName" placeholder="请填写装置名称" required></div>' +
      '<div class="form-field"><label class="field-label">装置型号</label>' +
      '<input class="form-control" type="text" name="deviceModel" placeholder="请填写装置型号"></div>' +
      '<div class="form-field"><label class="field-label">装置 IP</label>' +
      '<input class="form-control" type="text" name="deviceIp" placeholder="请填写装置 IP"></div>' +
      '<div class="form-field"><label class="field-label">装置备注</label>' +
      '<input class="form-control" type="text" name="deviceRemark" placeholder="请填写装置备注"></div>' +
      "</div>";

    item.querySelector(".device-item-remove").addEventListener("click", function () {
      item.remove();
      syncDeviceEmpty();
    });

    deviceList.appendChild(item);
    syncDeviceEmpty();
  });

  /* ---------- 提交时收集装置数据 ---------- */

  var origCollect = collectForm;
  collectForm = function () {
    var data = origCollect();
    data.devices = [];
    deviceList.querySelectorAll(".device-item").forEach(function (item) {
      var inputs = item.querySelectorAll("input");
      var device = {};
      inputs.forEach(function (input) { device[input.name] = input.value; });
      data.devices.push(device);
    });
    return data;
  };
})();
