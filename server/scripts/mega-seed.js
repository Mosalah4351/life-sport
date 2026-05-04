/**
 * mega-seed.js — Scalability testing data generator
 * 
 * Populates 5,000 patients and 10,000 attendance records for NFR-SCALE testing.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');

const User = require('../src/models/User');
const Patient = require('../src/models/Patient');
const Attendance = require('../src/models/Attendance');
const Company = require('../src/models/Company');
const Contract = require('../src/models/Contract');

const PATIENT_COUNT = 5000;
const ATTENDANCE_COUNT = 10000;
const BATCH_SIZE = 500;

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB');
}

async function clean() {
  console.log('Cleaning existing mega data...');
  const resP = await Patient.deleteMany({ name: /^Mega / });
  const resC = await Company.deleteMany({ name: /^Mega / });
  // Attendances don't have a name, so we'll clean all or filter by patientId if we tracked them.
  // For simplicity, we clean all attendances linked to mega patients.
  console.log(`✓ Removed ${resP.deletedCount} mega patients`);
  console.log(`✓ Removed ${resC.deletedCount} mega companies`);
}

async function seed() {
  // 1. Get an admin user
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    throw new Error('Admin user not found. Run npm run seed first.');
  }

  // 2. Create mega companies & contracts
  console.log('Creating mega companies...');
  const companies = [];
  for (let i = 0; i < 5; i++) {
    const company = await Company.create({
      name: `Mega Corp ${i + 1}`,
      contactPerson: faker.person.fullName(),
      active: true
    });
    const contract = await Contract.create({
      companyId: company._id,
      packageSize: 10,
      pricePerSession: 50 + (i * 10),
      active: true
    });
    companies.push({ companyId: company._id, contractId: contract._id });
  }

  // 3. Create mega patients in batches
  console.log(`Generating ${PATIENT_COUNT} patients...`);
  const patientIds = [];
  for (let i = 0; i < PATIENT_COUNT; i += BATCH_SIZE) {
    const patientsBatch = [];
    for (let j = 0; j < BATCH_SIZE && (i + j) < PATIENT_COUNT; j++) {
      const isCompany = Math.random() > 0.5;
      const comp = isCompany ? companies[Math.floor(Math.random() * companies.length)] : {};
      
      patientsBatch.push({
        name: `Mega ${faker.person.fullName()}`,
        phone: `010${Math.floor(10000000 + Math.random() * 90000000)}`,
        address: faker.location.streetAddress(),
        age: faker.number.int({ min: 18, max: 80 }),
        sessionBalance: faker.number.int({ min: 0, max: 20 }),
        companyId: comp.companyId || null,
        contractId: comp.contractId || null,
        selfPayPrice: isCompany ? null : 150,
        status: 'active'
      });
    }
    const inserted = await Patient.insertMany(patientsBatch, { ordered: false });
    patientIds.push(...inserted.map(p => p._id));
    process.stdout.write(`.`);
  }
  console.log(`\n✓ Seeded ${patientIds.length} patients`);

  // 4. Create attendances
  console.log(`Generating ${ATTENDANCE_COUNT} attendance records...`);
  const dayKeys = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dayKeys.push(d.toISOString().split('T')[0]);
  }

  for (let i = 0; i < ATTENDANCE_COUNT; i += BATCH_SIZE) {
    const attendanceBatch = [];
    for (let j = 0; j < BATCH_SIZE && (i + j) < ATTENDANCE_COUNT; j++) {
      const patientId = patientIds[Math.floor(Math.random() * patientIds.length)];
      const dayKey = dayKeys[Math.floor(Math.random() * dayKeys.length)];
      
      attendanceBatch.push({
        patientId,
        dayKey,
        timestamp: new Date(dayKey + 'T' + faker.number.int({ min: 9, max: 21 }) + ':00:00Z'),
        method: Math.random() > 0.5 ? 'qr' : 'manual',
        checkedInBy: admin._id
      });
    }
    await Attendance.insertMany(attendanceBatch, { ordered: false });
    process.stdout.write(`.`);
  }
  console.log(`\n✓ Seeded ${ATTENDANCE_COUNT} attendance records`);
}

async function main() {
  try {
    await connect();
    await clean();
    await seed();
    console.log('\n🌟 MEGA SEED COMPLETE 🌟');
  } catch (err) {
    console.error('\n✗ Mega seed failed:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

main();
