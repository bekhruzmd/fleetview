import type { TruckStatus } from "../types";

const labels: Record<TruckStatus, string> = {
  active: "Active",
  maintenance: "Maintenance",
  out_of_service: "Out of Service",
};

export default function TruckStatusBadge({ status }: { status: TruckStatus }) {
  return (
    <span className={`badge-${status}`}>
      {labels[status]}
    </span>
  );
}
