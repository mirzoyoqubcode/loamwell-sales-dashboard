import type { Category, CategoryId, Channel, CountryCode, OrderStatus, PaymentMethod } from "./types";

export const STORE_NAME = "Loamwell";

export const CATEGORIES: Category[] = [
  { id: "kitchen", label: "Kitchen & dining" },
  { id: "textiles", label: "Bedding & bath" },
  { id: "lighting", label: "Lighting" },
  { id: "decor", label: "Decor" },
  { id: "outdoor", label: "Outdoor living" },
];

export const CATEGORY_LABEL: Record<CategoryId, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
) as Record<CategoryId, string>;

export const CHANNELS: Channel[] = ["web", "mobile", "marketplace"];

export const CHANNEL_LABEL: Record<Channel, string> = {
  web: "Web store",
  mobile: "Mobile app",
  marketplace: "Marketplace",
};

export const STATUSES: OrderStatus[] = ["paid", "shipped", "delivered", "refunded", "cancelled"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

export const PAYMENT_METHODS: PaymentMethod[] = ["Card", "PayPal", "Apple Pay", "Klarna"];

export interface CountryInfo {
  code: CountryCode;
  name: string;
  weight: number;
  cities: string[];
  domestic: boolean;
}

export const COUNTRIES: CountryInfo[] = [
  { code: "US", name: "United States", weight: 38, domestic: true, cities: ["New York", "Austin", "Portland", "Chicago", "Denver", "Seattle", "Atlanta"] },
  { code: "GB", name: "United Kingdom", weight: 16, domestic: false, cities: ["London", "Manchester", "Bristol", "Leeds", "Edinburgh"] },
  { code: "CA", name: "Canada", weight: 12, domestic: false, cities: ["Toronto", "Vancouver", "Montreal", "Calgary"] },
  { code: "DE", name: "Germany", weight: 10, domestic: false, cities: ["Berlin", "Hamburg", "Munich", "Cologne"] },
  { code: "AU", name: "Australia", weight: 8, domestic: false, cities: ["Melbourne", "Sydney", "Brisbane", "Perth"] },
  { code: "NL", name: "Netherlands", weight: 7, domestic: false, cities: ["Amsterdam", "Utrecht", "Rotterdam"] },
  { code: "FR", name: "France", weight: 5, domestic: false, cities: ["Paris", "Lyon", "Bordeaux"] },
  { code: "SE", name: "Sweden", weight: 4, domestic: false, cities: ["Stockholm", "Gothenburg", "Malmo"] },
];

export const COUNTRY_NAME: Record<CountryCode, string> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c.name]),
) as Record<CountryCode, string>;

/** [name, category, price, popularity] */
export const PRODUCT_SEED: [string, CategoryId, number, number][] = [
  ["Speckled stoneware mug", "kitchen", 24, 1.6],
  ["Hand-thrown serving bowl", "kitchen", 58, 0.9],
  ["Walnut cutting board", "kitchen", 64, 1.1],
  ["Linen napkins, set of 4", "kitchen", 32, 1.2],
  ["Enamel pour-over kettle", "kitchen", 78, 0.8],
  ["Glass storage jars, set of 3", "kitchen", 36, 1.0],
  ["Olive wood salad servers", "kitchen", 28, 0.9],
  ["Stoneware dinner plates, set of 4", "kitchen", 96, 0.7],

  ["Stonewashed linen duvet cover", "textiles", 189, 0.7],
  ["Waffle-weave bath towel", "textiles", 42, 1.4],
  ["Organic cotton sheet set", "textiles", 148, 0.9],
  ["Chunky knit throw", "textiles", 112, 1.0],
  ["Turkish cotton hand towels, pair", "textiles", 34, 1.1],
  ["Linen pillowcases, pair", "textiles", 54, 1.0],
  ["Wool blend bath mat", "textiles", 48, 0.8],
  ["Quilted cotton coverlet", "textiles", 165, 0.5],

  ["Rattan pendant shade", "lighting", 129, 0.7],
  ["Ceramic table lamp", "lighting", 145, 0.8],
  ["Brass reading lamp", "lighting", 168, 0.5],
  ["Paper lantern floor lamp", "lighting", 118, 0.6],
  ["Beeswax taper candles, set of 6", "lighting", 22, 1.5],
  ["Amber glass tealight holders", "lighting", 26, 1.1],
  ["Plug-in wall sconce", "lighting", 96, 0.6],
  ["Rechargeable table light", "lighting", 74, 0.9],

  ["Ribbed glass vase", "decor", 38, 1.2],
  ["Round jute rug, 120 cm", "decor", 135, 0.6],
  ["Oak picture ledge", "decor", 46, 0.8],
  ["Dried pampas bundle", "decor", 29, 1.1],
  ["Woven seagrass basket", "decor", 44, 1.2],
  ["Linen-bound photo album", "decor", 39, 0.7],
  ["Arched wall mirror", "decor", 210, 0.4],
  ["Ceramic incense holder", "decor", 18, 1.0],

  ["Teak folding stool", "outdoor", 88, 0.6],
  ["Outdoor cotton cushion", "outdoor", 52, 0.9],
  ["Galvanized watering can", "outdoor", 46, 0.8],
  ["Cedar herb planter box", "outdoor", 64, 0.8],
  ["Solar string lights", "outdoor", 38, 1.3],
  ["Recycled outdoor rug", "outdoor", 118, 0.5],
  ["Enamel picnic set", "outdoor", 72, 0.6],
  ["Canvas hammock", "outdoor", 134, 0.4],
];

export const FIRST_NAMES = [
  "Amara", "Ben", "Chloe", "Daniel", "Elena", "Felix", "Grace", "Hugo", "Isla", "Jonah",
  "Kira", "Leo", "Maya", "Noah", "Olivia", "Priya", "Quinn", "Rafael", "Sofia", "Theo",
  "Uma", "Victor", "Willa", "Xavier", "Yara", "Zane", "Aiko", "Bram", "Camila", "Dev",
  "Esme", "Finn", "Gemma", "Hana", "Ivan", "Jade", "Kofi", "Lena", "Mateo", "Nadia",
  "Omar", "Pia", "Ravi", "Sanne", "Tomas", "Lucia", "Henrik", "Mei", "Arjun", "Freya",
];

export const LAST_NAMES = [
  "Abara", "Bergstrom", "Castillo", "Dupont", "Eriksen", "Fischer", "Garcia", "Hartley", "Ibsen", "Jansen",
  "Kowalski", "Laurent", "Moreau", "Nakamura", "Okafor", "Patel", "Quintero", "Rossi", "Schmidt", "Tanaka",
  "Underwood", "Vasquez", "Whitfield", "Yilmaz", "Zielinski", "Ahmadi", "Brooks", "Chen", "Delgado", "Ellison",
  "Fontaine", "Gallagher", "Holm", "Iversen", "Jovanovic", "Kim", "Lindqvist", "Mendes", "Novak", "Osei",
];

export const CHANNEL_WEIGHTS: Record<Channel, number> = { web: 52, mobile: 33, marketplace: 15 };

export const PAYMENT_WEIGHTS = [64, 18, 12, 6];

export const STATUS_ORDER: Record<OrderStatus, number> = {
  paid: 0,
  shipped: 1,
  delivered: 2,
  refunded: 3,
  cancelled: 4,
};
