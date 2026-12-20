/**
 * S4-M2 — Doctor Visit Notes & Acknowledgment Gate (Content Management)
 * Cases: S4-API-11 … S4-API-20
 *
 * Covers doctor-visit notes, proceed-gate transitions, acknowledgment semantics,
 * check-in blocking and the attendance clinical-note acknowledgment endpoint.
 * Every test creates its own fresh fixture patients.
 */
const {
  SEED, login, createPatient, addBalance, addClinicalNote, getClinicalSession,
  addDoctorVisit, ackDoctorNote, getProceedGate, checkIn, getPatient, request, sleep,
} = require('../../helpers');

const UNKNOWN_ID = '000000000000000000000000';
const MALFORMED_ID = 'not-an-id';

// Per-run forwarded IPs for logins so the 20/15min login limiter bucket is never shared across runs.
const LOGIN_RUN_ID = Math.floor(Math.random() * 0x7fffffff);
let loginSeq = 0;
function loginXff() {
  loginSeq += 1;
  const n = (LOGIN_RUN_ID + loginSeq * 104729) >>> 0;
  return `10.${1 + (n % 250)}.${1 + ((n >>> 8) % 250)}.${1 + ((n >>> 16) % 250)}`;
}

describe('S4-M2 Doctor Visit Notes & Acknowledgment Gate — API', () => {
  let admin;
  let physio;
  let receptionist;
  let patientToken;

  beforeAll(async () => {
    admin = await login(SEED.admin, { xff: loginXff() });
    physio = await login(SEED.physio, { xff: loginXff() });
    receptionist = await login(SEED.receptionist, { xff: loginXff() });
    patientToken = await login(SEED.ahmed, { xff: loginXff() });
  });

  it('S4-API-11 POST doctor visit forces acknowledged=false and createdBy, but accepts forged ack metadata (mass-assignment defect)', async () => {
    const p = await createPatient(admin.token);
    const visitDate = '2026-05-10T09:30:00.000Z';
    const res = await request('POST', `/clinical/${p.id}/doctor-visits`, {
      token: physio.token,
      body: {
        body: 'Full visit note',
        doctorType: 'Orthopedic',
        instructions: 'Avoid heavy lifting',
        visitDate,
        acknowledged: true,
        acknowledgedBy: admin.user.id,
        acknowledgedAt: '2026-05-10T10:00:00.000Z',
        ackComment: 'forged comment',
        createdBy: admin.user.id,
      },
    });

    expect(res.status).toBe(201);
    expect(res.data._id).toBe(p.id);
    expect(res.data.id).toBeUndefined();
    expect(res.data.doctorVisitNotes).toHaveLength(1);

    const note = res.data.doctorVisitNotes[0];
    expect(note.body).toBe('Full visit note');
    expect(note.doctorType).toBe('Orthopedic');
    expect(note.instructions).toBe('Avoid heavy lifting');
    expect(new Date(note.visitDate).toISOString()).toBe(visitDate);
    expect(note.acknowledged).toBe(false);
    expect(note.createdBy).toBe(physio.user.id);
    // Defect: service only forces acknowledged=false; forged ack metadata is still stored.
    expect(note.acknowledgedBy).toBe(admin.user.id);
    expect(new Date(note.acknowledgedAt).toISOString()).toBe('2026-05-10T10:00:00.000Z');
    expect(note.ackComment).toBe('forged comment');
  });

  it('S4-API-12 POST doctor visit with minimal payload defaults instructions to null, visitDate to now and unread', async () => {
    const p = await createPatient(admin.token);
    const before = Date.now();
    const res = await addDoctorVisit(admin.token, p.id, { body: 'Minimal visit', doctorType: 'General' });
    const after = Date.now();

    expect(res.status).toBe(201);
    const note = res.data.doctorVisitNotes.at(-1);
    expect(note.body).toBe('Minimal visit');
    expect(note.doctorType).toBe('General');
    expect(note.instructions).toBeNull();
    expect(note.acknowledged).toBe(false);
    const visitMs = new Date(note.visitDate).getTime();
    expect(visitMs).toBeGreaterThanOrEqual(before - 1000);
    expect(visitMs).toBeLessThanOrEqual(after + 1000);
    expect(note.createdBy).toBe(admin.user.id);
  });

  it('S4-API-13 Negative validation: missing/empty body or doctorType, bad visitDate, unknown and malformed patient', async () => {
    const p = await createPatient(admin.token);
    const cases = [
      [{}, /body.*required/i],
      [{ body: 'x' }, /doctorType.*required/i],
      [{ body: '', doctorType: 'Ortho' }, /body.*required/i],
      [{ body: 'x', doctorType: '' }, /doctorType.*required/i],
      [{ body: 'x', doctorType: 'Ortho', visitDate: 'not-a-date' }, /Cast to date failed/i],
    ];
    for (const [body, pattern] of cases) {
      const res = await addDoctorVisit(admin.token, p.id, body);
      expect(res.status).toBe(400);
      expect(String(res.data.error)).toMatch(pattern);
    }

    const unknown = await addDoctorVisit(admin.token, UNKNOWN_ID, { body: 'x', doctorType: 'Ortho' });
    expect(unknown.status).toBe(404);
    expect(unknown.data.error).toBe('Patient not found');

    const malformed = await addDoctorVisit(admin.token, MALFORMED_ID, { body: 'x', doctorType: 'Ortho' });
    expect(malformed.status).toBe(400);
    expect(String(malformed.data.error)).toMatch(/Cast to ObjectId failed/);

    const sess = await getClinicalSession(admin.token, p.id);
    expect(sess.data.doctorVisitNotes).toHaveLength(0);
  });

  it('S4-API-14 Proceed gate transitions from clear to blocked per unread note and clears only after every note is acknowledged', async () => {
    const p = await createPatient(admin.token);

    const g0 = await getProceedGate(admin.token, p.id);
    expect(g0.status).toBe(200);
    expect(g0.data).toEqual({ canProceed: true, blockingReason: null });

    const d1 = await addDoctorVisit(admin.token, p.id, { body: 'Unread 1', doctorType: 'Ortho' });
    const id1 = d1.data.doctorVisitNotes.at(-1)._id;
    const g1 = await getProceedGate(admin.token, p.id);
    expect(g1.data).toEqual({ canProceed: false, blockingReason: 'UNREAD_DOCTOR_NOTES' });

    const d2 = await addDoctorVisit(admin.token, p.id, { body: 'Unread 2', doctorType: 'Neuro' });
    const id2 = d2.data.doctorVisitNotes.at(-1)._id;

    const a1 = await ackDoctorNote(admin.token, p.id, id1, {});
    expect(a1.status).toBe(200);
    const g2 = await getProceedGate(admin.token, p.id);
    expect(g2.data).toEqual({ canProceed: false, blockingReason: 'UNREAD_DOCTOR_NOTES' });

    const a2 = await ackDoctorNote(physio.token, p.id, id2, {});
    expect(a2.status).toBe(200);
    const g3 = await getProceedGate(admin.token, p.id);
    expect(g3.data).toEqual({ canProceed: true, blockingReason: null });

    const physioGate = await getProceedGate(physio.token, p.id);
    expect(physioGate.status).toBe(200);
    expect(physioGate.data).toEqual({ canProceed: true, blockingReason: null });
  });

  it('S4-API-15 Acknowledgment records actor, trims comment, ignores ackComment field, preserves on empty comment and is idempotent', async () => {
    const p = await createPatient(admin.token);
    const add = await addDoctorVisit(admin.token, p.id, { body: 'Ack me', doctorType: 'Ortho' });
    const noteId = add.data.doctorVisitNotes.at(-1)._id;

    const a1 = await ackDoctorNote(physio.token, p.id, noteId, {
      comment: '  Reviewed and approved  ',
      ackComment: 'should be ignored',
    });
    expect(a1.status).toBe(200);
    let note = a1.data.doctorVisitNotes.find((n) => n._id === noteId);
    expect(note.acknowledged).toBe(true);
    expect(note.acknowledgedBy).toBe(physio.user.id);
    expect(note.acknowledgedAt).toBeTruthy();
    expect(note.ackComment).toBe('Reviewed and approved');
    const firstAt = new Date(note.acknowledgedAt).getTime();

    await sleep(30);
    const a2 = await ackDoctorNote(admin.token, p.id, noteId, { comment: '', ackComment: 'ignored again' });
    expect(a2.status).toBe(200);
    expect(a2.data.doctorVisitNotes).toHaveLength(1);
    note = a2.data.doctorVisitNotes.find((n) => n._id === noteId);
    expect(note.acknowledged).toBe(true);
    expect(note.acknowledgedBy).toBe(admin.user.id);
    expect(note.ackComment).toBe('Reviewed and approved');
    expect(new Date(note.acknowledgedAt).getTime()).toBeGreaterThan(firstAt);

    const a3 = await ackDoctorNote(admin.token, p.id, noteId);
    expect(a3.status).toBe(200);
    expect(a3.data.doctorVisitNotes).toHaveLength(1);
    expect(a3.data.doctorVisitNotes.find((n) => n._id === noteId).ackComment).toBe('Reviewed and approved');
  });

  it('S4-API-16 Check-in is blocked by unread doctor notes even with override, and zero balance takes precedence', async () => {
    const p = await createPatient(admin.token);
    await addBalance(admin.token, p.id, 3);
    const add = await addDoctorVisit(admin.token, p.id, { body: 'Unread blocks', doctorType: 'Ortho' });
    expect(add.status).toBe(201);

    const ci1 = await checkIn(admin.token, p.id, 'manual', { override: 'Doctor approved extra session' });
    expect(ci1.status).toBe(200);
    expect(ci1.data.status).toBe('blocked');
    expect(ci1.data.reason).toBe('unread_doctor_notes');
    expect(ci1.data.patient.sessionBalance).toBe(3);
    const after1 = await getPatient(admin.token, p.id);
    expect(after1.data.sessionBalance).toBe(3);

    const zero = await createPatient(admin.token);
    const addZero = await addDoctorVisit(admin.token, zero.id, { body: 'Unread but zero balance', doctorType: 'Ortho' });
    expect(addZero.status).toBe(201);
    const ci2 = await checkIn(admin.token, zero.id, 'manual', { override: 'ignored override' });
    expect(ci2.status).toBe(200);
    expect(ci2.data.status).toBe('blocked');
    expect(ci2.data.reason).toBe('zero_balance');
    expect(ci2.data.patient.sessionBalance).toBe(0);

    const ci3 = await checkIn(receptionist.token, p.id, 'manual');
    expect(ci3.status).toBe(200);
    expect(ci3.data.status).toBe('blocked');
    expect(ci3.data.reason).toBe('unread_doctor_notes');
  });

  it('S4-API-17 Negative not-found and malformed matrix for doctor notes, acknowledgments and gate', async () => {
    const p = await createPatient(admin.token);
    const other = await createPatient(admin.token);
    const add = await addDoctorVisit(admin.token, other.id, { body: 'Other note', doctorType: 'Ortho' });
    const foreignNoteId = add.data.doctorVisitNotes[0]._id;

    const unknownPatientAck = await ackDoctorNote(admin.token, UNKNOWN_ID, foreignNoteId, {});
    expect(unknownPatientAck.status).toBe(404);
    expect(unknownPatientAck.data.error).toBe('Patient not found');

    const unknownNoteAck = await ackDoctorNote(admin.token, p.id, UNKNOWN_ID, {});
    expect(unknownNoteAck.status).toBe(404);
    expect(unknownNoteAck.data.error).toBe('Doctor note not found');

    const wrongPatientAck = await ackDoctorNote(admin.token, p.id, foreignNoteId, {});
    expect(wrongPatientAck.status).toBe(404);
    expect(wrongPatientAck.data.error).toBe('Doctor note not found');

    const malformedPatientAck = await ackDoctorNote(admin.token, MALFORMED_ID, foreignNoteId, {});
    expect(malformedPatientAck.status).toBe(400);
    expect(String(malformedPatientAck.data.error)).toMatch(/Cast to ObjectId failed/);

    const malformedNoteAck = await ackDoctorNote(admin.token, p.id, MALFORMED_ID, {});
    expect(malformedNoteAck.status).toBe(404);
    expect(malformedNoteAck.data.error).toBe('Doctor note not found');

    const unknownGate = await getProceedGate(admin.token, UNKNOWN_ID);
    expect(unknownGate.status).toBe(404);
    expect(unknownGate.data.error).toBe('Patient not found');

    const malformedGate = await getProceedGate(admin.token, MALFORMED_ID);
    expect(malformedGate.status).toBe(500);
    expect(String(malformedGate.data.error)).toMatch(/Cast to ObjectId failed/);

    const unknownSession = await getClinicalSession(admin.token, UNKNOWN_ID);
    expect(unknownSession.status).toBe(404);
    expect(unknownSession.data.error).toBe('Patient not found');

    const otherSess = await getClinicalSession(admin.token, other.id);
    expect(otherSess.data.doctorVisitNotes).toHaveLength(1);
    expect(otherSess.data.doctorVisitNotes[0].acknowledged).toBe(false);
  });

  it('S4-API-18 After acknowledgment check-in succeeds, decrements balance and creates attendance', async () => {
    const p = await createPatient(admin.token);
    await addBalance(admin.token, p.id, 3);
    const add = await addDoctorVisit(admin.token, p.id, { body: 'Ack then check in', doctorType: 'Ortho' });
    const noteId = add.data.doctorVisitNotes.at(-1)._id;

    const blocked = await checkIn(admin.token, p.id, 'manual');
    expect(blocked.status).toBe(200);
    expect(blocked.data.status).toBe('blocked');
    expect(blocked.data.reason).toBe('unread_doctor_notes');

    const ack = await ackDoctorNote(admin.token, p.id, noteId, { comment: 'ok' });
    expect(ack.status).toBe(200);

    const ok = await checkIn(admin.token, p.id, 'manual');
    expect(ok.status).toBe(200);
    expect(ok.data.status).toBe('success');
    expect(ok.data.patient.id).toBe(p.id);
    expect(ok.data.patient.sessionBalance).toBe(2);
    expect(ok.data.attendance).toBeTruthy();
    expect(ok.data.attendance.patientId).toBe(p.id);
    expect(ok.data.attendance.method).toBe('manual');
    expect(ok.data.attendance.checkedInBy).toBe(admin.user.id);
    expect(ok.data.attendance._id).toMatch(/^[a-f0-9]{24}$/);

    const pat = await getPatient(admin.token, p.id);
    expect(pat.data.sessionBalance).toBe(2);
    const gate = await getProceedGate(admin.token, p.id);
    expect(gate.data).toEqual({ canProceed: true, blockingReason: null });
  });

  it('S4-API-19 Role split: tokens 401, receptionist/patient 403 on clinical routes, physio 403 check-in, physio gate 200', async () => {
    const p = await createPatient(admin.token);
    await addBalance(admin.token, p.id, 3);
    const add = await addDoctorVisit(admin.token, p.id, { body: 'Unread role note', doctorType: 'Ortho' });
    const noteId = add.data.doctorVisitNotes.at(-1)._id;

    const noToken = await request('GET', `/clinical/${p.id}/proceed-gate`);
    expect(noToken.status).toBe(401);
    expect(noToken.data.error).toBe('No token provided');
    const badToken = await request('POST', `/clinical/${p.id}/doctor-visits`, {
      token: 'bad.token.value',
      body: { body: 'x', doctorType: 'X' },
    });
    expect(badToken.status).toBe(401);
    expect(badToken.data.error).toBe('Invalid or expired token');

    for (const acct of [receptionist, patientToken]) {
      const post = await addDoctorVisit(acct.token, p.id, { body: 'forbidden', doctorType: 'X' });
      expect(post.status).toBe(403);
      expect(post.data.error).toBe('Forbidden');
      const gate = await getProceedGate(acct.token, p.id);
      expect(gate.status).toBe(403);
      expect(gate.data.error).toBe('Forbidden');
      const sess = await getClinicalSession(acct.token, p.id);
      expect(sess.status).toBe(403);
      const ack = await ackDoctorNote(acct.token, p.id, noteId, {});
      expect(ack.status).toBe(403);
    }

    const physioCheckin = await checkIn(physio.token, p.id);
    expect(physioCheckin.status).toBe(403);
    expect(physioCheckin.data.error).toBe('Forbidden');

    const recCheckin = await checkIn(receptionist.token, p.id);
    expect(recCheckin.status).toBe(200);
    expect(recCheckin.data.status).toBe('blocked');
    expect(recCheckin.data.reason).toBe('unread_doctor_notes');
    expect(recCheckin.data.patient.sessionBalance).toBe(3);

    const physioGate = await getProceedGate(physio.token, p.id);
    expect(physioGate.status).toBe(200);
    expect(physioGate.data).toEqual({ canProceed: false, blockingReason: 'UNREAD_DOCTOR_NOTES' });

    const physioAck = await ackDoctorNote(physio.token, p.id, noteId, {});
    expect(physioAck.status).toBe(200);
    expect(physioAck.data.doctorVisitNotes.find((n) => n._id === noteId).acknowledged).toBe(true);
  });

  it('S4-API-20 Attendance clinical-note ack: positive, duplicate idempotent, 404/400 errors and missing-noteId quirk', async () => {
    const p = await createPatient(admin.token);
    await addBalance(admin.token, p.id, 2);
    const noteRes = await addClinicalNote(admin.token, p.id, 'Session note', 'info');
    const noteId = noteRes.data.clinicalNotes.at(-1)._id;
    const ci = await checkIn(admin.token, p.id, 'manual');
    expect(ci.status).toBe(200);
    expect(ci.data.status).toBe('success');
    const attId = ci.data.attendance._id;

    const ack1 = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: admin.token,
      body: { noteId },
    });
    expect(ack1.status).toBe(200);
    expect(ack1.data.acknowledgedClinicalNotes).toEqual([noteId]);

    const ack2 = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: physio.token,
      body: { noteId },
    });
    expect(ack2.status).toBe(200);
    expect(ack2.data.acknowledgedClinicalNotes).toEqual([noteId]);

    const unknownAtt = await request('POST', `/clinical/attendances/${UNKNOWN_ID}/clinical-notes/ack`, {
      token: admin.token,
      body: { noteId },
    });
    expect(unknownAtt.status).toBe(404);
    expect(unknownAtt.data.error).toBe('Attendance record not found');

    const malformedAtt = await request('POST', '/clinical/attendances/not-an-id/clinical-notes/ack', {
      token: admin.token,
      body: { noteId },
    });
    expect(malformedAtt.status).toBe(400);
    expect(String(malformedAtt.data.error)).toMatch(/Cast to ObjectId failed/);

    const malformedNote = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: admin.token,
      body: { noteId: 'not-an-id' },
    });
    expect(malformedNote.status).toBe(400);
    expect(String(malformedNote.data.error)).toMatch(/Cast to ObjectId failed/);

    // Quirk/defect: missing noteId passes validation and appends null to acknowledgedClinicalNotes.
    const missingNote = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: admin.token,
      body: {},
    });
    expect(missingNote.status).toBe(200);
    expect(missingNote.data.acknowledgedClinicalNotes).toEqual([noteId, null]);

    const recAck = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: receptionist.token,
      body: { noteId },
    });
    expect(recAck.status).toBe(403);
    const patAck = await request('POST', `/clinical/attendances/${attId}/clinical-notes/ack`, {
      token: patientToken.token,
      body: { noteId },
    });
    expect(patAck.status).toBe(403);
  });
});
