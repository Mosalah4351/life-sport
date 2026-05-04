const ClinicalSessionService = require('../../../src/services/ClinicalSessionService');
const Patient = require('../../../src/models/Patient');
const Attendance = require('../../../src/models/Attendance');

jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/Attendance');

describe('ClinicalSessionService', () => {
  let patientId;

  beforeEach(() => {
    patientId = '69f4e3ee0ff64f4ebf44cd1a';
    jest.clearAllMocks();
  });

  describe('checkProceedGate', () => {
    it('should allow proceed if no unread doctor notes', async () => {
      const mockPatient = {
        _id: patientId,
        doctorVisitNotes: [
          { acknowledged: true, note: 'Done' }
        ]
      };

      Patient.findById.mockResolvedValue(mockPatient);

      const result = await ClinicalSessionService.checkProceedGate(patientId);

      expect(result.canProceed).toBe(true);
    });

    it('should block proceed if there are unread doctor notes', async () => {
      const mockPatient = {
        _id: patientId,
        doctorVisitNotes: [
          { acknowledged: false, note: 'Important!' }
        ]
      };

      Patient.findById.mockResolvedValue(mockPatient);

      const result = await ClinicalSessionService.checkProceedGate(patientId);

      expect(result.canProceed).toBe(false);
      expect(result.reason).toBe('unread_doctor_notes');
    });
  });

  describe('getClinicalSessionPayload', () => {
    it('should return notes sorted by severity', async () => {
      const mockPatient = {
        clinicalNotes: [
          { severity: 'info', isActive: true, createdAt: new Date(100) },
          { severity: 'critical', isActive: true, createdAt: new Date(200) }
        ],
        doctorVisitNotes: [],
        treatmentProgram: []
      };

      Patient.findById.mockResolvedValue(mockPatient);

      const result = await ClinicalSessionService.getClinicalSessionPayload(patientId);

      expect(result.clinicalNotes[0].severity).toBe('critical');
    });
  });

  describe('acknowledgeClinicalNote', () => {
    it('should add note to acknowledged list', async () => {
      const mockAttendance = {
        _id: 'att_id',
        acknowledgedClinicalNotes: [],
        save: jest.fn().mockResolvedValue(true)
      };
      Attendance.findById.mockResolvedValue(mockAttendance);

      await ClinicalSessionService.acknowledgeClinicalNote('att_id', 'note_1');

      expect(mockAttendance.acknowledgedClinicalNotes).toContain('note_1');
      expect(mockAttendance.save).toHaveBeenCalled();
    });
  });

  describe('acknowledgeDoctorNote', () => {
    it('should mark note as acknowledged', async () => {
      const mockNote = { _id: 'n1', acknowledged: false };
      const mockPatient = {
        _id: patientId,
        doctorVisitNotes: {
          id: jest.fn().mockReturnValue(mockNote)
        },
        save: jest.fn().mockResolvedValue(true)
      };
      Patient.findById.mockResolvedValue(mockPatient);

      await ClinicalSessionService.acknowledgeDoctorNote(patientId, 'n1', 'admin1');

      expect(mockNote.acknowledged).toBe(true);
      expect(mockPatient.save).toHaveBeenCalled();
    });
  });
});
