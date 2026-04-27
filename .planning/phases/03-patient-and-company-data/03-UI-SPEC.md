---
phase: 3
slug: patient-and-company-data
status: approved
shadcn_initialized: false
preset: none
created: 2026-04-28
---

# Phase 3 — UI Design Contract

> Visual and interaction contract for Patient & Company Data frontend.
> Extends the Phase 2 design system — all atoms (Button, Input, Modal, Badge, Spinner) are reused as-is.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (custom Tailwind atoms from Phase 2) |
| Preset | not applicable |
| Component library | none — custom atoms only |
| Icon library | Heroicons inline SVG (already used in Phase 2) |
| Font | Cairo (AR) / Inter (EN) — loaded via Google Fonts |

---

## Spacing Scale

4px grid — inherited from Phase 2. All new components must use these tokens.

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps, badge padding |
| sm | 8px | Compact element spacing, input gaps |
| md | 16px | Default element spacing, card padding |
| lg | 24px | Section padding, form section gaps |
| xl | 32px | Page padding, layout gaps |
| 2xl | 48px | Major section breaks |
| 3xl | 64px | Page-level vertical spacing |

Exceptions: none

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body | 14px (text-sm) | 400 | 1.5 |
| Label | 14px (text-sm) | 500 | 1.4 |
| Heading (page) | 20px (text-xl) | 700 | 1.3 |
| Heading (section) | 16px (text-base) | 600 | 1.4 |
| Display | 24px (text-2xl) | 700 | 1.2 |
| Caption | 12px (text-xs) | 400 | 1.4 |

Arabic text: Cairo, `font-bold` renders at weight 700.
English text: Inter, same scale.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | #f8fafc (surface-50) | Page backgrounds |
| Secondary (30%) | #ffffff | Cards, form surfaces, modals |
| Accent (10%) | #2563eb (primary-600) | Submit buttons, links, active states |
| Destructive | #dc2626 (red-600) | Delete actions, error states |
| Warning | #f59e0b (amber-500) | Balance ≤2 badge |
| Success | #16a34a (green-600) | Confirmation messages |
| Border | #e2e8f0 (surface-200) | Card borders, input borders |
| Muted text | #64748b (surface-500) | Labels, secondary text |

Accent reserved for: submit/save buttons, active nav links, focus rings, primary CTA.
**Never use accent for:** table headers, backgrounds, decorative elements.

---

## Pages & Layouts

### 1 — Patients List Page (`/patients`)

- **Layout:** Top-bar nav (from Phase 2 placeholder) + full-width content area
- **Structure:** Page header (title + "Register Patient" CTA) → search/filter bar → patient table
- **Patient table columns:** Name | Phone | Balance (with Badge) | Status (Badge) | Company | Actions
- **Balance badge rules:**
  - `sessionBalance === 0` → `Badge variant="critical"` → text: "نفد الرصيد" / "No Balance"
  - `sessionBalance > 0 && sessionBalance <= 2` → `Badge variant="warning"` → text: "رصيد منخفض" / "Low Balance"
  - `sessionBalance > 2` → plain number, no badge
- **Status badge rules:**
  - `active` → `Badge variant="success"` → "نشط" / "Active"
  - `on_hold` → `Badge variant="warning"` → "متوقف" / "On Hold"
  - `discharged` → `Badge variant="neutral"` → "مُخرَّج" / "Discharged"
- **Table row actions:** View (icon button) | Edit (icon button)
- **Empty state:** Icon + "لا يوجد مرضى مسجلون" / "No patients registered" + "Register Patient" button
- **Mobile (< 768px):** Table collapses to card list (name + phone + balance badge + view button)

### 2 — Patient Registration Page (`/patients/new`)

- **Layout:** Centered form, max-width 640px, white card on surface-50 background
- **Form sections** (visually separated with section headings + `border-b border-surface-200 pb-4 mb-6`):

  **Section 1 — بيانات المريض / Patient Profile**
  - Name (text, required) — full width
  - Phone (tel, required, `dir="ltr"`) — full width
  - Initial Password (password, required) — full width
  - Address (text, optional) — full width
  - Age (number, optional) — half width
  - Job (text, optional) — half width
  - Referring Doctor (text, optional) — half width
  - Injury Description (textarea, optional) — full width

  **Section 2 — الفوترة / Billing**
  - Company (select, optional) — full width; options loaded from `/api/companies`
  - Contract (select, conditional) — full width; visible only when company is selected; options loaded from `/api/companies/:id/contracts`
  - Self-pay Price (number, EGP, conditional) — visible only when no company selected

  **Section 3 — الجدول والحدود / Schedule & Limits**
  - Weekly Schedule (checkbox group): Sat / Sun / Mon / Tue / Wed / Thu / Fri — 7 checkboxes in a row, wrap on mobile
  - Max sessions/day (number, optional, `min=1`)
  - Max sessions/week (number, optional, `min=1`)
  - Max sessions/month (number, optional, `min=1`)

- **Duplicate phone warning:** Red alert box appears below phone field on blur/validation, does not block submission (PAT-06). Admin must confirm.
- **Submit:** Full-width `Button variant="primary" size="lg"` at bottom — "تسجيل المريض" / "Register Patient"
- **Cancel:** Text link above form — "رجوع" / "Back"

