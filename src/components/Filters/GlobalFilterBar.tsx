import React from 'react';
import { RotateCcw } from 'lucide-react';
import { AppSettings, GlobalFilters, SalesGranularity } from '../../types/retail';
import { maskCustomerLabel } from '../../utils/formatters';

interface GlobalFilterBarProps {
  filters: GlobalFilters;
  onChangeFilters: (next: GlobalFilters) => void;
  onResetFilters: () => void;
  options: {
    categories: string[];
    products: string[];
    customers: { id: string; name: string }[];
    minDate: string;
    maxDate: string;
  };
  settings: AppSettings;
  filteredCount: number;
  totalCount: number;
}

export const GlobalFilterBar: React.FC<GlobalFilterBarProps> = ({
  filters,
  onChangeFilters,
  onResetFilters,
  options,
  settings,
  filteredCount,
  totalCount,
}) => {
  const update = <K extends keyof GlobalFilters>(key: K, val: GlobalFilters[K]) => {
    onChangeFilters({ ...filters, [key]: val });
  };

  return (
    <div className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label htmlFor="filter-date-start" className="block text-xs font-medium text-slate-600 mb-1">
            Start Date
          </label>
          <input
            id="filter-date-start"
            type="date"
            value={filters.dateStart}
            min={options.minDate}
            max={filters.dateEnd || options.maxDate}
            onChange={(e) => update('dateStart', e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="filter-date-end" className="block text-xs font-medium text-slate-600 mb-1">
            End Date
          </label>
          <input
            id="filter-date-end"
            type="date"
            value={filters.dateEnd}
            min={filters.dateStart || options.minDate}
            max={options.maxDate}
            onChange={(e) => update('dateEnd', e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 mb-1">
            Product Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Categories ({options.categories.length})</option>
            {options.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-product" className="block text-xs font-medium text-slate-600 mb-1">
            Product Name
          </label>
          <select
            id="filter-product"
            value={filters.product}
            onChange={(e) => update('product', e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Products ({options.products.length})</option>
            {options.products.map((prod) => (
              <option key={prod} value={prod}>
                {prod}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-customer" className="block text-xs font-medium text-slate-600 mb-1">
            Customer
          </label>
          <select
            id="filter-customer"
            value={filters.customer}
            onChange={(e) => update('customer', e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            <option value="ALL">All Customers ({options.customers.length})</option>
            {options.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {maskCustomerLabel(c.name, c.id, settings.maskCustomerNames)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor="filter-period" className="block text-xs font-medium text-slate-600 mb-1">
              Sales Period
            </label>
            <select
              id="filter-period"
              value={filters.salesPeriod}
              onChange={(e) => update('salesPeriod', e.target.value as SalesGranularity)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            title="Reset all filters"
            className="mt-5 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">
          Showing {filteredCount.toLocaleString()} of {totalCount.toLocaleString()} valid transaction records
        </span>
        {options.minDate && options.maxDate && (
          <span className="hidden sm:inline tabular-nums">
            Dataset span: {options.minDate} to {options.maxDate}
          </span>
        )}
      </div>
    </div>
  );
};
