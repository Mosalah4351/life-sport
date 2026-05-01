const express = require('express');
const router = express.Router();
const ClinicalController = require('../controllers/ClinicalController');
const ClinicalSessionController = require('../controllers/ClinicalSessionController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All clinical routes require authentication and specific roles (Admin/Physio)
router.use(authenticate);
router.use(guard(['admin', 'physio']));

/**
 * @route GET /api/clinical/:id/session
 * @desc Get aggregated clinical payload for check-in modal
 */
router.get('/:id/session', ClinicalSessionController.getSessionPayload.bind(ClinicalSessionController));

/**
 * @route POST /api/clinical/:id/doctor-notes/:noteId/ack
 * @desc Acknowledge a doctor visit note (blocking)
 */
router.post('/:id/doctor-notes/:noteId/ack', ClinicalSessionController.acknowledgeDoctorNote.bind(ClinicalSessionController));

/**
 * @route POST /api/clinical/attendances/:attendanceId/clinical-notes/ack
 * @desc Acknowledge a clinical note for a specific session (non-blocking)
 */
router.post('/attendances/:attendanceId/clinical-notes/ack', ClinicalSessionController.acknowledgeClinicalNote.bind(ClinicalSessionController));

/**
 * @route GET /api/clinical/:id/proceed-gate
 * @desc Check if patient can proceed to session
 */
router.get('/:id/proceed-gate', ClinicalSessionController.checkProceedGate.bind(ClinicalSessionController));

/**
 * @route POST /api/clinical/:id/notes
 * @desc Add a clinical note to a patient
 */
router.post('/:id/notes', ClinicalController.addClinicalNote.bind(ClinicalController));

/**
 * @route DELETE /api/clinical/:id/notes/:noteId
 * @desc Deactivate a clinical note
 */
router.delete('/:id/notes/:noteId', ClinicalController.deactivateClinicalNote.bind(ClinicalController));

/**
 * @route POST /api/clinical/:id/doctor-visits
 * @desc Add a doctor visit note
 */
router.post('/:id/doctor-visits', ClinicalController.addDoctorVisitNote.bind(ClinicalController));

/**
 * @route PUT /api/clinical/:id/treatment
 * @desc Update (replace) treatment program
 */
router.put('/:id/treatment', ClinicalController.updateTreatmentProgram.bind(ClinicalController));

module.exports = router;
