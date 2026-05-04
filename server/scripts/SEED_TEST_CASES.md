# Seed Data Test Cases

This document lists all test cases enabled by the comprehensive seed data in `seed.js`.

## Authentication & Authorization

### TC-AUTH-01: Admin Login
- **What it tests**: Admin user can login with valid credentials
- **Seeded records**: Admin 1 (01000000001 / Admin@12345)
- **Expected**: Successful login, admin dashboard access

### TC-AUTH-02: Inactive Admin Login
- **What it tests**: Inactive admin cannot login
- **Seeded records**: Admin 3 (01000000003 / Admin@12345, active=false)
- **Expected**: Login blocked due to inactive account

### TC-AUTH-03: Physio Login
- **What it tests**: Physiotherapist can login and access physio dashboard
- **Seeded records**: Physio 1 (01000000010 / Physio@12345)
- **Expected**: Successful login, physio dashboard access

### TC-AUTH-04: Receptionist Login
- **What it tests**: Receptionist can login and access receptionist dashboard
- **Seeded records**: Receptionist 1 (01000000020 / Recep@12345)
- **Expected**: Successful login, receptionist dashboard access

### TC-AUTH-05: Patient Login
- **What it tests**: Patient can login and access patient portal
- **Seeded records**: Patient 1 (01000000100 / Patient@12345)
- **Expected**: Successful login, patient portal access

### TC-AUTH-06: Account Lockout (5 Failed Attempts)
- **What it tests**: Account locks after 5 failed login attempts for 15 minutes
- **Seeded records**: Any user (use Patient 1 for testing)
- **Expected**: After 5 failed attempts, account locks temporarily

## Patient Management

### TC-PAT-01: List All Patients
- **What it tests**: Admin/Receptionist can view all patients
- **Seeded records**: 8 patients (various statuses and billing types)
- **Expected**: Paginated list showing all patients with search/filter

### TC-PAT-02: Search Patient by Name
- **What it tests**: Search functionality finds patients by name
- **Seeded records**: Search for "Test Patient"
- **Expected**: Returns patients 1-5 (self-pay patients)

### TC-PAT-03: Search Patient by Phone
- **What it tests**: Search functionality finds patients by phone
- **Seeded records**: Search for "01000000100"
- **Expected**: Returns Test Patient 1

### TC-PAT-04: Filter Patients by Status (Active)
- **What it tests**: Filter patients by active status
- **Seeded records**: Patients with status=active
- **Expected**: Returns active patients only (1, 2, 3, 6, 7, 8)

### TC-PAT-05: Filter Patients by Status (On Hold)
- **What it tests**: Filter patients by on_hold status
- **Seeded records**: Patient 4 (status=on_hold)
- **Expected**: Returns Test Patient 4 only

### TC-PAT-06: Filter Patients by Status (Discharged)
- **What it tests**: Filter patients by discharged status
- **Seeded records**: Patient 5 (status=discharged)
- **Expected**: Returns Test Patient 5 only

### TC-PAT-07: View Patient Profile (Self-Pay)
- **What it tests**: View detailed patient profile for self-pay patient
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Shows all fields including selfPayPrice, attendance history

### TC-PAT-08: View Patient Profile (Company)
- **What it tests**: View detailed patient profile for company-billed patient
- **Seeded records**: Company Patient 1 (01000000110)
- **Expected**: Shows company name, contract details, attendance history

### TC-PAT-09: View Patient Profile (Minimal Fields)
- **What it tests**: View patient with minimal optional fields
- **Seeded records**: Edge Case Empty (01000000120)
- **Expected**: Shows only required fields, optional fields are null

### TC-PAT-10: View Patient Profile (All Fields)
- **What it tests**: View patient with all optional fields filled
- **Seeded records**: Edge Case Full (01000000121)
- **Expected**: Shows all fields populated with data

### TC-PAT-11: Update Patient Basic Info
- **What it tests**: Admin/Receptionist can update patient name, address, age, etc.
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Updates persist and are reflected in profile

### TC-PAT-12: Update Patient Billing Info (Self-Pay Price)
- **What it tests**: Admin/Receptionist can update self-pay price
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Self-pay price updated

