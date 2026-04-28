const { formatInTimeZone } = require('date-fns-tz');
const { startOfWeek, startOfMonth } = require('date-fns');
const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');
const AuditLog = require('../models/AuditLog');
const eventBus = require('../events/eventBus');

class CheckinService {
  /**
   * Performs a patient check-in with atomic balance decrement and limit enforcement.
   * 
   * @param {string} patientId - The ID of the patient to check in.
   * @param {string} method - The check-in method ('qr' or 'manual').
   * @param {string} actorId - The ID of the user (admin/receptionist) performing the check-in.
   * @param {string|null} override - Optional override reason if limits are breached.
   * @returns {Object} - Result object containing status (success/warn/blocked) and data.
   */
  async checkIn(patientId, method, actorId, override = null) {
    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new Error('Patient not found');
    }

    const CAIRO_TZ = 'Africa/Cairo';
    const now = new Date();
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
    // We only decrement if balance > 0 to prevent race conditions.
    const updatedPatient = await Patient.findOneAndUpdate(
      { _id: patientId, sessionBalance: { $gt: 0 } },
      { $inc: { sessionBalance: -1 } },
      { new: true }
    );

    if (!updatedPatient) {
      // Re-evaluate if we raced to zero
      return { 
        status: 'blocked', 
        reason: 'zero_balance',
        patient: this._formatPatientSummary(patient)
      };
    }

    // 5. Create Attendance Record
    const attendance = await Attendance.create({
      patientId,
      method,
      checkedInBy: actorId,
      dayKey,
      timestamp: now,
      overrideReason: override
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
    eventBus.emit('checkin.completed', {
      patientId,
      attendanceId: attendance._id,
      method,
      timestamp: now
    });

    return {
      status: 'success',
      patient: this._formatPatientSummary(updatedPatient),
      attendance
    };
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
}

module.exports = new CheckinService();
