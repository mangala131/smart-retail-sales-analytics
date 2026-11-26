import React, { useMemo, useState } from 'react';
import {
  DollarSign,
  Package,
  Receipt,
  Search,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, CleanTransaction } from '../../types/retail';
import {
  calculateKPIs,
  getCategoryMetrics,
  getProductMetrics,
  getTimeSeries,
} from '../../utils/analyticsEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
  formatPercent,
  maskCustomerLabel,
} from '../../utils/formatters';
import { ChartCard } from '../Common/ChartCard';
import { KpiCard } from '../Common/KpiCard';

interface OverviewDashboardProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
}

const CHART_COLORS = ['#2563eb', '#0ea5e9', '#14b8a6', '#6366f1', '#f59e0b', '#64748b', '#10b981', '#8b5cf6'];

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  transactions,
  settings,
}) => {
  const [txSearch, setTxSearch] = useState('');

  const kpis = useMemo(() => calculateKPIs(transactions), [transactions]);
  const monthlySeries = useMemo(() => getTimeSeries(transactions, 'monthly'), [transactions]);
  const categories = useMemo(() => getCategoryMetrics(transactions), [transactions]);
  const products = useMemo(() => getProductMetrics(transactions), [transactions]);

  const topProducts = useMemo(() => products.slice(0, 8), [products]);

  const recentTransactions = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => b.orderDate.localeCompare(a.orderDate));
    const q = txSearch.trim().toLowerCase();
    const filtered = q
      ? sorted.filter(
          (t) =>
            t.orderId.toLowerCase().includes(q) ||
            t.productName.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            maskCustomerLabel(t.customerName, t.customerId, settings.maskCustomerNames)
              .toLowerCase()
              .includes(q)
        )
      : sorted;
    return filtered.slice(0, 15);
  }, [transactions, txSearch, settings.maskCustomerNames]);

  return (
    <div className="space-y-6">
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(kpis.totalRevenue, settings.currency, 0)}
          subtext={`${formatNumber(kpis.lineItemCount)} line items`}
          icon={DollarSign}
        />
        <KpiCard
          label="Total Orders"
          value={formatNumber(kpis.totalOrders)}
          subtext="Unique order invoices"
          icon={ShoppingBag}
        />
        <KpiCard
          label="Total Products Sold"
          value={formatNumber(kpis.totalProductsSold)}
          subtext="Cumulative unit volume"
          icon={Package}
        />
        <KpiCard
          label="Total Customers"
          value={formatNumber(kpis.totalCustomers)}
          subtext="Distinct active buyers"
          icon={Users}
        />
        <KpiCard
          label="Total Profit"
          value={
            kpis.totalProfit !== null
              ? formatCurrency(kpis.totalProfit, settings.currency, 0)
              : 'N/A'
          }
          subtext={
            kpis.profitMarginPct !== null
              ? `${formatPercent(kpis.profitMarginPct)} margin (${kpis.costCoveragePct}% cost data)`
              : 'Unit Cost not mapped'
          }
          icon={TrendingUp}
          tone={
            kpis.totalProfit === null
              ? 'muted'
              : kpis.totalProfit >= 0
              ? 'positive'
              : 'negative'
          }
        />
        <KpiCard
          label="Average Order Value"
          value={formatCurrency(kpis.averageOrderValue, settings.currency, 2)}
          subtext="Revenue per unique order"
          icon={Receipt}
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <ChartCard
          title="Monthly Revenue Trend"
          subtitle="Chronological gross revenue progression"
          exportFileName="monthly-revenue-trend"
          className="xl:col-span-2"
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Revenue',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#2563eb', strokeWidth: 0 }}
                  activeDot={{ r: 5.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Sales Distribution by Category"
          subtitle="Share of total revenue across departments"
          exportFileName="sales-distribution-pie"
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="revenue"
                  nameKey="category"
                  cx="50%"
                  cy="45%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {categories.map((entry, idx) => (
                    <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0), settings.currency)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={56}
                  wrapperStyle={{ fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Sales by Category"
          subtitle="Gross revenue comparison across categories"
          exportFileName="sales-by-category"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} margin={{ top: 10, right: 16, left: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Revenue',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={46} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Revenue by Top Products"
          subtitle="Top 8 products ranked by gross sales revenue"
          exportFileName="revenue-by-product"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducts}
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
                  width={150}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 20)}…` : v)}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Revenue',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#0ea5e9" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Recent Transactions Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Transactions</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest 15 matching records ordered by transaction date
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder="Search order, product, customer..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Order ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Date</th>
                <th className="py-3 px-4 whitespace-nowrap">Customer</th>
                <th className="py-3 px-4 whitespace-nowrap">Product</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Qty</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Revenue</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No transactions match your table search.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((t, idx) => (
                  <tr key={`${t.orderId}-${t.productId}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {t.orderId}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {formatDateDisplay(t.orderDate, settings.dateFormat)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {maskCustomerLabel(t.customerName, t.customerId, settings.maskCustomerNames)}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 max-w-[220px] truncate">
                      {t.productName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{t.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                      {formatNumber(t.quantity)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-slate-900">
                      {formatCurrency(t.revenue, settings.currency)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-tabular font-medium ${
                        t.profit === null
                          ? 'text-slate-400'
                          : t.profit >= 0
                          ? 'text-emerald-700'
                          : 'text-red-600'
                      }`}
                    >
                      {t.profit !== null ? formatCurrency(t.profit, settings.currency) : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
