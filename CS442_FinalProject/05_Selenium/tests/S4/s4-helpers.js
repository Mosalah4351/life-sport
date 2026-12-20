/**
 * Local helpers for S4 Selenium suites (S4-M1 Clinical Notes, S4-M2 Doctor Notes & Gate).
 * Scopes locators to the white clinical cards and wraps condition-based waits only.
 */
const { Select } = require('selenium-webdriver');
const h = require('../../helpers');

const { By, until, assert, waitFor, waitVisible, waitGone, click, type, getText, currentPath } = h;

const CARD = {
  notes: "//h2[normalize-space()='Clinical Notes']/ancestor::div[contains(@class,'bg-white')][1]",
  doctor: "//h2[normalize-space()='Doctor Visit Notes']/ancestor::div[contains(@class,'bg-white')][1]",
  treatment: "//h2[normalize-space()='Treatment Program']/ancestor::div[contains(@class,'bg-white')][1]",
};

const CONFIRM_CARD = "//div[contains(@class,'fixed') and contains(@class,'top-24')]";
const MANUAL_INPUT = By.css('input[placeholder="Name or phone number..."]');
const RESULT_BUTTONS = By.css('div.divide-y > button');

// Per-run forwarded IPs keep rate-limit buckets isolated from previous runs and other suites.
const S4_RUN_ID = Math.floor(Math.random() * 0x7fffffff);
let s4Seq = 0;
function s4Xff() {
  s4Seq += 1;
  const n = (S4_RUN_ID + s4Seq * 7919) >>> 0;
  const a = 1 + (n % 250);
  const b = 1 + ((n >>> 8) % 250);
  const c = 1 + ((n >>> 16) % 250);
  return `10.${a}.${b}.${c}`;
}

const notes = {
  card: By.xpath(CARD.notes),
  toggle: (label) => By.xpath(`${CARD.notes}//button[normalize-space()='${label}']`),
  form: By.xpath(`${CARD.notes}//form`),
  select: By.xpath(`${CARD.notes}//form//select`),
  textarea: By.xpath(`${CARD.notes}//form//textarea`),
  save: By.xpath(`${CARD.notes}//form//button[@type='submit']`),
  cards: By.xpath(`${CARD.notes}//div[contains(@class,'space-y-3')]/div`),
  cardAt: (i) => By.xpath(`(${CARD.notes}//div[contains(@class,'space-y-3')]/div)[${i}]`),
  cardBody: (i) => By.xpath(`(${CARD.notes}//div[contains(@class,'space-y-3')]/div)[${i}]//p`),
  cardBadge: (i) => By.xpath(`(${CARD.notes}//div[contains(@class,'space-y-3')]/div)[${i}]//span[contains(@class,'rounded-full')]`),
};

const doctor = {
  card: By.xpath(CARD.doctor),
  toggle: (label) => By.xpath(`${CARD.doctor}//button[normalize-space()='${label}']`),
  form: By.xpath(`${CARD.doctor}//form`),
  typeInput: By.xpath(`(${CARD.doctor}//form//input[not(@disabled) and (not(@type) or @type='text')])[1]`),
  instructionsInput: By.xpath(`(${CARD.doctor}//form//input[not(@disabled) and (not(@type) or @type='text')])[2]`),
  dateInput: By.xpath(`${CARD.doctor}//form//input[@disabled]`),
  textarea: By.xpath(`${CARD.doctor}//form//textarea`),
  save: By.xpath(`${CARD.doctor}//form//button[@type='submit']`),
  cards: By.xpath(`${CARD.doctor}//div[contains(@class,'space-y-4')]/div`),
  cardAt: (i) => By.xpath(`(${CARD.doctor}//div[contains(@class,'space-y-4')]/div)[${i}]`),
  cardBadge: (i) => By.xpath(`(${CARD.doctor}//div[contains(@class,'space-y-4')]/div)[${i}]//span[contains(@class,'rounded-full')]`),
};

const treatment = {
  card: By.xpath(CARD.treatment),
  toggle: (label) => By.xpath(`${CARD.treatment}//button[normalize-space()='${label}']`),
  addRow: By.xpath(`${CARD.treatment}//button[normalize-space()='+ Add Modality']`),
  modalityInputs: By.xpath(`${CARD.treatment}//input[@type='text']`),
  durationInputs: By.xpath(`${CARD.treatment}//input[@type='number']`),
  modalityInput: (i) => By.xpath(`(${CARD.treatment}//input[@type='text'])[${i}]`),
  durationInput: (i) => By.xpath(`(${CARD.treatment}//input[@type='number'])[${i}]`),
  removeButton: (i) => By.xpath(`(${CARD.treatment}//button[normalize-space()='✕'])[${i}]`),
  rows: By.xpath(`${CARD.treatment}//table//tbody/tr`),
};

