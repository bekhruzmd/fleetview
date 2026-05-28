import React, { createContext, useContext, useState, useEffect } from "react";
import type { TruckDetail, CheapestStation, DashboardSummary } from "../types";
import sampleData from "../data/fleet-sample.json";

const IS_STATIC = import.meta.env.VITE_STATIC === "true";
const STORAGE_KEY = "fleetview_trucks_v1";

export interface TruckFormData {
  truck_id: string;
  license_plate: string;
  model: string;
  year: number;
  status: string;
  current_mileage: number;
  mileage_at_last_service: number;
  last_maintenance_date: string;
  last_oil_check_date: string;
  oil_reserve_level_pct: number;
  tire_pressure_fl: number;
  tire_pressure_fr: number;
  tire_pressure_rl: number;
  tire_pressure_rr: number;
}

interface FleetContextType {
  trucks: TruckDetail[];
  stations: CheapestStation[];
  summary: DashboardSummary;
  loading: boolean;
  addTruck: (data: TruckFormData) => void;
  updateTruck: (id: string, data: TruckFormData) => void;
  deleteTruck: (id: string) => void;
  resetToSample: () => void;
}

function deriveTruck(base: TruckDetail, data: TruckFormData): TruckDetail {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hasTire = [data.tire_pressure_fl, data.tire_pressure_fr, data.tire_pressure_rl, data.tire_pressure_rr].some(p => p < 85);
  const miles = data.current_mileage - data.mileage_at_last_service;
  return {
    ...base,
    ...data,
    status: data.status as TruckDetail["status"],
    miles_since_service: Math.max(0, miles),
    has_low_tire_pressure: hasTire,
    has_low_oil: data.oil_reserve_level_pct < 15,
    tire_pressure: {
      fl: data.tire_pressure_fl,
      fr: data.tire_pressure_fr,
      rl: data.tire_pressure_rl,
      rr: data.tire_pressure_rr,
    },
  };
}

function computeSummary(trucks: TruckDetail[]): DashboardSummary {
  const counts: Record<string, number> = {};
  for (const t of trucks) counts[t.status] = (counts[t.status] ?? 0) + 1;
  return {
    total_trucks: trucks.length,
    active_trucks: counts.active ?? 0,
    maintenance_trucks: counts.maintenance ?? 0,
    out_of_service_trucks: counts.out_of_service ?? 0,
    low_tire_pressure_count: trucks.filter(t => t.has_low_tire_pressure).length,
    low_oil_count: trucks.filter(t => t.has_low_oil).length,
    overdue_maintenance_count: trucks.filter(t => t.miles_since_service > 12000).length,
    avg_fuel_price_last_30_days: (sampleData.summary as DashboardSummary).avg_fuel_price_last_30_days,
    cheapest_station: (sampleData.summary as DashboardSummary).cheapest_station,
  };
}

const FleetContext = createContext<FleetContextType | null>(null);

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [trucks, setTrucks] = useState<TruckDetail[]>(() => {
    if (!IS_STATIC) return sampleData.trucks as TruckDetail[];
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : (sampleData.trucks as TruckDetail[]);
  });

  const [loading] = useState(false);

  useEffect(() => {
    if (IS_STATIC) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trucks));
    }
  }, [trucks]);

  const addTruck = (data: TruckFormData) => {
    const blank: TruckDetail = {
      truck_id: data.truck_id,
      license_plate: data.license_plate,
      model: data.model,
      year: data.year,
      status: data.status as any,
      current_mileage: data.current_mileage,
      mileage_at_last_service: data.mileage_at_last_service,
      miles_since_service: 0,
      last_maintenance_date: data.last_maintenance_date || null,
      last_oil_check_date: data.last_oil_check_date || null,
      oil_reserve_level_pct: data.oil_reserve_level_pct,
      tire_pressure_fl: data.tire_pressure_fl,
      tire_pressure_fr: data.tire_pressure_fr,
      tire_pressure_rl: data.tire_pressure_rl,
      tire_pressure_rr: data.tire_pressure_rr,
      tire_pressure: { fl: data.tire_pressure_fl, fr: data.tire_pressure_fr, rl: data.tire_pressure_rl, rr: data.tire_pressure_rr },
      has_low_tire_pressure: false,
      has_low_oil: false,
      fuel_logs: [],
      maintenance_events: [],
    };
    setTrucks(prev => [...prev, deriveTruck(blank, data)]);
  };

  const updateTruck = (id: string, data: TruckFormData) => {
    setTrucks(prev =>
      prev.map(t => t.truck_id === id ? deriveTruck(t, data) : t)
    );
  };

  const deleteTruck = (id: string) => {
    setTrucks(prev => prev.filter(t => t.truck_id !== id));
  };

  const resetToSample = () => {
    localStorage.removeItem(STORAGE_KEY);
    setTrucks(sampleData.trucks as TruckDetail[]);
  };

  return (
    <FleetContext.Provider value={{
      trucks,
      stations: sampleData.stations as CheapestStation[],
      summary: computeSummary(trucks),
      loading,
      addTruck,
      updateTruck,
      deleteTruck,
      resetToSample,
    }}>
      {children}
    </FleetContext.Provider>
  );
}

export function useFleet() {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error("useFleet must be used within FleetProvider");
  return ctx;
}
