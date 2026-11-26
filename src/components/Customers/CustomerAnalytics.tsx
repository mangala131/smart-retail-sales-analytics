import React, { useMemo, useState } from 'react';
import { Repeat, Search, ShoppingBag, UserCheck, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, CleanTransaction } from '../../types/retail';
import { getCustomerMetrics } from '../../utils/analyticsEngine';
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

interface CustomerAnalyticsProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
}

const SEG_COLORS = ['#2563eb', '#0ea5e9', '#14b8a6', '#f59e0b', '#94a3b8'];

export const CustomerAnalytics: React.FC<CustomerAnalyticsProps> = ({
  transactions,
  settings,
}) => {
  const [search, setSearch] = useState('');
  const summary = useMemo(() => getCustomerMetrics(transactions), [transactions]);

  const top10Display = useMemo(
    () =>
      summary.topCustomers.map((c) => ({
        ...c,
        displayName: maskCustomerLabel(c.customerName, c.customerId, settings.maskCustomerNames),
      })),
    [summary.topCustomers, settings.maskCustomerNames]
  );

  const repeatVsOneTime = useMemo(
    () => [
      { name: 'Repeat Customers (2+ Orders)', value: summary.repeatCustomers },
      { name: 'One-Time Customers (1 Order)', value: summary.oneTimeCustomers },
    ],
    [summary.repeatCustomers, summary.oneTimeCustomers]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return summary.allCustomers;
    return summary.allCustomers.filter((c) => {
      const display = maskCustomerLabel(c.customerName, c.customerId, settings.maskCustomerNames);
      return (
        display.toLowerCase().includes(q) ||
        c.segment.toLowerCase().includes(q) ||
        (!settings.maskCustomerNames && c.customerId.toLowerCase().includes(q))
      );
    });
  }, [summary.allCustomers, search, settings.maskCustomerNames]);

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Unique Customers"
          value={formatNumber(summary.totalUniqueCustomers)}
          subtext="Distinct buyer accounts"
          icon={Users}
        />
        <KpiCard
          label="Repeat Customer Rate"
          value={formatPercent(summary.repeatRatePct)}
          subtext={`${summary.repeatCustomers} repeat · ${summary.oneTimeCustomers} one-time`}
          icon={Repeat}
          tone={summary.repeatRatePct >= 40 ? 'positive' : 'default'}
        />
        <KpiCard
          label="Average Customer Spending"
          value={formatCurrency(summary.averageCustomerSpending, settings.currency, 2)}
          subtext="Lifetime spend in filtered window"
          icon={ShoppingBag}
        />
        <KpiCard
          label="Avg Purchase Frequency"
          value={`${summary.averagePurchaseFrequency.toFixed(2)}x`}
          subtext="Unique orders per customer"
          icon={UserCheck}
        />
      </div>

      {/* Top 10 Customers + Repeat vs One-Time */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <ChartCard
          title="Top 10 Customers by Spending"
          subtitle="Highest cumulative spenders in the active dataset"
          exportFileName="top-10-customers"
          className="xl:col-span-2"
        >
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={top10Display}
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
                  dataKey="displayName"
                  width={140}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Total Spend',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="totalSpend" name="Total Spend" fill="#2563eb" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Repeat vs One-Time Customers"
          subtitle="Retention split by unique order count"
          exportFileName="repeat-vs-onetime-customers"
        >
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={repeatVsOneTime}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="44%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={3}
                >
                  <Cell fill="#2563eb" />
                  <Cell fill="#cbd5e1" />
                </Pie>
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value ?? 0)), 'Customers']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={48} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Purchase Frequency + Customer Behavioral Segmentation */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Customer Purchase Frequency"
          subtitle="Number of customers grouped by total orders placed"
          exportFileName="customer-purchase-frequency"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.frequencyBuckets} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                  width={42}
                />
                <Tooltip
                  formatter={(value) => [formatNumber(Number(value ?? 0)), 'Customers']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="customers" name="Customers" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={54} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Behavioral Customer Segmentation"
          subtitle="Revenue contribution across RFM-inspired purchase segments"
          exportFileName="customer-segmentation"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.segmentBreakdown} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="segment"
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
                    'Segment Revenue',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {summary.segmentBreakdown.map((seg, idx) => (
                    <Cell key={seg.segment} fill={SEG_COLORS[idx % SEG_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Customer Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Customer Purchase Patterns</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked by total spend · {settings.maskCustomerNames ? 'Customer identities masked for privacy' : 'Full directory'}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer or segment..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Segment</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Units</th>
                <th className="py-3 px-4 text-right">Total Spend</th>
                <th className="py-3 px-4 text-right">Avg Order Value</th>
                <th className="py-3 px-4 text-right">Last Purchase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCustomers.slice(0, 60).map((c) => (
                <tr key={c.customerId} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-medium text-slate-900">
                    {maskCustomerLabel(c.customerName, c.customerId, settings.maskCustomerNames)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{c.segment}</td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(c.orders)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatNumber(c.totalUnits)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-slate-900">
                    {formatCurrency(c.totalSpend, settings.currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                    {formatCurrency(c.avgOrderValue, settings.currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-500">
                    {formatDateDisplay(c.lastPurchase, settings.dateFormat)}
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
