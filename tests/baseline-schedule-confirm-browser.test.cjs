const assert = require('node:assert/strict');
const fs = require('node:fs');
const bundled = '/Users/huangshuo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || (() => { try { return require.resolve('playwright'); } catch (_) { return bundled; } })());
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
(async () => {
  const browser = await chromium.launch({ headless: true, ...(fs.existsSync(macChrome) ? { executablePath: macChrome } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 807, height: 808 } });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto((process.env.BASELINE_BASE_URL || 'http://127.0.0.1:8766') + '/pages/security-overview/baseline-security/baseline-security-monitoring.html');
    const form = page.locator('[data-schedule-form]'), modal = page.locator('[data-schedule-confirm]');
    await form.locator('[data-schedule-select="baseline"]').selectOption('custom');
    await form.locator('[data-schedule-custom="baseline"]').fill('12');
    await form.locator('[data-schedule-select="vulnerability"]').selectOption('30');
    const saved = () => page.evaluate(() => localStorage.getItem(PlatformBaselineGovernance.storageKey));
    const before = await saved();
    await form.locator('button[type=submit]').click();
    assert.equal(await modal.isVisible(), true);
    assert.match(await modal.innerText(), /基线核查：每 12 天/);
    assert.match(await modal.innerText(), /漏洞扫描：每 30 天/);
    assert.equal(await saved(), before);
    await modal.locator('button[data-schedule-cancel]').last().click();
    assert.equal(await modal.isHidden(), true); assert.equal(await saved(), before);
    assert.equal(await form.locator('button[type=submit]').evaluate(el => document.activeElement === el), true);
    await form.locator('button[type=submit]').click(); await page.keyboard.press('Escape');
    assert.equal(await modal.isHidden(), true); assert.equal(await saved(), before);
    await form.locator('button[type=submit]').click(); await modal.locator('[data-schedule-confirm-save]').click();
    assert.equal(await modal.isHidden(), true);
    const value = JSON.parse(await saved());
    assert.deepEqual(value.schedules, { baseline: { frequency: 'custom', customDays: 12 }, vulnerability: { frequency: '30', customDays: 30 } });
    await page.reload();
    assert.equal(await form.locator('[data-schedule-select="baseline"]').inputValue(), 'custom');
    assert.equal(await form.locator('[data-schedule-custom="baseline"]').inputValue(), '12');
    assert.equal(await form.locator('[data-schedule-select="vulnerability"]').inputValue(), '30');
    assert.deepEqual(errors, []);
    console.log('Schedule confirmation browser checks passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
