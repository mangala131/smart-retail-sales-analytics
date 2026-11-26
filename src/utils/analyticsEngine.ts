import {
  AppSettings,
  CleanTransaction,
  GlobalFilters,
  SalesGranularity,
} from '../types/retail';

export interface KpiSummary {
  totalRevenue: number;
  totalOrders: number;
  totalProductsSold: number;
  totalCustomers: number;
  totalProfit: number | null;
  profitMarginPct: number | null;
  averageOrderValue: number;
  lineItemCount: number;
  costAvailableRows: number;
  costCoveragePct: number;
  revenueWithCost: number;
}

export interface TimeSeriesPoint {
  periodKey: string;
  label: string;
  revenue: number;
  orders: number;
  quantity: number;
  profit: number | null;
  growthPct: number | null;
}

export interface CategoryMetric {
  category: string;
  revenue: number;
  orders: number;
  quantity: number;
  sharePct: number;
  profit: number | null;
  profitMarginPct: number | null;
  revenueWithCost: number;
}

export interface ProductMetric {
  productId: string;
  productName: string;
  category: string;
  revenue: number;
  quantity: number;
  orders: number;
  avgSellingPrice: number;
  profit: number | null;
  profitMarginPct: number | null;
  revenueWithCost: number;
  firstHalfRevenue: number;
  secondHalfRevenue: number;
  trendPct: number | null;
}

export interface CustomerMetric {
  customerId: string;
  customerName: string;
  totalSpend: number;
  orders: number;
  totalUnits: number;
  avgOrderValue: number;
  firstPurchase: string;
  lastPurchase: string;
  recencyDays: number;
  segment: 'Champions' | 'Loyal Regulars' | 'Recent Buyers' | 'At-Risk' | 'One-Time';
}

export interface CustomerSummary {
  totalUniqueCustomers: number;
  repeatCustomers: number;
  oneTimeCustomers: number;
  repeatRatePct: number;
  averageCustomerSpending: number;
  averagePurchaseFrequency: number;
  topCustomers: CustomerMetric[];
  allCustomers: CustomerMetric[];
  frequencyBuckets: { bucket: string; customers: number }[];
  segmentBreakdown: { segment: string; customers: number; revenue: number; sharePct: number }[];
}

