# Frontend Architecture & Cloud Deployment

**Module Owner:** Member 1 (Frontend UI, UX & Deployment)

## Scope & Key Files
- `frontend/src/App.tsx` — Application routing across all 9 pages
- `frontend/src/components/Layout.tsx` — Sidebar navigation and responsive admin shell
- `frontend/src/pages/Login.tsx` — Dual-role Worker & Officer entry portal with demo login
- `frontend/src/pages/AdminDashboard.tsx` — Command center KPIs, charts, mini map & Climate Event Simulator UI
- `frontend/src/pages/WorkersDirectory.tsx` — Worker search, deletion, and live enrollment modal
- `frontend/index.html` — Page title and metadata
- `render.yaml` & `README.md` — Cloud deployment configuration and project documentation

## Live Deployment
- **Production URL:** https://heatshield-platform.onrender.com
- **Build Command:** `pip install -r backend/requirements.txt && cd frontend && npm install && npm run build`
- **Start Command:** `cd backend && python -m uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Hosting Model:** Unified Starlette server serving both `/api/*` endpoints and compiled React SPA (`frontend/dist`) from one origin.
