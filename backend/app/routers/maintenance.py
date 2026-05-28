from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import uuid

from ..database import get_db
from ..models import MaintenanceEvent, Truck
from ..schemas import MaintenanceEventOut, MaintenanceEventCreate

router = APIRouter(prefix="/trucks", tags=["maintenance"])


@router.get("/{truck_id}/maintenance", response_model=List[MaintenanceEventOut])
def get_maintenance_history(truck_id: str, db: Session = Depends(get_db)):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    return (
        db.query(MaintenanceEvent)
        .filter(MaintenanceEvent.truck_id == truck_id)
        .order_by(MaintenanceEvent.event_date.desc())
        .all()
    )


@router.post("/{truck_id}/maintenance", response_model=MaintenanceEventOut, status_code=201)
def add_maintenance_event(
    truck_id: str,
    payload: MaintenanceEventCreate,
    db: Session = Depends(get_db),
):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")

    event = MaintenanceEvent(
        event_id=str(uuid.uuid4()),
        truck_id=truck_id,
        event_date=payload.event_date,
        event_type=payload.event_type,
        mileage_at_event=payload.mileage_at_event,
        notes=payload.notes,
    )
    db.add(event)

    # Keep truck's maintenance fields in sync when it's a full service or oil change
    if payload.event_type in ("Full Service", "Oil Change"):
        truck.last_maintenance_date = payload.event_date
        truck.mileage_at_last_service = payload.mileage_at_event
    if payload.event_type in ("Oil Change", "Oil Check"):
        truck.last_oil_check_date = payload.event_date

    db.commit()
    db.refresh(event)
    return event