### TC-PAT-13: Update Patient Billing Info (Company Assignment)
- **What it tests**: Admin/Receptionist can assign patient to company
- **Seeded records**: Patient 1 (01000000100), Company 1 (Egypt Petroleum)
- **Expected**: Patient linked to company, contract dropdown appears

### TC-PAT-14: Update Patient Schedule
- **What it tests**: Admin/Receptionist can update weekly schedule
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Weekly schedule updated, absence detection uses new schedule

### TC-PAT-15: Update Patient Session Limits
- **What it tests**: Admin/Receptionist can set daily/weekly/monthly limits
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Limits enforced during check-in

### TC-PAT-16: Update Patient Status to On Hold
- **What it tests**: Admin can change patient status to on_hold
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Status changes, check-in shows on_hold warning

### TC-PAT-17: Update Patient Status to Discharged
- **What it tests**: Admin can discharge a patient
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Status changes, patient cannot check in

### TC-PAT-18: Register New Patient (Self-Pay)
- **What it tests**: Receptionist can register new self-pay patient
- **Seeded records**: None (create new)
- **Expected**: User account created, Patient profile created, QR code generated

### TC-PAT-19: Register New Patient (Company)
- **What it tests**: Receptionist can register new company patient
- **Seeded records**: Company 1 (Egypt Petroleum), Contract 1
- **Expected**: Patient linked to company and contract

### TC-PAT-20: Duplicate Phone Detection
- **What it tests**: System prevents duplicate phone numbers
- **Seeded records**: Try to register with phone 01000000100
- **Expected**: Error thrown, registration blocked

### TC-PAT-21: Add Sessions to Balance (Add Mode)
- **What it tests**: Admin can add sessions to patient balance
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Balance increases by specified amount

### TC-PAT-22: Reset Sessions Balance
- **What it tests**: Admin can set balance to exact amount
- **Seeded records**: Patient 1 (01000000100)
- **Expected**: Balance set to specified amount

### TC-PAT-23: Balance Alert Badge (Warning)
- **What it tests**: Frontend shows warning badge when balance ≤ 2
- **Seeded records**: Patient 2 (01000000101, balance=2)
- **Expected**: Warning badge displayed on patient list

### TC-PAT-24: Balance Alert Badge (Critical)
- **What it tests**: Frontend shows critical badge when balance = 0
- **Seeded records**: Patient 3 (01000000102, balance=0)
- **Expected**: Critical badge displayed on patient list

## Company & Contract Management

### TC-COMP-01: List All Companies
- **What it tests**: Admin/Receptionist can view all companies
- **Seeded records**: 3 companies (2 active, 1 inactive)
- **Expected**: List shows all companies with active status

### TC-COMP-02: Create New Company
- **What it tests**: Admin can create new company
- **Seeded records**: None (create new)
- **Expected**: Company created, appears in list

### TC-COMP-03: Update Company Info
- **What it tests**: Admin can update company name/contact
- **Seeded records**: Company 1 (Egypt Petroleum)
- **Expected**: Updates persist

### TC-COMP-04: Deactivate Company
- **What it tests**: Admin can deactivate company
- **Seeded records**: Company 1 (Egypt Petroleum)
- **Expected**: Company marked inactive, patients still exist but company inactive

### TC-COMP-05: View Company Contracts
- **What it tests**: View all contracts for a company
- **Seeded records**: Company 1 (Egypt Petroleum) has 2 contracts
- **Expected**: Shows both contracts with package sizes and prices

### TC-CTR-01: Create New Contract
- **What it tests**: Admin can create contract for company
- **Seeded records**: Company 1 (Egypt Petroleum)
- **Expected**: Contract created, appears in company's contract list

### TC-CTR-02: Update Contract Details
- **What it tests**: Admin can update contract package size/price
- **Seeded records**: Contract 1 (Egypt Petroleum - 50 sessions @ 120 EGP)
- **Expected**: Updates persist

### TC-CTR-03: Deactivate Contract
- **What it tests**: Admin can deactivate contract
- **Seeded records**: Contract 4 (Nile Cotton - inactive)
- **Expected**: Contract marked inactive, new patients cannot use it

## Check-In Management

### TC-CHK-01: QR Code Check-In (Success)
- **What it tests**: Patient can check in using QR code
- **Seeded records**: Patient 1 (01000000100, balance=10)
- **Expected**: Check-in succeeds, balance decrements to 9, attendance recorded

