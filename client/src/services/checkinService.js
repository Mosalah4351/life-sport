import api from './api';
import offlineQueue from './offlineQueue';

/**
 * Check-in Service for the frontend.
 * Manages API calls and offline synchronization.
 */
const checkinService = {
  /**
   * Performs a check-in.
   * D-05a: Detects offline state and queues if necessary.
   */
  async checkIn(patientId, method, override = null, patientName = null) {
    if (!navigator.onLine) {
      const queueId = await offlineQueue.enqueue(patientId, method, patientName);
      return { 
        status: 'queued', 
        queueId,
        message: 'offline_queued' 
      };
    }

    try {
      const response = await api.post('/checkins', { patientId, method, override });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  /**
   * Synchronizes the offline queue with the server.
   * D-05b: Sequential POSTing to preserve order.
   */
  async syncQueue() {
    const pending = await offlineQueue.getPending();
    const results = { success: 0, failed: 0, blocked: 0, warn: 0 };

    for (const item of pending) {
      try {
        const response = await api.post('/checkins', {
          patientId: item.patientId,
          method: item.method,
          // We don't send override during background sync; 
          // if it fails with warn/blocked, it must be resolved manually (D-05c).
        });

        if (response.data.status === 'success') {
          await offlineQueue.remove(item.id);
          results.success++;
        } else if (response.data.status === 'blocked') {
          await offlineQueue.markAsFailed(item.id, 'zero_balance');
          results.blocked++;
        } else if (response.data.status === 'warn') {
          await offlineQueue.markAsFailed(item.id, response.data.conditions.join(','));
          results.warn++;
        }
      } catch (error) {
        await offlineQueue.markAsFailed(item.id, error.error || 'network_error');
        results.failed++;
      }
    }

    return results;
  }
};

export default checkinService;