// Path matchers for PerformanceResourceTiming entries (browser goes through Vite /api proxy).
const isCheckinPost = (pathname) => pathname === '/api/checkins';
const isSessionGet = (pathname) => pathname.endsWith('/session');
const isNotesPost = (pathname) => pathname.endsWith('/notes');
const isDoctorVisitPost = (pathname) => pathname.endsWith('/doctor-visits');
const isTreatmentPut = (pathname) => pathname.endsWith('/treatment');

async function propValue(driver, locator) {
  const el = await waitVisible(driver, locator);
  return el.getProperty('value');
}

async function selectByValue(driver, locator, value) {
  const el = await waitVisible(driver, locator);
  await new Select(el).selectByValue(value);
}

async function countOf(driver, locator) {
  return (await driver.findElements(locator)).length;
}

async function waitCount(driver, locator, expected, message, timeout) {
  await waitFor(driver, async () => (await countOf(driver, locator)) === expected, message || `expected ${expected} elements for ${locator}`, timeout);
}

async function nextPaint(driver) {
  await driver.executeAsyncScript(
    'const done = arguments[arguments.length - 1]; requestAnimationFrame(() => requestAnimationFrame(() => done(true)));'
  );
}

async function resourceEntries(driver) {
  return driver.executeScript(
    "return performance.getEntriesByType('resource').map(e => ({ name: e.name, responseStatus: e.responseStatus, startTime: e.startTime }));"
  );
}

function matchesPath(entry, matchFn) {
  try {
    return matchFn(new URL(entry.name).pathname, entry);
  } catch (err) {
    return false;
  }
}

async function countResources(driver, matchFn) {
  const entries = await resourceEntries(driver);
  return entries.filter((e) => matchesPath(e, matchFn)).length;
}

async function waitNewResource(driver, matchFn, previousCount, message, timeout = 15000) {
  let found = null;
  await waitFor(driver, async () => {
    const entries = (await resourceEntries(driver)).filter((e) => matchesPath(e, matchFn));
    if (entries.length > previousCount) {
      found = entries[entries.length - 1];
      return true;
    }
    return false;
  }, message || 'expected a new resource entry', timeout);
  return found;
}

async function openPatientProfile(driver, auth, patientId) {
  await h.openWithSession(driver, auth, `/dashboard/patients/${patientId}`);
  await waitFor(driver, async () => (await currentPath(driver)) === `/dashboard/patients/${patientId}`, 'patient profile path not reached');
  await waitVisible(driver, By.css('h1'));
}

async function openClinicalPatient(driver, auth, patientId) {
  await openPatientProfile(driver, auth, patientId);
  await waitVisible(driver, notes.card);
  await waitVisible(driver, doctor.card);
  await waitVisible(driver, treatment.card);
}

