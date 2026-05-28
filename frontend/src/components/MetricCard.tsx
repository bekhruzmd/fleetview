import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color: "emerald" | "amber" | "red" | "blue" | "slate";
  sub?: string;
}

const colorMap = {
  emerald: { dot: "bg-emerald-500", value: "text-emerald-600", icon: "bg-emerald-50 text-emerald-500" },
  amber:   { dot: "bg-amber-400",   value: "text-amber-600",   icon: "bg-amber-50 text-amber-500"   },
  red:     { dot: "bg-red-500",     value: "text-red-600",     icon: "bg-red-50 text-red-500"       },
  blue:    { dot: "bg-blue-500",    value: "text-blue-600",    icon: "bg-blue-50 text-blue-500"     },
  slate:   { dot: "bg-gray-400",    value: "text-gray-700",    icon: "bg-gray-100 text-gray-500"    },
};

export default function MetricCard({ label, value, icon: Icon, color, sub }: Props) {
  const c = colorMap[color];
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${c.dot}`} />
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">{label}</p>
        </div>
        <div className={`p-2 rounded-xl ${c.icon.split(" ")[0]}`}>
          <Icon size={14} className={c.icon.split(" ")[1]} />
        </div>
      </div>
      <p className={`text-4xl font-bold tracking-tight ${c.value}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-2 font-medium">{sub}</p>}
    </div>
  );
}
