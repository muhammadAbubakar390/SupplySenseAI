/**
 * Sales CSV / Excel File Validation, Column Checking, Preview & Duplicate Detection.
 */

import * as XLSX from 'xlsx';

export const ALLOWED_EXTENSIONS = ['.csv', '.xlsx', '.xls'];

export const REQUIRED_COLUMN_ALIASES = {
  date: ['date', 'sale_date', 'transaction_date', 'order_date'],
  sku: ['sku', 'product_sku', 'item_sku', 'product_code'],
  quantity: ['quantity', 'qty', 'units', 'units_sold'],
  unit_price: ['unit_price', 'price', 'selling_price', 'rate'],
};

export const OPTIONAL_COLUMN_ALIASES = {
  order_ref: ['order_ref', 'order_id', 'invoice_no', 'reference'],
  product_name: ['product_name', 'product', 'item_name', 'name'],
};

export function validateFileFormat(fileName, fileSize = 1) {
  if (!fileName || typeof fileName !== 'string') {
    return { valid: false, error: 'No file selected.' };
  }
  const lower = fileName.trim().toLowerCase();
  const ext = lower.includes('.') ? `.${lower.split('.').pop()}` : '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file format "${ext || 'unknown'}". Please upload a .csv, .xlsx, or .xls file.`,
    };
  }
  if (fileSize === 0) {
    return { valid: false, error: 'The uploaded file is empty (0 bytes).' };
  }
  return { valid: true, extension: ext, error: null };
}

export function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

export function validateRequiredColumns(rawHeaders) {
  const normalizedMap = {};
  rawHeaders.forEach((orig) => {
    const norm = normalizeHeader(orig);
    if (norm) normalizedMap[norm] = orig;
  });

  const resolvedColumns = {};
  const missingColumns = [];

  for (const [canonical, aliases] of Object.entries(REQUIRED_COLUMN_ALIASES)) {
    const match = aliases.find((a) => normalizedMap[a]);
    if (match) {
      resolvedColumns[canonical] = normalizedMap[match];
    } else {
      missingColumns.push(canonical);
    }
  }

  for (const [canonical, aliases] of Object.entries(OPTIONAL_COLUMN_ALIASES)) {
    const match = aliases.find((a) => normalizedMap[a]);
    if (match) {
      resolvedColumns[canonical] = normalizedMap[match];
    }
  }

  return {
    valid: missingColumns.length === 0,
    missingColumns,
    resolvedColumns,
    foundHeaders: rawHeaders,
  };
}

export function parseCsvText(csvText) {
  const wb = XLSX.read(csvText, { type: 'string', raw: true });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
  return matrixToObjects(matrix);
}

export function parseSpreadsheetBuffer(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('Spreadsheet contains no readable worksheets.');
  const sheet = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  return matrixToObjects(matrix);
}

function matrixToObjects(matrix) {
  const nonEmptyRows = matrix.filter((r) => Array.isArray(r) && r.some((cell) => String(cell).trim() !== ''));
  if (nonEmptyRows.length === 0) {
    throw new Error('File contains no header row or data rows.');
  }
  const headers = nonEmptyRows[0].map((h) => String(h).trim());
  const rows = nonEmptyRows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] !== undefined ? r[idx] : '';
    });
    return obj;
  });
  return { headers, rows };
}

