# HeatShield — AI-Powered Climate Income Protection Platform

HeatShield is an autonomous, AI-driven parametric climate income protection platform built to shield daily-wage and informal workers (construction laborers, street vendors, delivery riders, and fisherfolk) across **Tamil Nadu** from income loss caused by extreme heat, severe rainfall, inundation, and cyclones.

---

## 🌐 Live Deployment

- **Cloud Deployment (Full Stack + Live DB):** Ready for 1-click deployment via [`render.yaml`](render.yaml) on [Render.com](https://render.com) (connects directly to this GitHub repository).
- **Local Demo (Windows):** Double-click **`start.bat`** to launch Frontend (`http://localhost:5173`), Backend (`http://localhost:8000`), and SQLite 3 (`backend/heatshield.db`).

> **Note:** GitHub stores source code only and cannot execute Python/SQLite backends directly. Use Render (connected to GitHub) for public live access, or `start.bat` for local offline demos.

---

## 🌟 Key Innovations

1. **Zero-Paperwork Parametric Triggers**: When local climate conditions breach pre-calibrated thresholds (Heat Index >= 41°C, Rainfall >= 50 mm/h, or Wind >= 90 km/h), financial compensation triggers automatically.
2. **Four Specialized AI Agents**:
   - **Worker Verification Agent**: OCR document extraction and Aadhaar / e-Shram / MGNREGA validation.
   - **Income Assessment Agent**: Occupation & district regression enriched with **real Government of India wage benchmarks** from SQLite.
   - **Parametric Trigger Engine**: Continuous real-time ingestion from Open-Meteo API with Rothfusz heat index computation.
   - **Multi-Signal Fraud Detection Agent**: Geofencing checks, duplicate claim velocity, and spatial cluster anomaly detection.
3. **Real Government Datasets + Built-In SQLite Database Explorer (`/datasets`)**:
   - **Agricultural Daily Wage Rates (1998–99 to 2013–14)** — Men, Women, and Children wages across 11 farm operations with gender wage gap analytics.
   - **Workforce Participation Rate (1978 to 2012)** — Rural vs Urban & Male vs Female participation trends with live filters.
   - **State-wise Artisan Wages — Blacksmith (2013–2014)** — 18 Indian states highlighting **Tamil Nadu** (`₹304.81 → ₹408.91/day`, `+34.2%`).
   - **Live SQLite Database Browser** — Inspect all **8 live database tables**, column schemas, primary keys, row counts, and export any table as CSV right from the browser.
4. **Live Climate Event Simulator**: Inject extreme events (44.5°C Heatwave in Madurai, 85mm Downpour in Chennai, 125km/h Cyclone in coastal areas) and watch the full 6-step autonomous pipeline execute live.
5. **Instant Mock UPI Disbursals**: Automated mock UPI payout generation with transaction reference IDs reflected instantly on the worker portal.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, React-Leaflet |
| **Backend** | Python (Starlette / Uvicorn REST API), pure stdlib `sqlite3` & `csv` |
| **Database** | SQLite 3 (`backend/heatshield.db`) — 8 live tables (5 operational + 3 real govt datasets) |
| **Live Weather** | Open-Meteo Real-Time API (8 Tamil Nadu districts) |
| **Mapping** | Leaflet & OpenStreetMap district risk overlays |
| **Payments** | Automated Mock UPI Transaction Gateway |

---

## 🗄️ SQLite Database Tables (8 Total)

| Table | Purpose |
| :--- | :--- |
| `workers` | Registered informal workers, GPS coordinates, daily wages, verification & OCR data |
| `weather_events` | Recorded live and simulated weather snapshots |
| `triggers` | Activated parametric hazard triggers |
| `claims` | Auto-generated and reviewed climate claims with AI fraud scores |
| `payouts` | Mock UPI disbursement records and transaction references |
| `agri_wage_rates` | Real dataset: Agricultural Daily Wage Rates (1998–2014) |
| `workforce_participation` | Real dataset: Workforce Participation Rates (1978–2012) |
| `state_artisan_wages` | Real dataset: State-wise Artisan/Blacksmith Daily Wages (2013–2014) |

To inspect the database from terminal without extra software:
```bash
python backend/view_database.py
```

---

## 🗺️ Application Pages

1. **Login Portal (`/` & `/login`)**: Dual-role authentication (Worker / District Officer) with 1-click demo buttons.
2. **Admin Dashboard (`/dashboard`)**: KPI stats, payout velocity charts, mini risk map, and **Live Climate Event Simulator**.
3. **Workers Directory (`/workers`)**: Search, filter, delete, and enroll new workers live into SQLite.
4. **Datasets & DB Explorer (`/datasets`)**: Interactive charts for all 3 real govt datasets + **Live SQLite Database Browser** & CSV export.
5. **Climate Risk Map (`/map`)**: Full-screen Tamil Nadu risk map with station markers.
6. **Parametric Trigger Engine (`/triggers`)**: 6-stage pipeline visualization and rule thresholds.
7. **Claims & Payouts (`/claims`)**: Searchable ledger with fraud scores and approval controls.
8. **AI Fraud Monitor (`/fraud`)**: Risk analytics and officer **View Proof** identity card inspection modal.
9. **Worker Personal Dashboard (`/worker/:id`)**: Local weather risk, verified ID card preview, and UPI payout history.

---

## ⚡ Quick Start (Local Demo)

Double-click **`start.bat`** on Windows, or run manually:

```bash
# Backend (Port 8000)
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# Frontend (Port 5173)
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Then open **`http://localhost:5173`** (or **`http://localhost:5173/datasets`** for the real datasets & live database view).
To update the standalone bundle served on port `8000`, double-click **`rebuild_app.bat`**.