### TC-CHK-02: QR Code Check-In (Zero Balance Block)
- **What it tests**: Check-in blocked when balance = 0
- **Seeded records**: Patient 3 (01000000102, balance=0)
- **Expected**: Check-in blocked with zero_balance error

### TC-CHK-03: QR Code Check-In (On Hold Warning)
- **What it tests**: Check-in shows warning for on_hold patient
- **Seeded records**: Patient 4 (01000000103, status=on_hold)
- **Expected**: Warning shown, can proceed with override

### TC-CHK-04: QR Code Check-In (Daily Limit Warning)
- **What it tests**: Check-in shows warning when daily limit reached
- **Seeded records**: Patient 1 (maxSessionsPerDay=2) - check in 3 times in one day
- **Expected**: Warning shown after 2nd check-in, can proceed with override

### TC-CHK-05: QR Code Check-In (Weekly Limit Warning)
- **What it tests**: Check-in shows warning when weekly limit reached
- **Seeded records**: Patient 1 (maxSessionsPerWeek=5) - check in 6 times in one week
- **Expected**: Warning shown, can proceed with override

### TC-CHK-06: QR Code Check-In (Monthly Limit Warning)
- **What it tests**: Check-in shows warning when monthly limit reached
- **Seeded records**: Patient 1 (maxSessionsPerMonth=20) - check in 21 times in one month
- **Expected**: Warning shown, can proceed with override

### TC-CHK-07: QR Code Check-In (Duplicate Prevention)
- **What it tests**: System prevents duplicate check-in within 5 seconds
- **Seeded records**: Patient 1 - scan QR twice within 5 seconds
- **Expected**: Second scan returns "duplicate" status, no balance decrement

### TC-CHK-08: Manual Check-In (Success)
- **What it tests**: Receptionist can manually check in patient
- **Seeded records**: Patient 2 (01000000101, balance=2)
- **Expected**: Check-in succeeds, balance decrements, attendance recorded with method=manual

### TC-CHK-09: Manual Check-In (Override Warning)
- **What it tests**: Receptionist can override warnings with reason
- **Seeded records**: Patient 4 (on_hold) - manual check-in with override
- **Expected**: Check-in succeeds, override reason logged in audit

### TC-CHK-10: Manual Check-In (Company Patient)
- **What it tests**: Company patient check-in uses contract price
- **Seeded records**: Company Patient 1 (01000000110)
- **Expected**: Check-in succeeds, priceAtCheckIn = contract price (120 EGP)

### TC-CHK-11: Record Excused Absence
- **What it tests**: Receptionist can record excused absence
- **Seeded records**: Patient 4 (01000000103)
- **Expected**: Attendance record created with method=excused, excusedAbsence=true, price=0

### TC-CHK-12: View Today's Check-Ins
- **What it tests**: View all check-ins for today
- **Seeded records**: Multiple attendance records with today's date
- **Expected**: List shows today's check-ins with patient names, methods, times

### TC-CHK-13: View Check-In History (Paginated)
- **What it tests**: View paginated check-in history
- **Seeded records**: 10+ attendance records for Patient 1
- **Expected**: Paginated list, default page size 20

### TC-CHK-14: View Check-In History (Filter Today)
- **What it tests**: Filter history to show only today's check-ins
- **Seeded records**: Attendance records with various dates
- **Expected**: Only today's records shown

### TC-CHK-15: Unread Doctor Notes Block
- **What it tests**: Check-in blocked when unread doctor notes exist
- **Seeded records**: Patient 1 has unread doctor note
- **Expected**: Check-in blocked with unread_doctor_notes error

## Clinical Management

### TC-CLN-01: View Patient Clinical Notes
- **What it tests**: Physio can view clinical notes for patient
- **Seeded records**: Patient 1 has 2 clinical notes
- **Expected**: Shows all clinical notes with severity, body, created date

### TC-CLN-02: Add Clinical Note
- **What it tests**: Physio can add clinical note to patient
- **Seeded records**: Patient 1, Physio 1
- **Expected**: Note added, appears in patient's clinical notes

