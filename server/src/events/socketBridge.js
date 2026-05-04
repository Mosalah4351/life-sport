const eventBus = require('./eventBus');

module.exports = function initSocketBridge(io) {
  // Clinical notes -> physio room
  eventBus.on('checkin.completed', (data) => {
    if (data.clinicalNotes && data.clinicalNotes.length > 0) {
      io.to('room:physio').emit('alert:clinical', {
        patientId: data.patientId,
        patientName: data.patientName,
        notes: data.clinicalNotes,
        timestamp: new Date().toISOString(),
        message: `Clinical notes for ${data.patientName}: ${data.clinicalNotes.join(', ')}`
      });
    }
  });

  // Doctor visit note alerts -> physio room
  eventBus.on('doctorNote.created', (data) => {
    io.to('room:physio').emit('alert:doctorNote', {
      patientId: data.patientId,
      patientName: data.patientName,
      message: `New doctor note for ${data.patientName}: ${data.note}`,
      timestamp: new Date().toISOString()
    });
  });

  // Standardized alert emission -> relevant rooms
  eventBus.on('alert.created', (alert) => {
    // 1. Emit standardized event for Dashboard cache patching (to both Admin and Physio)
    io.to('room:admin').to('room:physio').emit('alert_created', alert);

    // 2. Emit legacy events for socketMiddleware and global notifications
    const legacyMap = {
      'clinical': 'alert:clinical',
      'doctor_note': 'alert:doctorNote',
      'absence': 'alert:absence',
      'low_balance': 'alert:low_balance',
      'zero_balance': 'alert:zero_balance'
    };

    const legacyEvent = legacyMap[alert.type];
    if (legacyEvent) {
      // Map Alert model structure back to what legacy listeners expect
      const legacyPayload = {
        patientId: alert.patientId._id || alert.patientId,
        patientName: alert.patientId.name || 'Patient',
        message: alert.message,
        timestamp: alert.createdAt || new Date().toISOString()
      };
      
      // Clinical needs notes
      if (alert.type === 'clinical' && alert.metadata?.notes) {
        legacyPayload.notes = alert.metadata.notes;
      }
      
      // Absence needs consecutiveMisses
      if (alert.type === 'absence' && alert.metadata?.consecutiveMisses) {
        legacyPayload.consecutiveMisses = alert.metadata.consecutiveMisses;
      }

      // Low balance needs remainingSessions
      if (alert.type === 'low_balance' && alert.metadata?.balance !== undefined) {
        legacyPayload.remainingSessions = alert.metadata.balance;
      }

      // Legacy events target specific rooms
      io.to(alert.type === 'clinical' || alert.type === 'doctor_note' ? 'room:physio' : 'room:admin').emit(legacyEvent, legacyPayload);
    }
  });

  // Check-ins for Dashboard (both Admin and Physio)
  eventBus.on('checkin.completed', (data) => {
    // Standard event for dashboard check-in feed
    io.to('room:admin').to('room:physio').emit('check_in_recorded', data);
  });

  // Balance updates for Dashboard (mostly Admin, but good for Physio too)
  eventBus.on('balance.updated', (data) => {
    io.to('room:admin').to('room:physio').emit('balance_updated', data);
  });
};
