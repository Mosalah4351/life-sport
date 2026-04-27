# Phase 02: Bilingual Infrastructure - Context

**Gathered:** 2026-04-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 2 bootstraps the entire React + Vite frontend and establishes the bilingual (Arabic RTL / English LTR) infrastructure that ALL subsequent frontend phases depend on. No UI component should be created before this foundation exists — retrofitting RTL costs 3-5x more.

Deliverables:
1. Vite + React 18 project initialized in `client/` with Tailwind CSS 3
2. i18n setup with react-i18next (Arabic default, English secondary)
3. RTL/LTR auto-toggling via HTML `dir` attribute
4. Responsive layout shell (sidebar + content area, usable at 375px)
5. Reusable atom components (Button, Input, LanguageToggle) using logical CSS properties
6. Accessibility baseline (4.5:1 contrast, keyboard navigation)
7. Redux Toolkit store with auth slice skeleton
8. Axios instance with JWT interceptor
9. React Router DOM v6 routing skeleton with role-based guards

</domain>

<decisions>
## Implementation Decisions

### i18n Architecture
- Use react-i18next + i18next@26 with JSON translation files
- Namespace structure: common, auth, dashboard, patient (split by feature)
- Arabic is DEFAULT language (majority of clinic users)
- Store language preference in localStorage
- Translation files at `client/src/i18n/locales/{ar,en}.json`

### RTL Handling
- Toggle `dir="rtl"` / `dir="ltr"` on `<html>` element on language change
- Tailwind CSS 3 `rtl:` variant for directional overrides
- Use logical CSS properties (ms-/me-/ps-/pe-) instead of physical (ml-/mr-/pl-/pr-) everywhere
- I18N-04 is mandatory: NO physical margin/padding properties

### Layout
- Admin layout: collapsible sidebar + top bar + main content
- Responsive: sidebar collapses to hamburger menu at <768px
- Minimum supported width: 375px (RESP-01)
- Font: Inter from Google Fonts (supports Arabic glyphs)

### Accessibility
- A11Y-01: 4.5:1 contrast ratio minimum on all text
- All interactive elements focusable via Tab key
- Buttons and inputs have aria-labels
- Focus-visible rings on all interactive elements

### Tech Stack (from STACK.md)
- React 18.3.x (NOT 19)
- Vite 5.4.x (NOT 8)
- Tailwind CSS 3.4.x (NOT 4)
- React Router DOM 6.28.x (NOT 7)
- @reduxjs/toolkit 2.x
- react-i18next 17.x + i18next 26.x
- Axios 1.15.x

### Agent's Discretion
- Color palette and design tokens
- Specific animation choices
- Component file organization within atoms/molecules structure
- Tailwind config customization details

</decisions>

<canonical_refs>
## Canonical References

### Project Structure
- `FOLDER_STRUCTURE.md` — Planned directory layout for client/
- `TECH_STACK.md` — Version constraints and compatibility matrix

### Requirements
- `.planning/REQUIREMENTS.md` — I18N-01..04, RESP-01, A11Y-01

### Phase 1 Output
- `server/src/app.js` — Backend CORS config (FRONTEND_URL must match)
- `server/src/utils/jwt.js` — JWT token format for Axios interceptor

</canonical_refs>

<specifics>
## Specific Ideas

- Language toggle component should be a simple AR/EN button in the top bar
- Arabic font should be Noto Sans Arabic or Cairo (Google Fonts)
- Dark mode NOT in scope for Phase 2 (can add later)
- Login page is the first visible page — must look polished in both AR and EN

</specifics>

<deferred>
## Deferred Ideas

- Dark mode toggle
- Full page translations for clinical content (Phase 5+)
- RTL animations and transitions (can enhance later)

</deferred>

---

*Phase: 02-bilingual-infrastructure*
*Context gathered: 2026-04-27 via plan-phase*
