const CheckinService = require('../../../src/services/CheckinService');
const Patient = require('../../../src/models/Patient');
const Attendance = require('../../../src/models/Attendance');
const AuditLog = require('../../../src/models/AuditLog');
const eventBus = require('../../../src/events/eventBus');
const ClinicalSessionService = require('../../../src/services/ClinicalSessionService');
const mongoose = require('mongoose');

jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/Attendance');
jest.mock('../../../src/models/AuditLog');
jest.mock('../../../src/events/eventBus');
jest.mock('../../../src/services/ClinicalSessionService');

describe('CheckinService', () => {
  let adminId;
  let patientId;
  const validId = '507f1f77bcf86cd799439011';

  beforeEach(() => {
    adminId = '69efd458db4290b251bd3191';
    patientId = '69f4e3ee0ff64f4ebf44cd1a';
    jest.clearAllMocks();
    ClinicalSessionService.checkProceedGate.mockResolvedValue({ canProceed: true });
  });

  describe('checkIn', () => {
    it('should successfully check in a patient with enough balance', async () => {
      const mockPatient = {
        _id: patientId,
        name: 'John Doe',
        sessionBalance: 5,
        status: 'active',
        toObject: jest.fn().mockReturnThis()
      };

      Attendance.findOne.mockResolvedValue(null);
      Patient.findById.mockResolvedValue(mockPatient);
      Patient.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Attendance.create.mockResolvedValue({ _id: 'att_id' });

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('success');
      expect(Patient.updateOne).toHaveBeenCalledWith(
        expect.objectContaining({ sessionBalance: { $gt: 0 } }),
        expect.objectContaining({ $inc: { sessionBalance: -1 } })
      );
      expect(eventBus.emit).toHaveBeenCalledWith('checkin.completed', expect.anything());
    });

    it('should block check-in if balance is zero', async () => {
      const mockPatient = {
        _id: patientId,
        name: 'John Doe',
        sessionBalance: 0,
        status: 'active',
        toObject: jest.fn().mockReturnThis()
      };

      Attendance.findOne.mockResolvedValue(null);
      Patient.findById.mockResolvedValue(mockPatient);

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('blocked');
      expect(result.reason).toBe('zero_balance');
    });

    it('should warn check-in if patient is on hold', async () => {
      const mockPatient = {
        _id: patientId,
        name: 'John Doe',
        sessionBalance: 10,
        status: 'on_hold',
        toObject: jest.fn().mockReturnThis()
      };

      Attendance.findOne.mockResolvedValue(null);
      Patient.findById.mockResolvedValue(mockPatient);

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('warn');
      expect(result.conditions).toContain('on_hold');
    });

    it('should block check-in if clinical gate fails', async () => {
      const mockPatient = { _id: patientId, sessionBalance: 5, status: 'active', toObject: jest.fn().mockReturnThis() };
      Patient.findById.mockResolvedValue(mockPatient);
      Attendance.findOne.mockResolvedValue(null);
      ClinicalSessionService.checkProceedGate.mockResolvedValue({ canProceed: false, reason: 'unread_doctor_note' });

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('blocked');
      expect(result.reason).toBe('unread_doctor_note');
    });

    it('should warn if daily limit reached', async () => {
      const mockPatient = { 
        _id: patientId, sessionBalance: 5, status: 'active', 
        maxSessionsPerDay: 1,
        toObject: jest.fn().mockReturnThis() 
      };
      Patient.findById.mockResolvedValue(mockPatient);
      Attendance.findOne.mockResolvedValue(null);
      Attendance.countDocuments.mockResolvedValue(1); // 1 today

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('warn');
      expect(result.conditions).toContain('daily_limit');
    });

    it('should allow override with audit logging', async () => {
      const mockPatient = { 
        _id: patientId, name: 'John Doe', sessionBalance: 5, status: 'on_hold', 
        toObject: jest.fn().mockReturnThis() 
      };
      Patient.findById.mockResolvedValue(mockPatient);
      Attendance.findOne.mockResolvedValue(null);
      Patient.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Attendance.create.mockResolvedValue({ _id: 'att_id' });
      AuditLog.create.mockResolvedValue({});

      const result = await CheckinService.checkIn(patientId, 'manual', adminId, 'Emergency override');

      expect(result.status).toBe('success');
      expect(AuditLog.create).toHaveBeenCalled();
    });

    it('should persist the self-pay price on the attendance record at check-in time', async () => {
      const mockPatient = {
        _id: patientId,
        name: 'Self Pay Patient',
        sessionBalance: 5,
        status: 'active',
        selfPayPrice: 250,
        toObject: jest.fn().mockReturnThis()
      };
      Attendance.findOne.mockResolvedValue(null);
      Patient.findById.mockResolvedValue(mockPatient);
      Patient.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Attendance.create.mockResolvedValue({ _id: 'att_id' });

      const result = await CheckinService.checkIn(patientId, 'manual', adminId);

      expect(result.status).toBe('success');
      expect(Attendance.create).toHaveBeenCalledWith(expect.objectContaining({
        priceAtCheckIn: 250
      }));
    });

    it('should deduplicate rapid scans (within 5 seconds)', async () => {
      const mockRecentAttendance = { patientId, timestamp: new Date() };
      Attendance.findOne.mockResolvedValue(mockRecentAttendance);
      Patient.findById.mockResolvedValue({ name: 'John Doe', toObject: jest.fn().mockReturnThis() });

      const result = await CheckinService.checkIn(patientId, 'qr', adminId);

      expect(result.status).toBe('success');
      expect(result.duplicate).toBe(true);
      expect(Patient.updateOne).not.toHaveBeenCalled();
    });

    it('should throw error if patient not found', async () => {
      Attendance.findOne.mockResolvedValue(null);
      Patient.findById.mockResolvedValue(null);
      await expect(CheckinService.checkIn(validId, 'manual', adminId)).rejects.toThrow('Patient not found');
    });
  });

  describe('getHistory', () => {
    it('should return paginated history with formatted fields', async () => {
      const mockPatient = { 
        name: 'Jane Doe', phone: '011', companyId: 'c1', 
        selfPayPrice: 200, toObject: jest.fn().mockReturnThis() 
      };
      const mockAttendances = [{
        _id: 'att1',
        patientId: mockPatient,
        timestamp: new Date(),
        toObject: function() { return this; }
      }];

      Attendance.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockAttendances)
      });
      Attendance.countDocuments.mockResolvedValue(1);

      const result = await CheckinService.getHistory(1, 10);

      expect(result.history.length).toBe(1);
      expect(result.history[0].patientName).toBe('Jane Doe');
      expect(result.pagination.total).toBe(1);
    });

    it('should handle today filter', async () => {
      Attendance.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });
      
      await CheckinService.getHistory(1, 10, 'today');
      
      expect(Attendance.find).toHaveBeenCalledWith(expect.objectContaining({
        timestamp: expect.anything()
      }));
    });
  });

  describe('recordExcusedAbsence', () => {
    it('should create an excused absence without decrementing patient balance', async () => {
      const mockPatient = {
        _id: patientId,
        name: 'John Doe',
        sessionBalance: 5,
        status: 'active'
      };
      const mockAttendance = {
        _id: 'excused1',
        patientId,
        method: 'excused',
        excusedAbsence: true,
        dayKey: '2026-05-04'
      };
      Patient.findById.mockResolvedValue(mockPatient);
      Attendance.findOneAndUpdate.mockResolvedValue(mockAttendance);

      const result = await CheckinService.recordExcusedAbsence(
        patientId,
        '2026-05-04',
        adminId,
        'Called ahead'
      );

      expect(Patient.updateOne).not.toHaveBeenCalled();
      expect(Attendance.findOneAndUpdate).toHaveBeenCalledWith(
        { patientId, dayKey: '2026-05-04', excusedAbsence: true },
        expect.objectContaining({
          $set: expect.objectContaining({
            method: 'excused',
            checkedInBy: adminId,
            overrideReason: 'Called ahead',
            excusedAbsence: true
          })
        }),
        expect.objectContaining({ upsert: true, new: true })
      );
      expect(result.attendance).toBe(mockAttendance);
    });
  });
});
