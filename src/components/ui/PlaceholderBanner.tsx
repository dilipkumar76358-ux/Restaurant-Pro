import { Info } from "lucide-react";

interface PlaceholderBannerProps {
  badge?: string;
  title: string;
  description: string;
}

export function PlaceholderBanner({
  badge = "Phase 1 Preview",
  title,
  description,
}: PlaceholderBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-gold-400/45 bg-maroon-900 px-5 py-4 text-cream-50 shadow-sm sm:flex-row sm:items-start sm:gap-4"
    >
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-maroon-800 text-gold-300">
        <Info className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-gold-400/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            {badge}
          </span>
          <p className="text-sm font-semibold text-cream-50">{title}</p>
        </div>
        <p className="text-sm leading-relaxed text-cream-200/85">
          {description}
        </p>
      </div>
    </div>
  );
}