async function makePatient(adminToken, balance = 0, overrides = {}) {
  const p = await h.createPatient(overrides, adminToken);
  if (balance > 0) {
    const res = await h.addBalance(p.id, balance, adminToken);
    if (res.status !== 200) throw new Error(`addBalance failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return p;
}

async function apiSession(adminToken, patientId) {
  const res = await h.apiRequest('GET', `/clinical/${patientId}/session`, { token: adminToken, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`GET session failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function apiGate(adminToken, patientId) {
  const res = await h.apiRequest('GET', `/clinical/${patientId}/proceed-gate`, { token: adminToken, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`GET gate failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function apiAddNote(adminToken, patientId, body, severity = 'info') {
  const res = await h.apiRequest('POST', `/clinical/${patientId}/notes`, { token: adminToken, body: { body, severity }, xff: s4Xff() });
  if (res.status !== 201) throw new Error(`POST note failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data.clinicalNotes.at(-1);
}

async function apiDeactivateNote(adminToken, patientId, noteId) {
  const res = await h.apiRequest('DELETE', `/clinical/${patientId}/notes/${noteId}`, { token: adminToken, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`DELETE note failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function apiAddDoctorVisit(adminToken, patientId, visit) {
  const res = await h.apiRequest('POST', `/clinical/${patientId}/doctor-visits`, { token: adminToken, body: visit, xff: s4Xff() });
  if (res.status !== 201) throw new Error(`POST doctor visit failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data.doctorVisitNotes.at(-1);
}

async function apiAckDoctorNote(adminToken, patientId, noteId, body = {}) {
  const res = await h.apiRequest('POST', `/clinical/${patientId}/doctor-notes/${noteId}/ack`, { token: adminToken, body, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`ack doctor note failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function apiSetTreatment(adminToken, patientId, rows) {
  const res = await h.apiRequest('PUT', `/clinical/${patientId}/treatment`, { token: adminToken, body: rows, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`PUT treatment failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function apiGetPatient(adminToken, patientId) {
  const res = await h.apiRequest('GET', `/patients/${patientId}`, { token: adminToken, xff: s4Xff() });
  if (res.status !== 200) throw new Error(`GET patient failed: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function openCheckinPage(driver, auth) {
  await h.openWithSession(driver, auth, '/dashboard/checkins');
  await waitFor(driver, async () => (await currentPath(driver)) === '/dashboard/checkins', 'check-in path not reached');
  // Shared DB may hold active low-balance alerts from other suites; hide the unrelated
  // toast container so its fixed bottom-right stack does not intercept clicks.
  await driver.executeScript("document.querySelectorAll('[aria-live=\"assertive\"]').forEach(el => { el.style.display = 'none'; });");
  const manualTab = By.xpath("//button[normalize-space()='Manual Search']");
  await waitVisible(driver, manualTab);
  await click(driver, manualTab);
  await waitVisible(driver, MANUAL_INPUT);
}

async function selectManualPatient(driver, patient) {
  await waitVisible(driver, MANUAL_INPUT);
  await type(driver, MANUAL_INPUT, '');
  await waitGone(driver, RESULT_BUTTONS);
  await type(driver, MANUAL_INPUT, patient.phone);
  const result = await waitVisible(driver, RESULT_BUTTONS);
  await click(driver, result);
}

async function waitDialogWithText(driver, text, timeout) {
  let matched = null;
  await waitFor(driver, async () => {
    const dialogs = await driver.findElements(By.css('dialog[open]'));
    for (const d of dialogs) {
      const t = (await d.getText()).trim();
      if (t.includes(text)) {
        matched = d;
        return true;
      }
    }
    return false;
  }, `open dialog containing "${text}"`, timeout);
  return matched;
}

async function openDialogTexts(driver) {
  const dialogs = await driver.findElements(By.css('dialog[open]'));
  const texts = [];
  for (const d of dialogs) texts.push((await d.getText()).trim());
  return texts;
}

async function waitNoOpenDialog(driver, timeout) {
  await waitFor(driver, async () => (await countOf(driver, By.css('dialog[open]'))) === 0, 'expected no open dialog', timeout);
}

function dialogButton(label) {
  return By.xpath(`//dialog[@open]//button[normalize-space()='${label}']`);
}

async function waitConfirmationCard(driver, patientName, timeout) {
  await waitFor(driver, async () => {
    const cards = await driver.findElements(By.xpath(CONFIRM_CARD));
    if (!cards.length) return false;
    const text = (await cards[0].getText()).trim();
    return text.includes(patientName) && text.includes('Checked in successfully');
  }, `confirmation card for ${patientName}`, timeout);
}

async function confirmationCardText(driver) {
  const cards = await driver.findElements(By.xpath(CONFIRM_CARD));
  return cards.length ? (await cards[0].getText()).trim() : '';
}

async function confirmationBalance(driver) {
  return getText(driver, By.xpath(`${CONFIRM_CARD}//span[contains(@class,'rounded-full')]`));
}

async function clickConfirmationButton(driver, label) {
  await click(driver, By.xpath(`${CONFIRM_CARD}//button[normalize-space()='${label}']`));
}

async function waitNoConfirmationCard(driver, timeout) {
  await waitGone(driver, By.xpath(CONFIRM_CARD), timeout);
}

module.exports = {
  CARD, CONFIRM_CARD, MANUAL_INPUT, RESULT_BUTTONS, s4Xff,
  notes, doctor, treatment,
  isCheckinPost, isSessionGet, isNotesPost, isDoctorVisitPost, isTreatmentPut,
  propValue, selectByValue, countOf, waitCount, nextPaint,
  resourceEntries, countResources, waitNewResource,
  openPatientProfile, openClinicalPatient, makePatient,
  apiSession, apiGate, apiAddNote, apiDeactivateNote, apiAddDoctorVisit, apiAckDoctorNote,
  apiSetTreatment, apiGetPatient,
  openCheckinPage, selectManualPatient,
  waitDialogWithText, openDialogTexts, waitNoOpenDialog, dialogButton,
  waitConfirmationCard, confirmationCardText, confirmationBalance, clickConfirmationButton, waitNoConfirmationCard,
};
