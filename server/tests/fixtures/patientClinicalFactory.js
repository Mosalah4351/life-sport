const mongoose = require('mongoose');

/**
 * Factory for creating clinical-related test data
 */
const patientClinicalFactory = {
  /**
   * Creates a patient object with clinical data
   */
  createPatientWithClinicalData: (overrides = {}) => {
    return {
      name: 'Test Patient',
      phone: '01012345678',
      userId: new mongoose.Types.ObjectId(),
      clinicalNotes: [
        {
          body: 'Chronic back pain',
          severity: 'info',
          isActive: true,
          createdBy: new mongoose.Types.ObjectId()
        }
      ],
      doctorVisitNotes: [
        {
          body: 'Start physical therapy immediately',
          doctorType: 'Orthopedic',
          visitDate: new Date(),
          instructions: 'Focus on lower back exercises',
          createdBy: new mongoose.Types.ObjectId()
        }
      ],
      treatmentProgram: [
        {
          modality: 'Infrared',
          durationMinutes: 15,
          isActive: true
        },
        {
          modality: 'Massage',
          durationMinutes: 20,
          isActive: true
        }
      ],
      ...overrides
    };
  },

  /**
   * Creates a single clinical note
   */
  createClinicalNote: (overrides = {}) => ({
    body: 'Test Note',
    severity: 'info',
    isActive: true,
    createdBy: new mongoose.Types.ObjectId(),
    ...overrides
  }),

  /**
   * Creates a single doctor visit note
   */
  createDoctorVisitNote: (overrides = {}) => ({
    body: 'Test Doctor Note',
    doctorType: 'Orthopedic',
    visitDate: new Date(),
    instructions: 'Test instructions',
    createdBy: new mongoose.Types.ObjectId(),
    ...overrides
  }),

  /**
   * Creates a treatment program row
   */
  createTreatmentRow: (overrides = {}) => ({
    modality: 'TENS',
    durationMinutes: 15,
    isActive: true,
    ...overrides
  })
};

module.exports = patientClinicalFactory;
