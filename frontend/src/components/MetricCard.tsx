import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color: "emerald" | "amber" | "red" | "blue" | "slate";
  sub?: string;
}

const colorMap = {
  emerald: { bg: "bg-emerald-50", icon: "text-emerald-600", value: "text-emerald-700" },
  amber:   { bg: "bg-amber-50",   icon: "text-amber-600",   value: "text-amber-700"   },
  red:     { bg: "bg-red-50",     icon: "text-red-600",     value: "text-red-700"     },
  blue:    { bg: "bg-blue-50",    icon: "text-blue-600",    value: "text-blue-700"    },
  slate:   { bg: "bg-slate-100",  icon: "text-slate-600",   value: "text-slate-700"   },
};

export default function MetricCard({ label, value, icon: Icon, color, sub }: Props) {
  const c = colorMap[color];
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${c.value}`}>{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${c.bg}`}>
          <Icon size={20} className={c.icon} />
        </div>
      </div>
    </div>
  );
}
