# FleetView — Progress Log

A full-stack fleet management and fuel-optimization dashboard for a 60-truck logistics operation.

---

## ✅ MVP — Complete

### Step 1 · Database & Seed
- [x] SQLAlchemy ORM schema: `trucks`, `fuel_logs`, `maintenance_events`
- [x] Per-wheel tire pressure (FL/FR/RL/RR) stored as individual columns
- [x] `seed.py` populates exactly 60 trucks with realistic operational data
- [x] Intentional alert distribution seeded for dashboard realism:
  - TRK-001..005 → low tire pressure (< 85 PSI on at least one wheel)
  - TRK-006..009 → low oil reserve (< 15 %)
  - TRK-010..015 → overdue maintenance (> 12 000 miles since last service)
  - TRK-050..057 → status: Maintenance
  - TRK-058..060 → status: Out of Service

### Step 2 · REST API (FastAPI)
- [x] `GET /trucks` — list all trucks with optional `?status=` filter
- [x] `GET /trucks/{id}` — full profile with computed alert flags
- [x] `PATCH /trucks/{id}/telemetry` — update oil %, tire PSI, mileage
- [x] `PATCH /trucks/{id}/status` — change operational status
- [x] `GET/POST /trucks/{id}/fuel-logs` — retrieve or add fuel transactions
- [x] `GET/POST /trucks/{id}/maintenance` — retrieve or add maintenance events
- [x] `GET /fuel/cheapest-stations` — aggregated station pricing with configurable look-back window
- [x] `GET /dashboard/summary` — single-call KPIs for the overview page
- [x] CORS configured for local frontend dev

### Step 3 · Frontend (React + Tailwind + Recharts)
- [x] **Fleet Overview** — KPI cards (total/active/maintenance/OOS), three alert cards (tire/oil/overdue), clickable 60-truck grid with status dots and inline alert badges, filter + sort controls
- [x] **Truck Detail** — searchable dropdown across all 60 trucks, oil reserve bar, per-wheel PSI bars (red when below threshold), maintenance event timeline, paginated fuel log table
- [x] **Fuel Intelligence** — cheapest/fleet-avg/price-spread summary cards, Recharts bar chart (green = cheapest, red = most expensive), full station comparison table sorted cheapest-first, configurable 14/30/60/90-day look-back

### Step 4 · Tests
- [x] 11 integration tests via FastAPI `TestClient` — 11/11 passing
- [x] Coverage: health check, list/filter/get trucks, 404 handling, telemetry mutations, computed `has_low_oil` / `has_low_tire_pressure` flags, fuel log creation + retrieval, station price ordering, dashboard summary structure

---

## 🗺 Roadmap — Post-MVP

### Near-term
- [ ] Authentication — simple JWT or session-based login for internal access
- [ ] Telemetry edit form in the UI (currently API-only via `/telemetry`)
- [ ] Add fuel log form in the Truck Detail view
- [ ] Mark truck as serviced (resets maintenance clock from the UI)

### Data & Intelligence
- [ ] Fuel spend totals per truck and per month (cost analytics)
- [ ] Mileage trend chart on the Truck Detail page
- [ ] Alert email/webhook notifications (e.g. when a truck drops below thresholds)
- [ ] Price trend line chart per station on the Fuel Intelligence page

### Infrastructure
- [ ] Migrate from SQLite to PostgreSQL for multi-user concurrency
- [ ] Dockerize backend + frontend with `docker-compose`
- [ ] CI pipeline (GitHub Actions) running the test suite on push
- [ ] Deploy to a cloud host (Render, Railway, or Fly.io)

---

## Running Locally

```bash
# 1. Backend (Python 3.11+)
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py                  # run once to populate fleet.db
uvicorn app.main:app --reload   # http://localhost:8000
                                # API docs: http://localhost:8000/docs

# 2. Frontend (Node 18+)
cd frontend
npm install
npm run dev                     # http://localhost:5173

# 3. Tests
cd backend
pytest ../tests/test_api.py -v
```

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11 · FastAPI · SQLAlchemy ORM |
| Database | SQLite (local) |
| Frontend | React 18 · TypeScript · Vite · Tailwind CSS v3 |
| Charts | Recharts |
| Icons | Lucide React |
| Tests | pytest · FastAPI TestClient · httpx |
