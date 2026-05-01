require('dotenv').config();
const mongoose = require('mongoose');

const Patient = require('./src/models/Patient');
const User = require('./src/models/User');

async function seedClinicalData() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');

  // Find the Test Patient 100
  const patient = await Patient.findOne({ phone: '01199887766' });
  const admin = await User.findOne({ role: 'admin' });
  
  if (!patient || !admin) {
    console.error('Test patient or admin not found!');
    process.exit(1);
  }

  // Clear existing to avoid duplicates if run multiple times
  patient.clinicalNotes = [];
  patient.doctorVisitNotes = [];
  patient.treatmentProgram = [];

  // Add a Clinical Note
  patient.clinicalNotes.push({
    body: 'Patient has a history of severe back pain. Do not over-extend.',
    severity: 'warning',
    isActive: true,
    createdBy: admin._id,
    createdAt: new Date()
  });

  // Add an Unacknowledged Doctor Note
  patient.doctorVisitNotes.push({
    body: 'Follow up from orthopedic surgery. Limit rotation to 30 degrees.',
    doctorType: 'Orthopedic',
    visitDate: new Date(),
    acknowledged: false,
    createdBy: admin._id,
    createdAt: new Date()
  });

  // Add an Acknowledged Doctor Note (so they can see the difference)
  patient.doctorVisitNotes.push({
    body: 'General checkup completed. Cleared for light aerobic exercises.',
    doctorType: 'General Practitioner',
    visitDate: new Date(Date.now() - 86400000), // Yesterday
    acknowledged: true,
    acknowledgedAt: new Date(),
    acknowledgedBy: admin._id,
    createdBy: admin._id,
    createdAt: new Date()
  });

  // Add a Treatment Program
  patient.treatmentProgram.push({
    modality: 'Ultrasound & Heat Therapy',
    durationMinutes: 30,
    isActive: true
  });

  await patient.save();

  console.log('Clinical test data successfully seeded directly inside Patient 100!');
  process.exit(0);
}

seedClinicalData().catch(err => {
  console.error(err);
  process.exit(1);
});
