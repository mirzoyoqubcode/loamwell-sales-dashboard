export type CategoryId = "kitchen" | "textiles" | "lighting" | "decor" | "outdoor";

export type OrderStatus = "paid" | "shipped" | "delivered" | "refunded" | "cancelled";

export type Channel = "web" | "mobile" | "marketplace";

export type CountryCode = "US" | "GB" | "CA" | "DE" | "NL" | "AU" | "FR" | "SE";

export type PaymentMethod = "Card" | "PayPal" | "Apple Pay" | "Klarna";

export type TimelineEventType = "placed" | "paid" | "shipped" | "delivered" | "refunded" | "cancelled";

export interface Category {
  id: CategoryId;
  label: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: CategoryId;
  /** Unit price in USD. */
  price: number;
  stock: number;
  reorderPoint: number;
  /** Relative demand weight used by the generator. */
  popularity: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  country: CountryCode;
  city: string;
  /** Epoch ms of the customer's first order. */
  joinedAt: number;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface TimelineEvent {
  type: TimelineEventType;
  /** Epoch ms. */
  at: number;
  note?: string;
}

export interface Order {
  id: string;
  /** Epoch ms. */
  placedAt: number;
  /** Day index from the dataset start (0-based). */
  day: number;
  customerId: string;
  channel: Channel;
  country: CountryCode;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  /** Events that have happened as of the dataset end, oldest first. */
  timeline: TimelineEvent[];
}

export interface Dataset {
  products: Product[];
  customers: Customer[];
  /** Sorted by placedAt ascending. */
  orders: Order[];
  productById: Map<string, Product>;
  customerById: Map<string, Customer>;
  orderById: Map<string, Order>;
  /** Epoch ms of the first day (00:00 UTC). */
  start: number;
  /** Epoch ms of the last day (00:00 UTC). */
  lastDay: number;
  /** Number of days covered. */
  days: number;
}
