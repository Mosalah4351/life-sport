/**
 * Local helpers for S2 Selenium suites (alerts + manual check-in).
 * Fixtures are created through the public API; absence alerts have no API
 * creator, so a fresh absence row is seeded directly and falls back to
 * non-destructive UI assertions if the local DB is unreachable.
 */
const path = require('path');
const {
  By, Key, assert, SEED,
  waitFor, waitVisible, click, type, getText, pageHasText, loginAs, waitPath,
  apiRequest, apiLogin, createPatient, addBalance, checkIn, getAlerts,
} = require('../../helpers');

// The fixed bottom-right alert toast stack can visually cover the right-hand
// check-in panel when several alerts are active. Fall back to a DOM click for
// covered controls so check-in scenarios are not blocked by unrelated toasts.
async function safeClick(driver, target, timeout = 15000) {
  const locator = typeof target === 'string' ? By.css(target) : target;
  const el = locator && typeof locator === 'object' && 'using' in locator
    ? await waitVisible(driver, locator, timeout)
    : await locator;
  await driver.wait(async () => el.isEnabled(), timeout, 'element not enabled');
  try {
    await el.click();
  } catch (err) {
    if (String(err.message || err).includes('intercepted')) {
      await driver.executeScript('arguments[0].click();', el);
    } else {
      throw err;
    }
  }
  return el;
}

