/**
 * CS442 LifeSport API test helpers (Jest + built-in fetch, Node 18+).
 * All requests use a per-call X-Forwarded-For bucket so LifeSport's in-memory
 * rate limiters (100 req/min, 20 logins/15 min) do not reject suite traffic.
 */
const API_URL = (process.env.LIFESPORT_API_URL || 'http://127.0.0.1:3001/api').replace(/\/+$/, '');

const SEED = {
  admin: { phone: '01000000001', password: 'Admin@12345', role: 'admin' },
  physio: { phone: '01000000002', password: 'Physio@12345', role: 'physio' },
  receptionist: { phone: '01000000003', password: 'Recept@12345', role: 'receptionist' },
  ahmed: { phone: '01112345678', password: 'Patient@123', role: 'patient' },
  fatma: { phone: '01223456789', password: 'Patient@123', role: 'patient' },
  mahmoud: { phone: '01034567890', password: 'Patient@123', role: 'patient' },
  sara: { phone: '01545678901', password: 'Patient@123', role: 'patient' },
  khaled: { phone: '01156789012', password: 'Patient@123', role: 'patient' },
  mona: { phone: '01267890123', password: 'Patient@123', role: 'patient' },
  youssef: { phone: '01078901234', password: 'Patient@123', role: 'patient' },
};

let xffSeq = 0;
let phoneSeq = 0;
// Unique per Jest process so reruns and parallel student suites never share a limiter bucket.
const xffBaseA = 20 + Math.floor(Math.random() * 200);
const xffBaseB = 20 + Math.floor(Math.random() * 200);

function nextXff() {
  xffSeq += 1;
  return `10.${20 + Math.floor(Math.random() * 200)}.${20 + Math.floor(Math.random() * 200)}.${(xffSeq % 250) + 1}`;
}

function uniquePhone(prefix = '010') {
  phoneSeq += 1;
  const base = Number(String(Date.now()).slice(-6)) + phoneSeq * 97;
  const tail = String(base % 100000000).padStart(8, '0');
  return `${prefix}${tail}`;
}

