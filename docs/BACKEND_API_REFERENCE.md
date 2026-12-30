# Backend REST API & Parametric Simulation Engine

**Module Owner:** Member 2 (Backend API & Trigger Pipeline)

## Scope & Key Files
- `backend/main.py` — Starlette ASGI server, CORS middleware, SPA serving, and REST endpoints
- `backend/services/parametric_engine.py` — Objective hazard threshold evaluator
- `backend/services/upi_mock_service.py` — Simulated UPI payout gateway with transaction references
- `backend/requirements.txt` — Python runtime dependencies

## Parametric Trigger Thresholds
- **Extreme Heat:** Heat Index >= 41°C
- **Heavy Rain:** Rainfall >= 50 mm/h
- **Cyclone:** Wind Speed >= 90 km/h

## Key REST Endpoints
- `GET /health` — Cloud health check
- `POST /api/auth/login` — Worker / Officer authentication
- `POST /api/ocr/scan` — Sample ID card OCR extraction
- `GET / POST / DELETE /api/workers` — Worker management CRUD
- `GET /api/weather/current` — Live Tamil Nadu weather snapshot
- `POST /api/simulate/event` — Executes full 6-step autonomous climate event pipeline
- `GET / PATCH /api/claims` — Claims audit ledger and manual approve/reject
- `GET /api/payouts` — Mock UPI disbursement ledger
- `GET /api/datasets/summary`, `/agri-wages`, `/workforce`, `/state-wages`, `/db-tables`, `/export/{table_name}`
