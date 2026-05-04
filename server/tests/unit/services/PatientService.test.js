const Patient = require('../../../src/models/Patient');
const User = require('../../../src/models/User');
const Attendance = require('../../../src/models/Attendance');
const AuditLog = require('../../../src/models/AuditLog');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const eventBus = require('../../../src/events/eventBus');

jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/User');
jest.mock('../../../src/models/Attendance');
jest.mock('../../../src/models/AuditLog');
jest.mock('../../../src/events/eventBus');
jest.mock('qrcode');

const PatientService = require('../../../src/services/PatientService');

describe('PatientService', () => {
  let adminId;
  let patientId;
  const validId = '507f1f77bcf86cd799439011';

  beforeEach(() => {
    adminId = '69efd458db4290b251bd3191';
    patientId = '69f4e3ee0ff64f4ebf44cd1a';
    jest.clearAllMocks();
  });

  describe('checkDuplicatePhone', () => {
    it('should return true if phone exists', async () => {
      User.findOne.mockResolvedValue({ _id: 'user_id' });
      const result = await PatientService.checkDuplicatePhone('01012345678');
      expect(result.duplicate).toBe(true);
    });

    it('should return false if phone does not exist', async () => {
      User.findOne.mockResolvedValue(null);
      const result = await PatientService.checkDuplicatePhone('01012345678');
      expect(result.duplicate).toBe(false);
    });
  });

  describe('createPatient', () => {
    it('should create a patient and generate QR code', async () => {
      const mockSession = {
        withTransaction: jest.fn().mockImplementation(cb => cb()),
        endSession: jest.fn()
      };
      mongoose.startSession = jest.fn().mockResolvedValue(mockSession);
      
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue([{ _id: 'user_id' }]);
      
      const mockCreatedPatient = { 
        _id: validId, 
        name: 'New Patient', 
        sessionBalance: 0,
        toObject: jest.fn().mockReturnThis()
      };
      Patient.create.mockResolvedValue([mockCreatedPatient]);
      
      QRCode.toDataURL.mockResolvedValue('qr_data_url');
      Patient.findByIdAndUpdate.mockResolvedValue({ 
        ...mockCreatedPatient, 
        qrCode: 'qr_data_url',
        toObject: jest.fn().mockReturnThis()
      });

      const result = await PatientService.createPatient({
        name: 'New Patient',
        phone: '01012345678',
        password: 'pass'
      });

      expect(User.create).toHaveBeenCalled();
      expect(Patient.create).toHaveBeenCalled();
      expect(QRCode.toDataURL).toHaveBeenCalled();
      expect(result.qrCode).toBe('qr_data_url');
    });
  });

  describe('listPatients', () => {
    it('should filter patients by name or phone', async () => {
      const mockPatients = [
        { _id: validId, name: 'John Doe', phone: '010', sessionBalance: 5, toObject: jest.fn().mockReturnThis() }
      ];
      Patient.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue(mockPatients)
      });

      const result = await PatientService.listPatients({ query: 'Doe' });
      expect(result.length).toBe(1);
    });
  });

  describe('updateBalance', () => {
    it('should increment balance correctly (add)', async () => {
      const mockPatient = {
        _id: patientId,
        sessionBalance: 15,
        toObject: jest.fn().mockReturnThis()
      };
      Patient.findByIdAndUpdate.mockResolvedValue(mockPatient);
      AuditLog.create.mockResolvedValue({});

      const result = await PatientService.updateBalance(patientId, 10, 'add', adminId);
      expect(result.sessionBalance).toBe(15);
    });
  });

  describe('updateStatus', () => {
    it('should update patient status', async () => {
      const mockPatient = {
        _id: patientId,
        status: 'discharged',
        toObject: jest.fn().mockReturnThis()
      };
      Patient.findByIdAndUpdate.mockResolvedValue(mockPatient);
      AuditLog.create.mockResolvedValue({});

      const result = await PatientService.updateStatus(patientId, 'discharged', adminId);
      expect(result.status).toBe('discharged');
    });
  });

  describe('getPatientById', () => {
    it('should return formatted patient with history', async () => {
      const mockPatient = { 
        _id: validId, 
        name: 'Test', 
        sessionBalance: 5,
        toObject: jest.fn().mockReturnThis()
      };
      Patient.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        then: (resolve) => resolve(mockPatient)
      });
      Attendance.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      });

      const result = await PatientService.getPatientById(validId);
      expect(result.name).toBe('Test');
      expect(result.attendanceHistory).toEqual([]);
    });

    it('should throw if not found', async () => {
      Patient.findById.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        then: (resolve) => resolve(null)
      });

      await expect(PatientService.getPatientById(validId)).rejects.toThrow('Patient not found');
    });
  });

  describe('updatePatient', () => {
    it('should update patient and format result', async () => {
      const mockPatient = { 
        _id: validId, 
        name: 'Updated', 
        sessionBalance: 5,
        toObject: jest.fn().mockReturnThis()
      };
      Patient.findByIdAndUpdate.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        then: (resolve) => resolve(mockPatient)
      });

      const result = await PatientService.updatePatient(validId, { name: 'Updated' });
      expect(result.name).toBe('Updated');
    });
  });
});
