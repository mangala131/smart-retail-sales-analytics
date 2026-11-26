import React, { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { exportChartElementAsPNG } from '../../utils/exportUtils';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  exportFileName?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  exportFileName,
  headerAction,
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!exportFileName || exporting) return;
    setExporting(true);
    await exportChartElementAsPNG(containerRef.current, exportFileName);
    setExporting(false);
  };

  return (
    <section
      className={`bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col ${className}`}
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {headerAction}
          {exportFileName && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              title="Export chart as PNG image"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Saving...' : 'PNG'}</span>
            </button>
          )}
        </div>
      </div>
      <div ref={containerRef} className="flex-1 w-full min-h-[260px]">
        {children}
      </div>
    </section>
  );
};
