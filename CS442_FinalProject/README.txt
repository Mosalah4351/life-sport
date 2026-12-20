LifeSport — CS442 Software Construction Quality — Final Project Submission
==============================================================================
Team name: [TO BE COMPLETED BY TEAM — team name was not supplied in project files]
Submitted: 20 December 2026

TEAM MEMBERS AND OWNED MODULES
------------------------------
S1  Mohamed Salah  (Student ID: [TO BE COMPLETED BY TEAM — student ID])  Modules: S1-M1 Login & Account Lockout; S1-M2 Password Change & Session Security
S2  Mariam [name pending team confirmation]  (Student ID: [TO BE COMPLETED BY TEAM — student ID])  Modules: S2-M1 In-App Alerts Lifecycle; S2-M2 Manual Check-In, Limits & Overrides
S3  Lina [name pending team confirmation]  (Student ID: [TO BE COMPLETED BY TEAM — student ID])  Modules: S3-M1 Patient Registration & Validation; S3-M2 Patient Search & Status Filtering
S4  Badr [name pending team confirmation]  (Student ID: [TO BE COMPLETED BY TEAM — student ID])  Modules: S4-M1 Clinical Notes Management; S4-M2 Doctor Visit Notes & Acknowledgment Gate

URLS AND LOCAL RUN INSTRUCTIONS
-------------------------------
Deployed demo frontend : https://life-sporteg.vercel.app/login (GET verified 200 on 20 Dec 2026)
Deployed demo API base : https://life-sport-production-6d97889a.up.railway.app/api
Deployed health check  : https://life-sport-production-6d97889a.up.railway.app/health (GET verified 200 on 20 Dec 2026; GET smoke only)
Deployed verification (20 Dec 2026, read-only checks): frontend /login, /assets JS and CSS return 200;
  deployed API POST /api/auth/login returned 200 for all four documented seed accounts (admin, physio,
  receptionist, patient roles confirmed) and GET /api/patients (8) and GET /api/alerts (9) returned 200
                         NOTE: the API base mounts at /api; the health route is /health at the service root.

APPLICATION SOURCE AND SUBMISSION SCOPE
----------------------------------------
This ZIP contains the CS442 test documentation, test automation projects, execution evidence and
triage records only. It does NOT include the LifeSport application source (React client, Express API,
MongoDB data) nor the MongoDB data directory. The graders can reach the running application through
the deployed demo URLs above (verified reachable, read-only GET smoke on 20 Dec 2026).
For local execution the team must supply the separate lifesport/ repository (client, server, seeds)
and MongoDB 8.x replica set rs0; follow instructions below and 01_Documentation/3-Run-Instructions.docx.
The helper script cs442/scripts/restart-api.ps1 referenced by the instructions belongs to the team
development workspace and is NOT inside this ZIP (its environment values are listed below).

Local isolated test environment (used for all mutating tests):
  MongoDB : mongod --port 27018 --bind_ip 127.0.0.1 --replSet rs0 --dbpath cs442/runtime/mongo-data
            db lifesport_cs442; replica set required for patient transactions
  API     : node lifesport/server/index.js on http://127.0.0.1:3001 (health /health)
            env: MONGODB_URI=mongodb://127.0.0.1:27018/lifesport_cs442?replicaSet=rs0
                 MONGODB_DB_NAME=lifesport_cs442, JWT_SECRET=<>=32 chars>,
                 FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173,
                 CRON_ENABLED=false, SMS_ENABLED=false, PORT=3001
            helper: powershell -ExecutionPolicy Bypass -File cs442/scripts/restart-api.ps1
  Frontend: in lifesport/client: VITE_API_URL=/api npm run dev -- --host 127.0.0.1 --port 5173
            http://127.0.0.1:5173/login (Vite proxies /api to 127.0.0.1:3001)
  Seed    : npm --prefix server run seed (wipes collections; only when DB is empty/reset needed)

Detailed per-student and per-tool instructions: 01_Documentation/3-Run-Instructions.docx

