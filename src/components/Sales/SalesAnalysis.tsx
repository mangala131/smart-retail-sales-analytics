import React, { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, Layers, ShoppingBag, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, CleanTransaction, SalesGranularity } from '../../types/retail';
import {
  calculateKPIs,
  getCategoryMetrics,
  getTimeSeries,
} from '../../utils/analyticsEngine';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';
import { ChartCard } from '../Common/ChartCard';
import { KpiCard } from '../Common/KpiCard';

interface SalesAnalysisProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
  granularity: SalesGranularity;
  onChangeGranularity: (g: SalesGranularity) => void;
}

const GRANULARITY_LABELS: { id: SalesGranularity; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

export const SalesAnalysis: React.FC<SalesAnalysisProps> = ({
  transactions,
  settings,
  granularity,
  onChangeGranularity,
}) => {
  const kpis = useMemo(() => calculateKPIs(transactions), [transactions]);
  const series = useMemo(() => getTimeSeries(transactions, granularity), [transactions, granularity]);
  const categories = useMemo(() => getCategoryMetrics(transactions), [transactions]);

  const latestGrowth = useMemo(() => {
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].growthPct !== null) return series[i].growthPct;
    }
    return null;
  }, [series]);

  const overallSpanGrowth = useMemo(() => {
    if (series.length < 2) return null;
    const first = series[0].revenue;
    const last = series[series.length - 1].revenue;
    if (first <= 0) return null;
    return Math.round(((last - first) / first) * 1000) / 10;
  }, [series]);

  const bestPeriod = useMemo(() => {
    if (series.length === 0) return null;
    return [...series].sort((a, b) => b.revenue - a.revenue)[0];
  }, [series]);

  return (
    <div className="space-y-6">
      {/* Granularity Switcher Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Time Aggregation Granularity</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Switch between daily, weekly, monthly, and yearly sales breakdowns
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {GRANULARITY_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeGranularity(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                granularity === item.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sales Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Period Revenue"
          value={formatCurrency(kpis.totalRevenue, settings.currency, 0)}
          subtext={`Across ${series.length} ${granularity} periods`}
          icon={TrendingUp}
        />
        <KpiCard
          label="Latest Period Growth"
          value={latestGrowth !== null ? formatPercent(latestGrowth, 1, true) : 'N/A'}
          subtext={
            series.length >= 2
              ? `${series[series.length - 1].label} vs ${series[series.length - 2].label}`
              : 'Need at least 2 periods'
          }
          icon={latestGrowth !== null && latestGrowth < 0 ? ArrowDownRight : ArrowUpRight}
          tone={
            latestGrowth === null ? 'muted' : latestGrowth >= 0 ? 'positive' : 'negative'
          }
        />
        <KpiCard
          label={`Peak ${granularity.charAt(0).toUpperCase() + granularity.slice(1)} Period`}
          value={bestPeriod ? bestPeriod.label : 'N/A'}
          subtext={
            bestPeriod
              ? `${formatCurrency(bestPeriod.revenue, settings.currency, 0)} · ${bestPeriod.orders} orders`
              : 'No data'
          }
          icon={Calendar}
        />
        <KpiCard
          label="First-to-Latest Change"
          value={overallSpanGrowth !== null ? formatPercent(overallSpanGrowth, 1, true) : 'N/A'}
          subtext={
            series.length >= 2
              ? `${series[0].label} to ${series[series.length - 1].label}`
              : 'Single period active'
          }
          icon={Layers}
          tone={
            overallSpanGrowth === null ? 'muted' : overallSpanGrowth >= 0 ? 'positive' : 'negative'
          }
        />
      </div>

      {/* Revenue Comparison + Order Trends */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title={`Revenue Comparison (${granularity.charAt(0).toUpperCase() + granularity.slice(1)})`}
          subtitle="Gross sales trajectory across selected time intervals"
          exportFileName={`sales-revenue-${granularity}`}
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <defs>
                  <linearGradient id="salesRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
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
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563eb"
                  strokeWidth={2.25}
                  fill="url(#salesRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Order Volume Trends"
          subtitle="Unique orders processed per period"
          exportFileName={`order-trends-${granularity}`}
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value ?? 0)), 'Orders']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="orders"
                  name="Orders"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#0ea5e9', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Period Growth % + Category-wise Sales */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Period-over-Period Sales Growth (%)"
          subtitle="Green indicates positive growth; red indicates contraction"
          exportFileName={`sales-growth-${granularity}`}
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={series.filter((s) => s.growthPct !== null)}
                margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value) => [formatPercent(Number(value ?? 0), 1, true), 'Growth']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="growthPct" name="Growth %" radius={[4, 4, 0, 0]} maxBarSize={36}>
                  {series
                    .filter((s) => s.growthPct !== null)
                    .map((entry) => (
                      <Cell
                        key={entry.periodKey}
                        fill={(entry.growthPct ?? 0) >= 0 ? '#16a34a' : '#dc2626'}
                      />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Category-Wise Sales Breakdown"
          subtitle="Revenue and order share across product categories"
          exportFileName="category-wise-sales"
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
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Period Summary Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {granularity.charAt(0).toUpperCase() + granularity.slice(1)} Sales Ledger
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact period revenue, order count, unit volume, and period-over-period growth
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="tabular-nums">{series.length} periods</span>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[380px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Units Sold</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">Profit</th>
                <th className="py-3 px-4 text-right">Growth %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {series.map((row) => (
                <tr key={row.periodKey} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{row.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(row.orders)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(row.quantity)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-slate-900">
                    {formatCurrency(row.revenue, settings.currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {row.profit !== null ? formatCurrency(row.profit, settings.currency) : 'N/A'}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono-tabular font-medium ${
                      row.growthPct === null
                        ? 'text-slate-400'
                        : row.growthPct >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {row.growthPct !== null ? formatPercent(row.growthPct, 1, true) : 'Baseline'}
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
