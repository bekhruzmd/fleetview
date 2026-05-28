import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, Activity, Wrench, XCircle, Wind, Droplets, CalendarClock, Plus, Pencil, Trash2, RotateCcw } from "lucide-react";
import { useFleet } from "../context/FleetContext";
import type { TruckFormData } from "../context/FleetContext";
import MetricCard from "../components/MetricCard";
import AlertCard from "../components/AlertCard";
import TruckFormModal from "../components/TruckFormModal";
import ConfirmModal from "../components/ConfirmModal";
import type { TruckStatus, TruckDetail } from "../types";

type FilterKey = "all" | TruckStatus;
type SortKey = "id" | "status" | "oil" | "mileage";

const STATUS_BAR: Record<string, string> = {
  active: "bg-emerald-500",
  maintenance: "bg-amber-400",
  out_of_service: "bg-red-500",
};

export default function Overview() {
  const { trucks, summary, addTruck, updateTruck, deleteTruck, resetToSample } = useFleet();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("id");
  const [addOpen, setAddOpen] = useState(false);
  const [editTruck, setEditTruck] = useState<TruckDetail | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const navigate = useNavigate();

  const filtered = trucks
    .filter(t => filter === "all" || t.status === filter)
    .sort((a, b) => {
      if (sort === "id")      return a.truck_id.localeCompare(b.truck_id);
      if (sort === "status")  return a.status.localeCompare(b.status);
      if (sort === "oil")     return a.oil_reserve_level_pct - b.oil_reserve_level_pct;
      if (sort === "mileage") return b.current_mileage - a.current_mileage;
      return 0;
    });

  return (
    <div className="p-4 md:p-8 max-w-screen-xl">
      {/* Page header */}
      <div className="flex items-start justify-between flex-wrap gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Fleet Overview</h1>
          <p className="text-sm text-gray-400 mt-1">{summary.total_trucks} vehicles · live operational status</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setResetOpen(true)}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded-xl hover:border-gray-400 hover:text-gray-700 transition-all"
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gray-900 rounded-xl hover:bg-gray-700 transition-colors"
          >
            <Plus size={15} /> Add Truck
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <MetricCard label="Total Fleet"    value={summary.total_trucks}          icon={Truck}    color="slate"   sub="registered vehicles" />
        <MetricCard label="Active"         value={summary.active_trucks}         icon={Activity} color="emerald" sub="on the road" />
        <MetricCard label="In Maintenance" value={summary.maintenance_trucks}    icon={Wrench}   color="amber"   sub="in service bays" />
        <MetricCard label="Out of Service" value={summary.out_of_service_trucks} icon={XCircle}  color="red"     sub="not operational" />
      </div>

      {/* Alert row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <AlertCard label="Low Tire Pressure"   count={summary.low_tire_pressure_count}    icon={Wind} />
        <AlertCard label="Low Oil Reserve"     count={summary.low_oil_count}              icon={Droplets} />
        <AlertCard label="Overdue Maintenance" count={summary.overdue_maintenance_count}  icon={CalendarClock} />
      </div>

      {/* Fleet grid controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-sm font-semibold text-gray-700">Fleet Registry</h2>
        <span className="text-gray-300">·</span>
        <div className="flex gap-1.5 flex-wrap">
          {(["all", "active", "maintenance", "out_of_service"] as FilterKey[]).map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`pill-btn ${filter === s ? "pill-btn-active" : "pill-btn-inactive"}`}
            >
              {s === "all" ? `All (${trucks.length})`
                : s === "out_of_service" ? `Out of Service (${summary.out_of_service_trucks})`
                : `${s.charAt(0).toUpperCase() + s.slice(1)} (${s === "active" ? summary.active_trucks : summary.maintenance_trucks})`}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-gray-400">
          <span className="font-medium">Sort:</span>
          {(["id","status","oil","mileage"] as SortKey[]).map(k => (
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
        {filtered.map(truck => {
          const alerts = ([
            truck.has_low_tire_pressure && "Tire",
            truck.has_low_oil && "Oil",
          ] as (string | false)[]).filter(Boolean) as string[];

          return (
            <div
              key={truck.truck_id}
              className="relative bg-white rounded-2xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-lg hover:shadow-gray-100 transition-all duration-150 group"
            >
              {/* Status stripe */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${STATUS_BAR[truck.status]}`} />

              {/* Action buttons — appear on hover */}
              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button
                  onClick={e => { e.stopPropagation(); setEditTruck(truck); }}
                  className="p-1.5 bg-white rounded-lg border border-gray-200 hover:border-gray-400 shadow-sm transition-all"
                  title="Edit"
                >
                  <Pencil size={11} className="text-gray-500" />
                </button>
                <button
                  onClick={e => { e.stopPropagation(); setDeletingId(truck.truck_id); }}
                  className="p-1.5 bg-white rounded-lg border border-gray-200 hover:border-red-400 shadow-sm transition-all"
                  title="Delete"
                >
                  <Trash2 size={11} className="text-gray-500 hover:text-red-500" />
                </button>
              </div>

              {/* Card content */}
              <button
                onClick={() => navigate(`/trucks/${truck.truck_id}`)}
                className="w-full p-4 pl-5 text-left"
              >
                <p className="text-xs font-bold text-gray-800 mb-1 pr-10">{truck.truck_id}</p>
                <p className="text-[10px] text-gray-400 truncate leading-tight mb-1.5">
                  {truck.model.split(" ").slice(0, 2).join(" ")} '{String(truck.year).slice(2)}
                </p>
                <p className="text-[11px] text-gray-500 font-medium">
                  {(truck.current_mileage / 1000).toFixed(0)}k mi
                </p>
                {alerts.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {alerts.map(a => (
                      <span key={a} className="bg-red-100 text-red-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full">{a}</span>
                    ))}
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Truck size={32} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No trucks match this filter.</p>
        </div>
      )}

      {/* Modals */}
      {addOpen && (
        <TruckFormModal
          existingIds={trucks.map(t => t.truck_id)}
          onSave={data => { addTruck(data); setAddOpen(false); }}
          onClose={() => setAddOpen(false)}
        />
      )}
      {editTruck && (
        <TruckFormModal
          truck={editTruck}
          existingIds={trucks.map(t => t.truck_id)}
          onSave={(data: TruckFormData) => { updateTruck(editTruck.truck_id, data); setEditTruck(null); }}
          onClose={() => setEditTruck(null)}
        />
      )}
      {deletingId && (
        <ConfirmModal
          title="Remove Truck"
          message={`Remove ${deletingId} from the fleet? This cannot be undone.`}
          confirmLabel="Remove"
          onConfirm={() => { deleteTruck(deletingId); setDeletingId(null); }}
          onClose={() => setDeletingId(null)}
        />
      )}
      {resetOpen && (
        <ConfirmModal
          title="Reset to Sample Data"
          message="This will discard all your changes and restore the original 10 sample trucks."
          confirmLabel="Reset"
          onConfirm={() => { resetToSample(); setResetOpen(false); }}
          onClose={() => setResetOpen(false)}
        />
      )}
    </div>
  );
}
