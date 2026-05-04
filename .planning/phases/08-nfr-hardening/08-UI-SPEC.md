# Phase 8 UI Specification: NFR Hardening & Polish

## Goal
Ensure the UI remains performant, responsive, and visually consistent under high load (5,000+ records) and during network instability.

## Design Principles
- **Efficiency**: Minimize DOM nodes and re-renders in the Admin Dashboard.
- **Resilience**: Clear visual feedback when the system is "Offline" or "Syncing".
- **Clarity**: Standardize loading states (skeletons) for all dashboard cards.

## Screens & Components

### 1. Dashboard (Optimization)
- **KPI Cards**: Use `React.memo` to ensure cards only re-render if their specific metric changes.
- **Activity Feed**: Limit the initial feed render to the last 20 items, with a "Load More" button or virtualized scroll for history.
- **Refill Queue**: Implement a virtualized list if the queue exceeds 50 patients to maintain 60fps scrolling.

### 2. Global Polish
- **Offline Indicator**: Add a subtle "Offline" status badge in the Navbar when `navigator.onLine` is false.
- **Skeleton States**: Implement standard Tailwind-based skeleton loaders for:
    - Dashboard KPI numbers.
    - Patient Portal balance.
    - Attendance history list.

### 3. Verification Criteria
- **Lighthouse Performance Score**: ≥ 80 on Desktop and Mobile.
- **Cumulative Layout Shift (CLS)**: ≤ 0.1 during language toggle.
- **Interaction to Next Paint (INP)**: ≤ 200ms during real-time updates.
