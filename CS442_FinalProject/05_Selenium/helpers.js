/**
 * CS442 LifeSport Selenium helpers.
 * Shared driver, explicit-wait, selector, evidence and API-fixture utilities.
 * No arbitrary sleeps: every wait is condition-based.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.LIFESPORT_BASE_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '');
const API_URL = (process.env.LIFESPORT_API_URL || `${BASE_URL}/api`).replace(/\/+$/, '');
const HEADLESS = process.env.HEADLESS !== 'false';
const EVIDENCE_DIR = process.env.EVIDENCE_DIR || path.join(__dirname, 'evidence');
const DEFAULT_TIMEOUT = Number(process.env.WAIT_TIMEOUT_MS || 15000);

const SEED = {
  admin: { phone: '01000000001', password: 'Admin@12345', role: 'admin' },
  receptionist: { phone: '01000000003', password: 'Recept@12345', role: 'receptionist' },
  physio: { phone: '01000000002', password: 'Physio@12345', role: 'physio' },
  ahmed: { phone: '01112345678', password: 'Patient@123', role: 'patient' },
  fatma: { phone: '01223456789', password: 'Patient@123', role: 'patient' },
  mahmoud: { phone: '01034567890', password: 'Patient@123', role: 'patient' },
  sara: { phone: '01545678901', password: 'Patient@123', role: 'patient' },
  khaled: { phone: '01156789012', password: 'Patient@123', role: 'patient' },
  mona: { phone: '01267890123', password: 'Patient@123', role: 'patient' },
};

const ROLE_HOME = {
  admin: '/dashboard',
  receptionist: '/dashboard/checkins',
  physio: '/dashboard/physio',
  patient: '/dashboard/portal',
};

let phoneCounter = 0;
let xffCounter = 0;
let apiTokenCache = null;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function testIdFromTitle(title) {
  const m = String(title).match(/\bS\d-(?:KAT|SEL|API)-\d{2}\b/);
  return m ? m[0] : null;
}

function randomXff() {
  return `10.${20 + Math.floor(Math.random() * 200)}.${20 + Math.floor(Math.random() * 200)}.${1 + Math.floor(Math.random() * 250)}`;
}

function xffForTestId(testId) {
  // A fresh random bucket per browser session avoids accumulating limiter hits across reruns.
  return randomXff();
}

function nextXff() {
  xffCounter += 1;
  return randomXff();
}

async function createDriver(testId, opts = {}) {
  const options = new chrome.Options();
  options.addArguments('--window-size=1440,1000', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars');
  if (HEADLESS) options.addArguments('--headless=new');
  if (opts.locale) options.addArguments(`--lang=${opts.locale}`);
  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  // Per-test forwarded IP keeps LifeSport's 100 req/min and 20 logins/15 min buckets isolated.
  try {
    await driver.sendDevToolsCommand('Network.enable');
    await driver.sendDevToolsCommand('Network.setExtraHTTPHeaders', {
      headers: { 'X-Forwarded-For': opts.xff || xffForTestId(testId) },
    });
  } catch (err) {
    // Non-Chromium or older drivers: continue without header isolation.
  }
  return driver;
}

async function waitFor(driver, predicate, message = 'condition not met', timeout = DEFAULT_TIMEOUT) {
  try {
    return await driver.wait(async () => {
      try {
        return await predicate();
      } catch (err) {
        return false;
      }
    }, timeout, message, 120);
  } catch (err) {
    throw new Error(`Timed out after ${timeout}ms: ${message} (${err.message})`);
  }
}

async function waitLocated(driver, locator, timeout = DEFAULT_TIMEOUT) {
  return driver.wait(until.elementLocated(locator), timeout, `element not located: ${locator}`);
}

async function waitVisible(driver, locator, timeout = DEFAULT_TIMEOUT) {
  const el = await waitLocated(driver, locator, timeout);
  return driver.wait(until.elementIsVisible(el), timeout, `element not visible: ${locator}`);
}

async function waitGone(driver, locator, timeout = DEFAULT_TIMEOUT) {
  await driver.wait(async () => {
    try {
      const els = await driver.findElements(locator);
      return els.length === 0;
    } catch (err) {
      return true;
    }
  }, timeout, `element did not disappear: ${locator}`);
}

async function click(driver, target, timeout = DEFAULT_TIMEOUT) {
  let el;
  if (typeof target === 'string') el = await waitVisible(driver, By.css(target), timeout);
  else if (target instanceof By) el = await waitVisible(driver, target, timeout);
  else el = await target;
  await driver.wait(until.elementIsEnabled(el), timeout, 'element not enabled');
  try {
    await el.click();
  } catch (err) {
    // Alert toasts are fixed bottom-right and can overlap header controls; fall back to a DOM click.
    if (err && String(err.name).includes('ElementClickIntercepted')) {
      await driver.executeScript('arguments[0].scrollIntoView({block:"center"}); arguments[0].click();', el);
    } else {
      throw err;
    }
  }
  return el;
}

async function type(driver, target, value, timeout = DEFAULT_TIMEOUT) {
  const locator = typeof target === 'string' ? By.css(target) : target;
  const el = await waitVisible(driver, locator, timeout);
  await el.click();
  await el.sendKeys(Key.chord(Key.CONTROL, 'a'));
  await el.sendKeys(Key.BACK_SPACE);
  if (value !== '' && value !== undefined && value !== null) await el.sendKeys(String(value));
  return el;
}

async function getText(driver, target, timeout = DEFAULT_TIMEOUT) {
  const locator = typeof target === 'string' ? By.css(target) : target;
  const el = await waitVisible(driver, locator, timeout);
  return (await el.getText()).trim();
}

async function getValue(driver, target, timeout = DEFAULT_TIMEOUT) {
  const locator = typeof target === 'string' ? By.css(target) : target;
  const el = await waitVisible(driver, locator, timeout);
  return el.getAttribute('value');
}

async function bodyText(driver) {
  return driver.executeScript('return document.body.innerText');
}

async function pageHasText(driver, text, timeout = DEFAULT_TIMEOUT) {
  await waitFor(driver, async () => (await bodyText(driver)).includes(text), `page did not contain text: ${text}`, timeout);
  return true;
}

async function currentPath(driver) {
  const url = await driver.getCurrentUrl();
  try {
    return new URL(url).pathname;
  } catch (err) {
    return url;
  }
}

async function waitPath(driver, expectedPath, timeout = DEFAULT_TIMEOUT) {
  await waitFor(driver, async () => (await currentPath(driver)) === expectedPath, `path did not become ${expectedPath}`, timeout);
  return expectedPath;
}

function authStorageScript({ token, user, locale }) {
  const payload = JSON.stringify({ token, user: user || null, locale });
  return `
    localStorage.clear();
    if (${JSON.stringify(locale || 'en')}) localStorage.setItem('i18nextLng', ${JSON.stringify(locale || 'en')});
    if (${JSON.stringify(token || '')}) localStorage.setItem('accessToken', ${JSON.stringify(token || '')});
    if (${JSON.stringify(user ? JSON.stringify(user) : '')}) localStorage.setItem('user', ${JSON.stringify(user ? JSON.stringify(user) : '')});
    return true;
  `;
}

/** Open the login page in the requested locale (English by default, deterministic for locators). */
async function openLogin(driver, { locale = 'en' } = {}) {
  await driver.get(`${BASE_URL}/login`);
  await driver.executeScript(
    "localStorage.setItem('i18nextLng', arguments[0]); localStorage.removeItem('accessToken'); localStorage.removeItem('user'); return true;",
    locale,
  );
  await driver.get(`${BASE_URL}/login`);
  await waitVisible(driver, By.id('login-phone'));
  await waitFor(driver, async () => (await driver.executeScript('return document.documentElement.dir')) === (locale === 'ar' ? 'rtl' : 'ltr'), 'locale direction not applied');
}

