import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  tone = "light",
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "max-w-2xl",
        isCenter && "mx-auto text-center",
        className
      )}
    >
      <div
        className={cn(
          "mb-3 flex items-center gap-3",
          isCenter ? "justify-center" : "justify-start"
        )}
      >
        <span
          className={cn(
            "h-px w-8",
            isDark ? "bg-gold-400/70" : "bg-gold-500/80"
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.24em]",
            isDark ? "text-gold-300" : "text-gold-600"
          )}
        >
          {eyebrow}
        </span>
        {isCenter && (
          <span
            className={cn(
              "h-px w-8",
              isDark ? "bg-gold-400/70" : "bg-gold-500/80"
            )}
            aria-hidden="true"
          />
        )}
      </div>

      <h2
        className={cn(
          "font-serif text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl",
          isDark ? "text-cream-50" : "text-maroon-900"
        )}
      >
        {title}
      </h2>

      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-[17px]",
            isDark ? "text-cream-200/85" : "text-ink-muted"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
