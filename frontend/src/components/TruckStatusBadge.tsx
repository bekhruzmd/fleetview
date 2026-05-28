import type { TruckStatus } from "../types";

const config: Record<TruckStatus, { label: string; dot: string }> = {
  active:          { label: "Active",         dot: "bg-emerald-500" },
  maintenance:     { label: "Maintenance",    dot: "bg-amber-400"   },
  out_of_service:  { label: "Out of Service", dot: "bg-red-500"     },
};

export default function TruckStatusBadge({ status }: { status: TruckStatus }) {
  const { label, dot } = config[status] ?? config.active;
  return (
    <span className={`badge-${status} gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
