const ClinicalSessionService = require('../services/ClinicalSessionService');

/**
 * Controller for managing clinical data during check-in sessions (Phase 5)
 */
class ClinicalSessionController {
  /**
   * Get the clinical payload for the check-in modal
   */
  async getSessionPayload(req, res) {
    try {
      const patientId = req.params.id;
      const result = await ClinicalSessionService.getClinicalSessionPayload(patientId);
      return res.json(result);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }

  /**
   * Acknowledge a clinical note for the current session (non-blocking)
   */
  async acknowledgeClinicalNote(req, res) {
    try {
      const { attendanceId } = req.params;
      const { noteId } = req.body;
      const result = await ClinicalSessionService.acknowledgeClinicalNote(attendanceId, noteId);
      return res.json(result);
    } catch (err) {
      if (err.message === 'Attendance record not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  /**
   * Acknowledge a doctor visit note
   */
  async acknowledgeDoctorNote(req, res) {
    try {
      const { id: patientId, noteId } = req.params;
      const result = await ClinicalSessionService.acknowledgeDoctorNote(
        patientId,
        noteId,
        req.user.id,
        req.body
      );
      return res.json(result);
    } catch (err) {
      if (err.message === 'Patient not found' || err.message === 'Doctor note not found') {
        return res.status(404).json({ error: err.message });
      }
      return res.status(400).json({ error: err.message });
    }
  }

  /**
   * Check if patient can proceed based on clinical requirements
   */
  async checkProceedGate(req, res) {
    try {
      const patientId = req.params.id;
      const result = await ClinicalSessionService.checkProceedGate(patientId);
      // Map to expected test response
      return res.json({
        canProceed: result.canProceed,
        blockingReason: result.reason === 'unread_doctor_notes' ? 'UNREAD_DOCTOR_NOTES' : result.reason
      });
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new ClinicalSessionController();
