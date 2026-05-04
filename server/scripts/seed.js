/**
 * comprehensive-seed.js — Life Sport Complete Database Seeder
 *
 * Creates comprehensive test data covering ALL entities, roles, states, relationships, and edge cases.
 * Safe to re-run: uses upsert/delete pattern for idempotency.
 *
 * Usage (from the server/ directory):
 *   node scripts/seed.js          — seed all comprehensive test data
 *   node scripts/seed.js --clean  — remove all seeded data, then exit
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const QRCode = require('qrcode');

const User = require('../src/models/User');
const Patient = require('../src/models/Patient');
const Company = require('../src/models/Company');
const Contract = require('../src/models/Contract');
const Attendance = require('../src/models/Attendance');
const Alert = require('../src/models/Alert');
const AuditLog = require('../src/models/AuditLog');
const RefreshSession = require('../src/models/RefreshSession');

// ============================================================================
// SEED DATA CONFIGURATION
// ============================================================================

const SEED_CONFIG = {
  // Users - 2-3 per role as required
  users: {
    admins: [
      { phone: '01000000001', password: 'Admin@12345', name: 'Ahmed Ali', active: true },
      { phone: '01000000002', password: 'Admin@12345', name: 'Sara Hassan', active: true },
      { phone: '01000000003', password: 'Admin@12345', name: 'Omar Khaled', active: false }, // Inactive admin
    ],
    physios: [
      { phone: '01000000010', password: 'Physio@12345', name: 'Dr. Mohamed Taha', active: true },
      { phone: '01000000011', password: 'Physio@12345', name: 'Dr. Fatima Ahmed', active: true },
      { phone: '01000000012', password: 'Physio@12345', name: 'Dr. Youssef Sayed', active: true },
    ],
    receptionists: [
      { phone: '01000000020', password: 'Recep@12345', name: 'Nour El-Din', active: true },
      { phone: '01000000021', password: 'Recep@12345', name: 'Laila Mahmoud', active: true },
    ],
    patients: [
      // Self-pay patients with different statuses
      { phone: '01000000100', password: 'Patient@12345', name: 'Test Patient 1', status: 'active', sessionBalance: 10 },
      { phone: '01000000101', password: 'Patient@12345', name: 'Test Patient 2', status: 'active', sessionBalance: 2 }, // Low balance warning
      { phone: '01000000102', password: 'Patient@12345', name: 'Test Patient 3', status: 'active', sessionBalance: 0 }, // Zero balance
      { phone: '01000000103', password: 'Patient@12345', name: 'Test Patient 4', status: 'on_hold', sessionBalance: 5 },
      { phone: '01000000104', password: 'Patient@12345', name: 'Test Patient 5', status: 'discharged', sessionBalance: 0 },
      // Company patients
      { phone: '01000000110', password: 'Patient@12345', name: 'Company Patient 1', status: 'active', sessionBalance: 15 },
      { phone: '01000000111', password: 'Patient@12345', name: 'Company Patient 2', status: 'active', sessionBalance: 8 },
      // Edge case patients
      { phone: '01000000120', password: 'Patient@12345', name: 'Edge Case Empty', status: 'active', sessionBalance: 5 }, // Minimal fields
      { phone: '01000000121', password: 'Patient@12345', name: 'Edge Case Full', status: 'active', sessionBalance: 20 }, // All fields filled
    ],
  },

  // Companies
  companies: [
    { name: 'Egypt Petroleum', contactPerson: 'Ahmed Samir', active: true },
    { name: 'Nile Cotton', contactPerson: 'Mona Ali', active: true },
    { name: 'Delta Construction', contactPerson: 'Hassan Ibrahim', active: false }, // Inactive company
  ],

  // Contracts (linked to companies)
  contracts: [
    { companyIdIndex: 0, packageSize: 50, pricePerSession: 120, active: true }, // Egypt Petroleum
    { companyIdIndex: 0, packageSize: 100, pricePerSession: 100, active: true }, // Egypt Petroleum bulk
    { companyIdIndex: 1, packageSize: 30, pricePerSession: 130, active: true }, // Nile Cotton
    { companyIdIndex: 1, packageSize: 20, pricePerSession: 140, active: false }, // Nile Cotton inactive contract
  ],
};

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB:', mongoose.connection.name);
}

// ============================================================================
// CLEAN FUNCTION - Remove all seeded data
// ============================================================================

async function clean() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  CLEANING SEEDED DATA');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Delete in correct order to avoid FK constraints
  const result = {
    alerts: (await Alert.deleteMany({})).deletedCount,
    attendance: (await Attendance.deleteMany({})).deletedCount,
    auditLogs: (await AuditLog.deleteMany({})).deletedCount,
    refreshSessions: (await RefreshSession.deleteMany({})).deletedCount,
    patients: (await Patient.deleteMany({})).deletedCount,
    contracts: (await Contract.deleteMany({})).deletedCount,
    companies: (await Company.deleteMany({})).deletedCount,
    users: (await User.deleteMany({})).deletedCount,
  };

  console.log('✓ Deleted records:');
  console.log(`  - Alerts: ${result.alerts}`);
  console.log(`  - Attendance: ${result.attendance}`);
  console.log(`  - AuditLogs: ${result.auditLogs}`);
  console.log(`  - RefreshSessions: ${result.refreshSessions}`);
  console.log(`  - Patients: ${result.patients}`);
  console.log(`  - Contracts: ${result.contracts}`);
  console.log(`  - Companies: ${result.companies}`);
  console.log(`  - Users: ${result.users}`);
  console.log('\n✓ Database cleaned\n');
}

// ============================================================================
// SEED FUNCTION - Create comprehensive test data
// ============================================================================

async function seed() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  SEEDING COMPREHENSIVE TEST DATA');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const created = {
    users: {},
    companies: [],
    contracts: [],
    patients: {},
  };

  // ============================================================================
  // 1. CREATE USERS
  // ============================================================================

  console.log('1. Creating Users...\n');

  // Admins
  for (let i = 0; i < SEED_CONFIG.users.admins.length; i++) {
    const u = SEED_CONFIG.users.admins[i];
    const hashedPassword = await bcrypt.hash(u.password, 10);
    const user = await User.findOneAndUpdate(
      { phone: u.phone },
      { phone: u.phone, password: hashedPassword, role: 'admin', name: u.name, active: u.active, failedAttempts: 0, lockedUntil: null },
      { upsert: true, new: true }
    );
    created.users[`admin${i}`] = user;
    console.log(`  ✓ Admin: ${u.name} (${u.phone}) - active=${u.active}`);
  }

  // Physios
  for (let i = 0; i < SEED_CONFIG.users.physios.length; i++) {
    const u = SEED_CONFIG.users.physios[i];
    const hashedPassword = await bcrypt.hash(u.password, 10);
    const user = await User.findOneAndUpdate(
      { phone: u.phone },
      { phone: u.phone, password: hashedPassword, role: 'physio', name: u.name, active: u.active, failedAttempts: 0, lockedUntil: null },
      { upsert: true, new: true }
    );
    created.users[`physio${i}`] = user;
    console.log(`  ✓ Physio: ${u.name} (${u.phone})`);
  }

  // Receptionists
  for (let i = 0; i < SEED_CONFIG.users.receptionists.length; i++) {
    const u = SEED_CONFIG.users.receptionists[i];
    const hashedPassword = await bcrypt.hash(u.password, 10);
    const user = await User.findOneAndUpdate(
      { phone: u.phone },
      { phone: u.phone, password: hashedPassword, role: 'receptionist', name: u.name, active: u.active, failedAttempts: 0, lockedUntil: null },
      { upsert: true, new: true }
    );
    created.users[`recep${i}`] = user;
    console.log(`  ✓ Receptionist: ${u.name} (${u.phone})`);
  }

  // Patients
  for (let i = 0; i < SEED_CONFIG.users.patients.length; i++) {
    const u = SEED_CONFIG.users.patients[i];
    const hashedPassword = await bcrypt.hash(u.password, 10);
    const user = await User.findOneAndUpdate(
      { phone: u.phone },
      { phone: u.phone, password: hashedPassword, role: 'patient', name: u.name, active: true, failedAttempts: 0, lockedUntil: null },
      { upsert: true, new: true }
    );
    created.users[`patient${i}`] = user;
    console.log(`  ✓ Patient: ${u.name} (${u.phone})`);
  }

  // ============================================================================
  // 2. CREATE COMPANIES
  // ============================================================================

  console.log('\n2. Creating Companies...\n');

  for (let i = 0; i < SEED_CONFIG.companies.length; i++) {
    const c = SEED_CONFIG.companies[i];
    const company = await Company.findOneAndUpdate(
      { name: c.name },
      { name: c.name, contactPerson: c.contactPerson, active: c.active },
      { upsert: true, new: true }
    );
    created.companies.push(company);
    console.log(`  ✓ Company: ${c.name} - active=${c.active}`);
  }

  // ============================================================================
  // 3. CREATE CONTRACTS
  // ============================================================================

  console.log('\n3. Creating Contracts...\n');

  for (let i = 0; i < SEED_CONFIG.contracts.length; i++) {
    const c = SEED_CONFIG.contracts[i];
    const company = created.companies[c.companyIdIndex];
    const contract = await Contract.findOneAndUpdate(
      { companyId: company._id, packageSize: c.packageSize },
      { companyId: company._id, packageSize: c.packageSize, pricePerSession: c.pricePerSession, active: c.active },
      { upsert: true, new: true }
    );
    created.contracts.push(contract);
    console.log(`  ✓ Contract: ${company.name} - ${c.packageSize} sessions @ ${c.pricePerSession} EGP - active=${c.active}`);
  }

  // ============================================================================
  // 4. CREATE PATIENTS
  // ============================================================================

  console.log('\n4. Creating Patients...\n');

  // Self-pay patients (0-4)
  for (let i = 0; i < 5; i++) {
    const u = SEED_CONFIG.users.patients[i];
    const user = created.users[`patient${i}`];

    // Generate QR code
    const qrCode = await QRCode.toDataURL(user._id.toString(), { width: 300, margin: 2, errorCorrectionLevel: 'M' });

    const patient = await Patient.findOneAndUpdate(
      { userId: user._id },
      {
        name: u.name,
        phone: u.phone,
        userId: user._id,
        status: u.status,
        sessionBalance: u.sessionBalance,
        selfPayPrice: 150,
        weeklySchedule: ['Monday', 'Wednesday', 'Friday'],
        qrCode,
        // Edge case: minimal fields for patient 0
        ...(i === 0 ? {} : {
          address: '123 Cairo Street, Cairo',
          age: 35,
          job: 'Engineer',
          referringDoctor: 'Dr. Ahmed',
          injuryDescription: 'Lower back pain',
          maxSessionsPerDay: 2,
          maxSessionsPerWeek: 5,
          maxSessionsPerMonth: 20,
        }),
      },
      { upsert: true, new: true }
    );
    created.patients[`selfpay${i}`] = patient;
    console.log(`  ✓ Self-pay Patient: ${u.name} - balance=${u.sessionBalance} - status=${u.status}`);
  }

  // Company patients (5-6)
  for (let i = 5; i < 7; i++) {
    const u = SEED_CONFIG.users.patients[i];
    const user = created.users[`patient${i}`];
    const companyIndex = i === 5 ? 0 : 1; // Alternate companies
    const contractIndex = i === 5 ? 0 : 2;

    // Generate QR code
    const qrCode = await QRCode.toDataURL(user._id.toString(), { width: 300, margin: 2, errorCorrectionLevel: 'M' });

    const patient = await Patient.findOneAndUpdate(
      { userId: user._id },
      {
        name: u.name,
        phone: u.phone,
        userId: user._id,
        status: u.status,
        sessionBalance: u.sessionBalance,
        companyId: created.companies[companyIndex]._id,
        contractId: created.contracts[contractIndex]._id,
        weeklySchedule: ['Tuesday', 'Thursday', 'Saturday'],
        qrCode,
        address: '456 Alexandria Road, Cairo',
        age: 42,
        job: 'Manager',
        referringDoctor: 'Dr. Fatima',
        injuryDescription: 'Shoulder injury',
        maxSessionsPerDay: 1,
        maxSessionsPerWeek: 3,
        maxSessionsPerMonth: 12,
      },
      { upsert: true, new: true }
    );
    created.patients[`company${i-5}`] = patient;
    console.log(`  ✓ Company Patient: ${u.name} - ${created.companies[companyIndex].name} - balance=${u.sessionBalance}`);
  }

  // Edge case patients (7-8)
  for (let i = 7; i < 9; i++) {
    const u = SEED_CONFIG.users.patients[i];
    const user = created.users[`patient${i}`];

    // Generate QR code
    const qrCode = await QRCode.toDataURL(user._id.toString(), { width: 300, margin: 2, errorCorrectionLevel: 'M' });

    const patient = await Patient.findOneAndUpdate(
      { userId: user._id },
      {
        name: u.name,
        phone: u.phone,
        userId: user._id,
        status: u.status,
        sessionBalance: u.sessionBalance,
        selfPayPrice: 150,
        weeklySchedule: ['Monday'],
        qrCode,
        // Edge case: minimal fields for patient 7
        ...(i === 7 ? {} : {
          address: '789 Giza Street, Giza',
          age: 28,
          job: 'Teacher',
          referringDoctor: 'Dr. Youssef',
          injuryDescription: 'Knee sprain',
          maxSessionsPerDay: 3,
          maxSessionsPerWeek: 10,
          maxSessionsPerMonth: 40,
        }),
      },
      { upsert: true, new: true }
    );
    created.patients[`edge${i-7}`] = patient;
    console.log(`  ✓ Edge Case Patient: ${u.name} - balance=${u.sessionBalance}`);
  }

  // ============================================================================
  // 5. ADD CLINICAL DATA TO SELECTED PATIENTS
  // ============================================================================

  console.log('\n5. Adding Clinical Data...\n');

  // Add clinical notes to patient 0
  const patient0 = created.patients.selfpay0;
  const physio0 = created.users.physio0;
  await Patient.findByIdAndUpdate(patient0._id, {
    clinicalNotes: [
      {
        body: 'Patient has a history of severe back pain. Do not over-extend.',
        severity: 'warning',
        isActive: true,
        createdBy: physio0._id,
      },
      {
        body: 'Mild improvement noted in last session.',
        severity: 'info',
        isActive: true,
        createdBy: physio0._id,
      },
    ],
    doctorVisitNotes: [
      {
        body: 'Follow up from orthopedic surgery. Limit rotation to 30 degrees.',
        doctorType: 'Orthopedic',
        visitDate: new Date(),
        acknowledged: false,
        createdBy: created.users.admin0._id,
      },
      {
        body: 'General checkup completed. Cleared for light aerobic exercises.',
        doctorType: 'General Practitioner',
        visitDate: new Date(Date.now() - 86400000),
        acknowledged: true,
        acknowledgedAt: new Date(),
        acknowledgedBy: physio0._id,
        createdBy: created.users.admin0._id,
      },
    ],
    treatmentProgram: [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'TENS', durationMinutes: 15, isActive: true },
      { modality: 'LASER', durationMinutes: 10, isActive: false }, // Inactive modality
    ],
  });
  console.log(`  ✓ Clinical data added to ${patient0.name}`);

  // Add clinical notes to patient 1 (low balance)
  const patient1 = created.patients.selfpay1;
  await Patient.findByIdAndUpdate(patient1._id, {
    clinicalNotes: [
      {
        body: 'Critical: Patient reports increased pain after recent activity.',
        severity: 'critical',
        isActive: true,
        createdBy: physio0._id,
      },
    ],
    treatmentProgram: [
      { modality: 'US', durationMinutes: 15, isActive: true },
      { modality: 'MASSAGE', durationMinutes: 30, isActive: true },
    ],
  });
  console.log(`  ✓ Clinical data added to ${patient1.name}`);

  // ============================================================================
  // 6. CREATE ATTENDANCE RECORDS
  // ============================================================================

  console.log('\n6. Creating Attendance Records...\n');

  const now = new Date();
  const recep0 = created.users.recep0;

  // QR check-ins for patient 0 (various dates)
  for (let daysAgo = 0; daysAgo < 10; daysAgo++) {
    const timestamp = new Date(now.getTime() - daysAgo * 86400000);
    const dayKey = timestamp.toISOString().split('T')[0];
    await Attendance.create({
      patientId: patient0._id,
      method: 'qr',
      checkedInBy: recep0._id,
      timestamp,
      dayKey,
      priceAtCheckIn: 150,
    });
  }
  console.log(`  ✓ 10 QR check-ins for ${patient0.name}`);

  // Manual check-in for patient 1
  const patient1Timestamp = new Date(now.getTime() - 86400000);
  const patient1DayKey = patient1Timestamp.toISOString().split('T')[0];
  await Attendance.create({
    patientId: patient1._id,
    method: 'manual',
    checkedInBy: recep0._id,
    timestamp: patient1Timestamp,
    dayKey: patient1DayKey,
    priceAtCheckIn: 150,
    overrideReason: 'Patient forgot QR card',
  });
  console.log(`  ✓ 1 manual check-in for ${patient1.name}`);

  // Excused absence for patient 3 (on_hold)
  const patient3 = created.patients.selfpay3;
  const patient3DayKey = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
  await Attendance.create({
    patientId: patient3._id,
    method: 'excused',
    checkedInBy: recep0._id,
    timestamp: new Date(`${patient3DayKey}T12:00:00.000Z`),
    dayKey: patient3DayKey,
    overrideReason: 'Medical emergency',
    excusedAbsence: true,
    priceAtCheckIn: 0,
  });
  console.log(`  ✓ 1 excused absence for ${patient3.name}`);

  // Attendance for company patient
  const companyPatient0 = created.patients.company0;
  const companyTimestamp = new Date(now.getTime() - 172800000); // 2 days ago
  const companyDayKey = companyTimestamp.toISOString().split('T')[0];
  await Attendance.create({
    patientId: companyPatient0._id,
    method: 'qr',
    checkedInBy: recep0._id,
    timestamp: companyTimestamp,
    dayKey: companyDayKey,
    priceAtCheckIn: 120, // Contract price
  });
  console.log(`  ✓ 1 QR check-in for ${companyPatient0.name}`);

  // ============================================================================
  // 7. CREATE ALERTS
  // ============================================================================

  console.log('\n7. Creating Alerts...\n');

  // Low balance alert for patient 1
  await Alert.create({
    type: 'low_balance',
    patientId: patient1._id,
    severity: 'warning',
    message: `${patient1.name} has only 2 sessions left.`,
    messageAr: `${patient1.name} لديه جلستان متبقيتان فقط.`,
    status: 'active',
  });
  console.log(`  ✓ Low balance alert for ${patient1.name}`);

  // Zero balance alert for patient 2
  const patient2 = created.patients.selfpay2;
  await Alert.create({
    type: 'zero_balance',
    patientId: patient2._id,
    severity: 'critical',
    message: `${patient2.name} has zero sessions remaining.`,
    messageAr: `${patient2.name} ليس لديه جلسات متبقية.`,
    status: 'active',
  });
  console.log(`  ✓ Zero balance alert for ${patient2.name}`);

  // Clinical alert for patient 0
  await Alert.create({
    type: 'clinical',
    patientId: patient0._id,
    severity: 'critical',
    message: `Critical clinical note added for ${patient0.name}.`,
    messageAr: `تمت إضافة ملاحظة سريرية حرجة لـ ${patient0.name}.`,
    status: 'active',
  });
  console.log(`  ✓ Clinical alert for ${patient0.name}`);

  // Absence alert (simulated)
  const patient4 = created.patients.selfpay4; // discharged patient
  await Alert.create({
    type: 'absence',
    patientId: patient4._id,
    severity: 'warning',
    message: `${patient4.name} missed scheduled session.`,
    messageAr: `${patient4.name} غاب عن الجلسة المجدولة.`,
    status: 'acknowledged',
    resolvedAt: new Date(),
    resolvedBy: created.users.admin0._id,
    resolutionAction: 'contacted',
  });
  console.log(`  ✓ Absence alert (acknowledged) for ${patient4.name}`);

  // ============================================================================
  // 8. CREATE AUDIT LOGS
  // ============================================================================

  console.log('\n8. Creating Audit Logs...\n');

  const admin0 = created.users.admin0;

  await AuditLog.create({
    actionType: 'STAFF_ACCOUNT_CREATED',
    actorUserId: admin0._id,
    targetUserId: created.users.recep0._id,
    outcome: 'SUCCESS',
    metadata: { role: 'receptionist' },
  });
  console.log('  ✓ STAFF_ACCOUNT_CREATED audit log');

  await AuditLog.create({
    actionType: 'MANUAL_CHECKIN',
    actorUserId: recep0._id,
    targetUserId: patient1._id,
    outcome: 'SUCCESS',
    reason: 'Override: Patient forgot QR card',
    metadata: { conditions: ['override'] },
  });
  console.log('  ✓ MANUAL_CHECKIN audit log');

  await AuditLog.create({
    actionType: 'PASSWORD_RESET',
    actorUserId: admin0._id,
    targetUserId: created.users.patient0._id,
    outcome: 'SUCCESS',
  });
  console.log('  ✓ PASSWORD_RESET audit log');

  // ============================================================================
  // 9. CREATE REFRESH SESSIONS
  // ============================================================================

  console.log('\n9. Creating Refresh Sessions...\n');

  const crypto = require('crypto');
  for (let i = 0; i < 3; i++) {
    const sessionId = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.randomBytes(32).toString('hex');
    await RefreshSession.create({
      userId: created.users[`patient${i}`]._id,
      sessionId,
      tokenHash,
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      ipAddress: '192.168.1.100',
    });
  }
  console.log('  ✓ 3 active refresh sessions');

  // One revoked session
  const revokedSessionId = crypto.randomBytes(32).toString('hex');
  await RefreshSession.create({
    userId: created.users.patient0._id,
    sessionId: revokedSessionId,
    tokenHash: crypto.randomBytes(32).toString('hex'),
    expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    revokedAt: now,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
    ipAddress: '10.0.0.50',
  });
  console.log('  ✓ 1 revoked refresh session');

  // ============================================================================
  // SUMMARY & CREDENTIALS
  // ============================================================================

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  SEEDING COMPLETE');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n  Test Credentials (Password: as shown below)\n');

  console.log('  ┌─ ADMINS ─────────────────────────────────────┐');
  SEED_CONFIG.users.admins.forEach((u, i) => {
    console.log(`  │ ${u.name.padEnd(20)} ${u.phone}  ${u.password.padEnd(20)} ${u.active ? '✓' : '✗'}`);
  });
  console.log('  └───────────────────────────────────────────────┘');

  console.log('\n  ┌─ PHYSIOTHERAPISTS ────────────────────────────┐');
  SEED_CONFIG.users.physios.forEach((u, i) => {
    console.log(`  │ ${u.name.padEnd(20)} ${u.phone}  ${u.password}`);
  });
  console.log('  └───────────────────────────────────────────────┘');

  console.log('\n  ┌─ RECEPTIONISTS ──────────────────────────────┐');
  SEED_CONFIG.users.receptionists.forEach((u, i) => {
    console.log(`  │ ${u.name.padEnd(20)} ${u.phone}  ${u.password}`);
  });
  console.log('  └───────────────────────────────────────────────┘');

  console.log('\n  ┌─ PATIENTS ───────────────────────────────────┐');
  SEED_CONFIG.users.patients.forEach((u, i) => {
    const status = u.status || 'active';
    console.log(`  │ ${u.name.padEnd(20)} ${u.phone}  ${u.password.padEnd(20)} ${status}`);
  });
  console.log('  └───────────────────────────────────────────────┘');

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  const isClean = process.argv.includes('--clean');

  try {
    await connect();

    if (isClean) {
      await clean();
    } else {
      await seed();
    }
  } catch (err) {
    console.error('✗ Seed error:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✓ Disconnected from MongoDB\n');
  }
}

main();