async function typeFocused(driver, locator, value, timeout = 15000) {
  const el = await waitVisible(driver, locator, timeout);
  await driver.executeScript('arguments[0].focus();', el);
  await el.sendKeys(Key.chord(Key.CONTROL, 'a'), Key.BACK_SPACE);
  if (value !== '' && value !== undefined && value !== null) await el.sendKeys(String(value));
  return el;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let fixtureSeq = 0;
function tag() {
  fixtureSeq += 1;
  return `${String(Date.now()).slice(-6)}${fixtureSeq}${Math.floor(Math.random() * 90 + 10)}`;
}

async function pollApi(fn, predicate, { timeout = 10000, interval = 200, message = 'condition not met' } = {}) {
  const start = Date.now();
  let lastErr;
  while (Date.now() - start < timeout) {
    try {
      const value = await fn();
      if (predicate(value)) return value;
    } catch (err) {
      lastErr = err;
    }
    await sleep(interval);
  }
  throw new Error(`pollApi timed out: ${message}${lastErr ? ` (${lastErr.message})` : ''}`);
}

async function loginTokens() {
  const admin = await apiLogin(SEED.admin);
  const receptionist = await apiLogin(SEED.receptionist);
  const physio = await apiLogin(SEED.physio);
  return {
    admin: admin.token,
    receptionist: receptionist.token,
    physio: physio.token,
    adminUser: admin.user,
    receptionistUser: receptionist.user,
    physioUser: physio.user,
  };
}

async function createPatientFixture(tokens, overrides = {}) {
  const name = overrides.name || `S2 Patient ${tag()}`;
  const body = {
    weeklySchedule: ['Monday', 'Wednesday'],
    selfPayPrice: 250,
    maxSessionsPerDay: 2,
    maxSessionsPerWeek: 5,
    maxSessionsPerMonth: 10,
    ...overrides,
    name,
  };
  return createPatient(body, tokens.admin);
}

async function findActiveAlertFor(tokens, patientId, type, timeout = 10000) {
  return pollApi(async () => {
    const res = await getAlerts(tokens.admin, `?status=active${type ? `&type=${type}` : ''}`);
    if (res.status !== 200) return null;
    return (res.data.data || []).find((a) => String(a.patientId?._id || a.patientId) === String(patientId)) || null;
  }, (v) => !!v, { timeout, message: `active alert for patient ${patientId}` });
}

async function createBalanceAlertFixture(tokens, { balanceBefore = 3, name } = {}) {
  const patient = await createPatientFixture(tokens, { name: name || `S2 Alert Patient ${tag()}` });
  const reset = await addBalance(patient.id, balanceBefore, tokens.admin, 'reset');
  assert.strictEqual(reset.status, 200, `reset balance failed: ${JSON.stringify(reset.data)}`);
  const ci = await checkIn(patient.id, 'manual', tokens.receptionist);
  assert.strictEqual(ci.status, 200, `check-in failed: ${JSON.stringify(ci.data)}`);
  assert.strictEqual(ci.data.status, 'success', `check-in not successful: ${JSON.stringify(ci.data)}`);
  const type = balanceBefore - 1 <= 0 ? 'zero_balance' : 'low_balance';
  const alert = await findActiveAlertFor(tokens, patient.id, type);
  return { patient, alert, type };
}

async function resolveAlertApi(tokens, alertId, action = 'dismissed') {
  const res = await apiRequest('PUT', `/alerts/${alertId}/resolve`, {
    token: tokens.admin,
    body: { action },
  });
  assert.strictEqual(res.status, 200, `resolve failed: ${JSON.stringify(res.data)}`);
  return res.data.data;
}

async function fetchAlertById(tokens, alertId, status) {
  const res = await getAlerts(tokens.admin, `?status=${status}`);
  assert.strictEqual(res.status, 200);
  return (res.data.data || []).find((a) => a._id === String(alertId)) || null;
}

async function createAbsenceAlertFixture(tokens, { name } = {}) {
  const patient = await createPatientFixture(tokens, { name: name || `S2 Absent Patient ${tag()}` });
  try {
    const mongoPath = path.resolve(__dirname, '../../../../../lifesport/server/node_modules/mongoose/node_modules/mongodb');
    const { MongoClient, ObjectId } = require(mongoPath);
    const uri = process.env.LIFESPORT_S2_MONGO_URI || 'mongodb://127.0.0.1:27018/lifesport_cs442?replicaSet=rs0';
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
    await client.connect();
    try {
      const now = new Date();
      const doc = {
        type: 'absence',
        patientId: new ObjectId(patient.id),
        severity: 'warning',
        message: `${patient.name} missed 2 consecutive sessions`,
        messageAr: null,
        status: 'active',
        resolvedAt: null,
        resolvedBy: null,
        resolutionAction: null,
        metadata: { consecutiveMisses: 2 },
        createdAt: now,
        updatedAt: now,
      };
      const result = await client.db().collection('alerts').insertOne(doc);
      const alert = await pollApi(async () => {
        const res = await getAlerts(tokens.admin, '?status=active&type=absence');
        return (res.data?.data || []).find((a) => a._id === String(result.insertedId)) || null;
      }, (v) => !!v, { message: 'absence fixture alert did not appear' });
      return { patient, alert, fresh: true };
    } finally {
      await client.close();
    }
  } catch (err) {
    return { patient, alert: null, fresh: false, error: err.message };
  }
}

async function patientDetails(tokens, patientId) {
  const res = await apiRequest('GET', `/patients/${patientId}`, { token: tokens.admin });
  assert.strictEqual(res.status, 200, `get patient failed: ${JSON.stringify(res.data)}`);
  return res.data;
}

async function auditLogs(tokens) {
  const res = await apiRequest('GET', '/admin/audit-logs?limit=300', { token: tokens.admin });
  assert.strictEqual(res.status, 200);
  return res.data.logs || [];
}

// ---------------------------------------------------------------------------
// Alert UI helpers
// ---------------------------------------------------------------------------
async function bellState(driver) {
  return driver.executeScript(`
    const b = document.querySelector('button[aria-label="Notifications"]');
    if (!b) return { exists: false, badge: null };
    const d = b.querySelector(':scope > div');
    return { exists: true, badge: d ? d.textContent.trim() : null };
  `);
}

async function waitBellBadge(driver, expected, timeout = 15000) {
  await waitFor(driver, async () => {
    const s = await bellState(driver);
    return s.exists && s.badge === expected;
  }, `bell badge did not become ${JSON.stringify(expected)}`, timeout);
}

async function openBell(driver) {
  const locator = By.css('button[aria-label="Notifications"]');
  await click(driver, locator);
  await waitVisible(driver, By.css('div.w-80'));
  await waitFor(driver, async () => {
    const els = await driver.findElements(By.css('div.w-80 h3'));
    if (!els.length) return false;
    return (await els[0].getText()).trim() === 'Notifications';
  }, 'notifications popover did not open');
}

function xpathLiteral(value) {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  return `concat('${value.split("'").join("', \"'\", '")}')`;
}

function popoverRowXpath(text) {
  return `//div[contains(concat(' ', normalize-space(@class), ' '), ' w-80 ')]//div[contains(concat(' ', normalize-space(@class), ' '), ' divide-y ')]/div[contains(., ${xpathLiteral(text)})]`;
}

async function popoverRowTexts(driver) {
  const rows = await driver.findElements(By.css('div.w-80 div.divide-y > div'));
  const out = [];
  for (const row of rows) out.push((await row.getText()).trim());
  return out;
}

async function popoverHasRow(driver, text) {
  const rows = await popoverRowTexts(driver);
  return rows.some((r) => r.includes(text));
}

async function popoverHasAction(driver, rowText, actionLabel) {
  const els = await driver.findElements(By.xpath(`${popoverRowXpath(rowText)}//button[normalize-space()='${actionLabel}']`));
  return els.length > 0;
}

async function clickPopoverAction(driver, rowText, actionLabel) {
  const btn = await waitVisible(driver, By.xpath(`${popoverRowXpath(rowText)}//button[normalize-space()='${actionLabel}']`));
  await driver.wait(async () => btn.isEnabled(), 5000, 'popover action button did not enable');
  await safeClick(driver, btn);
  return btn;
}

async function waitPopoverRowGone(driver, text, timeout = 10000) {
  await waitFor(driver, async () => !(await popoverHasRow(driver, text)), `popover row did not disappear: ${text}`, timeout);
}

async function toastTexts(driver) {
  // Read textContent via DOM: the toast stack can grow taller than the
  // viewport, and Selenium getText returns empty for clipped fixed elements.
  return driver.executeScript(`
    return Array.from(document.querySelectorAll('div[aria-live="assertive"] div.pointer-events-auto'))
      .map((e) => (e.textContent || '').trim());
  `);
}

async function toastHasText(driver, text) {
  const texts = await toastTexts(driver);
  return texts.some((t) => t.includes(text));
}

async function waitToast(driver, text, timeout = 10000) {
  await waitFor(driver, async () => toastHasText(driver, text), `toast did not contain: ${text}`, timeout);
}

async function waitToastGone(driver, text, timeout = 10000) {
  await waitFor(driver, async () => !(await toastHasText(driver, text)), `toast did not disappear: ${text}`, timeout);
}

async function clickToastAcknowledge(driver, text) {
  const clicked = await driver.executeScript(`
    const toasts = Array.from(document.querySelectorAll('div[aria-live="assertive"] div.pointer-events-auto'));
    for (const t of toasts) {
      if (!((t.textContent || '').includes(arguments[0]))) continue;
      const btn = Array.from(t.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Acknowledge');
      if (btn) { btn.click(); return true; }
    }
    return false;
  `, text);
  if (!clicked) throw new Error(`no toast with Acknowledge found for: ${text}`);
  return true;
}

// ---------------------------------------------------------------------------
// Check-in page UI helpers
// ---------------------------------------------------------------------------
async function openCheckinPage(driver, account) {
  const res = await loginAs(driver, account);
  assert.ok(res.path === '/dashboard/checkins' || res.path === '/dashboard', `login landed on ${res.path} (${res.alert || ''})`);
  if (res.path !== '/dashboard/checkins') {
    const { BASE_URL } = require('../../helpers');
    await driver.get(`${BASE_URL}/dashboard/checkins`);
  }
  await waitVisible(driver, By.xpath("//button[normalize-space()='Manual Search']"));
  await waitVisible(driver, By.xpath("//button[normalize-space()='QR Scanner']"));
}

async function selectManualTab(driver) {
  await safeClick(driver, By.xpath("//button[normalize-space()='Manual Search']"));
  await waitVisible(driver, By.id('search-patient'));
}

async function selectQrTab(driver) {
  await safeClick(driver, By.xpath("//button[normalize-space()='QR Scanner']"));
  await waitVisible(driver, By.xpath("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"));
}

async function waitManualResults(driver, patientName, timeout = 12000) {
  const btn = await waitVisible(driver, By.xpath(`//div[contains(@class,'divide-y') and contains(@class,'shadow-lg')]//button[contains(., ${xpathLiteral(patientName)})]`), timeout);
  return btn;
}

async function manualSearch(driver, query) {
  await typeFocused(driver, By.id('search-patient'), query);
}

async function manualSelectPatient(driver, query, patientName) {
  await selectManualTab(driver);
  await manualSearch(driver, query);
  const deadline = Date.now() + 15000;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const input = await waitVisible(driver, By.id('search-patient'));
      const value = await input.getAttribute('value');
      if (value !== String(query)) {
        await sleep(100);
        continue;
      }
      const btn = await waitManualResults(driver, patientName, Math.max(1000, deadline - Date.now()));
      await safeClick(driver, btn);
      return;
    } catch (err) {
      lastErr = err;
      await sleep(150);
    }
  }
  throw lastErr || new Error(`could not select patient ${patientName}`);
}

