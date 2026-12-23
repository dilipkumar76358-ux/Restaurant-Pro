"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SearchX, RotateCcw, ShoppingBag, ArrowRight } from "lucide-react";
import type { DishCategory, MenuItem } from "@/types/restaurant";
import { useCart } from "@/components/cart/CartProvider";
import { formatCurrencyINR } from "@/lib/utils";
import { MenuFilters, type CategoryFilter, type DietaryFilter } from "./MenuFilters";
import { MenuCard } from "./MenuCard";
import { DishDetailModal } from "./DishDetailModal";

interface MenuExplorerProps {
  items: MenuItem[];
  categories: DishCategory[];
}

export function MenuExplorer({ items, categories }: MenuExplorerProps) {
  const { itemCount, subtotalInr, isHydrated } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All");
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDish, setActiveDish] = useState<MenuItem | null>(null);

  const categoryCounts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const counts: Record<string, number> = {};
    for (const category of categories) {
      counts[category] = 0;
    }
    for (const item of items) {
      if (dietaryFilter !== "all" && item.dietary !== dietaryFilter) {
        continue;
      }
      if (query) {
        const searchableText = [
          item.name,
          item.category,
          item.description,
          item.servingNote ?? "",
          item.portionSize ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!searchableText.includes(query)) {
          continue;
        }
      }
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [items, categories, dietaryFilter, searchQuery]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (dietaryFilter !== "all" && item.dietary !== dietaryFilter) {
        return false;
      }
      if (query) {
        const searchableText = [
          item.name,
          item.category,
          item.description,
          item.servingNote ?? "",
          item.portionSize ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!searchableText.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [items, selectedCategory, dietaryFilter, searchQuery]);

  const totalMatchingAllCategories = useMemo(
    () => Object.values(categoryCounts).reduce((sum, count) => sum + count, 0),
    [categoryCounts]
  );

  const isGroupedView =
    selectedCategory === "All" &&
    dietaryFilter === "all" &&
    searchQuery.trim().length === 0;

  const handleReset = () => {
    setSelectedCategory("All");
    setDietaryFilter("all");
    setSearchQuery("");
  };

  return (
    <div className="mt-8">
      <MenuFilters
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        dietaryFilter={dietaryFilter}
        onDietaryChange={setDietaryFilter}
        categoryCounts={categoryCounts}
        allCategoriesMatchCount={totalMatchingAllCategories}
        totalCount={items.length}
        filteredCount={filteredItems.length}
        onReset={handleReset}
      />

      {filteredItems.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-gold-500/60 bg-cream-50 px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-maroon-100 text-maroon-800">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-5 font-serif text-3xl font-semibold text-maroon-900">
            No Dishes Found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
            We couldn&apos;t find any demonstration menu items matching your
            current search or filter selection.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Show All Dishes
          </button>
        </div>
      ) : isGroupedView ? (
        <div className="mt-12 space-y-16">
          {categories.map((category) => {
            const categoryItems = filteredItems.filter(
              (item) => item.category === category
            );
            if (categoryItems.length === 0) return null;

            return (
              <section key={category} aria-labelledby={`heading-${category}`}>
                <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-gold-400/45 pb-3">
                  <h2
                    id={`heading-${category}`}
                    className="font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl"
                  >
                    {category}
                  </h2>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-600">
                    {categoryItems.length} demo{" "}
                    {categoryItems.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryItems.map((dish) => (
                    <MenuCard
                      key={dish.id}
                      dish={dish}
                      onViewDetails={setActiveDish}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((dish) => (
            <MenuCard
              key={dish.id}
              dish={dish}
              onViewDetails={setActiveDish}
            />
          ))}
        </div>
      )}

      <DishDetailModal dish={activeDish} onClose={() => setActiveDish(null)} />

      {/* Sticky mobile cart summary */}
      {isHydrated && itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-400/50 bg-maroon-950/95 px-4 py-3 text-cream-50 shadow-2xl backdrop-blur-md md:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400/20 text-gold-300">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-cream-50">
                  {itemCount} {itemCount === 1 ? "item" : "items"} in cart
                </p>
                <p className="text-[11px] text-gold-300">
                  Subtotal: {formatCurrencyINR(subtotalInr)}
                </p>
              </div>
            </div>
            <Link
              href="/cart"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gold-400 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-950 hover:bg-gold-300"
            >
              View Cart
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
