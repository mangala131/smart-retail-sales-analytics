export type CanonicalField =
  | 'orderId'
  | 'orderDate'
  | 'customerId'
  | 'customerName'
  | 'productId'
  | 'productName'
  | 'category'
  | 'quantity'
  | 'unitPrice'
  | 'unitCost';

export interface FieldDefinition {
  key: CanonicalField;
  label: string;
  required: boolean;
  description: string;
}

export const CANONICAL_FIELDS: FieldDefinition[] = [
  {
    key: 'orderId',
    label: 'Order ID',
    required: true,
    description: 'Unique identifier for each order or invoice',
  },
  {
    key: 'orderDate',
    label: 'Order Date',
    required: true,
    description: 'Transaction date (YYYY-MM-DD, MM/DD/YYYY, etc.)',
  },
  {
    key: 'customerId',
    label: 'Customer ID',
    required: false,
    description: 'Unique customer code or account identifier',
  },
  {
    key: 'customerName',
    label: 'Customer Name',
    required: false,
    description: 'Customer name (optional if Customer ID is present)',
  },
  {
    key: 'productId',
    label: 'Product ID',
    required: false,
    description: 'SKU or product code',
  },
  {
    key: 'productName',
    label: 'Product Name',
    required: true,
    description: 'Name or title of the retail item sold',
  },
  {
    key: 'category',
    label: 'Category',
    required: false,
    description: 'Product department or category',
  },
  {
    key: 'quantity',
    label: 'Quantity',
    required: true,
    description: 'Number of units purchased in the line item',
  },
  {
    key: 'unitPrice',
    label: 'Unit Price',
    required: true,
    description: 'Selling price per unit',
  },
  {
    key: 'unitCost',
    label: 'Unit Cost',
    required: false,
    description: 'Procurement or wholesale cost per unit (needed for profit)',
  },
];

export type ColumnMapping = Record<CanonicalField, string | null>;

export type RawRow = Record<string, unknown>;

export interface CleanTransaction {
  rowIndex: number;
  orderId: string;
  orderDate: string; // YYYY-MM-DD
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  unitCost: number | null;
  revenue: number;
  cost: number | null;
  profit: number | null;
  profitMarginPct: number | null;
}

export interface ExcludedRowNote {
  rowIndex: number;
  reason: string;
}

export interface CleaningReport {
  totalRawRows: number;
  totalColumns: number;
  validAnalyzedRows: number;
  excludedRows: ExcludedRowNote[];
  duplicateRowsDetected: number;
  duplicateRowsRemoved: number;
  missingValuesByField: Record<CanonicalField, number>;
  invalidDatesCount: number;
  invalidNumbersCount: number;
  hasCostData: boolean;
  costAvailableRows: number;
  costCoveragePct: number;
  validationStatus: 'valid' | 'warnings' | 'invalid';
  validationMessages: string[];
  cleaningSteps: string[];
}

export interface DatasetState {
  id: string;
  name: string;
  fileName: string;
  isSample: boolean;
  uploadedAt: string;
  rawHeaders: string[];
  rawRows: RawRow[];
  mapping: ColumnMapping;
  transactions: CleanTransaction[];
  cleaningReport: CleaningReport;
}

export type SalesGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface GlobalFilters {
  dateStart: string;
  dateEnd: string;
  category: string;
  product: string;
  customer: string;
  salesPeriod: SalesGranularity;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';

export interface AppSettings {
  currency: CurrencyCode;
  dateFormat: 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY';
  excludeExactDuplicates: boolean;
  lowMarginThresholdPct: number;
  maskCustomerNames: boolean;
}

export type NavSection =
  | 'overview'
  | 'sales'
  | 'products'
  | 'customers'
  | 'profit'
  | 'insights'
  | 'upload'
  | 'reports'
  | 'settings';
