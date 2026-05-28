# FleetView

An internal operations dashboard for managing a fleet of 60 commercial trucks. Tracks real-time vehicle telemetry, maintenance schedules, and diesel fuel costs across stations.

## Features

**Fleet Overview**
A live grid of all 60 trucks showing operational status (Active / In Maintenance / Out of Service) alongside alert counts for low tire pressure, low oil reserve, and overdue maintenance. Each truck card is clickable.

**Truck Detail**
Per-truck view with oil reserve level, per-wheel tire pressure (PSI), mileage since last service, full maintenance event history, and a complete fuel transaction log.

**Fuel Intelligence**
Aggregates fuel purchases across the fleet to rank diesel stations by average price. Shows cheapest station, fleet-wide price average, and the price spread between best and worst options — with a configurable look-back window (14 / 30 / 60 / 90 days).

## Stack

| | |
|---|---|
| Backend | Python · FastAPI · SQLAlchemy · SQLite |
| Frontend | React · TypeScript · Tailwind CSS · Recharts |
| Tests | pytest · FastAPI TestClient |

## Running Locally

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python seed.py        # populate the database (run once)
uvicorn app.main:app --reload
# → http://localhost:8000  |  API docs: /docs

# Frontend
cd frontend
npm install
npm run dev
# → http://localhost:5173

# Tests
cd backend
pytest ../tests/test_api.py -v
```
