import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Alert from '../src/models/Alert.js';
import Patient from '../src/models/Patient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function seedAlerts() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');

    // Make sure we have at least one patient to attach alerts to
    let patient = await Patient.findOne({ status: 'active' });
    if (!patient) {
      patient = await Patient.create({
        qrCode: `MOCK-${Date.now()}`,
        name: 'John Doe',
        phone: '01000000099',
        userId: new mongoose.Types.ObjectId(),
        status: 'active'
      });
    }

    // Delete existing alerts to start fresh
    await Alert.deleteMany({});
    console.log('Cleared existing alerts');

    // Create a couple of dummy alerts
    await Alert.create([
      {
        type: 'low_balance',
        patientId: patient._id,
        severity: 'warning',
        message: `${patient.name} has only 1 session left.`,
        status: 'active'
      },
      {
        type: 'clinical',
        patientId: patient._id,
        severity: 'critical',
        message: `Critical clinical note added for ${patient.name}.`,
        status: 'active'
      }
    ]);

    console.log('Successfully seeded 2 active alerts for testing!');
    process.exit(0);
  } catch (err) {
    console.error('Failed to seed alerts:', err);
    process.exit(1);
  }
}

seedAlerts();
