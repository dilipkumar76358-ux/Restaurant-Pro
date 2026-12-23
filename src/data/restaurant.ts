import type { NavItem, RestaurantInfo } from "@/types/restaurant";

export const RESTAURANT_INFO: RestaurantInfo = {
  name: "Pista House",
  projectTitle: "RestaurantPro",
  tagline: "Hyderabadi Dum Craft, Served in Kurnool",
  city: "Kurnool",
  state: "Andhra Pradesh",
  country: "India",
  establishedNote: "Celebrating Deccan culinary heritage",
  addressLines: [
    "Main Road, Near Raj Vihar (Sample Address)",
    "Kurnool, Andhra Pradesh 518001, India",
  ],
  phoneDisplay: "+91 85180 00000 (Sample)",
  emailDisplay: "hello@pistahouse-kurnool.example",
  hours: [
    { days: "Monday – Thursday", hours: "12:00 PM – 10:30 PM" },
    { days: "Friday – Sunday", hours: "12:00 PM – 11:30 PM" },
  ],
};

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", variant: "link" },
  { label: "Menu", href: "/menu", variant: "link" },
  { label: "About", href: "/#about", variant: "link" },
  { label: "Contact", href: "/#contact", variant: "link" },
  { label: "Order Online", href: "/order-online", variant: "outline" },
  { label: "Book a Table", href: "/reservations", variant: "solid" },
];

export const FOOTER_LINKS = {
  explore: [
    { label: "Home", href: "/" },
    { label: "Menu", href: "/menu" },
    { label: "Our Story", href: "/#about" },
    { label: "Contact & Directions", href: "/contact" },
    { label: "FAQ", href: "/faq" },
  ],
  guestServices: [
    { label: "Order Online", href: "/order-online" },
    { label: "Shopping Cart", href: "/cart" },
    { label: "My Orders", href: "/orders" },
    { label: "Book a Table", href: "/reservations" },
    { label: "My Account / Sign In", href: "/account" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Cancellation & Refunds", href: "/refund-policy" },
  ],
};