/** Submit the login form; returns { path, alert } once navigation or an alert appears. */
async function submitLogin(driver, phone, password, { locale = 'en', expectLogin = true } = {}) {
  if (expectLogin) await openLogin(driver, { locale });
  await type(driver, '#login-phone', phone);
  await type(driver, '#login-password', password);
  const submit = await waitVisible(driver, By.id('login-submit'));
  const oldAlert = await driver.findElements(By.css('[role="alert"]'));
  const oldAlertText = oldAlert.length ? (await oldAlert[0].getText()).trim() : null;
  await driver.wait(until.elementIsEnabled(submit), DEFAULT_TIMEOUT, 'login submit stayed disabled');
  await submit.click();
  // Wait for the click to take effect first: either the submit disables (loading),
  // navigation starts, or the previous alert disappears before a fresh one mounts.
  await waitFor(driver, async () => {
    const p = await currentPath(driver);
    if (p !== '/login') return true;
    const alerts = await driver.findElements(By.css('[role="alert"]'));
    const btn = await driver.findElements(By.id('login-submit'));
    const enabled = btn.length ? await btn[0].isEnabled() : true;
    const currentText = alerts.length ? (await alerts[0].getText()).trim() : null;
    return !enabled || currentText !== oldAlertText;
  }, 'login attempt did not start');
  await waitFor(driver, async () => {
    const p = await currentPath(driver);
    const alerts = await driver.findElements(By.css('[role="alert"]'));
    const btn = await driver.findElements(By.id('login-submit'));
    const enabled = btn.length ? await btn[0].isEnabled() : true;
    return (p !== '/login' && !(await driver.getCurrentUrl()).endsWith('/login')) || (alerts.length > 0 && enabled);
  }, 'login did not navigate or finish with an error alert');
  const pathNow = await currentPath(driver);
  let alert = null;
  if (pathNow === '/login') {
    const alerts = await driver.findElements(By.css('[role="alert"]'));
    if (alerts.length) alert = (await alerts[0].getText()).trim();
  }
  return { path: pathNow, alert };
}

