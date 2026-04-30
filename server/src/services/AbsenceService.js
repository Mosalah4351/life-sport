const { format, subDays, isBefore } = require('date-fns');
const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');
const AlertService = require('./AlertService');
const SmsService = require('./SmsService');
const eventBus = require('../events/eventBus');

class AbsenceService {
  async detectAbsences() {
    console.log('[AbsenceService] Starting daily absence detection...');
    try {
      // 1. Get active patients with schedules
      const patients = await Patient.find({
        status: 'active',
        weeklySchedule: { $exists: true, $not: { $size: 0 } }
      }).select('_id name phone weeklySchedule');

      for (const patient of patients) {
        await this._checkPatientAbsence(patient);
      }
      console.log('[AbsenceService] Absence detection completed.');
    } catch (err) {
      console.error('[AbsenceService] Error detecting absences:', err);
    }
  }

  _getLastNScheduledDays(weeklySchedule, n, fromDate) {
    const scheduledDays = [];
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    let currentDay = fromDate;
    
    // Safety break to prevent infinite loop if weeklySchedule contains invalid strings
    let iterations = 0;
    while (scheduledDays.length < n && iterations < 30) {
      currentDay = subDays(currentDay, 1);
      const dayName = daysOfWeek[currentDay.getDay()];
      
      if (weeklySchedule.includes(dayName)) {
        scheduledDays.push(currentDay);
      }
      iterations++;
    }
    
    return scheduledDays;
  }

  async _checkPatientAbsence(patient) {
    const today = new Date();
    // Task requires consecutiveMisses >= 3
    const targetMisses = 3;
    const scheduledDays = this._getLastNScheduledDays(patient.weeklySchedule, targetMisses, today);

    if (scheduledDays.length < targetMisses) {
      return; // Not enough history
    }

    let consecutiveMisses = 0;

    // Check from most recent backwards
    for (const day of scheduledDays) {
      const dayKey = format(day, 'yyyy-MM-dd');
      const attendance = await Attendance.findOne({
        patientId: patient._id,
        dayKey,
        excusedAbsence: { $ne: true }
      });

      if (!attendance) {
        consecutiveMisses++;
      } else {
        break; // Reset on any attendance
      }
    }

    if (consecutiveMisses >= targetMisses) {
      // Create or update alert (AlertService handles deduplication)
      const message = `${patient.name} missed ${consecutiveMisses} consecutive sessions`;
      const alert = await AlertService.createOrUpdateAlert({
        type: 'absence',
        patientId: patient._id,
        severity: 'warning',
        message
      });

      // Avoid spamming SMS if alert is already active
      // But we need to know if this is a newly created alert.
      // createOrUpdateAlert returns the updated doc. If createdAt === updatedAt it might be new,
      // but findOneAndUpdate upserts. Let's just send the SMS and emit event.
      // Wait, we should probably check if we already sent SMS recently.
      // For now, if we send it every time the cron runs while they remain absent,
      // it might spam. We can store lastSmsSent inside alert.metadata.
      const now = new Date();
      const lastSms = alert.metadata && alert.metadata.lastSmsSent ? new Date(alert.metadata.lastSmsSent) : null;
      
      let smsResult = null;
      
      // Send SMS if never sent, or if it has been more than 3 days since last SMS
      if (!lastSms || (now - lastSms) > 3 * 24 * 60 * 60 * 1000) {
        smsResult = await SmsService.sendAbsenceWarning(patient.phone, consecutiveMisses, patient.name);
        
        // Update metadata
        alert.metadata = alert.metadata || {};
        alert.metadata.lastSmsSent = now.toISOString();
        alert.metadata.smsStatus = smsResult.success ? 'sent' : 'failed';
        if (!smsResult.success) {
          alert.metadata.smsError = smsResult.error;
        }
        await alert.save();
      }

      // Emit event
      eventBus.emit('absence.detected', {
        alertId: alert._id,
        patientId: patient._id,
        patientName: patient.name,
        phone: patient.phone,
        consecutiveMisses,
        message
      });
    }
  }
}

module.exports = new AbsenceService();
