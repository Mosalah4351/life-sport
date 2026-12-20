/**
 * S1-M2 — Self-Service Password Change & Session Security (User Authentication)
 * API cases S1-API-11 … S1-API-20
 */
const {
  SEED, request, login, createStaff, setStaffActive,
} = require('../../helpers');

describe('S1-M2 Password Change & Session Security — API', () => {
  let adminToken;

  beforeAll(async () => {
    const admin = await login(SEED.admin);
    adminToken = admin.token;
  });

  test('S1-API-11 Change password succeeds; old password fails and the new password logs in', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const res = await request('POST', '/auth/change-password', {
      token: auth.token, body: { currentPassword: 'Staff@1234', newPassword: 'Newpass@123' },
    });
    expect(res.status).toBe(200);
    expect(res.data).toEqual({ success: true });
    expect(res.setCookies.length).toBe(0);
    const oldLogin = await request('POST', '/auth/login', { body: { phone: staff.phone, password: 'Staff@1234' } });
    expect(oldLogin.status).toBe(500);
    expect(oldLogin.data).toEqual({ error: 'Invalid phone number or password' });
    const newLogin = await request('POST', '/auth/login', { body: { phone: staff.phone, password: 'Newpass@123' } });
    expect(newLogin.status).toBe(200);
    expect(newLogin.data.user.role).toBe('receptionist');
  });

  test('S1-API-12 Missing or malformed Authorization header is rejected with 401', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const body = { currentPassword: 'Staff@1234', newPassword: 'Newpass@123' };
    const variants = [
      {},
      { headers: { Authorization: `Token ${auth.token}` } },
      { headers: { Authorization: 'Bearer' } },
    ];
    for (const extra of variants) {
      const res = await request('POST', '/auth/change-password', { body, ...extra });
      expect(res.status).toBe(401);
      expect(res.data).toEqual({ error: 'No token provided' });
    }
  });

  test('S1-API-13 Garbage, tampered and refresh tokens are rejected as access tokens', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const body = { currentPassword: 'Staff@1234', newPassword: 'Newpass@123' };
    const garbage = await request('POST', '/auth/change-password', { token: 'abc.def.ghi', body });
    expect(garbage.status).toBe(401);
    expect(garbage.data).toEqual({ error: 'Invalid or expired token' });

    const last = auth.token.slice(-1);
    const tampered = `${auth.token.slice(0, -1)}${last === 'a' ? 'b' : 'a'}`;
    const tamperedRes = await request('POST', '/auth/change-password', { token: tampered, body });
    expect(tamperedRes.status).toBe(401);
    expect(tamperedRes.data).toEqual({ error: 'Invalid or expired token' });

    const refreshJwt = auth.cookie.split('=')[1];
    expect(refreshJwt.split('.').length).toBe(3);
    const refreshAsBearer = await request('POST', '/auth/change-password', { token: refreshJwt, body });
    expect(refreshAsBearer.status).toBe(401);
    expect(refreshAsBearer.data).toEqual({ error: 'User not found' });
  });

  test('S1-API-14 Missing or empty current/new password fields return the required-fields error', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const bodies = [{}, { currentPassword: 'Staff@1234' }, { newPassword: 'Newpass@123' }, { currentPassword: '', newPassword: '' }];
    for (const body of bodies) {
      const res = await request('POST', '/auth/change-password', { token: auth.token, body });
      expect(res.status).toBe(500);
      expect(res.data).toEqual({ error: 'Current password and new password are required' });
    }
  });

  test('S1-API-15 Wrong current password fails without locking the account', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    for (let i = 0; i < 3; i += 1) {
      const res = await request('POST', '/auth/change-password', {
        token: auth.token, body: { currentPassword: 'WrongPass@1', newPassword: 'Newpass@123' },
      });
      expect(res.status).toBe(500);
      expect(res.data).toEqual({ error: 'Current password is incorrect' });
    }
    const stillWorks = await request('POST', '/auth/login', { body: { phone: staff.phone, password: staff.password } });
    expect(stillWorks.status).toBe(200);
  });

  test('S1-API-16 Password-length BVA: 5/6/7 characters fail, 8 characters succeed', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const five = await request('POST', '/auth/change-password', {
      token: auth.token, body: { currentPassword: 'Staff@1234', newPassword: 'Ab@12' },
    });
    expect(five.status).toBe(500);
    expect(five.data).toEqual({ error: 'New password must be at least 6 characters' });

    for (const candidate of ['Ab@123', 'Ab@1234']) {
      const res = await request('POST', '/auth/change-password', {
        token: auth.token, body: { currentPassword: 'Staff@1234', newPassword: candidate },
      });
      expect(res.status).toBe(500);
      expect(res.data.error).toContain('shorter than the minimum allowed length (8)');
      expect(res.data.error).toContain(candidate);
    }

    const eight = await request('POST', '/auth/change-password', {
      token: auth.token, body: { currentPassword: 'Staff@1234', newPassword: 'Ab@12345' },
    });
    expect(eight.status).toBe(200);
    expect(eight.data).toEqual({ success: true });
    const newLogin = await request('POST', '/auth/login', { body: { phone: staff.phone, password: 'Ab@12345' } });
    expect(newLogin.status).toBe(200);
  });

  test('S1-API-17 A still-valid access token of a deactivated user gets 403', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const upd = await setStaffActive(adminToken, staff.id, false);
    expect(upd.status).toBe(200);
    const res = await request('POST', '/auth/change-password', {
      token: auth.token, body: { currentPassword: 'Staff@1234', newPassword: 'Newpass@123' },
    });
    expect(res.status).toBe(403);
    expect(res.data).toEqual({ error: 'Account is inactive. Please contact an administrator.' });
  });

  test('S1-API-18 Password change revokes all refresh sessions while access tokens remain valid', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const account = { phone: staff.phone, password: staff.password };
    const first = await login(account);
    const second = await login(account);
    const changed = await request('POST', '/auth/change-password', {
      token: first.token, body: { currentPassword: staff.password, newPassword: 'Newpass@123' },
    });
    expect(changed.status).toBe(200);
    for (const session of [first, second]) {
      const refresh = await request('POST', '/auth/refresh', { body: {}, cookie: session.cookie });
      expect(refresh.status).toBe(500);
      expect(refresh.data).toEqual({ error: 'Invalid or expired refresh token' });
    }
    const access1 = await request('GET', '/patients', { token: first.token });
    const access2 = await request('GET', '/patients', { token: second.token });
    expect(access1.status).toBe(200);
    expect(access2.status).toBe(200);
  });

  test('S1-API-19 Refresh endpoint contract: cookie required, not rotated, inactive user refused', async () => {
    const noCookie = await request('POST', '/auth/refresh', { body: {} });
    expect(noCookie.status).toBe(401);
    expect(noCookie.data).toEqual({ error: 'Refresh token required' });

    const staffA = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const authA = await login({ phone: staffA.phone, password: staffA.password });
    for (let i = 0; i < 2; i += 1) {
      const refreshed = await request('POST', '/auth/refresh', { body: {}, cookie: authA.cookie });
      expect(refreshed.status).toBe(200);
      expect(refreshed.data.accessToken).toBeTruthy();
      expect(refreshed.data.user.phone).toBe(staffA.phone);
      expect(refreshed.setCookies.length).toBe(0);
    }

    const malformed = await request('POST', '/auth/refresh', { body: {}, cookie: 'refreshToken=abc' });
    expect(malformed.status).toBe(500);
    expect(malformed.data).toEqual({ error: 'Invalid or expired refresh token' });

    const staffB = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const authB = await login({ phone: staffB.phone, password: staffB.password });
    await setStaffActive(adminToken, staffB.id, false);
    const inactive = await request('POST', '/auth/refresh', { body: {}, cookie: authB.cookie });
    expect(inactive.status).toBe(500);
    expect(inactive.data).toEqual({ error: 'User not found or inactive' });
  });

  test('S1-API-20 Logout clears the cookie, revokes refresh, is idempotent and leaves access tokens valid', async () => {
    const staff = await createStaff(adminToken, { role: 'receptionist', password: 'Staff@1234' });
    const auth = await login({ phone: staff.phone, password: staff.password });
    const logout = await request('POST', '/auth/logout', { cookie: auth.cookie });
    expect(logout.status).toBe(200);
    expect(logout.data).toEqual({ success: true });
    const clearing = logout.setCookies.find((c) => c.startsWith('refreshToken='));
    expect(clearing).toBeTruthy();
    expect(clearing).toMatch(/Expires=Thu, 01 Jan 1970/i);
    expect(clearing).toMatch(/HttpOnly/i);

    const replayRefresh = await request('POST', '/auth/refresh', { body: {}, cookie: auth.cookie });
    expect(replayRefresh.status).toBe(500);
    expect(replayRefresh.data).toEqual({ error: 'Invalid or expired refresh token' });

    const replayLogout = await request('POST', '/auth/logout', { cookie: auth.cookie });
    expect(replayLogout.status).toBe(200);
    expect(replayLogout.data).toEqual({ success: true });
    const noCookieLogout = await request('POST', '/auth/logout', {});
    expect(noCookieLogout.status).toBe(200);
    expect(noCookieLogout.data).toEqual({ success: true });

    const accessStillValid = await request('GET', '/patients', { token: auth.token });
    expect(accessStillValid.status).toBe(200);
  });
});
