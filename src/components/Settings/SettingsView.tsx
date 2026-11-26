import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { AppSettings, CurrencyCode } from '../../types/retail';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetSettings: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
}) => {
  const update = <K extends keyof AppSettings>(key: K, val: AppSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Display &amp; Formatting</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize how monetary figures and dates appear across charts, tables, and exports
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="setting-currency" className="block text-xs font-medium text-slate-700 mb-1.5">
              Display Currency
            </label>
            <select
              id="setting-currency"
              value={settings.currency}
              onChange={(e) => update('currency', e.target.value as CurrencyCode)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
              <option value="INR">INR (₹) — Indian Rupee</option>
            </select>
          </div>

          <div>
            <label htmlFor="setting-datefmt" className="block text-xs font-medium text-slate-700 mb-1.5">
              Date Display Format
            </label>
            <select
              id="setting-datefmt"
              value={settings.dateFormat}
              onChange={(e) => update('dateFormat', e.target.value as AppSettings['dateFormat'])}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-04-15)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY (04/15/2026)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (15/04/2026)</option>
            </select>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Analytics &amp; Data Hygiene Rules</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Control duplicate row handling and automated profit margin alert sensitivity
          </p>
        </div>

        <div className="flex items-start justify-between gap-4 py-3 border-b border-slate-100">
          <div>
            <div className="text-sm font-medium text-slate-900">
              Exclude Exact Duplicate Transaction Rows
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              When enabled, rows with identical Order ID, Date, Customer, Product, Quantity, and
              Price are deduplicated during calculation. Original uploaded rows remain preserved.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={settings.excludeExactDuplicates}
              onChange={(e) => update('excludeExactDuplicates', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
          </label>
        </div>

        <div className="py-2">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="setting-margin" className="text-sm font-medium text-slate-900">
              Low Profit Margin Threshold (%)
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-blue-700">
              {settings.lowMarginThresholdPct}%
            </span>
          </div>
          <input
            id="setting-margin"
            type="range"
            min={5}
            max={45}
            step={1}
            value={settings.lowMarginThresholdPct}
            onChange={(e) => update('lowMarginThresholdPct', Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <p className="text-xs text-slate-500 mt-1">
            Products generating strong revenue below this profit margin percentage will be flagged in
            Business Insights and Profit Analysis.
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Customer Data Privacy &amp; Local Processing
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Uploaded CSV and Excel datasets are processed 100% locally in your browser memory
                without external API calls or server storage. Enable identity masking below when
                presenting screens or sharing exported CSV reports.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div>
            <div className="text-sm font-medium text-slate-900">Mask Customer Names &amp; IDs</div>
            <p className="text-xs text-slate-500 mt-0.5">
              Replaces personal names with anonymized customer codes across tables, filters, and CSV
              exports
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={settings.maskCustomerNames}
              onChange={(e) => update('maskCustomerNames', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
          </label>
        </div>

        <div className="pt-3 flex justify-end">
          <button
            type="button"
            onClick={onResetSettings}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Reset Defaults
          </button>
        </div>
      </section>
    </div>
  );
};
