# Phase 3: Patient & Company Data — Research

**Date:** 2026-04-28
**Status:** RESEARCH COMPLETE

---

## 1. QR Code Generation — `qrcode` npm

**Package:** `qrcode@1.5.4` (already in STACK.md — server-side)

### API

```javascript
const QRCode = require('qrcode');

// Generate data URL (base64 PNG) — store in Patient.qrCode
const dataUrl = await QRCode.toDataURL(patientId.toString(), {
  width: 300,
  margin: 2,
  errorCorrectionLevel: 'M'
});
// Returns: "data:image/png;base64,..."
```

### When to generate
- **During patient registration** in `PatientService.createPatient()` — generate QR after `Patient.save()` succeeds, update the document with `patient.qrCode = dataUrl`.
- Store as a string in `Patient.qrCode`. The field is already in the schema.

### Frontend usage
```jsx
<img src={patient.qrCode} alt="QR Code" className="w-48 h-48" />
```

### Print implementation
```css
/* In index.css @layer base */
@media print {
  .no-print { display: none !important; }
  .print-only { display: block !important; }
}
```
```jsx
<div className="no-print">
  <button onClick={() => window.print()}>طباعة</button>
</div>
<div className="print-only hidden">
  <p>{patient.name}</p>
  <img src={patient.qrCode} />
</div>
```

---

## 2. Mongoose Transactions — Atomic Patient + User Creation

### Critical finding: Atlas M0 SUPPORTS transactions
MongoDB Atlas free tier (M0) is deployed as a replica set → ACID multi-document transactions are fully supported.

### Correct pattern with `withTransaction`

```javascript
// PatientService.js
const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const User = require('../models/User');
const QRCode = require('qrcode');

async function createPatient(data) {
  const session = await mongoose.startSession();
  let createdPatient;

  try {
    await session.withTransaction(async () => {
      // 1. Create User account for patient portal
      const [user] = await User.create([{
        phone: data.phone,
        password: data.password,  // pre-save hook hashes it
        role: 'patient',
        active: true
      }], { session });

      // 2. Create Patient profile
      const [patient] = await Patient.create([{
        name: data.name,
        phone: data.phone,
        address: data.address,
        age: data.age,
        job: data.job,
        referringDoctor: data.referringDoctor,
        injuryDescription: data.injuryDescription,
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

      // 3. Generate QR code OUTSIDE transaction (no I/O in withTransaction)
      createdPatient = patient;
    });

    // 4. Generate QR after transaction commits (keep transaction short)
    const qrCode = await QRCode.toDataURL(createdPatient._id.toString(), {
      width: 300, margin: 2, errorCorrectionLevel: 'M'
    });
    await Patient.findByIdAndUpdate(createdPatient._id, { qrCode });
    createdPatient.qrCode = qrCode;

    return createdPatient;
  } finally {
    await session.endSession();
  }
}
```