function normalizeDateString(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 20000 && val < 90000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(val || '').trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

export function makeSalesFingerprint(saleDate, sku, quantity, unitPrice, orderRef) {
  return `${saleDate}|${sku.toUpperCase()}|${quantity}|${Number(unitPrice).toFixed(2)}|${String(orderRef || '').trim().toUpperCase()}`;
}

export function buildSalesPreview(rawRows, resolvedColumns, existingSalesRecords = [], knownProducts = []) {
  const existingFingerprints = new Set(existingSalesRecords.map((r) => r.fingerprint));
  const seenInFile = new Set();
  const productBySku = Object.fromEntries(knownProducts.map((p) => [p.sku.toUpperCase(), p]));

  const previewRows = rawRows.map((raw, index) => {
    const rowNumber = index + 2;
    const issues = [];

    const rawDate = raw[resolvedColumns.date];
    const saleDate = normalizeDateString(rawDate);
    if (!saleDate) {
      issues.push(`Invalid or missing date ("${rawDate || ''}")`);
    }

    const sku = String(raw[resolvedColumns.sku] || '').trim().toUpperCase();
    if (!sku) {
      issues.push('Missing product SKU');
    }

    const qtyNum = Number(raw[resolvedColumns.quantity]);
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
      issues.push(`Quantity must be a positive integer (got "${raw[resolvedColumns.quantity]}")`);
    }

    const priceNum = Number(raw[resolvedColumns.unit_price]);
    if (!Number.isFinite(priceNum) || priceNum < 0 || String(raw[resolvedColumns.unit_price]).trim() === '') {
      issues.push(`Unit price must be a valid non-negative number (got "${raw[resolvedColumns.unit_price]}")`);
    }

    const orderRef = resolvedColumns.order_ref
      ? String(raw[resolvedColumns.order_ref] || '').trim()
      : '';

    const matchedProduct = sku ? productBySku[sku] : null;
    const productName = resolvedColumns.product_name && String(raw[resolvedColumns.product_name] || '').trim()
      ? String(raw[resolvedColumns.product_name]).trim()
      : matchedProduct
        ? matchedProduct.name
        : sku || 'Unknown SKU';

    const fingerprint =
      issues.length === 0 ? makeSalesFingerprint(saleDate, sku, qtyNum, priceNum, orderRef) : `INVALID_${rowNumber}`;

    let status = 'valid';
    if (issues.length > 0) {
      status = 'invalid';
    } else if (existingFingerprints.has(fingerprint)) {
      status = 'duplicate_db';
      issues.push('Matches an existing imported sales record');
    } else if (seenInFile.has(fingerprint)) {
      status = 'duplicate_file';
      issues.push('Duplicate row inside uploaded file');
    } else {
      seenInFile.add(fingerprint);
    }

    return {
      rowNumber,
      saleDate: saleDate || String(rawDate || ''),
      sku,
      productName,
      quantity: Number.isFinite(qtyNum) ? qtyNum : null,
      unitPrice: Number.isFinite(priceNum) ? priceNum : null,
      totalAmount: issues.length === 0 ? Math.round(qtyNum * priceNum * 100) / 100 : null,
      orderRef,
      fingerprint,
      status,
      issues,
    };
  });

  const summary = {
    totalRows: previewRows.length,
    validRows: previewRows.filter((r) => r.status === 'valid').length,
    duplicateDbRows: previewRows.filter((r) => r.status === 'duplicate_db').length,
    duplicateFileRows: previewRows.filter((r) => r.status === 'duplicate_file').length,
    invalidRows: previewRows.filter((r) => r.status === 'invalid').length,
  };

  return { previewRows, summary };
}

export function generateSampleSalesCsv() {
  const rows = [
    ['date', 'sku', 'product_name', 'quantity', 'unit_price', 'order_ref'],
    ['2026-11-30', 'EL-2048', 'Wireless Headphones', 15, 8500, 'INV-9011'],
    ['2026-11-30', 'EL-2031', 'Smart Watch Pro', 12, 12500, 'INV-9012'],
    ['2026-12-01', 'AC-1082', 'USB-C Hub', 28, 3200, 'INV-9013'],
  ];
  return rows.map((r) => r.join(',')).join('\n');
}

export function downloadSampleExcelFile() {
  const data = [
    { date: '2026-12-01', sku: 'EL-1028', product_name: 'Bluetooth Speaker', quantity: 18, unit_price: 6400, order_ref: 'INV-9020' },
    { date: '2026-12-01', sku: 'OT-3015', product_name: 'Mechanical Keyboard', quantity: 9, unit_price: 9800, order_ref: 'INV-9021' },
    { date: '2026-12-02', sku: 'AC-1140', product_name: '65W GaN Fast Charger', quantity: 24, unit_price: 4100, order_ref: 'INV-9022' },
  ];
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SalesData');
  XLSX.writeFile(wb, 'supplysense_sales_template.xlsx');
}
