import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Gauge, Droplets, Wrench, Fuel, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import TruckStatusBadge from "../components/TruckStatusBadge";
import type { TruckDetail as TruckDetailType, TruckStatus } from "../types";

function PsiBar({ label, psi }: { label: string; psi: number }) {
  const isLow = psi < 85;
  const pct = Math.min((psi / 130) * 100, 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-400 font-medium">{label}</span>
        <span className={`text-xs font-bold ${isLow ? "text-red-600" : "text-gray-700"}`}>
          {psi.toFixed(1)} PSI
          {isLow && <span className="ml-1 text-red-500">⚠</span>}
        </span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${isLow ? "bg-red-400" : "bg-emerald-400"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function OilBar({ pct }: { pct: number }) {
  const isLow = pct < 15;
  const isWarn = pct < 30;
  const color = isLow ? "bg-red-400" : isWarn ? "bg-amber-400" : "bg-emerald-400";
  const text = isLow ? "text-red-600" : isWarn ? "text-amber-600" : "text-gray-700";
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-400 font-medium">Oil Reserve</span>
        <span className={`text-xs font-bold ${text}`}>
          {pct.toFixed(1)}%
          {isLow && <span className="ml-1">⚠</span>}
        </span>
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function fmt(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function TruckDetail() {
  const { truckId } = useParams<{ truckId: string }>();
  const navigate = useNavigate();
  const [truck, setTruck] = useState<TruckDetailType | null>(null);
  const [allIds, setAllIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTrucks().then((t) => setAllIds(t.map((x) => x.truck_id)));
  }, []);

  useEffect(() => {
    if (!truckId) return;
    setLoading(true);
    api.getTruck(truckId).then(setTruck).finally(() => setLoading(false));
  }, [truckId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-2 border-gray-200 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!truck) {
    return <div className="p-8 text-red-500 text-sm">Truck not found.</div>;
  }

  const overdueService =
    truck.miles_since_service > 12000 ||
    (truck.last_maintenance_date !== null &&
      (Date.now() - new Date(truck.last_maintenance_date).getTime()) / 86400000 > 90);

  return (
    <div className="p-8 max-w-5xl">
      {/* Back */}
      <button
        onClick={() => navigate("/overview")}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition-colors mb-6 font-medium"
      >
        <ArrowLeft size={13} /> Back to Overview
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-start gap-3 mb-8">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <select
              value={truckId}
              onChange={(e) => navigate(`/trucks/${e.target.value}`)}
              className="text-2xl font-bold text-gray-900 bg-transparent border-none outline-none cursor-pointer appearance-none tracking-tight"
            >
              {allIds.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
            <TruckStatusBadge status={truck.status as TruckStatus} />
            {truck.has_low_tire_pressure && (
              <span className="flex items-center gap-1 text-xs text-red-600 font-semibold">
                <AlertTriangle size={12} /> Low Tire
              </span>
            )}
            {truck.has_low_oil && (
              <span className="flex items-center gap-1 text-xs text-red-600 font-semibold">
                <AlertTriangle size={12} /> Low Oil
              </span>
            )}
            {overdueService && (
              <span className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                <AlertTriangle size={12} /> Overdue Service
              </span>
            )}
          </div>
          <p className="text-sm text-gray-400 font-medium">
            {truck.model} · {truck.year} · {truck.license_plate}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        {/* Telemetry */}
        <div className="card">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
              <Gauge size={14} className="text-gray-500" />
            </div>
            <h2 className="text-sm font-semibold text-gray-800">Real-time Telemetry</h2>
          </div>

          <div className="space-y-5">
            <OilBar pct={truck.oil_reserve_level_pct} />

            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
                Tire Pressure
              </p>
              <div className="grid grid-cols-2 gap-4">
                <PsiBar label="Front Left"  psi={truck.tire_pressure_fl} />
                <PsiBar label="Front Right" psi={truck.tire_pressure_fr} />
                <PsiBar label="Rear Left"   psi={truck.tire_pressure_rl} />
                <PsiBar label="Rear Right"  psi={truck.tire_pressure_rr} />
              </div>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-gray-100 grid grid-cols-2 gap-4">
            {[
              ["Current Mileage",     `${truck.current_mileage.toLocaleString()} mi`,         false],
              ["Miles Since Service", `${truck.miles_since_service.toLocaleString()} mi`,    overdueService],
              ["Last Maintenance",    fmt(truck.last_maintenance_date),                       false],
              ["Last Oil Check",      fmt(truck.last_oil_check_date),                         false],
            ].map(([label, val, warn]) => (
              <div key={label as string}>
                <p className="text-[11px] text-gray-400 font-medium">{label}</p>
                <p className={`text-sm font-semibold mt-0.5 ${warn ? "text-amber-600" : "text-gray-800"}`}>
                  {val}{warn ? " ⚠" : ""}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance history */}
        <div className="card">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
              <Wrench size={14} className="text-gray-500" />
            </div>
            <h2 className="text-sm font-semibold text-gray-800">Maintenance History</h2>
          </div>

          {truck.maintenance_events.length === 0 ? (
            <p className="text-sm text-gray-400">No records found.</p>
          ) : (
            <div className="space-y-3">
              {truck.maintenance_events.slice(0, 8).map((evt, i) => (
                <div key={evt.event_id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-gray-300 mt-1 flex-shrink-0" />
                    {i < Math.min(truck.maintenance_events.length, 8) - 1 && (
                      <div className="w-px flex-1 bg-gray-100 mt-1" />
                    )}
                  </div>
                  <div className="pb-3 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-gray-800">{evt.event_type}</span>
                      <span className="text-[10px] text-gray-400">{fmt(evt.event_date)}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {evt.mileage_at_event.toLocaleString()} mi{evt.notes ? ` · ${evt.notes}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fuel log */}
      <div className="card">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
            <Fuel size={14} className="text-gray-500" />
          </div>
          <h2 className="text-sm font-semibold text-gray-800">Fuel Log</h2>
        </div>

        {truck.fuel_logs.length === 0 ? (
          <p className="text-sm text-gray-400">No fuel records.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-100">
                  {["Date", "Station", "Location", "Gallons", "$/gal", "Total"].map((h, i) => (
                    <th key={h} className={`pb-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wide ${i >= 3 ? "text-right" : "text-left"}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {truck.fuel_logs.slice(0, 20).map((log) => (
                  <tr key={log.transaction_id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                    <td className="py-2.5 text-gray-400">{fmt(log.date)}</td>
                    <td className="py-2.5 font-medium text-gray-800">{log.station_name}</td>
                    <td className="py-2.5 text-gray-400">{log.station_location}</td>
                    <td className="py-2.5 text-right text-gray-700">{log.gallons_pumped.toFixed(1)}</td>
                    <td className="py-2.5 text-right font-bold text-gray-800">${log.price_per_gallon.toFixed(3)}</td>
                    <td className="py-2.5 text-right text-gray-600">${log.total_cost.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
