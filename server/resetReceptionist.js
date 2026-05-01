const mongoose = require('mongoose');
const User = require('./src/models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function resetReceptionist() {
  await mongoose.connect(process.env.MONGODB_URI);
  const hashedPassword = await bcrypt.hash('12345678', 10);
  await User.findOneAndUpdate(
    { phone: '01011111111' },
    { password: hashedPassword, failedAttempts: 0, lockedUntil: null }
  );
  console.log('Receptionist password reset successfully');
  process.exit(0);
}

resetReceptionist();
