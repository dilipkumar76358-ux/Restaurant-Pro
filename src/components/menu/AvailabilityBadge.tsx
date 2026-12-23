import type { AvailabilityStatus } from "@/types/restaurant";
import { cn } from "@/lib/utils";

interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  className?: string;
}

const STATUS_STYLES: Record<
  AvailabilityStatus,
  { label: string; dot: string; container: string }
> = {
  available: {
    label: "Available",
    dot: "bg-emerald-600",
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  limited: {
    label: "Limited",
    dot: "bg-amber-600",
    container: "border-amber-200 bg-amber-50 text-amber-900",
  },
  unavailable: {
    label: "Unavailable",
    dot: "bg-stone-500",
    container: "border-stone-300 bg-stone-100 text-stone-700",
  },
};

export function AvailabilityBadge({
  status,
  className,
}: AvailabilityBadgeProps) {
  const config = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
        config.container,
        className
      )}
      title={`Demonstration availability: ${config.label}`}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} aria-hidden="true" />
      {config.label}
    </span>
  );
}
