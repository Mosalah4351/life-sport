/**
 * seed.js — Life Sport test data seeder
 *
 * Creates one user per role for local / dev testing.
 * Safe to re-run: uses upsert so existing records are updated.
 *
 * Usage:
 *   node seed.js          — seed all test users
 *   node seed.js --clean  — remove all seeded users, then exit
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

const SEED_USERS = [
  {
    phone: '01000000001',
    password: 'Admin@12345',
    role: 'admin',
    label: 'Admin',
  },
  {
    phone: '01000000002',
    password: 'Physio@12345',
    role: 'physio',
    label: 'Physiotherapist',
  },
  {
    phone: '01000000003',
    password: 'Patient@1234',
    role: 'patient',
    label: 'Patient',
  },
];

async function connect() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ Connected to MongoDB:', mongoose.connection.name);
}

async function clean() {
  const phones = SEED_USERS.map((u) => u.phone);
  const result = await User.deleteMany({ phone: { $in: phones } });
  console.log(`✓ Removed ${result.deletedCount} seeded user(s)`);
}

async function seed() {
  console.log('\nSeeding test users...\n');

  for (const { phone, password, role, label } of SEED_USERS) {
    // findOne so we can call .save() and trigger the bcrypt pre-save hook
    let user = await User.findOne({ phone });

    if (user) {
      user.password = password; // will be re-hashed by pre-save hook
      user.role = role;
      user.active = true;
      user.failedAttempts = 0;
      user.lockedUntil = null;
      await user.save();
      console.log(`  ↻  Updated  ${label.padEnd(18)} phone=${phone}  role=${role}`);
    } else {
      user = new User({ phone, password, role, active: true });
      await user.save();
      console.log(`  ✓  Created  ${label.padEnd(18)} phone=${phone}  role=${role}`);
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
