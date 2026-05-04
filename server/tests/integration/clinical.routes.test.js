const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const Patient = require('../../src/models/Patient');
const Attendance = require('../../src/models/Attendance');
const User = require('../../src/models/User');
const { generateAccessToken } = require('../../src/utils/jwt');
const patientClinicalFactory = require('../fixtures/patientClinicalFactory');

jest.setTimeout(60000);

let mongoServer;
let adminToken;
let adminUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Create admin user for auth
  adminUser = await User.create({
    phone: '01012345678',
    password: 'password123',
    role: 'admin',
    active: true
  });
  adminToken = generateAccessToken({ userId: adminUser._id, role: 'admin' });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Clinical Session Integration Tests', () => {
  let patient;

  beforeEach(async () => {
    await Patient.deleteMany({});
    await Attendance.deleteMany({});

    patient = await Patient.create({
      name: 'Integration Test Patient',
      phone: '01122334455',
      userId: new mongoose.Types.ObjectId(),
      clinicalNotes: [
        { body: 'Old Info', severity: 'info', createdBy: adminUser._id, createdAt: new Date(Date.now() - 10000) },
        { body: 'New Info', severity: 'info', createdBy: adminUser._id, createdAt: new Date() },
        { body: 'Critical Alert', severity: 'critical', createdBy: adminUser._id }
      ],
      doctorVisitNotes: [
        { body: 'Unread Doc Note', doctorType: 'Orthopedic', createdBy: adminUser._id }
      ],
      treatmentProgram: [
        { modality: 'TENS', durationMinutes: 15, isActive: true }
      ]
    });
  });

  describe('GET /api/clinical/:id/session', () => {
    it('should return aggregated payload with correct sorting', async () => {
      const res = await request(app)
        .get(`/api/clinical/${patient._id}/session`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('clinicalNotes');
      expect(res.body).toHaveProperty('doctorVisitNotes');
      expect(res.body).toHaveProperty('treatmentProgram');

      // Sort check: Critical should be first
      expect(res.body.clinicalNotes[0].severity).toBe('critical');
      // Then newest info
      expect(res.body.clinicalNotes[1].body).toBe('New Info');
    });
  });

  describe('Doctor Note Acknowledgment & Proceed Gate', () => {
    it('should block proceed if unread doctor notes exist', async () => {
      const res = await request(app)
        .get(`/api/clinical/${patient._id}/proceed-gate`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.canProceed).toBe(false);
      expect(res.body.blockingReason).toBe('UNREAD_DOCTOR_NOTES');
    });

    it('should allow proceed after acknowledging doctor note', async () => {
      const noteId = patient.doctorVisitNotes[0]._id;

      // Ack the note
      const ackRes = await request(app)
        .post(`/api/clinical/${patient._id}/doctor-notes/${noteId}/ack`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ comment: 'All good' });

      expect(ackRes.status).toBe(200);

      // Check gate again
      const gateRes = await request(app)
        .get(`/api/clinical/${patient._id}/proceed-gate`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(gateRes.status).toBe(200);
      expect(gateRes.body.canProceed).toBe(true);
    });
  });

  describe('Clinical Note Acknowledgment (Session Scoped)', () => {
    it('should persist clinical ack on attendance record', async () => {
      // Create a dummy attendance record
      const attendance = await Attendance.create({
        patientId: patient._id,
        method: 'manual',
        checkedInBy: adminUser._id,
        dayKey: '2026-04-28'
      });

      const noteId = patient.clinicalNotes[0]._id;

      const res = await request(app)
        .post(`/api/clinical/attendances/${attendance._id}/clinical-notes/ack`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ noteId });

      expect(res.status).toBe(200);
      expect(res.body.acknowledgedClinicalNotes).toContain(noteId.toString());

      // Verify in DB
      const updatedAttendance = await Attendance.findById(attendance._id);
      expect(updatedAttendance.acknowledgedClinicalNotes).toContainEqual(noteId);
    });
  });
});
