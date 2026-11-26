import { AppSettings, CurrencyCode } from '../types/retail';

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; currency: string; symbol: string }> = {
  USD: { locale: 'en-US', currency: 'USD', symbol: '$' },
  EUR: { locale: 'en-IE', currency: 'EUR', symbol: '€' },
  GBP: { locale: 'en-GB', currency: 'GBP', symbol: '£' },
  INR: { locale: 'en-IN', currency: 'INR', symbol: '₹' },
};

export function formatCurrency(value: number | null | undefined, currency: CurrencyCode = 'USD', decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  const cfg = CURRENCY_CONFIG[currency];
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactCurrency(value: number | null | undefined, currency: CurrencyCode = 'USD'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  const cfg = CURRENCY_CONFIG[currency];
  if (Math.abs(value) >= 1_000_000) {
    return `${cfg.symbol}${(value / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(value) >= 10_000) {
    return `${cfg.symbol}${(value / 1_000).toFixed(1)}k`;
  }
  return formatCurrency(value, currency, 0);
}

export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(value: number | null | undefined, decimals = 1, showPlus = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'N/A';
  }
  const prefix = showPlus && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatDateDisplay(isoDate: string, format: AppSettings['dateFormat'] = 'YYYY-MM-DD'): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-');
  if (format === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (format === 'DD/MM/YYYY') return `${d}/${m}/${y}`;
  return isoDate;
}

export function maskCustomerLabel(name: string, id: string, mask: boolean): string {
  if (!mask) return name || id || 'Walk-in Customer';
  if (id && id !== 'UNSPECIFIED') {
    const suffix = id.length > 4 ? id.slice(-4) : id;
    return `Customer #${suffix}`;
  }
  if (!name) return 'Protected Customer';
  const parts = name.trim().split(/\s+/);
  return parts
    .map((p) => (p.length <= 1 ? '*' : `${p[0]}${'*'.repeat(Math.min(p.length - 1, 4))}`))
    .join(' ');
}
