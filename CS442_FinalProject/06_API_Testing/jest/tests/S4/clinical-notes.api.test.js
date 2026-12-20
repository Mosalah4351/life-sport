/**
 * S4-M1 — Clinical Notes Management (Content Management)
 * Cases: S4-API-01 … S4-API-10
 *
 * API-only state checks on /api/clinical/:id/notes, /session and /treatment.
 * Every test creates its own fresh fixture patients.
 */
const {
  SEED, login, createPatient, addBalance, addClinicalNote, deactivateClinicalNote,
  getClinicalSession, addDoctorVisit, setTreatment, request, sleep,
} = require('../../helpers');

const UNKNOWN_ID = '000000000000000000000000';
const MALFORMED_ID = 'not-a-valid-id';

// Per-run forwarded IPs for logins so the 20/15min login limiter bucket is never shared across runs.
const LOGIN_RUN_ID = Math.floor(Math.random() * 0x7fffffff);
let loginSeq = 0;
function loginXff() {
  loginSeq += 1;
  const n = (LOGIN_RUN_ID + loginSeq * 104729) >>> 0;
  return `10.${1 + (n % 250)}.${1 + ((n >>> 8) % 250)}.${1 + ((n >>> 16) % 250)}`;
}

describe('S4-M1 Clinical Notes Management — API', () => {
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

  it('S4-API-01 Admin POST clinical note returns 201 raw Patient with default info severity and audit fields', async () => {
    const p = await createPatient(admin.token);
    const res = await request('POST', `/clinical/${p.id}/notes`, {
      token: admin.token,
      body: { body: 'Default severity note' },
    });

    expect(res.status).toBe(201);
    expect(res.data._id).toBe(p.id);
    expect(res.data.id).toBeUndefined();
    expect(res.data.clinicalNotes).toHaveLength(1);

    const note = res.data.clinicalNotes[0];
    expect(note.body).toBe('Default severity note');
    expect(note.severity).toBe('info');
    expect(note.isActive).toBe(true);
    expect(note.createdBy).toBe(admin.user.id);
    expect(note.deactivatedAt).toBeNull();
    expect(note.deactivatedBy).toBeNull();
    expect(note._id).toMatch(/^[a-f0-9]{24}$/);
    expect(note.createdAt).toBeTruthy();
  });

  it('S4-API-02 Explicit warning and critical severities are persisted and returned', async () => {
    const p = await createPatient(admin.token);

    const warn = await addClinicalNote(admin.token, p.id, 'Warning note', 'warning');
    expect(warn.status).toBe(201);
    expect(warn.data.clinicalNotes).toHaveLength(1);
    expect(warn.data.clinicalNotes[0]).toMatchObject({
      body: 'Warning note',
      severity: 'warning',
      isActive: true,
      createdBy: admin.user.id,
    });

    const crit = await addClinicalNote(physio.token, p.id, 'Critical note', 'critical');
    expect(crit.status).toBe(201);
    expect(crit.data.clinicalNotes).toHaveLength(2);
    expect(crit.data.clinicalNotes[1]).toMatchObject({
      body: 'Critical note',
      severity: 'critical',
      isActive: true,
      createdBy: physio.user.id,
    });
  });

  it('S4-API-03 Session sorts active notes critical>warning>info then newest, hides deactivated notes and keeps raw data', async () => {
    const p = await createPatient(admin.token);
    await addClinicalNote(admin.token, p.id, 'info-old', 'info');
    await sleep(30);
    await addClinicalNote(admin.token, p.id, 'info-new', 'info');
    await addClinicalNote(admin.token, p.id, 'warn-a', 'warning');
    await addClinicalNote(admin.token, p.id, 'crit-a', 'critical');
    const critB = await addClinicalNote(admin.token, p.id, 'crit-deactivated', 'critical');
    const deactivatedId = critB.data.clinicalNotes.at(-1)._id;

    const del = await deactivateClinicalNote(admin.token, p.id, deactivatedId);
    expect(del.status).toBe(200);

    await addDoctorVisit(admin.token, p.id, { body: 'Doctor note unread', doctorType: 'Ortho', visitDate: '2026-01-01T00:00:00.000Z' });
    await addDoctorVisit(admin.token, p.id, { body: 'Doctor note newer', doctorType: 'Neuro', visitDate: '2026-02-01T00:00:00.000Z' });
    const tr = await setTreatment(admin.token, p.id, [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'TENS', durationMinutes: null, isActive: false },
    ]);
    expect(tr.status).toBe(200);

    const sess = await getClinicalSession(admin.token, p.id);
    expect(sess.status).toBe(200);
    expect(sess.data.clinicalNotes.map((n) => n.body)).toEqual(['crit-a', 'warn-a', 'info-new', 'info-old']);
    expect(sess.data.clinicalNotes.every((n) => n.isActive)).toBe(true);
    expect(sess.data.clinicalNotes.find((n) => n._id === deactivatedId)).toBeUndefined();
    expect(sess.data.doctorVisitNotes.map((n) => n.body)).toEqual(['Doctor note newer', 'Doctor note unread']);
    expect(sess.data.treatmentProgram).toHaveLength(2);
    expect(sess.data.treatmentProgram[0]).toMatchObject({ modality: 'MAGN', durationMinutes: 20, isActive: true });
    expect(sess.data.treatmentProgram[1]).toMatchObject({ modality: 'TENS', durationMinutes: null, isActive: false });
  });

  it('S4-API-04 DELETE deactivates a clinical note, records actor and repeat DELETE refreshes timestamp', async () => {
    const p = await createPatient(admin.token);
    const add = await addClinicalNote(physio.token, p.id, 'To deactivate', 'warning');
    const noteId = add.data.clinicalNotes.at(-1)._id;

    const del1 = await deactivateClinicalNote(physio.token, p.id, noteId);
    expect(del1.status).toBe(200);
    expect(del1.data._id).toBe(p.id);
    expect(del1.data.id).toBeUndefined();
    let note = del1.data.clinicalNotes.find((n) => n._id === noteId);
    expect(note.isActive).toBe(false);
    expect(note.deactivatedBy).toBe(physio.user.id);
    expect(note.deactivatedAt).toBeTruthy();
    const firstAt = new Date(note.deactivatedAt).getTime();

    const sess = await getClinicalSession(admin.token, p.id);
    expect(sess.status).toBe(200);
    expect(sess.data.clinicalNotes.find((n) => n._id === noteId)).toBeUndefined();

    await sleep(30);
    const del2 = await deactivateClinicalNote(admin.token, p.id, noteId);
    expect(del2.status).toBe(200);
    note = del2.data.clinicalNotes.find((n) => n._id === noteId);
    expect(note.isActive).toBe(false);
    expect(note.deactivatedBy).toBe(admin.user.id);
    expect(new Date(note.deactivatedAt).getTime()).toBeGreaterThan(firstAt);
  });

  it('S4-API-05 Negative: missing body, empty body and invalid severity are rejected with 400 validation errors', async () => {
    const p = await createPatient(admin.token);

    const missing = await request('POST', `/clinical/${p.id}/notes`, { token: admin.token, body: {} });
    expect(missing.status).toBe(400);
    expect(String(missing.data.error)).toMatch(/body.*required/i);

    const empty = await addClinicalNote(admin.token, p.id, '');
    expect(empty.status).toBe(400);
    expect(String(empty.data.error)).toMatch(/body.*required/i);

    const badSev = await addClinicalNote(admin.token, p.id, 'Valid body', 'urgent');
    expect(badSev.status).toBe(400);
    expect(String(badSev.data.error)).toMatch(/severity.*urgent.*not a valid enum/i);

    const sess = await getClinicalSession(admin.token, p.id);
    expect(sess.data.clinicalNotes).toHaveLength(0);
  });

  it('S4-API-06 Boundary values: 1-char and 5000-char bodies accepted, whitespace-only and numeric bodies coerced', async () => {
    const p = await createPatient(admin.token);

    const one = await addClinicalNote(admin.token, p.id, 'a');
    expect(one.status).toBe(201);
    expect(one.data.clinicalNotes.at(-1).body).toBe('a');

    const max = await addClinicalNote(admin.token, p.id, 'x'.repeat(5000));
    expect(max.status).toBe(201);
    expect(max.data.clinicalNotes.at(-1).body).toHaveLength(5000);

    const ws = await addClinicalNote(admin.token, p.id, '   ');
    expect(ws.status).toBe(201);
    expect(ws.data.clinicalNotes.at(-1).body).toBe('   ');

    const num = await request('POST', `/clinical/${p.id}/notes`, { token: admin.token, body: { body: 12345 } });
    expect(num.status).toBe(201);
    expect(num.data.clinicalNotes.at(-1).body).toBe('12345');
  });

  it('S4-API-07 Negative: not-found matrix returns 404 without touching foreign notes', async () => {
    const p = await createPatient(admin.token);
    const other = await createPatient(admin.token);
    const add = await addClinicalNote(admin.token, other.id, 'Other patient note');
    const foreignNoteId = add.data.clinicalNotes[0]._id;

    const unknownPatientNote = await addClinicalNote(admin.token, UNKNOWN_ID, 'x');
    expect(unknownPatientNote.status).toBe(404);
    expect(unknownPatientNote.data.error).toBe('Patient not found');

    const unknownNote = await deactivateClinicalNote(admin.token, p.id, UNKNOWN_ID);
    expect(unknownNote.status).toBe(404);
    expect(unknownNote.data.error).toBe('Note not found');

    const foreignNote = await deactivateClinicalNote(admin.token, p.id, foreignNoteId);
    expect(foreignNote.status).toBe(404);
    expect(foreignNote.data.error).toBe('Note not found');

    const unknownPatient = await deactivateClinicalNote(admin.token, UNKNOWN_ID, foreignNoteId);
    expect(unknownPatient.status).toBe(404);
    expect(unknownPatient.data.error).toBe('Patient not found');

    const unknownSession = await getClinicalSession(admin.token, UNKNOWN_ID);
    expect(unknownSession.status).toBe(404);
    expect(unknownSession.data.error).toBe('Patient not found');

    // Malformed noteId on DELETE is treated as missing subdocument (404), not CastError.
    const malformedNote = await deactivateClinicalNote(admin.token, p.id, MALFORMED_ID);
    expect(malformedNote.status).toBe(404);
    expect(malformedNote.data.error).toBe('Note not found');

    const otherSess = await getClinicalSession(admin.token, other.id);
    expect(otherSess.data.clinicalNotes).toHaveLength(1);
    expect(otherSess.data.clinicalNotes[0].isActive).toBe(true);
  });

  it('S4-API-08 Negative: malformed patient id gives 400 on writes and 500 CastError on session GET', async () => {
    const postMal = await addClinicalNote(admin.token, MALFORMED_ID, 'x');
    expect(postMal.status).toBe(400);
    expect(String(postMal.data.error)).toMatch(/Cast to ObjectId failed/);

    const sessionMal = await getClinicalSession(admin.token, MALFORMED_ID);
    expect(sessionMal.status).toBe(500);
    expect(String(sessionMal.data.error)).toMatch(/Cast to ObjectId failed/);

    const delMal = await deactivateClinicalNote(admin.token, MALFORMED_ID, UNKNOWN_ID);
    expect(delMal.status).toBe(400);
    expect(String(delMal.data.error)).toMatch(/Cast to ObjectId failed/);
  });

  it('S4-API-09 Auth and RBAC: missing/bad token 401, receptionist and patient 403, physio and admin allowed', async () => {
    const p = await createPatient(admin.token);

    const noTokenGet = await request('GET', `/clinical/${p.id}/session`);
    expect(noTokenGet.status).toBe(401);
    expect(noTokenGet.data.error).toBe('No token provided');

    const noTokenPost = await request('POST', `/clinical/${p.id}/notes`, { body: { body: 'x' } });
    expect(noTokenPost.status).toBe(401);
    expect(noTokenPost.data.error).toBe('No token provided');

    const badToken = await request('GET', `/clinical/${p.id}/session`, { token: 'bad.token.value' });
    expect(badToken.status).toBe(401);
    expect(badToken.data.error).toBe('Invalid or expired token');

    for (const acct of [receptionist, patientToken]) {
      const post = await addClinicalNote(acct.token, p.id, 'forbidden note');
      expect(post.status).toBe(403);
      expect(post.data.error).toBe('Forbidden');
      const get = await getClinicalSession(acct.token, p.id);
      expect(get.status).toBe(403);
      const del = await deactivateClinicalNote(acct.token, p.id, UNKNOWN_ID);
      expect(del.status).toBe(403);
    }

    const physioPost = await addClinicalNote(physio.token, p.id, 'Physio note', 'warning');
    expect(physioPost.status).toBe(201);
    const physioGet = await getClinicalSession(physio.token, p.id);
    expect(physioGet.status).toBe(200);
    expect(physioGet.data.clinicalNotes).toHaveLength(1);
    const adminGet = await getClinicalSession(admin.token, p.id);
    expect(adminGet.status).toBe(200);
    expect(adminGet.data.clinicalNotes).toHaveLength(1);
  });

  it('S4-API-10 Server-controlled fields: isActive/createdBy forced and unknown stripped, but deactivation metadata accepted (mass-assignment defect)', async () => {
    const p = await createPatient(admin.token);
    const res = await request('POST', `/clinical/${p.id}/notes`, {
      token: physio.token,
      body: {
        body: '  Server fields  ',
        severity: 'warning',
        isActive: false,
        createdBy: admin.user.id,
        deactivatedAt: '2026-01-01T00:00:00.000Z',
        deactivatedBy: admin.user.id,
        unexpected: 'strip-me',
      },
    });

    expect(res.status).toBe(201);
    const note = res.data.clinicalNotes.at(-1);
    expect(note.body).toBe('  Server fields  ');
    expect(note.severity).toBe('warning');
    expect(note.isActive).toBe(true);
    expect(note.createdBy).toBe(physio.user.id);
    expect(note.unexpected).toBeUndefined();
    // Defect: service only forces isActive/createdBy; client-supplied deactivation metadata is persisted on create.
    expect(new Date(note.deactivatedAt).toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(note.deactivatedBy).toBe(admin.user.id);
  });
});
