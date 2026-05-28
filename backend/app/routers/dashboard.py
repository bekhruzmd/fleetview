from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from datetime import datetime, timedelta, date

from ..database import get_db
from ..models import Truck, FuelLog
from ..schemas import DashboardSummary, CheapestStation

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

LOW_TIRE_PSI = 85.0
LOW_OIL_PCT = 15.0
OVERDUE_DAYS = 90
OVERDUE_MILES = 12_000


@router.get("/summary", response_model=DashboardSummary)
def get_summary(db: Session = Depends(get_db)):
    today = date.today()
    cutoff_date = today - timedelta(days=OVERDUE_DAYS)
    cutoff_dt = datetime.utcnow() - timedelta(days=30)

    # Status counts
    rows = db.query(Truck.status, func.count(Truck.truck_id)).group_by(Truck.status).all()
    counts: dict = {r[0]: r[1] for r in rows}

    # Alert counts
    low_tire = db.query(func.count(Truck.truck_id)).filter(
        or_(
            Truck.tire_pressure_fl < LOW_TIRE_PSI,
            Truck.tire_pressure_fr < LOW_TIRE_PSI,
            Truck.tire_pressure_rl < LOW_TIRE_PSI,
            Truck.tire_pressure_rr < LOW_TIRE_PSI,
        )
    ).scalar() or 0

    low_oil = db.query(func.count(Truck.truck_id)).filter(
        Truck.oil_reserve_level_pct < LOW_OIL_PCT
    ).scalar() or 0

    overdue = db.query(func.count(Truck.truck_id)).filter(
        or_(
            Truck.last_maintenance_date < cutoff_date,
            (Truck.current_mileage - Truck.mileage_at_last_service) > OVERDUE_MILES,
        )
    ).scalar() or 0

    # Average fuel price last 30 days
    avg_price = db.query(func.avg(FuelLog.price_per_gallon)).filter(
        FuelLog.date >= cutoff_dt
    ).scalar()

    # Cheapest station last 30 days
    station_row = (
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
        .first()
    )

    cheapest = None
    if station_row:
        latest_log = (
            db.query(FuelLog.price_per_gallon)
            .filter(
                FuelLog.station_name == station_row.station_name,
                FuelLog.station_location == station_row.station_location,
                FuelLog.date >= cutoff_dt,
            )
            .order_by(FuelLog.date.desc())
            .first()
        )
        cheapest = CheapestStation(
            station_name=station_row.station_name,
            station_location=station_row.station_location,
            avg_price_per_gallon=round(float(station_row.avg_price), 3),
            latest_price=float(latest_log[0]) if latest_log else float(station_row.avg_price),
            transaction_count=station_row.tx_count,
            last_seen=station_row.last_seen,
        )

    return DashboardSummary(
        total_trucks=sum(counts.values()),
        active_trucks=counts.get("active", 0),
        maintenance_trucks=counts.get("maintenance", 0),
        out_of_service_trucks=counts.get("out_of_service", 0),
        low_tire_pressure_count=int(low_tire),
        low_oil_count=int(low_oil),
        overdue_maintenance_count=int(overdue),
        avg_fuel_price_last_30_days=round(float(avg_price), 3) if avg_price else None,
        cheapest_station=cheapest,
    )
