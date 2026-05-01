const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');

/**
 * Service for aggregating clinical data for check-in sessions (Phase 5)
 */
class ClinicalSessionService {
  /**
   * Get the clinical summary/session payload for a check-in modal (D-01, D-02)
   */
  async getClinicalSessionPayload(patientId) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    // D-13: Sort clinical notes by severity (Critical > Warning > Info) then newest first
    const severityMap = { 'critical': 3, 'warning': 2, 'info': 1 };
    const clinicalNotes = [...patient.clinicalNotes]
      .filter(n => n.isActive)
      .sort((a, b) => {
        const sevA = severityMap[a.severity] || 0;
        const sevB = severityMap[b.severity] || 0;
        if (sevA !== sevB) return sevB - sevA;
        return b.createdAt - a.createdAt;
      });

    // DOC-04/05: All doctor notes, but typically the UI focuses on unread ones first.
    // D-07: Acknowledged doctor notes remain available in session summary.
    const doctorVisitNotes = [...patient.doctorVisitNotes].sort((a, b) => b.visitDate - a.visitDate);

    // TRT-03: Treatment program rows
    const treatmentProgram = patient.treatmentProgram || [];

    return {
      clinicalNotes,
      doctorVisitNotes,
      treatmentProgram
    };
  }

  /**
   * Acknowledge a clinical note for the current check-in session (D-05)
   */
  async acknowledgeClinicalNote(attendanceId, noteId) {
    const attendance = await Attendance.findById(attendanceId);
    if (!attendance) throw new Error('Attendance record not found');

    // Add noteId to acknowledgedClinicalNotes if not already there
    if (!attendance.acknowledgedClinicalNotes.includes(noteId)) {
      attendance.acknowledgedClinicalNotes.push(noteId);
      await attendance.save();
    }

    return attendance;
  }

  /**
   * Acknowledge a doctor visit note (DOC-03)
   */
  async acknowledgeDoctorNote(patientId, noteId, actorId, ackData = {}) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    const note = patient.doctorVisitNotes.id(noteId);
    if (!note) throw new Error('Doctor note not found');

    note.acknowledged = true;
    note.acknowledgedAt = new Date();
    note.acknowledgedBy = actorId;
    if (ackData.comment) note.ackComment = ackData.comment;

    await patient.save();
    return patient;
  }

  /**
   * Check if patient can proceed (D-04, D-06: Doctor notes block progression)
   * D-12: Blocking gate logic.
   */
  async checkProceedGate(patientId) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    // DOC-03: Required doctor notes must be acknowledged before proceed
    const hasUnreadDoctorNotes = patient.doctorVisitNotes.some(n => !n.acknowledged);
    
    return {
      canProceed: !hasUnreadDoctorNotes,
      reason: hasUnreadDoctorNotes ? 'unread_doctor_notes' : null
    };
  }
}

module.exports = new ClinicalSessionService();
