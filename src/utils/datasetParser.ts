import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CANONICAL_FIELDS,
  CanonicalField,
  CleaningReport,
  CleanTransaction,
  ColumnMapping,
  DatasetState,
  ExcludedRowNote,
  RawRow,
} from '../types/retail';

const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  orderId: ['order id', 'order_id', 'orderid', 'invoice', 'invoice no', 'invoice_no', 'receipt', 'transaction id', 'trans id', 'bill no'],
  orderDate: ['order date', 'order_date', 'date', 'transaction date', 'purchase date', 'sale date', 'created at', 'invoice date'],
  customerId: ['customer id', 'customer_id', 'cust id', 'cust_id', 'client id', 'buyer id', 'member id', 'account id'],
  customerName: ['customer name', 'customer_name', 'customer', 'client name', 'buyer', 'buyer name', 'full name', 'name'],
  productId: ['product id', 'product_id', 'sku', 'item id', 'item_id', 'item code', 'product code', 'upc', 'barcode'],
  productName: ['product name', 'product_name', 'product', 'item name', 'item', 'description', 'title', 'merchandise'],
  category: ['category', 'product category', 'department', 'dept', 'group', 'type', 'segment', 'sub-category'],
  quantity: ['quantity', 'qty', 'units', 'units sold', 'count', 'amount', 'item qty', 'volume'],
  unitPrice: ['unit price', 'unit_price', 'price', 'selling price', 'sale price', 'rate', 'mrp', 'retail price'],
  unitCost: ['unit cost', 'unit_cost', 'cost', 'cost price', 'wholesale price', 'cogs', 'purchase price', 'buy price'],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function autoDetectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    orderId: null,
    orderDate: null,
    customerId: null,
    customerName: null,
    productId: null,
    productName: null,
    category: null,
    quantity: null,
    unitPrice: null,
    unitCost: null,
  };

  const usedHeaders = new Set<string>();

  // Pass 1: exact alias matches
  for (const field of CANONICAL_FIELDS) {
    const aliases = FIELD_ALIASES[field.key];
    for (const h of headers) {
      if (usedHeaders.has(h)) continue;
      const norm = normalizeHeader(h);
      if (aliases.includes(norm)) {
        mapping[field.key] = h;
        usedHeaders.add(h);
        break;
      }
    }
  }

  // Pass 2: substring matches for any remaining unmapped fields
  for (const field of CANONICAL_FIELDS) {
    if (mapping[field.key]) continue;
    const aliases = FIELD_ALIASES[field.key];
    for (const h of headers) {
      if (usedHeaders.has(h)) continue;
      const norm = normalizeHeader(h);
      if (aliases.some((a) => norm.includes(a) || (a.length >= 4 && a.includes(norm)))) {
        mapping[field.key] = h;
        usedHeaders.add(h);
        break;
      }
    }
  }

  return mapping;
}

export function parseNumberValue(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const str = String(val).trim();
  if (!str) return null;
  // Strip currency symbols, spaces, and thousands separators
  const cleaned = str.replace(/[$€£₹,\s]/g, '');
  if (!cleaned || isNaN(Number(cleaned))) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseDateValue(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;

  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    if (y >= 1990 && y <= 2100) return `${y}-${m}-${d}`;
    return null;
  }

  // Excel numeric serial date
  if (typeof val === 'number' && Number.isFinite(val) && val > 20000 && val < 80000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const str = String(val).trim();
  if (!str) return null;

  // ISO YYYY-MM-DD or YYYY/MM/DD (optionally with time)
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Slash or dash date: MM/DD/YYYY or DD/MM/YYYY
  const slashMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})(?:\s.*)?$/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    let y = Number(slashMatch[3]);
    if (y < 100) y += 2000;

    // Heuristic: if p1 > 12, it must be DD/MM/YYYY; if p2 > 12, it must be MM/DD/YYYY; default MM/DD/YYYY
    let m = p1;
    let d = p2;
    if (p1 > 12 && p2 <= 12) {
      d = p1;
      m = p2;
    }
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Fallback native Date parsing for text dates like "Jan 15, 2025"
  const timestamp = Date.parse(str);
  if (!isNaN(timestamp)) {
    const dt = new Date(timestamp);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    if (y >= 1990 && y <= 2100) return `${y}-${m}-${d}`;
  }

  return null;
}

