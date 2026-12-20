/**
 * S1-M1 — Login & Account Lockout (User Authentication)
 * Cases: S1-SEL-01 … S1-SEL-10
 */
const {
  By, Key, assert, BASE_URL, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, waitPath, click, type, getText, getValue,
  bodyText, pageHasText, currentPath, openLogin, submitLogin, loginAs,
  createStaff, setStaffActive, apiLogin,
} = require('../../helpers');

describe('S1-M1 Login & Account Lockout — Selenium', function () {
  let driver;
  let currentId;
  let fixtures;

  before(async function () {
    const admin = await apiLogin(SEED.admin);
    const wrongPassAcct = await createStaff({ role: 'receptionist', password: 'Staff@1234' }, admin.token);
    const lockoutAcct = await createStaff({ role: 'receptionist', password: 'Staff@1234' }, admin.token);
    const inactiveAcct = await createStaff({ role: 'receptionist', password: 'Staff@1234' }, admin.token);
    const deactivate = await setStaffActive(inactiveAcct.id, false, admin.token);
    if (deactivate.status !== 200) throw new Error(`deactivate fixture failed: ${deactivate.status} ${JSON.stringify(deactivate.data)}`);
    fixtures = { wrongPassAcct, lockoutAcct, inactiveAcct };
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId);
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
  });

  it('S1-SEL-01 Default login page renders Arabic RTL', async function () {
    await driver.get(`${BASE_URL}/login`);
    await driver.executeScript('localStorage.clear(); return true;');
    await driver.get(`${BASE_URL}/login`);
    await waitVisible(driver, By.id('login-phone'));
    assert.strictEqual(await driver.executeScript('return document.documentElement.dir'), 'rtl');
    assert.strictEqual(await driver.executeScript('return document.documentElement.lang'), 'ar');
    assert.strictEqual(await getText(driver, 'h2'), 'مرحباً بعودتك');
    assert.strictEqual(await getText(driver, '#login-submit'), 'دخول لوحة التحكم');
    assert.strictEqual(await getText(driver, '#language-toggle'), 'English');
  });

  it('S1-SEL-02 Language toggle switches to English and persists after reload', async function () {
    await driver.get(`${BASE_URL}/login`);
    await driver.executeScript('localStorage.clear(); return true;');
    await driver.get(`${BASE_URL}/login`);
    await waitVisible(driver, By.id('language-toggle'));
    await click(driver, '#language-toggle');
    await waitFor(driver, async () => (await driver.executeScript('return document.documentElement.lang')) === 'en', 'locale did not switch to English');
    assert.strictEqual(await driver.executeScript('return document.documentElement.dir'), 'ltr');
    assert.strictEqual(await getText(driver, 'h2'), 'Welcome back');
    assert.strictEqual(await getText(driver, '#login-submit'), 'Sign in to Dashboard');
    assert.strictEqual(await getText(driver, '#language-toggle'), 'العربية');
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('i18nextLng')"), 'en');
    await driver.navigate().refresh();
    await waitVisible(driver, By.id('login-phone'));
    assert.strictEqual(await getText(driver, 'h2'), 'Welcome back');
    assert.strictEqual(await driver.executeScript('return document.documentElement.dir'), 'ltr');
  });

  it('S1-SEL-03 Password visibility toggle reveals and re-hides the typed password', async function () {
    await openLogin(driver);
    await type(driver, '#login-phone', SEED.receptionist.phone);
    await type(driver, '#login-password', SEED.receptionist.password);
    const pw = await waitVisible(driver, By.id('login-password'));
    assert.strictEqual(await pw.getAttribute('type'), 'password');
    await click(driver, By.xpath("//input[@id='login-password']/following-sibling::button"));
    await waitFor(driver, async () => (await pw.getAttribute('type')) === 'text', 'password was not revealed');
    assert.strictEqual(await getValue(driver, '#login-password'), SEED.receptionist.password);
    await click(driver, By.xpath("//input[@id='login-password']/following-sibling::button"));
    await waitFor(driver, async () => (await pw.getAttribute('type')) === 'password', 'password was not hidden again');
    assert.strictEqual(await getValue(driver, '#login-password'), SEED.receptionist.password);
  });

  it('S1-SEL-04 Admin login redirects to Operations Center and stores an HttpOnly-backed session', async function () {
    const res = await loginAs(driver, SEED.admin);
    assert.strictEqual(res.path, '/dashboard');
    const h1 = await waitVisible(driver, By.css('h1'));
    assert.strictEqual((await h1.getText()).trim(), 'Operations Center');
    const token = await driver.executeScript("return localStorage.getItem('accessToken')");
    assert.strictEqual(token.split('.').length, 3);
    const user = JSON.parse(await driver.executeScript("return localStorage.getItem('user')"));
    assert.strictEqual(user.role, 'admin');
    assert.strictEqual(user.phone, SEED.admin.phone);
    assert.ok(!(await driver.executeScript('return document.cookie')).includes('refreshToken'), 'refresh cookie must not be readable from JS');
    const cookies = await driver.manage().getCookies();
    const refresh = cookies.find((c) => c.name === 'refreshToken');
    assert.ok(refresh, 'refreshToken cookie should exist');
    assert.strictEqual(refresh.httpOnly, true);
  });

  it('S1-SEL-05 Physio login redirects to Clinical Management', async function () {
    const res = await loginAs(driver, SEED.physio);
    assert.strictEqual(res.path, '/dashboard/physio');
    const h1 = await waitVisible(driver, By.css('h1'));
    assert.strictEqual((await h1.getText()).trim(), 'Clinical Management');
    const user = JSON.parse(await driver.executeScript("return localStorage.getItem('user')"));
    assert.strictEqual(user.role, 'physio');
  });

  it('S1-SEL-06 Patient login redirects to the read-only portal', async function () {
    const res = await loginAs(driver, SEED.ahmed);
    assert.strictEqual(res.path, '/dashboard/portal');
    await pageHasText(driver, 'Ahmed Mohamed Ali');
    await pageHasText(driver, 'REMAINING SESSIONS');
    const user = JSON.parse(await driver.executeScript("return localStorage.getItem('user')"));
    assert.strictEqual(user.role, 'patient');
    assert.strictEqual(await driver.findElements(By.css('button[aria-label="Notifications"]')).then((els) => els.length), 0);
  });

  it('S1-SEL-07 E.164 phone notation logs in and is normalised to local format', async function () {
    const res = await submitLogin(driver, '+201000000002', SEED.physio.password);
    assert.strictEqual(res.path, '/dashboard/physio');
    const user = JSON.parse(await driver.executeScript("return localStorage.getItem('user')"));
    assert.strictEqual(user.phone, SEED.physio.phone);
    assert.strictEqual(user.role, 'physio');
  });

  it('S1-SEL-08 Wrong password for a disposable staff account shows a generic error', async function () {
    const acct = fixtures.wrongPassAcct;
    const res = await submitLogin(driver, acct.phone, 'WrongPass@1');
    assert.strictEqual(res.path, '/login');
    assert.strictEqual(res.alert, 'Invalid phone number or password');
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('accessToken')"), null);
  });

  it('S1-SEL-09 Five wrong passwords lock a disposable account even for the next correct password', async function () {
    const acct = fixtures.lockoutAcct;
    await openLogin(driver);
    let res;
    for (let i = 0; i < 5; i += 1) {
      res = await submitLogin(driver, acct.phone, `BadPass@${i + 1}`, { expectLogin: false });
      assert.strictEqual(res.path, '/login');
      assert.strictEqual(res.alert, 'Invalid phone number or password', `attempt ${i + 1} should stay generic`);
    }
    res = await submitLogin(driver, acct.phone, acct.password, { expectLogin: false });
    assert.strictEqual(res.path, '/login');
    assert.strictEqual(res.alert, 'Account locked. Try again in 15 minutes.');
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('accessToken')"), null);
  });

  it('S1-SEL-10 Deactivated staff account is refused with the inactive-account message', async function () {
    const acct = fixtures.inactiveAcct;
    const res = await submitLogin(driver, acct.phone, acct.password);
    assert.strictEqual(res.path, '/login');
    assert.strictEqual(res.alert, 'This account is inactive. Please contact the clinic administrator.');
    assert.strictEqual(await driver.executeScript("return localStorage.getItem('accessToken')"), null);
  });
});