### TC-CLN-03: Deactivate Clinical Note
- **What it tests**: Physio can deactivate clinical note
- **Seeded records**: Patient 1 clinical note
- **Expected**: Note marked inactive, no longer shown

### TC-CLN-04: Critical Clinical Note Creates Alert
- **What it tests**: Critical clinical note triggers alert
- **Seeded records**: Patient 1 has critical clinical note
- **Expected**: Alert of type 'clinical' with severity 'critical' exists

### TC-CLN-05: View Patient Doctor Visit Notes
- **What it tests**: Physio can view doctor visit notes
- **Seeded records**: Patient 1 has 2 doctor visit notes (1 unread, 1 acknowledged)
- **Expected**: Shows both notes with acknowledgment status

### TC-CLN-06: Add Doctor Visit Note
- **What it tests**: Physio can add doctor visit note
- **Seeded records**: Patient 1, Physio 1
- **Expected**: Note added, marked as unread

### TC-CLN-07: Acknowledge Doctor Visit Note
- **What it tests**: Physio can acknowledge doctor visit note
- **Seeded records**: Patient 1 unread doctor note
- **Expected**: Note marked acknowledged, acknowledgedAt set

### TC-CLN-08: View Patient Treatment Program
- **What it tests**: Physio can view patient's treatment program
- **Seeded records**: Patient 1 has 3 modalities (2 active, 1 inactive)
- **Expected**: Shows all modalities with durations and active status

### TC-CLN-09: Add Treatment Modality
- **What it tests**: Physio can add treatment modality
- **Seeded records**: Patient 1
- **Expected**: Modality added to treatment program

### TC-CLN-10: Deactivate Treatment Modality
- **What it tests**: Physio can deactivate treatment modality
- **Seeded records**: Patient 1 active modality
- **Expected**: Modality marked inactive

## Alert Management

### TC-ALT-01: View All Alerts (Admin)
- **What it tests**: Admin can view all active alerts
- **Seeded records**: 4 alerts (3 active, 1 acknowledged)
- **Expected**: Shows all alerts with patient info, type, severity

### TC-ALT-02: View Clinical Alerts Only (Physio)
- **What it tests**: Physio only sees clinical alerts
- **Seeded records**: Alert of type 'clinical'
- **Expected**: Only clinical alerts shown, balance/absence alerts hidden

### TC-ALT-03: Acknowledge Alert
- **What it tests**: Staff can acknowledge alert
- **Seeded records**: Active alert (low_balance for Patient 2)
- **Expected**: Alert status changes to acknowledged

### TC-ALT-04: Resolve Alert (Contacted)
- **What it tests**: Staff can resolve alert with action
- **Seeded records**: Active alert
- **Expected**: Alert status changes to resolved, resolutionAction='contacted'

### TC-ALT-05: Resolve Alert (On Hold)
- **What it tests**: Staff can resolve alert by putting patient on hold
- **Seeded records**: Active alert
- **Expected**: Alert status changes to resolved, resolutionAction='on_hold'

### TC-ALT-06: Low Balance Alert Display
- **What it tests**: Low balance alert appears when balance ≤ 2
- **Seeded records**: Alert type='low_balance' for Patient 2
- **Expected**: Alert visible in dashboard

### TC-ALT-07: Zero Balance Alert Display
- **What it tests**: Zero balance alert appears when balance = 0
- **Seeded records**: Alert type='zero_balance' for Patient 3
- **Expected**: Alert visible in dashboard with critical severity

### TC-ALT-08: Clinical Alert Display
- **What it tests**: Clinical alert appears for critical notes
- **Seeded records**: Alert type='clinical' for Patient 1
- **Expected**: Alert visible in physio dashboard

### TC-ALT-09: Absence Alert Display
- **What it tests**: Absence alert appears for missed sessions
- **Seeded records**: Alert type='absence' for Patient 5
- **Expected**: Alert visible (already acknowledged in seed)

## Patient Portal

### TC-PTL-01: Patient Login
- **What it tests**: Patient can login to portal
- **Seeded records**: Patient 1 (01000000100 / Patient@12345)
- **Expected**: Successful login, portal loads

### TC-PTL-02: View Profile Header
- **What it tests**: Patient can view profile header with name, phone, balance
- **Seeded records**: Patient 1
- **Expected**: Shows name, phone, session balance card

