/**
 * S2-M2 — Manual Check-In, Limits & Overrides (API)
 * Cases: S2-API-11 … S2-API-20
 */
const {
  request, login, SEED, createPatient, addBalance, setPatientStatus,
  addDoctorVisit, ackDoctorNote, getProceedGate, checkIn, getAlerts,
  todayCairo, addDaysCairo, waitFor, sleep,
} = require('../../helpers');

const UNKNOWN_ID = '000000000000000000000000';

let fixtureSeq = 0;
const createdPatientIds = new Set();
function tag() {
  fixtureSeq += 1;
  return `${Date.now()}-${fixtureSeq}-${Math.random().toString(36).slice(2, 6)}`;
}

async function freshPatient(tokens, { balance = 0, overrides = {} } = {}) {
  const name = `S2 CI ${tag()}`;
  const patient = await createPatient(tokens.admin.token, { name, selfPayPrice: 250, ...overrides });
  createdPatientIds.add(patient.id);
  if (balance > 0) {
    const set = await addBalance(tokens.admin.token, patient.id, balance, 'reset');
    expect(set.status).toBe(200);
  }
  return patient;
}

async function details(tokens, patientId) {
  return request('GET', `/patients/${patientId}`, { token: tokens.admin.token });
}

async function activeAlerts(tokens, query = '?status=active') {
  const res = await getAlerts(tokens.admin.token, query);
  expect(res.status).toBe(200);
  return res.data.data;
}

async function findActiveAlert(tokens, patientId, type, timeout = 6000) {
  return waitFor(async () => {
    const list = await activeAlerts(tokens, `?status=active&type=${type}`);
    return list.find((a) => String(a.patientId?._id || a.patientId) === String(patientId)) || null;
  }, { timeout, message: `active ${type} alert for ${patientId}` });
}

async function auditLogs(tokens) {
  const res = await request('GET', '/admin/audit-logs?limit=300', { token: tokens.admin.token });
  expect(res.status).toBe(200);
  return res.data.logs;
}

async function waitPastDedupe(attendanceTimestamp, extraMs = 5300) {
  const base = new Date(attendanceTimestamp).getTime();
  await waitFor(() => Date.now() >= base + extraMs, {
    timeout: 9000,
    interval: 100,
    message: '5 second duplicate guard window did not elapse',
  });
}

