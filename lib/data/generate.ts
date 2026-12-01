import {
  CHANNELS,
  CHANNEL_WEIGHTS,
  COUNTRIES,
  FIRST_NAMES,
  LAST_NAMES,
  PAYMENT_METHODS,
  PAYMENT_WEIGHTS,
  PRODUCT_SEED,
} from "./catalog";
import { mulberry32, normal, pick, poisson, randInt, weighted, type Rng } from "./prng";
import type {
  CategoryId,
  Channel,
  Customer,
  Dataset,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  TimelineEvent,
} from "./types";

export const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

/** First day of data: Dec 1, 2024 (UTC). */
export const DATA_START = Date.UTC(2024, 11, 1);
/** Two full years, so every range (including 12 months) has a previous period to compare with. */
export const DATA_DAYS = 730;
/** The dataset is frozen at midnight after the last day (Dec 1, 2026 00:00 UTC). */
export const DATA_NOW = DATA_START + DATA_DAYS * DAY_MS;

const SEED = 20261130;
const CUSTOMER_COUNT = 420;

const MONTH_SEASON = [0.86, 0.84, 0.94, 1.0, 1.04, 0.96, 0.9, 0.92, 0.98, 1.04, 1.24, 1.32];
// Sunday first, matching Date#getUTCDay.
const WEEKDAY = [1.12, 1.05, 0.98, 0.97, 1.0, 0.92, 0.96];

const CATEGORY_SEASON: Record<CategoryId, number[]> = {
  kitchen: [1, 0.95, 0.95, 1, 1, 0.95, 0.95, 1, 1, 1.05, 1.15, 1.25],
  textiles: [1.1, 1, 1, 0.95, 0.9, 0.9, 0.9, 0.95, 1, 1.1, 1.2, 1.25],
  lighting: [1.2, 1, 0.85, 0.75, 0.7, 0.65, 0.65, 0.75, 0.95, 1.25, 1.4, 1.5],
  decor: [1, 1, 1, 1.05, 1.05, 1, 1, 1, 1, 1.05, 1.15, 1.2],
  outdoor: [0.4, 0.45, 0.8, 1.4, 1.8, 1.9, 1.8, 1.5, 0.9, 0.6, 0.5, 0.45],
};

/** Black Friday / Cyber Monday style peaks, keyed by "YYYY-MM-DD". */
const PROMO_DAYS: Record<string, number> = {
  "2024-12-02": 1.8,
  "2025-11-28": 2.6,
  "2025-11-29": 1.7,
  "2025-11-30": 1.5,
  "2025-12-01": 2.1,
  "2026-11-27": 2.7,
  "2026-11-28": 1.8,
  "2026-11-29": 1.6,
  "2026-11-30": 2.2,
};

// Evening-heavy shopping pattern, UTC hours 0-23.
const HOUR_WEIGHTS = [
  2, 1.5, 1, 0.6, 0.4, 0.4, 0.6, 1.2, 2, 2.6, 3, 3.2, 3.4, 3.3, 3.2, 3.2, 3.4, 3.8, 4.4, 5, 5.4, 5.2, 4.2, 3,
];
const HOURS = HOUR_WEIGHTS.map((_, i) => i);

/** Products that the demo deliberately shows as low or out of stock. */
const STOCK_OVERRIDES: Record<string, number> = {
  "Speckled stoneware mug": 9,
  "Waffle-weave bath towel": 14,
  "Beeswax taper candles, set of 6": 11,
  "Chunky knit throw": 6,
  "Ribbed glass vase": 4,
  "Solar string lights": 0,
  "Arched wall mirror": 0,
};

const SKU_PREFIX: Record<CategoryId, string> = {
  kitchen: "KIT",
  textiles: "BED",
  lighting: "LGT",
  decor: "DEC",
  outdoor: "OUT",
};

const EMAIL_DOMAINS = ["example.com", "example.net", "example.org"];

function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildProducts(rng: Rng): Product[] {
  const counters: Record<CategoryId, number> = { kitchen: 0, textiles: 0, lighting: 0, decor: 0, outdoor: 0 };
  return PRODUCT_SEED.map(([name, category, price, popularity], i) => {
    counters[category] += 1;
    const reorderPoint = randInt(rng, 15, 30);
    const baseStock = randInt(rng, 34, 190);
    const stock = name in STOCK_OVERRIDES ? STOCK_OVERRIDES[name] : baseStock;
    return {
      id: `p${String(i + 1).padStart(2, "0")}`,
      sku: `${SKU_PREFIX[category]}-${String(100 + counters[category] * 7 + i).padStart(3, "0")}`,
      name,
      category,
      price,
      stock,
      reorderPoint,
      popularity,
    };
  });
}

interface CustomerSeed extends Customer {
  loyalty: number;
  preferredChannel: Channel;
  churnDay: number;
  lastDay: number;
  joined: boolean;
}