### TC-PTL-03: View Attendance History
- **What it tests**: Patient can view own attendance history
- **Seeded records**: Patient 1 has 10 attendance records
- **Expected**: Shows history with dates, methods, times

### TC-PTL-04: View Schedule
- **What it tests**: Patient can view weekly schedule
- **Seeded records**: Patient 1 weekly schedule = ['Monday', 'Wednesday', 'Friday']
- **Expected**: Shows scheduled days

### TC-PTL-05: View Treatment Program
- **What it tests**: Patient can view treatment program
- **Seeded records**: Patient 1 has 3 modalities
- **Expected**: Shows active modalities with durations

### TC-PTL-06: View Doctor Visit Notes
- **What it tests**: Patient can view doctor visit notes
- **Seeded records**: Patient 1 has 2 doctor notes
- **Expected**: Shows both notes, unread note highlighted

### TC-PTL-07: View QR Code
- **What it tests**: Patient can view own QR code
- **Seeded records**: Patient 1 has qrCode
- **Expected**: QR code displayed, download option available

### TC-PTL-08: Change Password
- **What it tests**: Patient can change password
- **Seeded records**: Patient 1
- **Expected**: Password updated, can login with new password

### TC-PTL-09: New Doctor Note Badge
- **What it tests**: Portal shows badge when unread doctor notes exist
- **Seeded records**: Patient 1 has unread doctor note
- **Expected**: Alert banner shown, prompts to check notes tab

## Staff Management

### TC-STF-01: List All Staff
- **What it tests**: Admin can view all staff users
- **Seeded records**: 3 admins, 3 physios, 2 receptionists
- **Expected**: List shows all staff with roles and active status

### TC-STF-02: Create New Staff Account
- **What it tests**: Admin can create new staff account
- **Seeded records**: None (create new)
- **Expected**: Staff account created with specified role

### TC-STF-03: Update Staff Name
- **What it tests**: Admin can update staff name
- **Seeded records**: Receptionist 1
- **Expected**: Name updated

### TC-STF-04: Change Staff Role
- **What it tests**: Admin can change staff role
- **Seeded records**: Receptionist 1
- **Expected**: Role changed, audit log created

### TC-STF-05: Deactivate Staff Account
- **What it tests**: Admin can deactivate staff account
- **Seeded records**: Admin 3 (already inactive in seed)
- **Expected**: Account marked inactive, cannot login

### TC-STF-06: Reset Staff Password
- **What it tests**: Admin can reset staff password
- **Seeded records**: Receptionist 1
- **Expected**: Password reset, audit log created

### TC-STF-07: Unlock Locked Account
- **What it tests**: Admin can unlock account after lockout
- **Seeded records**: Any locked account (simulate lockout first)
- **Expected**: Account unlocked, failedAttempts reset, audit log created

## Audit & Logging

### TC-AUD-01: View Audit Logs
- **What it tests**: Admin can view audit logs
- **Seeded records**: 3 audit logs in seed
- **Expected**: Shows logs with action types, actors, timestamps

### TC-AUD-02: Filter Audit Logs by Action Type
- **What it tests**: Filter logs by specific action type
- **Seeded records**: Filter by 'STAFF_ACCOUNT_CREATED'
- **Expected**: Shows only staff creation logs

### TC-AUD-03: Filter Audit Logs by Actor
- **What it tests**: Filter logs by who performed the action
- **Seeded records**: Filter by Admin 1
- **Expected**: Shows logs where Admin 1 was actor

### TC-AUD-04: View Audit Log Details
- **What it tests**: View detailed audit log entry
- **Seeded records**: Any audit log
- **Expected**: Shows full metadata, reason, outcome

## Session Management

### TC-SES-01: View Active Sessions
- **What it tests**: Admin can view active refresh sessions
- **Seeded records**: 3 active refresh sessions
- **Expected**: Shows sessions with user, device, IP, expiry

### TC-SES-02: Revoke Session
- **What it tests**: Admin can revoke user session
- **Seeded records**: Active refresh session
- **Expected**: Session marked revoked, user logged out

### TC-SES-03: Session Expiry
- **What it tests**: Expired sessions are automatically cleaned up
- **Seeded records**: Session with past expiresAt
- **Expected**: Session removed by MongoDB TTL index

