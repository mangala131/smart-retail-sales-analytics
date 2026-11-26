import React from 'react';
import {
  BarChart3,
  DollarSign,
  Download,
  LayoutDashboard,
  Lightbulb,
  Package,
  Settings,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { NavSection } from '../../types/retail';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  datasetName: string;
  isSample: boolean;
  rowCount: number;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'sales', label: 'Sales Analysis', icon: TrendingUp },
  { id: 'products', label: 'Product Analysis', icon: Package },
  { id: 'customers', label: 'Customer Analytics', icon: Users },
  { id: 'profit', label: 'Profit Analysis', icon: DollarSign },
  { id: 'insights', label: 'Business Insights', icon: Lightbulb },
  { id: 'upload', label: 'Upload Dataset', icon: Upload },
  { id: 'reports', label: 'Download Reports', icon: Download },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
  datasetName,
  isSample,
  rowCount,
}) => {
  const handleSelect = (id: NavSection) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px]">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 leading-tight truncate">
              Smart Retail
            </div>
            <div className="text-xs text-slate-500 truncate">Sales &amp; Customer BI</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Dataset Summary Footer */}
      <div className="px-4 py-3.5 border-t border-slate-100 bg-slate-50/70">
        <div className="text-xs font-medium text-slate-700 truncate">{datasetName}</div>
        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
          {isSample ? 'Demonstration Data' : 'Uploaded Dataset'} · {rowCount.toLocaleString()} rows
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[264px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
