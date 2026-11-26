import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, DollarSign, Percent, TrendingDown, TrendingUp } from 'lucide-react';
import {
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
  formatNumber,
  formatPercent,
} from '../../utils/formatters';
import { ChartCard } from '../Common/ChartCard';
import { KpiCard } from '../Common/KpiCard';

interface ProfitAnalysisProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
  onGoToUpload: () => void;
}

export const ProfitAnalysis: React.FC<ProfitAnalysisProps> = ({
  transactions,
  settings,
  onGoToUpload,
}) => {
  const kpis = useMemo(() => calculateKPIs(transactions), [transactions]);
  const monthlySeries = useMemo(() => getTimeSeries(transactions, 'monthly'), [transactions]);
  const categories = useMemo(() => getCategoryMetrics(transactions), [transactions]);
  const products = useMemo(() => getProductMetrics(transactions), [transactions]);

  const productsWithProfit = useMemo(
    () => products.filter((p) => p.profit !== null),
    [products]
  );

  const highestProfitProducts = useMemo(
    () => [...productsWithProfit].sort((a, b) => (b.profit ?? 0) - (a.profit ?? 0)).slice(0, 8),
    [productsWithProfit]
  );

  const lowestProfitProducts = useMemo(
    () => [...productsWithProfit].sort((a, b) => (a.profit ?? 0) - (b.profit ?? 0)).slice(0, 8),
    [productsWithProfit]
  );

  const hasCostData = kpis.totalProfit !== null;

  if (!hasCostData) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto my-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Profit &amp; Margin Data Unavailable
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              The currently filtered transactions ({formatNumber(transactions.length)} rows) do not
              contain a mapped <strong className="font-semibold text-slate-800">Unit Cost</strong>{' '}
              column or valid cost figures. In accordance with strict accounting integrity, this
              platform never estimates or fabricates cost values when they are missing from the
              source file.
            </p>
            <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <div className="font-semibold text-slate-900">How to enable Profit Analysis:</div>
              <p>
                1. Ensure your CSV or Excel file includes a column such as{' '}
                <code className="font-mono-tabular bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  Unit Cost
                </code>
                ,{' '}
                <code className="font-mono-tabular bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  Cost
                </code>
                , or{' '}
                <code className="font-mono-tabular bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  COGS
                </code>
                .
              </p>
              <p>2. Open Upload Dataset and map that column to the Unit Cost field.</p>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={onGoToUpload}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                Review Column Mapping
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalCost = Math.round((kpis.revenueWithCost - (kpis.totalProfit ?? 0)) * 100) / 100;

  return (
    <div className="space-y-6">
      {/* Partial Cost Notice if < 100% */}
      {kpis.costCoveragePct < 100 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Partial Cost Coverage ({kpis.costCoveragePct}%): </span>
            Unit Cost is present on {formatNumber(kpis.costAvailableRows)} of{' '}
            {formatNumber(kpis.lineItemCount)} records. Profit and margin calculations below strictly
            aggregate only records with verified cost values (no cost values are assumed for the
            remaining {formatNumber(kpis.lineItemCount - kpis.costAvailableRows)} rows).
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Gross Profit"
          value={formatCurrency(kpis.totalProfit, settings.currency, 0)}
          subtext={`On ${formatCurrency(kpis.revenueWithCost, settings.currency, 0)} cost-tracked sales`}
          icon={DollarSign}
          tone={(kpis.totalProfit ?? 0) >= 0 ? 'positive' : 'negative'}
        />
        <KpiCard
          label="Overall Profit Margin"
          value={formatPercent(kpis.profitMarginPct)}
          subtext={`Target alert threshold: ${settings.lowMarginThresholdPct}%`}
          icon={Percent}
          tone={
            (kpis.profitMarginPct ?? 0) >= settings.lowMarginThresholdPct ? 'positive' : 'negative'
          }
        />
        <KpiCard
          label="Total Cost of Goods"
          value={formatCurrency(totalCost, settings.currency, 0)}
          subtext={`${formatNumber(kpis.costAvailableRows)} cost-verified rows`}
          icon={TrendingDown}
        />
        <KpiCard
          label="Cost Data Coverage"
          value={formatPercent(kpis.costCoveragePct)}
          subtext={
            kpis.costCoveragePct === 100
              ? 'All records include Unit Cost'
              : 'Partial cost coverage'
          }
          icon={CheckCircle2}
          tone={kpis.costCoveragePct === 100 ? 'positive' : 'default'}
        />
      </div>

      {/* Monthly Profit Trend + Category Profit */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Monthly Profit Trend"
          subtitle="Net gross profit trajectory across months"
          exportFileName="monthly-profit-trend"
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
                    'Profit',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="Profit"
                  stroke="#16a34a"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#16a34a', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Category-Wise Profit"
          subtitle="Gross profit earned by product category"
          exportFileName="category-wise-profit"
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categories.filter((c) => c.profit !== null)}
                margin={{ top: 10, right: 16, left: 4, bottom: 16 }}
              >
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
                    'Profit',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="profit" name="Profit" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {categories
                    .filter((c) => c.profit !== null)
                    .map((c) => (
                      <Cell key={c.category} fill={(c.profit ?? 0) >= 0 ? '#16a34a' : '#dc2626'} />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Highest Profit vs Lowest Profit Products */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard
          title="Highest-Profit Products"
          subtitle="Top 8 items contributing the most gross profit"
          exportFileName="highest-profit-products"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={highestProfitProducts}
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
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Profit',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="profit" name="Profit" fill="#16a34a" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Lowest-Profit Products"
          subtitle="Bottom 8 items by total profit earned"
          exportFileName="lowest-profit-products"
        >
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={lowestProfitProducts}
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
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0), settings.currency),
                    'Profit',
                  ]}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="profit" name="Profit" radius={[0, 6, 6, 0]} barSize={16}>
                  {lowestProfitProducts.map((p) => (
                    <Cell
                      key={p.productName}
                      fill={(p.profit ?? 0) < 0 ? '#dc2626' : '#f59e0b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Product-Wise Profitability Table */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Product-Wise Profit &amp; Margin</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Items below your {settings.lowMarginThresholdPct}% target margin are highlighted in red
            </p>
          </div>
          <TrendingUp className="w-4 h-4 text-slate-400" />
        </div>
        <div className="overflow-x-auto max-h-[380px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Units</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
                <th className="py-3 px-4 text-right">Total Profit</th>
                <th className="py-3 px-4 text-right">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {productsWithProfit.map((p) => {
                const totalCostItem = Math.round((p.revenueWithCost - (p.profit ?? 0)) * 100) / 100;
                const lowMargin =
                  p.profitMarginPct !== null && p.profitMarginPct < settings.lowMarginThresholdPct;
                return (
                  <tr key={p.productName} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{p.productName}</td>
                    <td className="py-2.5 px-4 text-slate-600">{p.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                      {formatNumber(p.quantity)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                      {formatCurrency(p.revenueWithCost, settings.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-600">
                      {formatCurrency(totalCostItem, settings.currency)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-tabular font-semibold ${
                        (p.profit ?? 0) >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(p.profit, settings.currency)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-tabular font-medium ${
                        lowMargin ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatPercent(p.profitMarginPct)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
