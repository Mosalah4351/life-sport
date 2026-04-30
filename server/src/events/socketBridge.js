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

  // Absence alerts -> admin room
  eventBus.on('absence.detected', (data) => {
    io.to('room:admin').emit('alert:absence', {
      patientId: data.patientId,
      patientName: data.patientName,
      message: data.message,
      consecutiveMisses: data.consecutiveMisses,
      timestamp: new Date().toISOString()
    });
  });

  // Low/zero balance alerts -> admin room
  eventBus.on('balance.low', (data) => {
    io.to('room:admin').emit('alert:low_balance', {
      patientId: data.patientId,
      patientName: data.patientName,
      message: `Low balance for ${data.patientName}: ${data.remainingSessions} sessions left`,
      timestamp: new Date().toISOString()
    });
  });

  eventBus.on('balance.zero', (data) => {
    io.to('room:admin').emit('alert:zero_balance', {
      patientId: data.patientId,
      patientName: data.patientName,
      message: `Zero balance for ${data.patientName}. They must renew.`,
      timestamp: new Date().toISOString()
    });
  });
};
