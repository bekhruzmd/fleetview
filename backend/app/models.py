from sqlalchemy import Column, String, Float, Integer, Date, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime

from .database import Base


class Truck(Base):
    __tablename__ = "trucks"

    truck_id = Column(String, primary_key=True)          # TRK-001 … TRK-060
    license_plate = Column(String, unique=True, nullable=False)
    model = Column(String, nullable=False)
    year = Column(Integer, nullable=False)
    status = Column(String, nullable=False, default="active")   # active | maintenance | out_of_service

    current_mileage = Column(Float, nullable=False)
    mileage_at_last_service = Column(Float, nullable=False)
    last_maintenance_date = Column(Date, nullable=True)
    last_oil_check_date = Column(Date, nullable=True)
    oil_reserve_level_pct = Column(Float, nullable=False, default=100.0)

    # Per-wheel tire pressure (PSI)
    tire_pressure_fl = Column(Float, nullable=False, default=105.0)
    tire_pressure_fr = Column(Float, nullable=False, default=105.0)
    tire_pressure_rl = Column(Float, nullable=False, default=100.0)
    tire_pressure_rr = Column(Float, nullable=False, default=100.0)

    fuel_logs = relationship(
        "FuelLog", back_populates="truck", cascade="all, delete-orphan",
        order_by="FuelLog.date.desc()",
    )
    maintenance_events = relationship(
        "MaintenanceEvent", back_populates="truck", cascade="all, delete-orphan",
        order_by="MaintenanceEvent.event_date.desc()",
    )


class FuelLog(Base):
    __tablename__ = "fuel_logs"

    transaction_id = Column(String, primary_key=True)
    truck_id = Column(String, ForeignKey("trucks.truck_id"), nullable=False)
    date = Column(DateTime, nullable=False, default=datetime.utcnow)
    gallons_pumped = Column(Float, nullable=False)
    price_per_gallon = Column(Float, nullable=False)
    station_name = Column(String, nullable=False)
    station_location = Column(String, nullable=False)

    truck = relationship("Truck", back_populates="fuel_logs")


class MaintenanceEvent(Base):
    __tablename__ = "maintenance_events"

    event_id = Column(String, primary_key=True)
    truck_id = Column(String, ForeignKey("trucks.truck_id"), nullable=False)
    event_date = Column(Date, nullable=False)
    event_type = Column(String, nullable=False)
    mileage_at_event = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)

    truck = relationship("Truck", back_populates="maintenance_events")
