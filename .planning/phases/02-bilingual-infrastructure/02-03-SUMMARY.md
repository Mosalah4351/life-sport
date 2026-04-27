# Plan 02-03 Summary: Atom Components, Redux Store, Axios & Login Page

**Status:** Complete
**Completed:** 2026-04-28

## What Was Built

### Atom Components (RTL-safe — zero physical direction classes)
- `Button.jsx` — 4 variants (primary/secondary/danger/ghost), 3 sizes, loading spinner, `forwardRef`
- `Input.jsx` — label, error state with `role="alert"`, `aria-invalid`, `aria-describedby` (A11Y-01)
- `Spinner.jsx` — 3 sizes, `role="status"`, `aria-label="Loading"`
- `Badge.jsx` — 5 severity variants: info/warning/critical/success/neutral
- `Modal.jsx` — native `<dialog>`, backdrop `bg-black/50`, keyboard-accessible close button

### Redux Toolkit Store
- `store/slices/authSlice.js` — loginStart/Success/Failure, logout, clearError; localStorage persistence
- `store/index.js` — configureStore with auth reducer
- `main.jsx` updated — `<Provider store={store}>` wraps App

### Axios Instance
- `services/api.js` — JWT request interceptor (Authorization: Bearer), 401 refresh with retry-once guard, dispatches logout on refresh failure, `withCredentials: true`

### useAuth Hook
- `hooks/useAuth.js` — login(), logout(), error/loading selectors from Redux; error message normalisation

### Login Page (I18N-02, RESP-01, A11Y-01)
- `pages/auth/LoginPage.jsx` — bilingual (all text via `t()`), centered clean card on white
- Phone input: forced `dir="ltr"` (numbers always LTR)
- Language toggle: `absolute top-4 end-4` (logical, RTL-safe — not `right-4`)
- Role-based redirect after login (admin→/, physio→/physio, patient→/portal)
- Error handling maps API messages to translated i18n keys

### App Routing
- `App.jsx` — BrowserRouter, ProtectedRoute (redirects to /login if unauthenticated)
- Top-bar layout placeholder (replaced in Phase 3+)

## Files Created/Modified

- `client/src/components/atoms/Button.jsx`
- `client/src/components/atoms/Input.jsx`
- `client/src/components/atoms/Spinner.jsx`
- `client/src/components/atoms/Badge.jsx`
- `client/src/components/atoms/Modal.jsx`
- `client/src/store/index.js`
- `client/src/store/slices/authSlice.js`
- `client/src/services/api.js`
- `client/src/hooks/useAuth.js`
- `client/src/pages/auth/LoginPage.jsx`
- `client/src/App.jsx` (updated)
- `client/src/main.jsx` (updated)

## RTL Safety Verification
- grep for `ml-|mr-|pl-|pr-` in all atoms/pages/hooks: **0 matches** ✓ (I18N-04)

## Build Verification
- `npx vite build --mode development`: **138 modules, exit 0** ✓

## Acceptance Criteria

- [x] All atoms use logical/symmetric CSS — no physical direction classes (I18N-04)
- [x] Login page all text via `t()` — no hardcoded strings (I18N-02)
- [x] Language toggle at `end-4` not `right-4` (I18N-04)
- [x] Phone input has `dir="ltr"` override
- [x] Login page works at 375px width (RESP-01)
- [x] All interactive elements keyboard-navigable with focus-visible rings (A11Y-01)
- [x] Redux store exports `store` with auth reducer
- [x] Axios request interceptor attaches Bearer token
- [x] Axios 401 handler retries once then dispatches logout
- [x] BrowserRouter with ProtectedRoute guard in App.jsx
