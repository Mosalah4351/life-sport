/**
 * S3-M1 — Patient Registration & Validation
 * Cases: S3-SEL-01 … S3-SEL-10
 */
const {
  By, assert, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, waitGone, click, type, getText, bodyText,
  currentPath, pageHasText, apiRequest, apiLogin, findPatientByPhone, uniquePhone,
} = require('../../helpers');
const {
  openRegistration, fillRegistration, submitRegistration, waitValidationError, waitErrorGone,
  waitPatientProfile, waitQrLoaded, chooseCompany, waitPathMatches, jsValue, jsExists,
} = require('./s3-helpers');

const MIN_PW = '12345678';
const DEFAULT_PW = 'Patient@123';

describe('S3-M1 Patient Registration & Validation — Selenium', function () {
  let driver;
  let currentId;
  let adminToken;

  before(async function () {
    const admin = await apiLogin(SEED.admin);
    adminToken = admin.token;
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId);
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
  });

  async function lookupByPhone(phone) {
    const res = await apiRequest('GET', `/patients?search=${encodeURIComponent(phone)}`, { token: adminToken });
    assert.strictEqual(res.status, 200);
    return (res.data || []).find((p) => p.phone === phone) || null;
  }

  it('S3-SEL-01 Registration page renders profile, billing and schedule sections with company/self-pay toggle', async function () {
    await openRegistration(driver, SEED.admin);
    assert.strictEqual(await getText(driver, 'h1'), 'Register Patient');
    for (const id of ['input-name', 'input-phone', 'input-password', 'input-age', 'input-job', 'input-address', 'input-referring-doctor', 'input-injury', 'select-company']) {
      assert.ok(await waitVisible(driver, By.id(id)), `${id} should be visible`);
    }
    // Default: No Company (Self-pay) -> self-pay input visible, contract select absent
    assert.strictEqual(await jsValue(driver, '#select-company'), '');
    assert.ok(await jsExists(driver, '#input-self-pay'), 'self-pay price should be shown by default');
    assert.strictEqual(await jsExists(driver, '#select-contract'), false, 'contract select should be hidden without a company');
    // Seven day pills exist
    for (const day of ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
      assert.ok(await waitVisible(driver, By.id(`day-${day}`)), `day pill ${day} missing`);
    }
    assert.ok(await waitVisible(driver, By.id('input-max-day')));
    assert.ok(await waitVisible(driver, By.id('input-max-week')));
    assert.ok(await waitVisible(driver, By.id('input-max-month')));
    assert.ok(await waitVisible(driver, By.id('btn-submit-registration')));

    // Selecting a company swaps self-pay for the contract selector
    await chooseCompany(driver, 1);
    await waitVisible(driver, By.id('select-contract'));
    await waitFor(driver, async () => !(await jsExists(driver, '#input-self-pay')), 'self-pay input did not hide when company selected');
    assert.ok(await jsExists(driver, '#input-self-pay') === false);

    // Back to No Company restores self-pay and hides contract
    await chooseCompany(driver, 0);
    await waitVisible(driver, By.id('input-self-pay'));
    await waitFor(driver, async () => !(await jsExists(driver, '#select-contract')), 'contract select did not hide when company cleared');
  });

  it('S3-SEL-02 Empty submit shows Required/Invalid phone/Min 8 characters/Required errors and stays on page', async function () {
    await openRegistration(driver, SEED.admin);
    await submitRegistration(driver);
    await waitValidationError(driver, 'input-name', 'Required');
    await waitValidationError(driver, 'input-phone', 'Invalid phone');
    await waitValidationError(driver, 'input-password', 'Min 8 characters');
    await waitValidationError(driver, 'input-self-pay', 'Required');
    assert.strictEqual(await driver.findElement(By.id('input-name')).getAttribute('aria-invalid'), 'true');
    assert.strictEqual(await driver.findElement(By.id('input-phone')).getAttribute('aria-invalid'), 'true');
    assert.strictEqual(await driver.findElement(By.id('input-password')).getAttribute('aria-invalid'), 'true');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
  });

  it('S3-SEL-03 UI phone regex rejects short, wrong-prefix, +20 international and spaced formats', async function () {
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name: 'S3 UI Phone Check', password: DEFAULT_PW, selfPayPrice: '100' });
    await type(driver, '#input-phone', '0101234567'); // 10 digits (too short)
    await submitRegistration(driver);
    await waitValidationError(driver, 'input-phone', 'Invalid phone');

    for (const bad of ['01612345678', '+201012345678', '010 1234 5678']) {
      const valid = uniquePhone('010');
      await type(driver, '#input-phone', valid);
      await waitErrorGone(driver, 'input-phone');
      await type(driver, '#input-phone', bad);
      await submitRegistration(driver);
      await waitValidationError(driver, 'input-phone', 'Invalid phone');
      assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
    }
    // Positive control: a valid local phone clears the error without submitting
    await type(driver, '#input-phone', uniquePhone('011'));
    await waitErrorGone(driver, 'input-phone');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
  });

  it('S3-SEL-04 Password BVA: 7 characters rejected with Min 8 characters, 8 characters accepted', async function () {
    const name = `S3 UI Pw BVA ${Date.now().toString(36)}`;
    const phone = uniquePhone('012');
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name, phone, password: '1234567', selfPayPrice: '120' });
    await submitRegistration(driver);
    await waitValidationError(driver, 'input-password', 'Min 8 characters');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
    assert.strictEqual(await lookupByPhone(phone), null, 'patient must not be created with a 7-char password');

    await type(driver, '#input-password', MIN_PW);
    await waitErrorGone(driver, 'input-password');
    await submitRegistration(driver);
    await waitPatientProfile(driver, name);

    const saved = await lookupByPhone(phone);
    assert.ok(saved, 'patient should be persisted after 8-char password submit');
    assert.strictEqual(saved.status, 'active');
    const login = await apiRequest('POST', '/auth/login', { body: { phone, password: MIN_PW } });
    assert.strictEqual(login.status, 200, '8-character password should authenticate');
    assert.strictEqual(login.data.user.role, 'patient');
  });

  it('S3-SEL-05 Full registration navigates to profile with 300px QR, default active status and persisted fields', async function () {
    const suffix = Date.now().toString(36).slice(-5);
    const name = `S3 UI Full ${suffix}`;
    const phone = uniquePhone('010');
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, {
      name, phone, password: DEFAULT_PW,
      age: '34', job: 'Engineer', address: 'Giza', referringDoctor: 'Dr. S3', injuryDescription: 'Lower back pain',
      selfPayPrice: '250', days: ['Saturday', 'Monday', 'Wednesday'],
      maxSessionsPerDay: '2', maxSessionsPerWeek: '6', maxSessionsPerMonth: '20',
    });
    await submitRegistration(driver);
    await waitPatientProfile(driver, name);

    const qr = await waitQrLoaded(driver);
    assert.strictEqual(qr.width, 300, 'QR natural width should be 300');
    assert.strictEqual(qr.height, 300, 'QR natural height should be 300');
    assert.ok(qr.src.startsWith('data:image/png;base64,'), 'QR src should be a PNG data URL');
    assert.strictEqual(await jsValue(driver, '#select-status'), 'active', 'new patient status should default to active');

    const saved = await lookupByPhone(phone);
    assert.ok(saved, 'registered patient should exist via API');
    assert.strictEqual(saved.name, name);
    assert.strictEqual(saved.age, 34);
    assert.strictEqual(saved.job, 'Engineer');
    assert.strictEqual(saved.address, 'Giza');
    assert.strictEqual(saved.referringDoctor, 'Dr. S3');
    assert.strictEqual(saved.injuryDescription, 'Lower back pain');
    assert.strictEqual(saved.selfPayPrice, 250);
    assert.deepStrictEqual(saved.weeklySchedule, ['Saturday', 'Monday', 'Wednesday']);
    assert.strictEqual(saved.maxSessionsPerDay, 2);
    assert.strictEqual(saved.maxSessionsPerWeek, 6);
    assert.strictEqual(saved.maxSessionsPerMonth, 20);
    assert.strictEqual(saved.status, 'active');
    assert.strictEqual(saved.sessionBalance, 0);
    assert.strictEqual(saved.balanceAlert, 'critical');
  });

  it('S3-SEL-06 Minimal required-only registration succeeds with server defaults', async function () {
    const name = `S3 UI Minimal ${Date.now().toString(36).slice(-5)}`;
    const phone = uniquePhone('015');
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name, phone, password: DEFAULT_PW, selfPayPrice: '150' });
    await submitRegistration(driver);
    await waitPatientProfile(driver, name);
    assert.strictEqual(await jsValue(driver, '#select-status'), 'active');
    const qr = await waitQrLoaded(driver);
    assert.strictEqual(qr.width, 300);

    const saved = await lookupByPhone(phone);
    assert.ok(saved);
    assert.strictEqual(saved.age, null);
    assert.strictEqual(saved.job, null);
    assert.strictEqual(saved.address, null);
    assert.strictEqual(saved.referringDoctor, null);
    assert.strictEqual(saved.injuryDescription, null);
    assert.strictEqual(saved.selfPayPrice, 150);
    assert.deepStrictEqual(saved.weeklySchedule, []);
    assert.strictEqual(saved.maxSessionsPerDay, null);
    assert.strictEqual(saved.maxSessionsPerWeek, null);
    assert.strictEqual(saved.maxSessionsPerMonth, null);
    assert.strictEqual(saved.sessionBalance, 0);
    assert.strictEqual(saved.status, 'active');
  });

  it('S3-SEL-07 Day pills toggle correctly and minimum session limits 1/1/1 are accepted', async function () {
    const name = `S3 UI Schedule ${Date.now().toString(36).slice(-5)}`;
    const phone = uniquePhone('011');
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name, phone, password: DEFAULT_PW, selfPayPrice: '100' });

    await click(driver, '#day-Saturday');
    await click(driver, '#day-Monday');
    await click(driver, '#day-Monday'); // toggle Monday off again
    await click(driver, '#day-Tuesday');
    await click(driver, '#day-Wednesday');
    await waitFor(driver, async () => {
      const sat = await driver.findElement(By.id('day-Saturday')).getAttribute('class');
      const mon = await driver.findElement(By.id('day-Monday')).getAttribute('class');
      const tue = await driver.findElement(By.id('day-Tuesday')).getAttribute('class');
      return sat.includes('bg-primary-100') && !mon.includes('bg-primary-100') && tue.includes('bg-primary-100');
    }, 'day pill selected styling did not reflect toggles');

    await type(driver, '#input-max-day', '1');
    await type(driver, '#input-max-week', '1');
    await type(driver, '#input-max-month', '1');
    await submitRegistration(driver);
    await waitPatientProfile(driver, name);

    const saved = await lookupByPhone(phone);
    assert.ok(saved);
    assert.deepStrictEqual(saved.weeklySchedule, ['Saturday', 'Tuesday', 'Wednesday']);
    assert.strictEqual(saved.maxSessionsPerDay, 1);
    assert.strictEqual(saved.maxSessionsPerWeek, 1);
    assert.strictEqual(saved.maxSessionsPerMonth, 1);
  });

  it('S3-SEL-08 Native HTML5 min validation blocks negative self-pay and zero/negative limits before any API call', async function () {
    const name = `S3 UI NativeMin ${Date.now().toString(36).slice(-5)}`;
    const phone = uniquePhone('010');
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name, phone, password: DEFAULT_PW, selfPayPrice: '-1', maxSessionsPerDay: '0', maxSessionsPerWeek: '-1', maxSessionsPerMonth: '0' });

    const invalidState = await driver.executeScript(`
      const selfPay = document.getElementById('input-self-pay');
      const day = document.getElementById('input-max-day');
      const week = document.getElementById('input-max-week');
      const month = document.getElementById('input-max-month');
      return {
        formValid: document.querySelector('form').checkValidity(),
        selfPayUnderflow: selfPay.validity.rangeUnderflow,
        dayUnderflow: day.validity.rangeUnderflow,
        weekUnderflow: week.validity.rangeUnderflow,
        monthUnderflow: month.validity.rangeUnderflow,
      };
    `);
    assert.strictEqual(invalidState.formValid, false, 'form should be natively invalid');
    assert.strictEqual(invalidState.selfPayUnderflow, true, 'self-pay < 0 should trigger rangeUnderflow');
    assert.strictEqual(invalidState.dayUnderflow, true, 'max/day 0 should trigger rangeUnderflow (min=1)');
    assert.strictEqual(invalidState.weekUnderflow, true, 'max/week -1 should trigger rangeUnderflow');
    assert.strictEqual(invalidState.monthUnderflow, true, 'max/month 0 should trigger rangeUnderflow');

    // Native constraint validation prevents the submit event, so no React error and no request
    await driver.executeScript("window.__s3SubmitFired = 0; document.querySelector('form').addEventListener('submit', () => { window.__s3SubmitFired += 1; }); return true;");
    await submitRegistration(driver);
    const submitFired = await driver.executeScript('return window.__s3SubmitFired;');
    assert.strictEqual(submitFired, 0, 'native validation should suppress the submit event');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
    assert.strictEqual(await jsExists(driver, '#input-self-pay-error'), false, 'native validation should not render a React error');
    const checkInvalid = await apiRequest('GET', `/patients/check-phone?phone=${phone}`, { token: adminToken });
    assert.strictEqual(checkInvalid.status, 200);
    assert.strictEqual(checkInvalid.data.duplicate, false, 'blocked submit must not create a patient');
    assert.strictEqual(await lookupByPhone(phone), null);

    // Valid boundaries: self-pay 0 is valid per min=0; limits 1/1/1 submit successfully
    await type(driver, '#input-self-pay', '0');
    const selfPayZeroValid = await driver.executeScript("const el = document.getElementById('input-self-pay'); return { underflow: el.validity.rangeUnderflow, valid: el.checkValidity() };");
    assert.strictEqual(selfPayZeroValid.underflow, false, 'self-pay 0 is the valid minimum boundary');
    assert.strictEqual(selfPayZeroValid.valid, true);
    await type(driver, '#input-self-pay', '100');
    await type(driver, '#input-max-day', '1');
    await type(driver, '#input-max-week', '1');
    await type(driver, '#input-max-month', '1');
    await submitRegistration(driver);
    await waitPatientProfile(driver, name);
    const saved = await lookupByPhone(phone);
    assert.ok(saved);
    assert.strictEqual(saved.selfPayPrice, 100);
    assert.strictEqual(saved.maxSessionsPerDay, 1);
  });

  it('S3-SEL-09 Duplicate phone shows amber warning and Cancel dismisses it without creating a patient', async function () {
    const existingPhone = SEED.ahmed.phone; // 01112345678 seeded patient
    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name: 'S3 UI Duplicate Cancel', phone: existingPhone, password: DEFAULT_PW, selfPayPrice: '100' });
    await submitRegistration(driver);
    await pageHasText(driver, 'Phone number already exists. Continue anyway?');
    const confirm = await waitVisible(driver, By.id('btn-confirm-duplicate'));
    assert.strictEqual(await confirm.getText(), 'Continue');
    const cancel = await waitVisible(driver, By.xpath("//div[contains(@class,'bg-amber-50')]//button[normalize-space()='Cancel']"));
    await cancel.click();
    await waitFor(driver, async () => !(await bodyText(driver)).includes('Phone number already exists. Continue anyway?'), 'duplicate warning did not close');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');
    assert.strictEqual((await bodyText(driver)).includes('E11000'), false, 'cancel must not call the force endpoint');
    const list = await apiRequest('GET', `/patients?search=${existingPhone}`, { token: adminToken });
    assert.strictEqual((list.data || []).filter((p) => p.phone === existingPhone).length, 1);
  });

  it('S3-SEL-10 Confirmed duplicate Continue currently fails with E11000 duplicate key error (defect)', async function () {
    // DEFECT: POST /api/patients/force skips the app-level duplicate check but the
    // Patient/User unique phone index still rejects the insert, so the UI shows a
    // raw Mongo E11000 error and no second patient is created.
    const existingPhone = SEED.ahmed.phone;
    const before = await apiRequest('GET', `/patients?search=${existingPhone}`, { token: adminToken });
    const beforeCount = (before.data || []).filter((p) => p.phone === existingPhone).length;
    assert.strictEqual(beforeCount, 1, 'seed patient should exist once before the test');

    await openRegistration(driver, SEED.admin);
    await fillRegistration(driver, { name: 'S3 UI Duplicate Continue', phone: existingPhone, password: DEFAULT_PW, selfPayPrice: '100' });
    await submitRegistration(driver);
    await pageHasText(driver, 'Phone number already exists. Continue anyway?');
    await click(driver, '#btn-confirm-duplicate');
    await pageHasText(driver, 'E11000 duplicate key error collection');
    const text = await bodyText(driver);
    assert.ok(/E11000 duplicate key error collection/.test(text), 'raw duplicate key error should be displayed');
    assert.ok(text.includes('users') && text.includes('phone_1'), 'error should reference users.phone unique index');
    assert.strictEqual(await currentPath(driver), '/dashboard/patients/new');

    const after = await apiRequest('GET', `/patients?search=${existingPhone}`, { token: adminToken });
    assert.strictEqual((after.data || []).filter((p) => p.phone === existingPhone).length, 1, 'no duplicate patient should be created');
  });
});
