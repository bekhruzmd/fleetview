import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Fuel, TrendingDown, MapPin, RefreshCw } from "lucide-react";
import { api } from "../api/client";
import type { CheapestStation, DashboardSummary } from "../types";

function fmt(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function FuelIntelligence() {
  const [stations, setStations] = useState<CheapestStation[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  const load = (d: number) => {
    setLoading(true);
    Promise.all([api.getCheapestStations(d), api.getSummary()])
      .then(([s, sum]) => {
        setStations(s);
        setSummary(sum);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(days); }, [days]);

  const cheapest = stations[0];
  const mostExpensive = stations[stations.length - 1];
  const savings =
    cheapest && mostExpensive
      ? ((mostExpensive.avg_price_per_gallon - cheapest.avg_price_per_gallon) * 100).toFixed(1)
      : null;

  return (
    <div className="p-7 max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-1">
        <h1 className="text-2xl font-bold text-slate-800">Fuel Intelligence</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Look-back:</span>
          {[14, 30, 60, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${
                days === d
                  ? "bg-slate-800 text-white"
                  : "bg-white text-slate-500 border border-slate-200 hover:border-slate-400"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-slate-400 mb-6">
        Station price averages from the last {days} days across all 60 trucks
      </p>

      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 py-12 justify-center">
          <RefreshCw size={16} className="animate-spin" /> Loading…
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown size={15} className="text-emerald-500" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Cheapest Right Now</p>
              </div>
              {cheapest ? (
                <>
                  <p className="text-2xl font-bold text-emerald-700">
                    ${cheapest.avg_price_per_gallon.toFixed(3)}
                    <span className="text-sm font-normal text-slate-400">/gal avg</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-700 mt-1">{cheapest.station_name}</p>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                    <MapPin size={10} /> {cheapest.station_location}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Latest: ${cheapest.latest_price.toFixed(3)} · last seen {fmt(cheapest.last_seen)}
                  </p>
                </>
              ) : (
                <p className="text-slate-400 text-sm">No data</p>
              )}
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <Fuel size={15} className="text-blue-500" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Fleet Avg / Gallon</p>
              </div>
              <p className="text-2xl font-bold text-blue-700">
                {summary?.avg_fuel_price_last_30_days
                  ? `$${summary.avg_fuel_price_last_30_days.toFixed(3)}`
                  : "—"}
              </p>
              <p className="text-xs text-slate-400 mt-1">across all transactions in period</p>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown size={15} className="text-slate-400 rotate-180" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Price Spread</p>
              </div>
              {savings ? (
                <>
                  <p className="text-2xl font-bold text-amber-700">${(parseFloat(savings) / 100).toFixed(3)}/gal</p>
                  <p className="text-xs text-slate-400 mt-1">
                    between cheapest and most expensive station
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    ≈ ${(parseFloat(savings) / 100 * 100).toFixed(0)} per fill-up (100 gal)
                  </p>
                </>
              ) : (
                <p className="text-slate-400 text-sm">—</p>
              )}
            </div>
          </div>

          {/* Bar chart */}
          {stations.length > 0 && (
            <div className="stat-card mb-6">
              <h2 className="text-sm font-semibold text-slate-700 mb-4">
                Avg Price by Station · last {days} days
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={stations.map((s) => ({
                    name: `${s.station_name.split(" ").slice(0, 2).join(" ")} (${s.station_location.split(",")[0]})`,
                    price: s.avg_price_per_gallon,
                    txn: s.transaction_count,
                  }))}
                  margin={{ top: 0, right: 0, left: 10, bottom: 60 }}
                >
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickFormatter={(v: number) => `$${v.toFixed(2)}`}
                  />
                  <Tooltip
                    formatter={(val: number) => [`$${val.toFixed(3)}`, "Avg $/gal"]}
                    labelStyle={{ fontSize: 11 }}
                    contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  />
                  <Bar dataKey="price" radius={[4, 4, 0, 0]}>
                    {stations.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={idx === 0 ? "#10b981" : idx === stations.length - 1 ? "#f87171" : "#60a5fa"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Station table */}
          <div className="stat-card">
            <h2 className="text-sm font-semibold text-slate-700 mb-4">
              All Stations — Sorted Cheapest First
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left border-b border-slate-100">
                    <th className="pb-2 font-medium text-slate-500">#</th>
                    <th className="pb-2 font-medium text-slate-500">Station</th>
                    <th className="pb-2 font-medium text-slate-500">Location</th>
                    <th className="pb-2 font-medium text-slate-500 text-right">Avg $/gal</th>
                    <th className="pb-2 font-medium text-slate-500 text-right">Latest $/gal</th>
                    <th className="pb-2 font-medium text-slate-500 text-right">Transactions</th>
                    <th className="pb-2 font-medium text-slate-500 text-right">Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {stations.map((s, idx) => (
                    <tr
                      key={`${s.station_name}-${s.station_location}`}
                      className={`border-b border-slate-50 hover:bg-slate-50 ${
                        idx === 0 ? "bg-emerald-50/50" : ""
                      }`}
                    >
                      <td className="py-2">
                        {idx === 0 && (
                          <span className="bg-emerald-100 text-emerald-700 text-[9px] font-bold px-1.5 py-0.5 rounded">
                            BEST
                          </span>
                        )}
                        {idx !== 0 && (
                          <span className="text-slate-400">{idx + 1}</span>
                        )}
                      </td>
                      <td className="py-2 font-medium text-slate-700">{s.station_name}</td>
                      <td className="py-2 text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={10} className="flex-shrink-0" /> {s.station_location}
                        </span>
                      </td>
                      <td className="py-2 text-right font-bold text-slate-800">
                        ${s.avg_price_per_gallon.toFixed(3)}
                      </td>
                      <td className="py-2 text-right text-slate-600">
                        ${s.latest_price.toFixed(3)}
                      </td>
                      <td className="py-2 text-right text-slate-500">{s.transaction_count}</td>
                      <td className="py-2 text-right text-slate-400">{fmt(s.last_seen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
