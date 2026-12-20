/**
 * S1-M1 — Login & Account Lockout (User Authentication) — API cases S1-API-01 … S1-API-10
 */
const {
  SEED, request, login, createStaff, setStaffActive, nextXff,
} = require('../../helpers');

function decodeJwt(token) {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

describe('S1-M1 Login & Account Lockout — API', () => {
  let adminToken;

  beforeAll(async () => {
    const admin = await login(SEED.admin);
    adminToken = admin.token;
  });

  test('S1-API-01 Admin login returns the access-token/user contract and refresh cookie', async () => {
    const res = await request('POST', '/auth/login', { body: { phone: SEED.admin.phone, password: SEED.admin.password } });
    expect(res.status).toBe(200);
    expect(Object.keys(res.data).sort()).toEqual(['accessToken', 'user']);
    expect(res.data.user).toMatchObject({
      phone: SEED.admin.phone, role: 'admin', active: true, name: 'Mohamed Salah',
    });
    const claims = decodeJwt(res.data.accessToken);
    expect(claims.userId).toBe(res.data.user.id);
    expect(claims.role).toBe('admin');
    expect(claims.phone).toBe(SEED.admin.phone);
    expect(claims.exp - claims.iat).toBe(28800);
    const cookie = res.setCookies.find((c) => c.startsWith('refreshToken='));
    expect(cookie).toBeTruthy();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).toMatch(/Max-Age=604800/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
  });

  test('S1-API-02 Other roles and alternate phone notations return their normalised role and phone', async () => {
    const cases = [
      { body: { phone: '+201000000002', password: SEED.physio.password }, role: 'physio', phone: '01000000002' },
      { body: { phone: '0100 000 0003', password: SEED.receptionist.password }, role: 'receptionist', phone: '01000000003' },
      { body: { phone: '01112345678', password: SEED.ahmed.password }, role: 'patient', phone: '01112345678', name: 'Ahmed Mohamed Ali' },
    ];
    for (const c of cases) {
      const res = await request('POST', '/auth/login', { body: c.body });
      expect(res.status).toBe(200);
      expect(res.data.user.role).toBe(c.role);
      expect(res.data.user.phone).toBe(c.phone);
      expect(res.data.user.active).toBe(true);
      if (c.name) expect(res.data.user.name).toBe(c.name);
      expect(res.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(true);
    }
  });

  test('S1-API-03 Missing or empty required fields return 400', async () => {
    const bodies = [{}, { phone: SEED.admin.phone }, { password: SEED.admin.password }, { phone: '', password: '' }];
    for (const body of bodies) {
      const res = await request('POST', '/auth/login', { body });
      expect(res.status).toBe(400);
      expect(res.data).toEqual({ error: 'Phone number and password are required' });
      expect(res.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
    }
  });

  test('S1-API-04 Invalid phone formats are rejected with the format error', async () => {
    const phones = ['01312345678', '01612345678', '0101234567', '010123456789', 'abc', '   '];
    for (const phone of phones) {
      const res = await request('POST', '/auth/login', { body: { phone, password: 'Staff@1234' } });
      expect(res.status).toBe(500);
      expect(res.data).toEqual({ error: 'Invalid phone number format' });
      expect(res.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
    }
  });

  test('S1-API-05 Valid-format unregistered phone returns the generic invalid-credentials error', async () => {
    const res = await request('POST', '/auth/login', { body: { phone: '01099999999', password: 'Staff@1234' } });
    expect(res.status).toBe(500);
    expect(res.data).toEqual({ error: 'Invalid phone number or password' });
    expect(res.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
  });

  test('S1-API-06 One wrong password fails generically and the correct password still succeeds', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const bad = await request('POST', '/auth/login', { body: { phone: staff.phone, password: 'WrongPass@1' } });
    expect(bad.status).toBe(500);
    expect(bad.data).toEqual({ error: 'Invalid phone number or password' });
    expect(bad.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
    const good = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(good.status).toBe(200);
    expect(good.data.user.role).toBe('receptionist');
  });

  test('S1-API-07 Five wrong passwords lock the account; the sixth correct attempt is refused', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    for (let i = 1; i <= 5; i += 1) {
      const res = await request('POST', '/auth/login', { body: { phone: staff.phone, password: `BadPass@${i}` } });
      expect(res.status).toBe(500);
      expect(res.data).toEqual({ error: 'Invalid phone number or password' });
    }
    const locked = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(locked.status).toBe(500);
    expect(locked.data.error).toContain('Account locked. Please try again in 15 minutes');
    expect(locked.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
    const admin = await request('POST', '/auth/login', { body: { phone: SEED.admin.phone, password: SEED.admin.password } });
    expect(admin.status).toBe(200);
  });

  test('S1-API-08 Successful login resets the consecutive-failure counter', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    for (let i = 1; i <= 4; i += 1) {
      const res = await request('POST', '/auth/login', { body: { phone: staff.phone, password: `BadOne@${i}` } });
      expect(res.status).toBe(500);
    }
    const firstGood = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(firstGood.status).toBe(200);
    for (let i = 1; i <= 4; i += 1) {
      const res = await request('POST', '/auth/login', { body: { phone: staff.phone, password: `BadTwo@${i}` } });
      expect(res.status).toBe(500);
    }
    const secondGood = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(secondGood.status).toBe(200);
  });

  test('S1-API-09 Inactive staff: wrong password stays generic, correct password returns inactive', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const upd = await setStaffActive(adminToken, staff.id, false);
    expect(upd.status).toBe(200);
    const bad = await request('POST', '/auth/login', { body: { phone: staff.phone, password: 'WrongPass@1' } });
    expect(bad.status).toBe(500);
    expect(bad.data).toEqual({ error: 'Invalid phone number or password' });
    const inactive = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(inactive.status).toBe(500);
    expect(inactive.data.error).toContain('Account is inactive. Please contact an administrator.');
    expect(inactive.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
  });

  test('S1-API-10 Login limiter allows 20 attempts per IP bucket and rejects the 21st with 429', async () => {
    const xff = `10.99.${1 + Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;
    for (let i = 1; i <= 20; i += 1) {
      const res = await request('POST', '/auth/login', { body: {}, xff });
      expect(res.status).toBe(400);
    }
    const blocked = await request('POST', '/auth/login', {
      body: { phone: SEED.admin.phone, password: SEED.admin.password }, xff,
    });
    expect(blocked.status).toBe(429);
    expect(blocked.data).toEqual({ error: 'Too many login attempts. Please try again in 15 minutes.' });
    expect(blocked.setCookies.some((x) => x.startsWith('refreshToken='))).toBe(false);
    const otherBucket = await request('POST', '/auth/login', {
      body: { phone: SEED.admin.phone, password: SEED.admin.password }, xff: nextXff(),
    });
    expect(otherBucket.status).toBe(200);
  });
});
