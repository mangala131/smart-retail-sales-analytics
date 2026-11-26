import { RawRow } from '../types/retail';

interface CatalogItem {
  productId: string;
  productName: string;
  category: string;
  unitPrice: number;
  unitCost: number;
  weight: number;
  trend: 'growing' | 'stable' | 'declining';
}

const CATALOG: CatalogItem[] = [
  // Electronics (includes high-revenue, low-margin flagship items)
  { productId: 'SKU-EL-101', productName: 'ProView 27" 4K Monitor', category: 'Electronics', unitPrice: 349.0, unitCost: 312.0, weight: 8, trend: 'growing' },
  { productId: 'SKU-EL-102', productName: 'AeroSound Wireless Earbuds', category: 'Electronics', unitPrice: 79.0, unitCost: 42.0, weight: 14, trend: 'growing' },
  { productId: 'SKU-EL-103', productName: 'USB-C 65W Fast Charger', category: 'Electronics', unitPrice: 34.0, unitCost: 14.5, weight: 18, trend: 'stable' },
  { productId: 'SKU-EL-104', productName: 'SmartHome Wi-Fi Plug (2-Pack)', category: 'Electronics', unitPrice: 28.0, unitCost: 13.0, weight: 11, trend: 'stable' },
  { productId: 'SKU-EL-105', productName: 'Legacy Wired Optical Mouse', category: 'Electronics', unitPrice: 16.0, unitCost: 9.5, weight: 5, trend: 'declining' },

  // Home & Kitchen
  { productId: 'SKU-HK-201', productName: 'Stainless Pour-Over Kettle', category: 'Home & Kitchen', unitPrice: 54.0, unitCost: 26.0, weight: 12, trend: 'growing' },
  { productId: 'SKU-HK-202', productName: 'Ceramic Chef Knife 8-Inch', category: 'Home & Kitchen', unitPrice: 48.0, unitCost: 20.0, weight: 10, trend: 'stable' },
  { productId: 'SKU-HK-203', productName: 'Glass Food Storage Set (10pc)', category: 'Home & Kitchen', unitPrice: 38.0, unitCost: 19.0, weight: 13, trend: 'growing' },
  { productId: 'SKU-HK-204', productName: 'Cotton Kitchen Towels (6-Pack)', category: 'Home & Kitchen', unitPrice: 22.0, unitCost: 9.0, weight: 15, trend: 'stable' },
  { productId: 'SKU-HK-205', productName: 'Manual Citrus Juicer Press', category: 'Home & Kitchen', unitPrice: 26.0, unitCost: 15.0, weight: 4, trend: 'declining' },

  // Apparel
  { productId: 'SKU-AP-301', productName: 'Merino Crewneck Sweater', category: 'Apparel', unitPrice: 88.0, unitCost: 41.0, weight: 9, trend: 'growing' },
  { productId: 'SKU-AP-302', productName: 'Everyday Chino Trousers', category: 'Apparel', unitPrice: 64.0, unitCost: 29.0, weight: 11, trend: 'stable' },
  { productId: 'SKU-AP-303', productName: 'Organic Cotton Tee', category: 'Apparel', unitPrice: 24.0, unitCost: 9.5, weight: 17, trend: 'growing' },
  { productId: 'SKU-AP-304', productName: 'Canvas Everyday Tote Bag', category: 'Apparel', unitPrice: 32.0, unitCost: 13.0, weight: 10, trend: 'stable' },

  // Groceries & Pantry
  { productId: 'SKU-GP-401', productName: 'Single-Origin Espresso Beans 1kg', category: 'Groceries & Pantry', unitPrice: 29.0, unitCost: 17.0, weight: 19, trend: 'growing' },
  { productId: 'SKU-GP-402', productName: 'Cold-Pressed Olive Oil 750ml', category: 'Groceries & Pantry', unitPrice: 21.0, unitCost: 15.5, weight: 16, trend: 'stable' },
  { productId: 'SKU-GP-403', productName: 'Raw Wildflower Honey 500g', category: 'Groceries & Pantry', unitPrice: 15.0, unitCost: 7.5, weight: 14, trend: 'stable' },
  { productId: 'SKU-GP-404', productName: 'Spiced Chai Concentrate 1L', category: 'Groceries & Pantry', unitPrice: 12.0, unitCost: 5.5, weight: 12, trend: 'declining' },

  // Personal Care
  { productId: 'SKU-PC-501', productName: 'Botanical Hand Wash 500ml', category: 'Personal Care', unitPrice: 18.0, unitCost: 6.8, weight: 14, trend: 'growing' },
  { productId: 'SKU-PC-502', productName: 'Mineral Sunscreen SPF 50', category: 'Personal Care', unitPrice: 24.0, unitCost: 9.5, weight: 11, trend: 'growing' },
  { productId: 'SKU-PC-503', productName: 'Bamboo Toothbrush Pack (4ct)', category: 'Personal Care', unitPrice: 14.0, unitCost: 4.5, weight: 13, trend: 'stable' },

  // Stationery & Office
  { productId: 'SKU-SO-601', productName: 'Hardcover Dotted Notebook A5', category: 'Stationery & Office', unitPrice: 19.0, unitCost: 6.5, weight: 15, trend: 'stable' },
  { productId: 'SKU-SO-602', productName: 'Gel Roller Pen Set (12ct)', category: 'Stationery & Office', unitPrice: 15.0, unitCost: 5.0, weight: 13, trend: 'stable' },
  { productId: 'SKU-SO-603', productName: 'Desktop Aluminum Laptop Stand', category: 'Stationery & Office', unitPrice: 46.0, unitCost: 22.0, weight: 8, trend: 'growing' },
];

