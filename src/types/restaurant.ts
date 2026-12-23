export type DishCategory =
  | "Biryani"
  | "Starters"
  | "Kebabs"
  | "Curries"
  | "Indian Breads"
  | "Desserts"
  | "Beverages";

export type DietaryType = "non-veg" | "veg";

export type AvailabilityStatus = "available" | "limited" | "unavailable";

export interface MenuItem {
  id: string;
  name: string;
  category: DishCategory;
  description: string;
  longDescription?: string;
  priceInr: number;
  dietary: DietaryType;
  availability: AvailabilityStatus;
  spiceLevel?: 1 | 2 | 3;
  portionSize?: string;
  highlights?: string[];
  isPopular?: boolean;
  isSignature?: boolean;
  servingNote?: string;
  image: string;
}

export interface NavItem {
  label: string;
  href: string;
  variant?: "link" | "outline" | "solid";
}

export interface OpeningHour {
  days: string;
  hours: string;
}

export interface RestaurantInfo {
  name: string;
  projectTitle: string;
  tagline: string;
  city: string;
  state: string;
  country: string;
  establishedNote: string;
  addressLines: string[];
  phoneDisplay: string;
  emailDisplay: string;
  hours: OpeningHour[];
}

export type FulfillmentType = "delivery" | "takeaway";

export interface CartLineItem {
  itemId: string;
  quantity: number;
}

export interface ResolvedCartItem {
  item: MenuItem;
  quantity: number;
  lineTotalInr: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalInr: number;
  deliveryFeeInr: number;
  totalInr: number;
}

export interface CheckoutFormValues {
  customerName: string;
  mobileNumber: string;
  deliveryAddress: string;
  instructions: string;
}

export type CheckoutFieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export interface DemoOrderReceipt {
  demoReference: string;
  validatedAt: string;
  transmitted: false;
  fulfillment: FulfillmentType;
  customer: CheckoutFormValues;
  items: Array<{
    itemId: string;
    name: string;
    unitPriceInr: number;
    quantity: number;
    lineTotalInr: number;
  }>;
  totals: CartTotals;
  message: string;
}
