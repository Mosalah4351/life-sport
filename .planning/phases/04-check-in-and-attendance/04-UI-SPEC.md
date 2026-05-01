---
phase: 4
slug: check-in-and-attendance
status: approved
shadcn_initialized: false
preset: none
created: 2026-04-28
---

# Phase 4 — UI Design Contract

> Visual and interaction contract for Check-in & Attendance frontend.
> Extends the Phase 3 design system — all atoms (Button, Input, Modal, Badge, Spinner) are reused as-is.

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

4px grid — inherited from Phase 3.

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
| Label | 14px (text-sm) | 600 | 1.4 |
| Heading (page) | 20px (text-xl) | 600 | 1.3 |
| Heading (section) | 16px (text-base) | 600 | 1.4 |
| Display | 24px (text-2xl) | 600 | 1.2 |
| Caption | 12px (text-xs) | 400 | 1.4 |

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | #f8fafc (surface-50) | Page backgrounds |
| Secondary (30%) | #ffffff | Cards, form surfaces, modals |
| Accent (10%) | #2563eb (primary-600) | Check-in buttons, QR focus ring |
| Destructive | #dc2626 (red-600) | Blocked check-in, delete actions |
| Warning | #f59e0b (amber-500) | Limit warning, on-hold badge |
| Success | #16a34a (green-600) | Successful check-in confirmation |
| Pending | #6366f1 (indigo-500) | Offline queue sync status |

Accent reserved for: Primary check-in button, manual search selection, focus ring.
**Never use accent for:** backgrounds of status messages.

---

## Pages & Layouts

### 1 — Check-in Page (`/checkins`)

- **Layout:** Top-bar nav + centered content area (max-width 480px).
- **Scanner Section:**
  - Viewfinder at top (aspect-ratio 1:1 or 4:3).
  - While initializing: `Spinner` + "Initializing camera..." / "جاري تهيئة الكاميرا...".
  - Permission denied: `Banner variant="error"` + "Camera access denied. Please use manual search." / "تم رفض الوصول للكاميرا. يرجى استخدام البحث اليدوي.".
- **Manual Search Section:**
  - `Input` with search icon below scanner.
  - Typeahead results: floating list or inline cards.
  - Result card: Name, Phone, Balance Badge, Status Badge.
- **Confirmation Card (Post-check-in):**
  - Appears below scanner/search.
  - "Check-in successful" / "تم تسجيل الحضور" with green checkmark.
  - Large Patient Name + New Balance count.
  - "Syncing..." / "جاري المزامنة..." badge if offline-queued.
  - Auto-dismisses after 3 seconds.

### 2 — Sync Queue Page (`/checkins/queue`)

- **Layout:** Table or List of failed syncs.
- **Columns:** Patient | Time | Reason | Actions.
- **Actions:**
  - "Retry with Override" (opens modal).
  - "Discard" (destructive action).

### 3 — Override Modal

- **Trigger:** Warn state (limit reached or on-hold).
- **Header:** "Confirmation Required" / "مطلوب تأكيد".
- **Body:**
  - List of warnings (e.g., "Daily limit reached: 3/3").
  - `Input type="textarea"` for `overrideReason` (required).
- **Actions:** "Confirm Check-in" (Accent) | "Cancel" (Neutral).

---

## Copywriting Contract

| Element | Arabic | English |
|---------|--------|---------|
| Page title | تسجيل الحضور | Check-in |
| Primary CTA | تسجيل الحضور | Check In |
| Search placeholder | ابحث بالاسم أو رقم الهاتف | Search by name or phone |
| Scanner title | امسح رمز QR | Scan QR Code |
| Confirmation title | تم تسجيل الحضور | Check-in successful |
| Balance remain | الجلسات المتبقية: {count} | Sessions remaining: {count} |
| Blocked reason: zero | لا يوجد رصيد كافٍ | Zero balance |
| Warn reason: limit | تم الوصول للحد اليومي | Daily limit reached |
| Warn reason: hold | المريض في حالة انتظار | Patient on hold |
| Override reason label | سبب التجاوز | Override Reason |
| Queued badge | في الانتظار (بدون اتصال) | Queued (Offline) |
| Discard queue | تجاهل الحضور المعلق | Discard pending attendance |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS

**Approval:** approved 2026-04-28