### Critical rules
- **Do NOT** call external APIs inside `withTransaction` — keep transactions short
- **Always** pass `{ session }` to every `.create()` / `.save()` inside the callback
- **Always** call `session.endSession()` in `finally`
- QR generation happens AFTER transaction commits (it's not transactional)

### Duplicate phone handling (PAT-06)
- `User.phone` has `unique: true` — MongoDB throws error code 11000 on duplicate
- `Patient.phone` also has `unique: true`
- In the controller, catch error code 11000 and return `{ duplicate: true }` — frontend shows warning, user confirms → call with `{ force: true }` flag (skip uniqueness check with different approach or admin override flag)

**Recommended approach for PAT-06:** Check for existing phone BEFORE transaction:
```javascript
const existing = await User.findOne({ phone: data.phone });
if (existing && !data.forceCreate) {
  return { warning: 'duplicate_phone', existingId: existing._id };
}
```

---

## 3. React Hook Form — Cascading Company/Contract Dropdowns

### Pattern: `watch` + `useEffect` + `setValue`

```jsx
import { useForm, Controller } from 'react-hook-form';
import { useEffect, useState } from 'react';
import api from '../../services/api';

function RegistrationForm() {
  const { control, watch, setValue, handleSubmit } = useForm();
  const [contracts, setContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(false);

  const selectedCompany = watch('companyId');

  useEffect(() => {
    // Reset contract when company changes
    setValue('contractId', '');
    setContracts([]);

    if (selectedCompany) {
      setLoadingContracts(true);
      api.get(`/companies/${selectedCompany}/contracts`)
        .then(res => setContracts(res.data))
        .finally(() => setLoadingContracts(false));
    }
  }, [selectedCompany, setValue]);

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Controller
        name="companyId"
        control={control}
        defaultValue=""
        render={({ field }) => (
          <select {...field}>
            <option value="">بدون شركة (دفع ذاتي)</option>
            {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        )}
      />

      {/* Conditional: show contract if company selected */}
      {selectedCompany && (
        <Controller
          name="contractId"
          control={control}
          defaultValue=""
          render={({ field }) => (
            <select {...field} disabled={loadingContracts}>
              <option value="">اختر العقد</option>
              {contracts.map(c => (
                <option key={c._id} value={c._id}>
                  {c.packageSize} جلسة — {c.pricePerSession} ج.م
                </option>
              ))}
            </select>
          )}
        />
      )}

      {/* Conditional: show self-pay price if no company */}
      {!selectedCompany && (
        <Controller name="selfPayPrice" control={control} ... />
      )}
    </form>
  );
}
```

### react-hook-form version
Using `react-hook-form@7.74.x` (from STACK.md) — `Controller` API is stable.
Install: `npm install react-hook-form` in client.

---

## 4. Mongoose Models Needed (New This Phase)

### Company model
```javascript
const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contactPerson: { type: String, required: true, trim: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });
```

### Contract model
```javascript
const contractSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  packageSize: { type: Number, required: true, min: 1 },  // number of sessions
  pricePerSession: { type: Number, required: true, min: 0 },  // EGP
  active: { type: Boolean, default: true }
}, { timestamps: true });
```

**BIL-04 note:** When a contract is updated/deactivated, previously purchased packages retain their price. Implementation: store `pricePerSession` on the Patient's purchased balance record (Phase 4 concern) — for Phase 3, just ensure contracts are never mutated, only deactivated (`active: false`) and new contracts added.

---

## 5. API Route Structure

### New routes (server)
```
POST   /api/patients                    → createPatient (admin)
GET    /api/patients                    → listPatients (admin)
GET    /api/patients/:id                → getPatient (admin)
PATCH  /api/patients/:id               → updatePatient (admin)
PATCH  /api/patients/:id/balance       → updateBalance (admin)
PATCH  /api/patients/:id/status        → updateStatus (admin)

POST   /api/companies                   → createCompany (admin)
GET    /api/companies                   → listCompanies (admin)
PATCH  /api/companies/:id              → updateCompany (admin)

POST   /api/companies/:id/contracts    → createContract (admin)
GET    /api/companies/:id/contracts    → listContracts (admin)
PATCH  /api/companies/:companyId/contracts/:contractId → updateContract (admin)
```

### Balance update endpoint (PAT-08)
```javascript
// PATCH /api/patients/:id/balance
// Body: { amount: number, mode: 'add' | 'reset' }
// mode='add': patient.sessionBalance += amount
// mode='reset': patient.sessionBalance = amount
// Both trigger low-balance alert check (PAT-09, PAT-12) — just return updated patient
```

---

## 6. Frontend Route Structure

```
/patients              → PatientsListPage
/patients/new          → PatientRegistrationPage
/patients/:id          → PatientProfilePage
/companies             → CompaniesPage
```

All behind `ProtectedRoute` (admin only for now).

**RTK slices needed:**
- `patientSlice` — list, current patient, loading, error
- `companySlice` — companies list, loading, error

---

## 7. Potential Landmines

| Risk | Mitigation |
|------|-----------|
| Atlas M0 transaction timeout (5s limit) | Keep transaction short — QR generation outside transaction |
| bcrypt pre-save hook in User — runs inside transaction | Safe: mongoose pre-save hooks run before `session.withTransaction` commits; if hook fails, transaction aborts |
| Cascading dropdown: company list fetched once vs per render | Fetch companies on page mount (`useEffect([])`), not on every render |
| `Patient.phone` + `User.phone` both unique — 11000 race condition | Check before transaction, use `forceCreate` flag for admin override |
| react-hook-form `watch` rerenders on every keystroke | Extract cascading selects into own component with `React.memo` |
| QR data URL size (~4KB base64) in MongoDB | Well within limits; Atlas M0 document limit is 16MB |

---

## 8. Installation Needed

```bash
# Server
npm install qrcode@1.5.4  # already in STACK.md; verify installed

# Client
npm install react-hook-form@7.74.0
```

---

## Validation Architecture

| Area | How to Verify |
|------|--------------|
| Patient creation | POST /api/patients → 201 with qrCode field populated |
| Atomic rollback | Kill connection mid-transaction → no orphaned User without Patient |
| QR encode | Decode generated QR → must equal patient._id string |
| Cascade dropdown | Select company → contracts load; clear company → self-pay appears |
| Balance modes | add mode: balance increases; reset mode: balance = exact amount |
| Balance badge | patient with balance=0 → critical badge; balance=2 → warning badge |
| Duplicate phone | POST with existing phone → 409 with duplicate flag |
| Print | window.print() → only QR + name visible |
