/**
 * seed.js — Life Sport test data seeder
 *
 * Creates one user per role for local / dev testing.
 * For the patient role, also creates the linked Patient document.
 * Safe to re-run: uses upsert so existing records are updated.
 *
 * Usage (from the server/ directory):
 *   node scripts/seed.js          — seed all test users
 *   node scripts/seed.js --clean  — remove all seeded users, then exit
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const User = require('../src/models/User');
const Patient = require('../src/models/Patient');

const SEED_USERS = [
  {
    phone: '01000000001',
    password: 'Admin@12345',
    role: 'admin',
    name: 'Admin User',
    label: 'Admin',
  },
  {
    phone: '01000000002',
    password: 'Physio@12345',
    role: 'physio',
    name: 'Dr. Test Physio',
    label: 'Physiotherapist',
  },
  {
    phone: '01000000003',
    password: 'Patient@1234',
    role: 'patient',
    name: 'Test Patient',
    label: 'Patient',
  },
];

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB:', mongoose.connection.name);
}

async function clean() {
  const phones = SEED_USERS.map((u) => u.phone);
  const users = await User.find({ phone: { $in: phones } });
  const userIds = users.map(u => u._id);

  // Remove linked Patient documents first
  const patientResult = await Patient.deleteMany({ userId: { $in: userIds } });
  const userResult = await User.deleteMany({ phone: { $in: phones } });

  console.log(`✓ Removed ${userResult.deletedCount} seeded user(s) and ${patientResult.deletedCount} patient document(s)`);
}

async function seed() {
  console.log('\nSeeding test users...\n');

  for (const { phone, password, role, name, label } of SEED_USERS) {
    // findOne so we can call .save() and trigger the bcrypt pre-save hook
    let user = await User.findOne({ phone });

    if (user) {
      user.password = password; // will be re-hashed by pre-save hook
      user.role = role;
      user.name = name;
      user.active = true;
      user.failedAttempts = 0;
      user.lockedUntil = null;
      await user.save();
      console.log(`  ↻  Updated  ${label.padEnd(18)} phone=${phone}  role=${role}`);
    } else {
      user = new User({ phone, password, role, name, active: true });
      await user.save();
      console.log(`  ✓  Created  ${label.padEnd(18)} phone=${phone}  role=${role}`);
    }

    // Patient role requires a linked Patient document for login to work
    if (role === 'patient') {
      const existing = await Patient.findOne({ userId: user._id });
      if (existing) {
        // Keep existing document, just ensure it's active
        if (existing.status !== 'active') {
          existing.status = 'active';
          await existing.save();
        }
        console.log(`  ↻  Patient doc OK (id=${existing._id})`);
      } else {
        // Generate QR code using the user's _id as the payload
        const qrCode = await QRCode.toDataURL(user._id.toString());

        const patient = new Patient({
          name,
          phone,
          userId: user._id,
          status: 'active',
          sessionBalance: 10,
          selfPayPrice: 150,
          weeklySchedule: ['Monday', 'Wednesday', 'Friday'],
          qrCode,
        });
        await patient.save();
        console.log(`  ✓  Patient doc created (id=${patient._id})`);
      }
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Test credentials');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  for (const { phone, password, role, label } of SEED_USERS) {
    console.log(`  ${label.padEnd(18)}  ${phone}  /  ${password}  (${role})`);
  }
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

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
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✓ Disconnected');
  }
}

main();