export interface BusinessInsightItem {
  id: string;
  category: 'attention' | 'declining' | 'category' | 'seasonal' | 'customer' | 'margin' | 'improvement';
  title: string;
  finding: string;
  recommendation: string;
  evidenceMetric: string;
  severity: 'positive' | 'warning' | 'negative' | 'neutral';
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function filterTransactions(transactions: CleanTransaction[], filters: GlobalFilters): CleanTransaction[] {
  return transactions.filter((t) => {
    if (filters.dateStart && t.orderDate < filters.dateStart) return false;
    if (filters.dateEnd && t.orderDate > filters.dateEnd) return false;
    if (filters.category !== 'ALL' && t.category !== filters.category) return false;
    if (filters.product !== 'ALL' && t.productName !== filters.product) return false;
    if (filters.customer !== 'ALL' && t.customerId !== filters.customer) return false;
    return true;
  });
}

export function getFilterOptions(transactions: CleanTransaction[]) {
  const categories = Array.from(new Set(transactions.map((t) => t.category))).sort();
  const products = Array.from(new Set(transactions.map((t) => t.productName))).sort();
  const customerMap = new Map<string, string>();
  transactions.forEach((t) => {
    if (!customerMap.has(t.customerId)) {
      customerMap.set(t.customerId, t.customerName);
    }
  });
  const customers = Array.from(customerMap.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  let minDate = '';
  let maxDate = '';
  transactions.forEach((t) => {
    if (!minDate || t.orderDate < minDate) minDate = t.orderDate;
    if (!maxDate || t.orderDate > maxDate) maxDate = t.orderDate;
  });

  return { categories, products, customers, minDate, maxDate };
}

export function calculateKPIs(transactions: CleanTransaction[]): KpiSummary {
  if (transactions.length === 0) {
    return {
      totalRevenue: 0,
      totalOrders: 0,
      totalProductsSold: 0,
      totalCustomers: 0,
      totalProfit: null,
      profitMarginPct: null,
      averageOrderValue: 0,
      lineItemCount: 0,
      costAvailableRows: 0,
      costCoveragePct: 0,
      revenueWithCost: 0,
    };
  }

  let totalRevenue = 0;
  let totalProductsSold = 0;
  let totalProfitSum = 0;
  let revenueWithCost = 0;
  let costAvailableRows = 0;
  const orderSet = new Set<string>();
  const customerSet = new Set<string>();

  for (const t of transactions) {
    totalRevenue += t.revenue;
    totalProductsSold += t.quantity;
    orderSet.add(t.orderId);
    if (t.customerId !== 'UNSPECIFIED') {
      customerSet.add(t.customerId);
    } else if (t.customerName) {
      customerSet.add(t.customerName);
    }
    if (t.profit !== null) {
      totalProfitSum += t.profit;
      revenueWithCost += t.revenue;
      costAvailableRows++;
    }
  }

  const totalOrders = orderSet.size;
  const totalCustomers = customerSet.size;
  const hasCost = costAvailableRows > 0;

  return {
    totalRevenue: round2(totalRevenue),
    totalOrders,
    totalProductsSold,
    totalCustomers,
    totalProfit: hasCost ? round2(totalProfitSum) : null,
    profitMarginPct: hasCost && revenueWithCost > 0 ? round2((totalProfitSum / revenueWithCost) * 100) : null,
    averageOrderValue: totalOrders > 0 ? round2(totalRevenue / totalOrders) : 0,
    lineItemCount: transactions.length,
    costAvailableRows,
    costCoveragePct: round2((costAvailableRows / transactions.length) * 100),
    revenueWithCost: round2(revenueWithCost),
  };
}

function getISOWeekKey(isoDate: string): { key: string; label: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const wy = dt.getUTCFullYear();
  const wStr = String(weekNo).padStart(2, '0');
  return { key: `${wy}-W${wStr}`, label: `W${wStr} ${wy}` };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getTimeSeries(transactions: CleanTransaction[], granularity: SalesGranularity): TimeSeriesPoint[] {
  if (transactions.length === 0) return [];

  const buckets = new Map<
    string,
    {
      label: string;
      revenue: number;
      orders: Set<string>;
      quantity: number;
      profitSum: number;
      hasProfit: boolean;
    }
  >();

  for (const t of transactions) {
    let key = t.orderDate;
    let label = t.orderDate;

    if (granularity === 'weekly') {
      const wk = getISOWeekKey(t.orderDate);
      key = wk.key;
      label = wk.label;
    } else if (granularity === 'monthly') {
      const [y, m] = t.orderDate.split('-');
      key = `${y}-${m}`;
      label = `${MONTH_NAMES[Number(m) - 1]} ${y}`;
    } else if (granularity === 'yearly') {
      const y = t.orderDate.slice(0, 4);
      key = y;
      label = y;
    }

    let entry = buckets.get(key);
    if (!entry) {
      entry = { label, revenue: 0, orders: new Set(), quantity: 0, profitSum: 0, hasProfit: false };
      buckets.set(key, entry);
    }
    entry.revenue += t.revenue;
    entry.orders.add(t.orderId);
    entry.quantity += t.quantity;
    if (t.profit !== null) {
      entry.profitSum += t.profit;
      entry.hasProfit = true;
    }
  }

  const sortedKeys = Array.from(buckets.keys()).sort();
  return sortedKeys.map((k, idx) => {
    const entry = buckets.get(k)!;
    const rev = round2(entry.revenue);
    let growthPct: number | null = null;
    if (idx > 0) {
      const prevRev = round2(buckets.get(sortedKeys[idx - 1])!.revenue);
      if (prevRev > 0) {
        growthPct = round2(((rev - prevRev) / prevRev) * 100);
      }
    }
    return {
      periodKey: k,
      label: entry.label,
      revenue: rev,
      orders: entry.orders.size,
      quantity: entry.quantity,
      profit: entry.hasProfit ? round2(entry.profitSum) : null,
      growthPct,
    };
  });
}

export function getCategoryMetrics(transactions: CleanTransaction[]): CategoryMetric[] {
  if (transactions.length === 0) return [];
  const totalRevenue = transactions.reduce((acc, t) => acc + t.revenue, 0);

  const map = new Map<
    string,
    {
      revenue: number;
      orders: Set<string>;
      quantity: number;
      profitSum: number;
      revenueWithCost: number;
      hasProfit: boolean;
    }
  >();

  for (const t of transactions) {
    let entry = map.get(t.category);
    if (!entry) {
      entry = { revenue: 0, orders: new Set(), quantity: 0, profitSum: 0, revenueWithCost: 0, hasProfit: false };
      map.set(t.category, entry);
    }
    entry.revenue += t.revenue;
    entry.orders.add(t.orderId);
    entry.quantity += t.quantity;
    if (t.profit !== null) {
      entry.profitSum += t.profit;
      entry.revenueWithCost += t.revenue;
      entry.hasProfit = true;
    }
  }

  return Array.from(map.entries())
    .map(([category, d]) => ({
      category,
      revenue: round2(d.revenue),
      orders: d.orders.size,
      quantity: d.quantity,
      sharePct: totalRevenue > 0 ? round2((d.revenue / totalRevenue) * 100) : 0,
      profit: d.hasProfit ? round2(d.profitSum) : null,
      profitMarginPct: d.hasProfit && d.revenueWithCost > 0 ? round2((d.profitSum / d.revenueWithCost) * 100) : null,
      revenueWithCost: round2(d.revenueWithCost),
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function getProductMetrics(transactions: CleanTransaction[]): ProductMetric[] {
  if (transactions.length === 0) return [];

  // Determine chronological midpoint for trend calculation
  const sortedDates = transactions.map((t) => t.orderDate).sort();
  const minTs = Date.parse(sortedDates[0]);
  const maxTs = Date.parse(sortedDates[sortedDates.length - 1]);
  const spanDays = (maxTs - minTs) / 86400000;
  const hasMeaningfulSpan = spanDays >= 14;
  const midIso = new Date(minTs + (maxTs - minTs) / 2).toISOString().slice(0, 10);

  const map = new Map<
    string,
    {
      productId: string;
      productName: string;
      category: string;
      revenue: number;
      quantity: number;
      orders: Set<string>;
      profitSum: number;
      revenueWithCost: number;
      hasProfit: boolean;
      firstHalfRevenue: number;
      secondHalfRevenue: number;
    }
  >();

  for (const t of transactions) {
    let entry = map.get(t.productName);
    if (!entry) {
      entry = {
        productId: t.productId,
        productName: t.productName,
        category: t.category,
        revenue: 0,
        quantity: 0,
        orders: new Set(),
        profitSum: 0,
        revenueWithCost: 0,
        hasProfit: false,
        firstHalfRevenue: 0,
        secondHalfRevenue: 0,
      };
      map.set(t.productName, entry);
    }
    entry.revenue += t.revenue;
    entry.quantity += t.quantity;
    entry.orders.add(t.orderId);
    if (t.profit !== null) {
      entry.profitSum += t.profit;
      entry.revenueWithCost += t.revenue;
      entry.hasProfit = true;
    }
    if (hasMeaningfulSpan) {
      if (t.orderDate <= midIso) entry.firstHalfRevenue += t.revenue;
      else entry.secondHalfRevenue += t.revenue;
    }
  }

  return Array.from(map.values())
    .map((d) => {
      let trendPct: number | null = null;
      if (hasMeaningfulSpan && d.firstHalfRevenue > 0) {
        trendPct = round2(((d.secondHalfRevenue - d.firstHalfRevenue) / d.firstHalfRevenue) * 100);
      }
      return {
        productId: d.productId,
        productName: d.productName,
        category: d.category,
        revenue: round2(d.revenue),
        quantity: d.quantity,
        orders: d.orders.size,
        avgSellingPrice: d.quantity > 0 ? round2(d.revenue / d.quantity) : 0,
        profit: d.hasProfit ? round2(d.profitSum) : null,
        profitMarginPct: d.hasProfit && d.revenueWithCost > 0 ? round2((d.profitSum / d.revenueWithCost) * 100) : null,
        revenueWithCost: round2(d.revenueWithCost),
        firstHalfRevenue: round2(d.firstHalfRevenue),
        secondHalfRevenue: round2(d.secondHalfRevenue),
        trendPct,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function getCustomerMetrics(transactions: CleanTransaction[]): CustomerSummary {
  if (transactions.length === 0) {
    return {
      totalUniqueCustomers: 0,
      repeatCustomers: 0,
      oneTimeCustomers: 0,
      repeatRatePct: 0,
      averageCustomerSpending: 0,
      averagePurchaseFrequency: 0,
      topCustomers: [],
      allCustomers: [],
      frequencyBuckets: [],
      segmentBreakdown: [],
    };
  }

  const maxDateStr = transactions.reduce((max, t) => (t.orderDate > max ? t.orderDate : max), transactions[0].orderDate);
  const maxDateMs = Date.parse(maxDateStr);

  const map = new Map<
    string,
    {
      customerId: string;
      customerName: string;
      totalSpend: number;
      orders: Set<string>;
      totalUnits: number;
      firstPurchase: string;
      lastPurchase: string;
    }
  >();

  for (const t of transactions) {
    const key = t.customerId !== 'UNSPECIFIED' ? t.customerId : t.customerName;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        customerId: t.customerId,
        customerName: t.customerName,
        totalSpend: 0,
        orders: new Set(),
        totalUnits: 0,
        firstPurchase: t.orderDate,
        lastPurchase: t.orderDate,
      };
      map.set(key, entry);
    }
    entry.totalSpend += t.revenue;
    entry.orders.add(t.orderId);
    entry.totalUnits += t.quantity;
    if (t.orderDate < entry.firstPurchase) entry.firstPurchase = t.orderDate;
    if (t.orderDate > entry.lastPurchase) entry.lastPurchase = t.orderDate;
  }

  const totalRevAll = Array.from(map.values()).reduce((a, b) => a + b.totalSpend, 0);
  const avgSpendAll = map.size > 0 ? totalRevAll / map.size : 0;

  const allCustomers: CustomerMetric[] = Array.from(map.values())
    .map((c) => {
      const orderCount = c.orders.size;
      const recencyDays = Math.max(0, Math.round((maxDateMs - Date.parse(c.lastPurchase)) / 86400000));
      let segment: CustomerMetric['segment'] = 'One-Time';

      if (orderCount === 1) {
        segment = recencyDays <= 45 ? 'Recent Buyers' : 'One-Time';
      } else if (orderCount >= 5 && c.totalSpend >= avgSpendAll * 1.5) {
        segment = 'Champions';
      } else if (orderCount >= 3 && recencyDays <= 120) {
        segment = 'Loyal Regulars';
      } else if (recencyDays > 120) {
        segment = 'At-Risk';
      } else {
        segment = 'Loyal Regulars';
      }

      return {
        customerId: c.customerId,
        customerName: c.customerName,
        totalSpend: round2(c.totalSpend),
        orders: orderCount,
        totalUnits: c.totalUnits,
        avgOrderValue: orderCount > 0 ? round2(c.totalSpend / orderCount) : 0,
        firstPurchase: c.firstPurchase,
        lastPurchase: c.lastPurchase,
        recencyDays,
        segment,
      };
    })
    .sort((a, b) => b.totalSpend - a.totalSpend);

  const repeatCustomers = allCustomers.filter((c) => c.orders > 1).length;
  const oneTimeCustomers = allCustomers.filter((c) => c.orders === 1).length;
  const totalOrdersAll = allCustomers.reduce((a, c) => a + c.orders, 0);

  const freqMap = new Map<string, number>([
    ['1 Order', 0],
    ['2–3 Orders', 0],
    ['4–6 Orders', 0],
    ['7+ Orders', 0],
  ]);

  for (const c of allCustomers) {
    if (c.orders === 1) freqMap.set('1 Order', (freqMap.get('1 Order') || 0) + 1);
    else if (c.orders <= 3) freqMap.set('2–3 Orders', (freqMap.get('2–3 Orders') || 0) + 1);
    else if (c.orders <= 6) freqMap.set('4–6 Orders', (freqMap.get('4–6 Orders') || 0) + 1);
    else freqMap.set('7+ Orders', (freqMap.get('7+ Orders') || 0) + 1);
  }

  const segMap = new Map<string, { customers: number; revenue: number }>();
  for (const c of allCustomers) {
    const prev = segMap.get(c.segment) || { customers: 0, revenue: 0 };
    prev.customers += 1;
    prev.revenue += c.totalSpend;
    segMap.set(c.segment, prev);
  }

  return {
    totalUniqueCustomers: allCustomers.length,
    repeatCustomers,
    oneTimeCustomers,
    repeatRatePct: allCustomers.length > 0 ? round2((repeatCustomers / allCustomers.length) * 100) : 0,
    averageCustomerSpending: allCustomers.length > 0 ? round2(totalRevAll / allCustomers.length) : 0,
    averagePurchaseFrequency: allCustomers.length > 0 ? round2(totalOrdersAll / allCustomers.length) : 0,
    topCustomers: allCustomers.slice(0, 10),
    allCustomers,
    frequencyBuckets: Array.from(freqMap.entries()).map(([bucket, customers]) => ({ bucket, customers })),
    segmentBreakdown: Array.from(segMap.entries())
      .map(([segment, val]) => ({
        segment,
        customers: val.customers,
        revenue: round2(val.revenue),
        sharePct: totalRevAll > 0 ? round2((val.revenue / totalRevAll) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue),
  };
}

export function generateBusinessInsights(
  transactions: CleanTransaction[],
  settings: AppSettings
): BusinessInsightItem[] {
  if (transactions.length === 0) return [];

  const insights: BusinessInsightItem[] = [];
  const kpis = calculateKPIs(transactions);
  const categories = getCategoryMetrics(transactions);
  const products = getProductMetrics(transactions);
  const monthlySeries = getTimeSeries(transactions, 'monthly');
  const customers = getCustomerMetrics(transactions);

  // 1. Top Revenue Category
  if (categories.length > 0) {
    const topCat = categories[0];
    const secondCat = categories[1];
    insights.push({
      id: 'top-category',
      category: 'category',
      title: `Primary Revenue Driver: ${topCat.category}`,
      finding: `${topCat.category} leads overall sales with ${topCat.sharePct}% of total revenue (${topCat.orders} orders, ${topCat.quantity} units sold).${
        secondCat ? ` ${secondCat.category} follows at ${secondCat.sharePct}%.` : ''
      }`,
      recommendation: `Prioritize stock availability and front-of-store placement for ${topCat.category} while bundling complementary items from lower-share categories to raise basket size.`,
      evidenceMetric: `${topCat.sharePct}% Revenue Share`,
      severity: 'positive',
    });
  }

  // 2. Best Performing Month(s)
  if (monthlySeries.length >= 2) {
    const sortedMonths = [...monthlySeries].sort((a, b) => b.revenue - a.revenue);
    const best = sortedMonths[0];
    const worst = sortedMonths[sortedMonths.length - 1];
    insights.push({
      id: 'best-month',
      category: 'seasonal',
      title: `Peak Sales Period: ${best.label}`,
      finding: `${best.label} achieved the highest revenue (${best.orders} orders, ${best.quantity} units), outperforming the lowest period (${worst.label}) by ${
        worst.revenue > 0 ? `${round2(((best.revenue - worst.revenue) / worst.revenue) * 100)}%` : 'a wide margin'
      }.`,
      recommendation: `Align inventory replenishment and promotional campaigns 3–4 weeks ahead of peak demand windows similar to ${best.label}, and run targeted clearance or retention offers during slower months like ${worst.label}.`,
      evidenceMetric: `${best.orders} Orders in ${best.label}`,
      severity: 'positive',
    });
  }

  // 3. Declining Sales Products (computed strictly from first-half vs second-half split)
  const decliningProducts = products
    .filter((p) => p.trendPct !== null && p.trendPct <= -15 && p.firstHalfRevenue > 0)
    .sort((a, b) => (a.trendPct ?? 0) - (b.trendPct ?? 0));

  if (decliningProducts.length > 0) {
    const topDecline = decliningProducts.slice(0, 3);
    const names = topDecline.map((p) => `${p.productName} (${p.trendPct}%)`).join(', ');
    insights.push({
      id: 'declining-products',
      category: 'declining',
      title: `${decliningProducts.length} Product(s) Showing Sales Decline`,
      finding: `Comparing the second half of the selected timeframe to the first half, revenue dropped noticeably for: ${names}.`,
      recommendation: `Audit pricing competitiveness, shelf visibility, or stockouts for ${topDecline[0].productName}. Consider discounting slow-moving inventory or replacing legacy SKUs.`,
      evidenceMetric: `${topDecline[0].trendPct}% Period Shift`,
      severity: 'negative',
    });
  }

  // 4. Low-Volume Products Needing Attention
  if (products.length >= 4) {
    const sortedByQty = [...products].sort((a, b) => a.quantity - b.quantity);
    const slowest = sortedByQty.slice(0, 3);
    const medianQty = sortedByQty[Math.floor(sortedByQty.length / 2)].quantity;
    if (slowest[0].quantity < medianQty) {
      insights.push({
        id: 'low-attention-products',
        category: 'attention',
        title: 'Slow-Moving Inventory Requiring Review',
        finding: `${slowest.map((p) => `${p.productName} (${p.quantity} units)`).join(', ')} sit at the bottom of unit velocity compared to the catalog median of ${medianQty} units.`,
        recommendation: `Test cross-selling ${slowest[0].productName} with top-selling products or reducing reorder quantities to free up working capital.`,
        evidenceMetric: `${slowest[0].quantity} Units Sold`,
        severity: 'warning',
      });
    }
  }

  // 5. High Revenue but Low Profit Margin Products (strictly when cost data exists)
  if (kpis.totalProfit !== null && products.length >= 3) {
    const medianRev = [...products].sort((a, b) => a.revenue - b.revenue)[Math.floor(products.length / 2)].revenue;
    const lowMarginHighRev = products
      .filter(
        (p) =>
          p.profitMarginPct !== null &&
          p.revenue >= medianRev &&
          p.profitMarginPct < settings.lowMarginThresholdPct
      )
      .sort((a, b) => (a.profitMarginPct ?? 0) - (b.profitMarginPct ?? 0));

    if (lowMarginHighRev.length > 0) {
      const target = lowMarginHighRev[0];
      insights.push({
        id: 'high-rev-low-margin',
        category: 'margin',
        title: `High-Revenue, Low-Margin Alert: ${target.productName}`,
        finding: `${target.productName} generates strong top-line sales (${target.orders} orders) but delivers only a ${target.profitMarginPct}% profit margin—below your ${settings.lowMarginThresholdPct}% target threshold.`,
        recommendation: `Negotiate lower supplier unit costs, reduce discounting, or pair ${target.productName} with higher-margin accessories to lift overall order profitability.`,
        evidenceMetric: `${target.profitMarginPct}% Margin`,
        severity: 'warning',
      });
    }
  } else if (kpis.totalProfit === null) {
    insights.push({
      id: 'missing-cost-notice',
      category: 'margin',
      title: 'Profit Margin Insights Unavailable (No Unit Cost Data)',
      finding: 'The current dataset does not include mapped Unit Cost values, so product-level profitability and margin erosion checks cannot be calculated.',
      recommendation: 'Include a Unit Cost or COGS column in your CSV/Excel upload and map it on the Upload Dataset page to unlock automated margin diagnostics.',
      evidenceMetric: '0% Cost Coverage',
      severity: 'neutral',
    });
  }

  // 6. Customer Loyalty & Frequent Buyers
  if (customers.totalUniqueCustomers >= 3) {
    const topBuyers = customers.allCustomers.filter((c) => c.orders >= 3);
    const repeatShareRev =
      customers.allCustomers
        .filter((c) => c.orders > 1)
        .reduce((acc, c) => acc + c.totalSpend, 0) / Math.max(1, kpis.totalRevenue);

    insights.push({
      id: 'customer-loyalty',
      category: 'customer',
      title: `Repeat Customer Base Drives ${round2(repeatShareRev * 100)}% of Revenue`,
      finding: `${customers.repeatCustomers} repeat customers (${customers.repeatRatePct}% of ${customers.totalUniqueCustomers} total customers) average ${customers.averagePurchaseFrequency} orders each, with ${topBuyers.length} high-frequency shoppers placing 3+ orders.`,
      recommendation:
        customers.repeatRatePct < 40
          ? `Over ${round2(100 - customers.repeatRatePct)}% of customers bought only once. Introduce a simple post-purchase follow-up or loyalty reward on the 2nd order.`
          : `Protect your ${topBuyers.length} frequent buyers with early access to new arrivals and personalized restock reminders.`,
      evidenceMetric: `${customers.repeatRatePct}% Repeat Rate`,
      severity: customers.repeatRatePct >= 40 ? 'positive' : 'warning',
    });
  }

  // 7. Average Order Value & Basket Improvement
  if (kpis.totalOrders > 0) {
    const itemsPerOrder = round2(kpis.totalProductsSold / kpis.totalOrders);
    insights.push({
      id: 'basket-improvement',
      category: 'improvement',
      title: 'Basket Size & Order Value Opportunity',
      finding: `Across ${kpis.totalOrders} orders, customers purchase an average of ${itemsPerOrder} units per order.`,
      recommendation:
        itemsPerOrder < 2
          ? 'Most orders contain fewer than 2 units. Introduce multi-buy bundles or a minimum-spend incentive to lift Average Order Value.'
          : 'Customers regularly buy multi-unit baskets. Highlight complementary add-on items near checkout to sustain high order values.',
      evidenceMetric: `${itemsPerOrder} Units / Order`,
      severity: 'neutral',
    });
  }

  return insights;
}
