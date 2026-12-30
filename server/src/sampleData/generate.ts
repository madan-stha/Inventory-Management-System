import { randomUUID } from "crypto";

/**
 * Builds two years of believable trading history ending today: sales, restocking
 * purchases, purchase orders, monthly expenses and the matching stock
 * movements. A fixed random
 * seed makes the shape of the data the same on every run; only the dates move
 * so the dashboard's "last 30 days" always has something to show.
 */

export interface SeedProduct {
  productId: string;
  name: string;
  price: number;
  rating?: number | null;
}

const DAYS = 730;
const DAY_MS = 24 * 60 * 60 * 1000;

export const SUPPLIERS = [
  {
    name: "Greenleaf Growers",
    email: "orders@greenleaf.example",
    phone: "+1 555 0101",
  },
  {
    name: "Prairie Seed Co.",
    email: "sales@prairieseed.example",
    phone: "+1 555 0102",
  },
  {
    name: "Coastal Nursery Supply",
    email: "hello@coastalnursery.example",
    phone: "+1 555 0103",
  },
  {
    name: "Highland Botanicals",
    email: "trade@highland.example",
    phone: "+1 555 0104",
  },
  { name: "Desert Bloom Wholesale", email: null, phone: "+1 555 0105" },
];

const CATEGORIES = [
  "Perennials",
  "Shrubs",
  "Wildflowers",
  "Grasses & Ferns",
  "Succulents",
];

