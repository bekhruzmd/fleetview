from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Truck
from ..schemas import TelemetryUpdate, TruckSummary

router = APIRouter(prefix="/trucks", tags=["telemetry"])


@router.patch("/{truck_id}/telemetry", response_model=TruckSummary)
def update_telemetry(
    truck_id: str,
    payload: TelemetryUpdate,
    db: Session = Depends(get_db),
):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")

    updates = payload.model_dump(exclude_none=True)
    for field, value in updates.items():
        setattr(truck, field, value)

    db.commit()
    db.refresh(truck)
    return truck
