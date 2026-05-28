"""
Exports the seeded SQLite database to a static JSON snapshot
for the GitHub Pages demo build.

Run from backend/:
    python export_data.py
"""

import json
import sys
import os
from datetime import datetime, timedelta, date as date_type

sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal
from app.models import Truck, FuelLog
from sqlalchemy import func


def export():
    db = SessionLocal()
    cutoff_dt = datetime.utcnow() - timedelta(days=30)

    trucks = db.query(Truck).order_by(Truck.truck_id).all()
    truck_list = []

    for truck in trucks:
        fuel_logs = (
            db.query(FuelLog)
            .filter(FuelLog.truck_id == truck.truck_id)
            .order_by(FuelLog.date.desc())
            .all()
        )
        from app.models import MaintenanceEvent
        events = (
            db.query(MaintenanceEvent)
            .filter(MaintenanceEvent.truck_id == truck.truck_id)
            .order_by(MaintenanceEvent.event_date.desc())
            .all()
        )

        miles_since = round(truck.current_mileage - truck.mileage_at_last_service, 1)
        has_low_tire = any(
            p < 85 for p in [
                truck.tire_pressure_fl, truck.tire_pressure_fr,
                truck.tire_pressure_rl, truck.tire_pressure_rr,
            ]
        )
        has_low_oil = truck.oil_reserve_level_pct < 15.0

        truck_list.append({
            "truck_id": truck.truck_id,
            "license_plate": truck.license_plate,
            "model": truck.model,
            "year": truck.year,
            "status": truck.status,
            "current_mileage": truck.current_mileage,
            "mileage_at_last_service": truck.mileage_at_last_service,
            "miles_since_service": miles_since,
            "last_maintenance_date": truck.last_maintenance_date.isoformat() if truck.last_maintenance_date else None,
            "last_oil_check_date": truck.last_oil_check_date.isoformat() if truck.last_oil_check_date else None,
            "oil_reserve_level_pct": truck.oil_reserve_level_pct,
            "tire_pressure_fl": truck.tire_pressure_fl,
            "tire_pressure_fr": truck.tire_pressure_fr,
            "tire_pressure_rl": truck.tire_pressure_rl,
            "tire_pressure_rr": truck.tire_pressure_rr,
            "tire_pressure": {
                "fl": truck.tire_pressure_fl,
                "fr": truck.tire_pressure_fr,
                "rl": truck.tire_pressure_rl,
                "rr": truck.tire_pressure_rr,
            },
            "has_low_tire_pressure": has_low_tire,
            "has_low_oil": has_low_oil,
            "fuel_logs": [
                {
                    "transaction_id": log.transaction_id,
                    "truck_id": log.truck_id,
                    "date": log.date.isoformat(),
                    "gallons_pumped": log.gallons_pumped,
                    "price_per_gallon": log.price_per_gallon,
                    "total_cost": round(log.gallons_pumped * log.price_per_gallon, 2),
                    "station_name": log.station_name,
                    "station_location": log.station_location,
                }
                for log in fuel_logs
            ],
            "maintenance_events": [
                {
                    "event_id": evt.event_id,
                    "truck_id": evt.truck_id,
                    "event_date": evt.event_date.isoformat(),
                    "event_type": evt.event_type,
                    "mileage_at_event": evt.mileage_at_event,
                    "notes": evt.notes,
                }
                for evt in events
            ],
        })

    # Station aggregates (last 30 days)
    rows = (
        db.query(
            FuelLog.station_name,
            FuelLog.station_location,
            func.avg(FuelLog.price_per_gallon).label("avg_price"),
            func.count(FuelLog.transaction_id).label("tx_count"),
            func.max(FuelLog.date).label("last_seen"),
        )
        .filter(FuelLog.date >= cutoff_dt)
        .group_by(FuelLog.station_name, FuelLog.station_location)
        .order_by("avg_price")
        .all()
    )

    stations = []
    for row in rows:
        latest = (
            db.query(FuelLog.price_per_gallon)
            .filter(
                FuelLog.station_name == row.station_name,
                FuelLog.station_location == row.station_location,
                FuelLog.date >= cutoff_dt,
            )
            .order_by(FuelLog.date.desc())
            .first()
        )
        stations.append({
            "station_name": row.station_name,
            "station_location": row.station_location,
            "avg_price_per_gallon": round(float(row.avg_price), 3),
            "latest_price": float(latest[0]) if latest else float(row.avg_price),
            "transaction_count": row.tx_count,
            "last_seen": row.last_seen.isoformat(),
        })

    # Dashboard summary
    today = date_type.today()
    cutoff_date = today - timedelta(days=90)
    status_counts: dict = {}
    for t in truck_list:
        s = t["status"]
        status_counts[s] = status_counts.get(s, 0) + 1

    low_tire = sum(1 for t in truck_list if t["has_low_tire_pressure"])
    low_oil  = sum(1 for t in truck_list if t["has_low_oil"])
    overdue  = sum(
        1 for t in truck_list
        if t["miles_since_service"] > 12_000
        or (
            t["last_maintenance_date"]
            and (today - date_type.fromisoformat(t["last_maintenance_date"])).days > 90
        )
    )

    recent_prices = [
        log["price_per_gallon"]
        for t in truck_list
        for log in t["fuel_logs"]
        if log["date"] >= cutoff_dt.isoformat()
    ]
    avg_price = round(sum(recent_prices) / len(recent_prices), 3) if recent_prices else None

    summary = {
        "total_trucks": len(truck_list),
        "active_trucks": status_counts.get("active", 0),
        "maintenance_trucks": status_counts.get("maintenance", 0),
        "out_of_service_trucks": status_counts.get("out_of_service", 0),
        "low_tire_pressure_count": low_tire,
        "low_oil_count": low_oil,
        "overdue_maintenance_count": overdue,
        "avg_fuel_price_last_30_days": avg_price,
        "cheapest_station": stations[0] if stations else None,
    }

    out = os.path.join(os.path.dirname(__file__), "..", "frontend", "src", "data", "fleet.json")
    with open(out, "w") as f:
        json.dump({"trucks": truck_list, "stations": stations, "summary": summary}, f, indent=2)

    db.close()
    print(f"Exported {len(truck_list)} trucks · {len(stations)} stations → {os.path.abspath(out)}")


if __name__ == "__main__":
    export()
