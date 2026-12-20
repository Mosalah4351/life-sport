/**
 * S4-M2 — Doctor Visit Notes & Acknowledgment Gate (Content Management)
 * Cases: S4-SEL-11 … S4-SEL-20
 *
 * UI scope: doctor visit card on /dashboard/patients/:id and the manual check-in flow
 * with the Clinical Requirements modal on /dashboard/checkins.
 */
const h = require('../../helpers');
const s4 = require('./s4-helpers');

const {
  SEED, By, assert,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, waitGone, click, type, getText,
} = h;

describe('S4-M2 Doctor Visit Notes & Acknowledgment Gate — Selenium', function () {
  let driver;
  let currentId;
  let admin;
  let receptionist;

  before(async function () {
    admin = await h.apiLogin(SEED.admin, { xff: s4.s4Xff() });
    receptionist = await h.apiLogin(SEED.receptionist, { xff: s4.s4Xff() });
  });

  beforeEach(async function () {
    currentId = testIdFromTitle(this.currentTest.title);
    driver = await createDriver(currentId, { xff: s4.s4Xff() });
  });

  afterEach(async function () {
    await takeScreenshot(driver, currentId);
    if (driver) await driver.quit();
  });

  it('S4-SEL-11 Admin adds a full doctor visit note via UI; card shows Unread badge, details and Instructions, API forces unacknowledged', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);
    assert.ok((await getText(driver, s4.doctor.card)).includes('No notes for this session'));

    await click(driver, s4.doctor.toggle('Add Doctor Visit'));
    await waitVisible(driver, s4.doctor.form);
    assert.strictEqual(await getText(driver, s4.doctor.toggle('Cancel')), 'Cancel');

    const dateInput = await waitVisible(driver, s4.doctor.dateInput);
    assert.strictEqual(await dateInput.isEnabled(), false);
    const today = await driver.executeScript('return new Date().toLocaleDateString()');
    assert.strictEqual(await s4.propValue(driver, s4.doctor.dateInput), today);

    const visit = {
      doctorType: 'Orthopedic',
      body: 'Patient shows improved range of motion',
      instructions: 'Continue current stretching plan',
    };
    await type(driver, s4.doctor.typeInput, visit.doctorType);
    await type(driver, s4.doctor.textarea, visit.body);
    await type(driver, s4.doctor.instructionsInput, visit.instructions);

    const before = await s4.countResources(driver, s4.isDoctorVisitPost);
    await click(driver, s4.doctor.save);
    const entry = await s4.waitNewResource(driver, s4.isDoctorVisitPost, before, 'POST doctor visit');
    assert.strictEqual(entry.responseStatus, 201);

    await waitGone(driver, s4.doctor.form);
    await s4.waitCount(driver, s4.doctor.cards, 1, 'doctor visit card did not appear');
    const cardText = await getText(driver, s4.doctor.cardAt(1));
    assert.ok(cardText.toUpperCase().includes('ORTHOPEDIC'));
    assert.ok(cardText.includes('Unread'));
    assert.ok(cardText.includes(visit.body));
    assert.ok(cardText.includes(`Instructions: ${visit.instructions}`));
    assert.strictEqual(await getText(driver, s4.doctor.cardBadge(1)), 'Unread');

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes.length, 1);
    assert.strictEqual(sess.doctorVisitNotes[0].doctorType, visit.doctorType);
    assert.strictEqual(sess.doctorVisitNotes[0].body, visit.body);
    assert.strictEqual(sess.doctorVisitNotes[0].instructions, visit.instructions);
    assert.strictEqual(sess.doctorVisitNotes[0].acknowledged, false);
  });

  it('S4-SEL-12 Empty doctor type or empty notes body is blocked silently client-side without requests', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.doctor.toggle('Add Doctor Visit'));
    await waitVisible(driver, s4.doctor.form);
    const before = await s4.countResources(driver, s4.isDoctorVisitPost);

    // Body only, doctor type missing.
    await type(driver, s4.doctor.textarea, 'Note body without doctor type');
    await click(driver, s4.doctor.save);
    await s4.nextPaint(driver);
    assert.strictEqual(await s4.countResources(driver, s4.isDoctorVisitPost), before);
    await waitVisible(driver, s4.doctor.form);
    assert.strictEqual(await s4.countOf(driver, s4.doctor.cards), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath(`${s4.CARD.doctor}//*[@role='alert']`)), 0);

    // Doctor type only, body cleared.
    await type(driver, s4.doctor.typeInput, 'Orthopedic');
    await type(driver, s4.doctor.textarea, '');
    await click(driver, s4.doctor.save);
    await s4.nextPaint(driver);
    assert.strictEqual(await s4.countResources(driver, s4.isDoctorVisitPost), before);
    await waitVisible(driver, s4.doctor.form);
    assert.strictEqual(await s4.countOf(driver, s4.doctor.cards), 0);

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes.length, 0);
  });

  it('S4-SEL-13 Doctor visit form Cancel works and a minimal note without instructions renders without an Instructions line', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.doctor.toggle('Add Doctor Visit'));
    await waitVisible(driver, s4.doctor.form);
    assert.strictEqual(await s4.propValue(driver, s4.doctor.typeInput), '');
    assert.strictEqual(await s4.propValue(driver, s4.doctor.textarea), '');
    await click(driver, s4.doctor.toggle('Cancel'));
    await waitGone(driver, s4.doctor.form);
    await waitVisible(driver, s4.doctor.toggle('Add Doctor Visit'));

    await click(driver, s4.doctor.toggle('Add Doctor Visit'));
    await waitVisible(driver, s4.doctor.form);
    await type(driver, s4.doctor.typeInput, 'General Practitioner');
    await type(driver, s4.doctor.textarea, 'Minimal visit body');
    const before = await s4.countResources(driver, s4.isDoctorVisitPost);
    await click(driver, s4.doctor.save);
    const entry = await s4.waitNewResource(driver, s4.isDoctorVisitPost, before, 'POST minimal doctor visit');
    assert.strictEqual(entry.responseStatus, 201);

    await waitGone(driver, s4.doctor.form);
    await s4.waitCount(driver, s4.doctor.cards, 1, 'minimal doctor visit card did not appear');
    const cardText = await getText(driver, s4.doctor.cardAt(1));
    assert.ok(cardText.toUpperCase().includes('GENERAL PRACTITIONER'));
    assert.ok(cardText.includes('Unread'));
    assert.ok(cardText.includes('Minimal visit body'));
    assert.ok(!cardText.includes('Instructions:'));
    assert.strictEqual(await getText(driver, s4.doctor.cardBadge(1)), 'Unread');

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes.length, 1);
    // UI always submits the instructions field, so an untouched field is stored as '' (API-only omission defaults to null).
    assert.strictEqual(sess.doctorVisitNotes[0].instructions, '');
    assert.strictEqual(sess.doctorVisitNotes[0].acknowledged, false);
  });

  it('S4-SEL-14 Unread doctor note opens blocking Clinical Requirements modal; Acknowledge enables Proceed which only closes the dialog', async function () {
    const p = await s4.makePatient(admin.token, 3);
    await s4.apiAddDoctorVisit(admin.token, p.id, {
      body: 'Unread gate note body',
      doctorType: 'Orthopedic',
      instructions: 'Gate instruction',
    });
    await s4.openCheckinPage(driver, admin);

    const beforeCheckin = await s4.countResources(driver, s4.isCheckinPost);
    await s4.selectManualPatient(driver, p);
    const ciEntry = await s4.waitNewResource(driver, s4.isCheckinPost, beforeCheckin, 'blocked check-in POST');
    assert.strictEqual(ciEntry.responseStatus, 200);

    const dialog = await s4.waitDialogWithText(driver, 'Clinical Requirements');
    const initialText = (await dialog.getText()).trim();
    assert.ok(initialText.includes('Action Required'));
    assert.ok(initialText.includes('Unread gate note body'));
    assert.ok(initialText.includes('Orthopedic'));
    assert.ok(initialText.includes('Acknowledge all required notes to proceed'));
    assert.ok(!initialText.includes('Ready to proceed to session'));

    let proceed = await waitVisible(driver, s4.dialogButton('Proceed to Session'));
    assert.strictEqual(await proceed.isEnabled(), false);

    await click(driver, s4.dialogButton('Acknowledge'));
    await waitFor(driver, async () => {
      const texts = await s4.openDialogTexts(driver);
      return texts.some((t) => t.includes('Acknowledged') && t.includes('Ready to proceed to session'));
    }, 'dialog did not switch to acknowledged/ready state');
    proceed = await waitVisible(driver, s4.dialogButton('Proceed to Session'));
    await driver.wait(h.until.elementIsEnabled(proceed), 5000, 'Proceed button stayed disabled after acknowledge');

    const gate = await s4.apiGate(admin.token, p.id);
    assert.deepStrictEqual(gate, { canProceed: true, blockingReason: null });
    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes[0].acknowledged, true);

    const checkinsBeforeProceed = await s4.countResources(driver, s4.isCheckinPost);
    await click(driver, s4.dialogButton('Proceed to Session'));
    await s4.waitNoOpenDialog(driver);
    await s4.nextPaint(driver);
    assert.strictEqual(
      await s4.countResources(driver, s4.isCheckinPost),
      checkinsBeforeProceed,
      'Proceed must not issue another check-in request'
    );

    // Quirk: Proceed only closes the modal; patient is not checked in and balance is unchanged.
    const pat = await s4.apiGetPatient(admin.token, p.id);
    assert.strictEqual(pat.sessionBalance, 3);
    assert.ok(!(await h.bodyText(driver)).includes('Checked in successfully'));
  });

  it('S4-SEL-15 Reselecting the same patient after acknowledgment completes check-in and View Profile navigates to the profile', async function () {
    const p = await s4.makePatient(admin.token, 3);
    await s4.apiAddDoctorVisit(admin.token, p.id, { body: 'Ack then check in UI', doctorType: 'Ortho' });
    await s4.openCheckinPage(driver, admin);

    await s4.selectManualPatient(driver, p);
    await s4.waitDialogWithText(driver, 'Clinical Requirements');
    await click(driver, s4.dialogButton('Acknowledge'));
    await waitFor(
      driver,
      async () => (await s4.openDialogTexts(driver)).some((t) => t.includes('Ready to proceed to session')),
      'dialog did not become ready'
    );
    const proceed = await waitVisible(driver, s4.dialogButton('Proceed to Session'));
    await driver.wait(h.until.elementIsEnabled(proceed), 5000, 'Proceed stayed disabled');
    await click(driver, s4.dialogButton('Proceed to Session'));
    await s4.waitNoOpenDialog(driver);

    const before = await s4.countResources(driver, s4.isCheckinPost);
    await s4.selectManualPatient(driver, p);
    const entry = await s4.waitNewResource(driver, s4.isCheckinPost, before, 'successful check-in POST');
    assert.strictEqual(entry.responseStatus, 200);
    await s4.waitConfirmationCard(driver, p.name);

    const cardText = await s4.confirmationCardText(driver);
    assert.ok(cardText.includes('Checked in successfully'));
    assert.ok(cardText.includes('View Profile'));
    assert.ok(cardText.includes('Next Check-in'));
    assert.strictEqual(await s4.confirmationBalance(driver), '2');
    assert.strictEqual(await s4.countOf(driver, By.css('dialog[open]')), 0, 'modal should not reopen after already opened this session');

    const pat = await s4.apiGetPatient(admin.token, p.id);
    assert.strictEqual(pat.sessionBalance, 2);

    await s4.clickConfirmationButton(driver, 'View Profile');
    await waitFor(driver, async () => (await h.currentPath(driver)) === `/dashboard/patients/${p.id}`, 'View Profile did not navigate');
    await waitVisible(driver, By.css('h1'));
    assert.strictEqual(await getText(driver, By.css('h1')), p.name);
  });

  it('S4-SEL-16 Next Check-in resets state and a second patient with an unread note gets the blocking modal again', async function () {
    const a = await s4.makePatient(admin.token, 3);
    const b = await s4.makePatient(admin.token, 3);
    await s4.apiAddDoctorVisit(admin.token, a.id, { body: 'Unread note for patient A', doctorType: 'Ortho' });
    await s4.apiAddDoctorVisit(admin.token, b.id, { body: 'Unread note for patient B', doctorType: 'Neuro' });
    await s4.openCheckinPage(driver, admin);

    await s4.selectManualPatient(driver, a);
    await s4.waitDialogWithText(driver, 'Clinical Requirements');
    await click(driver, s4.dialogButton('Acknowledge'));
    await waitFor(
      driver,
      async () => (await s4.openDialogTexts(driver)).some((t) => t.includes('Ready to proceed to session')),
      'patient A modal not ready'
    );
    const proceed = await waitVisible(driver, s4.dialogButton('Proceed to Session'));
    await driver.wait(h.until.elementIsEnabled(proceed), 5000, 'Proceed stayed disabled');
    await click(driver, s4.dialogButton('Proceed to Session'));
    await s4.waitNoOpenDialog(driver);

    await s4.selectManualPatient(driver, a);
    await s4.waitConfirmationCard(driver, a.name);
    await s4.clickConfirmationButton(driver, 'Next Check-in');
    await s4.waitNoConfirmationCard(driver);
    await waitVisible(driver, s4.MANUAL_INPUT);
    assert.strictEqual(await s4.countOf(driver, By.css('dialog[open]')), 0);

    await s4.selectManualPatient(driver, b);
    const dialog = await s4.waitDialogWithText(driver, 'Clinical Requirements');
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Unread note for patient B'));
    assert.ok(text.includes('Action Required'));
    assert.ok(!text.includes('Unread note for patient A'));
    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CONFIRM_CARD)), 0);

    const patB = await s4.apiGetPatient(admin.token, b.id);
    assert.strictEqual(patB.sessionBalance, 3);
    const patA = await s4.apiGetPatient(admin.token, a.id);
    assert.strictEqual(patA.sessionBalance, 2);
  });

  it('S4-SEL-17 Defect: receptionist check-in with an unread doctor note is silently blocked with no dialog, card or balance change', async function () {
    const p = await s4.makePatient(admin.token, 3);
    await s4.apiAddDoctorVisit(admin.token, p.id, { body: 'Receptionist unread note', doctorType: 'Ortho' });
    await s4.openCheckinPage(driver, receptionist);

    const before = await s4.countResources(driver, s4.isCheckinPost);
    await s4.selectManualPatient(driver, p);
    const entry = await s4.waitNewResource(driver, s4.isCheckinPost, before, 'receptionist check-in POST');
    assert.strictEqual(entry.responseStatus, 200);
    await s4.nextPaint(driver);

    assert.strictEqual(await s4.countOf(driver, By.css('dialog[open]')), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CONFIRM_CARD)), 0);
    const text = await h.bodyText(driver);
    assert.ok(!text.includes('Clinical Requirements'));
    assert.ok(!text.includes('Action Required'));
    assert.ok(!text.includes('Checked in successfully'));
    assert.ok(!text.includes('Check-in Blocked'));
    assert.ok(!text.includes('Unread doctor notes require acknowledgment'));
    await waitVisible(driver, s4.MANUAL_INPUT);

    const pat = await s4.apiGetPatient(admin.token, p.id);
    assert.strictEqual(pat.sessionBalance, 3);
    const gate = await s4.apiGate(admin.token, p.id);
    assert.deepStrictEqual(gate, { canProceed: false, blockingReason: 'UNREAD_DOCTOR_NOTES' });
    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes[0].acknowledged, false);
  });

  it('S4-SEL-18 Zero balance takes precedence over unread note and shows Check-in Blocked dialog with Close', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.apiAddDoctorVisit(admin.token, p.id, { body: 'Unread note with zero balance', doctorType: 'Ortho' });
    await s4.openCheckinPage(driver, admin);

    const before = await s4.countResources(driver, s4.isCheckinPost);
    await s4.selectManualPatient(driver, p);
    const entry = await s4.waitNewResource(driver, s4.isCheckinPost, before, 'zero balance check-in POST');
    assert.strictEqual(entry.responseStatus, 200);

    const dialog = await s4.waitDialogWithText(driver, 'Check-in Blocked');
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Insufficient balance'));
    assert.ok(text.includes('Please top up sessions to continue.'));
    assert.ok(!text.includes('Clinical Requirements'));
    assert.ok(!text.includes('Unread doctor notes require acknowledgment'));
    assert.strictEqual(await s4.countOf(driver, By.css('dialog[open]')), 1);

    await click(driver, s4.dialogButton('Close'));
    await s4.waitNoOpenDialog(driver);
    const pat = await s4.apiGetPatient(admin.token, p.id);
    assert.strictEqual(pat.sessionBalance, 0);
    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.doctorVisitNotes[0].acknowledged, false);
  });

  it('S4-SEL-19 Successful check-in with acknowledged note, clinical note and treatment opens informational modal without Action Required', async function () {
    const p = await s4.makePatient(admin.token, 3);
    await s4.apiAddNote(admin.token, p.id, 'Clinical note body for modal', 'warning');
    const note = await s4.apiAddDoctorVisit(admin.token, p.id, { body: 'Acked doctor note body', doctorType: 'Neuro' });
    await s4.apiAckDoctorNote(admin.token, p.id, note._id, {});
    await s4.apiSetTreatment(admin.token, p.id, [{ modality: 'MAGN', durationMinutes: 20, isActive: true }]);
    await s4.openCheckinPage(driver, admin);

    const before = await s4.countResources(driver, s4.isCheckinPost);
    await s4.selectManualPatient(driver, p);
    const entry = await s4.waitNewResource(driver, s4.isCheckinPost, before, 'successful check-in POST');
    assert.strictEqual(entry.responseStatus, 200);
    await s4.waitConfirmationCard(driver, p.name);

    const dialog = await s4.waitDialogWithText(driver, 'Clinical Requirements');
    const text = (await dialog.getText()).trim();
    assert.ok(text.includes('Doctor Notes'));
    assert.ok(text.includes('Acked doctor note body'));
    assert.ok(text.includes('Neuro'));
    assert.ok(text.includes('Acknowledged'));
    assert.ok(text.includes('Clinical Notes'));
    assert.ok(text.includes('Clinical note body for modal'));
    assert.ok(text.includes('Treatment Program'));
    assert.ok(text.includes('MAGN'));
    assert.ok(text.includes('20 min'));
    assert.ok(text.includes('Ready to proceed to session'));
    assert.ok(!text.includes('Action Required'));
    assert.ok(!text.includes('Acknowledge all required notes to proceed'));

    const proceed = await waitVisible(driver, s4.dialogButton('Proceed to Session'));
    await driver.wait(h.until.elementIsEnabled(proceed), 5000, 'Proceed should be enabled');
    assert.strictEqual(await proceed.isEnabled(), true);

    await click(driver, s4.dialogButton('Proceed to Session'));
    await s4.waitNoOpenDialog(driver);
    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CONFIRM_CARD)), 1);
    assert.strictEqual(await s4.confirmationBalance(driver), '2');
    const pat = await s4.apiGetPatient(admin.token, p.id);
    assert.strictEqual(pat.sessionBalance, 2);
  });

  it('S4-SEL-20 Quirk: manual search no-match shows raw common.no_results key; clean patient checks in without any clinical modal', async function () {
    const p = await s4.makePatient(admin.token, 3);
    await s4.openCheckinPage(driver, admin);

    await type(driver, s4.MANUAL_INPUT, 'zzzz-no-such-patient-424242');
    await h.pageHasText(driver, 'common.no_results');
    await waitGone(driver, s4.RESULT_BUTTONS);
    assert.ok((await h.bodyText(driver)).includes('common.no_results'));

    const before = await s4.countResources(driver, s4.isCheckinPost);
    const sessionBefore = await s4.countResources(driver, s4.isSessionGet);
    await s4.selectManualPatient(driver, p);
    const entry = await s4.waitNewResource(driver, s4.isCheckinPost, before, 'clean check-in POST');
    assert.strictEqual(entry.responseStatus, 200);
    await s4.waitConfirmationCard(driver, p.name);
    const sessionEntry = await s4.waitNewResource(driver, s4.isSessionGet, sessionBefore, 'clinical session GET after check-in');
    assert.strictEqual(sessionEntry.responseStatus, 200);
    await s4.nextPaint(driver);

    assert.strictEqual(await s4.countOf(driver, By.css('dialog[open]')), 0);
    const text = await h.bodyText(driver);
    assert.ok(!text.includes('Clinical Requirements'));
    assert.ok(!text.includes('Session Clinical Summary'));
    assert.strictEqual(await s4.confirmationBalance(driver), '2');

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.clinicalNotes.length, 0);
    assert.strictEqual(sess.doctorVisitNotes.length, 0);
    assert.strictEqual(sess.treatmentProgram.length, 0);
  });
});
