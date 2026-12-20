/**
 * S3-M2 — Patient Search & Status Filtering (API, Jest + built-in fetch)
 * Cases: S3-API-11 … S3-API-20
 */
const {
  request, login, SEED, createPatient, uniquePhone, searchPatients, getPatient, setPatientStatus, updatePatient, addBalance,
} = require('../../helpers');

const UNKNOWN_ID = '507f1f77bcf86cd799439011';

describe('S3-M2 Patient Search & Status Filtering — API', () => {
  let admin;
  let receptionist;
  let physio;
  let patient;
  let tag;
  let companyId;
  let companyName;
  let fA;
  let fB;
  let fC;
  let fD;

  const q = (value) => encodeURIComponent(value);
  const fixtureIds = () => [fA.id, fB.id, fC.id, fD.id];
  const hasFixture = (rows, fixture) => rows.some((p) => p._id === fixture.id);

  beforeAll(async () => {
    admin = await login(SEED.admin);
    receptionist = await login(SEED.receptionist);
    physio = await login(SEED.physio);
    patient = await login(SEED.ahmed);

    const companies = await request('GET', '/companies', { token: admin.token });
    expect(companies.status).toBe(200);
    expect(Array.isArray(companies.data)).toBe(true);
    expect(companies.data.length).toBeGreaterThan(0);
    companyId = companies.data[0]._id;
    companyName = companies.data[0].name;

    tag = `S3A${Date.now().toString(36).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
    const mk = (suffix, overrides = {}) => createPatient(admin.token, { name: `${tag} ${suffix}`, ...overrides });

    fA = await mk('Alpha', {
      age: 31, job: 'Accountant', address: 'Cairo', referringDoctor: 'Dr. S3 Therapist',
      injuryDescription: 'S3 knee injury', selfPayPrice: 200,
    });
    fB = await mk('Bravo', { age: 28, selfPayPrice: 150 });
    fC = await mk('Charlie', { age: 35, selfPayPrice: 175 });
    fD = await mk('Echo', { age: 40, companyId, contractId: null, selfPayPrice: null, injuryDescription: `Knee-${tag}` });

    expect((await setPatientStatus(admin.token, fB.id, 'on_hold')).status).toBe(200);
    expect((await setPatientStatus(admin.token, fC.id, 'discharged')).status).toBe(200);
    const bal = await addBalance(admin.token, fA.id, 1, 'add'); // balance 1 -> balanceAlert 'warning'
    expect(bal.status).toBe(200);
  });

  test('S3-API-11 GET /api/patients returns array shape, createdAt-desc sort, populated company and balanceAlert', async () => {
    const res = await searchPatients(admin.token);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data)).toBe(true);
    expect(res.data.length).toBeGreaterThanOrEqual(4);

    for (const p of res.data) {
      expect(p._id).toMatch(/^[a-f0-9]{24}$/);
      expect(p.id).toBe(p._id);
      expect(p).toHaveProperty('balanceAlert');
      expect(p).toHaveProperty('companyId');
      expect(p).toHaveProperty('status');
    }
    // Newest first across the whole list
    for (let i = 1; i < res.data.length; i += 1) {
      const prev = new Date(res.data[i - 1].createdAt).getTime();
      const cur = new Date(res.data[i].createdAt).getTime();
      expect(prev).toBeGreaterThanOrEqual(cur);
    }

    const byId = Object.fromEntries(res.data.map((p) => [p._id, p]));
    expect(byId[fA.id]).toBeDefined();
    expect(byId[fB.id]).toBeDefined();
    expect(byId[fC.id]).toBeDefined();
    expect(byId[fD.id]).toBeDefined();

    expect(byId[fA.id]).toMatchObject({
      name: `${tag} Alpha`, phone: fA.phone, age: 31, job: 'Accountant', address: 'Cairo',
      referringDoctor: 'Dr. S3 Therapist', injuryDescription: 'S3 knee injury', selfPayPrice: 200,
      status: 'active', sessionBalance: 1, balanceAlert: 'warning', companyId: null,
    });
    expect(byId[fB.id]).toMatchObject({ status: 'on_hold', sessionBalance: 0, balanceAlert: 'critical' });
    expect(byId[fC.id]).toMatchObject({ status: 'discharged', sessionBalance: 0, balanceAlert: 'critical' });
    // Populated company (name only) on a corporate patient
    expect(byId[fD.id].companyId).toEqual({ _id: companyId, name: companyName });
    expect(byId[fD.id].balanceAlert).toBe('critical');
  });

  test('S3-API-12 Name search matches case-insensitive substrings', async () => {
    const one = await searchPatients(admin.token, `?search=${q(`${tag.toLowerCase()} ALPHA`)}`);
    expect(one.status).toBe(200);
    expect(one.data.map((p) => p._id)).toEqual([fA.id]);

    const all = await searchPatients(admin.token, `?search=${q(tag.toLowerCase())}`);
    expect(all.status).toBe(200);
    expect(all.data.length).toBe(4);
    expect(new Set(all.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));
    // Fixture-only results stay sorted newest first
    for (let i = 1; i < all.data.length; i += 1) {
      expect(new Date(all.data[i - 1].createdAt).getTime()).toBeGreaterThanOrEqual(new Date(all.data[i].createdAt).getTime());
    }
  });

  test('S3-API-13 Phone search matches full number and partial digit fragments', async () => {
    const full = await searchPatients(admin.token, `?search=${fB.phone}`);
    expect(full.status).toBe(200);
    expect(full.data.map((p) => p._id)).toEqual([fB.id]);

    const partial = fC.phone.slice(1); // 10 of 11 digits
    const part = await searchPatients(admin.token, `?search=${partial}`);
    expect(part.status).toBe(200);
    expect(hasFixture(part.data, fC)).toBe(true);
    for (const p of part.data) {
      const matchesName = (p.name || '').toLowerCase().includes(partial.toLowerCase());
      expect(matchesName || p.phone.includes(partial)).toBe(true);
    }
    expect(hasFixture(part.data, fA)).toBe(false);
    expect(hasFixture(part.data, fB)).toBe(false);
    expect(hasFixture(part.data, fD)).toBe(false);
  });

  test('S3-API-14 Regex metacharacters in search are escaped and matched literally', async () => {
    const anchored = await searchPatients(admin.token, `?search=${q(`^${tag}`)}`);
    expect(anchored.status).toBe(200);
    expect(anchored.data).toEqual([]);

    const wildcard = await searchPatients(admin.token, `?search=${q(`${tag}.*`)}`);
    expect(wildcard.status).toBe(200);
    expect(wildcard.data).toEqual([]);

    const dotStar = await searchPatients(admin.token, `?search=${q('.*')}`);
    expect(dotStar.status).toBe(200);
    expect(hasFixture(dotStar.data, fA)).toBe(false);
    expect(hasFixture(dotStar.data, fB)).toBe(false);
    expect(hasFixture(dotStar.data, fC)).toBe(false);
    expect(hasFixture(dotStar.data, fD)).toBe(false);

    // Sanity check: the plain tag does match all four fixtures (so the patterns above would have matched as regexes)
    const sanity = await searchPatients(admin.token, `?search=${q(tag)}`);
    expect(sanity.status).toBe(200);
    expect(new Set(sanity.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));
  });

  test('S3-API-15 Search is not trimmed and only searches name/phone (not diagnosis, doctor, job or address)', async () => {
    const leading = await searchPatients(admin.token, `?search=${q(` ${tag}`)}`);
    expect(leading.status).toBe(200);
    expect(leading.data).toEqual([]);

    const trailing = await searchPatients(admin.token, `?search=${q(`${tag} `)}`);
    expect(trailing.status).toBe(200);
    expect(new Set(trailing.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));

    for (const term of ['S3 knee injury', `Knee-${tag}`, 'Dr. S3 Therapist', 'Accountant', 'Cairo']) {
      const res = await searchPatients(admin.token, `?search=${q(term)}`);
      expect(res.status).toBe(200);
      expect(res.data.some((p) => fixtureIds().includes(p._id))).toBe(false);
    }
  });

  test('S3-API-16 Status filters active, on_hold and discharged combine with search', async () => {
    const active = await searchPatients(admin.token, `?search=${q(tag)}&status=active`);
    expect(active.status).toBe(200);
    expect(new Set(active.data.map((p) => p._id))).toEqual(new Set([fA.id, fD.id]));
    expect(active.data.every((p) => p.status === 'active')).toBe(true);

    const hold = await searchPatients(admin.token, `?search=${q(tag)}&status=on_hold`);
    expect(hold.status).toBe(200);
    expect(hold.data.map((p) => p._id)).toEqual([fB.id]);

    const disch = await searchPatients(admin.token, `?search=${q(tag)}&status=discharged`);
    expect(disch.status).toBe(200);
    expect(disch.data.map((p) => p._id)).toEqual([fC.id]);

    // Unscoped status filter still never leaks another status
    for (const status of ['active', 'on_hold', 'discharged']) {
      const res = await searchPatients(admin.token, `?status=${status}`);
      expect(res.status).toBe(200);
      expect(res.data.every((p) => p.status === status)).toBe(true);
    }
    const allHold = await searchPatients(admin.token, '?status=on_hold');
    expect(hasFixture(allHold.data, fB)).toBe(true);
    expect(hasFixture(allHold.data, fA)).toBe(false);
  });

  test('S3-API-17 Status filter edge cases: invalid values and case variants yield empty; empty status applies no filter', async () => {
    for (const status of ['bogus', 'ACTIVE', 'Active', 'ON_HOLD', 'Discharged']) {
      const res = await searchPatients(admin.token, `?search=${q(tag)}&status=${status}`);
      expect({ status, http: res.status }).toEqual({ status, http: 200 });
      expect(res.data).toEqual([]);
    }
    const emptyStatus = await searchPatients(admin.token, `?search=${q(tag)}&status=`);
    expect(emptyStatus.status).toBe(200);
    expect(new Set(emptyStatus.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));
  });

  test('S3-API-18 Search and status combine with AND semantics; page/limit query params are ignored', async () => {
    const and = await searchPatients(admin.token, `?search=${q(tag)}&status=active`);
    expect(and.status).toBe(200);
    expect(new Set(and.data.map((p) => p._id))).toEqual(new Set([fA.id, fD.id]));
    expect(and.data.some((p) => p._id === fB.id || p._id === fC.id)).toBe(false);

    for (const params of ['page=1&limit=1', 'page=4&limit=2', 'limit=0', 'page=99&limit=1']) {
      const res = await searchPatients(admin.token, `?search=${q(tag)}&${params}`);
      expect({ params, http: res.status }).toEqual({ params, http: 200 });
      expect(new Set(res.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));
    }
  });

  test('S3-API-19 Search RBAC/auth matrix, detail errors and repeated search query error', async () => {
    const noToken = await searchPatients(undefined);
    expect(noToken.status).toBe(401);
    expect(noToken.data.error).toBe('No token provided');

    const badToken = await searchPatients('bad.token.value');
    expect(badToken.status).toBe(401);
    expect(badToken.data.error).toBe('Invalid or expired token');

    const asPatient = await searchPatients(patient.token);
    expect(asPatient.status).toBe(403);
    expect(asPatient.data.error).toBe('Forbidden');

    for (const [label, auth] of [['admin', admin], ['receptionist', receptionist], ['physio', physio]]) {
      const res = await searchPatients(auth.token, `?search=${q(tag)}`);
      expect({ label, http: res.status }).toEqual({ label, http: 200 });
      expect(new Set(res.data.map((p) => p._id))).toEqual(new Set(fixtureIds()));
    }

    const notFound = await getPatient(admin.token, UNKNOWN_ID);
    expect(notFound.status).toBe(404);
    expect(notFound.data.error).toBe('Patient not found');

    const malformed = await getPatient(admin.token, 'not-an-objectid');
    expect(malformed.status).toBe(500);
    expect(malformed.data.error).toMatch(/Cast to ObjectId failed/);

    // NEGATIVE: repeated query param becomes an array; service expects a string -> 500
    const repeated = await request('GET', '/patients?search=a&search=b', { token: admin.token });
    expect(repeated.status).toBe(500);
    expect(repeated.data.error).toBe('query.search.replace is not a function');

    const detailAsPhysio = await getPatient(physio.token, fA.id);
    expect(detailAsPhysio.status).toBe(200);
    expect(detailAsPhysio.data._id).toBe(fA.id);
  });

  test('S3-API-20 PATCH status transitions feed search filters; negatives and PATCH profile status-ignore verified', async () => {
    const t = await createPatient(admin.token, { name: `${tag} Transient`, selfPayPrice: 120 });
    const byStatus = (status) => searchPatients(admin.token, `?search=${t.phone}&status=${status}`);

    expect((await byStatus('active')).data.map((p) => p._id)).toEqual([t.id]);
    expect((await byStatus('on_hold')).data).toEqual([]);

    let patch = await setPatientStatus(admin.token, t.id, 'on_hold');
    expect(patch.status).toBe(200);
    expect(patch.data.status).toBe('on_hold');
    expect((await byStatus('on_hold')).data.map((p) => p._id)).toEqual([t.id]);
    expect((await byStatus('active')).data).toEqual([]);

    patch = await setPatientStatus(receptionist.token, t.id, 'discharged');
    expect(patch.status).toBe(200);
    expect(patch.data.status).toBe('discharged');
    expect((await byStatus('discharged')).data.map((p) => p._id)).toEqual([t.id]);
    expect((await byStatus('on_hold')).data).toEqual([]);

    patch = await setPatientStatus(admin.token, t.id, 'active');
    expect(patch.status).toBe(200);
    expect(patch.data.status).toBe('active');
    expect((await byStatus('active')).data.map((p) => p._id)).toEqual([t.id]);

    // Status transition negatives
    const badStatus = await setPatientStatus(admin.token, t.id, 'archived');
    expect(badStatus.status).toBe(400);
    expect(badStatus.data.error).toBe('Invalid status value');

    const missingStatus = await request('PATCH', `/patients/${t.id}/status`, { token: admin.token, body: {} });
    expect(missingStatus.status).toBe(400);
    expect(missingStatus.data.error).toBe('status is required');

    const unknown = await setPatientStatus(admin.token, UNKNOWN_ID, 'active');
    expect(unknown.status).toBe(404);
    expect(unknown.data.error).toBe('Patient not found');

    const physioPatch = await setPatientStatus(physio.token, t.id, 'discharged');
    expect(physioPatch.status).toBe(403);
    expect(physioPatch.data.error).toBe('Forbidden');

    const patientPatch = await setPatientStatus(patient.token, t.id, 'discharged');
    expect(patientPatch.status).toBe(403);

    // Failed transitions must not change state
    expect((await byStatus('active')).data.map((p) => p._id)).toEqual([t.id]);

    // PATCH /patients/:id only whitelists profile fields; status in the body is ignored
    const upd = await updatePatient(admin.token, t.id, { status: 'discharged', job: 'Driver' });
    expect(upd.status).toBe(200);
    expect(upd.data.status).toBe('active');
    expect(upd.data.job).toBe('Driver');
    expect((await byStatus('active')).data.map((p) => p._id)).toEqual([t.id]);
    expect((await byStatus('discharged')).data).toEqual([]);
  });
});
