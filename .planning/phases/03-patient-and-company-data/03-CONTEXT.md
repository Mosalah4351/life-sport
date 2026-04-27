# Phase 3: Patient & Company Data - Context

**Gathered:** 2026-04-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Admin can register patients with full profiles (creating both Patient + User records atomically), generate printable QR codes, set session limits and billing, link patients to company contracts, manage company & contract CRUD, top up session balances, and see low-balance warnings inline on patient profiles.

This phase delivers the complete data core that Phase 4 (check-in) depends on.

</domain>

<decisions>
## Implementation Decisions

### A — Patient Registration

- **D-01:** Single scrollable form — all fields on one page, grouped into visual sections: **Profile** (name, phone, address, age, job, referring doctor, injury description) / **Billing** (company + contract dropdown cascade, or self-pay price) / **Schedule & Limits** (weekly schedule checkboxes, max sessions per day/week/month).
- **D-02:** Patient registration **atomically creates both** `Patient` + `User` (role: `patient`) records in one backend request. Admin provides name, phone, and initial password in the registration form. Patient can log in to the portal immediately after registration (AUTH-07).
- **D-03:** Duplicate phone warning: system warns admin if phone exists but **allows** registration with confirmation (PAT-06). Two-step: show warning, admin confirms → proceed.

### B — QR Code

- **D-04:** QR encodes the patient's **MongoDB `_id`** (string). Generated server-side using the `qrcode` npm package as a data URL, stored in `Patient.qrCode` field at registration time.
- **D-05:** QR is displayed **inline on the patient profile page** after registration. Admin clicks a "Print" button (`window.print()`). No separate print route needed.

### C — Company & Contract Management

- **D-06:** Dedicated **`/companies` page** — full CRUD for companies and their contracts. Company list with expandable rows showing contracts per company.
- **D-07:** Company + contract **linked during patient registration** — cascading dropdowns: select company → contracts load as second dropdown → select contract. Leaving blank = self-pay (shows self-pay price field instead).

### D — Balance Top-up & Alerts

- **D-08:** "Add Sessions" **modal on patient profile** — number input + two radio buttons: "Add on top of remaining" / "Reset to new total" (PAT-08). Uses the existing `Modal` atom from Phase 2.
- **D-09:** Balance alerts are **derived at render time from `sessionBalance`** — no separate alert model in Phase 3. Patient profile card shows:
  - `Badge variant="critical"` when balance = 0 (PAT-12)
  - `Badge variant="warning"` when balance ≤ 2 (PAT-09)
  Phase 7 will aggregate these into the admin dashboard.

### Design (carried from Phase 2)
- White/blue palette (#2563eb primary), Cairo/Inter fonts
- No physical CSS direction classes — logical properties only (I18N-04)
- All form labels and UI text via `t()` — fully bilingual (I18N-02)
- All forms usable at 375px width (RESP-01)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` §Patient Management — PAT-01 through PAT-12 (all in scope this phase)
- `.planning/REQUIREMENTS.md` §Company & Billing — BIL-01 through BIL-04 (in scope); BIL-05 deferred to Phase 7
- `.planning/REQUIREMENTS.md` §Authentication — AUTH-07 (patient account created at registration)

### Existing Models
- `server/src/models/Patient.js` — fully scaffolded; all fields present; **do not add new fields without checking first**
- `server/src/models/User.js` — bcrypt pre-save hook; phone regex `/^(010|011|012|015)\d{8}$/`; role enum includes `patient`

### Existing Services (patterns to follow)
- `server/src/services/AuthService.js` — MVC + Service Layer pattern; business logic stays in service, not controller
- `server/src/services/AdminService.js` — admin CRUD pattern

### Frontend Atoms (Phase 2, all reusable)
- `client/src/components/atoms/Button.jsx` — 4 variants, loading state
- `client/src/components/atoms/Input.jsx` — label, error, aria-invalid
- `client/src/components/atoms/Modal.jsx` — native dialog, use for balance top-up
- `client/src/components/atoms/Badge.jsx` — `warning` + `critical` variants for balance alerts
- `client/src/components/atoms/Spinner.jsx`
- `client/src/components/atoms/LanguageToggle.jsx`

### Frontend Infrastructure (Phase 2)
- `client/src/services/api.js` — Axios instance with JWT interceptor; use for all API calls
- `client/src/hooks/useAuth.js` — auth state access pattern
- `client/src/i18n/locales/ar.json` + `en.json` — add all new translation keys here

### Roadmap
- `.planning/ROADMAP.md` §Phase 3 — success criteria (5 items)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Modal` atom: perfect for balance top-up dialog (D-08) — already handles close, backdrop, keyboard dismiss
- `Badge` atom: `warning`/`critical` variants map directly to D-09 balance alerts
- `Input` atom: label + error state — use for all registration form fields
- `Button` atom: `loading` prop — use on registration submit while awaiting API response
- `api.js` Axios instance: already has JWT injection — use for all PatientService/CompanyService calls
- `authSlice.js` pattern: create `patientSlice` and `companySlice` following the same RTK structure

### Established Patterns
- **MVC + Service Layer**: `routes → controller → service → model`. No business logic in routes or controllers (NFR-MAINT-01). Follow `AuthService.js` and `AdminService.js` exactly.
- **Phone validation**: regex `/^(010|011|012|015)\d{8}$/` used in both User and Patient models — enforce on frontend too.
- **bcrypt pre-save hook**: already on User model — creating a patient User account just calls `new User({ phone, password, role: 'patient' }).save()`
- **Atomic operations**: use Mongoose sessions/transactions where both Patient + User must be created together.

### Integration Points
- Patient registration creates `User` (role: `patient`) + `Patient` — link via `User._id` if needed for future portal auth
- `Patient.companyId` + `Patient.contractId` reference `Company` and `Contract` models (to be created this phase)
- Phase 4 will look up patients by `Patient._id` from QR scan — ensure `_id` is what's encoded
- Phase 7 will query `Patient.sessionBalance` for dashboard aggregation — keep the field name as-is

</code_context>

<specifics>
## Specific Ideas

- Company page: expandable rows (click company → show contracts inline) — no modal needed for viewing contracts
- Registration form: company dropdown cascade — when company changes, contracts reload; when company cleared, show self-pay price field
- Balance top-up radio: "إضافة فوق الرصيد الحالي" (AR) / "Add on top" vs "إعادة تعيين للإجمالي الجديد" / "Reset to new total"
- QR print: just `window.print()` from the profile page — CSS `@media print` can hide nav/buttons

</specifics>

<deferred>
## Deferred Ideas

- **BIL-05** (monthly billing summary per company) — Phase 7 dashboard
- **Dedicated print view** (`/patients/:id/print`) — user chose inline print; dedicated route is a future enhancement
- **Separate portal account creation step** — user chose atomic creation; manual step is deferred

</deferred>

---

*Phase: 3-patient-and-company-data*
*Context gathered: 2026-04-28*
