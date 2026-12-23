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
    "Sample Address — Main Road, Near Raj Vihar",
    "Kurnool, Andhra Pradesh 518001, India",
  ],
  phoneDisplay: "+91 00000 00000 (Placeholder)",
  emailDisplay: "hello@pistahouse-kurnool.example",
  hours: [
    { days: "Monday – Thursday", hours: "12:00 PM – 10:30 PM (Sample)" },
    { days: "Friday – Sunday", hours: "12:00 PM – 11:30 PM (Sample)" },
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
    { label: "Menu Preview", href: "/menu" },
    { label: "Our Story", href: "/#about" },
    { label: "Visit & Contact", href: "/#contact" },
  ],
  guestServices: [
    { label: "Order Online", href: "/order-online" },
    { label: "Shopping Cart", href: "/cart" },
    { label: "My Orders", href: "/orders" },
    { label: "My Account / Sign In", href: "/account" },
    { label: "Book a Table", href: "/reservations" },
    { label: "Admin Dashboard", href: "/admin" },
    { label: "Super Admin Console", href: "/super-admin" },
  ],
};
