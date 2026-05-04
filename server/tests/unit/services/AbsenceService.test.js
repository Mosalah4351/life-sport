const AbsenceService = require('../../../src/services/AbsenceService');
const Patient = require('../../../src/models/Patient');
const Attendance = require('../../../src/models/Attendance');
const AlertService = require('../../../src/services/AlertService');
const SmsService = require('../../../src/services/SmsService');
const eventBus = require('../../../src/events/eventBus');

jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/Attendance');
jest.mock('../../../src/services/AlertService');
jest.mock('../../../src/services/SmsService');
jest.mock('../../../src/events/eventBus');

describe('AbsenceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('detectAbsences', () => {
    it('should check all active patients with schedules', async () => {
      const mockPatients = [
        { _id: 'p1', name: 'John', phone: '010', weeklySchedule: ['Sunday', 'Monday', 'Tuesday'] }
      ];
      Patient.find.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockPatients)
      });
      
      // Mock _checkPatientAbsence to avoid deep logic in first test
      const spy = jest.spyOn(AbsenceService, '_checkPatientAbsence').mockResolvedValue();

      await AbsenceService.detectAbsences();

      expect(Patient.find).toHaveBeenCalled();
      expect(spy).toHaveBeenCalledWith(mockPatients[0]);
      
      spy.mockRestore();
    });
  });

  describe('_checkPatientAbsence', () => {
    it('should create an alert and send SMS if 2 scheduled sessions are missed', async () => {
      const patient = {
        _id: 'p1',
        name: 'John',
        phone: '010',
        weeklySchedule: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      };

      Attendance.findOne.mockResolvedValue(null); // No attendance found for any day
      
      const mockAlert = {
        _id: 'a1',
        metadata: {},
        save: jest.fn().mockResolvedValue(this)
      };
      AlertService.createOrUpdateAlert.mockResolvedValue(mockAlert);
      SmsService.sendAbsenceWarning.mockResolvedValue({ success: true });

      await AbsenceService._checkPatientAbsence(patient);

      expect(Attendance.findOne).toHaveBeenCalledTimes(2);
      expect(AlertService.createOrUpdateAlert).toHaveBeenCalled();
      expect(SmsService.sendAbsenceWarning).toHaveBeenCalled();
      expect(eventBus.emit).toHaveBeenCalledWith('alert.created', expect.anything());
    });

    it('should skip excused absences when counting consecutive missed sessions', async () => {
      const patient = {
        _id: 'p1',
        name: 'John',
        phone: '010',
        weeklySchedule: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      };

      Attendance.findOne
        .mockResolvedValueOnce({ excusedAbsence: true })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      const mockAlert = {
        _id: 'a1',
        metadata: {},
        save: jest.fn().mockResolvedValue(this)
      };
      AlertService.createOrUpdateAlert.mockResolvedValue(mockAlert);
      SmsService.sendAbsenceWarning.mockResolvedValue({ success: true });

      await AbsenceService._checkPatientAbsence(patient);

      expect(Attendance.findOne).toHaveBeenCalledTimes(3);
      expect(AlertService.createOrUpdateAlert).toHaveBeenCalledWith(expect.objectContaining({
        message: 'John missed 2 consecutive sessions'
      }));
    });

    it('should not create alert when no scheduled days are available', async () => {
      const patient = {
        _id: 'p1',
        name: 'John',
        phone: '010',
        weeklySchedule: [] // No scheduled days
      };

      await AbsenceService._checkPatientAbsence(patient);

      expect(AlertService.createOrUpdateAlert).not.toHaveBeenCalled();
    });
  });
});
