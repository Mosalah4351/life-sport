const PatientService = require('../services/PatientService');

class PatientController {
  async createPatient(req, res) {
    try {
      const result = await PatientService.createPatient(req.body);
      return res.status(201).json(result);
    } catch (err) {
      if (err.code === 'DUPLICATE_PHONE') {
        return res.status(409).json({ error: 'duplicate_phone', message: err.message });
      }
      return res.status(400).json({ error: err.message });
    }
  }

  async createPatientForce(req, res) {
    // PAT-06: Admin confirmed duplicate phone override
    try {
      const result = await PatientService.createPatient({ ...req.body, forceCreate: true });
      return res.status(201).json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async listPatients(req, res) {
    try {
      const patients = await PatientService.listPatients(req.query);
      return res.json(patients);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  async getPatient(req, res) {
    try {
      const patient = await PatientService.getPatientById(req.params.id);
      return res.json(patient);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }

  async updatePatient(req, res) {
    try {
      const patient = await PatientService.updatePatient(req.params.id, req.body);
      return res.json(patient);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async updateBalance(req, res) {
    try {
      const { amount, mode } = req.body;
      if (typeof amount !== 'number' || !mode) {
        return res.status(400).json({ error: 'amount (number) and mode (add|reset) are required' });
      }
      const patient = await PatientService.updateBalance(req.params.id, amount, mode);
      return res.json(patient);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      if (!status) return res.status(400).json({ error: 'status is required' });
      const patient = await PatientService.updateStatus(req.params.id, status);
      return res.json(patient);
    } catch (err) {
      if (err.message === 'Patient not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async checkDuplicatePhone(req, res) {
    try {
      const result = await PatientService.checkDuplicatePhone(req.query.phone);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new PatientController();
