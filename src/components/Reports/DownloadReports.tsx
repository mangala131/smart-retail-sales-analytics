import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Image as ImageIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSettings, CleanTransaction, DatasetState, GlobalFilters } from '../../types/retail';
import {
  calculateKPIs,
  generateBusinessInsights,
  getCategoryMetrics,
  getCustomerMetrics,
  getProductMetrics,
  getTimeSeries,
} from '../../utils/analyticsEngine';
import {
  exportAnalysisSummaryReport,
  exportAnalyticsPDFReport,
  exportChartElementAsPNG,
  exportFilteredTransactionsCSV,
} from '../../utils/exportUtils';
import { formatCompactCurrency, formatCurrency, formatNumber } from '../../utils/formatters';

interface DownloadReportsProps {
  dataset: DatasetState;
  filteredTransactions: CleanTransaction[];
  filters: GlobalFilters;
  settings: AppSettings;
}

export const DownloadReports: React.FC<DownloadReportsProps> = ({
  dataset,
  filteredTransactions,
  filters,
  settings,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const revChartRef = useRef<HTMLDivElement>(null);
  const catChartRef = useRef<HTMLDivElement>(null);
  const prodChartRef = useRef<HTMLDivElement>(null);

  const kpis = useMemo(() => calculateKPIs(filteredTransactions), [filteredTransactions]);
  const categories = useMemo(() => getCategoryMetrics(filteredTransactions), [filteredTransactions]);
  const products = useMemo(() => getProductMetrics(filteredTransactions), [filteredTransactions]);
  const customers = useMemo(() => getCustomerMetrics(filteredTransactions), [filteredTransactions]);
  const monthlySeries = useMemo(() => getTimeSeries(filteredTransactions, 'monthly'), [filteredTransactions]);
  const insights = useMemo(
    () => generateBusinessInsights(filteredTransactions, settings),
    [filteredTransactions, settings]
  );

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleCSV = () => {
    exportFilteredTransactionsCSV(filteredTransactions, settings, dataset.name);
    notify(`Exported ${filteredTransactions.length} filtered rows as CSV.`);
  };

  const handleSummaryTxt = () => {
    exportAnalysisSummaryReport(
      dataset.name,
      dataset.isSample,
      filters,
      settings,
      kpis,
      categories,
      products,
      customers,
      insights
    );
    notify('Downloaded plain-text executive analysis summary.');
  };

  const handlePDF = () => {
    exportAnalyticsPDFReport(
      dataset.name,
      dataset.isSample,
      filters,
      settings,
      kpis,
      categories,
      products,
      customers,
      insights
    );
    notify('Generated multi-page PDF analytics report.');
  };

  const handleExportChart = async (ref: React.RefObject<HTMLDivElement | null>, filename: string) => {
    const ok = await exportChartElementAsPNG(ref.current, filename);
    if (ok) notify(`Saved chart image: ${filename}.png`);
    else notify('Chart image could not be exported.');
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs font-medium text-emerald-800">
          {statusMessage}
        </div>
      )}

      {/* Export Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Filtered Dataset (CSV)</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Export all {formatNumber(filteredTransactions.length)} currently filtered records with
              computed revenue, cost, profit, and margin columns.
              {settings.maskCustomerNames ? ' Customer identities will be masked.' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCSV}
            disabled={filteredTransactions.length === 0}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download Filtered CSV</span>
          </button>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">PDF Analytics Report</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Generate a formatted multi-page PDF document containing KPI tables, category
              performance, top 10 products, and automated insights.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePDF}
            disabled={filteredTransactions.length === 0}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF Report</span>
          </button>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Analysis Summary (.TXT)</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Download a lightweight text briefing summarizing KPIs, category shares, top products,
              customer loyalty metrics, and recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSummaryTxt}
            disabled={filteredTransactions.length === 0}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Download Summary Text</span>
          </button>
        </section>
      </div>

      {/* Chart Export Gallery */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">Export High-Resolution Charts</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Save any core visualization directly as a PNG image for presentations or project reports
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart 1 */}
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-800">Monthly Revenue Trend</span>
              <button
                type="button"
                onClick={() => handleExportChart(revChartRef, 'monthly-revenue-chart')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Export PNG</span>
              </button>
            </div>
            <div ref={revChartRef} className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    width={52}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2 */}
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-800">Revenue by Category</span>
              <button
                type="button"
                onClick={() => handleExportChart(catChartRef, 'category-revenue-chart')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Export PNG</span>
              </button>
            </div>
            <div ref={catChartRef} className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 9, fill: '#64748b' }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    width={52}
                  />
                  <Bar dataKey="revenue" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3 */}
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-800">Top 6 Products</span>
              <button
                type="button"
                onClick={() => handleExportChart(prodChartRef, 'top-products-chart')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Export PNG</span>
              </button>
            </div>
            <div ref={prodChartRef} className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={products.slice(0, 6)} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatCompactCurrency(Number(v), settings.currency)}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="productName"
                    width={95}
                    tick={{ fontSize: 9, fill: '#334155' }}
                    tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 12)}…` : v)}
                  />
                  <Bar dataKey="revenue" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Active Snapshot Verification */}
      <section className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
        <span>
          Report Scope: <strong className="text-slate-900">{dataset.name}</strong> ·{' '}
          {formatNumber(filteredTransactions.length)} filtered records · Revenue{' '}
          <span className="font-mono-tabular font-medium text-slate-900">
            {formatCurrency(kpis.totalRevenue, settings.currency)}
          </span>
        </span>
        <span>All exports reflect active global filters.</span>
      </section>
    </div>
  );
};
