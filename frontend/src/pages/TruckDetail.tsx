import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Gauge,
  Droplets,
  Wrench,
  Fuel,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { api } from "../api/client";
import TruckStatusBadge from "../components/TruckStatusBadge";
import type { TruckDetail as TruckDetailType } from "../types";

function PsiBar({ label, psi }: { label: string; psi: number }) {
  const normal = 105;
  const pct = Math.min((psi / 130) * 100, 100);
  const isLow = psi < 85;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-500">{label}</span>
        <span className={`font-semibold ${isLow ? "text-red-600" : "text-slate-700"}`}>
          {psi.toFixed(1)} PSI
          {isLow && <span className="ml-1 text-red-500">⚠</span>}
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${isLow ? "bg-red-400" : "bg-emerald-400"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function OilGauge({ pct }: { pct: number }) {
  const isLow = pct < 15;
  const isWarn = pct < 30;
  const color = isLow ? "bg-red-400" : isWarn ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-500">Oil Reserve</span>
        <span className={`font-semibold ${isLow ? "text-red-600" : isWarn ? "text-amber-600" : "text-slate-700"}`}>
          {pct.toFixed(1)}%
          {isLow && <span className="ml-1">⚠</span>}
        </span>
      </div>
      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function fmt(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtDt(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
    api.getTruck(truckId)
      .then(setTruck)
      .finally(() => setLoading(false));
  }, [truckId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Loading truck data…
      </div>
    );
  }

  if (!truck) {
    return (
      <div className="p-7">
        <p className="text-red-500">Truck not found.</p>
      </div>
    );
  }

  const overdueService =
    truck.miles_since_service > 12000 ||
    (truck.last_maintenance_date !== null &&
      (Date.now() - new Date(truck.last_maintenance_date).getTime()) / 86400000 > 90);

  return (
    <div className="p-7 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-start gap-4 mb-6">
        <button
          onClick={() => navigate("/overview")}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft size={15} /> Overview
        </button>

        <div className="flex-1 min-w-0">
          {/* Truck selector */}
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={truckId}
              onChange={(e) => navigate(`/trucks/${e.target.value}`)}
              className="text-xl font-bold text-slate-800 bg-transparent border-none outline-none cursor-pointer pr-4 appearance-none"
            >
              {allIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
            <TruckStatusBadge status={truck.status as any} />
            {truck.has_low_tire_pressure && (
              <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                <AlertTriangle size={13} /> Low Tire Pressure
              </span>
            )}
            {truck.has_low_oil && (
              <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                <AlertTriangle size={13} /> Low Oil
              </span>
            )}
            {overdueService && (
              <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                <AlertTriangle size={13} /> Overdue Service
              </span>
            )}
          </div>
          <p className="text-slate-400 text-sm mt-0.5">
            {truck.model} · {truck.year} · {truck.license_plate}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Telemetry card */}
        <div className="stat-card">
          <div className="flex items-center gap-2 mb-4">
            <Gauge size={16} className="text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-700">Real-time Telemetry</h2>
          </div>

          <div className="space-y-4">
            <OilGauge pct={truck.oil_reserve_level_pct} />

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-3">Tire Pressure (PSI)</p>
              <div className="grid grid-cols-2 gap-3">
                <PsiBar label="Front Left" psi={truck.tire_pressure_fl} />
                <PsiBar label="Front Right" psi={truck.tire_pressure_fr} />
                <PsiBar label="Rear Left" psi={truck.tire_pressure_rl} />
                <PsiBar label="Rear Right" psi={truck.tire_pressure_rr} />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Current Mileage</p>
              <p className="font-semibold text-slate-700 mt-0.5">
                {truck.current_mileage.toLocaleString()} mi
              </p>
            </div>
            <div>
              <p className="text-slate-400">Miles Since Service</p>
              <p className={`font-semibold mt-0.5 ${overdueService ? "text-amber-600" : "text-slate-700"}`}>
                {truck.miles_since_service.toLocaleString()} mi
                {overdueService && " ⚠"}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Last Maintenance</p>
              <p className="font-semibold text-slate-700 mt-0.5">{fmt(truck.last_maintenance_date)}</p>
            </div>
            <div>
              <p className="text-slate-400">Last Oil Check</p>
              <p className="font-semibold text-slate-700 mt-0.5">{fmt(truck.last_oil_check_date)}</p>
            </div>
          </div>
        </div>

        {/* Maintenance history */}
        <div className="stat-card">
          <div className="flex items-center gap-2 mb-4">
            <Wrench size={16} className="text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-700">Maintenance History</h2>
          </div>

          {truck.maintenance_events.length === 0 ? (
            <p className="text-slate-400 text-sm">No maintenance records.</p>
          ) : (
            <div className="space-y-3">
              {truck.maintenance_events.slice(0, 8).map((evt) => (
                <div
                  key={evt.event_id}
                  className="flex items-start gap-3 pb-3 border-b border-slate-50 last:border-0 last:pb-0"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-700">{evt.event_type}</span>
                      <span className="text-[10px] text-slate-400">{fmtDt(evt.event_date)}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {evt.mileage_at_event.toLocaleString()} mi
                      {evt.notes && ` · ${evt.notes}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fuel log table */}
      <div className="stat-card">
        <div className="flex items-center gap-2 mb-4">
          <Fuel size={16} className="text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-700">Fuel Log</h2>
        </div>

        {truck.fuel_logs.length === 0 ? (
          <p className="text-slate-400 text-sm">No fuel records.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left border-b border-slate-100">
                  <th className="pb-2 font-medium text-slate-500">Date</th>
                  <th className="pb-2 font-medium text-slate-500">Station</th>
                  <th className="pb-2 font-medium text-slate-500">Location</th>
                  <th className="pb-2 font-medium text-slate-500 text-right">Gallons</th>
                  <th className="pb-2 font-medium text-slate-500 text-right">$/gal</th>
                  <th className="pb-2 font-medium text-slate-500 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {truck.fuel_logs.slice(0, 20).map((log) => (
                  <tr key={log.transaction_id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2 text-slate-500">{fmtDt(log.date)}</td>
                    <td className="py-2 font-medium text-slate-700">{log.station_name}</td>
                    <td className="py-2 text-slate-500">{log.station_location}</td>
                    <td className="py-2 text-right text-slate-700">{log.gallons_pumped.toFixed(1)}</td>
                    <td className="py-2 text-right font-semibold text-slate-700">
                      ${log.price_per_gallon.toFixed(3)}
                    </td>
                    <td className="py-2 text-right text-slate-700">${log.total_cost.toFixed(2)}</td>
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
