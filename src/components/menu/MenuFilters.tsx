"use client";

import { Search, X, RotateCcw } from "lucide-react";
import type { DishCategory, DietaryType } from "@/types/restaurant";
import { cn } from "@/lib/utils";

export type CategoryFilter = "All" | DishCategory;
export type DietaryFilter = "all" | DietaryType;

interface MenuFiltersProps {
  categories: DishCategory[];
  selectedCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  dietaryFilter: DietaryFilter;
  onDietaryChange: (dietary: DietaryFilter) => void;
  categoryCounts: Record<string, number>;
  allCategoriesMatchCount: number;
  totalCount: number;
  filteredCount: number;
  onReset: () => void;
}

const DIETARY_OPTIONS: Array<{ value: DietaryFilter; label: string }> = [
  { value: "all", label: "All Items" },
  { value: "veg", label: "Veg" },
  { value: "non-veg", label: "Non-Veg" },
];

export function MenuFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  dietaryFilter,
  onDietaryChange,
  categoryCounts,
  allCategoriesMatchCount,
  totalCount,
  filteredCount,
  onReset,
}: MenuFiltersProps) {
  const hasActiveFilters =
    selectedCategory !== "All" ||
    searchQuery.trim().length > 0 ||
    dietaryFilter !== "all";

  return (
    <div className="rounded-2xl border border-cream-300 bg-cream-50 p-5 shadow-sm sm:p-6">
      {/* Top row: Search + Dietary toggle */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-lg">
          <label htmlFor="menu-search" className="sr-only">
            Search menu items
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600"
            aria-hidden="true"
          />
          <input
            id="menu-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search biryani, kebabs, paneer, desserts, chai..."
            className="w-full rounded-full border border-cream-300 bg-cream-100/75 py-2.5 pl-11 pr-10 text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted transition-colors hover:bg-cream-200 hover:text-maroon-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter by dietary preference"
            className="inline-flex rounded-full border border-cream-300 bg-cream-100 p-1"
          >
            {DIETARY_OPTIONS.map((option) => {
              const active = dietaryFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onDietaryChange(option.value)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
                    active
                      ? "bg-maroon-900 text-cream-50 shadow-sm"
                      : "text-ink-muted hover:text-maroon-900"
                  )}
                >
                  {option.value !== "all" && (
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        option.value === "veg"
                          ? active
                            ? "bg-emerald-400"
                            : "bg-emerald-700"
                          : active
                            ? "bg-gold-300"
                            : "bg-maroon-700"
                      )}
                      aria-hidden="true"
                    />
                  )}
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category pills (horizontally scrollable on mobile) */}
      <div
        role="tablist"
        aria-label="Filter menu by category"
        className="mt-5 flex gap-2 overflow-x-auto border-t border-cream-200 pb-1 pt-5 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === "All"}
          onClick={() => onSelectCategory("All")}
          className={cn(
            "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.13em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
            selectedCategory === "All"
              ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
              : "border-cream-300 bg-cream-100/70 text-maroon-900 hover:border-gold-400 hover:bg-cream-200/70"
          )}
        >
          All Categories
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px]",
              selectedCategory === "All"
                ? "bg-gold-400/25 text-gold-200"
                : "bg-cream-200 text-ink-muted"
            )}
          >
            {allCategoriesMatchCount}
          </span>
        </button>

        {categories.map((category) => {
          const isActive = selectedCategory === category;
          const count = categoryCounts[category] ?? 0;

          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(category)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.13em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
                isActive
                  ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
                  : "border-cream-300 bg-cream-100/70 text-maroon-900 hover:border-gold-400 hover:bg-cream-200/70"
              )}
            >
              {category}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px]",
                  isActive
                    ? "bg-gold-400/25 text-gold-200"
                    : "bg-cream-200 text-ink-muted"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Results meta & reset */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <p aria-live="polite">
          Showing{" "}
          <strong className="font-semibold text-maroon-900">
            {filteredCount}
          </strong>{" "}
          of {totalCount} demonstration menu{" "}
          {totalCount === 1 ? "item" : "items"}
          {selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}
          {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ""}.
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 font-semibold text-maroon-800 transition-colors hover:text-gold-600 focus-visible:outline-none focus-visible:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}
