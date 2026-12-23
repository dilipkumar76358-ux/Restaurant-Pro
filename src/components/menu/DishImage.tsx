"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";
import type { DishCategory } from "@/types/restaurant";
import { cn } from "@/lib/utils";

interface DishImageProps {
  src?: string;
  alt: string;
  category: DishCategory;
  sizes: string;
  className?: string;
  priority?: boolean;
}

/**
 * Renders a local dish photograph with a graceful, clearly labeled
 * demonstration placeholder fallback if an image is missing or fails to load.
 */
export function DishImage({
  src,
  alt,
  category,
  sizes,
  className,
  priority = false,
}: DishImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} — placeholder graphic`}
        className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-maroon-900 via-maroon-800 to-maroon-950 p-6 text-center text-cream-100"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/50 bg-maroon-950/60 text-gold-300">
          <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
          {category}
        </span>
        <span className="mt-1 text-xs text-cream-200/80">
          Image placeholder (demo)
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
