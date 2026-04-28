import Dexie from 'dexie';

/**
 * Offline Queue Service using Dexie (IndexedDB).
 * Handles persistence of check-ins when the network is unavailable.
 * D-05: Schema for pendingCheckins table.
 */
class OfflineQueueService {
  constructor() {
    this.db = new Dexie('LifeSportOfflineDB');
    
    // Define database schema
    this.db.version(1).stores({
      pendingCheckins: '++id, patientId, patientName, scannedAt, method, syncStatus'
    });
  }

  /**
   * Adds a check-in to the offline queue.
   * @param {string} patientId - ID of the patient.
   * @param {string} method - 'qr' or 'manual'.
   * @param {string} [patientName] - Optional name for UI resolution.
   * @returns {Promise<number>} - The ID of the queued entry.
   */
  async enqueue(patientId, method, patientName = null) {
    return await this.db.pendingCheckins.add({
      patientId,
      patientName,
      method,
      scannedAt: new Date().toISOString(),
      syncStatus: 'pending',
      lastError: null
    });
  }

  /**
   * Retrieves all pending check-ins from the queue.
   * Sorted by scannedAt to preserve chronological order.
   */
  async getPending() {
    return await this.db.pendingCheckins
      .where('syncStatus')
      .equals('pending')
      .sortBy('scannedAt');
  }

  /**
   * Retrieves all failed sync attempts.
   */
  async getFailed() {
    return await this.db.pendingCheckins
      .where('syncStatus')
      .equals('failed')
      .sortBy('scannedAt');
  }

  /**
   * Marks a queued check-in as failed with an error message.
   */
  async markAsFailed(id, error) {
    return await this.db.pendingCheckins.update(id, {
      syncStatus: 'failed',
      lastError: error
    });
  }

  /**
   * Removes a check-in from the queue (after successful sync or discard).
   */
  async remove(id) {
    return await this.db.pendingCheckins.delete(id);
  }

  /**
   * Clears the entire queue.
   */
  async clear() {
    return await this.db.pendingCheckins.clear();
  }

  /**
   * Counts pending items in the queue.
   */
  async getCount() {
    return await this.db.pendingCheckins.count();
  }
}

export default new OfflineQueueService();