const CUSTOMERS = [
  { id: 'CUST-001', name: 'Aarav Patel', tier: 'vip' },
  { id: 'CUST-002', name: 'Elena Rostova', tier: 'vip' },
  { id: 'CUST-003', name: 'Marcus Vance', tier: 'vip' },
  { id: 'CUST-004', name: 'Priya Nair', tier: 'vip' },
  { id: 'CUST-005', name: 'Daniel Kim', tier: 'vip' },
  { id: 'CUST-006', name: 'Sophia Alvarez', tier: 'regular' },
  { id: 'CUST-007', name: 'Liam OConnor', tier: 'regular' },
  { id: 'CUST-008', name: 'Hannah Brooks', tier: 'regular' },
  { id: 'CUST-009', name: 'Noah Lindqvist', tier: 'regular' },
  { id: 'CUST-010', name: 'Mei-Ling Zhou', tier: 'regular' },
  { id: 'CUST-011', name: 'Carlos Mendez', tier: 'regular' },
  { id: 'CUST-012', name: 'Fatima Al-Mansoor', tier: 'regular' },
  { id: 'CUST-013', name: 'Lucas Meyer', tier: 'regular' },
  { id: 'CUST-014', name: 'Olivia Bennett', tier: 'regular' },
  { id: 'CUST-015', name: 'Ethan Wright', tier: 'regular' },
  { id: 'CUST-016', name: 'Zara Ibrahim', tier: 'regular' },
  { id: 'CUST-017', name: 'David Chen', tier: 'regular' },
  { id: 'CUST-018', name: 'Chloe Martin', tier: 'regular' },
  { id: 'CUST-019', name: 'Samuel Boateng', tier: 'regular' },
  { id: 'CUST-020', name: 'Nadia Kowalski', tier: 'regular' },
  { id: 'CUST-021', name: 'Owen Gallagher', tier: 'occasional' },
  { id: 'CUST-022', name: 'Maya Deshmukh', tier: 'occasional' },
  { id: 'CUST-023', name: 'Ben Harper', tier: 'occasional' },
  { id: 'CUST-024', name: 'Grace Liu', tier: 'occasional' },
  { id: 'CUST-025', name: 'Victor Santos', tier: 'occasional' },
  { id: 'CUST-026', name: 'Amara Okafor', tier: 'occasional' },
  { id: 'CUST-027', name: 'Ryan Foster', tier: 'occasional' },
  { id: 'CUST-028', name: 'Claire Dupont', tier: 'occasional' },
  { id: 'CUST-029', name: 'Karan Mehta', tier: 'occasional' },
  { id: 'CUST-030', name: 'Tessa Jenkins', tier: 'occasional' },
  { id: 'CUST-031', name: 'Isaac Morales', tier: 'one_time' },
  { id: 'CUST-032', name: 'Ruby Henderson', tier: 'one_time' },
  { id: 'CUST-033', name: 'Julian Park', tier: 'one_time' },
  { id: 'CUST-034', name: 'Sana Siddiqui', tier: 'one_time' },
  { id: 'CUST-035', name: 'Theo Laurent', tier: 'one_time' },
  { id: 'CUST-036', name: 'Nina Petrova', tier: 'one_time' },
  { id: 'CUST-037', name: 'Dylan Cooper', tier: 'one_time' },
  { id: 'CUST-038', name: 'Leila Haddad', tier: 'one_time' },
  { id: 'CUST-039', name: 'Arthur Pendelton', tier: 'one_time' },
  { id: 'CUST-040', name: 'Iris Takahashi', tier: 'one_time' },
  { id: 'CUST-041', name: 'Gavin Ross', tier: 'one_time' },
  { id: 'CUST-042', name: 'Hazel Campbell', tier: 'one_time' },
  { id: 'CUST-043', name: 'Simon Richter', tier: 'one_time' },
  { id: 'CUST-044', name: 'Ananya Verma', tier: 'one_time' },
  { id: 'CUST-045', name: 'Cole Richardson', tier: 'one_time' },
  { id: 'CUST-046', name: 'Eva Lindholm', tier: 'one_time' },
  { id: 'CUST-047', name: 'Tariq Aziz', tier: 'one_time' },
  { id: 'CUST-048', name: 'Fiona Grant', tier: 'one_time' },
];

