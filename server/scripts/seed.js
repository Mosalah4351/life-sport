require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'physio', 'patient'], default: 'patient' },
  name: { type: String, required: true }
});

const User = mongoose.model('User', userSchema);

const patientSchema = new mongoose.Schema({
  patientId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  sessionBalance: { type: Number, default: 0 },
  status: { type: String, default: 'active' }
});

const Patient = mongoose.model('Patient', patientSchema);

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');

  const adminPass = await bcrypt.hash('password123', 10);
  
  await User.findOneAndUpdate(
    { phone: '01122334455' },
    { name: 'Admin User', role: 'admin', password: adminPass },
    { upsert: true, new: true }
  );
  console.log('Admin upserted');

  const testUser = await User.findOneAndUpdate(
    { phone: '01199887766' },
    { name: 'Test Patient', role: 'patient', password: adminPass },
    { upsert: true, new: true }
  );

  await Patient.findOneAndUpdate(
    { patientId: '100' },
    { name: 'Test Patient', phone: '01199887766', sessionBalance: 5, user: testUser._id },
    { upsert: true, new: true }
  );
  console.log('Patient upserted');
  
  process.exit(0);
}

seed();
