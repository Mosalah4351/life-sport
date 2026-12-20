/**
 * S2-M1 — In-App Alerts Lifecycle (Selenium)
 * Cases: S2-SEL-01 … S2-SEL-10
 */
const {
  By, assert, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, getText,
  loginAs, bodyText, getAlerts, apiRequest,
} = require('../../helpers');
const H = require('./s2-helpers');

describe('S2-M1 In-App Alerts Lifecycle — Selenium', function () {
  let driver;
  let currentId;
  let tokens;
  const cleanupIds = new Set();

  before(async function () {
    tokens = await H.loginTokens();
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId);
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
    driver = null;
    for (const id of cleanupIds) {
      await H.cleanupAlert(tokens, id);
    }
    cleanupIds.clear();
  });

  after(async function () {
    for (const id of cleanupIds) {
      await H.cleanupAlert(tokens, id);
    }
  });

  it('S2-SEL-01 Admin bell shows active alert badge, opens Notifications popover and clears badge on click', async function () {
    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
    cleanupIds.add(fixture.alert._id);

    const activeRes = await getAlerts(tokens.admin, '?status=active');
    assert.strictEqual(activeRes.status, 200);
    const active = activeRes.data.data;
    assert.ok(active.length > 0, 'expected active alerts');
    const expectedBadge = active.length > 9 ? '9+' : String(active.length);

    const login = await loginAs(driver, SEED.admin);
    assert.strictEqual(login.path, '/dashboard');
    await H.waitBellBadge(driver, expectedBadge);

    await H.openBell(driver);
    const rows = await H.popoverRowTexts(driver);
    assert.ok(rows.length > 0 && rows.length <= 5, `popover rows ${rows.length} should be 1..5`);
    assert.ok(rows.some((r) => r.includes(fixture.patient.name)), 'fixture alert row should be listed');
    assert.ok(rows.some((r) => r.includes(fixture.alert.message)), 'fixture alert message should be shown');
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Dismiss'), true);
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Contacted'), false);

    const afterClick = await H.bellState(driver);
    assert.strictEqual(afterClick.exists, true);
    assert.strictEqual(afterClick.badge, null, 'badge should clear after bell click (mark read)');
  });

  it('S2-SEL-02 Dismiss on a fresh low_balance alert removes the row and stores resolutionAction dismissed', async function () {
    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
    cleanupIds.add(fixture.alert._id);

    await loginAs(driver, SEED.admin);
    await H.openBell(driver);
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Dismiss'), true);
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Contacted'), false);

    await H.clickPopoverAction(driver, fixture.patient.name, 'Dismiss');
    await H.waitPopoverRowGone(driver, fixture.patient.name);
    await H.waitToastGone(driver, fixture.patient.name);

    const resolved = await H.fetchAlertById(tokens, fixture.alert._id, 'resolved');
    assert.ok(resolved, 'resolved alert should exist');
    assert.strictEqual(resolved.status, 'resolved');
    assert.strictEqual(resolved.resolutionAction, 'dismissed', 'UI dismiss action is stored verbatim despite schema enum');
    const active = await H.fetchAlertById(tokens, fixture.alert._id, 'active');
    assert.strictEqual(active, null);
  });

  it('S2-SEL-03 Toast Acknowledge removes the toast and keeps an acknowledged row in the popover without actions', async function () {
    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 2 });
    cleanupIds.add(fixture.alert._id);

    await loginAs(driver, SEED.admin);
    await H.waitToast(driver, fixture.patient.name);
    const toasts = await H.toastTexts(driver);
    assert.ok(toasts.some((t) => t.includes(fixture.patient.name) && t.includes('Acknowledge')));

    await H.clickToastAcknowledge(driver, fixture.patient.name);
    await H.waitToastGone(driver, fixture.patient.name);

    await H.openBell(driver);
    assert.strictEqual(await H.popoverHasRow(driver, fixture.patient.name), true, 'acknowledged alert stays in popover list');
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Dismiss'), false);
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Contacted'), false);

    const acked = await H.fetchAlertById(tokens, fixture.alert._id, 'acknowledged');
    assert.ok(acked, 'acknowledged alert should exist');
    assert.strictEqual(acked.status, 'acknowledged');
    assert.strictEqual(await H.fetchAlertById(tokens, fixture.alert._id, 'active'), null);
  });

  it('S2-SEL-04 Fresh zero_balance alert shows critical refill message and can be dismissed from the popover', async function () {
    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 1 });
    cleanupIds.add(fixture.alert._id);
    assert.strictEqual(fixture.type, 'zero_balance');

    await loginAs(driver, SEED.admin);
    await H.openBell(driver);
    const rows = await H.popoverRowTexts(driver);
    const row = rows.find((r) => r.includes(fixture.patient.name));
    assert.ok(row, 'zero_balance alert row should be displayed');
    assert.ok(row.includes('0 sessions') && row.includes('refill'), `unexpected row text: ${row}`);
    assert.strictEqual(await H.popoverHasAction(driver, fixture.patient.name, 'Dismiss'), true);
    assert.strictEqual(await H.toastHasText(driver, fixture.patient.name), true);

    await H.clickPopoverAction(driver, fixture.patient.name, 'Dismiss');
    await H.waitPopoverRowGone(driver, fixture.patient.name);
    const resolved = await H.fetchAlertById(tokens, fixture.alert._id, 'resolved');
    assert.ok(resolved);
    assert.strictEqual(resolved.resolutionAction, 'dismissed');
  });

  it('S2-SEL-05 Popover caps at 5 rows and bell badge caps at 9+ when more than 9 alerts are active', async function () {
    const fixtures = [];
    for (let i = 0; i < 10; i += 1) {
      const f = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
      fixtures.push(f);
      cleanupIds.add(f.alert._id);
    }
    const activeRes = await getAlerts(tokens.admin, '?status=active');
    assert.ok(activeRes.data.data.length > 9, 'fixture setup should yield more than 9 active alerts');

    await loginAs(driver, SEED.admin);
    await H.waitBellBadge(driver, '9+');
    await H.openBell(driver);
    const rows = await H.popoverRowTexts(driver);
    assert.strictEqual(rows.length, 5, 'popover must render at most 5 alert rows');
    assert.ok(rows.some((r) => r.includes(fixtures[9].patient.name)), 'newest fixture alert should be in top 5');
    assert.ok(!rows.some((r) => r.includes(fixtures[0].patient.name)), 'oldest fixture alert should be beyond top 5');
  });

  it('S2-SEL-06 Physio notifications are scoped to clinical alerts and hide fresh balance alerts', async function () {
    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
    cleanupIds.add(fixture.alert._id);

    const physioActiveRes = await getAlerts(tokens.physio, '?status=active');
    assert.strictEqual(physioActiveRes.status, 200);
    const physioActive = physioActiveRes.data.data;
    for (const alert of physioActive) assert.strictEqual(alert.type, 'clinical');
    const expectedBadge = physioActive.length > 9 ? '9+' : physioActive.length > 0 ? String(physioActive.length) : null;

    const login = await loginAs(driver, SEED.physio);
    assert.strictEqual(login.path, '/dashboard/physio');
    await H.waitBellBadge(driver, expectedBadge);
    await H.openBell(driver);
    const rows = await H.popoverRowTexts(driver);
    assert.ok(!rows.some((r) => r.includes(fixture.patient.name)), 'physio must not see the fresh low_balance alert');
    if (physioActive.length === 0) {
      const pop = await getText(driver, 'div.w-80');
      assert.ok(pop.includes('No notifications right now.'), 'empty state should be shown when no clinical alerts are active');
    } else {
      assert.strictEqual(rows.length, Math.min(5, physioActive.length));
      const joined = rows.join('\n');
      for (const alert of physioActive.slice(0, 5)) {
        assert.ok(joined.includes(alert.message), `clinical alert message should be visible: ${alert.message}`);
      }
    }
  });

  it('S2-SEL-07 Patient portal has no notification bell or popover', async function () {
    const login = await loginAs(driver, SEED.ahmed);
    assert.strictEqual(login.path, '/dashboard/portal');
    await waitVisible(driver, By.css('button[aria-label="User menu"]'));
    await waitFor(driver, async () => (await bodyText(driver)).toUpperCase().includes('REMAINING SESSIONS'), 'patient portal did not render balance card');
    assert.ok((await bodyText(driver)).includes('Ahmed Mohamed Ali'));
    const bells = await driver.findElements(By.css('button[aria-label="Notifications"]'));
    assert.strictEqual(bells.length, 0, 'patient must not get the notification bell');
    const pops = await driver.findElements(By.css('div.w-80'));
    assert.strictEqual(pops.length, 0);
  });

  it('S2-SEL-08 Receptionist catches up a newly created alert on page reload (no live socket push room)', async function () {
    const login = await loginAs(driver, SEED.receptionist);
    assert.strictEqual(login.path, '/dashboard/checkins');
    await waitFor(driver, async () => (await H.bellState(driver)).exists, 'receptionist bell did not render');

    const fixture = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
    cleanupIds.add(fixture.alert._id);

    await driver.navigate().refresh();
    await waitVisible(driver, By.xpath("//button[normalize-space()='Manual Search']"));

    const activeRes = await getAlerts(tokens.receptionist, '?status=active');
    assert.strictEqual(activeRes.status, 200);
    const count = activeRes.data.data.length;
    assert.ok(count > 0);
    const expectedBadge = count > 9 ? '9+' : String(count);
    await H.waitBellBadge(driver, expectedBadge);

    await H.openBell(driver);
    await waitFor(driver, async () => H.popoverHasRow(driver, fixture.patient.name), 'fixture alert did not appear after catch-up reload');
    assert.strictEqual(await H.toastHasText(driver, fixture.patient.name), true, 'catch-up alerts also mount as toasts after reload');
  });

  it('S2-SEL-09 Absence alert offers Contacted (not Dismiss) and resolves as contacted from the popover', async function () {
    const absence = await H.createAbsenceAlertFixture(tokens, { name: `S2 Absent ${H.tag()}` });
    await loginAs(driver, SEED.admin);
    await H.openBell(driver);

    if (absence.fresh && absence.alert) {
      cleanupIds.add(absence.alert._id);
      const name = absence.patient.name;
      assert.strictEqual(await H.popoverHasAction(driver, name, 'Contacted'), true);
      assert.strictEqual(await H.popoverHasAction(driver, name, 'Dismiss'), false);
      await H.clickPopoverAction(driver, name, 'Contacted');
      await H.waitPopoverRowGone(driver, name);
      const resolved = await H.fetchAlertById(tokens, absence.alert._id, 'resolved');
      assert.ok(resolved, 'absence alert should be resolved');
      assert.strictEqual(resolved.resolutionAction, 'contacted');
      assert.strictEqual(await H.fetchAlertById(tokens, absence.alert._id, 'active'), null);
    } else {
      const absRes = await getAlerts(tokens.admin, '?status=active&type=absence');
      assert.strictEqual(absRes.status, 200);
      const seedAbsence = absRes.data.data[0];
      assert.ok(seedAbsence, 'no active absence alert found for Contacted action check');
      await waitFor(driver, async () => H.popoverHasRow(driver, seedAbsence.message), 'absence alert row not shown');
      assert.strictEqual(await H.popoverHasAction(driver, seedAbsence.message, 'Contacted'), true);
      assert.strictEqual(await H.popoverHasAction(driver, seedAbsence.message, 'Dismiss'), false);
    }
  });

  it('S2-SEL-10 Catch-up on login loads only active alerts and excludes an alert resolved via API', async function () {
    const keep = await H.createBalanceAlertFixture(tokens, { balanceBefore: 3 });
    const drop = await H.createBalanceAlertFixture(tokens, { balanceBefore: 2 });
    cleanupIds.add(keep.alert._id);
    cleanupIds.add(drop.alert._id);
    await H.resolveAlertApi(tokens, drop.alert._id, 'dismissed');

    const activeRes = await getAlerts(tokens.admin, '?status=active');
    const active = activeRes.data.data;
    const expectedBadge = active.length > 9 ? '9+' : active.length > 0 ? String(active.length) : null;

    await loginAs(driver, SEED.admin);
    await H.waitBellBadge(driver, expectedBadge);
    await H.openBell(driver);
    assert.strictEqual(await H.popoverHasRow(driver, keep.patient.name), true);
    assert.strictEqual(await H.popoverHasRow(driver, drop.patient.name), false);
    assert.strictEqual(await H.toastHasText(driver, keep.patient.name), true);
    assert.strictEqual(await H.toastHasText(driver, drop.patient.name), false);
  });
});
