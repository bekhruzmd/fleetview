from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List
import uuid

from ..database import get_db
from ..models import FuelLog, Truck
from ..schemas import FuelLogOut, FuelLogCreate, CheapestStation

router = APIRouter(tags=["fuel"])


@router.get("/trucks/{truck_id}/fuel-logs", response_model=List[FuelLogOut])
def get_fuel_logs(
    truck_id: str,
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    return (
        db.query(FuelLog)
        .filter(FuelLog.truck_id == truck_id)
        .order_by(FuelLog.date.desc())
        .limit(limit)
        .all()
    )


@router.post("/trucks/{truck_id}/fuel-logs", response_model=FuelLogOut, status_code=201)
def add_fuel_log(
    truck_id: str,
    payload: FuelLogCreate,
    db: Session = Depends(get_db),
):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")

    log = FuelLog(
        transaction_id=str(uuid.uuid4()),
        truck_id=truck_id,
        date=payload.date or datetime.utcnow(),
        gallons_pumped=payload.gallons_pumped,
        price_per_gallon=payload.price_per_gallon,
        station_name=payload.station_name,
        station_location=payload.station_location,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.get("/fuel/cheapest-stations", response_model=List[CheapestStation])
def cheapest_stations(
    days: int = Query(30, description="Look-back window in days"),
    db: Session = Depends(get_db),
):
    cutoff = datetime.utcnow() - timedelta(days=days)

    rows = (
        db.query(
            FuelLog.station_name,
            FuelLog.station_location,
            func.avg(FuelLog.price_per_gallon).label("avg_price"),
            func.count(FuelLog.transaction_id).label("tx_count"),
            func.max(FuelLog.date).label("last_seen"),
        )
        .filter(FuelLog.date >= cutoff)
        .group_by(FuelLog.station_name, FuelLog.station_location)
        .order_by("avg_price")
        .all()
    )

    results = []
    for row in rows:
        latest = (
            db.query(FuelLog.price_per_gallon)
            .filter(
                FuelLog.station_name == row.station_name,
                FuelLog.station_location == row.station_location,
                FuelLog.date >= cutoff,
            )
            .order_by(FuelLog.date.desc())
            .first()
        )
        results.append(
            CheapestStation(
                station_name=row.station_name,
                station_location=row.station_location,
                avg_price_per_gallon=round(float(row.avg_price), 3),
                latest_price=float(latest[0]) if latest else float(row.avg_price),
                transaction_count=row.tx_count,
                last_seen=row.last_seen,
            )
        )
    return results
