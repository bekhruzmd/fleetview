import fleetData from "./fleet.json";
import type {
  Truck,
  TruckDetail,
  FuelLog,
  MaintenanceEvent,
  CheapestStation,
  DashboardSummary,
} from "../types";

const data = fleetData as {
  trucks: TruckDetail[];
  stations: CheapestStation[];
  summary: DashboardSummary;
};

export const staticApi = {
  getSummary: async (): Promise<DashboardSummary> => data.summary,

  getTrucks: async (status?: string): Promise<Truck[]> => {
    const trucks = data.trucks as unknown as Truck[];
    return status ? trucks.filter((t) => t.status === status) : trucks;
  },

  getTruck: async (id: string): Promise<TruckDetail> => {
    const truck = data.trucks.find((t) => t.truck_id === id);
    if (!truck) throw new Error(`Truck ${id} not found`);
    return truck;
  },

  updateTelemetry: async (id: string): Promise<Truck> => {
    const truck = data.trucks.find((t) => t.truck_id === id);
    if (!truck) throw new Error("Not found");
    return truck as unknown as Truck;
  },

  updateStatus: async (id: string, status: string) => ({ truck_id: id, status }),

  getFuelLogs: async (truckId: string): Promise<FuelLog[]> =>
    data.trucks.find((t) => t.truck_id === truckId)?.fuel_logs ?? [],

  addFuelLog: async (): Promise<FuelLog> => {
    throw new Error("Read-only demo");
  },

  getCheapestStations: async (): Promise<CheapestStation[]> => data.stations,

  getMaintenance: async (truckId: string): Promise<MaintenanceEvent[]> =>
    data.trucks.find((t) => t.truck_id === truckId)?.maintenance_events ?? [],

  addMaintenance: async (): Promise<MaintenanceEvent> => {
    throw new Error("Read-only demo");
  },
};