describe('S2-M2 Manual Check-In, Limits & Overrides — API', () => {
  const tokens = {};

  beforeAll(async () => {
    tokens.admin = await login(SEED.admin);
    tokens.receptionist = await login(SEED.receptionist);
    tokens.physio = await login(SEED.physio);
    tokens.patient = await login(SEED.ahmed);
  });

  afterAll(async () => {
    try {
      const res = await getAlerts(tokens.admin.token, '?status=active');
      for (const alert of res.data.data || []) {
        const pid = String(alert.patientId?._id || alert.patientId);
        if (!createdPatientIds.has(pid)) continue;
        await request('PUT', `/alerts/${alert._id}/resolve`, {
          token: tokens.admin.token,
          body: { action: 'dismissed' },
        });
      }
    } catch (err) { /* best effort fixture cleanup */ }
  });

  test('S2-API-11 manual check-in decrements balance 3→2, records price and raises a low_balance alert', async () => {
    const patient = await freshPatient(tokens, { balance: 3, overrides: { selfPayPrice: 275 } });
    const res = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(res.status).toBe(200);
    expect(res.data.status).toBe('success');
    expect(res.data.duplicate).toBeFalsy();
    expect(res.data.patient).toMatchObject({
      id: patient.id,
      name: patient.name,
      phone: patient.phone,
      status: 'active',
      sessionBalance: 2,
      balanceAlert: true,
    });
    const att = res.data.attendance;
    expect(att._id).toMatch(/^[a-f0-9]{24}$/);
    expect(String(att.patientId)).toBe(String(patient.id));
    expect(att.method).toBe('manual');
    expect(att.priceAtCheckIn).toBe(275);
    expect(att.dayKey).toBe(todayCairo());
    expect(att.overrideReason).toBeNull();
    expect(String(att.checkedInBy)).toBe(String(tokens.receptionist.user.id));

    const pat = await details(tokens, patient.id);
    expect(pat.status).toBe(200);
    expect(pat.data.sessionBalance).toBe(2);
    expect(pat.data.attendanceHistory).toHaveLength(1);
    expect(pat.data.attendanceHistory[0]).toMatchObject({
      _id: att._id,
      method: 'manual',
      priceAtCheckIn: 275,
      revenue: 275,
    });

    const alert = await findActiveAlert(tokens, patient.id, 'low_balance');
    expect(alert._id).toMatch(/^[a-f0-9]{24}$/);
    expect(alert.status).toBe('active');
    expect(alert.type).toBe('low_balance');
    expect(alert.severity).toBe('warning');
    expect(alert.metadata).toEqual({ balance: 2 });
    expect(alert.message).toContain(patient.name);
    expect(alert.message).toContain('2 sessions left');
  });

  test('S2-API-12 balance boundaries: 0 is blocked, 1→0 raises zero_balance, 4→3 succeeds without alert', async () => {
    const zero = await freshPatient(tokens, { balance: 0 });
    const blocked = await checkIn(tokens.receptionist.token, zero.id, 'manual');
    expect(blocked.status).toBe(200);
    expect(blocked.data.status).toBe('blocked');
    expect(blocked.data.reason).toBe('zero_balance');
    expect(blocked.data.patient).toMatchObject({ id: zero.id, sessionBalance: 0 });
    expect(blocked.data.attendance).toBeUndefined();
    const zeroDetails = await details(tokens, zero.id);
    expect(zeroDetails.data.sessionBalance).toBe(0);
    expect(zeroDetails.data.attendanceHistory).toHaveLength(0);
    expect((await activeAlerts(tokens, '?status=active&type=zero_balance'))
      .map((a) => String(a.patientId?._id || a.patientId))).not.toContain(String(zero.id));

    const one = await freshPatient(tokens, { balance: 1 });
    const last = await checkIn(tokens.receptionist.token, one.id, 'manual');
    expect(last.status).toBe(200);
    expect(last.data.status).toBe('success');
    expect(last.data.patient).toMatchObject({ sessionBalance: 0, balanceAlert: true });
    const zeroAlert = await findActiveAlert(tokens, one.id, 'zero_balance');
    expect(zeroAlert.severity).toBe('critical');
    expect(zeroAlert.metadata).toEqual({ balance: 0 });
    expect(zeroAlert.message).toContain(one.name);
    expect(zeroAlert.message).toContain('reached 0 sessions');

    const four = await freshPatient(tokens, { balance: 4 });
    const safe = await checkIn(tokens.receptionist.token, four.id, 'manual');
    expect(safe.status).toBe(200);
    expect(safe.data.status).toBe('success');
    expect(safe.data.patient).toMatchObject({ sessionBalance: 3, balanceAlert: false });
    await sleep(700);
    const lowAlerts = await activeAlerts(tokens, '?status=active&type=low_balance');
    const zeroAlerts = await activeAlerts(tokens, '?status=active&type=zero_balance');
    expect(lowAlerts.map((a) => String(a.patientId?._id || a.patientId))).not.toContain(String(four.id));
    expect(zeroAlerts.map((a) => String(a.patientId?._id || a.patientId))).not.toContain(String(four.id));
  });

  test('S2-API-13 on-hold warn requires override, writes audit log; override without warnings writes no log', async () => {
    const patient = await freshPatient(tokens, { balance: 3 });
    const hold = await setPatientStatus(tokens.admin.token, patient.id, 'on_hold');
    expect(hold.status).toBe(200);
    expect(hold.data.status).toBe('on_hold');

    const warn = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(warn.status).toBe(200);
    expect(warn.data.status).toBe('warn');
    expect(warn.data.conditions).toEqual(['on_hold']);
    expect(warn.data.patient.sessionBalance).toBe(3);
    const before = await details(tokens, patient.id);
    expect(before.data.sessionBalance).toBe(3);
    expect(before.data.attendanceHistory).toHaveLength(0);

    const reason = `S2-API-13 on-hold override ${tag()}`;
    const override = await checkIn(tokens.receptionist.token, patient.id, 'manual', { override: reason });
    expect(override.status).toBe(200);
    expect(override.data.status).toBe('success');
    expect(override.data.patient.sessionBalance).toBe(2);
    expect(override.data.attendance.overrideReason).toBe(reason);
    expect(override.data.attendance.method).toBe('manual');

    const logs = await auditLogs(tokens);
    const mine = logs.filter((l) => l.reason === `Override: ${reason}`);
    expect(mine).toHaveLength(1);
    expect(mine[0].actionType).toBe('MANUAL_CHECKIN');
    expect(mine[0].outcome).toBe('SUCCESS');
    expect(mine[0].metadata.conditions).toEqual(['on_hold']);
    expect(mine[0].metadata.attendanceId).toBe(override.data.attendance._id);
    // Quirk: targetUserId stores the Patient id but is populated against User, so the API returns null.
    expect(mine[0].targetUserId).toBeNull();
    expect(String(mine[0].actorUserId?._id || mine[0].actorUserId)).toBe(String(tokens.receptionist.user.id));

    const normal = await freshPatient(tokens, { balance: 2 });
    const quietReason = `S2-API-13 no-warning override ${tag()}`;
    const quiet = await checkIn(tokens.receptionist.token, normal.id, 'manual', { override: quietReason });
    expect(quiet.status).toBe(200);
    expect(quiet.data.status).toBe('success');
    expect(quiet.data.patient.sessionBalance).toBe(1);
    expect(quiet.data.attendance.overrideReason).toBe(quietReason);
    const logsAfter = await auditLogs(tokens);
    expect(logsAfter.filter((l) => l.reason === `Override: ${quietReason}`)).toHaveLength(0);
  });

  test('S2-API-14 daily limit warns at maxSessionsPerDay and override succeeds with audit condition', async () => {
    const patient = await freshPatient(tokens, {
      balance: 4,
      overrides: { maxSessionsPerDay: 1, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10 },
    });
    const first = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(first.status).toBe(200);
    expect(first.data.status).toBe('success');
    expect(first.data.patient.sessionBalance).toBe(3);
    const firstTs = first.data.attendance.timestamp;

    const warn = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(warn.status).toBe(200);
    expect(warn.data.status).toBe('success');
    expect(warn.data.duplicate).toBe(true);
    expect(warn.data.attendance._id).toBe(first.data.attendance._id);

    await waitPastDedupe(firstTs);
    const blocked = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(blocked.status).toBe(200);
    expect(blocked.data.status).toBe('warn');
    expect(blocked.data.conditions).toEqual(['daily_limit']);
    expect(blocked.data.patient.sessionBalance).toBe(3);
    expect((await details(tokens, patient.id)).data.attendanceHistory).toHaveLength(1);

    const reason = `S2-API-14 daily override ${tag()}`;
    const override = await checkIn(tokens.receptionist.token, patient.id, 'manual', { override: reason });
    expect(override.status).toBe(200);
    expect(override.data.status).toBe('success');
    expect(override.data.patient.sessionBalance).toBe(2);
    expect(override.data.attendance.overrideReason).toBe(reason);
    expect(override.data.attendance.dayKey).toBe(todayCairo());
    expect((await details(tokens, patient.id)).data.attendanceHistory).toHaveLength(2);

    const logs = await auditLogs(tokens);
    const mine = logs.filter((l) => l.reason === `Override: ${reason}`);
    expect(mine).toHaveLength(1);
    expect(mine[0].actionType).toBe('MANUAL_CHECKIN');
    expect(mine[0].metadata.conditions).toEqual(['daily_limit']);
    expect(mine[0].metadata.attendanceId).toBe(override.data.attendance._id);
  });

  test('S2-API-15 weekly limit boundary counts only current-week attendance; excused keeps balance', async () => {
    const patient = await freshPatient(tokens, {
      balance: 4,
      overrides: { maxSessionsPerDay: 5, maxSessionsPerWeek: 1, maxSessionsPerMonth: 10 },
    });
    const first = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(first.status).toBe(200);
    expect(first.data.status).toBe('success');
    expect(first.data.patient.sessionBalance).toBe(3);

    await waitPastDedupe(first.data.attendance.timestamp);
    const second = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(second.status).toBe(200);
    expect(second.data.status).toBe('warn');
    expect(second.data.conditions).toEqual(['weekly_limit']);
    expect(second.data.patient.sessionBalance).toBe(3);
    expect((await details(tokens, patient.id)).data.attendanceHistory).toHaveLength(1);

    const prior = await freshPatient(tokens, {
      balance: 2,
      overrides: { maxSessionsPerDay: 5, maxSessionsPerWeek: 1, maxSessionsPerMonth: 10 },
    });
    const priorDay = addDaysCairo(-8);
    const excused = await request('POST', '/checkins/excused', {
      token: tokens.receptionist.token,
      body: { patientId: prior.id, dayKey: priorDay, reason: 'S2-API-15 prior week excused' },
    });
    expect(excused.status).toBe(201);
    expect(excused.data.status).toBe('success');
    expect(excused.data.attendance).toMatchObject({
      patientId: prior.id,
      method: 'excused',
      dayKey: priorDay,
      excusedAbsence: true,
      priceAtCheckIn: 0,
    });
    const afterExcused = await details(tokens, prior.id);
    expect(afterExcused.data.sessionBalance).toBe(2);

    const allowed = await checkIn(tokens.receptionist.token, prior.id, 'manual');
    expect(allowed.status).toBe(200);
    expect(allowed.data.status).toBe('success');
    expect(allowed.data.patient.sessionBalance).toBe(1);
  });

  test('S2-API-16 monthly limit boundary ignores previous-month excused attendance', async () => {
    const patient = await freshPatient(tokens, {
      balance: 3,
      overrides: { maxSessionsPerDay: 5, maxSessionsPerWeek: 5, maxSessionsPerMonth: 1 },
    });
    const first = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(first.status).toBe(200);
    expect(first.data.status).toBe('success');
    expect(first.data.patient.sessionBalance).toBe(2);

    await waitPastDedupe(first.data.attendance.timestamp);
    const second = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(second.status).toBe(200);
    expect(second.data.status).toBe('warn');
    expect(second.data.conditions).toEqual(['monthly_limit']);
    expect(second.data.patient.sessionBalance).toBe(2);

    const prior = await freshPatient(tokens, {
      balance: 2,
      overrides: { maxSessionsPerDay: 5, maxSessionsPerWeek: 5, maxSessionsPerMonth: 1 },
    });
    const priorMonthDay = addDaysCairo(-40);
    const excused = await request('POST', '/checkins/excused', {
      token: tokens.receptionist.token,
      body: { patientId: prior.id, dayKey: priorMonthDay, reason: 'S2-API-16 prior month excused' },
    });
    expect(excused.status).toBe(201);
    expect(excused.data.attendance.excusedAbsence).toBe(true);
    expect(excused.data.attendance.dayKey).toBe(priorMonthDay);
    expect((await details(tokens, prior.id)).data.sessionBalance).toBe(2);

    const allowed = await checkIn(tokens.receptionist.token, prior.id, 'manual');
    expect(allowed.status).toBe(200);
    expect(allowed.data.status).toBe('success');
    expect(allowed.data.patient.sessionBalance).toBe(1);
  });

  test('S2-API-17 unread doctor note blocks check-in, zero balance takes precedence, acknowledgment unblocks', async () => {
    const patient = await freshPatient(tokens, { balance: 2 });
    const note = await addDoctorVisit(tokens.admin.token, patient.id, {
      body: 'S2-API-17 unread doctor note',
      doctorType: 'Orthopedist',
    });
    expect(note.status).toBe(201);

    const blocked = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(blocked.status).toBe(200);
    expect(blocked.data.status).toBe('blocked');
    expect(blocked.data.reason).toBe('unread_doctor_notes');
    expect(blocked.data.patient.sessionBalance).toBe(2);
    const held = await details(tokens, patient.id);
    expect(held.data.sessionBalance).toBe(2);
    expect(held.data.attendanceHistory).toHaveLength(0);

    const session = await request('GET', `/clinical/${patient.id}/session`, { token: tokens.admin.token });
    expect(session.status).toBe(200);
    expect(session.data.doctorVisitNotes.length).toBeGreaterThanOrEqual(1);
    const unread = session.data.doctorVisitNotes.find((n) => n.body === 'S2-API-17 unread doctor note');
    expect(unread).toBeTruthy();
    expect(unread.acknowledged).toBe(false);
    const gateBefore = await getProceedGate(tokens.admin.token, patient.id);
    expect(gateBefore.status).toBe(200);
    expect(gateBefore.data.canProceed).toBe(false);
    expect(gateBefore.data.blockingReason).toBe('UNREAD_DOCTOR_NOTES');

    const ack = await ackDoctorNote(tokens.admin.token, patient.id, unread._id, {});
    expect(ack.status).toBe(200);
    const gateAfter = await getProceedGate(tokens.admin.token, patient.id);
    expect(gateAfter.data.canProceed).toBe(true);
    const unlocked = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(unlocked.status).toBe(200);
    expect(unlocked.data.status).toBe('success');
    expect(unlocked.data.patient.sessionBalance).toBe(1);

    const zero = await freshPatient(tokens, { balance: 0 });
    const zeroNote = await addDoctorVisit(tokens.admin.token, zero.id, {
      body: 'S2-API-17 unread note on zero balance',
      doctorType: 'Orthopedist',
    });
    expect(zeroNote.status).toBe(201);
    const precedence = await checkIn(tokens.receptionist.token, zero.id, 'manual');
    expect(precedence.status).toBe(200);
    expect(precedence.data.status).toBe('blocked');
    expect(precedence.data.reason).toBe('zero_balance');
    expect(precedence.data.patient.sessionBalance).toBe(0);
    expect((await details(tokens, zero.id)).data.attendanceHistory).toHaveLength(0);
  });

  test('S2-API-18 duplicate guard returns duplicate within 5 seconds, then allows a new check-in after 5.2s', async () => {
    const patient = await freshPatient(tokens, { balance: 3 });
    const first = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(first.status).toBe(200);
    expect(first.data.status).toBe('success');
    expect(first.data.duplicate).toBeFalsy();
    expect(first.data.patient.sessionBalance).toBe(2);
    const firstAtt = first.data.attendance;

    const dup = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(dup.status).toBe(200);
    expect(dup.data.status).toBe('success');
    expect(dup.data.duplicate).toBe(true);
    expect(dup.data.attendance._id).toBe(firstAtt._id);
    expect(dup.data.patient.sessionBalance).toBe(2);
    const during = await details(tokens, patient.id);
    expect(during.data.sessionBalance).toBe(2);
    expect(during.data.attendanceHistory).toHaveLength(1);

    await waitPastDedupe(firstAtt.timestamp);
    const third = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(third.status).toBe(200);
    expect(third.data.status).toBe('success');
    expect(third.data.duplicate).toBeFalsy();
    expect(third.data.attendance._id).not.toBe(firstAtt._id);
    expect(third.data.patient.sessionBalance).toBe(1);
    const after = await details(tokens, patient.id);
    expect(after.data.sessionBalance).toBe(1);
    expect(after.data.attendanceHistory).toHaveLength(2);
    expect(after.data.attendanceHistory.map((a) => a._id)).toEqual(
      expect.arrayContaining([firstAtt._id, third.data.attendance._id]),
    );
  });

  test('S2-API-19 check-in validation rejects missing fields, unknown/malformed ids; invalid method burns balance', async () => {
    const missingPatient = await request('POST', '/checkins', {
      token: tokens.receptionist.token,
      body: { method: 'manual' },
    });
    expect(missingPatient.status).toBe(400);
    expect(missingPatient.data).toEqual({ error: 'patientId and method are required' });

    const missingMethod = await request('POST', '/checkins', {
      token: tokens.receptionist.token,
      body: { patientId: UNKNOWN_ID },
    });
    expect(missingMethod.status).toBe(400);
    expect(missingMethod.data).toEqual({ error: 'patientId and method are required' });

    const emptyBody = await request('POST', '/checkins', { token: tokens.receptionist.token, body: {} });
    expect(emptyBody.status).toBe(400);
    expect(emptyBody.data).toEqual({ error: 'patientId and method are required' });

    const unknown = await checkIn(tokens.receptionist.token, UNKNOWN_ID, 'manual');
    expect(unknown.status).toBe(400);
    expect(unknown.data).toEqual({ error: 'Patient not found' });

    const malformed = await checkIn(tokens.receptionist.token, 'not-an-objectid', 'manual');
    expect(malformed.status).toBe(400);
    expect(malformed.data.error).toContain('Cast to ObjectId failed');

    const smsPatient = await freshPatient(tokens, { balance: 2 });
    const sms = await checkIn(tokens.receptionist.token, smsPatient.id, 'sms');
    expect(sms.status).toBe(400);
    expect(sms.data.error).toContain('sms');
    expect(sms.data.error).toContain('not a valid enum value');
    const afterSms = await details(tokens, smsPatient.id);
    expect(afterSms.data.sessionBalance).toBe(1);
    expect(afterSms.data.attendanceHistory).toHaveLength(0);

    const excusedMissing = await request('POST', '/checkins/excused', {
      token: tokens.receptionist.token,
      body: {},
    });
    expect(excusedMissing.status).toBe(400);
    expect(excusedMissing.data).toEqual({ error: 'patientId, dayKey, and actorId are required' });

    const excusedBadDay = await request('POST', '/checkins/excused', {
      token: tokens.receptionist.token,
      body: { patientId: smsPatient.id, dayKey: '2026/01/01', reason: 'bad day format' },
    });
    expect(excusedBadDay.status).toBe(400);
    expect(excusedBadDay.data).toEqual({ error: 'dayKey must use YYYY-MM-DD format' });

    const excusedUnknown = await request('POST', '/checkins/excused', {
      token: tokens.receptionist.token,
      body: { patientId: UNKNOWN_ID, dayKey: '2026-12-01', reason: 'unknown patient' },
    });
    expect(excusedUnknown.status).toBe(404);
    expect(excusedUnknown.data).toEqual({ error: 'Patient not found' });
  });

  test('S2-API-20 check-in RBAC negatives and history shape/pagination/today filter', async () => {
    const patient = await freshPatient(tokens, { balance: 2, overrides: { selfPayPrice: 260 } });

    const noToken = await request('POST', '/checkins', { body: { patientId: patient.id, method: 'manual' } });
    expect(noToken.status).toBe(401);
    expect(noToken.data).toEqual({ error: 'No token provided' });

    const physioPost = await checkIn(tokens.physio.token, patient.id, 'manual');
    expect(physioPost.status).toBe(403);
    expect(physioPost.data).toEqual({ error: 'Forbidden' });

    const patientPost = await checkIn(tokens.patient.token, patient.id, 'manual');
    expect(patientPost.status).toBe(403);
    expect(patientPost.data).toEqual({ error: 'Forbidden' });

    const patientExcused = await request('POST', '/checkins/excused', {
      token: tokens.patient.token,
      body: { patientId: patient.id, dayKey: todayCairo(), reason: 'nope' },
    });
    expect(patientExcused.status).toBe(403);
    expect(patientExcused.data).toEqual({ error: 'Forbidden' });

    const physioExcused = await request('POST', '/checkins/excused', {
      token: tokens.physio.token,
      body: { patientId: patient.id, dayKey: todayCairo(), reason: 'nope' },
    });
    expect(physioExcused.status).toBe(403);
    expect(physioExcused.data).toEqual({ error: 'Forbidden' });

    const patientHistory = await request('GET', '/checkins/history', { token: tokens.patient.token });
    expect(patientHistory.status).toBe(403);
    expect(patientHistory.data).toEqual({ error: 'Forbidden' });

    const noTokenHistory = await request('GET', '/checkins/history');
    expect(noTokenHistory.status).toBe(401);
    expect(noTokenHistory.data).toEqual({ error: 'No token provided' });

    const ci = await checkIn(tokens.receptionist.token, patient.id, 'manual');
    expect(ci.status).toBe(200);
    expect(ci.data.status).toBe('success');
    const att = ci.data.attendance;

    const second = await freshPatient(tokens, { balance: 2 });
    const ci2 = await checkIn(tokens.receptionist.token, second.id, 'manual');
    expect(ci2.status).toBe(200);
    expect(ci2.data.status).toBe('success');

    const hist = await request('GET', '/checkins/history?page=1&limit=100&filter=today', {
      token: tokens.admin.token,
    });
    expect(hist.status).toBe(200);
    expect(Array.isArray(hist.data.history)).toBe(true);
    expect(hist.data.pagination).toMatchObject({ page: 1, limit: 100 });
    expect(hist.data.pagination.total).toBeGreaterThanOrEqual(2);
    expect(hist.data.pagination.pages).toBe(Math.ceil(hist.data.pagination.total / 100));
    const entry = hist.data.history.find((h) => h._id === att._id);
    expect(entry).toBeTruthy();
    expect(entry).toMatchObject({
      method: 'manual',
      overrideReason: null,
      priceAtCheckIn: 260,
      revenue: 260,
      modalities: [],
      patientName: patient.name,
      patientPhone: patient.phone,
      dayKey: todayCairo(),
    });
    expect(String(entry.patientId?._id || entry.patientId)).toBe(String(patient.id));

    const page1 = await request('GET', '/checkins/history?page=1&limit=1&filter=today', {
      token: tokens.receptionist.token,
    });
    expect(page1.status).toBe(200);
    expect(page1.data.history).toHaveLength(1);
    expect(page1.data.pagination).toMatchObject({ page: 1, limit: 1 });
    expect(page1.data.pagination.total).toBeGreaterThanOrEqual(2);
    expect(page1.data.pagination.pages).toBe(page1.data.pagination.total);
    const page2 = await request('GET', '/checkins/history?page=2&limit=1&filter=today', {
      token: tokens.receptionist.token,
    });
    expect(page2.status).toBe(200);
    expect(page2.data.history).toHaveLength(1);
    expect(page2.data.history[0]._id).not.toBe(page1.data.history[0]._id);

    const physioHist = await request('GET', '/checkins/history?page=1&limit=5&filter=today', {
      token: tokens.physio.token,
    });
    expect(physioHist.status).toBe(200);
    expect(Array.isArray(physioHist.data.history)).toBe(true);
  });
});
