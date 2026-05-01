---
phase: 5
slug: clinical-features
status: approved
shadcn_initialized: false
preset: none
created: 2026-04-28
reviewed_at: 2026-04-28T00:00:00Z
---

# Phase 5 — UI Design Contract

> Visual and interaction contract for Clinical Features frontend. This phase extends the existing custom Tailwind atom design system and must preserve bilingual RTL/LTR behavior and Phase 4 check-in flow continuity.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (custom Tailwind atoms) |
| Preset | not applicable |
| Component library | none — existing atoms (`Modal`, `Button`, `Badge`, `Input`) |
| Icon library | Heroicons inline SVG (existing project pattern) |
| Font | Cairo (AR default) / Inter (EN), via Google Fonts |

---

## Spacing Scale

Declared values (multiples of 4):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Inline icon gaps, micro badge spacing |
| sm | 8px | Compact control spacing, note metadata spacing |
| md | 16px | Default card/body spacing, form row spacing |
| lg | 24px | Section padding inside modal/profile tabs |
| xl | 32px | Major layout gaps between sections |
| 2xl | 48px | Screen-level vertical section breaks |
| 3xl | 64px | Page top/bottom breathing room |

Exceptions: minimum touch target 44px height for icon-only or compact acknowledge actions.

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body | 14px | 400 | 1.5 |
| Label | 16px | 600 | 1.4 |
| Heading | 20px | 600 | 1.2 |
| Display | 28px | 600 | 1.2 |

Typography limits for this phase: exactly 4 sizes (14/16/20/28) and 2 weights (400/600).

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#f8fafc` (surface-50) | App/page background, modal backdrop context |
| Secondary (30%) | `#ffffff` | Cards, modal panel body, profile tab surfaces |
| Accent (10%) | `#2563eb` (primary-600) | Primary CTA, selected tab state, keyboard focus ring |
| Destructive | `#dc2626` (red-600) | Delete/deactivate actions and destructive confirmations only |

Accent reserved for: primary “acknowledge and continue” action, active tab indicator, primary save/update buttons, interactive focus-visible rings.

Semantic status colors (non-accent):
- Info clinical severity: `#0ea5e9` (sky-500)
- Warning clinical severity: `#f59e0b` (amber-500)
- Critical clinical severity: `#dc2626` (red-600)
- Acknowledged state: `#16a34a` (green-600)

---

## Interaction & Visual Contract

### A) Check-in Clinical Modal (Locked)
- Auto-open exactly once after successful check-in event/read completion.
- Single modal contains three labeled, visually separated sections in fixed order:
  1. Clinical Notes
  2. Doctor Visit Notes
  3. Treatment Program
- Section headers are always visible, even when a section has no items.
- Modal width: responsive, max 720px desktop, full-width with 16px margins on mobile.

### B) Blocking Logic (Locked)
- Doctor Visit Notes are progression-blocking until required per-note acknowledgments are completed.
- Clinical Notes acknowledgment is non-blocking and tied to current check-in context.
- If any required doctor note remains unacknowledged, disable the proceed CTA and show inline reason text.

### C) Post-modal Session Summary (Locked)
- After modal close/proceed, render compact summary card in active check-in session area.
- Summary must include acknowledged doctor notes with acknowledged visual state badge.
- Summary persists for the session lifecycle on screen unless user exits session context.

### D) Patient Profile Management Surface (Locked)
- Management UI lives in patient profile tabs/sections (no new top-level pages).
- Tabs/sections required:
  - Clinical Notes (full CRUD + active/inactive state)
  - Doctor Visit Notes (create/edit for admin + physio)
  - Treatment Program (structured list replacement editor)

### E) Ordering & Data Presentation (Locked)
- Clinical notes list order: severity priority first, then newest within severity.
- Severity priority order: Critical > Warning > Info.
- Doctor notes display unread/required state prominently before acknowledged ones.
- Treatment rows display modality, duration minutes, and active state badge/toggle.

### F) Treatment Program Editing Rules (Locked)
- Row schema: `{ modality, durationMinutes, isActive }`.
- Custom modalities are allowed and shown exactly as entered.
- If `isActive = true`, duration must be integer minutes and required.
- Save action semantics replace entire current treatment program.

### G) RTL/LTR & Accessibility Contract
- Arabic is default view; English toggle supported from existing i18n infra.
- Direction (`dir`) must switch with language and preserve layout correctness using logical spacing utilities.
- All interactive elements keyboard reachable; visible focus ring uses accent color.
- Contrast must meet 4.5:1 minimum for text and state indicators.

---

## Copywriting Contract

| Element | Arabic | English |
|---------|--------|---------|
| Primary CTA (modal blocking resolved) | تأكيد المتابعة | Confirm and Continue |
| Clinical section title | الملاحظات السريرية | Clinical Notes |
| Doctor section title | ملاحظات زيارة الطبيب | Doctor Visit Notes |
| Treatment section title | برنامج العلاج | Treatment Program |
| Empty state heading | لا توجد بيانات سريرية نشطة | No active clinical data |
| Empty state body | لا توجد ملاحظات أو برنامج علاج حالي. يمكنك إضافة بيانات من ملف المريض. | There are no active notes or treatment rows. Add data from the patient profile. |
| Error state | تعذر تحميل البيانات السريرية. أعد المحاولة، وإذا استمرت المشكلة تواصل مع المسؤول. | Failed to load clinical data. Retry, and if the issue persists contact an administrator. |
| Destructive confirmation | تعطيل الملاحظة: هل تريد تعطيل هذه الملاحظة؟ يمكن إعادة تفعيلها لاحقًا من ملف المريض. | Deactivate note: Do you want to deactivate this note? You can reactivate it later from the patient profile. |

Additional interaction copy:
- Blocking inline text (doctor notes):
  - AR: يجب تأكيد جميع ملاحظات الطبيب قبل المتابعة.
  - EN: All required doctor notes must be acknowledged before continuing.
- Optional acknowledgment comment label:
  - AR: تعليق (اختياري)
  - EN: Comment (optional)

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not applicable (shadcn not initialized) |
| third-party registries | none | not applicable |

---

## Pre-Populated Decision Sources

| Source | Decisions Applied |
|--------|-------------------|
| `05-CONTEXT.md` | D-01..D-17 (modal structure, acknowledgment semantics, profile management scope, ordering, treatment model) |
| `05-RESEARCH.md` | Existing stack patterns, custom atom reuse, bilingual/RTL constraints, severity and validation implications |
| `client/tailwind.config.js` + `client/src/index.css` | Font stack, color tokens, focus-visible pattern, surface palette |
| Explicit user checkpoint instruction | Do not initialize shadcn; keep custom Tailwind atom design system; metadata flags set accordingly |

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PASS
- [ ] Dimension 2 Visuals: PASS
- [ ] Dimension 3 Color: PASS
- [ ] Dimension 4 Typography: PASS
- [ ] Dimension 5 Spacing: PASS
- [ ] Dimension 6 Registry Safety: PASS

**Approval:** pending
