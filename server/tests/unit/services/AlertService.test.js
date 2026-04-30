const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const AlertService = require('../../../src/services/AlertService');
const Alert = require('../../../src/models/Alert');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Alert.deleteMany({});
});

describe('AlertService', () => {
  const mockPatientId = new mongoose.Types.ObjectId();
  const mockUserId = new mongoose.Types.ObjectId();

  describe('createOrUpdateAlert', () => {
    it('should create a new active alert if none exists', async () => {
      const alertData = {
        type: 'absence',
        patientId: mockPatientId,
        message: 'Missed 2 sessions',
        severity: 'warning'
      };

      const result = await AlertService.createOrUpdateAlert(alertData);

      expect(result).toBeDefined();
      expect(result.type).toBe('absence');
      expect(result.patientId.toString()).toBe(mockPatientId.toString());
      expect(result.message).toBe('Missed 2 sessions');
      expect(result.status).toBe('active');

      const count = await Alert.countDocuments();
      expect(count).toBe(1);
    });

    it('should update existing active alert (deduplication)', async () => {
      // Create first alert
      await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId: mockPatientId,
        message: 'Missed 2 sessions',
        severity: 'warning'
      });

      // Update same type/patient
      const result = await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId: mockPatientId,
        message: 'Missed 3 sessions',
        severity: 'critical'
      });

      expect(result.message).toBe('Missed 3 sessions');
      expect(result.severity).toBe('critical');

      // Should still be only 1 document
      const count = await Alert.countDocuments();
      expect(count).toBe(1);
    });
    
    it('should create new alert if existing is acknowledged/resolved', async () => {
      // Create first alert and acknowledge it
      const first = await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId: mockPatientId,
        message: 'Missed 2 sessions',
      });
      await AlertService.acknowledge(first._id, mockUserId);

      // Create new alert
      const second = await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId: mockPatientId,
        message: 'Missed another session',
      });

      expect(second._id.toString()).not.toBe(first._id.toString());
      
      const count = await Alert.countDocuments();
      expect(count).toBe(2);
    });
  });

  describe('acknowledge and resolve', () => {
    it('should acknowledge an active alert', async () => {
      const alert = await AlertService.createOrUpdateAlert({
        type: 'low_balance',
        patientId: mockPatientId,
        message: 'Low balance'
      });

      const acked = await AlertService.acknowledge(alert._id, mockUserId);
      expect(acked.status).toBe('acknowledged');
    });

    it('should resolve an alert and record action', async () => {
      const alert = await AlertService.createOrUpdateAlert({
        type: 'clinical',
        patientId: mockPatientId,
        message: 'Clinical note'
      });

      const resolved = await AlertService.resolve(alert._id, mockUserId, 'contacted');
      expect(resolved.status).toBe('resolved');
      expect(resolved.resolutionAction).toBe('contacted');
      expect(resolved.resolvedBy.toString()).toBe(mockUserId.toString());
      expect(resolved.resolvedAt).toBeDefined();
    });
  });
});
