# HeatShield — AI-Powered Climate Income Protection Platform

HeatShield is an autonomous, AI-driven parametric climate income protection platform built to shield daily-wage and informal workers (construction laborers, street vendors, delivery riders, and fisherfolk) across **Tamil Nadu** from income loss caused by extreme heat, severe rainfall, inundation, and cyclones.

---

## 🌟 Key Innovations

1. **Zero-Paperwork Parametric Triggers**: No manual claims process. When local climate conditions breach pre-calibrated boundaries (e.g., Heat Index $\ge 41^\circ\text{C}$ for $\ge 3$ hours), financial compensation triggers automatically.
2. **Four Specialized AI Agents**:
   - **Worker Verification Agent**: OCR document extraction, identity deduplication, and Aadhaar/e-Shram validation.
   - **Income Assessment Agent**: Regional benchmark regression modeling daily income by occupation and geographic district.
   - **Parametric Trigger Engine**: Continuous real-time ingestion from Open-Meteo & IMD with Rothfusz heat index computation.
   - **Multi-Signal Fraud Detection Agent**: Geofencing checks, spatial cluster detection, and claim velocity rate-limiting.
3. **Live Climate Event Simulator**: Admin tool to inject extreme climate emergencies (44.5°C Heatwave in Madurai, 85mm Downpour in Chennai, 125km/h Cyclone in coastal areas) and demonstrate the complete pipeline in under 60 seconds.
4. **Instant Mock UPI Disbursals**: Automated mock UPI transfer generation with real-time balance updates on the worker portal.

---

## 🚀 Live Services & Ports

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **Backend API Server**: [http://localhost:8000](http://localhost:8000)
- **Interactive Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, React-Leaflet |
| **Backend** | Python 3.14, Starlette/FastAPI, Uvicorn, Standard Library SQLite3 |
| **Weather Feed** | Open-Meteo Forecast & Real-Time Observation API (Live Tamil Nadu Stations) |
| **Mapping** | Leaflet & OpenStreetMap tiles with district risk boundary overlays |
| **Payments** | Automated Mock UPI Transaction Gateway |

---

## 🗺️ Application Pages

1. **Landing Page (`/`)**: Hero section, key value propositions, 6-step autonomous flow diagram, and worker onboarding CTA.
2. **Worker Registration (`/register`)**: Multi-step onboarding with occupation selection, district picker, and interactive OCR simulation.
3. **Worker Personal Dashboard (`/worker/:id`)**: Real-time localized weather card, guaranteed daily wage status, recent UPI transfers, and claim ledger.
4. **Platform Command Center (`/dashboard`)**:
   - High-level KPIs: Workers protected, active triggers, total payouts, fraud alerts.
   - **Climate Event Simulator**: 3-click emergency injection triggering end-to-end auto-payout flow.
   - Mini Geospatial Risk Map & Live UPI payment stream.
   - 14-day Payout Velocity Area Chart & Hazard Breakdown Pie Chart.
5. **Climate Risk Map (`/map`)**: Full-screen interactive Tamil Nadu map with color-coded risk pins (Safe / Warning / Extreme) and station metrics.
6. **Parametric Trigger Engine (`/triggers`)**: Visual 6-stage pipeline animation and configurable parametric threshold definitions.
7. **Claims & Payouts Ledger (`/claims`)**: Searchable, filterable audit log of claims with AI fraud scores and manual override options.
8. **AI Fraud Monitor (`/fraud`)**: Anomaly scoring heuristics, cluster alerts, and human adjudication queue.

---

## ⚡ How to Run

### Quick Start (Windows)
Double-click `start.bat` in the root folder, or run:
```cmd
start.bat
```

### Manual Start

#### 1. Backend Server
```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

#### 2. Frontend Application
```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

---

## 🧪 Hackathon Demonstration Walkthrough

1. **Open Platform Dashboard**: Go to [http://localhost:5173/dashboard](http://localhost:5173/dashboard).
2. **Observe Real-Time State**: View pre-seeded Tamil Nadu workers across Chennai, Madurai, Coimbatore, Trichy, Salem, Thanjavur, Tirunelveli, and Vellore.
3. **Trigger Climate Event**: Under **Live Climate Event Simulator**, select **Madurai** and click **"Simulate 44.5°C Heat"**.
4. **Watch Real-Time Execution**:
   - Step 1: Simulated 44.5°C weather event injected.
   - Step 2: Parametric threshold breached (44.5°C > 41.0°C).
   - Step 3: Informal workers identified in Madurai perimeter.
   - Step 4: AI Fraud Detection verifies GPS, history, and syndicate clusters.
   - Step 5: Automated claims generated.
   - Step 6: Mock UPI payouts instantly credited to worker accounts.
5. **Inspect Ledger**: Click **Claims & Payouts** on the sidebar to review the newly created claim and transaction reference.
6. **Worker View**: Visit [http://localhost:5173/worker/HSW-00002](http://localhost:5173/worker/HSW-00002) to view the worker's personal payout receipt.