async function waitConfirmation(driver, patientName, timeout = 15000) {
  await waitVisible(driver, By.xpath(`//h3[normalize-space()=${xpathLiteral(patientName)}]`), timeout);
  await pageHasText(driver, 'Checked in successfully', timeout);
  const card = await waitVisible(driver, By.xpath(`//h3[normalize-space()=${xpathLiteral(patientName)}]/ancestor::div[contains(@class,'fixed')][1]`));
  const text = (await card.getText()).trim();
  await waitVisible(driver, By.xpath("//button[normalize-space()='Next Check-in']"));
  return text;
}

async function clickNextCheckin(driver, patientName) {
  const btn = await waitVisible(driver, By.xpath("//button[normalize-space()='Next Check-in']"));
  await safeClick(driver, btn);
  await waitFor(driver, async () => {
    const els = await driver.findElements(By.xpath(`//h3[normalize-space()=${xpathLiteral(patientName)}]`));
    return els.length === 0;
  }, 'confirmation card did not close');
}

async function waitOverrideDialog(driver, timeout = 15000) {
  const dialog = await waitVisible(driver, By.css('dialog[open]'), timeout);
  await waitFor(driver, async () => (await dialog.getText()).includes('Override Required'), 'override dialog did not show', timeout);
  return dialog;
}

