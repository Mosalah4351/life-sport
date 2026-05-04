const AlertService = require('../../../src/services/AlertService');
const Alert = require('../../../src/models/Alert');
const mongoose = require('mongoose');

jest.mock('../../../src/models/Alert');

describe('AlertService', () => {
  let patientId;
  let alertId;
  let userId;

  beforeEach(() => {
    patientId = new mongoose.Types.ObjectId().toString();
    alertId = new mongoose.Types.ObjectId().toString();
    userId = new mongoose.Types.ObjectId().toString();
    jest.clearAllMocks();
  });

  describe('createOrUpdateAlert', () => {
    it('should create or update an alert and return populated result', async () => {
      const mockAlert = { _id: alertId, type: 'absence', patientId };
      
      // Mock the chain: Alert.findOneAndUpdate().populate()
      const mockQuery = {
        populate: jest.fn().mockResolvedValue(mockAlert)
      };
      Alert.findOneAndUpdate.mockReturnValue(mockQuery);

      const result = await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId,
        message: 'Patient absent'
      });

      expect(Alert.findOneAndUpdate).toHaveBeenCalled();
      expect(mockQuery.populate).toHaveBeenCalled();
      expect(result._id).toBe(alertId);
    });
  });

  describe('findForRole', () => {
    it('should keep absence and balance alerts visible to admins', async () => {
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis()
      };
      Alert.find.mockReturnValue(mockQuery);

      await AlertService.findForRole('admin', { status: 'active' });

      expect(Alert.find).toHaveBeenCalledWith({ status: 'active' });
    });

    it('should restrict physios to clinical alerts even when another type is requested', async () => {
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis()
      };
      Alert.find.mockReturnValue(mockQuery);

      await AlertService.findForRole('physio', { status: 'active', type: 'absence' });

      expect(Alert.find).toHaveBeenCalledWith({
        status: 'active',
        type: { $in: ['clinical'] }
      });
    });
  });

  describe('acknowledge', () => {
    it('should mark alert as acknowledged', async () => {
      const mockAlert = { _id: alertId, status: 'acknowledged' };
      Alert.findOneAndUpdate.mockResolvedValue(mockAlert);

      const result = await AlertService.acknowledge(alertId, userId);

      expect(result.status).toBe('acknowledged');
    });
  });

  describe('resolve', () => {
    it('should mark alert as resolved', async () => {
      const mockAlert = { _id: alertId, status: 'resolved' };
      Alert.findByIdAndUpdate.mockResolvedValue(mockAlert);

      const result = await AlertService.resolve(alertId, userId, 'Called patient');

      expect(result.status).toBe('resolved');
    });
  });
});
