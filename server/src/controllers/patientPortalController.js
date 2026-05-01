const Patient = require('../models/Patient');
const Attendance = require('../models/Attendance');

class PatientPortalController {
  /**
   * Get personalized data for the patient portal
   * GET /api/portal/me
   */
  async getPortalData(req, res) {
    try {
      // T-07-02: Strictly use req.user.id from JWT
      const patientId = req.user.id;

      const [patient, attendanceHistory] = await Promise.all([
        // 1. Patient Profile + Populated fields
        Patient.findById(patientId)
          .populate('companyId', 'name')
          .populate('contractId', 'packageSize pricePerSession'),

        // 2. Recent Attendance
        Attendance.find({ patientId })
          .sort('-timestamp')
          .limit(20)
      ]);

      if (!patient) {
        return res.status(404).json({ error: 'Patient profile not found' });
      }

      // 3. Filter clinical notes (only active ones)
      const activeClinicalNotes = patient.clinicalNotes.filter(note => note.isActive);

      // 4. Count unread doctor visit notes (not acknowledged)
      const unreadDoctorNotes = patient.doctorVisitNotes.filter(note => !note.acknowledged);

      return res.status(200).json({
        status: 'success',
        data: {
          profile: {
            name: patient.name,
            phone: patient.phone,
            sessionBalance: patient.sessionBalance,
            company: patient.companyId,
            contract: patient.contractId,
            status: patient.status
          },
          treatmentProgram: patient.treatmentProgram.filter(tp => tp.isActive),
          clinicalNotes: activeClinicalNotes,
          doctorVisitNotes: unreadDoctorNotes,
          attendanceHistory
        }
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new PatientPortalController();
