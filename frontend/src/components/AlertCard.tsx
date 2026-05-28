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
      className={`flex items-center gap-4 rounded-2xl border p-5 transition-all ${
        isAlert
          ? "bg-red-50 border-red-200"
          : "bg-emerald-50 border-emerald-200"
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isAlert ? "bg-red-100" : "bg-emerald-100"
        }`}
      >
        <Icon size={16} className={isAlert ? "text-red-600" : "text-emerald-600"} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-3xl font-bold tracking-tight ${isAlert ? "text-red-700" : "text-emerald-700"}`}>
          {count}
        </p>
        <p className="text-xs font-medium text-gray-500 mt-0.5">{label}</p>
      </div>
      {isAlert && (
        <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest">
          Action needed
        </span>
      )}
    </div>
  );
}