async function loginAs(driver, account, opts = {}) {
  return submitLogin(driver, account.phone, account.password, opts);
}

/** Inject an API-issued session into localStorage and open a protected path. */
async function openWithSession(driver, auth, targetPath, { locale = 'en' } = {}) {
  await driver.get(`${BASE_URL}/login`);
  await driver.executeScript(authStorageScript({ token: auth.token, user: auth.user, locale }));
  await driver.get(`${BASE_URL}${targetPath}`);
  await waitFor(driver, async () => (await driver.executeScript('return !!localStorage.getItem("accessToken")')), 'session was not accepted');
  await waitFor(driver, async () => (await driver.getCurrentUrl()).startsWith(BASE_URL), 'app did not load');
}

async function logoutViaMenu(driver) {
  await click(driver, 'button[aria-label="User menu"]');
  await click(driver, By.xpath("//button[normalize-space()='Logout']"));
  await waitPath(driver, '/login');
}

async function browserFetch(driver, url, { method = 'GET', headers = {}, body } = {}) {
  const raw = await driver.executeAsyncScript((u, m, h, b, done) => {
    (async () => {
      try {
        const res = await fetch(u, {
          method: m,
          headers: h,
          body: b === undefined || b === null ? undefined : JSON.stringify(b),
          credentials: 'include',
        });
        done({ status: res.status, text: await res.text() });
      } catch (err) {
        done({ error: String(err) });
      }
    })();
  }, url, method, headers, body);
  let data = raw.text;
  try { data = JSON.parse(raw.text); } catch (err) { /* keep text */ }
  return { status: raw.status, data, raw: raw.text, error: raw.error };
}

async function takeScreenshot(driver, testId, suffix = '') {
  if (!driver || !testId) return null;
  const prefix = testId.slice(0, 2);
  const dir = path.join(EVIDENCE_DIR, prefix);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${testId}${suffix ? `_${suffix}` : ''}.png`);
  try {
    const png = await driver.takeScreenshot();
    fs.writeFileSync(file, png, 'base64');
    return file;
  } catch (err) {
    return null;
  }
}

// ---------------------------------------------------------------------------
// API helpers (fixtures and state checks only; API test project carries the 80 API cases)
// ---------------------------------------------------------------------------
async function apiRequest(method, apiPath, { token, body, xff, cookie, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  if (cookie) h.Cookie = cookie;
  h['X-Forwarded-For'] = xff || nextXff();
  const res = await fetch(`${API_URL}${apiPath}`, {
    method,
    headers: h,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const raw = await res.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = raw; }
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const refreshSet = setCookies.find((c) => c.startsWith('refreshToken='));
  return {
    status: res.status,
    data,
    setCookies,
    refreshCookie: refreshSet ? refreshSet.split(';')[0] : null,
    headers: res.headers,
  };
}

async function apiLogin(account, { xff } = {}) {
  const res = await apiRequest('POST', '/auth/login', {
    body: { phone: account.phone, password: account.password },
    xff,
  });
  if (res.status !== 200 || !res.data?.accessToken) {
    throw new Error(`API login failed for ${account.phone}: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return { token: res.data.accessToken, user: res.data.user, refreshCookie: res.refreshCookie, setCookies: res.setCookies, status: res.status };
}

async function seedAuth(account, { xff } = {}) {
  return apiLogin(account, { xff });
}

async function getAdminToken() {
  const auth = await apiLogin(SEED.admin);
  return auth.token;
}

