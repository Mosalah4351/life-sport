const Attendance = require('../models/Attendance');
const Alert = require('../models/Alert');
const Patient = require('../models/Patient');
const Company = require('../models/Company');
const { startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek } = require('date-fns');
const { toDate } = require('date-fns-tz');

const CAIRO_TZ = 'Africa/Cairo';

class DashboardService {
  /**
   * Get unified dashboard data for Admin/Receptionist
   * @returns {Promise<Object>}
   */
  async getAdminDashboardData() {
    const now = new Date();
    const startOfToday = startOfDay(toDate(now, { timeZone: CAIRO_TZ }));
    const endOfToday = endOfDay(toDate(now, { timeZone: CAIRO_TZ }));
    
    const startOfThisWeek = startOfWeek(toDate(now, { timeZone: CAIRO_TZ }));
    const endOfThisWeek = endOfWeek(toDate(now, { timeZone: CAIRO_TZ }));

    const startOfThisMonth = startOfMonth(toDate(now, { timeZone: CAIRO_TZ }));
    const endOfThisMonth = endOfMonth(toDate(now, { timeZone: CAIRO_TZ }));

    const [checkIns, alerts, refillQueue, billingSummary, activePatientsCount, revenueData] = await Promise.all([
      this._getTodayCheckIns(startOfToday, endOfToday),
      this._getActiveAlerts(),
      this._getZeroBalancePatients(),
      this._getMonthlyBillingSummary(startOfThisMonth, endOfThisMonth),
      this._getActivePatientsCount(),
      this._getRevenueStats(startOfToday, endOfToday, startOfThisWeek, endOfThisWeek, startOfThisMonth, endOfThisMonth)
    ]);

    return {
      checkIns,
      alerts,
      refillQueue,
      billingSummary,
      stats: {
        activePatients: activePatientsCount,
        todayCheckins: checkIns.length,
        revenue: revenueData
      }
    };
  }

  /**
   * Get focused clinical dashboard data for Physiotherapists
   * @returns {Promise<Object>}
   */
  async getPhysioDashboardData() {
    const now = new Date();
    const startOfToday = startOfDay(toDate(now, { timeZone: CAIRO_TZ }));
    const endOfToday = endOfDay(toDate(now, { timeZone: CAIRO_TZ }));

    const [checkIns, alerts, activePatientsCount] = await Promise.all([
      this._getTodayCheckIns(startOfToday, endOfToday),
      this._getActiveAlerts(),
      this._getActivePatientsCount()
    ]);

    // Filter alerts to only show clinical types for physio if needed, 
    // but usually all alerts are relevant except maybe billing ones.
    // For now, return all active alerts.

    return {
      checkIns,
      alerts,
      stats: {
        activePatients: activePatientsCount,
        todayCheckins: checkIns.length
      }
    };
  }

  async _getTodayCheckIns(start, end) {
    return Attendance.find({
      timestamp: { $gte: start, $lte: end }
    })
    .populate('patientId', 'name phone sessionBalance companyId')
    .sort({ timestamp: -1 })
    .limit(50);
  }

  async _getActiveAlerts() {
    return Alert.find({ status: 'active' })
    .populate('patientId', 'name phone')
    .sort({ priority: -1, createdAt: -1 });
  }

  async _getZeroBalancePatients() {
    return Patient.find({
      status: 'active',
      sessionBalance: { $lte: 0 }
    })
    .select('name phone sessionBalance')
    .sort({ sessionBalance: 1, name: 1 });
  }

  async _getActivePatientsCount() {
    return Patient.countDocuments({ status: 'active' });
  }

  async _getRevenueStats(dayS, dayE, weekS, weekE, monthS, monthE) {
    const [daily, weekly, monthly] = await Promise.all([
      this._calculateRevenue(dayS, dayE),
      this._calculateRevenue(weekS, weekE),
      this._calculateRevenue(monthS, monthE)
    ]);
    return { daily, weekly, monthly };
  }

  async _calculateRevenue(start, end) {
    const result = await Attendance.aggregate([
      { $match: { timestamp: { $gte: start, $lte: end } } },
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
        $lookup: {
          from: 'contracts',
          localField: 'patient.contractId',
          foreignField: '_id',
          as: 'contract'
        }
      },
      {
        $project: {
          revenue: {
            $ifNull: [
              '$priceAtCheckIn',
              {
                $cond: [
                  { $gt: [{ $size: '$contract' }, 0] },
                  { $arrayElemAt: ['$contract.pricePerSession', 0] },
                  { $ifNull: ['$patient.selfPayPrice', 0] }
                ]
              }
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$revenue' }
        }
      }
    ]);
    return result[0]?.total || 0;
  }

  async _getMonthlyBillingSummary(start, end) {
    return Attendance.aggregate([
      { $match: { timestamp: { $gte: start, $lte: end } } },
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
        $lookup: {
          from: 'companies',
          localField: 'patient.companyId',
          foreignField: '_id',
          as: 'companyInfo'
        }
      },
      {
        $lookup: {
          from: 'contracts',
          localField: 'patient.contractId',
          foreignField: '_id',
          as: 'contract'
        }
      },
      {
        $group: {
          _id: '$patient.companyId',
          companyName: { $first: { $ifNull: [{ $arrayElemAt: ['$companyInfo.name', 0] }, 'Self-Pay'] } },
          totalSessions: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $ifNull: [
                '$priceAtCheckIn',
                {
                  $cond: [
                    { $gt: [{ $size: '$contract' }, 0] },
                    { $arrayElemAt: ['$contract.pricePerSession', 0] },
                    { $ifNull: ['$patient.selfPayPrice', 0] }
                  ]
                }
              ]
            }
          }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);
  }
}

module.exports = new DashboardService();
