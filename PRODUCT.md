# Product

## Register

product

## Users

Physical therapy clinic staff in Egypt: admin/receptionists managing patient intake and billing, physiotherapists documenting clinical notes and tracking sessions, and patients viewing their own records. All users interact via phone-based auth (Egyptian format). Bilingual Arabic (RTL, default) and English.

## Product Purpose

Replace paper-based patient tracking cards with a centralized MERN-stack platform. Every check-in decrements the session balance accurately and surfaces critical clinical information to the physiotherapist. The system covers patient registration with QR codes, attendance check-in, company billing contracts, session limits, clinical notes, doctor visit tracking, absence detection with SMS, treatment programs, an admin dashboard, and a read-only patient portal.

## Brand Personality

Clinical, trustworthy, efficient. Medical precision meets operational confidence. No decorative excess. The interface should feel like a well-run clinic: organized, competent, calm under load.

## Anti-references

- Generic SaaS dashboards with gradient cards and fake metrics
- Healthcare apps that look like consumer wellness (pastel gradients, rounded-everything, lifestyle imagery)
- Dark-mode-by-default developer tools aesthetic (neon accents on black)
- Template-style landing pages with identical icon-card grids and stock people photos
- Cyan/teal neon on dark backgrounds (AI training-data reflex for healthcare)

## Design Principles

1. **Earned familiarity.** Users should recognize patterns from tools they already know (Linear, Figma, Notion). Don't reinvent standard affordances.
2. **Show, don't装饰.** Clinical data speaks for itself. No decorative gradients, no glassmorphism, no side-stripe borders. Let content carry weight.
3. **RTL-first thinking.** Arabic is the default language. Layout must feel natural in both directions, not bolted on.
4. **Density with clarity.** Clinic staff need information density (tables, lists, status indicators). Compress without obscuring.
5. **State over style.** Every visual element communicates system state. Loading, error, success, empty: these are features, not afterthoughts.

## Accessibility & Inclusion

- WCAG 2.1 AA minimum (4.5:1 contrast for normal text, 3:1 for large text)
- Phone-based input with proper `inputMode="numeric"` and `dir="ltr"`
- RTL layout as default, not an override
- Reduced motion support via `prefers-reduced-motion`
