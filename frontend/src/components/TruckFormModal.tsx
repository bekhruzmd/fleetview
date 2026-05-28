import { useState } from "react";
import { X } from "lucide-react";
import type { TruckDetail } from "../types";
import type { TruckFormData } from "../context/FleetContext";

interface Props {
  truck?: TruckDetail;
  existingIds: string[];
  onSave: (data: TruckFormData) => void;
  onClose: () => void;
}

const MODELS = [
  "Freightliner Cascadia 126",
  "Kenworth T680",
  "Peterbilt 579",
  "Volvo VNL 760",
  "Mack Anthem",
  "International LT Series",
];

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1.5">{label}</label>
      {children}
      {error && <p className="text-red-500 text-[11px] mt-1">{error}</p>}
    </div>
  );
}

const input = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition-all";
const numInput = input + " [appearance:textfield]";

export default function TruckFormModal({ truck, existingIds, onSave, onClose }: Props) {
  const isEdit = !!truck;

  const [form, setForm] = useState<TruckFormData>({
    truck_id: truck?.truck_id ?? "",
    license_plate: truck?.license_plate ?? "",
    model: truck?.model ?? MODELS[0],
    year: truck?.year ?? new Date().getFullYear(),
    status: truck?.status ?? "active",
    current_mileage: truck?.current_mileage ?? 0,
    mileage_at_last_service: truck?.mileage_at_last_service ?? 0,
    last_maintenance_date: truck?.last_maintenance_date ?? "",
    last_oil_check_date: truck?.last_oil_check_date ?? "",
    oil_reserve_level_pct: truck?.oil_reserve_level_pct ?? 100,
    tire_pressure_fl: truck?.tire_pressure_fl ?? 105,
    tire_pressure_fr: truck?.tire_pressure_fr ?? 105,
    tire_pressure_rl: truck?.tire_pressure_rl ?? 100,
    tire_pressure_rr: truck?.tire_pressure_rr ?? 100,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof TruckFormData, string>>>({});

  const set = (key: keyof TruckFormData, val: string | number) =>
    setForm(prev => ({ ...prev, [key]: val }));

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.truck_id.trim()) e.truck_id = "Required";
    else if (!/^[A-Z0-9-]+$/.test(form.truck_id.trim())) e.truck_id = "Use uppercase letters, numbers, hyphens only";
    else if (!isEdit && existingIds.includes(form.truck_id.trim())) e.truck_id = "ID already exists";
    if (!form.license_plate.trim()) e.license_plate = "Required";
    if (!form.model.trim()) e.model = "Required";
    if (form.year < 1990 || form.year > new Date().getFullYear() + 1) e.year = "Enter a valid year";
    if (form.oil_reserve_level_pct < 0 || form.oil_reserve_level_pct > 100) e.oil_reserve_level_pct = "Must be 0–100";
    for (const w of ["fl","fr","rl","rr"] as const) {
      const key = `tire_pressure_${w}` as keyof TruckFormData;
      if ((form[key] as number) <= 0) e[key] = "Must be > 0";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate()) onSave({ ...form, truck_id: form.truck_id.trim().toUpperCase() });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">{isEdit ? `Edit ${truck!.truck_id}` : "Add New Truck"}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{isEdit ? "Update vehicle information" : "Register a new vehicle to the fleet"}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          {/* Identity */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Truck ID" error={errors.truck_id}>
              <input
                className={input}
                value={form.truck_id}
                onChange={e => set("truck_id", e.target.value.toUpperCase())}
                placeholder="TRK-011"
                disabled={isEdit}
              />
            </Field>
            <Field label="License Plate" error={errors.license_plate}>
              <input className={input} value={form.license_plate} onChange={e => set("license_plate", e.target.value.toUpperCase())} placeholder="TX-123ABC" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Model" error={errors.model}>
              <select className={input} value={form.model} onChange={e => set("model", e.target.value)}>
                {MODELS.map(m => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Year" error={errors.year}>
              <input className={numInput} type="number" value={form.year} onChange={e => set("year", +e.target.value)} min={1990} max={2026} />
            </Field>
          </div>

          <Field label="Status">
            <div className="grid grid-cols-3 gap-2">
              {(["active","maintenance","out_of_service"] as const).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("status", s)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    form.status === s
                      ? s === "active" ? "bg-emerald-600 text-white border-emerald-600"
                        : s === "maintenance" ? "bg-amber-500 text-white border-amber-500"
                        : "bg-red-500 text-white border-red-500"
                      : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                  }`}
                >
                  {s === "out_of_service" ? "Out of Service" : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </Field>

          {/* Mileage */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Current Mileage (mi)">
              <input className={numInput} type="number" value={form.current_mileage} onChange={e => set("current_mileage", +e.target.value)} min={0} />
            </Field>
            <Field label="Mileage at Last Service (mi)">
              <input className={numInput} type="number" value={form.mileage_at_last_service} onChange={e => set("mileage_at_last_service", +e.target.value)} min={0} />
            </Field>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Last Maintenance Date">
              <input className={input} type="date" value={form.last_maintenance_date ?? ""} onChange={e => set("last_maintenance_date", e.target.value)} />
            </Field>
            <Field label="Last Oil Check Date">
              <input className={input} type="date" value={form.last_oil_check_date ?? ""} onChange={e => set("last_oil_check_date", e.target.value)} />
            </Field>
          </div>

          {/* Oil */}
          <Field label={`Oil Reserve Level — ${form.oil_reserve_level_pct}%`} error={errors.oil_reserve_level_pct}>
            <input
              type="range" min={0} max={100} step={0.5}
              value={form.oil_reserve_level_pct}
              onChange={e => set("oil_reserve_level_pct", +e.target.value)}
              className="w-full accent-emerald-500"
            />
            <div className="flex justify-between text-[10px] text-gray-400 mt-1"><span>0%</span><span>100%</span></div>
          </Field>

          {/* Tire pressures */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-3">Tire Pressure (PSI) <span className="text-gray-400 font-normal">· below 85 triggers alert</span></label>
            <div className="grid grid-cols-2 gap-3">
              {(["fl","fr","rl","rr"] as const).map(w => {
                const key = `tire_pressure_${w}` as keyof TruckFormData;
                const labels = { fl: "Front Left", fr: "Front Right", rl: "Rear Left", rr: "Rear Right" };
                const val = form[key] as number;
                const isLow = val < 85;
                return (
                  <div key={w}>
                    <label className={`block text-[11px] font-medium mb-1 ${isLow ? "text-red-500" : "text-gray-400"}`}>
                      {labels[w]}{isLow ? " ⚠ Low" : ""}
                    </label>
                    <input
                      className={`${numInput} ${isLow ? "border-red-300 focus:ring-red-200" : ""}`}
                      type="number" step={0.1} min={0} max={200}
                      value={val}
                      onChange={e => set(key, +e.target.value)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-700 transition-colors">
              {isEdit ? "Save Changes" : "Add Truck"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