function buildCustomers(rng: Rng): CustomerSeed[] {
  const used = new Set<string>();
  const customers: CustomerSeed[] = [];
  const countryWeights = COUNTRIES.map((c) => c.weight);
  const channelWeights = CHANNELS.map((c) => CHANNEL_WEIGHTS[c]);
  while (customers.length < CUSTOMER_COUNT) {
    const first = pick(rng, FIRST_NAMES);
    const last = pick(rng, LAST_NAMES);
    const name = `${first} ${last}`;
    if (used.has(name)) continue;
    used.add(name);
    const country = weighted(rng, COUNTRIES, countryWeights);
    const style = rng();
    const local =
      style < 0.5
        ? `${first}.${last}`
        : style < 0.8
          ? `${first}${last[0]}${randInt(rng, 10, 99)}`
          : `${first[0]}${last}`;
    const n = customers.length + 1;
    customers.push({
      id: `c${String(n).padStart(4, "0")}`,
      name,
      email: `${local.toLowerCase()}@${pick(rng, EMAIL_DOMAINS)}`,
      country: country.code,
      city: pick(rng, country.cities),
      joinedAt: 0,
      // Heavy-tailed loyalty so a small group of customers places many orders.
      loyalty: Math.pow(1 - rng() * 0.92, -0.9),
      preferredChannel: weighted(rng, CHANNELS, channelWeights),
      churnDay: 0,
      lastDay: 0,
      joined: false,
    });
  }
  return customers;
}

function dailyLambda(rng: Rng, day: number): number {
  const ms = DATA_START + day * DAY_MS;
  const date = new Date(ms);
  const t = day / (DATA_DAYS - 1);
  const trend = 2.9 + 2.95 * t;
  const season = MONTH_SEASON[date.getUTCMonth()];
  const weekday = WEEKDAY[date.getUTCDay()];
  const promo = PROMO_DAYS[isoDay(ms)] ?? 1;
  const noise = Math.exp(0.16 * normal(rng));
  return trend * season * weekday * promo * noise;
}

function pickItems(rng: Rng, products: Product[], month: number): OrderItem[] {
  const lines = weighted(rng, [1, 2, 3, 4], [55, 28, 12, 5]);
  const weights = products.map((p) => p.popularity * CATEGORY_SEASON[p.category][month]);
  const chosen = new Set<string>();
  const items: OrderItem[] = [];
  let guard = 0;
  while (items.length < lines && guard < 20) {
    guard++;
    const product = weighted(rng, products, weights);
    if (chosen.has(product.id)) continue;
    chosen.add(product.id);
    items.push({
      productId: product.id,
      quantity: weighted(rng, [1, 2, 3], [82, 14, 4]),
      unitPrice: product.price,
    });
  }
  return items;
}

function buildTimeline(
  rng: Rng,
  placedAt: number,
  domestic: boolean,
  outcome: "normal" | "cancel" | "refund",
  paymentMethod: string,
): TimelineEvent[] {
  const events: TimelineEvent[] = [{ type: "placed", at: placedAt }];
  const paidAt = placedAt + randInt(rng, 20, 180) * 1000;
  events.push({ type: "paid", at: paidAt, note: `Payment captured by ${paymentMethod}` });

  if (outcome === "cancel") {
    events.push({
      type: "cancelled",
      at: paidAt + randInt(rng, 1, 16) * HOUR_MS + randInt(rng, 0, 59) * 60_000,
      note: pick(rng, [
        "Cancelled at the customer's request, payment voided",
        "Cancelled: shipping address could not be verified",
        "Cancelled: duplicate order, payment voided",
      ]),
    });
    return events;
  }

  const shippedAt = placedAt + randInt(rng, 16, 52) * HOUR_MS + randInt(rng, 0, 59) * 60_000;
  events.push({
    type: "shipped",
    at: shippedAt,
    note: domestic ? "Handed to carrier, standard ground" : "Handed to carrier, international tracked",
  });
  const transitDays = domestic ? randInt(rng, 2, 5) : randInt(rng, 4, 9);
  const deliveredAt = shippedAt + transitDays * DAY_MS + randInt(rng, -3, 5) * HOUR_MS;
  events.push({ type: "delivered", at: deliveredAt, note: "Delivered, signature not required" });

  if (outcome === "refund") {
    events.push({
      type: "refunded",
      at: deliveredAt + randInt(rng, 1, 10) * DAY_MS + randInt(rng, 0, 8) * HOUR_MS,
      note: pick(rng, [
        "Return received, refund issued to original payment method",
        "Item arrived damaged, refund issued",
        "Return received: changed mind, refund issued",
        "Wrong colour delivered, refund issued",
      ]),
    });
  }
  return events;
}

const STATUS_FROM_EVENT: Record<TimelineEvent["type"], OrderStatus> = {
  placed: "paid",
  paid: "paid",
  shipped: "shipped",
  delivered: "delivered",
  refunded: "refunded",
  cancelled: "cancelled",
};

