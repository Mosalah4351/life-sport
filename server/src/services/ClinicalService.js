const Patient = require('../models/Patient');

/**
 * Service for clinical-related business logic (Phase 5)
 */
class ClinicalService {
  /**
   * Add a clinical note to a patient (CLN-01)
   */
  async addClinicalNote(patientId, noteData) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    patient.clinicalNotes.push({
      ...noteData,
      isActive: true
    });

    await patient.save();
    return patient;
  }

  /**
   * Deactivate a clinical note (CLN-04)
   */
  async deactivateClinicalNote(patientId, noteId, actorId) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    const note = patient.clinicalNotes.id(noteId);
    if (!note) throw new Error('Note not found');

    note.isActive = false;
    note.deactivatedAt = new Date();
    if (actorId) note.deactivatedBy = actorId;

    await patient.save();
    return patient;
  }

  /**
   * Add a doctor visit note (DOC-01)
   */
  async addDoctorVisitNote(patientId, noteData) {
    const patient = await Patient.findById(patientId);
    if (!patient) throw new Error('Patient not found');

    patient.doctorVisitNotes.push({
      ...noteData,
      acknowledged: false
    });

    await patient.save();
    return patient;
  }

  /**
   * Update (Replace) treatment program (TRT-01, TRT-02, D-17)
   */
  async updateTreatmentProgram(patientId, programData) {
    // D-17: Treatment updates replace current program state
    // We use findByIdAndUpdate with $set and runValidators: true per Pitfall 1
    const patient = await Patient.findByIdAndUpdate(
      patientId,
      { $set: { treatmentProgram: programData } },
      { new: true, runValidators: true }
    );

    if (!patient) throw new Error('Patient not found');
    return patient;
  }
}

module.exports = new ClinicalService();
