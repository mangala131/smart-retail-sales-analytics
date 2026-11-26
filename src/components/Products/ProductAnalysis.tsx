import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Award, Package, Search, TrendingDown } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, CleanTransaction } from '../../types/retail';
import { getCategoryMetrics, getProductMetrics } from '../../utils/analyticsEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';
import { ChartCard } from '../Common/ChartCard';
import { KpiCard } from '../Common/KpiCard';

interface ProductAnalysisProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
}

type SortKey = 'revenue' | 'quantity' | 'profit' | 'profitMarginPct' | 'orders';

export const ProductAnalysis: React.FC<ProductAnalysisProps> = ({
  transactions,
  settings,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('revenue');
  const [sortAsc, setSortAsc] = useState(false);

  const products = useMemo(() => getProductMetrics(transactions), [transactions]);
  const categories = useMemo(() => getCategoryMetrics(transactions), [transactions]);

  const top10Revenue = useMemo(() => products.slice(0, 10), [products]);
  const top10Quantity = useMemo(
    () => [...products].sort((a, b) => b.quantity - a.quantity).slice(0, 10),
    [products]
  );
  const leastSelling = useMemo(
    () => [...products].sort((a, b) => a.quantity - b.quantity || a.revenue - b.revenue).slice(0, 8),
    [products]
  );

  const sortedCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            p.productName.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.productId.toLowerCase().includes(q)
        )
      : [...products];

    list.sort((a, b) => {
      const av = a[sortBy] ?? -Infinity;
      const bv = b[sortBy] ?? -Infinity;
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });

    return list;
  }, [products, search, sortBy, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(false);
    }
  };

  const bestProduct = products[0];
  const slowestProduct = leastSelling[0];
  const totalUnits = products.reduce((s, p) => s + p.quantity, 0);

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Active Products"
          value={formatNumber(products.length)}
          subtext={`Across ${categories.length} categories`}
          icon={Package}
        />
        <KpiCard
          label="Top Revenue Product"
          value={bestProduct ? bestProduct.productName : 'N/A'}
          subtext={
            bestProduct
              ? `${formatCurrency(bestProduct.revenue, settings.currency, 0)} · ${bestProduct.quantity} units`
              : ''
          }
          icon={Award}
          tone="positive"
        />
        <KpiCard
          label="Least-Selling Product"
          value={slowestProduct ? slowestProduct.productName : 'N/A'}
          subtext={
            slowestProduct
              ? `${slowestProduct.quantity} units · ${formatCurrency(slowestProduct.revenue, settings.currency, 0)}`
              : ''
          }
          icon={TrendingDown}
          tone="muted"
        />
        <KpiCard
          label="Avg Units per Product"
          value={products.length > 0 ? formatNumber(Math.round(totalUnits / products.length)) : '0'}
          subtext={`${formatNumber(totalUnits)} total units sold`}
          icon={Package}
        />
      </div>

      {/* Top 10 Revenue vs Profit + Quantity Sold Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Top 10 Best-Selling Products (Revenue & Profit)"
          subtitle="Ranked by gross revenue; profit shown where Unit Cost is available"
          exportFileName="top-10-products-revenue-profit"
        >
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10Revenue}
                layout="vertical"
                margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="productName"
                  width={155}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 20)}…` : v)}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    String(name),
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="revenue" name="Revenue" fill="#2563eb" radius={[0, 4, 4, 0]} barSize={10} />
                <Bar dataKey="profit" name="Profit" fill="#16a34a" radius={[0, 4, 4, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Quantity Sold Comparison (Top 10 by Volume)"
          subtitle="Highest-velocity products by unit count"
          exportFileName="top-10-products-quantity"
        >
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10Quantity}
                layout="vertical"
                margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="productName"
                  width={155}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 20)}…` : v)}
                />
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value ?? 0)), 'Units Sold']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="quantity" name="Units Sold" fill="#0ea5e9" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Least Selling + Category Performance */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Least-Selling Products"
          subtitle="Products with the lowest unit volume in the selected window"
          exportFileName="least-selling-products"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leastSelling}
                layout="vertical"
                margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="productName"
                  width={155}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 20)}…` : v)}
                />
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value ?? 0)), 'Units Sold']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="quantity" name="Units Sold" fill="#f59e0b" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">Category Performance Summary</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Department share, unit movement, and profit contribution
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-2">Category</th>
                  <th className="py-2.5 px-2 text-right">Units</th>
                  <th className="py-2.5 px-2 text-right">Revenue</th>
                  <th className="py-2.5 px-2 text-right">Share</th>
                  <th className="py-2.5 px-2 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categories.map((cat) => (
                  <tr key={cat.category} className="hover:bg-slate-50">
                    <td className="py-2.5 px-2 font-medium text-slate-900">{cat.category}</td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700">
                      {formatNumber(cat.quantity)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular font-medium text-slate-900">
                      {formatCurrency(cat.revenue, settings.currency, 0)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-600">
                      {formatPercent(cat.sharePct)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700">
                      {cat.profitMarginPct !== null ? formatPercent(cat.profitMarginPct) : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Complete Product Ranking Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Product Performance Ranking</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click column headers to sort across all {products.length} catalog items
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter products or SKU..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-12">Rank</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('orders')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Orders</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('quantity')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Units</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('revenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Revenue</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('profit')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Profit</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('profitMarginPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Margin</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Period Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedCatalog.map((p, idx) => (
                <tr key={p.productName} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono-tabular text-slate-500">#{idx + 1}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{p.productName}</td>
                  <td className="py-2.5 px-4 text-slate-600">{p.category}</td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(p.orders)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(p.quantity)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-slate-900">
                    {formatCurrency(p.revenue, settings.currency)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono-tabular font-medium ${
                      p.profit === null
                        ? 'text-slate-400'
                        : p.profit >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {p.profit !== null ? formatCurrency(p.profit, settings.currency) : 'N/A'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {p.profitMarginPct !== null ? formatPercent(p.profitMarginPct) : 'N/A'}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono-tabular font-medium ${
                      p.trendPct === null
                        ? 'text-slate-400'
                        : p.trendPct >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {p.trendPct !== null ? formatPercent(p.trendPct, 1, true) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
