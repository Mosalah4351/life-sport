/**
 * Life Sport — Database seed script
 *
 * Creates a fresh admin/staff team, companies + contracts, demo patients
 * (with QR codes, clinical notes, treatment programs) and check-in history.
 *
 * Usage (from server/):
 *   MONGODB_URI="mongodb+srv://..." npm run seed
 *
 * Optional overrides:
 *   SEED_ADMIN_PHONE, SEED_ADMIN_PASSWORD
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const QRCode = require('qrcode');
const { subDays } = require('date-fns');
const { formatInTimeZone, fromZonedTime } = require('date-fns-tz');

const User = require('../src/models/User');
const Patient = require('../src/models/Patient');
const Company = require('../src/models/Company');
const Contract = require('../src/models/Contract');
const Attendance = require('../src/models/Attendance');
const Alert = require('../src/models/Alert');
const AuditLog = require('../src/models/AuditLog');
const RefreshSession = require('../src/models/RefreshSession');
const AlertService = require('../src/services/AlertService');

const CAIRO_TZ = 'Africa/Cairo';
const DB_NAME = process.env.MONGODB_DB_NAME || 'lifesport';

const ADMIN_PHONE = process.env.SEED_ADMIN_PHONE || '01000000001';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
const PHYSIO_PHONE = '01000000002';
const PHYSIO_PASSWORD = 'Physio@12345';
const RECEPTION_PHONE = '01000000003';
const RECEPTION_PASSWORD = 'Recept@12345';
const PATIENT_PASSWORD = 'Patient@123';

function cairoDayKey(date) {
  return formatInTimeZone(date, CAIRO_TZ, 'yyyy-MM-dd');
}

function cairoTimestamp(daysAgo, hour, minute = 0) {
  const dayKey = cairoDayKey(subDays(new Date(), daysAgo));
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return {
    dayKey,
    timestamp: fromZonedTime(`${dayKey}T${hh}:${mm}:00`, CAIRO_TZ)
  };
}

async function createPatientWithAccount(spec, admin, physio) {
  const user = await User.create({
    phone: spec.phone,
    password: PATIENT_PASSWORD,
    role: 'patient',
    name: spec.name,
    active: true
  });

  const patient = await Patient.create({
    name: spec.name,
    phone: spec.phone,
    userId: user._id,
    address: spec.address || null,
    age: spec.age || null,
    job: spec.job || null,
    referringDoctor: spec.referringDoctor || null,
    injuryDescription: spec.injuryDescription || null,
    companyId: spec.companyId || null,
    contractId: spec.contractId || null,
    selfPayPrice: spec.selfPayPrice || null,
    sessionBalance: spec.sessionBalance,
    maxSessionsPerDay: spec.maxSessionsPerDay || null,
    maxSessionsPerWeek: spec.maxSessionsPerWeek || null,
    maxSessionsPerMonth: spec.maxSessionsPerMonth || null,
    weeklySchedule: spec.weeklySchedule || [],
    status: spec.status || 'active',
    clinicalNotes: (spec.clinicalNotes || []).map(n => ({
      ...n,
      createdBy: n.createdBy === 'physio' ? physio._id : admin._id
    })),
    doctorVisitNotes: (spec.doctorVisitNotes || []).map(n => ({
      ...n,
      createdBy: n.createdBy === 'physio' ? physio._id : admin._id,
      acknowledgedBy: n.acknowledged ? physio._id : null,
      acknowledgedAt: n.acknowledged ? new Date() : null
    })),
    treatmentProgram: spec.treatmentProgram || []
  });

  const qrCode = await QRCode.toDataURL(patient._id.toString(), {
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'M'
  });
  patient.qrCode = qrCode;
  await patient.save();

  return { patient, price: spec.billingPrice };
}

async function seed() {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required. Set it in the environment or server/.env');
  }

  await mongoose.connect(mongoUri, { dbName: DB_NAME });
  console.log(`Connected to MongoDB (db: ${DB_NAME})`);

  // Reset only the collections managed by this seed script
  await Promise.all([
    Alert.deleteMany({}),
    Attendance.deleteMany({}),
    AuditLog.deleteMany({}),
    RefreshSession.deleteMany({}),
    Patient.deleteMany({}),
    Contract.deleteMany({}),
    Company.deleteMany({}),
    User.deleteMany({})
  ]);
  console.log('Cleared existing collections');

  // ---------------------------------------------------------------------------
  // Staff accounts
  // ---------------------------------------------------------------------------
  const admin = await User.create({
    phone: ADMIN_PHONE,
    password: ADMIN_PASSWORD,
    role: 'admin',
    name: 'Mohamed Salah',
    active: true
  });
  const physio = await User.create({
    phone: PHYSIO_PHONE,
    password: PHYSIO_PASSWORD,
    role: 'physio',
    name: 'Dr. Omar Khaled',
    active: true
  });
  const receptionist = await User.create({
    phone: RECEPTION_PHONE,
    password: RECEPTION_PASSWORD,
    role: 'receptionist',
    name: 'Nour Hassan',
    active: true
  });

  await AuditLog.create([
    {
      actionType: 'STAFF_ACCOUNT_CREATED',
      actorUserId: admin._id,
      targetUserId: physio._id,
      outcome: 'SUCCESS',
      metadata: { role: 'physio', phone: PHYSIO_PHONE }
    },
    {
      actionType: 'STAFF_ACCOUNT_CREATED',
      actorUserId: admin._id,
      targetUserId: receptionist._id,
      outcome: 'SUCCESS',
      metadata: { role: 'receptionist', phone: RECEPTION_PHONE }
    }
  ]);

  // ---------------------------------------------------------------------------
  // Companies + contracts
  // ---------------------------------------------------------------------------
  const misrPetroleum = await Company.create({
    name: 'Misr Petroleum',
    contactPerson: 'Eng. Tarek Hassan'
  });
  const cairoTextiles = await Company.create({
    name: 'Cairo Textiles',
    contactPerson: 'Mrs. Hoda Salem'
  });
  const nileTech = await Company.create({
    name: 'Nile Tech Solutions',
    contactPerson: 'Mr. Karim Adel'
  });

  const misrContract = await Contract.create({
    companyId: misrPetroleum._id,
    packageSize: 12,
    pricePerSession: 250
  });
  await Contract.create({
    companyId: misrPetroleum._id,
    packageSize: 24,
    pricePerSession: 230
  });
  const cairoContract = await Contract.create({
    companyId: cairoTextiles._id,
    packageSize: 20,
    pricePerSession: 200
  });
  const nileContract = await Contract.create({
    companyId: nileTech._id,
    packageSize: 8,
    pricePerSession: 300
  });

  // ---------------------------------------------------------------------------
  // Patients
  // ---------------------------------------------------------------------------
  const ctx = {};

  ctx.ahmed = await createPatientWithAccount({
    name: 'Ahmed Mohamed Ali',
    phone: '01112345678',
    address: 'Nasr City, Cairo',
    age: 34,
    job: 'Engineer',
    referringDoctor: 'Dr. Hassan Fouad',
    injuryDescription: 'ACL reconstruction — right knee',
    companyId: misrPetroleum._id,
    contractId: misrContract._id,
    billingPrice: misrContract.pricePerSession,
    sessionBalance: 8,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 12,
    weeklySchedule: ['Monday', 'Wednesday', 'Saturday'],
    clinicalNotes: [
      { body: 'Pacemaker — do NOT use TENS.', severity: 'critical', createdBy: 'physio' },
      { body: 'Allergic to adhesive electrodes.', severity: 'warning', createdBy: 'physio' }
    ],
    doctorVisitNotes: [
      {
        body: 'Knee swelling reduced; continue rehab protocol.',
        doctorType: 'Orthopedic Surgeon',
        instructions: 'Avoid deep squats for 2 weeks.',
        visitDate: subDays(new Date(), 3),
        acknowledged: true,
        createdBy: 'admin'
      }
    ],
    treatmentProgram: [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'IR', durationMinutes: 15, isActive: true },
      { modality: 'TENS', durationMinutes: null, isActive: false }
    ]
  }, admin, physio);

  ctx.fatma = await createPatientWithAccount({
    name: 'Fatma El-Sayed',
    phone: '01223456789',
    address: 'Maadi, Cairo',
    age: 47,
    job: 'Teacher',
    referringDoctor: 'Dr. Mona Sherif',
    injuryDescription: 'Lumbar disc herniation',
    companyId: misrPetroleum._id,
    contractId: misrContract._id,
    billingPrice: misrContract.pricePerSession,
    sessionBalance: 2,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 6,
    weeklySchedule: ['Sunday', 'Tuesday', 'Thursday'],
    clinicalNotes: [
      { body: 'Sensitive to heat — keep IR at low intensity.', severity: 'info', createdBy: 'physio' }
    ],
    doctorVisitNotes: [
      {
        body: 'Patient reports numbness in left leg.',
        doctorType: 'Neurosurgeon',
        instructions: 'Start LASER therapy 3x per week.',
        visitDate: subDays(new Date(), 1),
        acknowledged: false,
        createdBy: 'admin'
      }
    ],
    treatmentProgram: [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'MASSAGE', durationMinutes: 15, isActive: true }
    ]
  }, admin, physio);

  ctx.mahmoud = await createPatientWithAccount({
    name: 'Mahmoud Abdelrahman',
    phone: '01034567890',
    address: 'Shubra El Kheima, Qalyubia',
    age: 52,
    job: 'Factory supervisor',
    referringDoctor: 'Dr. Adel Nabil',
    injuryDescription: 'Rotator cuff tear — left shoulder',
    companyId: cairoTextiles._id,
    contractId: cairoContract._id,
    billingPrice: cairoContract.pricePerSession,
    sessionBalance: 0,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 20,
    weeklySchedule: ['Saturday', 'Monday', 'Wednesday'],
    treatmentProgram: [
      { modality: 'TENS', durationMinutes: 20, isActive: true },
      { modality: 'US', durationMinutes: 10, isActive: true }
    ]
  }, admin, physio);

  ctx.sara = await createPatientWithAccount({
    name: 'Sara Ibrahim',
    phone: '01545678901',
    address: 'Zamalek, Cairo',
    age: 29,
    job: 'Pharmacist',
    referringDoctor: 'Dr. Hassan Fouad',
    injuryDescription: 'Chronic neck pain',
    selfPayPrice: 300,
    billingPrice: 300,
    sessionBalance: 15,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 2,
    maxSessionsPerMonth: 8,
    weeklySchedule: ['Sunday', 'Tuesday'],
    doctorVisitNotes: [
      {
        body: 'X-ray shows mild cervical spondylosis.',
        doctorType: 'Orthopedic Surgeon',
        instructions: 'Continue traction and massage.',
        visitDate: subDays(new Date(), 6),
        acknowledged: true,
        createdBy: 'admin'
      }
    ],
    treatmentProgram: [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'US', durationMinutes: 10, isActive: true },
      { modality: 'MASSAGE', durationMinutes: 15, isActive: true }
    ]
  }, admin, physio);

  ctx.khaled = await createPatientWithAccount({
    name: 'Khaled Mostafa',
    phone: '01156789012',
    address: 'Helwan, Cairo',
    age: 41,
    job: 'Driver',
    referringDoctor: 'Dr. Mona Sherif',
    injuryDescription: 'Low back pain',
    companyId: cairoTextiles._id,
    contractId: cairoContract._id,
    billingPrice: cairoContract.pricePerSession,
    sessionBalance: 5,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 2,
    maxSessionsPerMonth: 8,
    weeklySchedule: ['Monday', 'Wednesday'],
    treatmentProgram: [
      { modality: 'MAGN', durationMinutes: 20, isActive: true },
      { modality: 'IR', durationMinutes: 15, isActive: true }
    ]
  }, admin, physio);

  ctx.mona = await createPatientWithAccount({
    name: 'Mona Ahmed',
    phone: '01267890123',
    address: 'New Cairo, Cairo',
    age: 36,
    job: 'Software engineer',
    referringDoctor: 'Dr. Adel Nabil',
    injuryDescription: 'Carpal tunnel syndrome — right wrist',
    companyId: nileTech._id,
    contractId: nileContract._id,
    billingPrice: nileContract.pricePerSession,
    sessionBalance: 1,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 2,
    maxSessionsPerMonth: 8,
    weeklySchedule: ['Sunday', 'Wednesday'],
    treatmentProgram: [
      { modality: 'TENS', durationMinutes: 15, isActive: true },
      { modality: 'US', durationMinutes: 10, isActive: true }
    ]
  }, admin, physio);

  ctx.youssef = await createPatientWithAccount({
    name: 'Youssef Hany',
    phone: '01078901234',
    address: 'Dokki, Giza',
    age: 24,
    job: 'Student',
    referringDoctor: 'Dr. Hassan Fouad',
    injuryDescription: 'Sports ankle sprain',
    selfPayPrice: 350,
    billingPrice: 350,
    sessionBalance: 10,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 12,
    weeklySchedule: ['Saturday', 'Tuesday', 'Thursday'],
    treatmentProgram: [
      { modality: 'IR', durationMinutes: 15, isActive: true },
      { modality: 'MAGN', durationMinutes: 20, isActive: true }
    ]
  }, admin, physio);

  ctx.heba = await createPatientWithAccount({
    name: 'Heba Adel',
    phone: '01589012345',
    address: 'Mohandessin, Giza',
    age: 31,
    job: 'Accountant',
    referringDoctor: 'Dr. Mona Sherif',
    injuryDescription: 'Frozen shoulder — right',
    companyId: nileTech._id,
    contractId: nileContract._id,
    billingPrice: nileContract.pricePerSession,
    sessionBalance: 6,
    maxSessionsPerDay: 1,
    maxSessionsPerWeek: 3,
    maxSessionsPerMonth: 8,
    weeklySchedule: ['Monday', 'Wednesday', 'Saturday'],
    treatmentProgram: [
      { modality: 'US', durationMinutes: 10, isActive: true },
      { modality: 'MASSAGE', durationMinutes: 15, isActive: true }
    ]
  }, admin, physio);

  // ---------------------------------------------------------------------------
  // Attendance history (spread across the last 10 days, Cairo timezone)
  // ---------------------------------------------------------------------------
  const attendancePlan = [
    // [patientKey, method, daysAgo, hour, minute, checkedInBy]
    ['ahmed', 'qr', 0, 10, 15, receptionist],
    ['sara', 'manual', 0, 11, 5, receptionist],
    ['youssef', 'qr', 0, 12, 30, receptionist],
    ['fatma', 'qr', 1, 9, 45, receptionist],
    ['sara', 'qr', 1, 11, 20, receptionist],
    ['khaled', 'manual', 1, 13, 0, admin],
    ['ahmed', 'qr', 2, 10, 30, receptionist],
    ['sara', 'manual', 2, 12, 0, receptionist],
    ['mona', 'qr', 2, 15, 0, receptionist],
    ['youssef', 'qr', 2, 12, 15, receptionist],
    ['ahmed', 'manual', 4, 17, 0, admin],
    ['fatma', 'qr', 4, 10, 0, receptionist],
    ['khaled', 'qr', 4, 13, 10, receptionist],
    ['heba', 'qr', 4, 14, 0, receptionist],
    ['ahmed', 'qr', 6, 11, 0, receptionist],
    ['sara', 'qr', 6, 11, 15, receptionist],
    ['mahmoud', 'qr', 6, 16, 30, receptionist],
    ['youssef', 'manual', 6, 12, 40, admin],
    ['fatma', 'manual', 9, 9, 30, admin],
    ['khaled', 'manual', 9, 12, 45, admin],
    ['mona', 'qr', 9, 14, 30, receptionist],
    ['mahmoud', 'manual', 9, 16, 0, admin],
    ['heba', 'manual', 9, 14, 15, admin]
  ];

  const attendanceDocs = attendancePlan.map(([key, method, daysAgo, hour, minute, actor]) => {
    const { patient, price } = ctx[key];
    const { dayKey, timestamp } = cairoTimestamp(daysAgo, hour, minute);
    return {
      patientId: patient._id,
      timestamp,
      method,
      checkedInBy: actor._id,
      dayKey,
      priceAtCheckIn: price
    };
  });
  await Attendance.insertMany(attendanceDocs);

  // ---------------------------------------------------------------------------
  // Active alerts
  // ---------------------------------------------------------------------------
  await AlertService.createOrUpdateAlert({
    type: 'low_balance',
    patientId: ctx.fatma.patient._id,
    severity: 'warning',
    message: 'Fatma El-Sayed has only 2 sessions remaining',
    messageAr: 'متبقي لفاطمة السيد جلستان فقط',
    metadata: { balance: 2 }
  });
  await AlertService.createOrUpdateAlert({
    type: 'low_balance',
    patientId: ctx.mona.patient._id,
    severity: 'warning',
    message: 'Mona Ahmed has only 1 session remaining',
    messageAr: 'متبقية لمونا أحمد جلسة واحدة فقط',
    metadata: { balance: 1 }
  });
  await AlertService.createOrUpdateAlert({
    type: 'zero_balance',
    patientId: ctx.mahmoud.patient._id,
    severity: 'critical',
    message: 'Mahmoud Abdelrahman has 0 sessions remaining and needs a refill',
    messageAr: 'رصيد محمود عبد الرحمن صفر ويحتاج إلى تجديد',
    metadata: { balance: 0 }
  });
  await AlertService.createOrUpdateAlert({
    type: 'clinical',
    patientId: ctx.ahmed.patient._id,
    severity: 'critical',
    message: 'Ahmed Mohamed Ali: Pacemaker — do NOT use TENS.',
    messageAr: 'أحمد محمد علي: منظم ضربات القلب — ممنوع استخدام التحفيز الكهربائي TENS',
    metadata: { source: 'clinical_note' }
  });
  await AlertService.createOrUpdateAlert({
    type: 'absence',
    patientId: ctx.heba.patient._id,
    severity: 'warning',
    message: 'Heba Adel missed 2 consecutive sessions',
    messageAr: 'تغيب هبة عادل عن جلستين متتاليتين',
    metadata: { consecutiveMisses: 2 }
  });

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------
  const counts = {
    users: await User.countDocuments(),
    companies: await Company.countDocuments(),
    contracts: await Contract.countDocuments(),
    patients: await Patient.countDocuments(),
    attendance: await Attendance.countDocuments(),
    alerts: await Alert.countDocuments()
  };

  console.log('\nSeed completed:');
  console.log(`  Users: ${counts.users} | Companies: ${counts.companies} | Contracts: ${counts.contracts}`);
  console.log(`  Patients: ${counts.patients} | Attendance: ${counts.attendance} | Alerts: ${counts.alerts}`);
  console.log('\nLogin accounts:');
  console.log(`  Admin:         ${ADMIN_PHONE} / ${ADMIN_PASSWORD}`);
  console.log(`  Physio:        ${PHYSIO_PHONE} / ${PHYSIO_PASSWORD}`);
  console.log(`  Receptionist:  ${RECEPTION_PHONE} / ${RECEPTION_PASSWORD}`);
  console.log(`  Patients:      ${PATIENT_PASSWORD} (e.g. Ahmed ${ctx.ahmed.patient.phone})`);
  console.log('\nDemo notes:');
  console.log('  - Fatma El-Sayed has an unacknowledged doctor visit note (blocks check-in until acknowledged).');
  console.log('  - Ahmed Mohamed Ali has a critical clinical note (pacemaker — no TENS).');
  console.log('  - Mahmoud Abdelrahman has 0 balance (refill queue).');
}

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed failed:', err.message);
    try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
    process.exit(1);
  });
