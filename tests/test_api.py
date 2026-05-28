"""
Integration tests — run from the project root:
    cd backend && python seed.py   (once, to populate the DB)
    cd .. && pytest tests/ -v
"""

import sys
import os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from fastapi.testclient import TestClient
from app.main import app
from app.database import engine, SessionLocal, Base
from app.models import Truck, FuelLog

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if not db.query(Truck).filter(Truck.truck_id == "TST-001").first():
        # Minimal fixture data so tests are self-contained
        db.add(Truck(
            truck_id="TST-001",
            license_plate="TX-999TST",
            model="Test Truck",
            year=2022,
            status="active",
            current_mileage=100_000,
            mileage_at_last_service=88_000,
            oil_reserve_level_pct=75.0,
            tire_pressure_fl=105.0,
            tire_pressure_fr=105.0,
            tire_pressure_rl=100.0,
            tire_pressure_rr=100.0,
        ))
        db.commit()

    db.close()
    yield

    db = SessionLocal()
    db.query(FuelLog).filter(FuelLog.truck_id == "TST-001").delete()
    db.query(Truck).filter(Truck.truck_id == "TST-001").delete()
    db.commit()
    db.close()


# ── Health ─────────────────────────────────────────────────────────────────────

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ── Trucks ─────────────────────────────────────────────────────────────────────

def test_list_trucks():
    r = client.get("/trucks")
    assert r.status_code == 200
    trucks = r.json()
    assert isinstance(trucks, list)
    ids = [t["truck_id"] for t in trucks]
    assert "TST-001" in ids


def test_list_trucks_filter_by_status():
    r = client.get("/trucks?status=active")
    assert r.status_code == 200
    for t in r.json():
        assert t["status"] == "active"


def test_get_single_truck():
    r = client.get("/trucks/TST-001")
    assert r.status_code == 200
    data = r.json()
    assert data["truck_id"] == "TST-001"
    assert "tire_pressure" in data
    assert "fl" in data["tire_pressure"]
    assert "fuel_logs" in data
    assert "maintenance_events" in data


def test_get_nonexistent_truck():
    r = client.get("/trucks/TRK-GHOST")
    assert r.status_code == 404


# ── Telemetry ──────────────────────────────────────────────────────────────────

def test_update_oil_reserve():
    r = client.patch("/trucks/TST-001/telemetry", json={"oil_reserve_level_pct": 42.5})
    assert r.status_code == 200
    assert r.json()["oil_reserve_level_pct"] == 42.5


def test_update_tire_pressure():
    r = client.patch(
        "/trucks/TST-001/telemetry",
        json={"tire_pressure_fl": 78.0, "tire_pressure_rr": 110.0},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["tire_pressure"]["fl"] == 78.0
    assert data["tire_pressure"]["rr"] == 110.0
    assert data["has_low_tire_pressure"] is True


def test_computed_low_oil_flag():
    client.patch("/trucks/TST-001/telemetry", json={"oil_reserve_level_pct": 10.0})
    r = client.get("/trucks/TST-001")
    assert r.json()["has_low_oil"] is True

    client.patch("/trucks/TST-001/telemetry", json={"oil_reserve_level_pct": 75.0})
    r = client.get("/trucks/TST-001")
    assert r.json()["has_low_oil"] is False


# ── Fuel logs ──────────────────────────────────────────────────────────────────

def test_add_and_retrieve_fuel_log():
    payload = {
        "gallons_pumped": 120.5,
        "price_per_gallon": 3.749,
        "station_name": "Flying J",
        "station_location": "Denver, CO",
    }
    r = client.post("/trucks/TST-001/fuel-logs", json=payload)
    assert r.status_code == 201
    data = r.json()
    assert data["truck_id"] == "TST-001"
    assert abs(data["total_cost"] - 120.5 * 3.749) < 0.01

    logs = client.get("/trucks/TST-001/fuel-logs").json()
    assert any(l["station_name"] == "Flying J" for l in logs)


def test_cheapest_stations_returns_sorted_list():
    # Seed two transactions with known prices
    client.post("/trucks/TST-001/fuel-logs", json={
        "gallons_pumped": 100,
        "price_per_gallon": 4.500,
        "station_name": "Expensive Station",
        "station_location": "Nowhere, XX",
    })
    client.post("/trucks/TST-001/fuel-logs", json={
        "gallons_pumped": 100,
        "price_per_gallon": 3.200,
        "station_name": "Cheap Station",
        "station_location": "Somewhere, YY",
    })

    r = client.get("/fuel/cheapest-stations?days=1")
    assert r.status_code == 200
    prices = [s["avg_price_per_gallon"] for s in r.json()]
    assert prices == sorted(prices), "Stations should be sorted cheapest-first"


# ── Dashboard summary ──────────────────────────────────────────────────────────

def test_dashboard_summary_structure():
    r = client.get("/dashboard/summary")
    assert r.status_code == 200
    data = r.json()
    required = [
        "total_trucks", "active_trucks", "maintenance_trucks",
        "out_of_service_trucks", "low_tire_pressure_count",
        "low_oil_count", "overdue_maintenance_count",
    ]
    for key in required:
        assert key in data, f"Missing key: {key}"
    assert data["total_trucks"] == (
        data["active_trucks"] + data["maintenance_trucks"] + data["out_of_service_trucks"]
    )
