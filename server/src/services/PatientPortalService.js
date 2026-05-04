const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');

class PatientPortalService {
  /**
   * Fetches data for the patient self-service portal
   * @param {string} userId - The ID of the authenticated patient user
   * @returns {Promise<Object>}
   */
  async getPortalData(userId) {
    const patient = await this._getPatientProfile(userId);
    
    if (!patient) {
      throw new Error('Patient not found or deactivated');
    }

    const attendanceHistory = await this._getAttendanceHistory(patient._id);

    return {
      profile: {
        name: patient.name,
        phone: patient.phone,
        sessionBalance: patient.sessionBalance,
        status: patient.status,
        companyId: patient.companyId,
        treatmentProgram: patient.treatmentProgram,
        qrCode: patient.qrCode || null,
        weeklySchedule: patient.weeklySchedule || []
      },
      attendanceHistory,
      unreadDoctorVisits: (patient.doctorVisitNotes || []).filter(n => !n.acknowledged),
      doctorVisitNotes: patient.doctorVisitNotes || [],
      treatmentProgram: (patient.treatmentProgram || []).filter(t => t.isActive)
    };
  }

  async _getPatientProfile(userId) {
    return Patient.findOne({ userId, status: 'active' })
      .populate('companyId', 'name');
  }

  async _getAttendanceHistory(patientId) {
    return Attendance.find({ patientId })
      .sort({ timestamp: -1 })
      .select('timestamp method');
  }
}

module.exports = new PatientPortalService();
