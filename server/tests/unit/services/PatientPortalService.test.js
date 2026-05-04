const PatientPortalService = require('../../../src/services/PatientPortalService');
const Patient = require('../../../src/models/Patient');
const Attendance = require('../../../src/models/Attendance');

jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/Attendance');

describe('PatientPortalService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should query portal data by authenticated user id, not phone number', async () => {
    const mockPatient = {
      _id: 'patient1',
      userId: 'user1',
      name: 'Mona',
      phone: '01012345678',
      sessionBalance: 4,
      status: 'active',
      companyId: { name: 'Private' },
      treatmentProgram: [{ modality: 'TENS', durationMinutes: 15, isActive: true }],
      clinicalNotes: [{ body: 'Avoid TENS', severity: 'critical', isActive: true }],
      doctorVisitNotes: [{ body: 'Increase resistance', acknowledged: false }]
    };
    Patient.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(mockPatient)
    });
    Attendance.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      select: jest.fn().mockResolvedValue([{ method: 'manual', timestamp: new Date() }])
    });

    const result = await PatientPortalService.getPortalData('user1');

    expect(Patient.findOne).toHaveBeenCalledWith({ userId: 'user1', status: 'active' });
    expect(result.profile.name).toBe('Mona');
    expect(result.treatmentProgram).toHaveLength(1);
    expect(result.activeClinicalNotes).toHaveLength(1);
    expect(result.doctorVisitNotes).toHaveLength(1);
  });

  it('should block portal access when the linked patient is not active', async () => {
    Patient.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue(null)
    });

    await expect(PatientPortalService.getPortalData('user1'))
      .rejects
      .toThrow('Patient not found or deactivated');
  });
});
