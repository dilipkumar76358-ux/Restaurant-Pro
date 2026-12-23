import Link from "next/link";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { FOOTER_LINKS, RESTAURANT_INFO } from "@/data/restaurant";
import { BrandMark } from "./BrandMark";
import { Container } from "@/components/ui/Container";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="scroll-mt-20 border-t border-gold-400/35 bg-maroon-950 text-cream-100"
    >
      <div className="bg-royal-pattern">
        <Container className="py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand summary */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                <BrandMark className="h-11 w-11 shrink-0" />
                <div>
                  <p className="font-serif text-3xl font-semibold tracking-wide text-cream-50">
                    {RESTAURANT_INFO.name}
                  </p>
                  <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-gold-300">
                    {RESTAURANT_INFO.city}, {RESTAURANT_INFO.state}
                  </p>
                </div>
              </div>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream-200/80">
                A warm dining destination inspired by royal Hyderabadi dum
                traditions, slow-cooked haleem, ember-roasted kebabs, and
                timeless hospitality — thoughtfully crafted for Kurnool.
              </p>
              <p className="mt-4 inline-flex items-center rounded-full border border-gold-400/35 bg-maroon-900/70 px-3 py-1 text-[11px] font-medium tracking-wide text-gold-200">
                {RESTAURANT_INFO.projectTitle} · Demonstration Preview
              </p>
            </div>

            {/* Explore links */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
                Explore
              </h3>
              <ul className="mt-5 space-y-3 text-sm">
                {FOOTER_LINKS.explore.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-cream-200/85 transition-colors hover:text-gold-300"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Guest Services links */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
                Services &amp; Preview
              </h3>
              <ul className="mt-5 space-y-3 text-sm">
                {FOOTER_LINKS.guestServices.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-cream-200/85 transition-colors hover:text-gold-300"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact details (placeholder) */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
                Visit &amp; Contact
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-cream-200/85">
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>
                    {RESTAURANT_INFO.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>{RESTAURANT_INFO.phoneDisplay}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>{RESTAURANT_INFO.emailDisplay}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />
                  <span>
                    {RESTAURANT_INFO.hours.map((entry) => (
                      <span key={entry.days} className="block">
                        <strong className="font-medium text-cream-50">
                          {entry.days}:
                        </strong>{" "}
                        {entry.hours}
                      </span>
                    ))}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-3 border-t border-gold-400/20 pt-6 text-xs text-cream-200/65 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {year} {RESTAURANT_INFO.name} Kurnool ({RESTAURANT_INFO.projectTitle}).
              Sample content &amp; placeholder contact details for Phase 1.
            </p>
            <p>
              Online ordering &amp; table reservations are not active yet.
            </p>
          </div>
        </Container>
      </div>
    </footer>
  );
}
