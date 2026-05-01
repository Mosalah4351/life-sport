const { formatInTimeZone, toDate } = require('date-fns-tz');
const Attendance = require('../models/Attendance');
const Alert = require('../models/Alert');
const Patient = require('../models/Patient');
const Company = require('../models/Company');
const Contract = require('../models/Contract');

class DashboardController {
  /**
   * Get unified dashboard data for Admin/Receptionist
   * GET /api/dashboard
   */
  async getAdminDashboard(req, res) {
    try {
      const timeZone = 'Africa/Cairo';
      const now = new Date();
      
      // 1. Calculate Today's range in Cairo time
      // dayKey is usually 'yyyy-MM-dd'
      const todayKey = formatInTimeZone(now, timeZone, 'yyyy-MM-dd');

      // 2. Fetch data in parallel
      const [checkIns, alerts, zeroBalancePatients] = await Promise.all([
        // Today's check-ins
        Attendance.find({ dayKey: todayKey })
          .populate('patientId', 'name phone sessionBalance')
          .sort('-timestamp')
          .limit(50),
          
        // Active alerts
        Alert.find({ status: 'active' })
          .populate('patientId', 'name phone')
          .sort('-createdAt'),
          
        // Zero balance patients (active only)
        Patient.find({ 
          sessionBalance: { $lte: 0 },
          status: 'active'
        }).select('name phone sessionBalance lastCheckIn companyId')
          .limit(20)
      ]);

      // 3. Billing Summary (Aggregation)
      // Matching check-ins within the current month (Cairo time)
      const startOfMonthStr = formatInTimeZone(now, timeZone, 'yyyy-MM-01');
      const currentMonthStart = toDate(`${startOfMonthStr}T00:00:00`, { timeZone });
      
      const billingSummary = await Attendance.aggregate([
        {
          $match: {
            timestamp: { $gte: currentMonthStart }
          }
        },
        {
          $lookup: {
            from: 'patients',
            localField: 'patientId',
            foreignField: '_id',
            as: 'patient'
          }
        },
        { $unwind: '$patient' },
        {
          $match: {
            'patient.companyId': { $ne: null }
          }
        },
        {
          $lookup: {
            from: 'companies',
            localField: 'patient.companyId',
            foreignField: '_id',
            as: 'company'
          }
        },
        { $unwind: '$company' },
        {
          $lookup: {
            from: 'contracts',
            localField: 'patient.contractId',
            foreignField: '_id',
            as: 'contract'
          }
        },
        { $unwind: { path: '$contract', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$company._id',
            companyName: { $first: '$company.name' },
            sessionCount: { $sum: 1 },
            totalRevenue: {
              $sum: { $ifNull: ['$contract.pricePerSession', 0] }
            }
          }
        },
        { $sort: { sessionCount: -1 } }
      ]);

      return res.status(200).json({
        status: 'success',
        data: {
          checkIns,
          alerts,
          zeroBalance: zeroBalancePatients,
          billingSummary
        }
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new DashboardController();
