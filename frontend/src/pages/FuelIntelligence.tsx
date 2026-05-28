import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Fuel, TrendingDown, MapPin } from "lucide-react";
import { api } from "../api/client";
import type { CheapestStation, DashboardSummary } from "../types";

function fmt(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const DAYS_OPTIONS = [14, 30, 60, 90];

export default function FuelIntelligence() {
  const [stations, setStations] = useState<CheapestStation[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getCheapestStations(days), api.getSummary()])
      .then(([s, sum]) => { setStations(s); setSummary(sum); })
      .finally(() => setLoading(false));
  }, [days]);

  const cheapest = stations[0];
  const priciest = stations[stations.length - 1];
  const spread = cheapest && priciest
    ? (priciest.avg_price_per_gallon - cheapest.avg_price_per_gallon).toFixed(3)
    : null;

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Fuel Intelligence</h1>
          <p className="text-sm text-gray-400 mt-1">
            Station price averages across all 60 trucks · last {days} days
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {DAYS_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`pill-btn ${days === d ? "pill-btn-active" : "pill-btn-inactive"}`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-gray-200 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            {/* Cheapest */}
            <div className="card border-l-4 border-l-emerald-400">
              <div className="flex items-center gap-2 mb-3">
                <TrendingDown size={14} className="text-emerald-500" />
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Cheapest Now</p>
              </div>
              {cheapest ? (
                <>
                  <p className="text-3xl font-bold text-emerald-700 tracking-tight">
                    ${cheapest.avg_price_per_gallon.toFixed(3)}
                    <span className="text-sm font-normal text-gray-400 ml-1">/gal avg</span>
                  </p>
                  <p className="text-sm font-semibold text-gray-800 mt-2">{cheapest.station_name}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <MapPin size={10} /> {cheapest.station_location}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-2">
                    Latest: ${cheapest.latest_price.toFixed(3)} · seen {fmt(cheapest.last_seen)}
                  </p>
                </>
              ) : (
                <p className="text-gray-400 text-sm">No data</p>
              )}
            </div>

            {/* Fleet average */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Fuel size={14} className="text-blue-500" />
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Fleet Avg / Gal</p>
              </div>
              <p className="text-3xl font-bold text-blue-700 tracking-tight">
                {summary?.avg_fuel_price_last_30_days
                  ? `$${summary.avg_fuel_price_last_30_days.toFixed(3)}`
                  : "—"}
              </p>
              <p className="text-xs text-gray-400 mt-2">across all transactions in period</p>
            </div>

            {/* Price spread */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <TrendingDown size={14} className="text-gray-400 rotate-180" />
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Price Spread</p>
              </div>
              {spread ? (
                <>
                  <p className="text-3xl font-bold text-amber-700 tracking-tight">
                    ${spread}/gal
                  </p>
                  <p className="text-xs text-gray-400 mt-2">cheapest vs. most expensive</p>
                  <p className="text-xs text-gray-500 mt-1 font-medium">
                    ≈ ${(parseFloat(spread) * 100).toFixed(0)} per 100-gal fill-up
                  </p>
                </>
              ) : (
                <p className="text-gray-400 text-sm">—</p>
              )}
            </div>
          </div>

          {/* Bar chart */}
          {stations.length > 0 && (
            <div className="card mb-5">
              <h2 className="text-sm font-semibold text-gray-800 mb-5">
                Avg Price by Station
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={stations.map((s) => ({
                    name: `${s.station_name.split(" ").slice(0, 2).join(" ")} (${s.station_location.split(",")[0]})`,
                    price: s.avg_price_per_gallon,
                  }))}
                  margin={{ top: 0, right: 0, left: 10, bottom: 65 }}
                >
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: "#9ca3af" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "#9ca3af" }}
                    tickFormatter={(v: number) => `$${v.toFixed(2)}`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [`$${val.toFixed(3)}`, "Avg $/gal"]}
                    contentStyle={{ fontSize: 12, borderRadius: 12, border: "1px solid #e5e7eb", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                    labelStyle={{ fontWeight: 600, color: "#111827" }}
                    cursor={{ fill: "#f3f4f6" }}
                  />
                  <Bar dataKey="price" radius={[6, 6, 0, 0]}>
                    {stations.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={idx === 0 ? "#10b981" : idx === stations.length - 1 ? "#f87171" : "#93c5fd"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Station table */}
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-800 mb-5">All Stations — Cheapest First</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100">
                    {["Rank", "Station", "Location", "Avg $/gal", "Latest $/gal", "Transactions", "Last Seen"].map((h, i) => (
                      <th key={h} className={`pb-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wide ${i >= 3 ? "text-right" : "text-left"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stations.map((s, idx) => (
                    <tr
                      key={`${s.station_name}-${s.station_location}`}
                      className={`border-b border-gray-50 hover:bg-gray-50/80 transition-colors ${idx === 0 ? "bg-emerald-50/50" : ""}`}
                    >
                      <td className="py-3">
                        {idx === 0 ? (
                          <span className="bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">
                            Best
                          </span>
                        ) : (
                          <span className="text-gray-400 font-medium">{idx + 1}</span>
                        )}
                      </td>
                      <td className="py-3 font-semibold text-gray-800">{s.station_name}</td>
                      <td className="py-3 text-gray-400">
                        <span className="flex items-center gap-1">
                          <MapPin size={10} className="flex-shrink-0" /> {s.station_location}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold text-gray-900">${s.avg_price_per_gallon.toFixed(3)}</td>
                      <td className="py-3 text-right text-gray-600">${s.latest_price.toFixed(3)}</td>
                      <td className="py-3 text-right text-gray-500">{s.transaction_count}</td>
                      <td className="py-3 text-right text-gray-400">{fmt(s.last_seen)}</td>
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
