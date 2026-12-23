import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface HomeLocationSectionProps {
  displayName: string;
  phone: string;
  email: string;
  addressLines: string[];
  hours: Array<{ days: string; hours: string }>;
  deliveryAreasNote?: string;
}

export function HomeLocationSection({
  displayName,
  phone,
  email,
  addressLines,
  hours,
  deliveryAreasNote,
}: HomeLocationSectionProps) {
  const mapsQuery = encodeURIComponent([displayName, ...addressLines].join(", "));
  const cleanTel = phone.replace(/[^\d+]/g, "");

  return (
    <section className="bg-cream-100 py-16 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <SectionHeading
              eyebrow="Visit & Contact"
              title="Find Us in Kurnool"
              align="left"
              description={
                deliveryAreasNote ||
                "Join us for dine-in, takeaway pickup, or direct website delivery."
              }
            />

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
              >
                Get Directions
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center rounded-full border border-maroon-900/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
              >
                Full Contact Page
              </Link>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2 lg:col-span-6">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
                  Address
                </dt>
                <dd className="mt-1 text-ink-muted">
                  {addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
                  Opening Hours
                </dt>
                <dd className="mt-1 space-y-1 text-ink-muted">
                  {hours.map((entry) => (
                    <p key={entry.days}>
                      <strong className="text-maroon-900">{entry.days}:</strong>{" "}
                      {entry.hours}
                    </p>
                  ))}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
                  Phone
                </dt>
                <dd className="mt-1">
                  {cleanTel ? (
                    <a
                      href={`tel:${cleanTel}`}
                      className="text-maroon-900 underline-offset-2 hover:underline"
                    >
                      {phone}
                    </a>
                  ) : (
                    <span className="text-ink-muted">{phone}</span>
                  )}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
                  Email
                </dt>
                <dd className="mt-1">
                  <a
                    href={`mailto:${email}`}
                    className="break-all text-maroon-900 underline-offset-2 hover:underline"
                  >
                    {email}
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </Container>
    </section>
  );
}