export function generateDataset(seed = SEED): Dataset {
  const rng = mulberry32(seed);
  const products = buildProducts(rng);
  const customers = buildCustomers(rng);

  // 1. How many orders land on each day.
  const perDay: number[] = [];
  for (let d = 0; d < DATA_DAYS; d++) perDay.push(poisson(rng, dailyLambda(rng, d)));
  let remainingOrders = perDay.reduce((a, b) => a + b, 0);

  const paymentWeights = PAYMENT_WEIGHTS;
  const channelWeights = CHANNELS.map((c) => CHANNEL_WEIGHTS[c]);
  const domesticByCountry = new Map(COUNTRIES.map((c) => [c.code, c.domestic]));

  const joined: CustomerSeed[] = [];
  let nextCustomer = 0;
  const draft: Omit<Order, "id">[] = [];

  for (let d = 0; d < DATA_DAYS; d++) {
    const dayStart = DATA_START + d * DAY_MS;
    const date = new Date(dayStart);
    const month = date.getUTCMonth();
    const t = d / (DATA_DAYS - 1);
    const promo = (PROMO_DAYS[isoDay(dayStart)] ?? 1) > 1.4;
    const dayOrders: Omit<Order, "id">[] = [];

    for (let k = 0; k < perDay[d]; k++) {
      const remainingCustomers = CUSTOMER_COUNT - nextCustomer;
      let pNew = remainingOrders > 0 ? remainingCustomers / remainingOrders : 1;
      if (joined.length < 25) pNew = Math.max(pNew, 0.75);

      let customer: CustomerSeed;
      let isFirstOrder = false;
      if (remainingCustomers > 0 && (joined.length === 0 || rng() < pNew)) {
        customer = customers[nextCustomer++];
        customer.joined = true;
        customer.churnDay = d + Math.round(-Math.log(Math.max(rng(), 1e-6)) * 340);
        joined.push(customer);
        isFirstOrder = true;
      } else {
        const eligible = joined.filter((c) => c.churnDay >= d);
        const pool = eligible.length > 0 ? eligible : joined;
        // Customers who bought recently are less likely to buy again right away.
        customer = weighted(
          rng,
          pool,
          pool.map((c) => c.loyalty * Math.pow(Math.min(1, (d - c.lastDay + 1) / 50), 1.6)),
        );
      }
      customer.lastDay = d;
      remainingOrders--;

      const hour = weighted(rng, HOURS, HOUR_WEIGHTS);
      const placedAt = dayStart + hour * HOUR_MS + randInt(rng, 0, 59) * 60_000 + randInt(rng, 0, 59) * 1000;
      const channel = rng() < 0.7 ? customer.preferredChannel : weighted(rng, CHANNELS, channelWeights);
      const paymentMethod = weighted(rng, PAYMENT_METHODS, paymentWeights);
      const items = pickItems(rng, products, month);
      const subtotal = round2(items.reduce((s, it) => s + it.quantity * it.unitPrice, 0));

      let discountRate = 0;
      if (promo && rng() < 0.7) discountRate = 0.2;
      else if (isFirstOrder && rng() < 0.3) discountRate = 0.1;
      else if (rng() < 0.08) discountRate = 0.1;
      const discount = round2(subtotal * discountRate);

      const domestic = domesticByCountry.get(customer.country) ?? false;
      const afterDiscount = subtotal - discount;
      const shipping = domestic ? (afterDiscount >= 75 ? 0 : 6.95) : afterDiscount >= 150 ? 0 : 14.95;
      const total = round2(afterDiscount + shipping);

      const roll = rng();
      const refundP = 0.076 - 0.024 * t;
      const outcome = roll < 0.024 ? "cancel" : roll < 0.024 + refundP ? "refund" : "normal";
      const timeline = buildTimeline(rng, placedAt, domestic, outcome, paymentMethod).filter(
        (e) => e.at < DATA_NOW,
      );
      const status = STATUS_FROM_EVENT[timeline[timeline.length - 1].type];

      dayOrders.push({
        placedAt,
        day: d,
        customerId: customer.id,
        channel,
        country: customer.country,
        status,
        paymentMethod,
        items,
        itemCount: items.reduce((s, it) => s + it.quantity, 0),
        subtotal,
        discount,
        shipping,
        total,
        timeline,
      });
    }

    dayOrders.sort((a, b) => a.placedAt - b.placedAt);
    draft.push(...dayOrders);
  }

  const orders: Order[] = draft.map((o, i) => ({ ...o, id: `LW-${10001 + i}` }));

  // A customer's join date is the date of their first order.
  const firstOrder = new Map<string, number>();
  for (const o of orders) {
    if (!firstOrder.has(o.customerId)) firstOrder.set(o.customerId, o.placedAt);
  }
  const finalCustomers: Customer[] = customers
    .filter((c) => firstOrder.has(c.id))
    .map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      country: c.country,
      city: c.city,
      joinedAt: firstOrder.get(c.id) ?? DATA_START,
    }));

  return {
    products,
    customers: finalCustomers,
    orders,
    productById: new Map(products.map((p) => [p.id, p])),
    customerById: new Map(finalCustomers.map((c) => [c.id, c])),
    orderById: new Map(orders.map((o) => [o.id, o])),
    start: DATA_START,
    lastDay: DATA_START + (DATA_DAYS - 1) * DAY_MS,
    days: DATA_DAYS,
  };
}
