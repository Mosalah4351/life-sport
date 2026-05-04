import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import AbsenceService from '../src/services/AbsenceService.js';
import Patient from '../src/models/Patient.js';
import Attendance from '../src/models/Attendance.js';
import Alert from '../src/models/Alert.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function runTest() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');

    // Delete any existing test patients
    await Patient.deleteMany({ phone: /010999/ });

    // 1. Create a dummy patient with zero attendances and 2 missed sessions
    const testPhone = `010999${Math.floor(10000 + Math.random() * 90000)}`;
    const patient = await Patient.create({
      qrCode: `TEST-QR-${Date.now()}`,
      name: 'Test Patient',
      phone: testPhone,
      userId: new mongoose.Types.ObjectId(),
      age: 30,
      job: 'Tester',
      weeklySchedule: ['Monday', 'Wednesday', 'Thursday'],
      status: 'active'
    });
    console.log('Created test patient:', patient._id);

    // Run absence detection
    // Wait for the cron task to process
    console.log('Running absence detection...');
    await AbsenceService.detectAbsences();

    // Check alerts
    const alerts = await Alert.find({ patientId: patient._id });
    console.log('Generated Alerts:', alerts);

    // Clean up
    await Patient.findByIdAndDelete(patient._id);
    await Alert.deleteMany({ patientId: patient._id });
    await Attendance.deleteMany({ patientId: patient._id });

    console.log('Cleaned up. Test finished.');
    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

runTest();
