"""
Run once from the backend/ directory:
    python seed.py

Generates 60 trucks with realistic, varied alert states:
  - TRK-001..005  → active, LOW TIRE PRESSURE (one wheel < 85 PSI)
  - TRK-006..009  → active, LOW OIL RESERVE (< 15 %)
  - TRK-010..015  → active, OVERDUE MAINTENANCE (> 12 000 miles since service)
  - TRK-016..049  → active, healthy (minor normal variation)
  - TRK-050..057  → status: maintenance
  - TRK-058..060  → status: out_of_service
"""

import sys
import os
import random
import uuid
from datetime import date, datetime, timedelta

# Allow running from backend/ directory
sys.path.insert(0, os.path.dirname(__file__))

from app.database import engine, SessionLocal
from app.models import Base, Truck, FuelLog, MaintenanceEvent

random.seed(42)

# ── Reference data ─────────────────────────────────────────────────────────────

MODELS = [
    ("Freightliner Cascadia 126", 2021),
    ("Freightliner Cascadia 126", 2022),
    ("Kenworth T680", 2020),
    ("Kenworth T680", 2022),
    ("Peterbilt 579", 2021),
    ("Peterbilt 579", 2023),
    ("Volvo VNL 760", 2019),
    ("Volvo VNL 760", 2022),
    ("Mack Anthem", 2020),
    ("Mack Anthem", 2023),
    ("International LT Series", 2021),
    ("International LT Series", 2022),
]

STATES = ["TX", "CA", "FL", "GA", "IL", "OH", "TN", "AZ", "CO", "MO"]

STATIONS = [
    # (name, location, base_price)  — lower base = cheaper station
    ("Flying J", "Denver, CO", 3.52),
    ("Flying J", "Nashville, TN", 3.58),
    ("Pilot Travel Center", "Memphis, TN", 3.65),
    ("Pilot Travel Center", "Chicago, IL", 3.72),
    ("TA Travel Center", "Atlanta, GA", 3.75),
    ("TA Travel Center", "Houston, TX", 3.78),
    ("Love's Travel Stop", "Oklahoma City, OK", 3.82),
    ("Love's Travel Stop", "Kansas City, MO", 3.85),
    ("Love's Travel Stop", "Dallas, TX", 3.90),
    ("Speedway", "Columbus, OH", 3.94),
    ("Casey's General Store", "Des Moines, IA", 3.97),
    ("Pilot Travel Center", "Phoenix, AZ", 4.05),
]

EVENT_TYPES = [
    "Full Service",
    "Oil Change",
    "Tire Rotation",
    "Brake Inspection",
    "Oil Check",
    "Filter Replacement",
    "Pre-Trip Inspection",
]

# ── Helpers ────────────────────────────────────────────────────────────────────

def rand_plate(state: str) -> str:
    digits = "".join(random.choices("0123456789", k=3))
    letters = "".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ", k=3))
    return f"{state}-{digits}{letters}"


def days_ago(n: int) -> date:
    return date.today() - timedelta(days=n)


def dt_ago(days: float) -> datetime:
    return datetime.utcnow() - timedelta(days=days)


def fuel_logs_for(truck_id: str, count: int = 10) -> list[FuelLog]:
    logs = []
    for i in range(count):
        station = random.choice(STATIONS)
        price = round(station[2] + random.uniform(-0.08, 0.18), 3)
        logs.append(FuelLog(
            transaction_id=str(uuid.uuid4()),
            truck_id=truck_id,
            date=dt_ago(random.uniform(0.5, 170)),
            gallons_pumped=round(random.uniform(60, 150), 1),
            price_per_gallon=price,
            station_name=station[0],
            station_location=station[1],
        ))
    return logs


def maintenance_events_for(
    truck_id: str,
    current_mileage: float,
    count: int = 3,
    last_service_days_ago: int = 30,
) -> list[MaintenanceEvent]:
    events = []
    mileage = current_mileage
    for i in range(count):
        mileage -= random.uniform(8_000, 20_000)
        days = last_service_days_ago + i * random.randint(60, 120)
        events.append(MaintenanceEvent(
            event_id=str(uuid.uuid4()),
            truck_id=truck_id,
            event_date=days_ago(days),
            event_type=random.choice(EVENT_TYPES),
            mileage_at_event=round(max(mileage, 10_000), 1),
            notes=None,
        ))
    return events


