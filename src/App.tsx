import { useMemo, useState } from 'react';
import { EmptyState } from './components/Common/EmptyState';
import { CustomerAnalytics } from './components/Customers/CustomerAnalytics';
import { GlobalFilterBar } from './components/Filters/GlobalFilterBar';
import { BusinessInsights } from './components/Insights/BusinessInsights';
import { Sidebar } from './components/Layout/Sidebar';
import { TopBar } from './components/Layout/TopBar';
import { OverviewDashboard } from './components/Overview/OverviewDashboard';
import { ProductAnalysis } from './components/Products/ProductAnalysis';
import { ProfitAnalysis } from './components/Profit/ProfitAnalysis';
import { DownloadReports } from './components/Reports/DownloadReports';
import { SalesAnalysis } from './components/Sales/SalesAnalysis';
import { SettingsView } from './components/Settings/SettingsView';
import { DatasetUpload } from './components/Upload/DatasetUpload';
import { generateSampleRawRows, SAMPLE_HEADERS } from './data/sampleDataset';
import {
  AppSettings,
  ColumnMapping,
  DatasetState,
  GlobalFilters,
  NavSection,
  RawRow,
} from './types/retail';
import { filterTransactions, getFilterOptions } from './utils/analyticsEngine';
import {
  autoDetectColumnMapping,
  buildDatasetState,
  processRawDataset,
} from './utils/datasetParser';

const DEFAULT_SETTINGS: AppSettings = {
  currency: 'USD',
  dateFormat: 'YYYY-MM-DD',
  excludeExactDuplicates: false,
  lowMarginThresholdPct: 15,
  maskCustomerNames: false,
};

function createInitialSampleDataset(excludeExactDuplicates: boolean): DatasetState {
  const rawRows = generateSampleRawRows();
  const mapping = autoDetectColumnMapping(SAMPLE_HEADERS);
  return buildDatasetState(
    'sample-retail-2025-2026',
    'Retail Store Sample (2025–2026)',
    'sample_retail_sales.csv',
    true,
    SAMPLE_HEADERS,
    rawRows,
    mapping,
    { excludeExactDuplicates }
  );
}

