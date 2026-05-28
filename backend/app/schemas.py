from pydantic import BaseModel, computed_field
from datetime import date, datetime
from typing import Optional, List, Literal


TruckStatus = Literal["active", "maintenance", "out_of_service"]


# ── Truck ──────────────────────────────────────────────────────────────────────

class TruckSummary(BaseModel):
    model_config = {"from_attributes": True}

    truck_id: str
    license_plate: str
    model: str
    year: int
    status: str
    current_mileage: float
    mileage_at_last_service: float
    last_maintenance_date: Optional[date] = None
    last_oil_check_date: Optional[date] = None
    oil_reserve_level_pct: float
    tire_pressure_fl: float
    tire_pressure_fr: float
    tire_pressure_rl: float
    tire_pressure_rr: float

    @computed_field
    @property
    def tire_pressure(self) -> dict:
        return {
            "fl": self.tire_pressure_fl,
            "fr": self.tire_pressure_fr,
            "rl": self.tire_pressure_rl,
            "rr": self.tire_pressure_rr,
        }

    @computed_field
    @property
    def miles_since_service(self) -> float:
        return round(self.current_mileage - self.mileage_at_last_service, 1)

    @computed_field
    @property
    def has_low_tire_pressure(self) -> bool:
        return any(p < 85 for p in [
            self.tire_pressure_fl, self.tire_pressure_fr,
            self.tire_pressure_rl, self.tire_pressure_rr,
        ])

    @computed_field
    @property
    def has_low_oil(self) -> bool:
        return self.oil_reserve_level_pct < 15.0


class TruckDetail(TruckSummary):
    fuel_logs: List["FuelLogOut"] = []
    maintenance_events: List["MaintenanceEventOut"] = []


# ── Fuel ───────────────────────────────────────────────────────────────────────

class FuelLogOut(BaseModel):
    model_config = {"from_attributes": True}

    transaction_id: str
    truck_id: str
    date: datetime
    gallons_pumped: float
    price_per_gallon: float
    station_name: str
    station_location: str

    @computed_field
    @property
    def total_cost(self) -> float:
        return round(self.gallons_pumped * self.price_per_gallon, 2)


class FuelLogCreate(BaseModel):
    gallons_pumped: float
    price_per_gallon: float
    station_name: str
    station_location: str
    date: Optional[datetime] = None


class CheapestStation(BaseModel):
    station_name: str
    station_location: str
    avg_price_per_gallon: float
    latest_price: float
    transaction_count: int
    last_seen: datetime


# ── Maintenance ────────────────────────────────────────────────────────────────

class MaintenanceEventOut(BaseModel):
    model_config = {"from_attributes": True}

    event_id: str
    truck_id: str
    event_date: date
    event_type: str
    mileage_at_event: float
    notes: Optional[str] = None


class MaintenanceEventCreate(BaseModel):
    event_date: date
    event_type: str
    mileage_at_event: float
    notes: Optional[str] = None


# ── Telemetry ──────────────────────────────────────────────────────────────────

class TelemetryUpdate(BaseModel):
    oil_reserve_level_pct: Optional[float] = None
    tire_pressure_fl: Optional[float] = None
    tire_pressure_fr: Optional[float] = None
    tire_pressure_rl: Optional[float] = None
    tire_pressure_rr: Optional[float] = None
    current_mileage: Optional[float] = None


# ── Dashboard ──────────────────────────────────────────────────────────────────

class DashboardSummary(BaseModel):
    total_trucks: int
    active_trucks: int
    maintenance_trucks: int
    out_of_service_trucks: int
    low_tire_pressure_count: int
    low_oil_count: int
    overdue_maintenance_count: int
    avg_fuel_price_last_30_days: Optional[float]
    cheapest_station: Optional[CheapestStation]