function isValidCalendarDate(y: number, m: number, d: number): boolean {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isEmptyCell(val: unknown): boolean {
  return val === null || val === undefined || String(val).trim() === '';
}

export interface ProcessOptions {
  excludeExactDuplicates: boolean;
}

export function processRawDataset(
  rawRows: RawRow[],
  rawHeaders: string[],
  mapping: ColumnMapping,
  options: ProcessOptions
): { transactions: CleanTransaction[]; cleaningReport: CleaningReport } {
  const missingValuesByField: Record<CanonicalField, number> = {
    orderId: 0,
    orderDate: 0,
    customerId: 0,
    customerName: 0,
    productId: 0,
    productName: 0,
    category: 0,
    quantity: 0,
    unitPrice: 0,
    unitCost: 0,
  };

  let invalidDatesCount = 0;
  let invalidNumbersCount = 0;
  let duplicateRowsDetected = 0;
  let duplicateRowsRemoved = 0;
  const excludedRows: ExcludedRowNote[] = [];
  const transactions: CleanTransaction[] = [];
  const seenSignatures = new Set<string>();

  const requiredFields: CanonicalField[] = ['orderId', 'orderDate', 'productName', 'quantity', 'unitPrice'];
  const unmappedRequired = requiredFields.filter((f) => !mapping[f]);

  if (rawRows.length === 0) {
    return {
      transactions: [],
      cleaningReport: {
        totalRawRows: 0,
        totalColumns: rawHeaders.length,
        validAnalyzedRows: 0,
        excludedRows: [],
        duplicateRowsDetected: 0,
        duplicateRowsRemoved: 0,
        missingValuesByField,
        invalidDatesCount: 0,
        invalidNumbersCount: 0,
        hasCostData: false,
        costAvailableRows: 0,
        costCoveragePct: 0,
        validationStatus: 'invalid',
        validationMessages: ['The uploaded file contains 0 data rows.'],
        cleaningSteps: ['No records were processed because the dataset is empty.'],
      },
    };
  }

  if (unmappedRequired.length > 0) {
    const labels = unmappedRequired.map(
      (k) => CANONICAL_FIELDS.find((f) => f.key === k)?.label || k
    );
    return {
      transactions: [],
      cleaningReport: {
        totalRawRows: rawRows.length,
        totalColumns: rawHeaders.length,
        validAnalyzedRows: 0,
        excludedRows: [],
        duplicateRowsDetected: 0,
        duplicateRowsRemoved: 0,
        missingValuesByField,
        invalidDatesCount: 0,
        invalidNumbersCount: 0,
        hasCostData: false,
        costAvailableRows: 0,
        costCoveragePct: 0,
        validationStatus: 'invalid',
        validationMessages: [
          `Required column mappings missing: ${labels.join(', ')}. Please map these columns below to run analytics.`,
        ],
        cleaningSteps: ['Original dataset preserved untouched. Waiting for required column mapping.'],
      },
    };
  }

  rawRows.forEach((row, idx) => {
    const rowNum = idx + 1;

    // Track missing values across mapped fields
    for (const field of CANONICAL_FIELDS) {
      const col = mapping[field.key];
      if (col && isEmptyCell(row[col])) {
        missingValuesByField[field.key]++;
      }
    }

    const rawOrderId = mapping.orderId ? String(row[mapping.orderId] ?? '').trim() : '';
    const rawOrderDate = mapping.orderDate ? row[mapping.orderDate] : null;
    const rawProductName = mapping.productName ? String(row[mapping.productName] ?? '').trim() : '';
    const rawQty = mapping.quantity ? row[mapping.quantity] : null;
    const rawPrice = mapping.unitPrice ? row[mapping.unitPrice] : null;

    if (!rawOrderId || !rawProductName) {
      excludedRows.push({
        rowIndex: rowNum,
        reason: !rawOrderId ? 'Missing Order ID' : 'Missing Product Name',
      });
      return;
    }

    const parsedDate = parseDateValue(rawOrderDate);
    if (!parsedDate) {
      invalidDatesCount++;
      excludedRows.push({
        rowIndex: rowNum,
        reason: `Unparseable or missing Order Date ("${String(rawOrderDate ?? '')}")`,
      });
      return;
    }

    const qty = parseNumberValue(rawQty);
    const price = parseNumberValue(rawPrice);
    if (qty === null || qty <= 0 || price === null || price < 0) {
      invalidNumbersCount++;
      excludedRows.push({
        rowIndex: rowNum,
        reason: 'Invalid or non-positive Quantity / Unit Price',
      });
      return;
    }

    const rawCost = mapping.unitCost ? row[mapping.unitCost] : null;
    let unitCost: number | null = null;
    if (mapping.unitCost && !isEmptyCell(rawCost)) {
      const parsedCost = parseNumberValue(rawCost);
      if (parsedCost !== null && parsedCost >= 0) {
        unitCost = parsedCost;
      } else {
        invalidNumbersCount++;
      }
    }

    const rawCustomerId = mapping.customerId ? String(row[mapping.customerId] ?? '').trim() : '';
    const rawCustomerName = mapping.customerName ? String(row[mapping.customerName] ?? '').trim() : '';
    const customerId = rawCustomerId || (rawCustomerName ? `NAME:${rawCustomerName.toLowerCase()}` : 'UNSPECIFIED');
    const customerName = rawCustomerName || (rawCustomerId ? `Customer ${rawCustomerId}` : 'Walk-in Customer');

    const rawProductId = mapping.productId ? String(row[mapping.productId] ?? '').trim() : '';
    const productId = rawProductId || `SKU:${rawProductName.toLowerCase().replace(/\s+/g, '-')}`;

    const rawCategory = mapping.category ? String(row[mapping.category] ?? '').trim() : '';
    const category = rawCategory || 'Uncategorized';

    // Exact line-item duplicate check
    const sig = `${rawOrderId}|${parsedDate}|${customerId}|${rawProductName}|${qty}|${price}`;
    if (seenSignatures.has(sig)) {
      duplicateRowsDetected++;
      if (options.excludeExactDuplicates) {
        duplicateRowsRemoved++;
        excludedRows.push({
          rowIndex: rowNum,
          reason: 'Exact duplicate transaction line item (excluded by setting)',
        });
        return;
      }
    } else {
      seenSignatures.add(sig);
    }

    const revenue = round2(qty * price);
    const cost = unitCost !== null ? round2(qty * unitCost) : null;
    const profit = cost !== null ? round2(revenue - cost) : null;
    const profitMarginPct = profit !== null && revenue > 0 ? round2((profit / revenue) * 100) : null;

    transactions.push({
      rowIndex: rowNum,
      orderId: rawOrderId,
      orderDate: parsedDate,
      customerId,
      customerName,
      productId,
      productName: rawProductName,
      category,
      quantity: qty,
      unitPrice: round2(price),
      unitCost: unitCost !== null ? round2(unitCost) : null,
      revenue,
      cost,
      profit,
      profitMarginPct,
    });
  });

  const costAvailableRows = transactions.filter((t) => t.unitCost !== null).length;
  const costCoveragePct = transactions.length > 0 ? round2((costAvailableRows / transactions.length) * 100) : 0;
  const hasCostData = costAvailableRows > 0;

  const cleaningSteps: string[] = [
    `Original ${rawRows.length} uploaded rows are kept unmodified in memory for inspection and re-mapping.`,
    `Standardized valid dates into ISO YYYY-MM-DD format and stripped currency formatting from numeric columns.`,
  ];

  if (missingValuesByField.category > 0 || !mapping.category) {
    cleaningSteps.push(`Records without a Category value were labeled "Uncategorized" instead of being dropped.`);
  }
  if (!mapping.customerId && !mapping.customerName) {
    cleaningSteps.push(`No Customer column was mapped; orders are grouped under "Walk-in Customer".`);
  } else if (missingValuesByField.customerName > 0 || missingValuesByField.customerId > 0) {
    cleaningSteps.push(`Missing Customer ID or Name cells were filled with fallback identifiers without deleting rows.`);
  }
  if (!mapping.unitCost) {
    cleaningSteps.push(`No Unit Cost column was mapped. Profit and margin metrics remain N/A—no cost figures were invented.`);
  } else if (costCoveragePct < 100 && costCoveragePct > 0) {
    cleaningSteps.push(
      `Unit Cost is present on ${costAvailableRows} of ${transactions.length} valid rows (${costCoveragePct}%). Profit is calculated strictly on rows with known cost.`
    );
  }
  if (duplicateRowsDetected > 0) {
    cleaningSteps.push(
      options.excludeExactDuplicates
        ? `Detected ${duplicateRowsDetected} exact duplicate line items and excluded ${duplicateRowsRemoved} from calculations (toggleable in Settings).`
        : `Detected ${duplicateRowsDetected} exact duplicate line items and retained all rows in calculations (toggleable in Settings).`
    );
  }
  if (excludedRows.length > 0) {
    cleaningSteps.push(
      `Excluded ${excludedRows.length} row(s) from numerical aggregations due to missing required identifiers, unparseable dates, or invalid quantity/price.`
    );
  }

  const validationMessages: string[] = [];
  let validationStatus: CleaningReport['validationStatus'] = 'valid';

  if (transactions.length === 0) {
    validationStatus = 'invalid';
    validationMessages.push('No valid transactions could be parsed with the current column mapping.');
  } else {
    if (excludedRows.length > 0 || invalidDatesCount > 0 || invalidNumbersCount > 0 || !hasCostData) {
      validationStatus = 'warnings';
    }
    if (excludedRows.length > 0) {
      validationMessages.push(`${excludedRows.length} row(s) could not be included in calculations (see exclusion log).`);
    }
    if (!hasCostData) {
      validationMessages.push('Unit Cost is missing—profit analysis will explain unavailable margin data rather than estimating costs.');
    }
    if (duplicateRowsDetected > 0) {
      validationMessages.push(`${duplicateRowsDetected} exact duplicate line item(s) detected.`);
    }
    if (validationMessages.length === 0) {
      validationMessages.push(`All ${transactions.length} records validated cleanly with complete revenue and cost fields.`);
    }
  }

  return {
    transactions,
    cleaningReport: {
      totalRawRows: rawRows.length,
      totalColumns: rawHeaders.length,
      validAnalyzedRows: transactions.length,
      excludedRows,
      duplicateRowsDetected,
      duplicateRowsRemoved,
      missingValuesByField,
      invalidDatesCount,
      invalidNumbersCount,
      hasCostData,
      costAvailableRows,
      costCoveragePct,
      validationStatus,
      validationMessages,
      cleaningSteps,
    },
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export async function parseUploadedFile(file: File): Promise<{ headers: string[]; rows: RawRow[] }> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    return new Promise((resolve, reject) => {
      Papa.parse<RawRow>(file, {
        header: true,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          if (results.errors.length > 0 && results.data.length === 0) {
            reject(new Error(`CSV parsing failed: ${results.errors[0].message}`));
            return;
          }
          const headers = (results.meta.fields || []).filter((h) => h && h.trim() !== '');
          if (headers.length === 0) {
            reject(new Error('No column headers were found in the uploaded CSV file.'));
            return;
          }
          resolve({ headers, rows: results.data });
        },
        error: (err) => {
          reject(new Error(`Unable to read CSV file: ${err.message}`));
        },
      });
    });
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('The Excel workbook does not contain any worksheets.');
    }
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<RawRow>(worksheet, { defval: '' });
    if (rows.length === 0) {
      throw new Error('The first worksheet in the Excel file is empty.');
    }
    const headerSet = new Set<string>();
    rows.slice(0, 20).forEach((r) => {
      Object.keys(r).forEach((k) => {
        if (k && !k.startsWith('__EMPTY')) headerSet.add(k);
      });
    });
    const headers = Array.from(headerSet);
    if (headers.length === 0) {
      throw new Error('No valid column headers were found in the Excel worksheet.');
    }
    return { headers, rows };
  }

  throw new Error('Unsupported file format. Please upload a .csv or .xlsx / .xls retail sales file.');
}

export function buildDatasetState(
  id: string,
  name: string,
  fileName: string,
  isSample: boolean,
  rawHeaders: string[],
  rawRows: RawRow[],
  mapping: ColumnMapping,
  options: ProcessOptions
): DatasetState {
  const { transactions, cleaningReport } = processRawDataset(rawRows, rawHeaders, mapping, options);
  return {
    id,
    name,
    fileName,
    isSample,
    uploadedAt: new Date().toISOString(),
    rawHeaders,
    rawRows,
    mapping,
    transactions,
    cleaningReport,
  };
}
