/**
 * S1-M2 — Self-Service Password Change & Session Security (User Authentication)
 * Cases: S1-SEL-11 … S1-SEL-20
 */
const {
  By, Key, assert, BASE_URL, API_URL, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, waitPath, click, type, getText, getValue,
  bodyText, pageHasText, currentPath, loginAs, logoutViaMenu, browserFetch,
  apiLogin, createStaff, createPatient,
} = require('../../helpers');

async function openChangePasswordModal(driver) {
  await click(driver, 'button[aria-label="User menu"]');
  await click(driver, By.xpath("//button[normalize-space()='Change Password']"));
  await waitVisible(driver, By.css('dialog[open]'));
  await waitVisible(driver, By.id('input-current-password'));
}

async function fillChangeForm(driver, currentPw, newPw, confirmPw) {
  await type(driver, '#input-current-password', currentPw);
  await type(driver, '#input-new-password', newPw);
  await type(driver, '#input-confirm-password', confirmPw);
}

async function modalError(driver) {
  const el = await waitVisible(driver, By.css('dialog[open] p.text-red-500'));
  return (await el.getText()).trim();
}

async function modalSuccess(driver) {
  const el = await waitVisible(driver, By.css('dialog[open] .bg-emerald-50'));
  return (await el.getText()).trim();
}

async function closeModalByButton(driver, label = 'Close') {
  await click(driver, By.xpath(`//dialog[@open]//button[normalize-space()='${label}']`));
  await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'dialog did not close');
}

async function closeModalByX(driver) {
  await click(driver, 'dialog[open] button[aria-label="Close"]');
  await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'dialog did not close via X');
}

