# AI Agents, Biometeorological Indexing & Fraud Detection

**Module Owner:** Member 3 (AI Agents, Weather Feed & Risk Mapping)

## Scope & Key Files
- `backend/agents/worker_verification_agent.py` — Identity verification checks
- `backend/agents/income_assessment_agent.py` — Occupation + district regression calibrated with real GoI wage benchmarks
- `backend/agents/fraud_detection_agent.py` — Multi-signal risk scoring and anomaly detection
- `backend/services/weather_service.py` — Open-Meteo real-time API client and Rothfusz Heat Index computation
- `frontend/src/pages/FraudMonitoring.tsx` — Fraud analytics and officer View Proof review modal
- `frontend/src/pages/ClimateRiskMap.tsx` — Interactive Leaflet risk map across 8 Tamil Nadu districts

## Coverage Districts (Tamil Nadu)
Chennai, Madurai, Coimbatore, Trichy, Salem, Thanjavur, Tirunelveli, and Vellore.

## Multi-Signal Pipeline Highlights
- Combines air temperature (°C) and relative humidity (%) via the **Rothfusz Heat Index** polynomial instead of raw temperature alone.
- Evaluates geofencing, verification status, duplicate claim velocity, and spatial clusters before approving claims.
- Note: Mock UPI payouts and sample OCR parsing are sandboxed for safe academic demonstration.
