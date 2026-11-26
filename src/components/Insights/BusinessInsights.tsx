import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Lightbulb,
  Package,
  Percent,
  TrendingDown,
  Users,
} from 'lucide-react';
import { AppSettings, CleanTransaction } from '../../types/retail';
import {
  BusinessInsightItem,
  generateBusinessInsights,
} from '../../utils/analyticsEngine';

interface BusinessInsightsProps {
  transactions: CleanTransaction[];
  settings: AppSettings;
  onGoToReports: () => void;
}

const CATEGORY_ICON: Record<BusinessInsightItem['category'], React.ComponentType<{ className?: string }>> = {
  attention: Package,
  declining: TrendingDown,
  category: CheckCircle2,
  seasonal: Calendar,
  customer: Users,
  margin: Percent,
  improvement: Lightbulb,
};

const CATEGORY_LABEL: Record<BusinessInsightItem['category'], string> = {
  attention: 'Product Attention',
  declining: 'Declining Velocity',
  category: 'Category Leadership',
  seasonal: 'Seasonal Peak',
  customer: 'Customer Retention',
  margin: 'Profit & Margin',
  improvement: 'Growth Opportunity',
};

export const BusinessInsights: React.FC<BusinessInsightsProps> = ({
  transactions,
  settings,
  onGoToReports,
}) => {
  const insights = useMemo(
    () => generateBusinessInsights(transactions, settings),
    [transactions, settings]
  );

  return (
    <div className="space-y-6">
      {/* Methodology Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="text-base font-semibold text-slate-900">
            Automated Retail Intelligence Summary
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Every finding below is derived mathematically from the currently filtered{' '}
            <span className="font-mono-tabular font-medium text-slate-800">
              {transactions.length.toLocaleString()}
            </span>{' '}
            dataset records—comparing category shares, period-over-period half-splits, customer
            order frequency, and verified profit margins. No synthetic forecasts or fabricated
            predictions are used.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToReports}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Insights Report</span>
        </button>
      </section>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {insights.map((ins) => {
          const Icon = CATEGORY_ICON[ins.category];
          const toneClasses =
            ins.severity === 'positive'
              ? 'bg-emerald-50 text-emerald-700'
              : ins.severity === 'negative'
              ? 'bg-red-50 text-red-600'
              : ins.severity === 'warning'
              ? 'bg-amber-50 text-amber-700'
              : 'bg-blue-50 text-blue-700';

          const evidenceColor =
            ins.severity === 'positive'
              ? 'text-emerald-700'
              : ins.severity === 'negative'
              ? 'text-red-600'
              : ins.severity === 'warning'
              ? 'text-amber-700'
              : 'text-blue-700';

          return (
            <article
              key={ins.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${toneClasses}`}>
                      {ins.severity === 'warning' || ins.severity === 'negative' ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {CATEGORY_LABEL[ins.category]}
                    </div>
                  </div>
                  <div className={`text-xs font-semibold font-mono-tabular whitespace-nowrap ${evidenceColor}`}>
                    {ins.evidenceMetric}
                  </div>
                </div>

                <h3 className="text-base font-semibold text-slate-900 mt-3">{ins.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ins.finding}</p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-800">Recommended Action</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ins.recommendation}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
