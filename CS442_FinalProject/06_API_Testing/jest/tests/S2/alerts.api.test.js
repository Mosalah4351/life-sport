/**
 * S2-M1 — In-App Alerts Lifecycle (API)
 * Cases: S2-API-01 … S2-API-10
 */
const {
  request, login, SEED, createPatient, addBalance, checkIn, getAlerts, waitFor,
} = require('../../helpers');

const UNKNOWN_ID = '000000000000000000000000';
const createdAlertIds = new Set();

async function makeAlert(tokens, { balanceBefore = 3 } = {}) {
  const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const name = `S2 Alert ${tag}`;
  const patient = await createPatient(tokens.admin.token, { name, selfPayPrice: 200 });
  const set = await addBalance(tokens.admin.token, patient.id, balanceBefore, 'reset');
  expect(set.status).toBe(200);
  const ci = await checkIn(tokens.receptionist.token, patient.id, 'manual');
  expect(ci.status).toBe(200);
  expect(ci.data.status).toBe('success');
  const type = balanceBefore - 1 <= 0 ? 'zero_balance' : 'low_balance';
  const alert = await waitFor(async () => {
    const res = await getAlerts(tokens.admin.token, '?status=active');
    if (res.status !== 200) return null;
    return (res.data.data || []).find(
      (a) => String(a.patientId?._id || a.patientId) === String(patient.id) && a.type === type,
    ) || null;
  }, { message: `active ${type} alert for ${name}` });
  createdAlertIds.add(alert._id);
  return { patient, alert };
}

