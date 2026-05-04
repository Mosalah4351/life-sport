const mongoose = require('mongoose');
const User = require('./src/models/User');
require('dotenv').config();

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const adminPhone = '01012345678';
    const existing = await User.findOne({ phone: adminPhone });
    
    if (existing) {
      existing.password = 'Password123!';
      existing.role = 'admin';
      await existing.save();
      console.log('Admin password and role updated');
    } else {
      await User.create({
        phone: adminPhone,
        password: 'Password123!',
        role: 'admin'
      });
      console.log('Admin user created successfully');
    }
  } catch (err) {
    console.error('Error seeding admin:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
