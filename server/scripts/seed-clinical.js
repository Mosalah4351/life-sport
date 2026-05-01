require('dotenv').config();
const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({}, { strict: false });
const Patient = mongoose.model('PatientTest', patientSchema, 'patients');

const clinicalNoteSchema = new mongoose.Schema({}, { strict: false });
const ClinicalNote = mongoose.model('ClinicalNoteTest', clinicalNoteSchema, 'clinicalnotes');

const doctorVisitNoteSchema = new mongoose.Schema({}, { strict: false });
const DoctorVisitNote = mongoose.model('DoctorVisitNoteTest', doctorVisitNoteSchema, 'doctorvisitnotes');

const treatmentProgramSchema = new mongoose.Schema({}, { strict: false });
const TreatmentProgram = mongoose.model('TreatmentProgramTest', treatmentProgramSchema, 'treatmentprograms');

const userSchema = new mongoose.Schema({}, { strict: false });
const User = mongoose.model('UserTest', userSchema, 'users');

async function seedClinicalData() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');

  const patient = await Patient.findOne({ patientId: '100' });
  const admin = await User.findOne({ role: 'admin' });
  
  if (!patient || !admin) {
    console.error('Test patient or admin not found!');
    process.exit(1);
  }

  // Add a Clinical Note
  await ClinicalNote.findOneAndUpdate(
    { patient: patient._id },
    {
      patient: patient._id,
      createdBy: admin._id,
      severity: 'warning',
      body: 'Patient has a history of severe back pain. Do not over-extend.',
      createdAt: new Date()
    },
    { upsert: true }
  );

  // Add an Unacknowledged Doctor Note
  await DoctorVisitNote.findOneAndUpdate(
    { patient: patient._id, body: 'Follow up from orthopedic surgery. Limit rotation to 30 degrees.' },
    {
      patient: patient._id,
      createdBy: admin._id,
      doctorName: 'Dr. Ahmed',
      doctorType: 'Orthopedic',
      body: 'Follow up from orthopedic surgery. Limit rotation to 30 degrees.',
      dateOfVisit: new Date(),
      acknowledged: false
    },
    { upsert: true }
  );

  // Add a Treatment Program
  await TreatmentProgram.findOneAndUpdate(
    { patient: patient._id },
    {
      patient: patient._id,
      createdBy: admin._id,
      modality: 'Ultrasound & Heat Therapy',
      durationMinutes: 30,
      instructions: 'Apply heat for 10 mins before ultrasound.',
      isActive: true,
      createdAt: new Date()
    },
    { upsert: true }
  );

  console.log('Clinical test data successfully seeded for Patient 100!');
  process.exit(0);
}

seedClinicalData();