describe('S1-M2 Password Change & Session Security — Selenium', function () {
  let driver;
  let currentId;
  let fixtures;

  before(async function () {
    const admin = await apiLogin(SEED.admin);
    const accounts = [];
    for (let i = 0; i < 9; i += 1) {
      accounts.push(await createStaff({ role: 'receptionist', password: 'Staff@1234' }, admin.token));
    }
    const patient = await createPatient({}, admin.token);
    fixtures = { accounts, patient };
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId);
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
  });

  it('S1-SEL-11 Change Password modal validates empty fields and resets after closing with X', async function () {
    const acct = fixtures.accounts[0];
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    assert.strictEqual(await getText(driver, 'dialog[open] h2'), 'Change Password');
    await click(driver, '#btn-change-password');
    assert.strictEqual(await modalError(driver), 'All fields are required');
    await closeModalByX(driver);
    await openChangePasswordModal(driver);
    assert.strictEqual(await getValue(driver, '#input-current-password'), '');
    assert.strictEqual(await getValue(driver, '#input-new-password'), '');
    assert.strictEqual(await getValue(driver, '#input-confirm-password'), '');
    assert.strictEqual((await driver.findElements(By.css('dialog[open] p.text-red-500'))).length, 0);
  });

  it('S1-SEL-12 New password shorter than 6 characters is rejected client-side', async function () {
    const acct = fixtures.accounts[1];
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, 'Staff@1234', 'Ab1@1', 'Ab1@1');
    await click(driver, '#btn-change-password');
    assert.strictEqual(await modalError(driver), 'New password must be at least 6 characters');
    assert.strictEqual((await driver.findElements(By.css('dialog[open] .bg-emerald-50'))).length, 0);
  });

  it('S1-SEL-13 Six-character new password passes client check but fails the server minimum of 8', async function () {
    const acct = fixtures.accounts[2];
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, 'Staff@1234', 'Abc@12', 'Abc@12');
    await click(driver, '#btn-change-password');
    const err = await modalError(driver);
    assert.ok(err.includes('shorter than the minimum allowed length (8)'), `unexpected error: ${err}`);
    assert.ok(err.includes('Abc@12'), 'development error should reference the rejected value');
    assert.strictEqual((await driver.findElements(By.css('dialog[open] .bg-emerald-50'))).length, 0);
    await closeModalByX(driver);
    await openChangePasswordModal(driver);
    assert.strictEqual(await getValue(driver, '#input-current-password'), '');
    assert.strictEqual(await getValue(driver, '#input-new-password'), '');
  });

  it('S1-SEL-14 Mismatched confirmation blocks the password change', async function () {
    const acct = fixtures.accounts[3];
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, 'Staff@1234', 'Newpass@123', 'Newpass@124');
    await click(driver, '#btn-change-password');
    assert.strictEqual(await modalError(driver), 'Passwords do not match');
    assert.strictEqual((await driver.findElements(By.css('dialog[open] .bg-emerald-50'))).length, 0);
  });

  it('S1-SEL-15 Wrong current password surfaces the server error', async function () {
    const acct = fixtures.accounts[4];
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, 'WrongPass@1', 'Newpass@123', 'Newpass@123');
    await click(driver, '#btn-change-password');
    assert.strictEqual(await modalError(driver), 'Current password is incorrect');
    assert.strictEqual((await driver.findElements(By.css('dialog[open] .bg-emerald-50'))).length, 0);
    await closeModalByX(driver);
    assert.strictEqual(await currentPath(driver), '/dashboard/checkins');
  });

  it('S1-SEL-16 Valid password change succeeds, old password fails and new password logs in', async function () {
    const acct = fixtures.accounts[5];
    const newPassword = 'Zz@12345';
    await loginAs(driver, acct);
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, acct.password, newPassword, newPassword);
    await click(driver, '#btn-change-password');
    const success = await modalSuccess(driver);
    assert.ok(success.includes('Password changed successfully. You will be signed out of other sessions.'));
    await closeModalByButton(driver, 'Close');
    await logoutViaMenu(driver);
    const oldAttempt = await loginAs(driver, { phone: acct.phone, password: acct.password }, { expectLogin: false });
    assert.strictEqual(oldAttempt.path, '/login');
    assert.strictEqual(oldAttempt.alert, 'Invalid phone number or password');
    const newAttempt = await loginAs(driver, { phone: acct.phone, password: newPassword }, { expectLogin: false });
    assert.strictEqual(newAttempt.path, '/dashboard/checkins');
    const user = JSON.parse(await driver.executeScript("return localStorage.getItem('user')"));
    assert.strictEqual(user.phone, acct.phone);
  });

  it('S1-SEL-17 Password change revokes the refresh session while the current page stays signed in', async function () {
    const acct = fixtures.accounts[6];
    await loginAs(driver, acct);
    const beforeRefresh = await browserFetch(driver, `${API_URL}/auth/refresh`, { method: 'POST' });
    assert.strictEqual(beforeRefresh.status, 200, `pre-change refresh should succeed: ${JSON.stringify(beforeRefresh.data)}`);
    const tokenBefore = await driver.executeScript("return localStorage.getItem('accessToken')");
    await openChangePasswordModal(driver);
    await fillChangeForm(driver, acct.password, 'Newpass@123', 'Newpass@123');
    await click(driver, '#btn-change-password');
    await modalSuccess(driver);
    await closeModalByButton(driver, 'Close');
    const afterRefresh = await browserFetch(driver, `${API_URL}/auth/refresh`, { method: 'POST' });
    assert.strictEqual(afterRefresh.status, 500);
    assert.ok(String(afterRefresh.data?.error || afterRefresh.data).includes('Invalid or expired refresh token'));
    assert.strictEqual(await currentPath(driver), '/dashboard/checkins');
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('accessToken')"), tokenBefore);
  });

  it('S1-SEL-18 Tampered access token is silently refreshed using the HttpOnly cookie', async function () {
    const acct = fixtures.accounts[7];
    await loginAs(driver, acct);
    await waitPath(driver, '/dashboard/checkins');
    await driver.executeScript("localStorage.setItem('accessToken','expired.invalid.token'); return true;");
    // Patients list performs an API call, which triggers the 401 -> refresh -> retry interceptor.
    await driver.get(`${BASE_URL}/dashboard/patients`);
    await waitFor(
      driver,
      async () => {
        const token = await driver.executeScript("return localStorage.getItem('accessToken')");
        return token && token !== 'expired.invalid.token' && token.split('.').length === 3;
      },
      'access token was not refreshed',
      20000,
    );
    assert.strictEqual(await currentPath(driver), '/dashboard/patients');
    const token = await driver.executeScript("return localStorage.getItem('accessToken')");
    assert.notStrictEqual(token, 'expired.invalid.token');
    await waitVisible(driver, By.css('#input-patient-search'));
  });

  it('S1-SEL-19 Logout clears local session and protected routes redirect to login', async function () {
    const acct = fixtures.accounts[8];
    await loginAs(driver, acct);
    await waitPath(driver, '/dashboard/checkins');
    await logoutViaMenu(driver);
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('accessToken')"), null);
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('user')"), null);
    const cookies = await driver.manage().getCookies();
    assert.ok(!cookies.some((c) => c.name === 'refreshToken' && c.value), 'refresh cookie should be cleared');
    await driver.get(`${BASE_URL}/dashboard`);
    await waitPath(driver, '/login');
    await waitVisible(driver, By.id('login-phone'));
  });

  it('S1-SEL-20 Patient changes password from the portal key icon and signs in with it', async function () {
    const patient = fixtures.patient;
    const newPassword = 'PatNew@9876';
    const login = await loginAs(driver, { phone: patient.phone, password: patient.password });
    assert.strictEqual(login.path, '/dashboard/portal');
    await click(driver, By.css('button[title="Change Password"]'));
    await waitVisible(driver, By.css('dialog[open]'));
    await fillChangeForm(driver, patient.password, newPassword, newPassword);
    await click(driver, '#btn-change-password');
    await modalSuccess(driver);
    await closeModalByButton(driver, 'Close');
    await logoutViaMenu(driver);
    const relogin = await loginAs(driver, { phone: patient.phone, password: newPassword });
    assert.strictEqual(relogin.path, '/dashboard/portal');
    await pageHasText(driver, patient.name);
  });
});
