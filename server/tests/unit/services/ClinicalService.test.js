const ClinicalService = require('../../../src/services/ClinicalService');
const Patient = require('../../../src/models/Patient');

jest.mock('../../../src/models/Patient');

describe('ClinicalService', () => {
  let patientId;

  beforeEach(() => {
    patientId = '69f4e3ee0ff64f4ebf44cd1a';
    jest.clearAllMocks();
  });

  describe('addClinicalNote', () => {
    it('should add a clinical note', async () => {
      const mockPatient = {
        _id: patientId,
        clinicalNotes: {
          push: jest.fn()
        },
        save: jest.fn().mockResolvedValue(true)
      };

      Patient.findById.mockResolvedValue(mockPatient);

      await ClinicalService.addClinicalNote(patientId, { message: 'Alert' });

      expect(mockPatient.clinicalNotes.push).toHaveBeenCalled();
      expect(mockPatient.save).toHaveBeenCalled();
    });
  });

  describe('addDoctorVisitNote', () => {
    it('should add a doctor visit note', async () => {
      const mockPatient = {
        _id: patientId,
        doctorVisitNotes: {
          push: jest.fn()
        },
        save: jest.fn().mockResolvedValue(true)
      };

      Patient.findById.mockResolvedValue(mockPatient);

      await ClinicalService.addDoctorVisitNote(patientId, { doctorName: 'Dr. Smith' });

      expect(mockPatient.doctorVisitNotes.push).toHaveBeenCalled();
      expect(mockPatient.save).toHaveBeenCalled();
    });
  });

  describe('deactivateClinicalNote', () => {
    it('should deactivate a note', async () => {
      const mockNote = { _id: 'n1', isActive: true };
      const mockPatient = {
        clinicalNotes: { id: jest.fn().mockReturnValue(mockNote) },
        save: jest.fn().mockResolvedValue(true)
      };
      Patient.findById.mockResolvedValue(mockPatient);

      await ClinicalService.deactivateClinicalNote(patientId, 'n1', 'actor1');

      expect(mockNote.isActive).toBe(false);
    });
  });

  describe('updateTreatmentProgram', () => {
    it('should replace treatment program', async () => {
      const mockProgram = [{ modality: 'PT' }];
      Patient.findByIdAndUpdate.mockResolvedValue({ treatmentProgram: mockProgram });

      const result = await ClinicalService.updateTreatmentProgram(patientId, mockProgram);

      expect(result.treatmentProgram.length).toBe(1);
    });
  });
});