describe('S2-M1 In-App Alerts Lifecycle — API', () => {
  const tokens = {};

  beforeAll(async () => {
    tokens.admin = await login(SEED.admin);
    tokens.receptionist = await login(SEED.receptionist);
    tokens.physio = await login(SEED.physio);
    tokens.patient = await login(SEED.ahmed);
  });

  afterAll(async () => {
    for (const id of createdAlertIds) {
      try {
        await request('PUT', `/alerts/${id}/resolve`, { token: tokens.admin.token, body: { action: 'dismissed' } });
      } catch (err) { /* best effort fixture cleanup */ }
    }
  });

  test('S2-API-01 GET /alerts defaults to active alerts and returns the populated fixture alert', async () => {
    const { patient, alert } = await makeAlert(tokens, { balanceBefore: 3 });
    const res = await request('GET', '/alerts', { token: tokens.admin.token });
    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(Array.isArray(res.data.data)).toBe(true);
    for (const item of res.data.data) expect(item.status).toBe('active');
    const mine = res.data.data.find((a) => a._id === alert._id);
    expect(mine).toBeTruthy();
    expect(mine.type).toBe('low_balance');
    expect(mine.severity).toBe('warning');
    expect(mine.status).toBe('active');
    expect(mine.metadata).toEqual({ balance: 2 });
    expect(mine.message).toContain(patient.name);
    expect(mine.message).toContain('2 sessions left');
    expect(mine.patientId).toMatchObject({ _id: patient.id, name: patient.name, phone: patient.phone });
  });

  test('S2-API-02 status filter returns resolved alerts, invalid status yields empty, empty status returns all states', async () => {
    const activeFix = await makeAlert(tokens, { balanceBefore: 3 });
    const resolvedFix = await makeAlert(tokens, { balanceBefore: 2 });
    const resolve = await request('PUT', `/alerts/${resolvedFix.alert._id}/resolve`, {
      token: tokens.admin.token,
      body: { action: 'contacted' },
    });
    expect(resolve.status).toBe(200);

    const resolved = await request('GET', '/alerts?status=resolved', { token: tokens.admin.token });
    expect(resolved.status).toBe(200);
    const resolvedIds = resolved.data.data.map((a) => a._id);
    expect(resolvedIds).toContain(resolvedFix.alert._id);
    expect(resolvedIds).not.toContain(activeFix.alert._id);
    for (const item of resolved.data.data) expect(item.status).toBe('resolved');

    const invalid = await request('GET', '/alerts?status=not_a_real_status', { token: tokens.admin.token });
    expect(invalid.status).toBe(200);
    expect(invalid.data).toEqual({ success: true, data: [] });

    const all = await request('GET', '/alerts?status=', { token: tokens.admin.token });
    expect(all.status).toBe(200);
    const ids = all.data.data.map((a) => a._id);
    expect(ids).toContain(activeFix.alert._id);
    expect(ids).toContain(resolvedFix.alert._id);
    const statuses = new Set(all.data.data.map((a) => a.status));
    expect(statuses.has('active')).toBe(true);
    expect(statuses.has('resolved')).toBe(true);
  });

  test('S2-API-03 physio listing is forced to clinical alerts regardless of requested type', async () => {
    const lowFix = await makeAlert(tokens, { balanceBefore: 3 });
    const plain = await request('GET', '/alerts?status=active', { token: tokens.physio.token });
    expect(plain.status).toBe(200);
    expect(Array.isArray(plain.data.data)).toBe(true);
    for (const item of plain.data.data) expect(item.type).toBe('clinical');
    expect(plain.data.data.map((a) => a._id)).not.toContain(lowFix.alert._id);

    for (const query of ['?type=absence&status=active', '?type=low_balance&status=active']) {
      const forced = await request('GET', `/alerts${query}`, { token: tokens.physio.token });
      expect(forced.status).toBe(200);
      for (const item of forced.data.data) expect(item.type).toBe('clinical');
      expect(forced.data.data.map((a) => a._id)).not.toContain(lowFix.alert._id);
    }

    const adminLow = await request('GET', '/alerts?status=active&type=low_balance', { token: tokens.admin.token });
    expect(adminLow.status).toBe(200);
    expect(adminLow.data.data.map((a) => a._id)).toContain(lowFix.alert._id);
  });

  test('S2-API-04 receptionist type filter returns only matching active alert types', async () => {
    const lowFix = await makeAlert(tokens, { balanceBefore: 3 });
    const low = await request('GET', '/alerts?status=active&type=low_balance', { token: tokens.receptionist.token });
    expect(low.status).toBe(200);
    expect(low.data.data.map((a) => a._id)).toContain(lowFix.alert._id);
    for (const item of low.data.data) expect(item.type).toBe('low_balance');

    const zero = await request('GET', '/alerts?status=active&type=zero_balance', { token: tokens.receptionist.token });
    expect(zero.status).toBe(200);
    expect(zero.data.data.map((a) => a._id)).not.toContain(lowFix.alert._id);
    for (const item of zero.data.data) expect(item.type).toBe('zero_balance');

    const clinical = await request('GET', '/alerts?status=active&type=clinical', { token: tokens.receptionist.token });
    expect(clinical.status).toBe(200);
    for (const item of clinical.data.data) expect(item.type).toBe('clinical');
  });

  test('S2-API-05 acknowledge moves an active alert to acknowledged and out of the active list', async () => {
    const { alert } = await makeAlert(tokens, { balanceBefore: 3 });
    const ack = await request('PUT', `/alerts/${alert._id}/acknowledge`, {
      token: tokens.receptionist.token,
      body: {},
    });
    expect(ack.status).toBe(200);
    expect(ack.data.success).toBe(true);
    expect(ack.data.data._id).toBe(alert._id);
    expect(ack.data.data.status).toBe('acknowledged');

    const active = await request('GET', '/alerts?status=active', { token: tokens.admin.token });
    expect(active.data.data.map((a) => a._id)).not.toContain(alert._id);
    const acked = await request('GET', '/alerts?status=acknowledged', { token: tokens.admin.token });
    expect(acked.status).toBe(200);
    const mine = acked.data.data.find((a) => a._id === alert._id);
    expect(mine).toBeTruthy();
    expect(mine.status).toBe('acknowledged');
  });

  test('S2-API-06 acknowledge rejects non-active, unknown and malformed alert ids with 400', async () => {
    const { alert } = await makeAlert(tokens, { balanceBefore: 3 });
    const first = await request('PUT', `/alerts/${alert._id}/acknowledge`, { token: tokens.admin.token, body: {} });
    expect(first.status).toBe(200);

    const nonActive = await request('PUT', `/alerts/${alert._id}/acknowledge`, { token: tokens.admin.token, body: {} });
    expect(nonActive.status).toBe(400);
    expect(nonActive.data).toEqual({ success: false, error: 'Alert not found or not active.' });

    const unknown = await request('PUT', `/alerts/${UNKNOWN_ID}/acknowledge`, { token: tokens.admin.token, body: {} });
    expect(unknown.status).toBe(400);
    expect(unknown.data).toEqual({ success: false, error: 'Alert not found or not active.' });

    const malformed = await request('PUT', '/alerts/not-an-objectid/acknowledge', { token: tokens.admin.token, body: {} });
    expect(malformed.status).toBe(400);
    expect(malformed.data.success).toBe(false);
    expect(malformed.data.error).toContain('Cast to ObjectId failed');
  });

  test('S2-API-07 resolve marks alert resolved and a repeated resolve overwrites action and resolver', async () => {
    const { alert } = await makeAlert(tokens, { balanceBefore: 3 });
    const first = await request('PUT', `/alerts/${alert._id}/resolve`, {
      token: tokens.admin.token,
      body: { action: 'contacted' },
    });
    expect(first.status).toBe(200);
    expect(first.data.success).toBe(true);
    expect(first.data.data.status).toBe('resolved');
    expect(first.data.data.resolutionAction).toBe('contacted');
    expect(String(first.data.data.resolvedBy)).toBe(String(tokens.admin.user.id));
    expect(first.data.data.resolvedAt).toBeTruthy();

    const second = await request('PUT', `/alerts/${alert._id}/resolve`, {
      token: tokens.receptionist.token,
      body: { action: 'on_hold' },
    });
    expect(second.status).toBe(200);
    expect(second.data.data.status).toBe('resolved');
    expect(second.data.data.resolutionAction).toBe('on_hold');
    expect(String(second.data.data.resolvedBy)).toBe(String(tokens.receptionist.user.id));
    expect(second.data.data.resolvedAt).toBeTruthy();

    const active = await request('GET', '/alerts?status=active', { token: tokens.admin.token });
    expect(active.data.data.map((a) => a._id)).not.toContain(alert._id);
    const resolved = await request('GET', '/alerts?status=resolved', { token: tokens.admin.token });
    const mine = resolved.data.data.find((a) => a._id === alert._id);
    expect(mine).toBeTruthy();
    expect(mine.resolutionAction).toBe('on_hold');
  });

  test('S2-API-08 resolve rejects unknown/malformed ids and stores the UI dismissed action despite the enum', async () => {
    const unknown = await request('PUT', `/alerts/${UNKNOWN_ID}/resolve`, {
      token: tokens.admin.token,
      body: { action: 'contacted' },
    });
    expect(unknown.status).toBe(400);
    expect(unknown.data).toEqual({ success: false, error: 'Alert not found.' });

    const malformed = await request('PUT', '/alerts/not-an-objectid/resolve', {
      token: tokens.admin.token,
      body: { action: 'contacted' },
    });
    expect(malformed.status).toBe(400);
    expect(malformed.data.success).toBe(false);
    expect(malformed.data.error).toContain('Cast to ObjectId failed');

    const { alert } = await makeAlert(tokens, { balanceBefore: 2 });
    const dismissed = await request('PUT', `/alerts/${alert._id}/resolve`, {
      token: tokens.admin.token,
      body: { action: 'dismissed' },
    });
    expect(dismissed.status).toBe(200);
    expect(dismissed.data.data.status).toBe('resolved');
    expect(dismissed.data.data.resolutionAction).toBe('dismissed');

    const resolved = await request('GET', '/alerts?status=resolved', { token: tokens.admin.token });
    const mine = resolved.data.data.find((a) => a._id === alert._id);
    expect(mine).toBeTruthy();
    expect(mine.resolutionAction).toBe('dismissed');
  });

  test('S2-API-09 alert endpoints reject unauthenticated and patient requests', async () => {
    const noTokenGet = await request('GET', '/alerts');
    expect(noTokenGet.status).toBe(401);
    expect(noTokenGet.data).toEqual({ error: 'No token provided' });

    const badToken = await request('GET', '/alerts', { token: 'invalid.token.value' });
    expect(badToken.status).toBe(401);
    expect(badToken.data).toEqual({ error: 'Invalid or expired token' });

    const noTokenAck = await request('PUT', `/alerts/${UNKNOWN_ID}/acknowledge`, { body: {} });
    expect(noTokenAck.status).toBe(401);
    expect(noTokenAck.data).toEqual({ error: 'No token provided' });

    const noTokenResolve = await request('PUT', `/alerts/${UNKNOWN_ID}/resolve`, { body: { action: 'contacted' } });
    expect(noTokenResolve.status).toBe(401);
    expect(noTokenResolve.data).toEqual({ error: 'No token provided' });

    const patientGet = await request('GET', '/alerts', { token: tokens.patient.token });
    expect(patientGet.status).toBe(403);
    expect(patientGet.data).toEqual({ error: 'Forbidden' });

    const patientAck = await request('PUT', `/alerts/${UNKNOWN_ID}/acknowledge`, {
      token: tokens.patient.token,
      body: {},
    });
    expect(patientAck.status).toBe(403);
    expect(patientAck.data).toEqual({ error: 'Forbidden' });

    const patientResolve = await request('PUT', `/alerts/${UNKNOWN_ID}/resolve`, {
      token: tokens.patient.token,
      body: { action: 'contacted' },
    });
    expect(patientResolve.status).toBe(403);
    expect(patientResolve.data).toEqual({ error: 'Forbidden' });
  });

  test('S2-API-10 physio can resolve a non-clinical alert and resolve works on an acknowledged alert', async () => {
    const { alert } = await makeAlert(tokens, { balanceBefore: 3 });
    const ack = await request('PUT', `/alerts/${alert._id}/acknowledge`, { token: tokens.admin.token, body: {} });
    expect(ack.status).toBe(200);
    expect(ack.data.data.status).toBe('acknowledged');

    const resolve = await request('PUT', `/alerts/${alert._id}/resolve`, {
      token: tokens.physio.token,
      body: { action: 'contacted' },
    });
    expect(resolve.status).toBe(200);
    expect(resolve.data.success).toBe(true);
    expect(resolve.data.data.status).toBe('resolved');
    expect(resolve.data.data.resolutionAction).toBe('contacted');
    expect(String(resolve.data.data.resolvedBy)).toBe(String(tokens.physio.user.id));

    const active = await request('GET', '/alerts?status=active', { token: tokens.admin.token });
    expect(active.data.data.map((a) => a._id)).not.toContain(alert._id);
    const resolved = await request('GET', '/alerts?status=resolved', { token: tokens.admin.token });
    expect(resolved.data.data.map((a) => a._id)).toContain(alert._id);
  });
});
