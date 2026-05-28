export type TruckStatus = "active" | "maintenance" | "out_of_service";

export interface TirePressure {
  fl: number;
  fr: number;
  rl: number;
  rr: number;
}

export interface Truck {
  truck_id: string;
  license_plate: string;
  model: string;
  year: number;
  status: TruckStatus;
  current_mileage: number;
  mileage_at_last_service: number;
  miles_since_service: number;
  last_maintenance_date: string | null;
  last_oil_check_date: string | null;
  oil_reserve_level_pct: number;
  tire_pressure_fl: number;
  tire_pressure_fr: number;
  tire_pressure_rl: number;
  tire_pressure_rr: number;
  tire_pressure: TirePressure;
  has_low_tire_pressure: boolean;
  has_low_oil: boolean;
}

export interface FuelLog {
  transaction_id: string;
  truck_id: string;
  date: string;
  gallons_pumped: number;
  price_per_gallon: number;
  total_cost: number;
  station_name: string;
  station_location: string;
}

export interface MaintenanceEvent {
  event_id: string;
  truck_id: string;
  event_date: string;
  event_type: string;
  mileage_at_event: number;
  notes: string | null;
}

export interface TruckDetail extends Truck {
  fuel_logs: FuelLog[];
  maintenance_events: MaintenanceEvent[];
}

export interface CheapestStation {
  station_name: string;
  station_location: string;
  avg_price_per_gallon: number;
  latest_price: number;
  transaction_count: number;
  last_seen: string;
}

export interface DashboardSummary {
  total_trucks: number;
  active_trucks: number;
  maintenance_trucks: number;
  out_of_service_trucks: number;
  low_tire_pressure_count: number;
  low_oil_count: number;
  overdue_maintenance_count: number;
  avg_fuel_price_last_30_days: number | null;
  cheapest_station: CheapestStation | null;
}