// Deterministic PRNG (Mulberry32) so sample dataset is reproducible and stable
function createRng(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAMPLE_HEADERS = [
  'Order ID',
  'Order Date',
  'Customer ID',
  'Customer Name',
  'Product ID',
  'Product Name',
  'Category',
  'Quantity',
  'Unit Price',
  'Unit Cost',
];

export function generateSampleRawRows(): RawRow[] {
  const rng = createRng(202604);
  const rows: RawRow[] = [];

  // Span 18 months: 2025-01-01 to 2026-06-30
  const startDate = new Date(Date.UTC(2025, 0, 1));
  const totalDays = 546;
  let orderCounter = 1001;

  // Build weighted customer pool
  const weightedCustomers: typeof CUSTOMERS = [];
  for (const c of CUSTOMERS) {
    const copies = c.tier === 'vip' ? 9 : c.tier === 'regular' ? 5 : c.tier === 'occasional' ? 2 : 1;
    for (let i = 0; i < copies; i++) weightedCustomers.push(c);
  }

  // Generate ~360 orders across 18 months with realistic seasonality (Nov/Dec peak, Q1 softer)
  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const d = new Date(startDate.getTime() + dayOffset * 86400000);
    const month = d.getUTCMonth(); // 0-11
    const year = d.getUTCFullYear();
    const dayOfWeek = d.getUTCDay();

    // Order likelihood per day
    let dailyOrdersProb = 0.55;
    if (month === 10 || month === 11) dailyOrdersProb = 1.05; // Holiday rush
    else if (month === 0 || month === 1) dailyOrdersProb = 0.42; // Post-holiday dip
    else if (year === 2026 && month >= 3) dailyOrdersProb = 0.78; // 2026 growth

    if (dayOfWeek === 5 || dayOfWeek === 6) dailyOrdersProb += 0.22; // Weekend boost

    const numOrdersToday = rng() < dailyOrdersProb ? (rng() < 0.35 ? 2 : 1) : 0;

    for (let o = 0; o < numOrdersToday; o++) {
      const orderId = `ORD-${year}-${orderCounter++}`;
      const isoDate = d.toISOString().slice(0, 10);
      const cust = weightedCustomers[Math.floor(rng() * weightedCustomers.length)];

      // 1 to 3 line items per order
      const lineItemsCount = rng() < 0.32 ? (rng() < 0.25 ? 3 : 2) : 1;
      const usedProducts = new Set<string>();

      for (let li = 0; li < lineItemsCount; li++) {
        // Weight products according to trend and time progression
        const progress = dayOffset / totalDays; // 0 -> 1
        const weightedCatalog: CatalogItem[] = [];
        for (const item of CATALOG) {
          let w = item.weight;
          if (item.trend === 'growing') w = Math.round(w * (0.7 + progress * 0.9));
          if (item.trend === 'declining') w = Math.max(1, Math.round(w * (1.4 - progress * 1.15)));
          for (let k = 0; k < w; k++) weightedCatalog.push(item);
        }

        let chosen = weightedCatalog[Math.floor(rng() * weightedCatalog.length)];
        let attempts = 0;
        while (usedProducts.has(chosen.productId) && attempts < 5) {
          chosen = weightedCatalog[Math.floor(rng() * weightedCatalog.length)];
          attempts++;
        }
        if (usedProducts.has(chosen.productId)) continue;
        usedProducts.add(chosen.productId);

        const maxQty = chosen.unitPrice > 100 ? 2 : chosen.unitPrice > 40 ? 3 : 5;
        const quantity = Math.max(1, Math.floor(rng() * maxQty) + 1);

        rows.push({
          'Order ID': orderId,
          'Order Date': isoDate,
          'Customer ID': cust.id,
          'Customer Name': cust.name,
          'Product ID': chosen.productId,
          'Product Name': chosen.productName,
          'Category': chosen.category,
          'Quantity': quantity,
          'Unit Price': chosen.unitPrice,
          'Unit Cost': chosen.unitCost,
        });
      }
    }
  }

  return rows;
}
