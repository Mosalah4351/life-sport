/**
 * S4-M1 — Clinical Notes Management (Content Management)
 * Cases: S4-SEL-01 … S4-SEL-10
 *
 * UI scope: /dashboard/patients/:id white clinical cards (Clinical Notes, Doctor Visit Notes,
 * Treatment Program). All waits are condition-based (no arbitrary sleeps).
 */
const h = require('../../helpers');
const s4 = require('./s4-helpers');

const {
  SEED, By, assert,
  createDriver, testIdFromTitle, takeScreenshot, waitFor, waitVisible, waitGone, click, type, getText,
} = h;

describe('S4-M1 Clinical Notes Management — Selenium', function () {
  let driver;
  let currentId;
  let admin;
  let physio;
  let receptionist;

  before(async function () {
    admin = await h.apiLogin(SEED.admin, { xff: s4.s4Xff() });
    physio = await h.apiLogin(SEED.physio, { xff: s4.s4Xff() });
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

  it('S4-SEL-01 Admin patient profile shows Clinical Notes empty state and Add/Cancel form toggle', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    assert.strictEqual(await getText(driver, By.xpath(`${s4.CARD.notes}//h2`)), 'Clinical Notes');
    assert.strictEqual(await s4.countOf(driver, s4.notes.cards), 0);
    assert.ok((await getText(driver, s4.notes.card)).includes('No notes for this session'));

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    assert.strictEqual(await getText(driver, s4.notes.toggle('Cancel')), 'Cancel');
    assert.strictEqual(await s4.propValue(driver, s4.notes.textarea), '');
    assert.strictEqual(await s4.propValue(driver, s4.notes.select), 'info');

    await click(driver, s4.notes.toggle('Cancel'));
    await waitGone(driver, s4.notes.form);
    await waitVisible(driver, s4.notes.toggle('Add Clinical Note'));
    assert.strictEqual(await s4.countOf(driver, s4.notes.cards), 0);
  });

  it('S4-SEL-02 Physio adds a default-severity clinical note and it renders with an Information badge', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, physio, p.id);
    const body = 'Patient reports mild lower back stiffness';

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    assert.strictEqual(await s4.propValue(driver, s4.notes.select), 'info');
    await type(driver, s4.notes.textarea, body);
    await click(driver, s4.notes.save);

    await waitGone(driver, s4.notes.form);
    await s4.waitCount(driver, s4.notes.cards, 1, 'note card did not appear');
    assert.strictEqual(await getText(driver, s4.notes.cardBadge(1)), 'Information');
    assert.strictEqual(await getText(driver, s4.notes.cardBody(1)), body);

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.clinicalNotes.length, 1);
    assert.strictEqual(sess.clinicalNotes[0].body, body);
    assert.strictEqual(sess.clinicalNotes[0].severity, 'info');
    assert.strictEqual(sess.clinicalNotes[0].isActive, true);
  });

  it('S4-SEL-03 Admin adds warning and critical notes and both render with their severity badges', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    await s4.selectByValue(driver, s4.notes.select, 'warning');
    await type(driver, s4.notes.textarea, 'Avoid heavy lifting this week');
    await click(driver, s4.notes.save);
    await waitGone(driver, s4.notes.form);
    await s4.waitCount(driver, s4.notes.cards, 1, 'warning note card did not appear');

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    await s4.selectByValue(driver, s4.notes.select, 'critical');
    await type(driver, s4.notes.textarea, 'Stop immediately if dizziness occurs');
    await click(driver, s4.notes.save);
    await waitGone(driver, s4.notes.form);
    await s4.waitCount(driver, s4.notes.cards, 2, 'critical note card did not appear');

    assert.strictEqual(await getText(driver, s4.notes.cardBadge(1)), 'Warning');
    assert.ok((await getText(driver, s4.notes.cardAt(1))).includes('Avoid heavy lifting this week'));
    assert.strictEqual(await getText(driver, s4.notes.cardBadge(2)), 'Critical');
    assert.ok((await getText(driver, s4.notes.cardAt(2))).includes('Stop immediately if dizziness occurs'));

    const sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(sess.clinicalNotes.map((n) => `${n.severity}:${n.body}`), [
      'critical:Stop immediately if dizziness occurs',
      'warning:Avoid heavy lifting this week',
    ]);
  });

  it('S4-SEL-04 Empty clinical note body is blocked silently client-side with no request and no error', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    const before = await s4.countResources(driver, s4.isNotesPost);
    await click(driver, s4.notes.save);
    await s4.nextPaint(driver);

    assert.strictEqual(await s4.countResources(driver, s4.isNotesPost), before);
    await waitVisible(driver, s4.notes.form);
    assert.strictEqual(await s4.countOf(driver, s4.notes.cards), 0);
    assert.ok((await getText(driver, s4.notes.card)).includes('No notes for this session'));
    assert.strictEqual(await s4.countOf(driver, By.xpath(`${s4.CARD.notes}//*[@role='alert']`)), 0);
    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.clinicalNotes.length, 0);
  });

  it('S4-SEL-05 Quirk: whitespace-only clinical note body is accepted and saved as spaces', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    await type(driver, s4.notes.textarea, '   ');
    const before = await s4.countResources(driver, s4.isNotesPost);
    await click(driver, s4.notes.save);
    const entry = await s4.waitNewResource(driver, s4.isNotesPost, before, 'POST clinical note');
    assert.strictEqual(entry.responseStatus, 201);

    await waitGone(driver, s4.notes.form);
    await s4.waitCount(driver, s4.notes.cards, 1, 'whitespace note card did not appear');
    assert.strictEqual(await getText(driver, s4.notes.cardBadge(1)), 'Information');

    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.clinicalNotes.length, 1);
    assert.strictEqual(sess.clinicalNotes[0].body, '   ');
    assert.strictEqual(sess.clinicalNotes[0].severity, 'info');
  });

  it('S4-SEL-06 Quirk: Cancel retains clinical note draft body and severity when the form is reopened', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    await s4.selectByValue(driver, s4.notes.select, 'critical');
    await type(driver, s4.notes.textarea, 'Draft that should persist');
    await click(driver, s4.notes.toggle('Cancel'));
    await waitGone(driver, s4.notes.form);

    await click(driver, s4.notes.toggle('Add Clinical Note'));
    await waitVisible(driver, s4.notes.form);
    assert.strictEqual(await s4.propValue(driver, s4.notes.textarea), 'Draft that should persist');
    assert.strictEqual(await s4.propValue(driver, s4.notes.select), 'critical');
    const sess = await s4.apiSession(admin.token, p.id);
    assert.strictEqual(sess.clinicalNotes.length, 0);
  });

  it('S4-SEL-07 Deactivated clinical notes are hidden in the UI while active notes remain visible', async function () {
    const p = await s4.makePatient(admin.token, 0);
    const hidden = await s4.apiAddNote(admin.token, p.id, 'Deactivated note hidden from UI', 'info');
    await s4.apiAddNote(admin.token, p.id, 'Active warning note stays visible', 'warning');
    await s4.apiDeactivateNote(admin.token, p.id, hidden._id);

    await s4.openClinicalPatient(driver, admin, p.id);
    await s4.waitCount(driver, s4.notes.cards, 1, 'only the active note should render');
    const cardText = await getText(driver, s4.notes.cardAt(1));
    assert.ok(cardText.includes('Active warning note stays visible'));
    assert.ok(!cardText.includes('Deactivated note hidden from UI'));
    assert.strictEqual(await getText(driver, s4.notes.cardBadge(1)), 'Warning');

    const sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(sess.clinicalNotes.map((n) => n.body), ['Active warning note stays visible']);
  });

  it('S4-SEL-08 Receptionist patient profile hides Clinical Notes, Doctor Visit Notes and Treatment Program cards', async function () {
    const p = await s4.makePatient(admin.token, 2);
    await s4.openPatientProfile(driver, receptionist, p.id);
    await waitFor(driver, async () => (await getText(driver, By.css('h1'))) === p.name, 'patient header did not load');

    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CARD.notes)), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CARD.doctor)), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath(s4.CARD.treatment)), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath("//button[normalize-space()='Add Clinical Note']")), 0);
    assert.strictEqual(await s4.countOf(driver, By.xpath("//button[normalize-space()='Add Doctor Visit']")), 0);
  });

  it('S4-SEL-09 Admin adds two treatment modalities via UI and view mode lists them with durations', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.openClinicalPatient(driver, admin, p.id);

    assert.ok((await getText(driver, s4.treatment.card)).includes('No active treatment program'));
    await click(driver, s4.treatment.toggle('Edit'));
    await waitVisible(driver, s4.treatment.addRow);

    await click(driver, s4.treatment.addRow);
    await waitVisible(driver, s4.treatment.modalityInput(1));
    await type(driver, s4.treatment.modalityInput(1), 'MAGN');
    await type(driver, s4.treatment.durationInput(1), '20');

    await click(driver, s4.treatment.addRow);
    await waitVisible(driver, s4.treatment.modalityInput(2));
    await type(driver, s4.treatment.modalityInput(2), 'TENS');
    assert.strictEqual(String(await s4.propValue(driver, s4.treatment.durationInput(2))), '15');

    const before = await s4.countResources(driver, s4.isTreatmentPut);
    await click(driver, s4.treatment.toggle('Save'));
    const entry = await s4.waitNewResource(driver, s4.isTreatmentPut, before, 'PUT treatment program');
    assert.strictEqual(entry.responseStatus, 200);

    await waitVisible(driver, s4.treatment.toggle('Edit'));
    await waitGone(driver, s4.treatment.addRow);
    const rows = await driver.findElements(s4.treatment.rows);
    assert.strictEqual(rows.length, 2);
    const rowTexts = [];
    for (const row of rows) rowTexts.push((await row.getText()).trim());
    assert.ok(rowTexts[0].includes('MAGN') && rowTexts[0].includes('20 min'));
    assert.ok(rowTexts[1].includes('TENS') && rowTexts[1].includes('15 min'));

    const sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(
      sess.treatmentProgram.map((r) => `${r.modality}:${r.durationMinutes}:${r.isActive}`),
      ['MAGN:20:true', 'TENS:15:true']
    );
  });

  it('S4-SEL-10 Invalid treatment modality or zero duration is rejected silently; a valid edit then saves', async function () {
    const p = await s4.makePatient(admin.token, 0);
    await s4.apiSetTreatment(admin.token, p.id, [{ modality: 'MAGN', durationMinutes: 20, isActive: true }]);
    await s4.openClinicalPatient(driver, admin, p.id);
    await waitFor(driver, async () => (await getText(driver, s4.treatment.card)).includes('20 min'), 'treatment row did not render');

    await click(driver, s4.treatment.toggle('Edit'));
    await waitVisible(driver, s4.treatment.modalityInput(1));
    assert.strictEqual(await s4.propValue(driver, s4.treatment.modalityInput(1)), 'MAGN');

    // Invalid modality -> silent 400, form stays open, server unchanged.
    await type(driver, s4.treatment.modalityInput(1), 'Infrared');
    let before = await s4.countResources(driver, s4.isTreatmentPut);
    let saveBtn = await waitVisible(driver, s4.treatment.toggle('Save'));
    await driver.wait(h.until.elementIsEnabled(saveBtn), 5000, 'save button disabled before invalid modality save');
    await saveBtn.click();
    let entry = await s4.waitNewResource(driver, s4.isTreatmentPut, before, 'PUT invalid modality');
    assert.strictEqual(entry.responseStatus, 400);
    saveBtn = await waitVisible(driver, s4.treatment.toggle('Save'));
    await driver.wait(h.until.elementIsEnabled(saveBtn), 5000, 'save button did not re-enable after invalid modality');
    await waitVisible(driver, s4.treatment.modalityInput(1));
    assert.strictEqual(await s4.propValue(driver, s4.treatment.modalityInput(1)), 'Infrared');
    let sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(sess.treatmentProgram.map((r) => `${r.modality}:${r.durationMinutes}`), ['MAGN:20']);

    // Zero duration -> silent 400, form stays open, server unchanged.
    await type(driver, s4.treatment.modalityInput(1), 'TENS');
    await type(driver, s4.treatment.durationInput(1), '0');
    before = await s4.countResources(driver, s4.isTreatmentPut);
    await click(driver, s4.treatment.toggle('Save'));
    entry = await s4.waitNewResource(driver, s4.isTreatmentPut, before, 'PUT zero duration');
    assert.strictEqual(entry.responseStatus, 400);
    saveBtn = await waitVisible(driver, s4.treatment.toggle('Save'));
    await driver.wait(h.until.elementIsEnabled(saveBtn), 5000, 'save button did not re-enable after zero duration');
    await waitVisible(driver, s4.treatment.modalityInput(1));
    sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(sess.treatmentProgram.map((r) => `${r.modality}:${r.durationMinutes}`), ['MAGN:20']);

    // Corrected edit saves and returns to view mode.
    await type(driver, s4.treatment.durationInput(1), '15');
    before = await s4.countResources(driver, s4.isTreatmentPut);
    await click(driver, s4.treatment.toggle('Save'));
    entry = await s4.waitNewResource(driver, s4.isTreatmentPut, before, 'PUT valid treatment');
    assert.strictEqual(entry.responseStatus, 200);
    await waitVisible(driver, s4.treatment.toggle('Edit'));
    await waitGone(driver, s4.treatment.addRow);
    const rows = await driver.findElements(s4.treatment.rows);
    assert.strictEqual(rows.length, 1);
    const rowText = (await rows[0].getText()).trim();
    assert.ok(rowText.includes('TENS') && rowText.includes('15 min'));
    sess = await s4.apiSession(admin.token, p.id);
    assert.deepStrictEqual(sess.treatmentProgram.map((r) => `${r.modality}:${r.durationMinutes}`), ['TENS:15']);
  });
});
