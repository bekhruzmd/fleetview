import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Truck,
  Activity,
  Wrench,
  XCircle,
  Wind,
  Droplets,
  CalendarClock,
} from "lucide-react";
import { api } from "../api/client";
import MetricCard from "../components/MetricCard";
import AlertCard from "../components/AlertCard";
import type { Truck as TruckType, DashboardSummary } from "../types";

type SortKey = "id" | "status" | "oil" | "mileage";

const STATUS_DOT: Record<string, string> = {
  active: "bg-emerald-500",
  maintenance: "bg-amber-400",
  out_of_service: "bg-red-500",
};

export default function Overview() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trucks, setTrucks] = useState<TruckType[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("id");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getSummary(), api.getTrucks()])
      .then(([s, t]) => {
        setSummary(s);
        setTrucks(t);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = trucks
    .filter((t) => filter === "all" || t.status === filter)
    .sort((a, b) => {
      if (sort === "id") return a.truck_id.localeCompare(b.truck_id);
      if (sort === "status") return a.status.localeCompare(b.status);
      if (sort === "oil") return a.oil_reserve_level_pct - b.oil_reserve_level_pct;
      if (sort === "mileage") return b.current_mileage - a.current_mileage;
      return 0;
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Loading fleet data…
      </div>
    );
  }

  return (
    <div className="p-7 max-w-screen-xl">
      <h1 className="text-2xl font-bold text-slate-800 mb-1">Fleet Overview</h1>
      <p className="text-sm text-slate-400 mb-6">
        {summary?.total_trucks} vehicles · live operational status
      </p>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Total Fleet"
          value={summary?.total_trucks ?? "—"}
          icon={Truck}
          color="slate"
          sub="registered vehicles"
        />
        <MetricCard
          label="Active"
          value={summary?.active_trucks ?? "—"}
          icon={Activity}
          color="emerald"
          sub="on the road"
        />
        <MetricCard
          label="In Maintenance"
          value={summary?.maintenance_trucks ?? "—"}
          icon={Wrench}
          color="amber"
          sub="in service bays"
        />
        <MetricCard
          label="Out of Service"
          value={summary?.out_of_service_trucks ?? "—"}
          icon={XCircle}
          color="red"
          sub="not operational"
        />
      </div>

      {/* Alert row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <AlertCard
          label="Low Tire Pressure"
          count={summary?.low_tire_pressure_count ?? 0}
          icon={Wind}
        />
        <AlertCard
          label="Low Oil Reserve"
          count={summary?.low_oil_count ?? 0}
          icon={Droplets}
        />
        <AlertCard
          label="Overdue Maintenance"
          count={summary?.overdue_maintenance_count ?? 0}
          icon={CalendarClock}
        />
      </div>

      {/* Fleet grid controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-sm font-semibold text-slate-700 mr-1">Fleet Registry</h2>
        <div className="flex gap-1 flex-wrap">
          {(["all", "active", "maintenance", "out_of_service"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1 text-xs rounded-full font-medium transition-colors ${
                filter === s
                  ? "bg-slate-800 text-white"
                  : "bg-white text-slate-500 border border-slate-200 hover:border-slate-400"
              }`}
            >
              {s === "all" ? "All" : s === "out_of_service" ? "Out of Service" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
          <span>Sort:</span>
          {(["id", "status", "oil", "mileage"] as SortKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setSort(k)}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                sort === k ? "text-slate-800 underline" : "hover:text-slate-700"
              }`}
            >
              {k === "oil" ? "Oil ↑" : k === "mileage" ? "Miles ↓" : k.charAt(0).toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Fleet grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {filtered.map((truck) => {
          const alerts = [
            truck.has_low_tire_pressure && "Tire",
            truck.has_low_oil && "Oil",
          ].filter(Boolean);

          return (
            <button
              key={truck.truck_id}
              onClick={() => navigate(`/trucks/${truck.truck_id}`)}
              className="bg-white rounded-lg border border-slate-100 p-3 text-left hover:border-slate-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 group-hover:text-slate-900">
                  {truck.truck_id}
                </span>
                <span
                  className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${STATUS_DOT[truck.status]}`}
                />
              </div>
              <p className="text-[10px] text-slate-400 truncate mb-1">
                {truck.model.split(" ").slice(0, 2).join(" ")}
              </p>
              <p className="text-[10px] text-slate-400">
                {(truck.current_mileage / 1000).toFixed(0)}k mi
              </p>
              {alerts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {(alerts as string[]).map((a) => (
                    <span
                      key={a}
                      className="bg-red-100 text-red-600 text-[9px] font-semibold px-1.5 py-0.5 rounded"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-slate-400 text-sm mt-8 text-center">
          No trucks match the selected filter.
        </p>
      )}
    </div>
  );
}
