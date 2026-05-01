const mongoose = require('mongoose');
const QRCode = require('qrcode');
const Patient = require('../models/Patient');
const User = require('../models/User');
const { normalizePhone } = require('../utils/phone');

class PatientService {
  /**
   * Check if phone number already exists (PAT-06)
   */
  async checkDuplicatePhone(phone) {
    const normalized = normalizePhone(phone);
    const existing = await User.findOne({ phone: normalized });
    return existing ? { duplicate: true, existingId: existing._id } : { duplicate: false };
  }

  /**
   * Create patient with atomic User account creation (PAT-01, PAT-02, AUTH-07)
   * @param {Object} data - Patient registration data
   * @param {boolean} data.forceCreate - Skip duplicate phone check (PAT-06 admin override)
   */
  async createPatient(data) {
    const normalizedPhone = normalizePhone(data.phone);
    if (!normalizedPhone) {
      throw new Error('Invalid phone number format');
    }

    // PAT-06: Check for duplicate phone before starting transaction
    if (!data.forceCreate) {
      const existing = await User.findOne({ phone: normalizedPhone });
      if (existing) {
        const err = new Error('Phone number already exists');
        err.code = 'DUPLICATE_PHONE';
        throw err;
      }
    }

    const session = await mongoose.startSession();
    let createdPatient;

    try {
      await session.withTransaction(async () => {
        // Create User account for patient portal (AUTH-07)
        const [user] = await User.create([{
          phone: normalizedPhone,
          password: data.password,
          role: 'patient',
          active: true
        }], { session });

        // Create Patient profile
        const [patient] = await Patient.create([{
          name: data.name,
          phone: normalizedPhone,
          address: data.address || null,
          age: data.age || null,
          job: data.job || null,
          referringDoctor: data.referringDoctor || null,
          injuryDescription: data.injuryDescription || null,
          companyId: data.companyId || null,
          contractId: data.contractId || null,
          selfPayPrice: data.selfPayPrice || null,
          weeklySchedule: data.weeklySchedule || [],
          maxSessionsPerDay: data.maxSessionsPerDay || null,
          maxSessionsPerWeek: data.maxSessionsPerWeek || null,
          maxSessionsPerMonth: data.maxSessionsPerMonth || null,
          status: 'active',
          sessionBalance: 0,
        }], { session });

        createdPatient = patient;
      });

      // Generate QR code AFTER transaction commits (keep transaction short)
      const qrCode = await QRCode.toDataURL(createdPatient._id.toString(), {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'M'
      });
      await Patient.findByIdAndUpdate(createdPatient._id, { qrCode });
      createdPatient.qrCode = qrCode;

      return this._formatPatient(createdPatient);
    } finally {
      await session.endSession();
    }
  }

  /**
   * Get all patients with basic info (PAT-01 list)
   */
  async listPatients(query = {}) {
    const filter = {};
    if (query.search) {
      const regex = new RegExp(query.search, 'i');
      filter.$or = [{ name: regex }, { phone: regex }];
    }
    if (query.status) filter.status = query.status;

    const patients = await Patient.find(filter)
      .populate('companyId', 'name')
      .sort({ createdAt: -1 });

    return patients.map(p => this._formatPatient(p));
  }

  /**
   * Get single patient by ID
   */
  async getPatientById(id) {
    const patient = await Patient.findById(id)
      .populate('companyId', 'name contactPerson')
      .populate('contractId', 'packageSize pricePerSession');
    if (!patient) {
      throw new Error('Patient not found');
    }
    return this._formatPatient(patient);
  }

  /**
   * Update patient profile fields
   */
  async updatePatient(id, data) {
    const allowed = [
      'name', 'address', 'age', 'job', 'referringDoctor', 'injuryDescription',
      'companyId', 'contractId', 'selfPayPrice',
      'weeklySchedule', 'maxSessionsPerDay', 'maxSessionsPerWeek', 'maxSessionsPerMonth'
    ];
    const update = {};
    allowed.forEach(field => {
      if (data[field] !== undefined) update[field] = data[field];
    });

    const patient = await Patient.findByIdAndUpdate(id, update, { new: true })
      .populate('companyId', 'name')
      .populate('contractId', 'packageSize pricePerSession');
    if (!patient) throw new Error('Patient not found');
    return this._formatPatient(patient);
  }

  /**
   * Update session balance (PAT-08)
   * @param {string} id - Patient ID
   * @param {number} amount - Number of sessions
   * @param {'add'|'reset'} mode - 'add' = add on top, 'reset' = set to exact amount
   */
  async updateBalance(id, amount, mode) {
    if (!['add', 'reset'].includes(mode)) {
      throw new Error("mode must be 'add' or 'reset'");
    }
    if (typeof amount !== 'number' || amount < 0) {
      throw new Error('amount must be a non-negative number');
    }

    const update = mode === 'add'
      ? { $inc: { sessionBalance: amount } }
      : { $set: { sessionBalance: amount } };

    const patient = await Patient.findByIdAndUpdate(id, update, { new: true });
    if (!patient) throw new Error('Patient not found');

    // PAT-09, PAT-12: return balance alert status for frontend badge rendering
    return this._formatPatient(patient);
  }

  /**
   * Update patient status (PAT-10)
   * @param {string} id
   * @param {'active'|'on_hold'|'discharged'} status
   */
  async updateStatus(id, status) {
    if (!['active', 'on_hold', 'discharged'].includes(status)) {
      throw new Error('Invalid status value');
    }
    const patient = await Patient.findByIdAndUpdate(id, { status }, { new: true });
    if (!patient) throw new Error('Patient not found');
    return this._formatPatient(patient);
  }

  /**
   * Format patient for API response
   * Adds balanceAlert field for frontend badge rendering (PAT-09, PAT-12)
   */
  _formatPatient(patient) {
    const p = patient.toObject ? patient.toObject() : patient;
    const balance = p.sessionBalance ?? 0;
    p.id = p._id.toString();
    p.balanceAlert = balance === 0 ? 'critical' : balance <= 2 ? 'warning' : null;
    return p;
  }
}

module.exports = new PatientService();
