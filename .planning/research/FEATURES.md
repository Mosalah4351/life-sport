# Feature Research

**Domain:** Physical Therapy Clinic Management System (Egyptian single-branch clinic)
**Researched:** 2026-04-27
**Confidence:** HIGH (feature landscape verified against 3 major PT software platforms + PROJECT.md requirements)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete. Every PT clinic management product — WebPT, Fusion (Ensora Health), ClinicSource — has these. The paper card system this project replaces provides crude versions of most; a digital system that doesn't exceed paper on these is worse than paper.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Patient registration & profile | Every clinic needs a patient record — name, phone, medical info, company affiliation. Without it, there's nothing to check in. | LOW | FR-01. Mongoose Patient model with company reference. Admin-only creation. QR code generation on registration is this project's twist. |
| Attendance / check-in tracking | Core operational need: "did this patient show up today?" Paper cards get stamped; digital must record timestamp, method, and operator. | MEDIUM | FR-02 + FR-03. QR scan and manual entry. Dual-method adds the MEDIUM. Must be atomic with balance decrement (see PITFALLS.md #3). |
| Session balance management | How many sessions a patient has left. This IS the business model for company-contracted patients. Admin enters balance, system decrements on check-in, alerts at ≤2. | MEDIUM | FR-05. Admin-defined per-patient limits (daily/weekly/monthly) — this is unusual in Western PT software (they track insurance visits, not prepaid sessions). The custom-limit system is a table-stakes adaptation for the Egyptian prepaid model. |
| Company billing contracts | Egyptian PT clinics serve company-contracted patients (company pays). Without contract management, admin can't track which company owes what. | MEDIUM | FR-04. Multiple contracts per company, custom package sizes, EGP pricing. Different from US software (insurance-based); closer to "corporate accounts" in gym management. |
| Patient clinical notes | Therapists need to record observations, warnings, and critical alerts per patient. Paper cards have a "notes" section; digital must be searchable and persistent. | MEDIUM | FR-06. Severity levels (Info/Warning/Critical). Popup on physio dashboard at check-in. The severity system + forced display at check-in is this project's differentiator on top of the table-stakes notes feature. |
| Treatment program management | Therapists assign modalities (TENS, ultrasound, laser, massage, etc.) with durations. Every PT system has treatment tracking; it's how sessions are structured. | LOW | FR-09. Modality list (MAGN, TENS, LASER, IR, MASSAGE, US) with durations and active/inactive toggle. Simple CRUD — no exercise library needed (unlike WebPT HEP with 5,500+ exercises). |
| Authentication & role-based access | Multiple roles (admin, physio, patient) need different views and permissions. No clinic management product works without access control. | MEDIUM | FR-11. Phone-based auth (Egyptian format), JWT 8h expiry, 5-failure lockout. Phone-not-email is a table-stakes adaptation for the Egyptian context where many patients lack email. |
| Dashboard for admin | Admin needs to see today's status: check-ins, alerts, zero-balance patients, billing summary. Without it, they're flying blind. | MEDIUM | FR-10. Pre-aggregated daily stats (see PITFALLS.md performance trap). Real-time updates via Socket.IO are the differentiator; static dashboard is table stakes. |
| Bilingual interface (Arabic/English) | Egyptian clinic: Arabic is primary, but some staff/patients prefer English. A monolingual product would exclude users. | MEDIUM | React-i18next with ar.json/en.json, RTL default, dynamic dir toggle. Not just translation — RTL layout is a structural requirement (see PITFALLS.md #4). |

### Differentiators (Competitive Advantage)

Features that set the product apart from both paper and Western PT software. These are what make Life Sport 2 worth building vs. buying WebPT/Fusion (which don't serve the Egyptian market anyway).

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| QR code check-in | 10x faster than manual lookup; patient carries their QR on paper/phone; receptionist scans and done. Eliminates name-search errors and "which Ahmed Hassan?" confusion at busy times. | MEDIUM | FR-02. html5-qrcode for scanning, qrcode library for generation. Offline queue with sync makes this truly useful (see PITFALLS.md #2). Western PT software doesn't do QR — they do appointment-based check-in. |
| Real-time clinical alerts at check-in | When a patient checks in, the physio's dashboard immediately shows their clinical notes with severity popups. Critical notes require acknowledgment before session proceeds. This prevents "missed allergy" or "fall risk" situations that paper cards can't surface reliably. | HIGH | FR-06 + EventBus → Socket.IO. The severity system (Info/Warning/Critical) with forced acknowledgment is unique — WebPT has custom alerts but not severity-tiered check-in popups. |
| Automated absence detection with SMS | Daily cron detects 2+ consecutive missed sessions and sends SMS alert. Paper systems have no way to do this; staff only notice absences when they think to check. Automated detection catches drop-off early — critical for company billing (unused sessions = lost revenue for the company, or indication patient abandoned treatment). | HIGH | FR-07. node-cron daily check (Africa/Cairo timezone), Twilio SMS. The "2 consecutive" threshold with excused-absence bypass is a practical rule that reduces false positives. Western PT software does appointment reminders, not absence detection — because they're appointment-based, not session-balance-based. |
| Doctor visit note acknowledgment | After a referring doctor visits a patient, the physio must acknowledge the doctor's notes before proceeding with the session. This ensures doctor instructions aren't ignored — a real workflow gap in paper systems where notes get filed but never read. | MEDIUM | FR-08. Mandatory acknowledgment flow before session start. Simple UX but important for clinical safety. Western PT software handles referrals differently (insurance authorization tracking, not doctor visit acknowledgment). |
| Patient self-service portal | Patients can check their balance, attendance history, treatment program, and doctor visit notes without calling the clinic. Reduces admin phone calls and empowers patients. | MEDIUM | FR-12. Read-only portal with phone-based auth. WebPT and Fusion have patient portals (with intake forms, HEP, payments) — ours is deliberately read-only and simpler. Perfect scope for v1. |
| Offline check-in queue | When internet drops (common in Egypt), QR check-ins queue locally and sync when reconnected. Clinic doesn't stop because the internet is down — this is the #1 practical concern for Egyptian clinics considering digital systems. | HIGH | offlineQueue.js → IndexedDB → sync on reconnect. The hardest differentiator to implement correctly (see PITFALLS.md #2). Most cloud PT software simply doesn't work offline. |
| Flexible balance top-up (add-on-top or reset) | When a patient renews, admin chooses whether to add sessions on top of remaining balance or reset to a new total. Different companies/patients need different renewal behavior. Paper can't easily track this. | LOW | Two-option modal on balance renewal. Simple UX decision with real business impact. WebPT doesn't need this (insurance-based) — this is specific to the prepaid session model. |
| Self-pay patient pricing | Not all patients are company-contracted. Self-pay patients need custom per-patient pricing set by admin. Paper systems track this ad-hoc; digital must be explicit. | LOW | Per-patient `selfPayPrice` field. Admin sets on registration or profile edit. Simple but essential for the mixed billing model. |
| Admin-defined session limits | ACL rehab patients need custom limits: 2/day, 6/week, 12/month. Default caps don't work because injury types vary. This flexibility is what makes the system usable for a real PT clinic vs. a generic attendance tracker. | MEDIUM | FR-05. Per-patient `dailyLimit`, `weeklyLimit`, `monthlyLimit` fields with validation on check-in. WebPT uses "visit count" tied to insurance authorization — our model is freer and admin-controlled. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but would destroy the 2-3 week timeline or create complexity without proportional value. These are things Western PT software has that we should deliberately NOT build.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Insurance claims / billing code automation | "WebPT does automated insurance billing" | US Medicare/CPT/ICD-10 billing is a completely different domain from Egyptian EGP-based company billing. Building claims scrubbing, 8-minute rule tracking, NCCI edit checks, or insurance authorization management would take months and is irrelevant to the Egyptian market. | Company contract management (FR-04) + self-pay pricing covers the actual billing need. No CPT codes, no insurance clearinghouse, no claims submission. |
| Home exercise program (HEP) library | "WebPT has 5,500+ exercises with video" | A multimedia exercise library requires: content creation/licensing, video hosting (S3/CloudFront), search/filter UX, custom exercise builder, and patient app integration. This is a standalone product, not a feature. Estimated 4-6 weeks alone. | Treatment program management (FR-09) with modality list (MAGN, TENS, etc.) and durations. No video, no exercise library. Therapist knows the exercises; system tracks what was prescribed. |
| Telehealth / virtual visits | "Fusion and WebPT offer virtual visits" | Requires WebRTC infrastructure, video calling UX, screen sharing, HIPAA-compliant video storage. Massive scope. Egyptian PT is predominantly in-person — the clinic's value is hands-on treatment. | Out of scope. If demanded later, integrate a third-party (e.g., Jitsi Meet embed) rather than building from scratch. |
| Appointment scheduling with calendar | "Every PT software has a scheduler" | This clinic operates on walk-in + scheduled hybrid. Building a full scheduler (multi-provider calendar, time-slot management, waitlist, online booking, automated reminders) is a 2-week feature on its own. The PROJECT.md explicitly does NOT have an FR for scheduling. | Check-in-based system (FR-02/03) records when patients arrive. No appointment calendar needed for v1. Schedule is for absence tracking only, not check-in restriction. |
| Real-time chat between physio and admin | "It would be nice to message within the system" | Adds: message model, message API, real-time message UI, read receipts, notification system. It's a chat app inside a clinic app. Staff already use WhatsApp for this in Egypt. | Out of scope (PROJECT.md). Use existing WhatsApp groups for staff communication. The system's real-time features (Socket.IO) are reserved for clinical alerts, not chat. |
| Multi-branch support | "What if the clinic expands?" | branch_id is reserved but multi-branch requires: shared patient records across branches, branch-scoped billing, branch-specific user permissions, cross-branch reporting, data isolation. This is a 3-4x complexity multiplier on every data model. | Out of scope (PROJECT.md). Single-branch only. branch_id field exists on schemas for future migration; no branch logic in v1. |
| AI-assisted documentation | "WebPT and Fusion have AI note generation" | Requires LLM integration (API costs, latency), clinical NLP for PT-specific terminology, compliance validation for AI-generated notes, and trust/calibration from therapists. Massive scope + ongoing cost. | Not building. Clinicians type their own notes. The clinical notes feature (FR-06) is manual entry with severity levels. |
| Digital intake forms | "Let patients fill forms online before visit" | Requires: PDF-style form builder, patient-facing form UI, data mapping from forms to patient records, HIPAA-compliant form storage, and Arabic/English form rendering. 1-2 weeks standalone. | Out of scope for v1. Admin enters patient data during registration (FR-01). If needed later, a simple form builder can be added in v2. |
| Online patient booking | "Patients should book appointments online" | Requires: scheduling infrastructure (see above), patient-facing booking UI, availability management, booking confirmation flow, and integration with the check-in system. | Out of scope. This clinic doesn't do appointment-only scheduling. Patients call or walk in. |
| Full insurance verification | "Check patient insurance before visit" | US-specific: connects to insurance clearinghouses, checks eligibility, tracks authorizations, manages denials. Entirely irrelevant for Egyptian company-contract + self-pay model. | Company contract management (FR-04) IS the "insurance verification" equivalent. Admin confirms company contract status and session allocation. No external payer integration. |

## Feature Dependencies

```
[Patient Registration (FR-01)]
├──requires──> [Authentication (FR-11)]
├──requires──> [Company Contract (FR-04)] (if company patient)
└──enables──> [QR Check-In (FR-02)]
                └──requires──> [Session Balance (FR-05)]
                └──requires──> [Offline Queue]
                    └──requires──> [IndexedDB persistence]

[Manual Check-In (FR-03)]
└──requires──> [Session Balance (FR-05)]
└──requires──> [Authentication (FR-11)] (admin only)

[Session Balance (FR-05)]
└──enables──> [Low Balance Alert]
└──enables──> [Absence Detection (FR-07)]
                └──requires──> [node-cron]
                └──requires──> [Twilio SMS]

[Clinical Notes (FR-06)]
└──requires──> [Patient Registration (FR-01)]
└──enables──> [Real-time Alert Push]
                └──requires──> [EventBus + Socket.IO]

[Doctor Visit Notes (FR-08)]
└──requires──> [Patient Registration (FR-01)]
└──requires──> [Mandatory Acknowledgment Flow]

[Treatment Program (FR-09)]
└──requires──> [Patient Registration (FR-01)]

[Admin Dashboard (FR-10)]
└──requires──> [All of the above] (aggregates data from every feature)

[Patient Portal (FR-12)]
└──requires──> [Authentication (FR-11)]
└──requires──> [Patient Registration (FR-01)]
└──reads──> [Session Balance, Attendance, Clinical Notes, Treatment Program, Doctor Visit Notes]

[Bilingual i18n]
└──required-by──> [Every UI feature] (cross-cutting concern)

[Offline Queue] ──conflicts──> [Real-time Alert Push] (offline = no Socket.IO)
```

### Dependency Notes

- **Authentication (FR-11) is the foundation:** Every other feature requires a logged-in user with a role. Build auth first, or nothing else has access control.
- **Patient Registration (FR-01) is the data foundation:** Every clinical, billing, and attendance feature references a patient record. Without registration, there's nothing to check in, track, or bill.
- **Session Balance (FR-05) is the business-critical dependency:** Check-in, absence detection, and low-balance alerts all depend on accurate balance. Balance must be atomic and correct before any downstream feature works (see PITFALLS.md #3).
- **Offline Queue conflicts with Real-time Alerts:** When offline, Socket.IO is disconnected. The system must handle this gracefully: queue check-ins locally, show "offline" indicator, and replay missed alerts on reconnect.
- **Bilingual i18n is a cross-cutting dependency:** Every UI component requires i18n keys. Must be infrastructure from day one — retrofitting is 3-5x more expensive (see PITFALLS.md #4).
- **Admin Dashboard requires all features:** It aggregates data from every subsystem. Must be built last, not first. Build individual features, then wire the dashboard.

## MVP Definition

### Launch With (v1)

These are the features from PROJECT.md with FR numbers — they ARE the MVP specification. The course project has 12 FRs that must all ship.

- [ ] **FR-11: Authentication** — Without auth, no role-based access, no security, no product.
- [ ] **FR-01: Patient Registration + QR** — Without patients, there's nothing to manage.
- [ ] **FR-04: Company Contracts** — Egyptian billing model requires this; patients can't be registered as company patients without contracts.
- [ ] **FR-05: Session Balance** — The core value proposition. Without accurate balance, the entire system is useless.
- [ ] **FR-02 + FR-03: Check-In (QR + Manual)** — This is the daily operation. Without check-in, the system doesn't replace paper.
- [ ] **FR-06: Clinical Notes with Alerts** — Patient safety feature. Critical notes at check-in prevent medical errors.
- [ ] **FR-07: Absence Detection + SMS** — Revenue protection for company billing. Unexcused absences = wasted sessions.
- [ ] **FR-08: Doctor Visit Notes** — Clinical workflow requirement. Acknowledgment before session.
- [ ] **FR-09: Treatment Programs** — Session structure. Without it, check-in is just attendance, not clinical tracking.
- [ ] **FR-10: Admin Dashboard** — Command center. Without it, admin can't see the clinic status at a glance.
- [ ] **FR-12: Patient Portal** — Read-only self-service. Reduces admin burden.
- [ ] **Self-pay pricing** — Not all patients are company-contracted. Must support both billing models.
- [ ] **Balance top-up (add or reset)** — Patients renew; admin needs both options.
- [ ] **Bilingual Arabic/English** — Not optional. Arabic is the primary language.
- [ ] **Offline QR queue** — Not optional. Egyptian internet is unreliable; check-in must work offline.

### Add After Validation (v1.x)

Features that could enhance the product once the core is working in production.

- [ ] **Appointment scheduling** — When clinic grows beyond walk-in model and needs time-slot management. Trigger: admin requests scheduling because patient volume creates wait times.
- [ ] **Automated appointment reminders** — Reduce no-shows via SMS reminders before scheduled visits. Trigger: scheduling feature exists + no-show rate > 15%.
- [ ] **Report exports (PDF/Excel)** — Monthly billing reports, attendance summaries, company statements. Trigger: admin asks "can I print this?" for the 3rd time.
- [ ] **Patient search with filters** — Advanced search by company, balance range, status, last visit date. Trigger: patient list exceeds 50 and scrolling becomes painful.
- [ ] **Bulk balance operations** — "Add 10 sessions to all Company X patients" for contract renewals. Trigger: admin does 50 manual balance top-ups for a single company.
- [ ] **Audit log** — Track all admin actions (balance changes, status changes, manual check-ins) with timestamps. Trigger: clinic owner asks "who changed this patient's balance?"

### Future Consideration (v2+)

Features that are out of scope for the course project but would be in a real product roadmap.

- [ ] **Multi-branch support** — When the clinic opens a second location. Requires branch-scoped data isolation, cross-branch patient records, and branch-specific billing. The branch_id field is reserved for this.
- [ ] **Home exercise program** — Therapist-prescribed exercises with descriptions/images. Not a video library — just a simple "assign exercise X with Y reps" per patient. Trigger: therapists ask for HEP tracking.
- [ ] **Financial reporting** — Revenue by company, outstanding balances, payment tracking, profit/loss per period. Trigger: clinic owner needs business analytics beyond session counts.
- [ ] **Integration with Egyptian SMS providers** — Connekta, Beem, or similar local providers for cheaper/more reliable SMS than Twilio. Trigger: Twilio costs exceed budget or delivery rates drop.
- [ ] **Mobile PWA** — Convert to Progressive Web App for home-screen install on clinic tablets. Trigger: staff asks "can I put this on my phone?"
- [ ] **Data export for compliance** — Export patient records in standard formats for Egyptian Ministry of Health requirements. Trigger: regulatory requirement.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority | FR |
|---------|------------|---------------------|----------|-----|
| Authentication (phone + JWT + lockout) | HIGH | MEDIUM | P1 | FR-11 |
| Patient Registration + QR | HIGH | LOW | P1 | FR-01 |
| Session Balance (atomic decrement) | HIGH | MEDIUM | P1 | FR-05 |
| QR + Manual Check-In | HIGH | MEDIUM | P1 | FR-02/03 |
| Company Contract Management | HIGH | MEDIUM | P1 | FR-04 |
| Self-pay patient pricing | HIGH | LOW | P1 | — |
| Balance top-up (add/reset) | HIGH | LOW | P1 | — |
| Bilingual Arabic/English | HIGH | MEDIUM | P1 | — |
| Clinical Notes + Severity Alerts | HIGH | MEDIUM | P1 | FR-06 |
| Doctor Visit Notes + Acknowledgment | MEDIUM | MEDIUM | P1 | FR-08 |
| Treatment Program Management | MEDIUM | LOW | P1 | FR-09 |
| Admin Dashboard | HIGH | MEDIUM | P1 | FR-10 |
| Absence Detection + SMS | MEDIUM | HIGH | P1 | FR-07 |
| Patient Portal (read-only) | MEDIUM | MEDIUM | P1 | FR-12 |
| Offline QR check-in queue | HIGH | HIGH | P1 | — |
| Appointment scheduling | MEDIUM | HIGH | P3 | — |
| HEP (exercise library) | LOW | HIGH | P3 | — |
| Telehealth / virtual visits | LOW | HIGH | P3 | — |
| Insurance claims automation | NONE | HIGH | — | — |
| AI-assisted documentation | LOW | HIGH | P3 | — |
| Multi-branch support | LOW | HIGH | P3 | — |

**Priority key:**
- P1: Must have for launch (all 12 FRs + cross-cutting concerns are P1 — this is a course project with fixed requirements)
- P2: Should have, add when possible (none in this case — all FRs are P1)
- P3: Nice to have, future consideration (features from v1.x and v2+ lists)
- —: Anti-feature, explicitly not building

**Note on all-P1:** Unlike a startup MVP where you ruthlessly cut to 3 features, this is a CS347 course project with 12 fixed functional requirements. Every FR is P1 by definition. The prioritization matters for build ORDER (what to implement first), not what to cut. Build order follows the dependency graph above.

## Competitor Feature Analysis

| Feature | WebPT (US market leader) | Fusion by Ensora Health | Life Sport 2 (Our Approach) |
|---------|--------------------------|-------------------------|------------------------------|
| **Patient Registration** | Full EMR with insurance verification, intake forms | Registration + digital intake forms | Registration + QR code generation. No insurance fields. Phone-based (not email). |
| **Check-In** | Appointment-based (scheduled visits) | Appointment-based with online scheduling | Walk-in + QR scan. No appointment required. Session-balance decremented on check-in. |
| **Session Balance** | Insurance authorization tracking (visit count per payer) | Authorization tracking + visit limits | Admin-defined prepaid session balance with daily/weekly/monthly limits. No insurance. |
| **Billing** | Full RCM: claims scrubbing, clearinghouse, ERA posting, payment processing | Automated billing + RCM services + payments | Company contract billing (EGP) + self-pay pricing. No insurance claims, no CPT codes. |
| **Clinical Notes** | SOAP notes, templates, compliance alerts (8-min rule, NCCI edits) | Configurable templates, AI Session Assistant | Clinical notes with severity levels (Info/Warning/Critical). Forced popup at check-in. Simpler than WebPT's compliance-driven notes. |
| **Treatment Programs** | HEP with 5,500+ exercises, videos, patient app | HEP with PDF sharing, custom exercises | Modality list (MAGN, TENS, LASER, etc.) with durations. No exercise library. |
| **Scheduling** | Full scheduler with online booking, waitlist, reminders, multi-provider | Calendar with waitlist, gap-filling, automated reminders | No scheduler in v1. Check-in records arrival time. Schedule is for absence tracking only. |
| **Absence Tracking** | No-show/cancellation tracking per appointment | Cancellation tracking + automated reminders | Automated absence detector (daily cron, 2 consecutive missed sessions → SMS alert). Unique to prepaid model. |
| **Patient Portal** | Full portal: intake, HEP, messaging, payments, scheduling | Client portal: appointments, intake, exercises, payments | Read-only portal: balance, attendance history, treatment program, doctor visit notes. No write actions. |
| **SMS/Notifications** | Appointment reminders (text/phone/email) | Appointment reminders | Absence detection SMS (Twilio). No appointment reminders (no appointments). |
| **Offline Support** | None — cloud-only SaaS | None — cloud-only SaaS | Offline QR check-in queue with IndexedDB persistence + sync on reconnect. Critical for Egyptian internet reliability. |
| **i18n / RTL** | English only | English only | Arabic (RTL, default) + English. Bilingual from v1. This is a market necessity, not a feature. |
| **AI Features** | AI note generation, coding guidance, HIPAA chatbot | AI Session Assistant (note generation, learns your style) | None. Clinicians type their own notes. No AI scope in v1. |
| **Telehealth** | Built-in virtual visits | Telehealth integration (add-on) | Out of scope. Egyptian PT is hands-on, in-person. |
| **Insurance** | Full insurance verification, MIPS, therapy threshold | Benefits verification, clearinghouse, eRx | None. Egyptian market uses company contracts, not insurance. |
| **Pricing Model** | $99-$249/mo per provider (SaaS subscription) | $59-$199/mo per provider (tiered plans) | Free (course project). Designed for single-branch Egyptian clinic. |

### Key Insight: Why Western PT Software Doesn't Fit

WebPT and Fusion are built for the US healthcare system: insurance-based billing, appointment scheduling, Medicare compliance, CPT coding. **The Egyptian PT market operates fundamentally differently:**

1. **Prepaid session model** — Patients buy N sessions upfront (or their company does). Balance decrements per visit. No insurance, no claims.
2. **Walk-in culture** — Patients don't book specific time slots. They show up during clinic hours. Scheduling is a foreign concept for this clinic.
3. **Company contracts** — The primary billing relationship is company-to-clinic, not patient-to-insurer. The "insurance" is the company contract.
4. **Phone-first** — Egyptian patients often don't have email. Phone number is the universal identifier.
5. **Arabic RTL** — The entire UI must be Arabic-first with RTL layout. Western software doesn't support this.
6. **Internet reliability** — Offline capability is a survival feature, not a nice-to-have. Western cloud SaaS assumes always-on broadband.

**This is why Life Sport 2 exists:** It's not "WebPT but cheaper" — it's a fundamentally different product for a fundamentally different market. The feature set reflects the Egyptian PT clinic workflow, not the US one.

## Sources

- WebPT official features page (https://www.webpt.com/features) — EMR, scheduling, billing, HEP, outcomes tracking, AI tools, marketing
- WebPT schedule management page (https://www.webpt.com/products/scheduling) — appointment-based check-in, reminders, online booking
- WebPT documentation & outcomes page (https://www.webpt.com/documentation-patient-outcomes) — AI-assisted documentation, HEP portal, outcomes tracking, MIPS
- Fusion by Ensora Health product page (https://ensorahealth.com/product/fusion-rehab-therapy/) — AI Session Assistant, automated billing, client portal, reporting, scheduling
- Ensora Health home page (https://ensorahealth.com/) — TheraNest (mental health), Fusion (rehab therapy), product add-ons (RCM, telehealth, payments, eRx, clearinghouse)
- PROJECT.md — 12 functional requirements (FR-01 through FR-12), non-functional requirements (NFR-01 through NFR-06), out-of-scope list, Egyptian clinic context
- PITFALLS.md (co-researched) — Feature-specific implementation pitfalls (offline queue, balance race condition, RTL, Socket.IO, cron timezone, Twilio trial)
- Personal domain knowledge: Egyptian healthcare billing practices, prepaid session model vs. insurance-based model, walk-in clinic operations in Middle East

---
*Feature research for: Life Sport 2 — Physical Therapy Clinic Management System (Egyptian market)*
*Researched: 2026-04-27*