# ── Build truck list ───────────────────────────────────────────────────────────

def build_trucks() -> list[Truck]:
    trucks: list[Truck] = []
    used_plates: set[str] = set()

    def plate(state: str) -> str:
        while True:
            p = rand_plate(state)
            if p not in used_plates:
                used_plates.add(p)
                return p

    for i in range(1, 61):
        tid = f"TRK-{i:03d}"
        model, year = MODELS[(i - 1) % len(MODELS)]
        state = STATES[(i - 1) % len(STATES)]
        mileage = round(random.uniform(85_000, 480_000), 1)

        # ── Defaults (healthy active truck) ──
        status = "active"
        oil = round(random.uniform(45, 95), 1)
        fl = fr = round(random.uniform(102, 112), 1)
        rl = rr = round(random.uniform(97, 108), 1)
        last_svc_days = random.randint(15, 60)
        last_oil_days = random.randint(10, 55)
        miles_at_svc = round(mileage - random.uniform(2_000, 8_000), 1)
        last_maint = days_ago(last_svc_days)
        last_oil = days_ago(last_oil_days)

        # ── Group overrides ──

        if 1 <= i <= 5:
            # LOW TIRE PRESSURE: one wheel below 85 PSI
            bad_wheel = random.choice(["fl", "fr", "rl", "rr"])
            bad_psi = round(random.uniform(68, 83), 1)
            if bad_wheel == "fl":   fl = bad_psi
            elif bad_wheel == "fr": fr = bad_psi
            elif bad_wheel == "rl": rl = bad_psi
            else:                   rr = bad_psi

        elif 6 <= i <= 9:
            # LOW OIL RESERVE
            oil = round(random.uniform(4, 14), 1)

        elif 10 <= i <= 15:
            # OVERDUE MAINTENANCE: > 12 000 miles since last service
            miles_at_svc = round(mileage - random.uniform(13_000, 22_000), 1)
            last_svc_days = random.randint(70, 110)
            last_maint = days_ago(last_svc_days)

        elif 50 <= i <= 57:
            status = "maintenance"

        elif 58 <= i <= 60:
            status = "out_of_service"

        trucks.append(Truck(
            truck_id=tid,
            license_plate=plate(state),
            model=model,
            year=year,
            status=status,
            current_mileage=mileage,
            mileage_at_last_service=miles_at_svc,
            last_maintenance_date=last_maint,
            last_oil_check_date=last_oil,
            oil_reserve_level_pct=oil,
            tire_pressure_fl=fl,
            tire_pressure_fr=fr,
            tire_pressure_rl=rl,
            tire_pressure_rr=rr,
        ))

    return trucks


# ── Main ───────────────────────────────────────────────────────────────────────

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    existing = db.query(Truck).count()
    if existing > 0:
        print(f"Database already contains {existing} trucks. Drop fleet.db to re-seed.")
        db.close()
        return

    print("Seeding 60 trucks …")
    trucks = build_trucks()

    for truck in trucks:
        db.add(truck)
        # Fuel logs
        for log in fuel_logs_for(truck.truck_id, count=random.randint(6, 14)):
            db.add(log)
        # Maintenance history
        for evt in maintenance_events_for(
            truck.truck_id,
            truck.current_mileage,
            count=random.randint(2, 5),
            last_service_days_ago=max(
                1, int((date.today() - truck.last_maintenance_date).days)
                if truck.last_maintenance_date else 30,
            ),
        ):
            db.add(evt)

    db.commit()
    db.close()

    print("Done — 60 trucks, fuel logs, and maintenance events inserted.")
    print("Alert distribution:")
    print("  TRK-001..005  → LOW TIRE PRESSURE")
    print("  TRK-006..009  → LOW OIL RESERVE")
    print("  TRK-010..015  → OVERDUE MAINTENANCE")
    print("  TRK-050..057  → In Maintenance")
    print("  TRK-058..060  → Out of Service")


if __name__ == "__main__":
    seed()
