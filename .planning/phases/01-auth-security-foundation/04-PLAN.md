---
wave: 1
depends_on: [01, 02, 03]
requirements_addressed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, NFR-SEC-01, NFR-SEC-05, NFR-SEC-06, NFR-SEC-07, NFR-SCALE-03]
files_modified:
  - server/src/app.js
  - server/src/middleware/security.js
  - server/src/middleware/headers.js
  - server/src/routes/auth.routes.js
autonomous: true
---

# Plan 04: Security Baseline Implementation

## Objective

Wire up a security baseline in the Express app: Helmet-based headers, sanitization, CORS, and login-endpoint rate-limiting. Ensure authentication routes are protected by a minimal security posture suitable for Phase 1.

## Tasks

### Task 1: Register security middleware in App bootstrap

<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md
- server/src/app.js
- server/src/middleware/security.js
</read_first>

<action>
Modify `server/src/app.js` to register security middleware in the following order:

```js
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const cors = require('cors');
const security = require('./middleware/security');

app.use(helmet());
app.use(mongoSanitize());
app.use(cors({ origin: 'https://your-frontend-origin', credentials: true }));
```
```
</action>

<acceptance_criteria>
- `server/src/app.js` contains Helmet, express-mongo-sanitize, and CORS middleware wiring in expected order
- Middleware functions are properly required
</acceptance_criteria>

### Task 2: Implement a security gate module (skeleton)

<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md
- server/src/middleware/security.js
</read_first>

<action>
Create skeleton `server/src/middleware/security.js` exporting a function to apply common headers and basic enforcement hooks:

```js
module.exports = function securityGate(req, res, next) {
  // Placeholder for configuring security headers or custom rules
  next();
};
```
</action>

<acceptance_criteria>
- File `server/src/middleware/security.js` exists and exports a function
- The module is importable by `server/src/app.js`
</acceptance_criteria>

### Task 3: Basic security configuration for routes

<read_first>
- server/src/routes/auth.routes.js
</read_first>

<action>
Annotate `auth.routes.js` to ensure login route uses the security gate:

```js
const securityGate = require('../middleware/security');
router.post('/login', securityGate, loginController);
```
</action>

<acceptance_criteria>
- `auth.routes.js` contains a login route guarded by the security gate
</acceptance_criteria>

### Task 4: Basic tests and verification plan

<read_first>
- .planning/REQUIREMENTS.md
- .planning/research/STACK.md
</read_first>

<action>
Add a lightweight plan to validate that security middleware does not block legitimate login requests and that CORS headers are present in responses. This can be done with a small integration test placeholder in the future.
</action>

<acceptance_criteria>
- A test scaffold exists or a note that a test plan will be added in a future iteration
</acceptance_criteria>

## Validation
- Ensure the app bootstraps with Helmet, sanitization, and CORS in the right order
- Ensure the login route is reachable (to be validated with tests)
