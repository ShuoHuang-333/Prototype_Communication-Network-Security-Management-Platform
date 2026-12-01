// Acceptance checks for baseline support, task execution and modal return navigation.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base = process.env.BASELINE_BASE_URL || 'http://127.0.0.1:8766';
const fields = ['序号', '检查项名称', '检查项类型', '核查项状态', '核查项简述', '检查点结果', '修复建议', '检测方法'];
const taskFields = ['序号', '任务编号', '下发时间', '核查范围', '目标设备数', '任务情况', '操作'];
const deviceFields = ['序号', '所属节点', '设备名称', '执行状态', '操作'];
let checks = 0;
function eq(actual, expected, message) { assert.deepEqual(actual, expected, message); checks += 1; }
function ok(actual, message) { assert.ok(actual, message); checks += 1; }

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    for (const viewport of [{ width: 1920, height: 1080 }, { width: 807, height: 808 }, { width: 666, height: 724 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/pages/security-overview/baseline-security/baseline-security-monitoring.html?region=fujian');
      await page.waitForSelector('[data-baseline-open]');
      const originalUrl = page.url();
      const taskList = page.locator('.baseline-task-layer');
      const taskDetail = page.locator('.baseline-task-detail-layer');
      const result = page.locator('[data-baseline-detail]');
      const deviceTable = taskDetail.locator('table');
      const resultTable = result.locator('.monitor-table--baseline-items');
      const taskButton = page.locator('[data-baseline-tasks-open]');
      const visibleDevices = () => deviceTable.locator('tbody tr[data-task-device-id]:visible');
      const visibleTasks = () => taskList.locator('[data-baseline-task-id]:visible');
      const oneDialog = async label => eq(await page.locator('[role="dialog"]:visible').count(), 1, label);

      async function applyEnum(layer, index, values) {
        await layer.locator('[data-tcc-filter="' + index + '"]').click();
        const form = layer.locator('.table-header-filter-panel');
        const choices = form.locator('[name="choices"]');
        for (let i = 0; i < await choices.count(); i += 1) {
          const choice = choices.nth(i);
          await choice.setChecked(values.includes(await choice.inputValue()));
        }
        await form.getByRole('button', { name: '应用', exact: true }).click();
      }
      async function applySearch(layer, index, value) {
        await layer.locator('[data-tcc-filter="' + index + '"]').click();
        const form = layer.locator('.table-header-filter-panel');
        await form.locator('[name="keyword"]').fill(value);
        await form.getByRole('button', { name: '应用', exact: true }).click();
      }

      eq(await page.locator('.monitor-breadcrumb').count(), 0, 'breadcrumb removed');
      const scope = await page.evaluate(() => {
        const assets = PlatformSiteInventory.sites.flatMap(site => PlatformSiteInventory.getSiteAssets(site));
        const core = PlatformBaselineChecks;
        const eligible = assets.filter(asset => core.supportFor(asset).supported);
        return {
          total: eligible.length, types: eligible.map(asset => asset.type),
          switches: assets.filter(asset => asset.type === '交换机').length,
          eligibleSwitches: eligible.filter(asset => asset.type === '交换机').length,
          db: core.checkAsset({ id: 'db-test', type: '服务器', role: 'database' }, 0),
          router: core.checkAsset({ id: 'r-test', type: '路由器' }, 0),
          badSwitch: core.supportFor({ id: 'bad-switch', type: '交换机', vendor: '华为', model: 'S0000' }),
          audit: core.supportFor({ id: 'audit', type: '服务器', templateId: 'database-audit-server' })
        };
      });
      eq(scope.total, 96, 'configured eligible asset count');
      ok(!scope.types.includes('路由器') && !scope.types.includes('网关网元'), 'unsupported types excluded');
      ok(scope.eligibleSwitches > 0 && scope.eligibleSwitches < scope.switches, 'switch support is partial');
      eq(scope.db.items.length, 0, 'database server gets no verdict');
      eq(scope.router.rate, null, 'router has no compliance denominator');
      eq(scope.badSwitch.supported, false, 'nonallowlisted model excluded');
      eq(scope.audit.supported, true, 'database audit server remains host');
      eq(await page.locator('[data-overview-checked]').innerText(), '75', 'overview counts supported hosts and switches');
      const objectCounts = page.locator('[data-baseline-object-category]');
      eq(await objectCounts.count(), 4, 'four supported categories');
      eq(await page.locator('[data-baseline-object-counts] button').count(), 0, 'object counts are read-only');
      const originalRows = await page.locator('[data-baseline-rows]').innerText();
      for (const count of await objectCounts.all()) await count.click();
      eq(await page.locator('[data-baseline-rows]').innerText(), originalRows, 'object counts leave results intact');
      ok(await page.locator('[data-baseline-panel="baseline"]').isVisible(), 'object counts leave the current results tab open');

      await page.locator('[data-baseline-open]').first().click();
      eq(await resultTable.locator('th').allTextContents(), fields, 'shared eight result fields');
      eq(await resultTable.locator('[data-tcc-sort]').count(), 2, 'name and status sort');
      ok(await result.locator('button[data-baseline-back]').isHidden(), 'direct result entry has no parent to return to');
      eq(await result.locator('[data-baseline-detail-close]').innerText(), '×', 'direct result entry closes normally');
      for (const column of [1, 3]) {
        await resultTable.locator('[data-tcc-sort="' + column + '"]').click();
        eq(await resultTable.locator('th').nth(column).getAttribute('aria-sort'), 'ascending', 'ascending sort state');
        await resultTable.locator('[data-tcc-sort="' + column + '"]').click();
        eq(await resultTable.locator('th').nth(column).getAttribute('aria-sort'), 'descending', 'descending sort state');
      }
      await applySearch(result, 4, 'no-check-matches');
      eq(await resultTable.locator('td[colspan]').getAttribute('colspan'), '8', 'result empty state has eight fields');
      ok((await result.locator('#baseline-detail-results-panel .content-pagination').innerText()).includes('总共 0 条数据'), 'result empty state retains pagination');
      await page.keyboard.press('Escape');

      await page.locator('[data-baseline-header-filter="state"]').click();
      const stateFilter = page.locator('[data-baseline-filter-panel]');
      eq(await stateFilter.locator('.baseline-filter-options label').allTextContents(), ['存在不合规', '全部合规', '核查失败'], 'configuration result has exactly three choices');
      await stateFilter.getByLabel('核查失败', { exact: true }).check();
      await stateFilter.getByRole('button', { name: '确定' }).click();
      const failedAssets = page.locator('[data-baseline-rows] tr[data-baseline-result]');
      ok(await failedAssets.count() > 0, 'explicit failed device results are visible');
      ok((await failedAssets.locator('td:nth-child(5)').allTextContents()).every(label => label === '核查失败'), 'check failure remains separate from noncompliance');
      eq(await failedAssets.first().locator('td').nth(5).innerText(), '—', 'failed check has no noncompliance count');
      await page.locator('[data-baseline-reset]').click();

      await taskButton.click();
      await oneDialog('task list has a single modal');
      eq(await taskList.locator('.content-layer--drawer, .content-drawer').count(), 0, 'task list uses centered dialog');
      eq(await taskList.locator('th').allTextContents(), taskFields, 'task fields match comments');
      eq(await visibleTasks().count(), 4, 'three province tasks and one archived asset task');
      eq(await visibleTasks().locator('td:nth-child(4)').allTextContents(), ['全省资产', '全省资产', '全省资产', '宁德备调 · 运维终端 02'], 'task scopes follow their target records');
      eq(await visibleTasks().locator('td:nth-child(5)').allTextContents(), ['96 台', '96 台', '96 台', '1 台'], 'task counts match their target scope');
      eq(await taskList.locator('[data-content-size]').inputValue(), '20', 'task list defaults to twenty rows');
      eq(await taskList.locator('tbody .baseline-task-status').allTextContents(), ['核查中', '存在失败', '核查成功', '核查中'], 'an archive without execution data stays unresolved');
      const runningTask = taskList.locator('[data-baseline-task-id="BL-20261102-0930"]');
      eq(await runningTask.locator('td').nth(5).locator('small').count(), 0, 'running task has no count subtitle');
      eq(await taskList.locator('[data-baseline-task-id="BL-20261102-0900"] td').nth(5).locator('small').innerText(), '成功 72、失败 24', 'failed task subtitle counts devices');
      eq(await taskList.locator('[data-baseline-task-id="BL-20261102-0800"] td').nth(5).locator('small').innerText(), '成功 96、失败 0', 'successful task subtitle counts devices');
      ok(!(await taskList.innerText()).includes('下发成功表示'), 'dispatch explanation removed');
      const centered = await taskList.locator('[role="dialog"]').evaluate(dialog => {
        const box = dialog.getBoundingClientRect();
        const area = document.querySelector('main').getBoundingClientRect();
        return Math.abs(box.x + box.width / 2 - area.x - area.width / 2) < 1 &&
          Math.abs(box.y + box.height / 2 - area.y - area.height / 2) < 1 &&
          box.width <= area.width && box.height <= area.height;
      });
      ok(centered, 'task dialog centered and bounded by page content');
      if (viewport.width === 1920) await page.screenshot({ path: path.join(__dirname, '../outputs/基线核查任务列表.png') });

      const archivedTask = taskList.locator('[data-baseline-task-id="1790594981831-ppuo0p"]');
      eq(await archivedTask.locator('td').nth(2).innerText(), '2026-09-28 19:29:41', 'recovered task retains its original timestamp');
      await archivedTask.locator('[data-task-detail]').click();
      eq(await visibleDevices().locator('td:nth-child(3)').allTextContents(), ['宁德备调 · 运维终端 02'], 'recovered task retains its original device name');
      await visibleDevices().locator('[data-task-result]').click();
      ok((await result.locator('[data-baseline-items]').innerText()).includes('尚未取得本次任务的核查结果'), 'recovered task does not acquire artificial results');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');

      await taskList.locator('[data-tcc-filter="5"]').click();
      eq(await taskList.locator('[name="choices"]').evaluateAll(nodes => nodes.map(node => node.value).sort()), ['存在失败', '核查中', '核查成功'].sort(), 'task filter offers three states');
      await page.keyboard.press('Escape');
      ok(await taskList.isVisible(), 'Escape closes task filter only');
      await taskList.locator('[data-task-state="failed"]').click();
      eq(await visibleTasks().count(), 1, 'failure shortcut filters completed failed tasks');
      await taskList.locator('[data-task-detail]:visible').click();
      await oneDialog('task detail replaces task list');
      eq(await taskDetail.locator('th').allTextContents(), deviceFields, 'device execution table has five requested fields');
      eq(await taskDetail.locator('[data-task-meta] dt').allTextContents(), ['任务编号', '核查范围', '目标设备数', '下发时间'], 'metadata uses the identifier and one dispatch time');
      eq(await taskDetail.locator('[data-task-detail-summary] > div').allTextContents(), ['执行成功72台', '执行失败24台'], 'two execution summary bars');
      eq(await visibleDevices().count(), 20, 'device table defaults to twenty rows');
      eq(await taskDetail.locator('[data-content-total]').innerText(), '总共 96 条数据', 'device count uses task targets');
      await applyEnum(taskDetail, 3, ['核查失败']);
      eq(await taskDetail.locator('[data-content-total]').innerText(), '总共 24 条数据', 'device status filter covers full task scope');
      await page.keyboard.press('Escape');
      eq(await visibleTasks().count(), 1, 'return restores task list filter');
      await taskList.locator('[data-task-reset]').click();
      await runningTask.locator('[data-task-detail]').click();
      eq(await taskDetail.locator('[data-task-detail-summary] > div').allTextContents(), ['执行成功32台', '执行失败32台'], 'running task counts completed devices');
      eq(await deviceTable.locator('tbody .baseline-task-status').evaluateAll(nodes => [...new Set(nodes.map(node => node.textContent))].sort()), ['核查中', '核查失败', '核查成功'].sort(), 'running task includes all three device states');
      if (viewport.width === 1920) await page.screenshot({ path: path.join(__dirname, '../outputs/基线核查任务设备执行情况.png') });

      const successfulDevice = visibleDevices().first();
      const assetId = await successfulDevice.getAttribute('data-task-device-id');
      const assetName = await successfulDevice.locator('td').nth(2).innerText();
      await successfulDevice.locator('[data-task-result]').click();
      await oneDialog('asset result replaces task detail');
      eq(await result.locator('button[data-baseline-back]').innerText(), '← 返回', 'task result has a back button');
      ok(await result.getByRole('button', { name: '关闭全部核查弹窗' }).isVisible(), 'task result header also offers full dismissal');
      eq(await result.locator('.baseline-result__donut small').innerText(), '合规率', 'donut uses the requested label');
      eq(await resultTable.locator('th').allTextContents(), fields, 'task result reuses shared eight-column detail');
      eq(await result.locator('.baseline-identity__name').innerText(), assetName, 'result belongs to selected device');
      eq(await result.locator('[data-baseline-identity] dt').allTextContents(), ['资产IP', '型号', '所属节点', '所属安全域'], 'asset identity includes IP and model before site');
      eq(await result.locator('.baseline-result__coverage').count(), 0, 'coverage section removed');
      eq(await result.locator('.baseline-detail-metric__label').first().innerText(), '核查项数', 'total metric renamed');
      const expectedCells = await page.evaluate(id => {
        const task = PlatformBaselineTaskUI.readTasks().find(item => item.id === 'BL-20261102-0930');
        return task.deviceResults.find(row => row.assetId === id).result.items.map(item => PlatformBaselineChecks.detailCellValues(item));
      }, assetId);
      eq(await resultTable.locator('tbody tr:not([data-content-empty])').evaluateAll(rows => rows.map(row => Array.from(row.cells).slice(1).map(cell => cell.textContent))), expectedCells, 'result uses this task snapshot');
      if (viewport.width === 1920) await page.screenshot({ path: path.join(__dirname, '../outputs/核查任务资产详情返回.png') });
      await result.locator('button[data-baseline-back]').click();
      await oneDialog('back restores task detail');
      ok(await successfulDevice.locator('[data-task-result]').evaluate(node => node === document.activeElement), 'back restores device action focus');

      for (const [index, message] of [[1, '本次设备核查失败'], [2, '本次设备正在核查中']]) {
        await visibleDevices().nth(index).locator('[data-task-result]').click();
        eq(await result.locator('[data-baseline-detail-state]').count(), 0, 'summary status label removed');
        ok((await result.locator('[data-baseline-items]').innerText()).includes(message), 'unfinished result explains empty state');
        eq(await result.locator('.baseline-detail-metric__value strong').allTextContents(), ['—', '—', '—'], 'unavailable result has no compliance counts');
        eq(await result.locator('#baseline-detail-results-panel [data-content-total]').innerText(), '总共 0 条数据', 'unfinished result retains empty pagination');
        await page.keyboard.press('Escape');
        await oneDialog('Escape returns to device table');
      }
      await applyEnum(taskDetail, 3, ['核查中']);
      await applyEnum(taskDetail, 1, ['福建省信通公司']);
      await applySearch(taskDetail, 2, '  网管终端  ');
      eq(await visibleDevices().count(), 1, 'device name search intersects execution filter');
      await visibleDevices().first().locator('[data-task-result]').click();
      await result.locator('button[data-baseline-back]').click();
      eq(await visibleDevices().count(), 1, 'result return retains both filters');
      await applySearch(taskDetail, 2, 'no-device-matches');
      eq(await deviceTable.locator('td[colspan]').getAttribute('colspan'), '5', 'empty device table retains five columns');
      eq(await taskDetail.locator('[data-content-total]').innerText(), '总共 0 条数据', 'empty device table retains pagination');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      ok(await taskButton.evaluate(node => node === document.activeElement), 'final close restores task entry focus');

      // Isolated persisted records stress pagination, deduplication and both return levels.
      await page.evaluate(() => {
        const assets = PlatformSiteInventory.sites.flatMap(site => PlatformSiteInventory.getSiteAssets(site)).slice(0, 25);
        const tasks = Array.from({ length: 25 }, (_, index) => ({
          id: 'T-' + index, name: '任务 ' + index + ' <script>unsafe</script>', siteLabel: '福建省信通公司',
          dispatchedAt: '2026-11-01T08:' + String(index).padStart(2, '0') + ':00+08:00',
          targetAssetIds: [...assets.map(asset => asset.id), assets[0].id],
          deviceResults: assets.map((asset, i) => ({
            assetId: asset.id, status: i === 0 ? 'failed' : 'success',
            result: i === 20 ? PlatformBaselineChecks.checkAsset(asset, 'T-' + index) : null
          }))
        }));
        tasks.forEach(task => task.deviceResults.push(task.deviceResults[0]));
        localStorage.setItem(PlatformBaselineTaskUI.storageKey, JSON.stringify(tasks));
      });
      await taskButton.click();
      eq(await visibleTasks().count(), 20, 'persisted task page size');
      eq(await visibleTasks().first().locator('td').nth(1).innerText(), 'T-24', 'task number is the only identifier displayed');
      ok(!(await visibleTasks().first().innerText()).includes('unsafe'), 'archived task name is omitted');
      await taskList.locator('[data-content-next]').click();
      eq(await visibleTasks().count(), 5, 'task second page size');
      eq(await visibleTasks().first().locator('td').first().innerText(), '21', 'task serial continues on second page');
      await taskList.locator('[data-task-refresh]').click();
      eq(await taskList.locator('[data-content-page]').innerText(), '2', 'refresh retains valid task page');
      await visibleTasks().first().locator('[data-task-detail]').click();
      eq(await taskDetail.locator('[data-content-total]').innerText(), '总共 25 条数据', 'duplicate target and result ids count once');
      await taskDetail.locator('[data-content-next]').click();
      eq(await visibleDevices().count(), 5, 'device second page size');
      eq(await visibleDevices().first().locator('td').first().innerText(), '21', 'device serial continues on second page');
      await visibleDevices().first().locator('[data-task-result]').click();
      await result.locator('button[data-baseline-back]').click();
      eq(await taskDetail.locator('[data-content-page]').innerText(), '2', 'result return retains device page');
      await taskDetail.locator('[data-content-size]').selectOption('50');
      const lastDevice = visibleDevices().last().locator('[data-task-result]');
      await lastDevice.scrollIntoViewIfNeeded();
      const scrollTop = await taskDetail.locator('.monitor-table-scroll').evaluate(node => node.scrollTop);
      ok(scrollTop > 0, 'device table scrolls internally');
      await lastDevice.click();
      await page.keyboard.press('Escape');
      eq(await taskDetail.locator('[data-content-size]').inputValue(), '50', 'return retains device page size');
      eq(await taskDetail.locator('.monitor-table-scroll').evaluate(node => node.scrollTop), scrollTop, 'return retains device scroll');
      ok(await lastDevice.evaluate(node => node === document.activeElement), 'return restores scrolled device action focus');
      await page.keyboard.press('Escape');
      eq(await taskList.locator('[data-content-page]').innerText(), '2', 'task detail return retains task page');
      await taskList.locator('[data-content-size]').selectOption('50');
      await taskList.locator('[data-task-reset]').click();
      eq(await taskList.locator('[data-content-size]').inputValue(), '50', 'task reset retains selected page size');
      await page.keyboard.press('Escape');

      await page.evaluate(() => localStorage.setItem(PlatformBaselineTaskUI.storageKey, JSON.stringify([{
        id: 'ARCHIVED', name: '归档设备核查', siteLabel: '原所属节点', targetAssetIds: ['archived-device'],
        deviceResults: [{ assetId: 'archived-device', assetName: '设备 <b>归档</b>', status: 'running' }]
      }])));
      await taskButton.click();
      await visibleTasks().first().locator('[data-task-detail]').click();
      ok((await visibleDevices().first().innerText()).includes('设备 <b>归档</b>'), 'missing inventory asset retains its recorded name');
      eq(await deviceTable.locator('b').count(), 0, 'recorded device name is escaped');
      await visibleDevices().first().locator('[data-task-result]').click();
      eq(await result.locator('[data-baseline-identity] dd').nth(3).innerText(), '未取得', 'missing asset domain stays unknown');
      if (viewport.width === 1920) {
        const backdrop = await result.locator('.content-layer__backdrop').boundingBox();
        await page.mouse.click(viewport.width / 2, backdrop.y + 4);
      } else {
        await page.keyboard.press('Escape');
      }
      await oneDialog('result backdrop or Escape returns to task detail');
      ok(await taskDetail.isVisible(), 'archived device result returns to its task');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');

      const allTaskDialogsClosed = async () => {
        eq(await page.locator('[role="dialog"]:visible').count(), 0, 'close icon dismisses the whole flow');
        ok(await taskList.isHidden() && await taskDetail.isHidden() && await result.isHidden(), 'all task layers are hidden');
        ok(await taskButton.evaluate(node => node === document.activeElement && !node.closest('[inert]')), 'focus returns to the task entry');
      };
      await taskButton.click();
      await taskList.locator('[data-baseline-task-id="ARCHIVED"] [data-task-detail]').click();
      await taskDetail.getByRole('button', { name: '关闭全部核查弹窗' }).click();
      await allTaskDialogsClosed();

      await taskButton.click();
      await taskList.locator('[data-baseline-task-id="ARCHIVED"] [data-task-detail]').click();
      await visibleDevices().first().locator('[data-task-result]').click();
      await result.getByRole('button', { name: '关闭全部核查弹窗' }).click();
      await allTaskDialogsClosed();

      await page.evaluate(() => localStorage.setItem(PlatformBaselineTaskUI.storageKey, '[]'));
      await taskButton.click();
      eq(await taskList.locator('th').allTextContents(), taskFields, 'empty task list retains seven headers');
      eq(await taskList.locator('[data-content-total]').innerText(), '总共 0 条数据', 'empty task list retains pagination');
      await page.keyboard.press('Escape');
      const legacyAssetName = await page.evaluate(() => {
        const asset = PlatformSiteInventory.getSiteAssets(PlatformSiteInventory.sites[0])[0];
        localStorage.setItem(PlatformBaselineTaskUI.storageKey, JSON.stringify([
          { id: 'OLD', name: '历史任务', siteLabel: asset.site, createdAt: '2026-11-01T09:00:00+08:00',
            receipts: [{ status: 'success', targetAssetIds: [asset.id, asset.id], dispatchedAt: '2026-11-01T09:01:00+08:00' }] }
        ]));
        return asset.name;
      });
      await taskButton.click();
      eq(await visibleTasks().first().locator('td').nth(4).innerText(), '1 台', 'legacy receipt recovers unique targets');
      eq(await visibleTasks().first().locator('td').nth(3).innerText(), legacyAssetName, 'single legacy target uses the asset name');
      eq(await visibleTasks().first().locator('td').nth(2).innerText(), '2026-11-01 09:01:00', 'legacy dispatch time is preserved');
      eq(await visibleTasks().first().locator('.baseline-task-status').innerText(), '核查中', 'collector receipt does not imply device execution success');
      await visibleTasks().first().locator('[data-task-detail]').click();
      eq(await visibleDevices().first().locator('.baseline-task-status').innerText(), '核查中', 'legacy device waits for its execution result');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        localStorage.setItem(PlatformBaselineTaskUI.storageKey, '[]');
        SecurityScanTasks.start({ type: 'baseline', scope: 'site', siteId: 'fuzhou', siteLabel: '福建省信通公司', totalUnits: 8, unitLabel: '项' });
      });
      await taskButton.click();
      eq(await visibleTasks().first().locator('td').nth(4).innerText(), '未取得', 'unknown target count remains unknown');
      eq(await visibleTasks().first().locator('td').nth(2).innerText(), '未取得', 'creation time does not imply dispatch time');
      eq(await visibleTasks().first().locator('.baseline-task-status').innerText(), '核查中', 'elapsed time does not imply execution success');
      await visibleTasks().first().locator('[data-task-detail]').click();
      eq(await deviceTable.locator('th').allTextContents(), deviceFields, 'legacy empty detail retains device fields');
      eq(await taskDetail.locator('[data-content-total]').innerText(), '总共 0 条数据', 'legacy empty detail retains pagination');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      const directEntry = page.locator('[data-baseline-open]').first();
      await directEntry.click();
      ok(await result.locator('button[data-baseline-back]').isHidden(), 'direct entry resets task return mode');
      await result.getByRole('button', { name: '关闭配置核查详情' }).click();
      ok(await directEntry.evaluate(node => node === document.activeElement), 'direct close restores the asset entry');
      eq(page.url(), originalUrl, 'all task navigation stays on the same page');
      eq(errors, [], 'no browser runtime errors');
      await context.close();
    }
    console.log('baseline scope/task browser: ' + checks + ' checks passed across 1920, 807 and 666 pixel viewports');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
