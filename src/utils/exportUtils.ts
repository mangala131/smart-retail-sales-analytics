import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import { AppSettings, CleanTransaction, GlobalFilters } from '../types/retail';
import {
  BusinessInsightItem,
  CategoryMetric,
  CustomerSummary,
  KpiSummary,
  ProductMetric,
} from './analyticsEngine';
import { formatCurrency, formatDateDisplay, formatNumber, formatPercent, maskCustomerLabel } from './formatters';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFilteredTransactionsCSV(
  transactions: CleanTransaction[],
  settings: AppSettings,
  datasetName: string
) {
  const rows = transactions.map((t) => ({
    'Order ID': t.orderId,
    'Order Date': formatDateDisplay(t.orderDate, settings.dateFormat),
    'Customer ID': settings.maskCustomerNames ? 'REDACTED' : t.customerId,
    'Customer Name': maskCustomerLabel(t.customerName, t.customerId, settings.maskCustomerNames),
    'Product ID': t.productId,
    'Product Name': t.productName,
    Category: t.category,
    Quantity: t.quantity,
    'Unit Price': t.unitPrice,
    Revenue: t.revenue,
    'Unit Cost': t.unitCost ?? '',
    Profit: t.profit ?? '',
    'Profit Margin (%)': t.profitMarginPct ?? '',
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const safeName = datasetName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(blob, `${safeName}-filtered-data.csv`);
}

export function exportAnalysisSummaryReport(
  datasetName: string,
  isSample: boolean,
  filters: GlobalFilters,
  settings: AppSettings,
  kpis: KpiSummary,
  categories: CategoryMetric[],
  products: ProductMetric[],
  customers: CustomerSummary,
  insights: BusinessInsightItem[]
) {
  const lines: string[] = [
    'SMART RETAIL SALES & CUSTOMER ANALYTICS REPORT',
    '================================================',
    `Dataset: ${datasetName}${isSample ? ' (DEMONSTRATION DATA)' : ''}`,
    `Generated: ${new Date().toLocaleString()}`,
    `Active Filters: Date ${filters.dateStart || 'Start'} to ${filters.dateEnd || 'End'} | Category: ${filters.category} | Product: ${filters.product}`,
    '',
    '1. KEY PERFORMANCE INDICATORS',
    '-----------------------------',
    `Total Revenue:        ${formatCurrency(kpis.totalRevenue, settings.currency)}`,
    `Total Orders:         ${formatNumber(kpis.totalOrders)}`,
    `Total Products Sold:  ${formatNumber(kpis.totalProductsSold)}`,
    `Total Customers:      ${formatNumber(kpis.totalCustomers)}`,
    `Average Order Value:  ${formatCurrency(kpis.averageOrderValue, settings.currency)}`,
    `Total Profit:         ${kpis.totalProfit !== null ? formatCurrency(kpis.totalProfit, settings.currency) : 'N/A (No cost data)'}`,
    `Overall Profit Margin:${kpis.profitMarginPct !== null ? formatPercent(kpis.profitMarginPct) : 'N/A'}`,
    '',
    '2. CATEGORY PERFORMANCE',
    '-----------------------',
    ...categories.map(
      (c) =>
        `- ${c.category}: ${formatCurrency(c.revenue, settings.currency)} (${c.sharePct}% share, ${c.orders} orders, Margin: ${
          c.profitMarginPct !== null ? formatPercent(c.profitMarginPct) : 'N/A'
        })`
    ),
    '',
    '3. TOP 10 PRODUCTS BY REVENUE',
    '-----------------------------',
    ...products.slice(0, 10).map(
      (p, i) =>
        `${i + 1}. ${p.productName} (${p.category}) — Rev: ${formatCurrency(p.revenue, settings.currency)} | Units: ${p.quantity} | Profit: ${
          p.profit !== null ? formatCurrency(p.profit, settings.currency) : 'N/A'
        }`
    ),
    '',
    '4. CUSTOMER SUMMARY',
    '-------------------',
    `Unique Customers:     ${customers.totalUniqueCustomers}`,
    `Repeat Customers:     ${customers.repeatCustomers} (${customers.repeatRatePct}%)`,
    `One-Time Customers:   ${customers.oneTimeCustomers}`,
    `Avg Customer Spend:   ${formatCurrency(customers.averageCustomerSpending, settings.currency)}`,
    `Avg Purchase Freq:    ${customers.averagePurchaseFrequency} orders`,
    '',
    '5. AUTOMATED BUSINESS INSIGHTS & RECOMMENDATIONS',
    '------------------------------------------------',
    ...insights.flatMap((ins, idx) => [
      `${idx + 1}. [${ins.evidenceMetric}] ${ins.title}`,
      `   Finding: ${ins.finding}`,
      `   Action:  ${ins.recommendation}`,
      '',
    ]),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, 'retail-analytics-summary.txt');
}

export async function exportChartElementAsPNG(container: HTMLElement | null, filename: string): Promise<boolean> {
  if (!container) return false;
  const svg = container.querySelector('svg.recharts-surface') || container.querySelector('svg');
  if (!svg) return false;

  const rect = svg.getBoundingClientRect();
  const width = Math.max(Math.round(rect.width), 800);
  const height = Math.max(Math.round(rect.height), 420);

  const cloned = svg.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(width));
  cloned.setAttribute('height', String(height));

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = (height + 48) * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(false);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#0f172a';
      ctx.font = `600 ${14 * scale}px sans-serif`;
      ctx.fillText(filename.replace(/[-_]/g, ' ').replace(/\.png$/i, ''), 20 * scale, 28 * scale);

      ctx.drawImage(img, 0, 44 * scale, width * scale, height * scale);
      URL.revokeObjectURL(url);

      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          triggerDownload(pngBlob, filename.endsWith('.png') ? filename : `${filename}.png`);
          resolve(true);
        } else {
          resolve(false);
        }
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}

export function exportAnalyticsPDFReport(
  datasetName: string,
  isSample: boolean,
  filters: GlobalFilters,
  settings: AppSettings,
  kpis: KpiSummary,
  categories: CategoryMetric[],
  products: ProductMetric[],
  customers: CustomerSummary,
  insights: BusinessInsightItem[]
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Smart Retail Sales & Customer Analytics Report', 40, 36);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Dataset: ${datasetName}${isSample ? ' (DEMONSTRATION DATA)' : ''}   |   Generated: ${new Date().toLocaleDateString()}`,
    40,
    56
  );
  doc.text(
    `Filter Window: ${filters.dateStart || 'All'} to ${filters.dateEnd || 'All'}   |   Category: ${filters.category}`,
    40,
    70
  );

  // KPI Table
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Executive KPI Summary', 40, 112);

  autoTable(doc, {
    startY: 122,
    head: [['Metric', 'Calculated Value', 'Metric', 'Calculated Value']],
    body: [
      [
        'Total Revenue',
        formatCurrency(kpis.totalRevenue, settings.currency),
        'Total Orders',
        formatNumber(kpis.totalOrders),
      ],
      [
        'Products Sold',
        formatNumber(kpis.totalProductsSold),
        'Unique Customers',
        formatNumber(kpis.totalCustomers),
      ],
      [
        'Average Order Value',
        formatCurrency(kpis.averageOrderValue, settings.currency),
        'Total Profit',
        kpis.totalProfit !== null ? formatCurrency(kpis.totalProfit, settings.currency) : 'N/A (No cost data)',
      ],
      [
        'Profit Margin',
        kpis.profitMarginPct !== null ? formatPercent(kpis.profitMarginPct) : 'N/A',
        'Repeat Customer Rate',
        formatPercent(customers.repeatRatePct),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 6 },
  });

  // Category Breakdown
  const afterKpiY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Category Performance Breakdown', 40, afterKpiY);

  autoTable(doc, {
    startY: afterKpiY + 10,
    head: [['Category', 'Revenue', 'Share %', 'Orders', 'Units', 'Profit', 'Margin %']],
    body: categories.map((c) => [
      c.category,
      formatCurrency(c.revenue, settings.currency),
      `${c.sharePct}%`,
      formatNumber(c.orders),
      formatNumber(c.quantity),
      c.profit !== null ? formatCurrency(c.profit, settings.currency) : 'N/A',
      c.profitMarginPct !== null ? formatPercent(c.profitMarginPct) : 'N/A',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
  });

  // Top 10 Products
  const afterCatY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Top 10 Products by Revenue', 40, afterCatY);

  autoTable(doc, {
    startY: afterCatY + 10,
    head: [['Product', 'Category', 'Units', 'Revenue', 'Profit', 'Margin']],
    body: products.slice(0, 10).map((p) => [
      p.productName,
      p.category,
      formatNumber(p.quantity),
      formatCurrency(p.revenue, settings.currency),
      p.profit !== null ? formatCurrency(p.profit, settings.currency) : 'N/A',
      p.profitMarginPct !== null ? formatPercent(p.profitMarginPct) : 'N/A',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
  });

  // Business Insights page
  doc.addPage();
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('4. Automated Business Insights & Recommendations', 40, 46);

  autoTable(doc, {
    startY: 58,
    head: [['Focus Area', 'Evidence', 'Data Finding & Recommendation']],
    body: insights.map((ins) => [
      ins.title,
      ins.evidenceMetric,
      `${ins.finding}\nRecommendation: ${ins.recommendation}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 135, fontStyle: 'bold' },
      1: { cellWidth: 85 },
      2: { cellWidth: 'auto' },
    },
  });

  const safeName = datasetName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}-analytics-report.pdf`);
}