async function waitBlockedDialog(driver, timeout = 15000) {
  const dialog = await waitVisible(driver, By.css('dialog[open]'), timeout);
  await waitFor(driver, async () => {
    const t = await dialog.getText();
    return t.includes('Check-in Blocked') && t.includes('Insufficient balance');
  }, 'blocked dialog did not show', timeout);
  return dialog;
}

async function waitClinicalDialog(driver, timeout = 15000) {
  const dialog = await waitVisible(driver, By.css('dialog[open]'), timeout);
  await waitFor(driver, async () => (await dialog.getText()).includes('Clinical Requirements'), 'clinical dialog did not show', timeout);
  return dialog;
}

async function closeOpenDialogWithButton(driver, label = 'Close') {
  await click(driver, By.xpath(`//dialog[@open]//button[normalize-space()='${label}']`));
  await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'dialog did not close');
}

async function checkInViaQrId(driver, patientId) {
  await selectQrTab(driver);
  await typeFocused(driver, By.xpath("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"), patientId);
  await safeClick(driver, By.xpath("//button[normalize-space()='Check In Patient']"));
}

async function cleanupAlert(tokens, alertId) {
  try {
    const active = await fetchAlertById(tokens, alertId, 'active');
    const acked = active ? null : await fetchAlertById(tokens, alertId, 'acknowledged');
    if (active || acked) {
      await apiRequest('PUT', `/alerts/${alertId}/resolve`, {
        token: tokens.admin,
        body: { action: 'dismissed' },
      });
    }
  } catch (err) { /* best effort fixture cleanup */ }
}

module.exports = {
  sleep, tag, pollApi, loginTokens, createPatientFixture, findActiveAlertFor, cleanupAlert,
  createBalanceAlertFixture, resolveAlertApi, fetchAlertById, createAbsenceAlertFixture,
  patientDetails, auditLogs,
  bellState, waitBellBadge, openBell, xpathLiteral, popoverRowXpath, popoverRowTexts,
  popoverHasRow, popoverHasAction, clickPopoverAction, waitPopoverRowGone,
  toastTexts, toastHasText, waitToast, waitToastGone, clickToastAcknowledge,
  openCheckinPage, selectManualTab, selectQrTab, waitManualResults, manualSearch, manualSelectPatient,
  waitConfirmation, clickNextCheckin, waitOverrideDialog, waitBlockedDialog, waitClinicalDialog,
  closeOpenDialogWithButton, checkInViaQrId, safeClick, typeFocused,
};
