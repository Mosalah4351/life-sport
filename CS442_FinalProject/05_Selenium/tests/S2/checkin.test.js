/**
 * S2-M2 — Manual Check-In, Limits & Overrides (Selenium)
 * Cases: S2-SEL-11 … S2-SEL-20
 */
const {
  By, assert, SEED,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible,
  click, type, bodyText, pageHasText, addBalance, setPatientStatus, checkIn,
  addClinicalNote, addDoctorVisit, getAlerts, apiRequest,
} = require('../../helpers');
const H = require('./s2-helpers');

const waitForGuardElapsed = async (driver, attendanceTimestamp, extraMs = 5300) => {
  const target = new Date(attendanceTimestamp).getTime() + extraMs;
  await driver.wait(async () => Date.now() >= target, 12000, '5 second duplicate guard window did not elapse');
};

describe('S2-M2 Manual Check-In, Limits & Overrides — Selenium', function () {
  let driver;
  let currentId;
  let tokens;
  const patientIds = new Set();

  const newPatient = async (overrides = {}) => {
    const patient = await H.createPatientFixture(tokens, overrides);
    patientIds.add(patient.id);
    return patient;
  };

  const cleanupPatientAlerts = async () => {
    if (!patientIds.size) return;
    try {
      const res = await getAlerts(tokens.admin, '?status=active');
      if (res.status !== 200) return;
      for (const alert of res.data.data || []) {
        const pid = String(alert.patientId?._id || alert.patientId);
        if (!patientIds.has(pid)) continue;
        await apiRequest('PUT', `/alerts/${alert._id}/resolve`, {
          token: tokens.admin,
          body: { action: 'dismissed' },
        });
      }
    } catch (err) { /* best effort fixture cleanup */ }
  };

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
    await cleanupPatientAlerts();
    patientIds.clear();
  });

  after(async function () {
    await cleanupPatientAlerts();
  });

  it('S2-SEL-11 Manual search selects a fresh patient, checks in with confirmation card and decrements 3→2', async function () {
    const patient = await newPatient({
      selfPayPrice: 275, maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 3, tokens.admin, 'reset')).status, 200);

    await H.openCheckinPage(driver, SEED.receptionist);
    await H.manualSelectPatient(driver, patient.phone, patient.name);
    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), `confirmation text: ${card}`);
    assert.ok(/\b2\b/.test(card), `confirmation should show new balance 2: ${card}`);

    await H.clickNextCheckin(driver, patient.name);
    await pageHasText(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 2);
    assert.strictEqual(details.attendanceHistory.length, 1);
    assert.strictEqual(details.attendanceHistory[0].method, 'manual');
    assert.strictEqual(details.attendanceHistory[0].priceAtCheckIn, 275);
  });

  it('S2-SEL-12 Zero balance patient is blocked with Insufficient balance dialog and unknown search shows no results', async function () {
    const patient = await newPatient({ maxSessionsPerDay: 2 });
    await H.openCheckinPage(driver, SEED.receptionist);
    await H.selectManualTab(driver);

    const noMatch = `zzz-no-patient-${H.tag()}`;
    await H.manualSearch(driver, noMatch);
    await waitFor(driver, async () => {
      const text = await bodyText(driver);
      return text.includes('No results found') || text.includes('common.no_results');
    }, 'no-results message did not appear for unmatched search', 10000);

    await H.manualSearch(driver, patient.phone);
    const result = await H.waitManualResults(driver, patient.name);
    await H.safeClick(driver, result);

    const dialog = await H.waitBlockedDialog(driver);
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Check-in Blocked'), text);
    assert.ok(text.includes('Insufficient balance'), text);
    assert.ok(text.includes('Please top up sessions to continue.'), text);

    await H.closeOpenDialogWithButton(driver, 'Close');
    const cards = await driver.findElements(By.xpath(`//h3[normalize-space()=${H.xpathLiteral(patient.name)}]`));
    assert.strictEqual(cards.length, 0, 'blocked check-in must not show a confirmation card');

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 0);
    assert.strictEqual(details.attendanceHistory.length, 0);
  });

  it('S2-SEL-13 Tab toggle exposes QR patient ID input and QR check-in records method qr', async function () {
    const patient = await newPatient({
      selfPayPrice: 240, maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 3, tokens.admin, 'reset')).status, 200);

    await H.openCheckinPage(driver, SEED.receptionist);
    await waitVisible(driver, By.xpath("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"));
    await H.selectManualTab(driver);
    await waitVisible(driver, By.id('search-patient'));
    assert.strictEqual((await driver.findElements(By.xpath("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"))).length, 0);

    await H.checkInViaQrId(driver, patient.id);
    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 2);
    assert.strictEqual(details.attendanceHistory.length, 1);
    assert.strictEqual(details.attendanceHistory[0].method, 'qr');
    assert.strictEqual(details.attendanceHistory[0].priceAtCheckIn, 240);
  });

  it('S2-SEL-14 On-hold warning requires a reason: Cancel leaves balance intact, Confirm override succeeds and audits', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 3, tokens.admin, 'reset')).status, 200);
    assert.strictEqual((await setPatientStatus(patient.id, 'on_hold', tokens.admin)).status, 200);

    await H.openCheckinPage(driver, SEED.receptionist);
    await H.manualSelectPatient(driver, patient.phone, patient.name);
    let dialog = await H.waitOverrideDialog(driver);
    let text = (await dialog.getText()).trim();
    assert.ok(text.includes('Override Required'), text);
    assert.ok(text.includes('Warnings Detected'), text);
    assert.ok(text.includes('Patient is On Hold'), text);
    assert.ok(text.includes('This action will be logged for audit.'), text);

    const confirmBtn = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Confirm Check-in']"));
    assert.strictEqual(await confirmBtn.isEnabled(), false, 'Confirm must stay disabled without a reason');
    await click(driver, By.xpath("//dialog[@open]//button[normalize-space()='Cancel']"));
    await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'override dialog did not close on Cancel');

    const afterCancel = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(afterCancel.sessionBalance, 3);
    assert.strictEqual(afterCancel.attendanceHistory.length, 0);

    const reason = `S2 SEL-14 on-hold override ${H.tag()}`;
    await driver.navigate().refresh();
    await waitVisible(driver, By.xpath("//button[normalize-space()='Manual Search']"));
    await H.manualSelectPatient(driver, patient.phone, patient.name);
    dialog = await H.waitOverrideDialog(driver);
    text = (await dialog.getText()).trim();
    assert.ok(text.includes('Patient is On Hold'), text);
    const confirmAgain = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Confirm Check-in']"));
    assert.strictEqual(await confirmAgain.isEnabled(), false);
    await type(driver, By.css('dialog[open] textarea'), reason);
    await waitFor(driver, async () => confirmAgain.isEnabled(), 'Confirm did not enable after typing override reason');
    await confirmAgain.click();

    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 2);
    assert.strictEqual(details.attendanceHistory.length, 1);
    assert.strictEqual(details.attendanceHistory[0].overrideReason, reason);
    assert.strictEqual(details.attendanceHistory[0].method, 'manual');

    const logs = await H.auditLogs(tokens);
    const mine = logs.filter((l) => l.reason === `Override: ${reason}`);
    assert.strictEqual(mine.length, 1, 'expected one audit log for the override');
    assert.strictEqual(mine[0].actionType, 'MANUAL_CHECKIN');
    assert.strictEqual(mine[0].outcome, 'SUCCESS');
    assert.deepStrictEqual(mine[0].metadata.conditions, ['on_hold']);
    assert.strictEqual(mine[0].metadata.attendanceId, details.attendanceHistory[0]._id);
  });

  it('S2-SEL-15 Daily, weekly and monthly limit warnings all render and override audit records all conditions', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 1, maxSessionsPerWeek: 1, maxSessionsPerMonth: 1,
    });
    assert.strictEqual((await addBalance(patient.id, 4, tokens.admin, 'reset')).status, 200);
    const seeded = await checkIn(patient.id, 'manual', tokens.receptionist);
    assert.strictEqual(seeded.status, 200);
    assert.strictEqual(seeded.data.status, 'success');
    const seededAttendance = seeded.data.attendance;

    await H.openCheckinPage(driver, SEED.receptionist);
    await waitForGuardElapsed(driver, seededAttendance.timestamp);
    await H.manualSelectPatient(driver, patient.phone, patient.name);

    const dialog = await H.waitOverrideDialog(driver);
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Daily limit reached'), text);
    assert.ok(text.includes('Weekly limit reached'), text);
    assert.ok(text.includes('Monthly limit reached'), text);

    const reason = `S2 SEL-15 limits override ${H.tag()}`;
    await type(driver, By.css('dialog[open] textarea'), reason);
    const confirmBtn = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Confirm Check-in']"));
    await waitFor(driver, async () => confirmBtn.isEnabled(), 'Confirm did not enable');
    await confirmBtn.click();

    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 2, '4 -> 3 seeded -> 2 after override');
    assert.strictEqual(details.attendanceHistory.length, 2);
    const latest = details.attendanceHistory.find((a) => a._id !== seededAttendance._id);
    assert.ok(latest, 'override attendance should be recorded');
    assert.strictEqual(latest.overrideReason, reason);

    const logs = await H.auditLogs(tokens);
    const mine = logs.filter((l) => l.reason === `Override: ${reason}`);
    assert.strictEqual(mine.length, 1);
    const conditions = mine[0].metadata.conditions;
    assert.deepStrictEqual([...conditions].sort(), ['daily_limit', 'monthly_limit', 'weekly_limit']);
    assert.strictEqual(mine[0].metadata.attendanceId, latest._id);
  });

  it('S2-SEL-16 Duplicate check-in within 5 seconds returns success duplicate without decrement; after 5.2s it decrements', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 3, tokens.admin, 'reset')).status, 200);

    await H.openCheckinPage(driver, SEED.receptionist);
    await H.selectManualTab(driver);
    await H.manualSearch(driver, patient.phone);
    const primedResult = await H.waitManualResults(driver, patient.name);

    // Seed the first attendance now, with the UI result ready, so the UI click
    // lands inside the 5 second duplicate window even on a slow browser.
    const first = await checkIn(patient.id, 'manual', tokens.receptionist);
    assert.strictEqual(first.status, 200);
    assert.strictEqual(first.data.status, 'success');
    assert.strictEqual(first.data.patient.sessionBalance, 2);
    const firstAttendance = first.data.attendance;
    await H.safeClick(driver, primedResult);

    let card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    assert.ok(/\b2\b/.test(card), `duplicate confirmation should still show balance 2: ${card}`);
    await H.clickNextCheckin(driver, patient.name);

    let details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 2, 'duplicate check-in must not decrement balance');
    assert.strictEqual(details.attendanceHistory.length, 1, 'duplicate check-in must not add attendance');
    assert.strictEqual(details.attendanceHistory[0]._id, firstAttendance._id);

    await waitForGuardElapsed(driver, firstAttendance.timestamp);
    await H.manualSelectPatient(driver, patient.phone, patient.name);
    card = await H.waitConfirmation(driver, patient.name);
    assert.ok(/\b1\b/.test(card), `check-in after guard should show balance 1: ${card}`);
    await H.clickNextCheckin(driver, patient.name);

    details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 1);
    assert.strictEqual(details.attendanceHistory.length, 2);
    assert.notStrictEqual(details.attendanceHistory[0]._id, firstAttendance._id);
    assert.ok(details.attendanceHistory.some((a) => a._id === firstAttendance._id));
  });

  it('S2-SEL-17 Admin check-in opens Clinical Requirements modal with clinical note and proceeds to session', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 2, tokens.admin, 'reset')).status, 200);
    const noteBody = `S2 SEL-17 clinical note ${H.tag()}`;
    const note = await addClinicalNote(patient.id, { body: noteBody, severity: 'warning' }, tokens.admin);
    assert.strictEqual(note.status, 201, JSON.stringify(note.data));

    await H.openCheckinPage(driver, SEED.admin);
    await H.manualSelectPatient(driver, patient.phone, patient.name);

    const dialog = await H.waitClinicalDialog(driver);
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Clinical Notes'), text);
    assert.ok(text.includes(noteBody), text);
    assert.ok(text.includes('Ready to proceed to session'), text);
    const proceedBtn = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Proceed to Session']"));
    assert.strictEqual(await proceedBtn.isEnabled(), true, 'Proceed should be enabled without unread doctor notes');
    await proceedBtn.click();
    await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'clinical modal did not close');

    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 1);
    assert.strictEqual(details.attendanceHistory.length, 1);
  });

  it('S2-SEL-18 Unread doctor note blocks admin check-in until acknowledged, then Proceed and re-check-in succeed', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 2, tokens.admin, 'reset')).status, 200);
    const noteBody = `S2 SEL-18 doctor note ${H.tag()}`;
    const visit = await addDoctorVisit(patient.id, { body: noteBody, doctorType: 'Orthopedist' }, tokens.admin);
    assert.strictEqual(visit.status, 201, JSON.stringify(visit.data));

    await H.openCheckinPage(driver, SEED.admin);
    await H.manualSelectPatient(driver, patient.phone, patient.name);

    let dialog = await H.waitClinicalDialog(driver);
    let text = (await dialog.getText()).trim();
    assert.ok(text.includes(noteBody), text);
    assert.ok(text.includes('Action Required'), text);
    assert.ok(text.includes('Acknowledge all required notes to proceed'), text);
    let proceed = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Proceed to Session']"));
    assert.strictEqual(await proceed.isEnabled(), false, 'Proceed must be disabled while doctor note is unread');

    const blockedDetails = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(blockedDetails.sessionBalance, 2, 'blocked check-in must not decrement balance');
    assert.strictEqual(blockedDetails.attendanceHistory.length, 0);

    await click(driver, By.xpath("//dialog[@open]//button[normalize-space()='Acknowledge']"));
    await waitFor(driver, async () => {
      const t = (await dialog.getText()).trim();
      return t.includes('Acknowledged') && t.includes('Ready to proceed to session');
    }, 'doctor note was not acknowledged');
    proceed = await waitVisible(driver, By.xpath("//dialog[@open]//button[normalize-space()='Proceed to Session']"));
    assert.strictEqual(await proceed.isEnabled(), true);
    await proceed.click();
    await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'clinical modal did not close');

    await H.manualSelectPatient(driver, patient.phone, patient.name);
    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    // Quirk: clinical modal does not reopen until Next Check-in resets the session flag.
    assert.strictEqual((await driver.findElements(By.css('dialog[open]'))).length, 0, 'clinical modal stays closed until session reset');
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 1);
    assert.strictEqual(details.attendanceHistory.length, 1);
    const note = details.doctorVisitNotes.find((n) => n.body === noteBody);
    assert.ok(note, 'doctor note should exist');
    assert.strictEqual(note.acknowledged, true, 'doctor note should be acknowledged on the server');
  });

  it('S2-SEL-19 Invalid and unknown patient IDs entered in QR ID field show Error modal and Retry resets the page', async function () {
    await H.openCheckinPage(driver, SEED.receptionist);

    await H.checkInViaQrId(driver, 'not-an-objectid');
    let dialog = await waitVisible(driver, By.css('dialog[open]'));
    await waitFor(driver, async () => {
      const t = (await dialog.getText()).trim();
      return t.includes('Error') && t.includes('Cast to ObjectId failed');
    }, 'malformed ID error modal did not appear');
    await click(driver, By.xpath("//dialog[@open]//button[normalize-space()='Retry']"));
    await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'error modal did not close on Retry');

    await H.checkInViaQrId(driver, '000000000000000000000000');
    dialog = await waitVisible(driver, By.css('dialog[open]'));
    await waitFor(driver, async () => {
      const t = (await dialog.getText()).trim();
      return t.includes('Error') && t.includes('Patient not found');
    }, 'unknown patient error modal did not appear');
    await click(driver, By.xpath("//dialog[@open]//button[normalize-space()='Retry']"));
    await waitFor(driver, async () => (await driver.findElements(By.css('dialog[open]'))).length === 0, 'error modal did not close on Retry');
    await waitVisible(driver, By.xpath("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"));
  });

  it('S2-SEL-20 Check-in below the daily limit after guard window succeeds without warning dialog', async function () {
    const patient = await newPatient({
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10,
    });
    assert.strictEqual((await addBalance(patient.id, 3, tokens.admin, 'reset')).status, 200);
    const seeded = await checkIn(patient.id, 'manual', tokens.receptionist);
    assert.strictEqual(seeded.status, 200);
    assert.strictEqual(seeded.data.status, 'success');
    assert.strictEqual(seeded.data.patient.sessionBalance, 2);

    await H.openCheckinPage(driver, SEED.receptionist);
    await waitForGuardElapsed(driver, seeded.data.attendance.timestamp);
    await H.manualSelectPatient(driver, patient.phone, patient.name);

    const card = await H.waitConfirmation(driver, patient.name);
    assert.ok(card.includes('Checked in successfully'), card);
    assert.ok(/\b1\b/.test(card), `second session should show balance 1: ${card}`);
    assert.strictEqual((await driver.findElements(By.css('dialog[open]'))).length, 0, 'no warning or block dialog expected below limit');
    await H.clickNextCheckin(driver, patient.name);

    const details = await H.patientDetails(tokens, patient.id);
    assert.strictEqual(details.sessionBalance, 1);
    assert.strictEqual(details.attendanceHistory.length, 2);
    const newest = details.attendanceHistory[0];
    assert.strictEqual(newest.overrideReason, null);
    assert.strictEqual(newest.method, 'manual');
  });
});
