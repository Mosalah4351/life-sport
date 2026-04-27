---
phase: 2
slug: bilingual-infrastructure
status: approved
shadcn_initialized: false
preset: none
created: 2026-04-28
---

# Phase 2 — UI Design Contract

> Visual and interaction contract for the bilingual infrastructure phase. All downstream plans MUST follow these specifications.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (vanilla Tailwind CSS 3) |
| Preset | not applicable |
| Component library | none (custom atoms) |
| Icon library | Heroicons (inline SVG) |
| Font (Arabic) | Cairo (Google Fonts) |
| Font (English) | Inter (Google Fonts) |

---

## Spacing Scale

Declared values (multiples of 4):

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| xs | 4px | p-1, gap-1 | Icon gaps, inline padding |
| sm | 8px | p-2, gap-2 | Compact element spacing |
| md | 16px | p-4, gap-4 | Default element spacing |
| lg | 24px | p-6, gap-6 | Section padding, card padding |
| xl | 32px | p-8, gap-8 | Layout gaps |
| 2xl | 48px | p-12 | Major section breaks |
| 3xl | 64px | p-16 | Page-level spacing |

Exceptions: none — strictly multiples of 4

---

## Typography

| Role | Size | Weight | Line Height | Tailwind |
|------|------|--------|-------------|----------|
| Body | 14px | 400 (regular) | 1.5 | text-sm font-normal |
| Label | 14px | 500 (medium) | 1.5 | text-sm font-medium |
| Heading 3 | 16px | 600 (semibold) | 1.4 | text-base font-semibold |
| Heading 2 | 18px | 600 (semibold) | 1.35 | text-lg font-semibold |
| Heading 1 | 24px | 700 (bold) | 1.3 | text-2xl font-bold |
| Display | 30px | 700 (bold) | 1.2 | text-3xl font-bold |

Font stack:
- RTL (`dir="rtl"`): `'Cairo', 'Inter', sans-serif`
- LTR (`dir="ltr"`): `'Inter', 'Cairo', sans-serif`

---

## Color

| Role | Value | Tailwind | Usage |
|------|-------|----------|-------|
| Dominant (70%) | #FFFFFF | bg-white | Page background, cards, inputs |
| Surface (15%) | #F8FAFC | bg-surface-50 | Page background behind cards |
| Surface border | #E2E8F0 | border-surface-200 | Card borders, dividers, input borders |
| Text primary | #0F172A | text-surface-900 | Headings, body text |
| Text secondary | #64748B | text-surface-500 | Descriptions, placeholders |
| Accent (10%) | #2563EB | bg-primary-600 | Primary buttons, active links, focus rings |
| Accent hover | #1D4ED8 | bg-primary-700 | Button hover state |
| Accent light | #EFF6FF | bg-primary-50 | Login background gradient, subtle highlights |
| Destructive | #DC2626 | bg-red-600 | Delete buttons, error text, error borders |
| Destructive bg | #FEF2F2 | bg-red-50 | Error alert background |
| Success | #16A34A | text-green-600 | Success messages |
| Warning | #D97706 | text-amber-600 | Warning badges |

Accent reserved for: primary action buttons, active navigation links, focus-visible rings, toggle active state. NOT for large background areas, cards, or nav bars.

---

## Component Specs

### Login Page
- Centered vertically and horizontally on white/light gradient background
- Card: `max-w-sm`, white bg, `rounded-2xl`, `shadow-lg`, `border border-surface-200`, `p-6`
- Brand icon: 64×64px blue rounded square with heart/health icon
- App name: `text-2xl font-bold` below icon
- Tagline: `text-surface-500` below name
- Language toggle: absolute positioned `top-4 end-4`
- Phone input: `dir="ltr"` always (numbers are LTR)
- Submit button: full-width, primary variant, `size-lg`

### Top Bar (authenticated pages)
- Height: 56px (`py-3 px-6`)
- Background: white with `border-b border-surface-200`
- Layout: flex row, `justify-between items-center`
- Start: App name in `text-primary-700 font-bold`
- End: Language toggle + user menu/logout
- Mobile (<768px): hamburger menu icon replaces nav links
- No shadow — clean flat design with border only

### Atom Components
- **Button**: 3 sizes (sm/md/lg), 4 variants (primary/secondary/danger/ghost), loading state with spinner, `rounded-lg`
- **Input**: Label above, error below with `role="alert"`, `rounded-lg`, focus ring `ring-primary-500`
- **Badge**: 5 variants (info/warning/critical/success/neutral), `rounded-full`, `text-xs font-medium`
- **Modal**: Native `<dialog>`, `rounded-xl`, backdrop `bg-black/50`, close button top-end
- **Spinner**: SVG `animate-spin`, 3 sizes (sm/md/lg)

---

## Copywriting Contract

| Element | Arabic | English |
|---------|--------|---------|
| Primary CTA (login) | دخول | Sign In |
| App name | لايف سبورت | Life Sport |
| Tagline | مركز العلاج الطبيعي | Physical Therapy Center |
| Login error | رقم الهاتف أو كلمة المرور غير صحيحة | Invalid phone number or password |
| Account locked | تم قفل الحساب. حاول مرة أخرى بعد 15 دقيقة. | Account locked. Try again in 15 minutes. |
| Loading state | جاري التحميل... | Loading... |
| Language toggle label | English (when AR active) / العربية (when EN active) | — |

---

## RTL Contract

| Rule | Enforcement |
|------|-------------|
| No physical directions | grep -r "ml-\|mr-\|pl-\|pr-" must return 0 results in components |
| Logical properties only | Use ms-/me-/ps-/pe- or symmetric (px-/py-/p-) |
| `dir` attribute | Set on `<html>` element, toggled by i18n `languageChanged` event |
| Language toggle position | `end-4` (not `right-4`) |
| Phone input | Always `dir="ltr"` regardless of page direction |
| Flex direction | Use `gap-` for spacing, not directional margins |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| No registries | Custom atoms only | not required |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS — bilingual copy specified for all UI elements
- [x] Dimension 2 Visuals: PASS — component specs with exact Tailwind classes
- [x] Dimension 3 Color: PASS — 60/30/10 rule, accent usage explicitly scoped
- [x] Dimension 4 Typography: PASS — Cairo/Inter font stack, size/weight/line-height defined
- [x] Dimension 5 Spacing: PASS — 4px grid, Tailwind tokens mapped
- [x] Dimension 6 Registry Safety: PASS — no third-party registries

**Approval:** approved 2026-04-28
