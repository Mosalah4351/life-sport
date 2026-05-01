const ClinicalService = require('../services/ClinicalService');

/**
 * Controller for clinical notes, doctor visits, and treatment programs (Phase 5)
 */
class ClinicalController {
  async addClinicalNote(req, res) {
    try {
      const patientId = req.params.id;
      // createdBy is injected from auth middleware (req.user.id)
      const noteData = {
        ...req.body,
        createdBy: req.user.id
      };
      const result = await ClinicalService.addClinicalNote(patientId, noteData);
      return res.status(201).json(result);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async deactivateClinicalNote(req, res) {
    try {
      const { id: patientId, noteId } = req.params;
      const result = await ClinicalService.deactivateClinicalNote(patientId, noteId, req.user.id);
      return res.json(result);
    } catch (err) {
      if (err.message === 'Patient not found' || err.message === 'Note not found') {
        return res.status(404).json({ error: err.message });
      }
      return res.status(400).json({ error: err.message });
    }
  }

  async addDoctorVisitNote(req, res) {
    try {
      const patientId = req.params.id;
      const noteData = {
        ...req.body,
        createdBy: req.user.id
      };
      const result = await ClinicalService.addDoctorVisitNote(patientId, noteData);
      return res.status(201).json(result);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async updateTreatmentProgram(req, res) {
    try {
      const patientId = req.params.id;
      // req.body should be the array of treatment rows
      const result = await ClinicalService.updateTreatmentProgram(patientId, req.body);
      return res.json(result);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new ClinicalController();