TEST ACCOUNTS (local seed)
--------------------------
Admin          01000000001  Admin@12345
Physiotherapist 01000000002  Physio@12345
Receptionist   01000000003  Recept@12345
Patient (Ahmed) 01112345678  Patient@123
Patient (Fatma) 01223456789  Patient@123
Patient (Mahmoud) 01034567890  Patient@123
UI defaults to Arabic RTL; tests force English via localStorage i18nextLng='en' + reload.

TOOL VERSIONS
-------------
Katalon Studio 11.8.0 (Windows 11, Chrome 159.0.8154.59, Selenium engine 4.46.0)
Selenium JavaScript: selenium-webdriver 4.51.0, Mocha 11.8.0, Node.js 26.7.0, npm 12.2.0
API: Postman collection + Newman 6.2.3, Jest 29.7.0 (Node built-in fetch)
Database: MongoDB 8.2.7 replica set rs0 at 127.0.0.1:27018
Python 3.14.3 (documentation/workbook generators)

HOW TO RUN
----------
Katalon : open 04_Katalon/LifeSportKatalon in Katalon Studio 11.8.0; restart the API before each suite;
          expand Test Suites -> per-student folder -> open suite -> F3 -> Run.
Selenium: cd 05_Selenium; npm install; npm test (or npm run test:S1 ... test:S4);
          evidence: evidence/Sn/Sn-SEL-nn.png and evidence/mocha.json.
Postman : import 06_API_Testing/postman/LifeSport_CS442.postman_collection.json, or
          cd 06_API_Testing/postman; npm install; npm test (Newman writes evidence/postman/newman.json).
Jest    : cd 06_API_Testing/jest; npm install; npm test (or npm run test:S1 ... test:S4);
          evidence: evidence/jest/Sn.json.

SUBMISSION CONTENTS
-------------------
README.txt            this file
01_Documentation/     Test Strategy, Test Plan, Release Notes, Run Instructions, Test-Scenario.xlsx,
                      Status-Report.xlsx, Test-Summary-Report.xlsx, Defect-Triage.xlsx
02_Test_Cases/        3-Test-Case-Template.xlsx (240 cases) + S1_design.docx ... S4_design.docx
03_Defects/           Defect-Triage.xlsx + bug-reports/DEF-01.docx ... DEF-11.docx
04_Katalon/           LifeSportKatalon project + Execution_Reports/S1 ... S4 (HTML, CSV, JUnit, screenshots)
05_Selenium/          helpers.js, tests/S1 ... S4, evidence/S1 ... S4 PNGs, evidence/mocha.json
06_API_Testing/       postman/ collection + Newman runner, jest/tests/S1 ... S4, evidence/ JSON reports
07_Bonus/             Security-Testing-Notes.docx

RESULTS SUMMARY
---------------
Official cases: 240   Passed: 240   Failed: 0   Missing: 0
Katalon (KAT): 80/80 passed
Selenium (SEL): 80/80 passed
API (API, Postman + Jest): 80/80 passed

ZIP filename note: current file is named TeamName_CS442_FinalProject.zip using the course pattern; the
real team name is not recorded in project files. Rename the file to <real-team-name>_CS442_FinalProject.zip
before Moodle upload once the team name and student IDs are confirmed.

Notes: 240 official case IDs = 4 students x 2 modules x 10 cases x 3 tools (Sn-KAT-nn, Sn-SEL-nn, Sn-API-nn).
API cases exist in both Postman and Jest with the same Sn-API-nn IDs and >=2 negative cases per module.
Findings DEF-01 ... DEF-11 are logged in 03_Defects: 10 confirmed defects (all Open - awaiting team triage; no assignment/resolution dates recorded, N/A) and 1 Not a Defect (DEF-08). Linked test cases are characterization tests that assert the observed behaviour and pass; no executed test fails. 240/240 (100%) is the execution/test-case pass rate of the recorded suite, NOT proof of 100% requirements compliance - the 10 confirmed defects remain open with requirement-based expectations documented per defect in 03_Defects. Execution evidence is dated 19-20 Dec 2026.