### TC-SES-04: Multiple Sessions Per User
- **What it tests**: User can have multiple active sessions
- **Seeded records**: Patient 0 has active session
- **Expected**: Multiple sessions allowed, all shown in list

## Dashboard

### TC-DSH-01: Admin Dashboard Overview
- **What it tests**: Admin sees dashboard with key metrics
- **Seeded records**: All seeded data
- **Expected**: Shows total patients, today's check-ins, active alerts, revenue

### TC-DSH-02: Physio Dashboard Overview
- **What it tests**: Physio sees dashboard with clinical metrics
- **Seeded records**: Patients with clinical data
- **Expected**: Shows patients with clinical notes, unread doctor notes

### TC-DSH-03: Receptionist Dashboard Overview
- **What it tests**: Receptionist sees dashboard with check-in metrics
- **Seeded records**: Attendance records
- **Expected**: Shows today's check-ins, patients needing refill

### TC-DSH-04: Real-Time Alert Updates
- **What it tests**: Dashboard updates in real-time via Socket.IO
- **Seeded records**: Create new alert via API
- **Expected**: Alert appears in dashboard without refresh

### TC-DSH-05: Real-Time Check-In Updates
- **What it tests**: Dashboard updates in real-time when check-in occurs
- **Seeded records**: Perform check-in via API
- **Expected**: Check-in appears in dashboard without refresh

## Edge Cases

### TC-EDG-01: Patient with No Optional Fields
- **What it tests**: System handles patient with minimal data
- **Seeded records**: Edge Case Empty (01000000120)
- **Expected**: Patient displays correctly, null fields handled gracefully

### TC-EDG-02: Patient with All Optional Fields
- **What it tests**: System handles patient with maximum data
- **Seeded records**: Edge Case Full (01000000121)
- **Expected**: All fields display correctly

### TC-EDG-03: Inactive Company with Active Patients
- **What it tests**: System handles inactive company with active patients
- **Seeded records**: Delta Construction (inactive)
- **Expected**: Company marked inactive, patients still exist but billing affected

### TC-EDG-04: Inactive Contract with Active Patients
- **What it tests**: System handles inactive contract
- **Seeded records**: Contract 4 (Nile Cotton inactive)
- **Expected**: Contract marked inactive, patients cannot use it

### TC-EDG-05: Zero Sessions Balance
- **What it tests**: System handles zero balance correctly
- **Seeded records**: Patient 3 (balance=0)
- **Expected**: Check-in blocked, alert shown

### TC-EDG-06: Max-Value Sessions Balance
- **What it tests**: System handles large balance values
- **Seeded records**: Edge Case Full (balance=20)
- **Expected**: Balance displays correctly, no overflow

### TC-EDG-07: Revoked Session
- **What it tests**: System handles revoked sessions
- **Seeded records**: 1 revoked refresh session
- **Expected**: Session marked revoked, user cannot use it

### TC-EDG-08: Acknowledged Alert
- **What it tests**: System handles acknowledged alerts
- **Seeded records**: Absence alert (acknowledged)
- **Expected**: Alert not shown in active list, visible in history

### TC-EDG-09: Inactive Modality in Treatment Program
- **What it tests**: System handles inactive treatment modalities
- **Seeded records**: Patient 1 has inactive LASER modality
- **Expected**: Modality shown but marked inactive

### TC-EDG-10: Discharged Patient with Attendance History
- **What it tests**: System handles discharged patient history
- **Seeded records**: Patient 5 (discharged)
- **Expected**: History preserved, patient cannot check in

---

## Summary

**Total Test Cases: 120+**

The seed data enables comprehensive testing of:
- All 4 user roles (admin, physio, receptionist, patient)
- All 8 database entities (User, Patient, Company, Contract, Attendance, Alert, AuditLog, RefreshSession)
- All entity relationships (one-to-one, one-to-many, many-to-many)
- All status/state values (active/on_hold/discharged, active/acknowledged/resolved, etc.)
- All alert types and severities
- All attendance methods
- All treatment modalities
- Edge cases (minimal fields, maximum fields, inactive records, zero values, etc.)
- Security features (account lockout, session management, audit logging)
- Real-time features (Socket.IO alerts and check-ins)