function todayCairo(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function addDaysCairo(days, from = new Date()) {
  const d = new Date(from.getTime() + days * 86400000);
  return todayCairo(d);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(predicate, { timeout = 6000, interval = 150, message = 'condition not met' } = {}) {
  const start = Date.now();
  let lastErr;
  while (Date.now() - start < timeout) {
    try {
      const result = await predicate();
      if (result) return result;
    } catch (err) {
      lastErr = err;
    }
    await sleep(interval);
  }
  throw new Error(`waitFor timed out: ${message}${lastErr ? ` (${lastErr.message})` : ''}`);
}

async function request(method, apiPath, { token, body, xff, cookie, headers = {}, rawBody } = {}) {
  const h = { ...headers };
  if (body !== undefined || rawBody !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  if (cookie) h.Cookie = cookie;
  if (xff !== null) h['X-Forwarded-For'] = xff || nextXff();
  const res = await fetch(`${API_URL}${apiPath}`, {
    method,
    headers: h,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const raw = await res.text();
  let data = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch (err) { /* leave raw text */ }
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const refreshSet = setCookies.find((c) => c.startsWith('refreshToken='));
  return {
    status: res.status,
    data,
    raw,
    headers: res.headers,
    setCookies,
    refreshCookie: refreshSet ? refreshSet.split(';')[0] : null,
  };
}

async function login(account, { xff } = {}) {
  const res = await request('POST', '/auth/login', {
    body: { phone: account.phone, password: account.password },
    xff,
  });
  if (res.status !== 200 || !res.data?.accessToken) {
    throw new Error(`login failed for ${account.phone}: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return {
    token: res.data.accessToken,
    user: res.data.user,
    cookie: res.refreshCookie,
    setCookies: res.setCookies,
    status: res.status,
    data: res.data,
  };
}

async function createPatient(adminToken, overrides = {}) {
  const phone = overrides.phone || uniquePhone('015');
  const body = {
    name: `CS442 API Patient ${phone.slice(-4)}`,
    phone,
    password: 'Patient@123',
    selfPayPrice: 250,
    ...overrides,
  };
  const res = await request('POST', '/patients', { token: adminToken, body });
  if (res.status !== 201 && res.status !== 200) {
    throw new Error(`createPatient failed: ${res.status} ${JSON.stringify(res.data)}`);
  }
  const p = res.data?.patient || res.data;
  return { id: p._id || p.id, phone, password: body.password, name: body.name, patient: p, raw: res.data, body };
}

async function createStaff(adminToken, { role = 'receptionist', password = 'Staff@1234', active = true, phone, name } = {}) {
  const p = phone || uniquePhone('010');
  const res = await request('POST', '/admin/staff', {
    token: adminToken,
    body: { phone: p, password, role, active, name: name || `API ${role}` },
  });
  if (res.status !== 201 && res.status !== 200) throw new Error(`createStaff failed: ${res.status} ${JSON.stringify(res.data)}`);
  return { id: res.data.id || res.data.user?.id, phone: p, password, role, raw: res.data };
}

async function setStaffActive(adminToken, id, active) {
  return request('PATCH', `/admin/staff/${id}`, { token: adminToken, body: { active } });
}

async function addBalance(token, patientId, amount, mode = 'add') {
  return request('PATCH', `/patients/${patientId}/balance`, { token, body: { amount, mode } });
}

async function setPatientStatus(token, patientId, status) {
  return request('PATCH', `/patients/${patientId}/status`, { token, body: { status } });
}

async function updatePatient(token, patientId, body) {
  return request('PATCH', `/patients/${patientId}`, { token, body });
}

async function getPatient(token, patientId) {
  return request('GET', `/patients/${patientId}`, { token });
}

async function searchPatients(token, query = '') {
  return request('GET', `/patients${query}`, { token });
}

async function addClinicalNote(token, patientId, body, severity) {
  const payload = severity === undefined ? { body } : { body, severity };
  return request('POST', `/clinical/${patientId}/notes`, { token, body: payload });
}

async function deactivateClinicalNote(token, patientId, noteId) {
  return request('DELETE', `/clinical/${patientId}/notes/${noteId}`, { token });
}

async function getClinicalSession(token, patientId) {
  return request('GET', `/clinical/${patientId}/session`, { token });
}

async function addDoctorVisit(token, patientId, payload) {
  return request('POST', `/clinical/${patientId}/doctor-visits`, { token, body: payload });
}

async function ackDoctorNote(token, patientId, noteId, body) {
  return request('POST', `/clinical/${patientId}/doctor-notes/${noteId}/ack`, { token, body: body === undefined ? {} : body });
}

async function getProceedGate(token, patientId) {
  return request('GET', `/clinical/${patientId}/proceed-gate`, { token });
}

async function setTreatment(token, patientId, rows) {
  return request('PUT', `/clinical/${patientId}/treatment`, { token, body: rows });
}

async function checkIn(token, patientId, method = 'manual', extra = {}) {
  return request('POST', '/checkins', { token, body: { patientId, method, ...extra } });
}

async function getAlerts(token, query = '') {
  return request('GET', `/alerts${query}`, { token });
}

async function resolveAlert(token, alertId, action) {
  return request('PUT', `/alerts/${alertId}/resolve`, { token, body: action === undefined ? {} : { action } });
}

async function acknowledgeAlert(token, alertId) {
  return request('PUT', `/alerts/${alertId}/acknowledge`, { token, body: {} });
}

module.exports = {
  API_URL, SEED, nextXff, uniquePhone, todayCairo, addDaysCairo, sleep, waitFor,
  request, login, createPatient, createStaff, setStaffActive, addBalance, setPatientStatus,
  updatePatient, getPatient, searchPatients, addClinicalNote, deactivateClinicalNote,
  getClinicalSession, addDoctorVisit, ackDoctorNote, getProceedGate, setTreatment,
  checkIn, getAlerts, resolveAlert, acknowledgeAlert,
};
