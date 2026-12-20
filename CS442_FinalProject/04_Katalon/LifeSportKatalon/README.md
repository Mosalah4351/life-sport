# LifeSportKatalon — CS442 Katalon Studio project

- One folder per student under `Test Cases/S1` … `S4`, 20 cases each (`S1-KAT-01`…`S1-KAT-20`, etc.).
- One folder per student under `Test Suites/S1` … `S4`, with two module suites (`Sx-M1`, `Sx-M2`), 10 cases each.
- Shared WebUI/API fixture helpers are in `Include/scripts/groovy/lifesport/KBase.groovy`; case implementations are in `S1Cases.groovy` … `S4Cases.groovy`.
- Default target: `http://127.0.0.1:5173`; API `http://127.0.0.1:5173/api` (override with env `LIFESPORT_BASE_URL`, `LIFESPORT_API_URL`, `LIFESPORT_EVIDENCE_DIR`).
- Open `LifeSportKatalon.prj` in Katalon Studio, choose a suite under `Test Suites/Sx/`, and run with Chrome. Restart the local API between module suites to reset the in-memory login rate-limit bucket for browser traffic.
