import { AlertTriangle, CheckCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  count: number;
  icon: LucideIcon;
  threshold?: number;
}

export default function AlertCard({ label, count, icon: Icon, threshold = 0 }: Props) {
  const isAlert = count > threshold;
  return (
    <div
      className={`alert-card ${
        isAlert ? "border-red-400 bg-red-50" : "border-emerald-400 bg-emerald-50"
      }`}
    >
      <div
        className={`p-2 rounded-lg ${
          isAlert ? "bg-red-100" : "bg-emerald-100"
        }`}
      >
        <Icon size={18} className={isAlert ? "text-red-600" : "text-emerald-600"} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className={`text-2xl font-bold ${isAlert ? "text-red-700" : "text-emerald-700"}`}>
          {count}
        </p>
      </div>
      {isAlert ? (
        <AlertTriangle size={16} className="text-red-400 flex-shrink-0" />
      ) : (
        <CheckCircle size={16} className="text-emerald-400 flex-shrink-0" />
      )}
    </div>
  );
}
