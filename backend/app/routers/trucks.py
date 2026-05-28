from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import Truck
from ..schemas import TruckSummary, TruckDetail

router = APIRouter(prefix="/trucks", tags=["trucks"])


@router.get("", response_model=List[TruckSummary])
def list_trucks(
    status: Optional[str] = Query(None, description="Filter by status"),
    db: Session = Depends(get_db),
):
    q = db.query(Truck)
    if status:
        q = q.filter(Truck.status == status)
    return q.order_by(Truck.truck_id).all()


@router.get("/{truck_id}", response_model=TruckDetail)
def get_truck(truck_id: str, db: Session = Depends(get_db)):
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    return truck


@router.patch("/{truck_id}/status")
def update_status(truck_id: str, status: str, db: Session = Depends(get_db)):
    valid = {"active", "maintenance", "out_of_service"}
    if status not in valid:
        raise HTTPException(status_code=400, detail=f"status must be one of {valid}")
    truck = db.query(Truck).filter(Truck.truck_id == truck_id).first()
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    truck.status = status
    db.commit()
    db.refresh(truck)
    return {"truck_id": truck_id, "status": status}