function defaultFiltersForDataset(dataset: DatasetState): GlobalFilters {
  const opts = getFilterOptions(dataset.transactions);
  return {
    dateStart: opts.minDate,
    dateEnd: opts.maxDate,
    category: 'ALL',
    product: 'ALL',
    customer: 'ALL',
    salesPeriod: 'monthly',
  };
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [sampleDataset, setSampleDataset] = useState<DatasetState>(() =>
    createInitialSampleDataset(DEFAULT_SETTINGS.excludeExactDuplicates)
  );
  const [uploadedDataset, setUploadedDataset] = useState<DatasetState | null>(null);
  const [useSample, setUseSample] = useState<boolean>(true);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showFilterBar, setShowFilterBar] = useState(true);

  const activeDataset = useSample || !uploadedDataset ? sampleDataset : uploadedDataset;

  const [filters, setFilters] = useState<GlobalFilters>(() =>
    defaultFiltersForDataset(activeDataset)
  );

  const filterOptions = useMemo(
    () => getFilterOptions(activeDataset.transactions),
    [activeDataset.transactions]
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(activeDataset.transactions, filters),
    [activeDataset.transactions, filters]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.dateStart && filters.dateStart !== filterOptions.minDate) count++;
    if (filters.dateEnd && filters.dateEnd !== filterOptions.maxDate) count++;
    if (filters.category !== 'ALL') count++;
    if (filters.product !== 'ALL') count++;
    if (filters.customer !== 'ALL') count++;
    return count;
  }, [filters, filterOptions.minDate, filterOptions.maxDate]);

  const handleResetFilters = () => {
    setFilters(defaultFiltersForDataset(activeDataset));
  };

  const handleSwitchToSample = () => {
    setUseSample(true);
    setFilters(defaultFiltersForDataset(sampleDataset));
  };

  const handleSwitchToUploaded = () => {
    if (!uploadedDataset) return;
    setUseSample(false);
    setFilters(defaultFiltersForDataset(uploadedDataset));
  };

  const handleUploadParsed = (fileName: string, headers: string[], rows: RawRow[]) => {
    const mapping = autoDetectColumnMapping(headers);
    const nextDataset = buildDatasetState(
      `upload-${Date.now()}`,
      fileName.replace(/\.(csv|xlsx|xls)$/i, ''),
      fileName,
      false,
      headers,
      rows,
      mapping,
      { excludeExactDuplicates: settings.excludeExactDuplicates }
    );
    setUploadedDataset(nextDataset);
    setUseSample(false);
    setFilters(defaultFiltersForDataset(nextDataset));
  };

  const handleUpdateMapping = (nextMapping: ColumnMapping) => {
    const { transactions, cleaningReport } = processRawDataset(
      activeDataset.rawRows,
      activeDataset.rawHeaders,
      nextMapping,
      { excludeExactDuplicates: settings.excludeExactDuplicates }
    );
    const updated: DatasetState = {
      ...activeDataset,
      mapping: nextMapping,
      transactions,
      cleaningReport,
    };
    if (activeDataset.isSample) {
      setSampleDataset(updated);
    } else {
      setUploadedDataset(updated);
    }
    setFilters(defaultFiltersForDataset(updated));
  };

  const handleUpdateSettings = (next: AppSettings) => {
    const duplicateSettingChanged = next.excludeExactDuplicates !== settings.excludeExactDuplicates;
    setSettings(next);

    if (duplicateSettingChanged) {
      const reprocess = (ds: DatasetState): DatasetState => {
        const res = processRawDataset(ds.rawRows, ds.rawHeaders, ds.mapping, {
          excludeExactDuplicates: next.excludeExactDuplicates,
        });
        return { ...ds, transactions: res.transactions, cleaningReport: res.cleaningReport };
      };
      setSampleDataset((prev) => reprocess(prev));
      setUploadedDataset((prev) => (prev ? reprocess(prev) : null));
    }
  };

  const handleResetSettings = () => {
    handleUpdateSettings(DEFAULT_SETTINGS);
  };

  const renderMainContent = () => {
    if (activeNav === 'upload') {
      return (
        <DatasetUpload
          activeDataset={activeDataset}
          uploadedDataset={uploadedDataset}
          onUploadParsed={handleUploadParsed}
          onUpdateMapping={handleUpdateMapping}
          onSwitchToSample={handleSwitchToSample}
          onSwitchToUploaded={handleSwitchToUploaded}
          onGoToDashboard={() => setActiveNav('overview')}
        />
      );
    }

    if (activeNav === 'settings') {
      return (
        <SettingsView
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetSettings={handleResetSettings}
        />
      );
    }

    if (activeDataset.transactions.length === 0) {
      return (
        <EmptyState
          title="No Valid Transactions Available"
          description="The active dataset does not have valid parsed rows yet. Please check your file or map the required columns (Order ID, Order Date, Product Name, Quantity, Unit Price) on the Upload Dataset page."
          actionLabel="Open Upload & Column Mapping"
          onAction={() => setActiveNav('upload')}
          secondaryLabel={!useSample ? 'Load Demonstration Data' : undefined}
          onSecondaryAction={!useSample ? handleSwitchToSample : undefined}
        />
      );
    }

    if (filteredTransactions.length === 0) {
      return (
        <EmptyState
          title="No Records Match Current Filters"
          description="Your active date range, category, product, or customer filter returned zero transactions. Reset the filters to view your retail analytics."
          actionLabel="Reset All Filters"
          onAction={handleResetFilters}
        />
      );
    }

    switch (activeNav) {
      case 'overview':
        return <OverviewDashboard transactions={filteredTransactions} settings={settings} />;
      case 'sales':
        return (
          <SalesAnalysis
            transactions={filteredTransactions}
            settings={settings}
            granularity={filters.salesPeriod}
            onChangeGranularity={(g) => setFilters((prev) => ({ ...prev, salesPeriod: g }))}
          />
        );
      case 'products':
        return <ProductAnalysis transactions={filteredTransactions} settings={settings} />;
      case 'customers':
        return <CustomerAnalytics transactions={filteredTransactions} settings={settings} />;
      case 'profit':
        return (
          <ProfitAnalysis
            transactions={filteredTransactions}
            settings={settings}
            onGoToUpload={() => setActiveNav('upload')}
          />
        );
      case 'insights':
        return (
          <BusinessInsights
            transactions={filteredTransactions}
            settings={settings}
            onGoToReports={() => setActiveNav('reports')}
          />
        );
      case 'reports':
        return (
          <DownloadReports
            dataset={activeDataset}
            filteredTransactions={filteredTransactions}
            filters={filters}
            settings={settings}
          />
        );
      default:
        return <OverviewDashboard transactions={filteredTransactions} settings={settings} />;
    }
  };

  const supportsFilters = !['upload', 'settings'].includes(activeNav);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        datasetName={activeDataset.name}
        isSample={activeDataset.isSample}
        rowCount={activeDataset.transactions.length}
      />

      <div className="lg:pl-[264px] min-h-screen flex flex-col">
        <TopBar
          activeNav={activeNav}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          datasetName={activeDataset.name}
          isSample={activeDataset.isSample}
          hasUploadedDataset={Boolean(uploadedDataset)}
          onSwitchToSample={handleSwitchToSample}
          onSwitchToUploaded={handleSwitchToUploaded}
          onGoToUpload={() => setActiveNav('upload')}
          showFilterBar={showFilterBar}
          onToggleFilterBar={() => setShowFilterBar((v) => !v)}
          activeFilterCount={activeFilterCount}
        />

        {supportsFilters && showFilterBar && activeDataset.transactions.length > 0 && (
          <GlobalFilterBar
            filters={filters}
            onChangeFilters={setFilters}
            onResetFilters={handleResetFilters}
            options={filterOptions}
            settings={settings}
            filteredCount={filteredTransactions.length}
            totalCount={activeDataset.transactions.length}
          />
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
}
