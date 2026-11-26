import React from 'react';
import { Database, Filter, Menu, Upload } from 'lucide-react';
import { NavSection } from '../../types/retail';

interface TopBarProps {
  activeNav: NavSection;
  onOpenMobileMenu: () => void;
  datasetName: string;
  isSample: boolean;
  hasUploadedDataset: boolean;
  onSwitchToSample: () => void;
  onSwitchToUploaded: () => void;
  onGoToUpload: () => void;
  showFilterBar: boolean;
  onToggleFilterBar: () => void;
  activeFilterCount: number;
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview Dashboard',
    subtitle: 'Executive KPIs, revenue trajectory, category mix, and recent store transactions',
  },
  sales: {
    title: 'Sales Analysis',
    subtitle: 'Daily, weekly, monthly, and yearly sales trends with period-over-period growth',
  },
  products: {
    title: 'Product Analysis',
    subtitle: 'Best-selling items, slow movers, unit velocity, and product-level profitability',
  },
  customers: {
    title: 'Customer Analytics',
    subtitle: 'Purchase frequency, repeat versus one-time buyers, and behavioral segmentation',
  },
  profit: {
    title: 'Profit Analysis',
    subtitle: 'Gross profit, margin efficiency, and verified cost coverage diagnostics',
  },
  insights: {
    title: 'Business Insights',
    subtitle: 'Automated, calculation-backed retail observations and actionable recommendations',
  },
  upload: {
    title: 'Upload Dataset',
    subtitle: 'Import CSV or Excel files, map retail columns, and inspect data validation',
  },
  reports: {
    title: 'Download Reports',
    subtitle: 'Export filtered records as CSV, summary text, chart PNGs, or PDF analytics reports',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Configure currency, date formatting, duplicate handling, and customer privacy',
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeNav,
  onOpenMobileMenu,
  datasetName,
  isSample,
  hasUploadedDataset,
  onSwitchToSample,
  onSwitchToUploaded,
  onGoToUpload,
  showFilterBar,
  onToggleFilterBar,
  activeFilterCount,
}) => {
  const meta = SECTION_TITLES[activeNav];
  const supportsFilters = !['upload', 'settings'].includes(activeNav);

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                {meta.title}
              </h1>
              {isSample && (
                <span className="text-xs font-semibold text-amber-700 tracking-wide whitespace-nowrap">
                  · DEMONSTRATION DATA
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate hidden sm:block mt-0.5">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Quick switch between Sample & Uploaded Dataset */}
          {hasUploadedDataset && (
            <div className="hidden md:flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={onSwitchToUploaded}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !isSample
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Dataset
              </button>
              <button
                type="button"
                onClick={onSwitchToSample}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSample
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sample Data
              </button>
            </div>
          )}

          {!hasUploadedDataset && !isSample && (
            <button
              type="button"
              onClick={onSwitchToSample}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Load Sample</span>
            </button>
          )}

          {supportsFilters && (
            <button
              type="button"
              onClick={onToggleFilterBar}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showFilterBar || activeFilterCount > 0
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoToUpload}
            title={`Active dataset: ${datasetName}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload CSV / Excel</span>
          </button>
        </div>
      </div>
    </header>
  );
};
