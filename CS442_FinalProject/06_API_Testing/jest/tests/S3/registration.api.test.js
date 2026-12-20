/**
 * S3-M1 — Patient Registration & Validation (API, Jest + built-in fetch)
 * Cases: S3-API-01 … S3-API-10
 */
const {
  request, login, SEED, createPatient, createStaff, uniquePhone, getPatient, searchPatients,
} = require('../../helpers');

const OBJ_ID = /^[a-f0-9]{24}$/;
const UNKNOWN_ID = '507f1f77bcf86cd799439011';

describe('S3-M1 Patient Registration & Validation — API', () => {
  let admin;
  let receptionist;
  let physio;
  let patient;

  beforeAll(async () => {
    admin = await login(SEED.admin);
    receptionist = await login(SEED.receptionist);
    physio = await login(SEED.physio);
    patient = await login(SEED.ahmed);
  });

  test('S3-API-01 POST /api/patients minimal payload returns 201 with full patient shape and defaults', async () => {
    const phone = uniquePhone('015');
    const res = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Minimal', phone, password: 'Patient@123' },
    });
    expect(res.status).toBe(201);
    const p = res.data;
    expect(p._id).toMatch(OBJ_ID);
    expect(p.id).toBe(p._id);
    expect(p.name).toBe('S3 API Minimal');
    expect(p.phone).toBe(phone);
    expect(p.userId).toMatch(OBJ_ID);
    expect(p.status).toBe('active');
    expect(p.sessionBalance).toBe(0);
    expect(p.balanceAlert).toBe('critical');
    expect(p.qrCode).toMatch(/^data:image\/png;base64,/);
    expect(p.weeklySchedule).toEqual([]);
    for (const field of ['address', 'age', 'job', 'referringDoctor', 'injuryDescription', 'companyId', 'contractId', 'selfPayPrice', 'maxSessionsPerDay', 'maxSessionsPerWeek', 'maxSessionsPerMonth']) {
      expect(p[field]).toBeNull();
    }
  });

  test('S3-API-02 Full profile persists all fields and ignores client-supplied status/sessionBalance/qrCode', async () => {
    const phone = uniquePhone('012');
    const body = {
      name: 'S3 API Full Profile', phone, password: 'Patient@123',
      age: 42, job: 'Teacher', address: 'Alexandria', referringDoctor: 'Dr. S3', injuryDescription: 'Shoulder pain',
      selfPayPrice: 350, weeklySchedule: ['Sunday', 'Tuesday', 'Thursday'],
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 18,
      status: 'discharged', sessionBalance: 50, qrCode: 'fake-qr', balanceAlert: 'warning',
    };
    const res = await request('POST', '/patients', { token: admin.token, body });
    expect(res.status).toBe(201);
    // Server-controlled fields cannot be set by the client
    expect(res.data.status).toBe('active');
    expect(res.data.sessionBalance).toBe(0);
    expect(res.data.balanceAlert).toBe('critical');
    expect(res.data.qrCode).toMatch(/^data:image\/png;base64,/);
    expect(res.data.qrCode).not.toBe('fake-qr');

    const detail = await getPatient(admin.token, res.data._id);
    expect(detail.status).toBe(200);
    expect(detail.data).toMatchObject({
      name: 'S3 API Full Profile', phone, age: 42, job: 'Teacher', address: 'Alexandria',
      referringDoctor: 'Dr. S3', injuryDescription: 'Shoulder pain', selfPayPrice: 350,
      weeklySchedule: ['Sunday', 'Tuesday', 'Thursday'],
      maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 18,
      status: 'active', sessionBalance: 0, balanceAlert: 'critical',
    });
    expect(Array.isArray(detail.data.attendanceHistory)).toBe(true);
  });

  test('S3-API-03 Phone normalization accepts +20 international and spaced/dashed local formats and dedupes them', async () => {
    const local1 = uniquePhone('011');
    const intl = `+20 ${local1.slice(1, 3)} ${local1.slice(3, 7)} ${local1.slice(7)}`;
    const r1 = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Intl Phone', phone: intl, password: 'Patient@123' },
    });
    expect(r1.status).toBe(201);
    expect(r1.data.phone).toBe(local1);

    const local2 = uniquePhone('012');
    const spaced = `${local2.slice(0, 3)} ${local2.slice(3, 7)} ${local2.slice(7)}`;
    const r2 = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Spaced Phone', phone: spaced, password: 'Patient@123' },
    });
    expect(r2.status).toBe(201);
    expect(r2.data.phone).toBe(local2);

    // Duplicate check uses the normalized number; the international form conflicts with local
    const dup = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Intl Dup', phone: intl, password: 'Patient@123' },
    });
    expect(dup.status).toBe(409);
    expect(dup.data).toEqual({ error: 'duplicate_phone', message: 'Phone number already exists' });

    const loginLocal = await request('POST', '/auth/login', { body: { phone: local1, password: 'Patient@123' } });
    expect(loginLocal.status).toBe(200);
    expect(loginLocal.data.user.role).toBe('patient');
  });

  test('S3-API-04 Password BVA: 7 characters returns 400 and does not consume the phone; 8 characters returns 201', async () => {
    const phone7 = uniquePhone('015');
    const r7 = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Pw7', phone: phone7, password: '1234567' },
    });
    expect(r7.status).toBe(400);
    expect(r7.data.error).toMatch(/User validation failed: password/);
    expect(r7.data.error).toMatch(/shorter than the minimum allowed length \(8\)/);
    const check7 = await request('GET', `/patients/check-phone?phone=${phone7}`, { token: admin.token });
    expect(check7.status).toBe(200);
    expect(check7.data).toEqual({ duplicate: false });

    const phone8 = uniquePhone('015');
    const r8 = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Pw8', phone: phone8, password: '12345678' },
    });
    expect(r8.status).toBe(201);
    expect(r8.data.phone).toBe(phone8);
    const login8 = await request('POST', '/auth/login', { body: { phone: phone8, password: '12345678' } });
    expect(login8.status).toBe(200);
    expect(login8.data.user.role).toBe('patient');
  });

  test('S3-API-05 Duplicate phone of an existing patient or staff user returns 409 duplicate_phone', async () => {
    const existing = await createPatient(admin.token, { name: 'S3 API Dup Source' });
    const dupPatient = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Dup Copy', phone: existing.phone, password: 'Patient@123' },
    });
    expect(dupPatient.status).toBe(409);
    expect(dupPatient.data).toEqual({ error: 'duplicate_phone', message: 'Phone number already exists' });

    const staff = await createStaff(admin.token, { role: 'receptionist' });
    const dupStaff = await request('POST', '/patients', {
      token: receptionist.token,
      body: { name: 'S3 API Dup Staff', phone: staff.phone, password: 'Patient@123' },
    });
    expect(dupStaff.status).toBe(409);
    expect(dupStaff.data).toEqual({ error: 'duplicate_phone', message: 'Phone number already exists' });
  });

  test('S3-API-06 POST /api/patients/force creates fresh phone with receptionist, but duplicate phone hits E11000 defect', async () => {
    const fresh = uniquePhone('015');
    const ok = await request('POST', '/patients/force', {
      token: receptionist.token,
      body: { name: 'S3 API Force Fresh', phone: fresh, password: 'Patient@123' },
    });
    expect(ok.status).toBe(201);
    expect(ok.data.phone).toBe(fresh);
    expect(ok.data.status).toBe('active');

    const existing = await createPatient(admin.token, { name: 'S3 API Force Target' });
    // DEFECT: forceCreate skips the pre-check but the unique index on users.phone still rejects the insert.
    const dup = await request('POST', '/patients/force', {
      token: admin.token,
      body: { name: 'S3 API Force Dup', phone: existing.phone, password: 'Patient@123', forceCreate: true },
    });
    expect(dup.status).toBe(400);
    expect(typeof dup.data.error).toBe('string');
    expect(dup.data.error).toMatch(/E11000 duplicate key error collection/);
    expect(dup.data.error).toMatch(/users index: phone_1/);

    const list = await searchPatients(admin.token, `?search=${existing.phone}`);
    expect(list.status).toBe(200);
    const samePhone = list.data.filter((p) => p.phone === existing.phone);
    expect(samePhone.length).toBe(1);
    expect(samePhone[0]._id).toBe(existing.id);
  });

  test('S3-API-07 Invalid phone formats are rejected with 400 Invalid phone number format', async () => {
    const invalidPhones = [
      '12345',
      '0100000000',       // 10 digits: one short
      '010000000000',     // 12 digits: one long
      '01612345678',      // prefix 016 not allowed
      '0123456789a',      // non-digit
      '+971501234567',    // non-Egyptian country code
      '',                 // empty string
      12345,              // non-string
      undefined,          // missing
    ];
    for (const phone of invalidPhones) {
      const body = { name: 'S3 API Bad Phone', password: 'Patient@123' };
      if (phone !== undefined) body.phone = phone;
      const res = await request('POST', '/patients', { token: admin.token, body });
      expect({ phone, status: res.status }).toEqual({ phone, status: 400 });
      expect(res.data.error).toBe('Invalid phone number format');
    }
  });

  test('S3-API-08 Validation negatives: missing name rolls back user transaction; missing password, bad enum and bad casts return 400', async () => {
    const phone = uniquePhone('015');
    const noName = await request('POST', '/patients', {
      token: admin.token,
      body: { phone, password: 'Patient@123' },
    });
    expect(noName.status).toBe(400);
    expect(noName.data.error).toMatch(/Patient validation failed: name/);

    // Transaction rollback: failed Patient insert must not leave the User behind
    const check = await request('GET', `/patients/check-phone?phone=${phone}`, { token: admin.token });
    expect(check.status).toBe(200);
    expect(check.data).toEqual({ duplicate: false });
    const retry = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Retry Rollback', phone, password: 'Patient@123' },
    });
    expect(retry.status).toBe(201);
    expect(retry.data.phone).toBe(phone);

    const phone2 = uniquePhone('015');
    const noPw = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API No Password', phone: phone2 },
    });
    expect(noPw.status).toBe(400);
    expect(noPw.data.error).toMatch(/User validation failed: password/);
    const emptyPw = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Empty Password', phone: phone2, password: '' },
    });
    expect(emptyPw.status).toBe(400);
    expect(emptyPw.data.error).toMatch(/password/);

    const badSched = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Bad Schedule', phone: uniquePhone('015'), password: 'Patient@123', weeklySchedule: ['Funday'] },
    });
    expect(badSched.status).toBe(400);
    expect(badSched.data.error).toMatch(/is not a valid enum value/);

    const badAge = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Bad Age', phone: uniquePhone('015'), password: 'Patient@123', age: 'abc' },
    });
    expect(badAge.status).toBe(400);
    expect(badAge.data.error).toMatch(/Cast to Number failed/);

    const badCompany = await request('POST', '/patients', {
      token: admin.token,
      body: { name: 'S3 API Bad Company', phone: uniquePhone('015'), password: 'Patient@123', companyId: 'zzz' },
    });
    expect(badCompany.status).toBe(400);
    expect(badCompany.data.error).toMatch(/Cast to ObjectId failed/);
  });

  test('S3-API-09 Numeric validation gap: negative numbers are accepted, JSON 0 is stored as null', async () => {
    const negPhone = uniquePhone('015');
    // DEFECT/GAP: no min validation on age, selfPayPrice or session limits.
    const neg = await request('POST', '/patients', {
      token: admin.token,
      body: {
        name: 'S3 API Negative Numbers', phone: negPhone, password: 'Patient@123',
        age: -5, selfPayPrice: -100, maxSessionsPerDay: -1, maxSessionsPerWeek: -2, maxSessionsPerMonth: -3,
      },
    });
    expect(neg.status).toBe(201);
    expect(neg.data.age).toBe(-5);
    expect(neg.data.selfPayPrice).toBe(-100);
    expect(neg.data.maxSessionsPerDay).toBe(-1);
    expect(neg.data.maxSessionsPerWeek).toBe(-2);
    expect(neg.data.maxSessionsPerMonth).toBe(-3);

    const zeroPhone = uniquePhone('015');
    // QUIRK: service uses `data.field || null`, so numeric 0 becomes null.
    const zero = await request('POST', '/patients', {
      token: admin.token,
      body: {
        name: 'S3 API Zero Numbers', phone: zeroPhone, password: 'Patient@123',
        age: 0, selfPayPrice: 0, maxSessionsPerDay: 0, maxSessionsPerWeek: 0, maxSessionsPerMonth: 0,
      },
    });
    expect(zero.status).toBe(201);
    expect(zero.data.age).toBeNull();
    expect(zero.data.selfPayPrice).toBeNull();
    expect(zero.data.maxSessionsPerDay).toBeNull();
    expect(zero.data.maxSessionsPerWeek).toBeNull();
    expect(zero.data.maxSessionsPerMonth).toBeNull();
  });

  test('S3-API-10 Auth/RBAC matrix for create, force and check-phone endpoints', async () => {
    const postCases = [
      ['no token', undefined, 401, 'No token provided'],
      ['bad token', 'not.a.valid.token', 401, 'Invalid or expired token'],
      ['physio', physio.token, 403, 'Forbidden'],
      ['patient', patient.token, 403, 'Forbidden'],
      ['receptionist', receptionist.token, 201, null],
      ['admin', admin.token, 201, null],
    ];
    for (const [label, token, expectedStatus, expectedError] of postCases) {
      const res = await request('POST', '/patients', {
        token,
        body: { name: `S3 API RBAC ${label}`, phone: uniquePhone('015'), password: 'Patient@123' },
      });
      expect({ label, status: res.status }).toEqual({ label, status: expectedStatus });
      if (expectedError) {
        expect(res.data.error).toBe(expectedError);
      } else {
        expect(res.data._id).toMatch(OBJ_ID);
      }
    }

    const forcePhysio = await request('POST', '/patients/force', {
      token: physio.token,
      body: { name: 'S3 API Force Physio', phone: uniquePhone('015'), password: 'Patient@123' },
    });
    expect(forcePhysio.status).toBe(403);
    expect(forcePhysio.data.error).toBe('Forbidden');
    const forceNoAuth = await request('POST', '/patients/force', {
      body: { name: 'S3 API Force NoAuth', phone: uniquePhone('015'), password: 'Patient@123' },
    });
    expect(forceNoAuth.status).toBe(401);
    expect(forceNoAuth.data.error).toBe('No token provided');

    // check-phone variants
    const existing = await createPatient(admin.token, { name: 'S3 API Check Phone Fixture' });
    const intl = `+20 ${existing.phone.slice(1, 3)} ${existing.phone.slice(3, 7)} ${existing.phone.slice(7)}`;
    const checkAdmin = await request('GET', `/patients/check-phone?phone=${existing.phone}`, { token: admin.token });
    expect(checkAdmin.status).toBe(200);
    expect(checkAdmin.data.duplicate).toBe(true);
    expect(checkAdmin.data.existingId).toMatch(OBJ_ID);
    const checkIntl = await request('GET', `/patients/check-phone?phone=${encodeURIComponent(intl)}`, { token: receptionist.token });
    expect(checkIntl.status).toBe(200);
    expect(checkIntl.data.duplicate).toBe(true);
    const checkUnknown = await request('GET', `/patients/check-phone?phone=${uniquePhone('015')}`, { token: admin.token });
    expect(checkUnknown.status).toBe(200);
    expect(checkUnknown.data).toEqual({ duplicate: false });
    const checkMissing = await request('GET', '/patients/check-phone', { token: admin.token });
    expect(checkMissing.status).toBe(200);
    expect(checkMissing.data).toEqual({ duplicate: false });
    const checkInvalid = await request('GET', '/patients/check-phone?phone=abc', { token: admin.token });
    expect(checkInvalid.status).toBe(200);
    expect(checkInvalid.data).toEqual({ duplicate: false });

    // check-phone RBAC
    expect((await request('GET', `/patients/check-phone?phone=${existing.phone}`, { token: physio.token })).status).toBe(403);
    expect((await request('GET', `/patients/check-phone?phone=${existing.phone}`, { token: patient.token })).status).toBe(403);
    expect((await request('GET', `/patients/check-phone?phone=${existing.phone}`)).status).toBe(401);
  });
});
