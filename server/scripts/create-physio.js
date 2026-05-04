require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

async function createPhysio() {
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await bcrypt.hash('password123', 10);
  
  await User.findOneAndUpdate(
    { phone: '01234567890' },
    { name: 'Dr. Sarah (Physio)', role: 'physio', password },
    { upsert: true, new: true }
  );
  
  console.log('Physio user created: 01234567890 / password123');
  await mongoose.disconnect();
}

createPhysio();
