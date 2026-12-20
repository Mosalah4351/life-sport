/**
 * S3 (Lina) local Selenium helpers for LifeSport registration & patient search.
 * Builds on the shared ../../helpers.js without modifying it.
 */
const { Select } = require('selenium-webdriver');
const {
  By, assert,
  waitFor, waitVisible, waitGone, click, type, getText, bodyText, currentPath,
  apiLogin, openWithSession,
} = require('../../helpers');

/** Inject an API-issued session (English locale) and open a protected route. */
async function openAs(driver, account, targetPath) {
  const auth = await apiLogin(account);
  await openWithSession(driver, auth, targetPath, { locale: 'en' });
  return auth;
}

async function waitPathMatches(driver, regex, message) {
  let last = '';
  await waitFor(driver, async () => {
    last = await currentPath(driver);
    return regex.test(last);
  }, message || `path did not match ${regex}`);
  return last;
}

async function jsValue(driver, selector) {
  return driver.executeScript('const el = document.querySelector(arguments[0]); return el ? el.value : null;', selector);
}

async function jsExists(driver, selector) {
  return driver.executeScript('return !!document.querySelector(arguments[0]);', selector);
}

/** Open registration page as admin and wait until the form is usable. */
async function openRegistration(driver, account) {
  await openAs(driver, account, '/dashboard/patients/new');
  await waitVisible(driver, By.id('input-name'));
  await waitFor(driver, async () => (await currentPath(driver)) === '/dashboard/patients/new', 'registration page did not stay mounted');
}

/** Fill only the provided registration fields (ids map to the LifeSport form). */
async function fillRegistration(driver, data) {
  if (data.name !== undefined) await type(driver, '#input-name', data.name);
  if (data.phone !== undefined) await type(driver, '#input-phone', data.phone);
  if (data.password !== undefined) await type(driver, '#input-password', data.password);
  if (data.selfPayPrice !== undefined) await type(driver, '#input-self-pay', data.selfPayPrice);
  if (data.age !== undefined) await type(driver, '#input-age', data.age);
  if (data.job !== undefined) await type(driver, '#input-job', data.job);
  if (data.address !== undefined) await type(driver, '#input-address', data.address);
  if (data.referringDoctor !== undefined) await type(driver, '#input-referring-doctor', data.referringDoctor);
  if (data.injuryDescription !== undefined) await type(driver, '#input-injury', data.injuryDescription);
  if (data.maxSessionsPerDay !== undefined) await type(driver, '#input-max-day', data.maxSessionsPerDay);
  if (data.maxSessionsPerWeek !== undefined) await type(driver, '#input-max-week', data.maxSessionsPerWeek);
  if (data.maxSessionsPerMonth !== undefined) await type(driver, '#input-max-month', data.maxSessionsPerMonth);
  for (const day of data.days || []) await click(driver, `#day-${day}`);
}

async function submitRegistration(driver) {
  await click(driver, '#btn-submit-registration');
}

async function waitValidationError(driver, fieldId, expectedText) {
  await waitVisible(driver, By.id(`${fieldId}-error`));
  await waitFor(driver, async () => (await getText(driver, `#${fieldId}-error`)) === expectedText, `${fieldId}-error did not read "${expectedText}"`);
}

async function waitErrorGone(driver, fieldId) {
  await waitFor(driver, async () => (await driver.findElements(By.id(`${fieldId}-error`))).length === 0, `${fieldId}-error did not disappear`);
}

async function waitPatientProfile(driver, expectedName) {
  const path = await waitPathMatches(driver, /^\/dashboard\/patients\/[a-f0-9]{24}$/, 'did not navigate to patient profile');
  await waitFor(driver, async () => (await getText(driver, 'h1')) === expectedName, 'profile h1 did not show patient name');
  return path;
}

async function waitQrLoaded(driver) {
  await waitVisible(driver, By.id('patient-qr-image'));
  await waitFor(driver, async () => driver.executeScript(
    "const img = document.getElementById('patient-qr-image'); return !!img && img.complete && img.naturalWidth > 0;",
  ), 'QR image did not load');
  return driver.executeScript(
    "const img = document.getElementById('patient-qr-image'); return { width: img.naturalWidth, height: img.naturalHeight, src: img.getAttribute('src').slice(0, 40) };",
  );
}

async function chooseCompany(driver, index) {
  await waitFor(driver, async () => driver.executeScript("return document.querySelectorAll('#select-company option').length > 1;"), 'company options did not load');
  const el = await waitVisible(driver, By.id('select-company'));
  await new Select(el).selectByIndex(index);
}

// ---- Patients list helpers -------------------------------------------------

async function openPatientsList(driver, account) {
  await openAs(driver, account, '/dashboard/patients');
  await waitVisible(driver, By.id('input-patient-search'));
  await waitFor(driver, async () => (await getText(driver, 'h1')) === 'Patients', 'Patients heading did not render');
  await waitFor(driver, async () => (await tableRows(driver)) > 0, 'patients table rows did not load');
}

async function tableRows(driver) {
  return driver.executeScript("return document.querySelectorAll('div.hidden.md\\\\:block table tbody tr').length");
}

/** Visible desktop table rows as arrays of trimmed cell texts. */
async function rowCells(driver) {
  return driver.executeScript(`
    return Array.from(document.querySelectorAll('div.hidden.md\\\\:block table tbody tr')).map(tr =>
      Array.from(tr.querySelectorAll('td')).map(td => (td.innerText || '').replace(/\\s+/g, ' ').trim())
    );
  `);
}

async function waitRows(driver, predicate, message, timeout) {
  await waitFor(driver, async () => predicate(await rowCells(driver)), message || 'table rows condition not met', timeout);
}

async function typeSearch(driver, value) {
  await type(driver, '#input-patient-search', value);
  await waitFor(driver, async () => (await jsValue(driver, '#input-patient-search')) === String(value), `search input did not hold "${value}"`);
}

async function clickFilter(driver, tab) {
  const btn = await waitVisible(driver, By.xpath(`//button[normalize-space()='${tab}']`));
  await btn.click();
  return btn;
}

async function waitEmptySearch(driver) {
  await waitFor(driver, async () => (await tableRows(driver)) === 0 && (await bodyText(driver)).includes('No patients match your search'), 'empty search state did not appear');
}

module.exports = {
  Select, assert, By,
  waitFor, waitVisible, waitGone, click, type, getText, bodyText, currentPath,
  openAs, waitPathMatches, jsValue, jsExists, openRegistration, fillRegistration, submitRegistration,
  waitValidationError, waitErrorGone, waitPatientProfile, waitQrLoaded, chooseCompany,
  openPatientsList, tableRows, rowCells, waitRows, typeSearch, clickFilter, waitEmptySearch,
};
