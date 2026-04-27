---
phase: "03"
title: "Patient & Company Data"
status: "passed"
test_count: 5
passed_count: 5
---

# Phase 3 UAT: Patient & Company Data

## Test Scenarios

### [x] 1. Company & Contract Management
- **Action**: Go to Companies page (`/companies`).
- **Action**: Click "Add Company" and submit a new company.
- **Action**: Expand the company accordion and click "Add Contract". Submit a package size (e.g., 10) and price (e.g., 500).
- **Expected**: Company appears in the list. Expanding it shows the contract with "Active" status.

### [x] 2. Patient Registration & Cascading Dropdown
- **Action**: Go to Patients page (`/patients`), click "Register Patient".
- **Action**: Fill out name and phone number (E.164 Egyptian format: 010...). Fill out password.
- **Action**: Select the Company you just created.
- **Expected**: The "Contract" dropdown appears and populates with the contract you just made.
- **Action**: Submit the form.
- **Expected**: Successful redirect to the Patient Profile page.

### [x] 3. Patient Duplicate Phone Warning
- **Action**: Go back to Register Patient page (`/patients/new`).
- **Action**: Try registering another patient using the exact same phone number.
- **Expected**: A yellow warning box appears: "Phone number already exists. Continue anyway?"
- **Action**: Click "Cancel".

### [x] 4. Patient Profile & Balance Updates
- **Action**: Go to the Patient Profile for the patient you created.
- **Expected**: Balance shows 0 with a "No Balance" (Critical) badge.
- **Action**: Click "Add Sessions". Enter "5", select "Add on top", and confirm.
- **Expected**: Balance updates to 5 and the badge disappears.
- **Action**: Click "Print" under the QR code.
- **Expected**: Browser print dialog opens. The preview should *only* show the QR code and patient name (nav and sidebar are hidden).

### [x] 5. i18n Verification
- **Action**: On the Patient Profile or List page, toggle the language to English/Arabic.
- **Expected**: All text, table headers, and badges translate properly.
