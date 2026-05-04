const { formatInTimeZone } = require('date-fns-tz');
const { startOfWeek, startOfMonth } = require('date-fns');
const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');
const AuditLog = require('../models/AuditLog');
const eventBus = require('../events/eventBus');
const ClinicalSessionService = require('./ClinicalSessionService');

// In-memory lock to prevent parallel race conditions on the same patient
const processingPatients = new Set();

const logger = require('../utils/logger');

class CheckinService {
  async checkIn(patientId, method, actorId, override = null) {
    if (processingPatients.has(patientId)) {
      logger.info('[CheckinService] Blocked parallel request for patient');
      return { status: 'loading', message: 'processing_already' };
    }

    try {
      processingPatients.add(patientId);
      // 1a. Deduplication Guard: Check for duplicate scan within 5 seconds in DB
      const now = new Date();
      const recentAttendance = await Attendance.findOne({
        patientId,
        timestamp: { $gte: new Date(now.getTime() - 5000) }
      });
      if (recentAttendance) {
        const patient = await Patient.findById(patientId);
        return { 
          status: 'success', 
          duplicate: true,
          patient: this._formatPatientSummary(patient),
          attendance: recentAttendance
        };
      }
      
      const patientQuery = Patient.findById(patientId);
      const patient = typeof patientQuery.populate === 'function'
        ? await patientQuery.populate('contractId', 'pricePerSession')
        : await patientQuery;
    if (!patient) {
      throw new Error('Patient not found');
    }

    const CAIRO_TZ = 'Africa/Cairo';
    const dayKey = formatInTimeZone(now, CAIRO_TZ, 'yyyy-MM-dd');
    
    // Compute week and month boundaries in Cairo time for limit checks
    // We use the start of the week/month relative to current Cairo date
    const cairoDate = new Date(formatInTimeZone(now, CAIRO_TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"));
    const weekStart = startOfWeek(cairoDate, { weekStartsOn: 6 }); // Saturday start in Egypt
    const monthStart = startOfMonth(cairoDate);

    // 1. Hard Block: Zero Balance
    if (patient.sessionBalance <= 0) {
      return { 
        status: 'blocked', 
        reason: 'zero_balance',
        patient: this._formatPatientSummary(patient)
      };
    }

    // 1.5 Hard Block: Unread Doctor Notes (DOC-03)
    // D-12: Blocking gate for unread doctor notes.
    const clinicalGate = await ClinicalSessionService.checkProceedGate(patientId);
    if (!clinicalGate.canProceed) {
      return {
        status: 'blocked',
        reason: clinicalGate.reason,
        patient: this._formatPatientSummary(patient)
      };
    }

    // 2. Evaluate Warnings (Daily/Weekly/Monthly limits + On Hold)
    const warnings = [];
    
    // Check status
    if (patient.status === 'on_hold') {
      warnings.push('on_hold');
    }

    // Check Daily Limit
    if (patient.maxSessionsPerDay) {
      const dailyCount = await Attendance.countDocuments({
        patientId,
        dayKey
      });
      if (dailyCount >= patient.maxSessionsPerDay) {
        warnings.push('daily_limit');
      }
    }

    // Check Weekly Limit
    if (patient.maxSessionsPerWeek) {
      const weeklyCount = await Attendance.countDocuments({
        patientId,
        timestamp: { $gte: weekStart }
      });
      if (weeklyCount >= patient.maxSessionsPerWeek) {
        warnings.push('weekly_limit');
      }
    }

    // Check Monthly Limit
    if (patient.maxSessionsPerMonth) {
      const monthlyCount = await Attendance.countDocuments({
        patientId,
        timestamp: { $gte: monthStart }
      });
      if (monthlyCount >= patient.maxSessionsPerMonth) {
        warnings.push('monthly_limit');
      }
    }

    // 3. Handle Warnings
    if (warnings.length > 0 && !override) {
      return {
        status: 'warn',
        conditions: warnings,
        patient: this._formatPatientSummary(patient)
      };
    }

    // 4. Atomic Decrement (D-04/5)
    // We use updateOne with $inc for maximum atomicity and performance
    const mongoose = require('mongoose');
    const updateResult = await Patient.updateOne(
      { _id: new mongoose.Types.ObjectId(patientId), sessionBalance: { $gt: 0 } },
      { $inc: { sessionBalance: -1 } }
    );

    if (updateResult.modifiedCount === 0) {
      // Re-fetch to see if balance hit zero
      const rePatient = await Patient.findById(patientId);
      if (rePatient.sessionBalance <= 0) {
        return { 
          status: 'blocked', 
          reason: 'zero_balance',
          patient: this._formatPatientSummary(rePatient)
        };
      }
      throw new Error('Update failed');
    }

    const updatedPatient = await Patient.findById(patientId);
    const priceAtCheckIn = patient.companyId 
      ? (patient.contractId?.pricePerSession || 0) 
      : (patient.selfPayPrice || 0);

    // 5. Create Attendance Record
    const attendance = await Attendance.create({
      patientId,
      method,
      checkedInBy: actorId,
      dayKey,
      timestamp: now,
      overrideReason: override,
      priceAtCheckIn
    });

    // 6. Audit Logging for Overrides (D-02a)
    if (override && warnings.length > 0) {
      await AuditLog.create({
        actionType: 'MANUAL_CHECKIN', // Reusing existing enum or could add OVERRIDE_CHECKIN
        actorUserId: actorId,
        targetUserId: patientId, // Note: Attendance is for patient, but logged as target user
        outcome: 'SUCCESS',
        reason: `Override: ${override}`,
        metadata: {
          conditions: warnings,
          attendanceId: attendance._id
        }
      });
    }

    // 7. Emit Event (D-07)
    const revenue = priceAtCheckIn;

    const modalities = updatedPatient.treatmentProgram
      ? updatedPatient.treatmentProgram.filter(m => m.isActive).map(m => m.modality)
      : [];

    eventBus.emit('checkin.completed', {
      patientId: updatedPatient._id,
      patientName: updatedPatient.name,
      sessionBalance: updatedPatient.sessionBalance,
      attendanceId: attendance._id,
      method,
      timestamp: now,
      revenue,
      modalities
    });

    return {
      status: 'success',
      patient: this._formatPatientSummary(updatedPatient),
      attendance
    };
  } finally {
    // Always release the memory lock
    processingPatients.delete(patientId);
  }
}

  /**
   * Formats patient data for check-in response.
   * Matches _formatPatient pattern from PatientService.
   */
  _formatPatientSummary(patient) {
    return {
      id: patient._id,
      name: patient.name,
      phone: patient.phone,
      status: patient.status,
      sessionBalance: patient.sessionBalance,
      balanceAlert: patient.sessionBalance <= 2 // Simplified alert logic
    };
  }
  /**
   * Retrieves paginated check-in history.
   */
  async getHistory(page = 1, limit = 20, filterType = null) {
    const skip = (page - 1) * limit;
    const query = {};

    if (filterType === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      query.timestamp = { $gte: startOfDay, $lte: endOfDay };
    }
    
    const attendances = await Attendance.find(query)
      .populate({
        path: 'patientId',
        select: 'name phone companyId contractId selfPayPrice treatmentProgram',
        populate: { path: 'contractId', select: 'pricePerSession' }
      })
      .sort('-timestamp')
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(query);

    const history = attendances.map(ci => {
      const p = ci.patientId;
      if (!p) return ci.toObject();

      const revenue = p.companyId 
        ? (p.contractId?.pricePerSession || 0) 
        : (p.selfPayPrice || 0);

      const modalities = p.treatmentProgram
        ? p.treatmentProgram.filter(m => m.isActive).map(m => m.modality)
        : [];

      return {
        ...ci.toObject(),
        revenue: ci.priceAtCheckIn ?? revenue,
        modalities,
        patientName: p.name,
        patientPhone: p.phone
      };
    });

    return {
      history,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    };
  }

  async recordExcusedAbsence(patientId, dayKey, actorId, reason = null) {
    if (!patientId || !dayKey || !actorId) {
      throw new Error('patientId, dayKey, and actorId are required');
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) {
      throw new Error('dayKey must use YYYY-MM-DD format');
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new Error('Patient not found');
    }

    const attendance = await Attendance.findOneAndUpdate(
      { patientId, dayKey, excusedAbsence: true },
      {
        $set: {
          patientId,
          method: 'excused',
          checkedInBy: actorId,
          dayKey,
          timestamp: new Date(`${dayKey}T12:00:00.000Z`),
          overrideReason: reason,
          excusedAbsence: true,
          priceAtCheckIn: 0
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    return {
      status: 'success',
      patient: this._formatPatientSummary(patient),
      attendance
    };
  }
}

module.exports = new CheckinService();
