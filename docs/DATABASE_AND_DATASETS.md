# Database Schema & Real Government Datasets

**Module Owner:** Member 4 (Database Engineering, Datasets & Local Runners)

## Scope & Key Files
- `backend/database.py` — Thread-safe SQLite 3 schema manager (8 tables)
- `backend/dataset_loader.py` — Idempotent pure-stdlib CSV-to-SQLite ingestion pipeline
- `backend/seed_data.py` — Pre-seeded Tamil Nadu workers, triggers, and historical claims
- `backend/view_database.py` — Zero-install terminal database inspector
- `backend/datasets/` — Source Government of India CSV datasets
- `frontend/src/pages/DatasetsAndDB.tsx` — Interactive Recharts analytics & built-in Live SQLite Explorer
- `start.bat`, `rebuild_app.bat`, `run_background.vbs` — One-click Windows demo launchers

## SQLite Tables (8 Total in `backend/heatshield.db`)
1. `workers` — Informal worker registry, GPS coordinates, wages, verification & OCR data
2. `weather_events` — Live and simulated weather snapshots
3. `triggers` — Activated parametric hazard triggers
4. `claims` — Generated claims, fraud scores, flags, and statuses
5. `payouts` — Mock UPI disbursement transactions
6. `agri_wage_rates` — Agricultural Daily Wage Rates (1998–99 to 2013–14, Men/Women/Children across 11 tasks)
7. `workforce_participation` — Workforce Participation Rate (1978–2012, Rural/Urban & Male/Female)
8. `state_artisan_wages` — State-wise Artisan/Blacksmith Daily Wages (2013–2014, 18 states incl. Tamil Nadu: ₹304.81 → ₹408.91/day, +34.2%)