### 3 — Patient Profile Page (`/patients/:id`)

- **Layout:** Two-column on desktop (main content left 2/3, sidebar right 1/3); single column on mobile
- **Main content sections:**
  - Profile card (all fields, read-only with Edit button top-right)
  - QR code section: `<img>` tag rendering the stored data URL + print button (`window.print()`)
  - Attendance history (Phase 4 populates; show empty state here)
- **Sidebar:**
  - Balance card: large number display + Badge (if ≤2 or 0) + "إضافة جلسات" / "Add Sessions" button
  - Session limits card: shows max/day, max/week, max/month
  - Billing card: company name + contract, or self-pay price
  - Status card: current status + "Change Status" dropdown
- **Add Sessions Modal:** Uses `Modal` atom.
  - Number input (`min=1`, `step=1`)
  - Radio group: "إضافة فوق الرصيد الحالي" / "Add on top" | "إعادة تعيين للإجمالي الجديد" / "Reset to new total"
  - Confirm button + Cancel button

### 4 — Companies Page (`/companies`)

- **Layout:** Same top-bar + content area
- **Structure:** Page header (title + "Add Company" button) → company list
- **Company list:** Expandable accordion rows
  - Collapsed: company name + contact person + contract count + expand chevron
  - Expanded: contracts table inline (Package size | Price/session EGP | Actions)
  - "Add Contract" button inside expanded row
- **Add Company:** Modal (not a new page) — two fields: Company Name + Contact Person
- **Add Contract:** Modal — two fields: Package Size (sessions, number) + Price per Session (EGP, number)
- **Edit/Delete:** Icon buttons on each row and contract row

---

## Component Specs

### Form Layout Grid
- Mobile: single column (`grid grid-cols-1`)
- Desktop: two-column for half-width fields (`grid grid-cols-2 gap-4`)
- All inputs use `Input` atom with label and error props

### Cascading Company/Contract Dropdown
- When company selection changes: show loading Spinner in contract dropdown, fetch `/api/companies/:id/contracts`, populate options
- When company is cleared: hide contract dropdown, show self-pay price field with smooth `transition-all`

### Weekly Schedule Checkboxes
- 7 day buttons using `flex flex-wrap gap-2`
- Each day: pill-shaped toggle — unchecked: `border border-surface-200 bg-white text-surface-600`, checked: `bg-primary-100 border-primary-500 text-primary-700`
- Day labels: Arabic short form (س/ح/ن/ث/ر/خ/ج) in RTL, English short (Sat/Sun/Mon…) in LTR

### QR Code Print
- `@media print`: hide header, nav, sidebar, all buttons; center QR image; show patient name below
- Print section: `<div class="print:block hidden">` wrapper with patient name + QR image + "Life Sport" footer

---

## Copywriting Contract

| Element | Arabic | English |
|---------|--------|---------|
| Page title — patients | المرضى | Patients |
| Page title — companies | الشركات | Companies |
| Register CTA | تسجيل المريض | Register Patient |
| Add company CTA | إضافة شركة | Add Company |
| Add contract CTA | إضافة عقد | Add Contract |
| Add sessions CTA | إضافة جلسات | Add Sessions |
| Empty state — patients | لا يوجد مرضى مسجلون | No patients registered yet |
| Empty state body | ابدأ بتسجيل أول مريض | Start by registering the first patient |
| Duplicate phone warning | رقم الهاتف مسجل مسبقاً. هل تريد المتابعة؟ | Phone number already exists. Continue anyway? |
| Balance zero badge | نفد الرصيد | No Balance |
| Balance low badge | رصيد منخفض | Low Balance |
| Add sessions — add mode | إضافة فوق الرصيد الحالي | Add on top of remaining |
| Add sessions — reset mode | إعادة تعيين للإجمالي الجديد | Reset to new total |
| Confirm delete | حذف: هل أنت متأكد من الحذف؟ | Delete: Are you sure you want to delete? |

---

## RTL/LTR Rules (inherited from Phase 2)

- All spacing: logical properties only (`ms-`, `me-`, `ps-`, `pe-`, `gap-`, `space-x-` only via `gap`)
- Phone/number inputs: always `dir="ltr"` override regardless of page language
- Chevron icons: rotate `180deg` for RTL expand/collapse (use `rtl:rotate-180`)
- Table text alignment: `text-start` (not `text-left`)
- Modal close button: `ms-auto` (pushes to end in both directions)

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| Custom atoms (Phase 2) | Button, Input, Modal, Badge, Spinner, LanguageToggle | not required — internal |
| Google Fonts CDN | Cairo, Inter | not required — already loaded |

No third-party component libraries. No shadcn. No Radix.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS — all UI strings specified in both AR/EN
- [x] Dimension 2 Visuals: PASS — page layouts defined, table/card specs, mobile behavior
- [x] Dimension 3 Color: PASS — 60/30/10 rule, Badge color semantics, no accent overuse
- [x] Dimension 4 Typography: PASS — size/weight/line-height table, Cairo/Inter assignment
- [x] Dimension 5 Spacing: PASS — 4px grid, all tokens declared, exceptions none
- [x] Dimension 6 Registry Safety: PASS — no third-party registries, internal atoms only

**Approval:** approved 2026-04-28
