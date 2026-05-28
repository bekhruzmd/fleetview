import { staticApi } from "../data/staticClient";
import type {
  Truck,
  TruckDetail,
  FuelLog,
  MaintenanceEvent,
  CheapestStation,
  DashboardSummary,
} from "../types";

const IS_STATIC = import.meta.env.VITE_STATIC === "true";

const BASE = "/api";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return res.json();
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} → ${res.status}`);
  return res.json();
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} → ${res.status}`);
  return res.json();
}

const liveApi = {
  getSummary: () => get<DashboardSummary>("/dashboard/summary"),
  getTrucks: (status?: string) =>
    get<Truck[]>(`/trucks${status ? `?status=${status}` : ""}`),
  getTruck: (id: string) => get<TruckDetail>(`/trucks/${id}`),
  updateTelemetry: (id: string, data: Record<string, number>) =>
    patch<Truck>(`/trucks/${id}/telemetry`, data),
  updateStatus: (id: string, status: string) =>
    patch<{ truck_id: string; status: string }>(`/trucks/${id}/status?status=${status}`, {}),
  getFuelLogs: (truckId: string) =>
    get<FuelLog[]>(`/trucks/${truckId}/fuel-logs`),
  addFuelLog: (truckId: string, data: object) =>
    post<FuelLog>(`/trucks/${truckId}/fuel-logs`, data),
  getCheapestStations: (days = 30) =>
    get<CheapestStation[]>(`/fuel/cheapest-stations?days=${days}`),
  getMaintenance: (truckId: string) =>
    get<MaintenanceEvent[]>(`/trucks/${truckId}/maintenance`),
  addMaintenance: (truckId: string, data: object) =>
    post<MaintenanceEvent>(`/trucks/${truckId}/maintenance`, data),
};

export const api = IS_STATIC ? staticApi : liveApi;
