# Phase 3: Patient & Company Data - Discussion Log

**Date:** 2026-04-28
**Mode:** Interactive (default)
**Areas discussed:** 4/4

---

## Area A — Patient Registration Flow

**Q A1:** Single scrollable form vs multi-step wizard?
**Options:** (1) Single scrollable form with sections | (2) Multi-step wizard
**Selected:** 1 — Single scrollable form
**Notes:** Fields grouped: Profile / Billing / Schedule & Limits

**Q A2:** Patient portal User account — auto-create at registration or separate step?
**Options:** (1) Auto-create atomically | (2) Separate step later
**Selected:** 1 — Auto-create: one request creates Patient + User (role: patient)
**Notes:** Admin provides name, phone, initial password in same form (AUTH-07)

---

## Area B — QR Code Format & Delivery

**Q B1:** QR encodes patient `_id` or separate UUID?
**Options:** (1) MongoDB `_id` | (2) Separate UUID field
**Selected:** 1 — `_id` encoded as string, generated via `qrcode` npm package

**Q B2:** QR delivery — inline on profile or dedicated print view?
**Options:** (1) Inline on patient profile + window.print() | (2) Dedicated /print route
**Selected:** 1 — Inline on patient profile page with browser print button

---

## Area C — Company & Contract Management UI

**Q C1:** Companies — dedicated page or dashboard section?
**Options:** (1) Dedicated /companies page | (2) Section in admin dashboard
**Selected:** 1 — Dedicated /companies page with full CRUD

**Q C2:** Linking patient to company — during registration or post-registration?
**Options:** (1) Cascading dropdown during registration | (2) Post-registration edit
**Selected:** 1 — Cascading dropdown in registration form (company → contracts)

---

## Area D — Balance Top-up & Alert Behavior

**Q D1:** Balance top-up UI — modal on profile or inline on list?
**Options:** (1) Modal from patient profile | (2) Inline popover on patient list
**Selected:** 1 — "Add Sessions" modal on patient profile using existing Modal atom

**Q D2:** Alert visibility — store only or badge on patient profile?
**Options:** (1) Store to DB only, surface in Phase 7 | (2) Badge derived at render time on profile
**Selected:** 2 — Inline Badge on patient profile (critical=0, warning≤2); no separate alert model in Phase 3

---

## Deferred Ideas

- BIL-05 (monthly billing summary) → Phase 7
- Dedicated print view → future enhancement
- Separate portal account step → user chose atomic

---

*All decisions captured in 03-CONTEXT.md*