function uniquePhone(prefix = '010') {
  phoneCounter += 1;
  // 010/011/012/015 + 8 digits; 108xxxxxxx style avoids all seeded numbers.
  const tail = String(1000000 + ((Date.now() + phoneCounter * 7919) % 8000000)).slice(-7);
  return `${prefix}8${tail}`;
}

async function createStaff({ role = 'receptionist', password = 'Staff@1234', active = true, name } = {}, adminToken) {
  const token = adminToken || await getAdminToken();
  const phone = uniquePhone(role === 'physio' ? '010' : '010');
  const res = await apiRequest('POST', '/admin/staff', {
    token,
    body: { name: name || `CS442 ${role}`, phone, password, role, active },
  });
  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`createStaff failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  const id = res.data.id || res.data.user?.id || res.data.data?.id;
  return { id, phone, password, role, name: name || phone, raw: res.data };
}

async function setStaffActive(staffId, active, adminToken) {
  const token = adminToken || await getAdminToken();
  return apiRequest('PATCH', `/admin/staff/${staffId}`, { token, body: { active } });
}

async function resetStaffPassword(userId, newPassword, adminToken) {
  const token = adminToken || await getAdminToken();
  return apiRequest('POST', '/admin/staff/reset-password', { token, body: { userId, newPassword } });
}

async function createPatient(overrides = {}, adminToken) {
  const token = adminToken || await getAdminToken();
  const suffix = uniquePhone('010');
  const body = {
    name: `CS442 Patient ${suffix.slice(-4)}`,
    phone: suffix,
    password: 'Patient@123',
    age: 30,
    job: 'Engineer',
    address: 'Giza',
    referringDoctor: 'Dr. Test',
    injuryDescription: 'Lower back pain',
    selfPayPrice: 250,
    weeklySchedule: ['Monday', 'Wednesday'],
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 12,
    ...overrides,
  };
  const res = await apiRequest('POST', '/patients', { token, body });
  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`createPatient failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  const patient = res.data.patient || res.data.data?.patient || res.data.data || res.data;
  const id = patient._id || patient.id || res.data.id || res.data.patient?._id;
  const user = res.data.user || res.data.data?.user || { id: res.data.userId, name: body.name, phone: body.phone, role: 'patient', active: true };
  return { id, phone: body.phone, password: body.password, name: body.name, patient, user, raw: res.data, body };
}

async function addBalance(patientId, amount, adminToken, mode = 'add') {
  const token = adminToken || await getAdminToken();
  return apiRequest('PATCH', `/patients/${patientId}/balance`, { token, body: { amount, mode } });
}

async function setPatientStatus(patientId, status, adminToken) {
  const token = adminToken || await getAdminToken();
  return apiRequest('PATCH', `/patients/${patientId}/status`, { token, body: { status } });
}

async function findPatientByPhone(phone, token) {
  const res = await apiRequest('GET', `/patients?search=${encodeURIComponent(phone)}`, { token });
  const list = Array.isArray(res.data) ? res.data : res.data?.data || res.data?.patients || [];
  return list.find((p) => p.phone === phone) || null;
}

async function addClinicalNote(patientId, note, adminToken) {
  const token = adminToken || await getAdminToken();
  return apiRequest('POST', `/clinical/${patientId}/notes`, { token, body: note });
}

async function addDoctorVisit(patientId, visit, adminToken) {
  const token = adminToken || await getAdminToken();
  return apiRequest('POST', `/clinical/${patientId}/doctor-visits`, { token, body: visit });
}

async function getAlerts(token, query = '') {
  return apiRequest('GET', `/alerts${query}`, { token });
}

async function checkIn(patientId, method, adminToken, extra = {}) {
  const token = adminToken || await getAdminToken();
  return apiRequest('POST', '/checkins', { token, body: { patientId, method, ...extra } });
}

module.exports = {
  BASE_URL, API_URL, HEADLESS, EVIDENCE_DIR, SEED, ROLE_HOME,
  By, Key, until, assert,
  pad2, escapeRegex, testIdFromTitle, xffForTestId, nextXff,
  createDriver, waitFor, waitLocated, waitVisible, waitGone, click, type, getText, getValue,
  bodyText, pageHasText, currentPath, waitPath, authStorageScript,
  openLogin, submitLogin, loginAs, openWithSession, logoutViaMenu, browserFetch, takeScreenshot,
  apiRequest, apiLogin, seedAuth, getAdminToken, uniquePhone, createStaff, setStaffActive,
  resetStaffPassword, createPatient, addBalance, setPatientStatus, findPatientByPhone,
  addClinicalNote, addDoctorVisit, getAlerts, checkIn,
};
