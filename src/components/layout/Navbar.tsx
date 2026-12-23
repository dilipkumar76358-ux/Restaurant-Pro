"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ShoppingBag, User } from "lucide-react";
import { PRIMARY_NAV_ITEMS, RESTAURANT_INFO } from "@/data/restaurant";
import { BrandMark } from "./BrandMark";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/components/cart/CartProvider";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, isHydrated } = useCart();
  const showBadge = isHydrated && itemCount > 0;

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const textLinks = PRIMARY_NAV_ITEMS.filter((item) => item.variant === "link");
  const actionLinks = PRIMARY_NAV_ITEMS.filter((item) => item.variant !== "link");

  return (
    <header className="sticky top-0 z-50 border-b border-gold-400/30 bg-maroon-950/95 text-cream-50 backdrop-blur-md">
      <Container>
        <div className="flex h-20 items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
          >
            <BrandMark className="h-10 w-10 shrink-0" />
            <div className="leading-tight">
              <span className="block font-serif text-2xl font-semibold tracking-wide text-cream-50">
                {RESTAURANT_INFO.name}
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.26em] text-gold-300">
                {RESTAURANT_INFO.city}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 lg:flex xl:gap-7"
          >
            <ul className="flex items-center gap-5 xl:gap-6">
              {textLinks.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href;

                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn(
                        "relative whitespace-nowrap py-1 text-sm font-medium tracking-wide transition-colors hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300",
                        isActive ? "text-gold-300" : "text-cream-100/90"
                      )}
                    >
                      {item.label}
                      {isActive && (
                        <span
                          className="absolute inset-x-0 -bottom-1 h-px bg-gold-400"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-2.5 border-l border-gold-400/25 pl-5 xl:gap-3 xl:pl-6">
              {actionLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.13em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 xl:px-4 xl:text-xs",
                    item.variant === "solid"
                      ? "bg-gold-400 text-maroon-950 shadow-sm hover:bg-gold-300"
                      : "border border-gold-400/70 text-gold-200 hover:border-gold-300 hover:bg-gold-400/15"
                  )}
                >
                  {item.label}
                </Link>
              ))}

              <Link
                href="/account"
                aria-label="Customer account or sign in"
                className={cn(
                  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300",
                  pathname === "/account" || pathname === "/login" || pathname === "/register"
                    ? "border-gold-300 bg-gold-400/20 text-gold-200"
                    : "border-gold-400/45 bg-maroon-900/70 text-cream-50 hover:border-gold-300 hover:bg-maroon-800"
                )}
              >
                <User className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href="/cart"
                aria-label={
                  showBadge
                    ? `Shopping cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`
                    : "Shopping cart, empty"
                }
                className={cn(
                  "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300",
                  pathname === "/cart" || pathname === "/checkout"
                    ? "border-gold-300 bg-gold-400/20 text-gold-200"
                    : "border-gold-400/45 bg-maroon-900/70 text-cream-50 hover:border-gold-300 hover:bg-maroon-800"
                )}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {showBadge && (
                  <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-bold leading-none text-maroon-950 shadow-sm">
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}
              </Link>
            </div>
          </nav>

          {/* Mobile Actions: Account + Cart Icon + Drawer Toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href="/account"
              aria-label="Customer account or sign in"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-gold-400/35 text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>

            <Link
              href="/cart"
              aria-label={
                showBadge
                  ? `Shopping cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`
                  : "Shopping cart, empty"
              }
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-gold-400/35 text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {showBadge && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-bold leading-none text-maroon-950 shadow-sm">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-gold-400/35 text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </Container>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-gold-400/25 bg-maroon-950 lg:hidden"
        >
          <Container className="py-5">
            <ul className="space-y-1">
              {textLinks.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href;

                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "block rounded-lg px-3 py-2.5 text-base font-medium transition-colors hover:bg-maroon-800 hover:text-gold-300",
                        isActive ? "bg-maroon-900 text-gold-300" : "text-cream-100"
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-gold-400/20 pt-4 sm:grid-cols-2">
              {actionLinks.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "inline-flex items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors",
                    item.variant === "solid"
                      ? "bg-gold-400 text-maroon-950 hover:bg-gold-300"
                      : "border border-gold-400/70 text-gold-200 hover:bg-gold-400/15"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </Container>
        </nav>
      )}
    </header>
  );
}
