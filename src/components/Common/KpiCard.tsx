import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'default' | 'positive' | 'negative' | 'muted';
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
}) => {
  const valueColor =
    tone === 'positive'
      ? 'text-emerald-700'
      : tone === 'negative'
      ? 'text-red-600'
      : tone === 'muted'
      ? 'text-slate-500'
      : 'text-slate-900';

  const iconWrap =
    tone === 'positive'
      ? 'bg-emerald-50 text-emerald-600'
      : tone === 'negative'
      ? 'bg-red-50 text-red-600'
      : 'bg-blue-50 text-blue-600';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconWrap}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3">
        <div className={`text-2xl font-bold tracking-tight font-mono-tabular ${valueColor}`}>
          {value}
        </div>
        {subtext && <p className="text-xs text-slate-500 mt-1.5 truncate">{subtext}</p>}
      </div>
    </div>
  );
};