// Small deterministic PRNG (mulberry32).
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function generateSampleData(products: SeedProduct[], now = new Date()) {
  const random = createRandom(20240818);
  const between = (min: number, max: number) => min + random() * (max - min);
  const intBetween = (min: number, max: number) =>
    Math.floor(between(min, max + 1));
  const poisson = (mean: number) => {
    const limit = Math.exp(-mean);
    let k = 0;
    let p = random();
    while (p > limit) {
      k++;
      p *= random();
    }
    return k;
  };

  // Midnight UTC, DAYS - 1 days ago: day 0 of the simulation.
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const firstDay = today - (DAYS - 1) * DAY_MS;

  // Some products sell far more than others: shuffle, then give a falling weight.
  const order = products.map((_, i) => i).sort(() => random() - 0.5);
  const weights = new Array<number>(products.length);
  // Suppliers by sales rank; the last (late) one gets the best seller.
  const supplierIndex = new Array<number>(products.length);
  order.forEach((productIndex, rank) => {
    weights[productIndex] = 1 / Math.pow(rank + 1, 0.9);
    supplierIndex[productIndex] =
      SUPPLIERS.length - 1 - (rank % SUPPLIERS.length);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const pickProduct = () => {
    let r = random() * totalWeight;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return weights.length - 1;
  };

  const state = products.map((product) => ({
    stock: intBetween(30, 90),
    reorderLevel: 5 * intBetween(3, 8),
    unitCost: round2(product.price * between(0.55, 0.7)),
    restockDay: null as number | null,
  }));

  // Every history starts with the opening stock, so it adds up from zero.
  const openingTime = new Date(firstDay + 7 * 3600 * 1000);
  const movementsStart = state.map((s, i) => ({
    productId: products[i].productId,
    type: "ADJUSTMENT" as const,
    reason: "OPENING_STOCK",
    quantityChange: s.stock,
    stockAfter: s.stock,
    createdAt: openingTime,
  }));

  const sales: {
    saleId: string;
    productId: string;
    timestamp: Date;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
  }[] = [];
  const purchases: {
    purchaseId: string;
    productId: string;
    timestamp: Date;
    quantity: number;
    unitCost: number;
    totalCost: number;
    orderId?: string;
  }[] = [];
  const movements: {
    productId: string;
    type: "SALE" | "PURCHASE" | "ADJUSTMENT";
    reason?: string;
    quantityChange: number;
    stockAfter: number;
    saleId?: string;
    purchaseId?: string;
    createdAt: Date;
  }[] = [...movementsStart];
  const expenses: {
    expenseId: string;
    category: string;
    amount: number;
    timestamp: Date;
  }[] = [];

  const at = (dayStart: number, fromHour: number, toHour: number) =>
    new Date(dayStart + Math.floor(between(fromHour, toHour) * 3600 * 1000));

  for (let day = 0; day < DAYS; day++) {
    const dayStart = firstDay + day * DAY_MS;
    const date = new Date(dayStart);
    const isToday = dayStart === today;
    // Today only runs up to the current time.
    const lastHour = isToday ? (now.getTime() - dayStart) / 3600000 : 24;

    // Deliveries arrive in the morning, before the shop opens.
    state.forEach((s, i) => {
      if (s.restockDay !== day || lastHour < 9) return;
      // The last supplier has missed its deliveries for the past two months, so
      // some of its products are running low: something for the alerts.
      if (supplierIndex[i] === SUPPLIERS.length - 1 && day >= DAYS - 60) {
        return;
      }
      const quantity = intBetween(60, 160);
      const purchaseId = randomUUID();
      const timestamp = at(dayStart, 8, 9);
      s.stock += quantity;
      s.restockDay = null;
      purchases.push({
        purchaseId,
        productId: products[i].productId,
        timestamp,
        quantity,
        unitCost: s.unitCost,
        totalCost: round2(s.unitCost * quantity),
      });
      movements.push({
        productId: products[i].productId,
        type: "PURCHASE",
        quantityChange: quantity,
        stockAfter: s.stock,
        purchaseId,
        createdAt: timestamp,
      });
    });

    // Busier on weekdays, and the business grows over the year.
    const weekday = date.getUTCDay() !== 0 && date.getUTCDay() !== 6;
    const growth = 0.7 + 0.6 * (day / DAYS);
    const closeHour = Math.min(19, lastHour);
    const count = closeHour > 9 ? poisson((weekday ? 4 : 2.2) * growth) : 0;
    const times = Array.from({ length: count }, () =>
      at(dayStart, 9, closeHour)
    ).sort((a, b) => a.getTime() - b.getTime());

    for (const timestamp of times) {
      const i = pickProduct();
      const s = state[i];
      const quantity = 1 + Math.floor(Math.pow(random(), 2) * 6);
      if (s.stock < quantity) continue; // out of stock: the sale is lost
      const discounted = random() < 0.15;
      const unitPrice = round2(products[i].price * (discounted ? 0.9 : 1));
      const saleId = randomUUID();
      s.stock -= quantity;
      sales.push({
        saleId,
        productId: products[i].productId,
        timestamp,
        quantity,
        unitPrice,
        totalAmount: round2(unitPrice * quantity),
      });
      movements.push({
        productId: products[i].productId,
        type: "SALE",
        quantityChange: -quantity,
        stockAfter: s.stock,
        saleId,
        createdAt: timestamp,
      });
    }

    // Reorder anything running low; it arrives a few days later.
    state.forEach((s) => {
      if (s.stock <= s.reorderLevel && s.restockDay === null) {
        s.restockDay = day + intBetween(5, 14); // supplier lead time
      }
    });

    // Running costs.
    const addExpense = (category: string, min: number, max: number) =>
      expenses.push({
        expenseId: randomUUID(),
        category,
        amount: round2(between(min, max)),
        timestamp: at(dayStart, 10, Math.min(17, Math.max(10, lastHour))),
      });
    if (lastHour < 10) continue;
    const dayOfMonth = date.getUTCDate();
    if (dayOfMonth === 28) addExpense("Salaries", 13200, 14100);
    if (dayOfMonth === 5) addExpense("Office", 2100, 2800);
    if (dayOfMonth === 15 && date.getUTCMonth() % 3 === 0) {
      addExpense("Professional", 900, 1800);
    }
    if (random() < 0.08) addExpense("Office", 40, 320);
  }

  // The latest deliveries came from purchase orders. The late supplier still
  // owes one, and another order is waiting to be placed.
  const supplierOf = (productId: string) =>
    SUPPLIERS[
      supplierIndex[products.findIndex((p) => p.productId === productId)]
    ].name;
  const runningLow = (supplier: number, count: number) =>
    products
      .map((product, i) => ({ ...state[i], productId: product.productId, i }))
      .filter(({ i }) => supplierIndex[i] === supplier)
      .sort((a, b) => a.stock / a.reorderLevel - b.stock / b.reorderLevel)
      .slice(0, count)
      .map(({ productId, reorderLevel, unitCost }) => ({
        productId,
        quantity: reorderLevel * 2,
        unitCost,
        receivedQuantity: null as number | null,
      }));
  const late = SUPPLIERS.length - 1;
  const orderedAt = new Date(today - 21 * DAY_MS + 10 * 3600 * 1000);
  const orders = [
    ...purchases.slice(-6).map((purchase) => {
      const orderId = randomUUID();
      purchase.orderId = orderId;
      const placedAt = new Date(purchase.timestamp.getTime() - 7 * DAY_MS);
      const { productId, quantity, unitCost } = purchase;
      return {
        orderId,
        supplierName: supplierOf(productId),
        status: "RECEIVED" as const,
        note: null as string | null,
        createdAt: placedAt,
        orderedAt: placedAt as Date | null,
        receivedAt: purchase.timestamp as Date | null,
        items: [
          {
            productId,
            quantity,
            unitCost,
            receivedQuantity: quantity as number | null,
          },
        ],
      };
    }),
    {
      orderId: randomUUID(),
      supplierName: SUPPLIERS[late].name,
      status: "ORDERED" as const,
      note: "Late: ask when this will arrive",
      createdAt: orderedAt,
      orderedAt,
      receivedAt: null,
      items: runningLow(late, 3),
    },
    {
      orderId: randomUUID(),
      supplierName: SUPPLIERS[0].name,
      status: "DRAFT" as const,
      note: null,
      createdAt: new Date(today - 9 * 3600 * 1000),
      orderedAt: null,
      receivedAt: null,
      items: runningLow(0, 2),
    },
    // Numbered in this order.
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return {
    orders,
    products: products.map((product, i) => ({
      productId: product.productId,
      name: product.name,
      price: product.price,
      rating: product.rating ?? null,
      stockQuantity: state[i].stock,
      reorderLevel: state[i].reorderLevel,
      sku: `PLT-${String(i + 1).padStart(4, "0")}`,
      category: CATEGORIES[i % CATEGORIES.length],
      supplierName: SUPPLIERS[supplierIndex[i]].name,
      createdAt: openingTime,
    })),
    sales,
    purchases,
    movements,
    expenses,
  };
}
