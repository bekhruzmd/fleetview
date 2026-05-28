import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, Activity, Wrench, XCircle, Wind, Droplets, CalendarClock } from "lucide-react";
import { api } from "../api/client";
import MetricCard from "../components/MetricCard";
import AlertCard from "../components/AlertCard";
import TruckStatusBadge from "../components/TruckStatusBadge";
import type { Truck as TruckType, DashboardSummary, TruckStatus } from "../types";

type FilterKey = "all" | TruckStatus;
type SortKey = "id" | "status" | "oil" | "mileage";

const STATUS_BAR: Record<string, string> = {
  active: "bg-emerald-500",
  maintenance: "bg-amber-400",
  out_of_service: "bg-red-500",
};

export default function Overview() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trucks, setTrucks] = useState<TruckType[]>([]);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("id");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getSummary(), api.getTrucks()])
      .then(([s, t]) => { setSummary(s); setTrucks(t); })
      .finally(() => setLoading(false));
  }, []);

  const filtered = trucks
    .filter((t) => filter === "all" || t.status === filter)
    .sort((a, b) => {
      if (sort === "id")      return a.truck_id.localeCompare(b.truck_id);
      if (sort === "status")  return a.status.localeCompare(b.status);
      if (sort === "oil")     return a.oil_reserve_level_pct - b.oil_reserve_level_pct;
      if (sort === "mileage") return b.current_mileage - a.current_mileage;
      return 0;
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-gray-200 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-400">Loading fleet data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-screen-xl">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Fleet Overview</h1>
        <p className="text-sm text-gray-400 mt-1">
          {summary?.total_trucks} vehicles · live operational status
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <MetricCard label="Total Fleet"     value={summary?.total_trucks ?? "—"}      icon={Truck}    color="slate"   sub="registered vehicles" />
        <MetricCard label="Active"          value={summary?.active_trucks ?? "—"}     icon={Activity} color="emerald" sub="on the road"          />
        <MetricCard label="In Maintenance"  value={summary?.maintenance_trucks ?? "—"}    icon={Wrench}   color="amber"  sub="in service bays"      />
        <MetricCard label="Out of Service"  value={summary?.out_of_service_trucks ?? "—"} icon={XCircle}  color="red"    sub="not operational"      />
      </div>

      {/* Alert row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <AlertCard label="Low Tire Pressure"   count={summary?.low_tire_pressure_count ?? 0} icon={Wind}          />
        <AlertCard label="Low Oil Reserve"     count={summary?.low_oil_count ?? 0}           icon={Droplets}      />
        <AlertCard label="Overdue Maintenance" count={summary?.overdue_maintenance_count ?? 0} icon={CalendarClock} />
      </div>

      {/* Fleet grid header */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-sm font-semibold text-gray-700">Fleet Registry</h2>
        <span className="text-gray-300">·</span>
        <div className="flex gap-1.5 flex-wrap">
          {(["all", "active", "maintenance", "out_of_service"] as FilterKey[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`pill-btn ${filter === s ? "pill-btn-active" : "pill-btn-inactive"}`}
            >
              {s === "all" ? "All" : s === "out_of_service" ? "Out of Service" : s.charAt(0).toUpperCase() + s.slice(1)}
              {s !== "all" && (
                <span className="ml-1 opacity-60">
                  {s === "active" ? summary?.active_trucks
                    : s === "maintenance" ? summary?.maintenance_trucks
                    : summary?.out_of_service_trucks}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-gray-400">
          <span className="font-medium">Sort:</span>
          {(["id", "status", "oil", "mileage"] as SortKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setSort(k)}
              className={`font-medium transition-colors ${sort === k ? "text-gray-900 underline underline-offset-2" : "hover:text-gray-600"}`}
            >
              {k === "oil" ? "Oil ↑" : k === "mileage" ? "Miles ↓" : k.charAt(0).toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Fleet grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {filtered.map((truck) => {
          const alerts = (
            [
              truck.has_low_tire_pressure && "Tire",
              truck.has_low_oil && "Oil",
            ] as (string | false)[]
          ).filter(Boolean) as string[];

          return (
            <button
              key={truck.truck_id}
              onClick={() => navigate(`/trucks/${truck.truck_id}`)}
              className="relative bg-white rounded-2xl border border-gray-200 p-4 text-left hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-lg hover:shadow-gray-100 transition-all duration-150 overflow-hidden group"
            >
              {/* Status stripe */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${STATUS_BAR[truck.status]}`} />

              <div className="pl-2">
                <p className="text-xs font-bold text-gray-800 group-hover:text-gray-900 mb-1">
                  {truck.truck_id}
                </p>
                <p className="text-[10px] text-gray-400 truncate leading-tight mb-1.5">
                  {truck.model.split(" ").slice(0, 2).join(" ")} '{String(truck.year).slice(2)}
                </p>
                <p className="text-[11px] text-gray-500 font-medium">
                  {(truck.current_mileage / 1000).toFixed(0)}k mi
                </p>
                {alerts.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {alerts.map((a) => (
                      <span key={a} className="bg-red-100 text-red-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Truck size={32} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No trucks match this filter.</p>
        </div>
      )}
    </div>
  );
}
