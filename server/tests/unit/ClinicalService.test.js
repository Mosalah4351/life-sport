const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const ClinicalService = require('../../src/services/ClinicalService');
const Patient = require('../../src/models/Patient');
const patientClinicalFactory = require('../fixtures/patientClinicalFactory');

jest.setTimeout(120000); // 120s for MongoMemoryServer download/init

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Patient.deleteMany({});
});

describe('ClinicalService Unit Tests', () => {
  let patient;

  beforeEach(async () => {
    // Create a base patient for clinical tests
    patient = await Patient.create({
      name: 'John Doe',
      phone: '01012345678',
      userId: new mongoose.Types.ObjectId()
    });
  });

  describe('Clinical Notes (CLN-01, CLN-04)', () => {
    it('should add a clinical note to a patient', async () => {
      const noteData = patientClinicalFactory.createClinicalNote({
        body: 'Severe knee pain',
        severity: 'critical'
      });

      const result = await ClinicalService.addClinicalNote(patient._id, noteData);
      
      expect(result.clinicalNotes).toHaveLength(1);
      expect(result.clinicalNotes[0].body).toBe('Severe knee pain');
      expect(result.clinicalNotes[0].severity).toBe('critical');
      expect(result.clinicalNotes[0].isActive).toBe(true);
    });

    it('should deactivate a clinical note', async () => {
      // Setup: add a note first
      const noteData = patientClinicalFactory.createClinicalNote({
        body: 'Temporary pain',
        severity: 'info'
      });
      const updated = await ClinicalService.addClinicalNote(patient._id, noteData);
      const noteId = updated.clinicalNotes[0]._id;

      const result = await ClinicalService.deactivateClinicalNote(patient._id, noteId);
      
      expect(result.clinicalNotes[0].isActive).toBe(false);
    });
  });

  describe('Doctor Visit Notes (DOC-01)', () => {
    it('should add a doctor visit note', async () => {
      const noteData = patientClinicalFactory.createDoctorVisitNote({
        doctorType: 'Orthopedic',
        instructions: 'Rest for 2 weeks'
      });

      const result = await ClinicalService.addDoctorVisitNote(patient._id, noteData);
      
      expect(result.doctorVisitNotes).toHaveLength(1);
      expect(result.doctorVisitNotes[0].doctorType).toBe('Orthopedic');
      expect(result.doctorVisitNotes[0].instructions).toBe('Rest for 2 weeks');
    });
  });

  describe('Treatment Program (TRT-01, TRT-02, D-14..D-17)', () => {
    it('should replace the treatment program', async () => {
      const program = [
        patientClinicalFactory.createTreatmentRow({ modality: 'TENS', durationMinutes: 15 }),
        patientClinicalFactory.createTreatmentRow({ modality: 'LASER', durationMinutes: 10 })
      ];

      const result = await ClinicalService.updateTreatmentProgram(patient._id, program);
      
      expect(result.treatmentProgram).toHaveLength(2);
      expect(result.treatmentProgram[0].modality).toBe('TENS');
      expect(result.treatmentProgram[1].modality).toBe('LASER');
    });

    it('should reject non-integer duration for active treatment rows', async () => {
      const program = [
        patientClinicalFactory.createTreatmentRow({ modality: 'TENS', durationMinutes: 15.5 })
      ];

      await expect(ClinicalService.updateTreatmentProgram(patient._id, program))
        .rejects.toThrow();
    });

    it('should reject missing duration for active treatment rows', async () => {
      const program = [
        { modality: 'TENS', isActive: true } // missing durationMinutes
      ];

      await expect(ClinicalService.updateTreatmentProgram(patient._id, program))
        .rejects.toThrow();
    });

    it('should reject modalities outside the allowed treatment card list', async () => {
      const program = [
        patientClinicalFactory.createTreatmentRow({ modality: 'Custom Method X', durationMinutes: 20 })
      ];

      await expect(ClinicalService.updateTreatmentProgram(patient._id, program))
        .rejects
        .toThrow();
    });
  });
});
