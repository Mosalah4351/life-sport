import api from './api';

/**
 * Clinical service for managing clinical notes, doctor visits, and treatment programs (Phase 5)
 */
const clinicalService = {
  /**
   * Get aggregated clinical session payload for a patient
   */
  getClinicalSession: async (patientId) => {
    const response = await api.get(`/clinical/${patientId}/session`);
    return response.data;
  },

  /**
   * Check if patient can proceed to session (doctor note gate)
   */
  checkProceedGate: async (patientId) => {
    const response = await api.get(`/clinical/${patientId}/proceed-gate`);
    return response.data;
  },

  /**
   * Acknowledge a doctor visit note (blocking)
   */
  acknowledgeDoctorNote: async (patientId, noteId, ackData) => {
    const response = await api.post(`/clinical/${patientId}/doctor-notes/${noteId}/ack`, ackData);
    return response.data;
  },

  /**
   * Acknowledge a clinical note for the current session (non-blocking)
   */
  acknowledgeClinicalNote: async (attendanceId, noteId) => {
    const response = await api.post(`/clinical/attendances/${attendanceId}/clinical-notes/ack`, { noteId });
    return response.data;
  },

  /**
   * Add a clinical note
   */
  addClinicalNote: async (patientId, noteData) => {
    const response = await api.post(`/clinical/${patientId}/notes`, noteData);
    return response.data;
  },

  /**
   * Deactivate a clinical note
   */
  deactivateClinicalNote: async (patientId, noteId) => {
    const response = await api.delete(`/clinical/${patientId}/notes/${noteId}`);
    return response.data;
  },

  /**
   * Add a doctor visit note
   */
  addDoctorVisitNote: async (patientId, visitData) => {
    const response = await api.post(`/clinical/${patientId}/doctor-visits`, visitData);
    return response.data;
  },

  /**
   * Update treatment program (replacement semantics)
   */
  updateTreatmentProgram: async (patientId, program) => {
    const response = await api.put(`/clinical/${patientId}/treatment`, program);
    return response.data;
  }
};

export default clinicalService;
