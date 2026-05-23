import i18n from '@/i18n';
import { registerCjkFont, isCjkLanguage, CJK_FONT_NAME } from './pdfFontLoader';
import { translateCategory } from './categoryTranslation';
import { CURRENCY_SYMBOLS } from './currencies';

type Receipt = {
  memberName?: string;
  merchant?: string;
  merchantName?: string;
  category?: string;
  amount?: number;
  totalAmount?: number;
  currency?: string;
  date?: string;
  purchaseDate?: string;
  status?: string;
  receiptStatus?: string;
  paymentMethod?: string;
  totalTax?: number;
  taxRate?: number;
  registrationNumber?: string;
  imagePaths?: string[];
  businessPurpose?: string;
  attendees?: string;
};

type ExportOpts = {
  orgName?: string;
  isPersonal?: boolean;
  taxId?: string;
  userName?: string;
  userEmail?: string;
};

// ── Currency normalization ──────────────────────────────────────────────────

const JPY_ALIASES = new Set(['JPY', 'jpy', '¥', '円']);

function normalizeCurrency(code: string): string {
  return JPY_ALIASES.has(code.trim()) ? 'JPY' : code.trim().toUpperCase();
}

function getCurrencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code.toUpperCase()] ?? code;
}

function formatCurrency(amount: number, currency: string): string {
  const lang = i18n.language;
  const locale = lang === 'ja' ? 'ja-JP' : lang === 'zh' ? 'zh-CN' : 'en-US';
  const formatted = amount.toLocaleString(locale, {
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  });
  return `${getCurrencySymbol(currency)}${formatted}`;
}

const t = (key: string, opts?: Record<string, any>) => i18n.t(key, opts) as string;

function dataContainsNonLatin(receipts: Receipt[]): boolean {
  return receipts.some(r => {
    const text = (r.merchant ?? r.merchantName ?? '') + (r.category ?? '') + getCurrencySymbol(r.currency || 'JPY');
    return /[^\x00-\x7F]/.test(text);
  });
}

async function setupPdfFont(doc: any, receipts?: Receipt[]): Promise<string> {
  if (isCjkLanguage(i18n.language) || (receipts && dataContainsNonLatin(receipts))) {
    await registerCjkFont(doc);
    doc.setFont(CJK_FONT_NAME, 'normal');
    return CJK_FONT_NAME;
  }
  return 'helvetica';
}

function setBold(doc: any, fontName: string) {
  doc.setFont(fontName, fontName === CJK_FONT_NAME ? 'normal' : 'bold');
}

function setNormal(doc: any, fontName: string) {
  doc.setFont(fontName, 'normal');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getDate(r: Receipt): string {
  return r.date || (r.purchaseDate ? new Date(r.purchaseDate).toLocaleDateString(i18n.language) : '');
}

function getAmount(r: Receipt): number {
  return r.amount ?? r.totalAmount ?? 0;
}

function getStatus(r: Receipt): string {
  return r.status ?? r.receiptStatus ?? 'approved';
}

function getMerchant(r: Receipt): string {
  return r.merchant ?? r.merchantName ?? '';
}

function getDateRange(receipts: Receipt[]): string {
  const dates = receipts.map(r => r.purchaseDate || r.date).filter(Boolean).map(d => new Date(d!));
  if (dates.length === 0) return '';
  dates.sort((a, b) => a.getTime() - b.getTime());
  const fmt = (d: Date) => d.toLocaleDateString(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' });
  return `${fmt(dates[0])} \u2014 ${fmt(dates[dates.length - 1])}`;
}

function getPrimaryCurrency(receipts: Receipt[]): string {
  const counts = new Map<string, number>();
  receipts.forEach(r => { const c = r.currency || 'JPY'; counts.set(c, (counts.get(c) ?? 0) + 1); });
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'JPY';
}

// ── Tax rate inference (JP compliance) ──────────────────────────────────────

const REDUCED_RATE_CATEGORIES = new Set(['Groceries', 'Convenience', 'Dining']);

function inferTaxRate(r: Receipt): number {
  if (r.taxRate != null) return r.taxRate;
  const amount = getAmount(r);
  const tax = r.totalTax ?? 0;
  if (amount > 0 && tax > 0) {
    const ratio = tax / (amount - tax);
    return Math.abs(ratio - 0.08) < Math.abs(ratio - 0.10) ? 0.08 : 0.10;
  }
  return REDUCED_RATE_CATEGORIES.has(r.category ?? '') ? 0.08 : 0.10;
}

// ── IRS Schedule C Category Mapping (US compliance) ─────────────────────────

type IrsCategoryInfo = { irsCategory: string; scheduleCLine: string; deductibilityNote?: string };

const IRS_CATEGORY_MAP: Record<string, IrsCategoryInfo> = {
  'Dining':        { irsCategory: 'Meals',                  scheduleCLine: '24b', deductibilityNote: '50% deductible' },
  'Transport':     { irsCategory: 'Car and truck expenses',  scheduleCLine: '9' },
  'Convenience':   { irsCategory: 'Supplies',                scheduleCLine: '22' },
  'Electronics':   { irsCategory: 'Office expenses',         scheduleCLine: '18' },
  'Shopping':      { irsCategory: 'Supplies',                scheduleCLine: '22' },
  'Health':        { irsCategory: 'Other expenses',          scheduleCLine: '27a' },
  'Healthcare':    { irsCategory: 'Other expenses',          scheduleCLine: '27a' },
  'Groceries':     { irsCategory: 'Supplies',                scheduleCLine: '22' },
  'Entertainment': { irsCategory: 'Entertainment',           scheduleCLine: '24a', deductibilityNote: 'Limited deductibility' },
  'Travel':        { irsCategory: 'Travel',                  scheduleCLine: '24a' },
  'Utilities':     { irsCategory: 'Utilities',               scheduleCLine: '25' },
  'Other':         { irsCategory: 'Other expenses',          scheduleCLine: '27a' },
};

function getIrsCategory(appCategory: string): IrsCategoryInfo {
  return IRS_CATEGORY_MAP[appCategory] ?? { irsCategory: 'Other expenses', scheduleCLine: '27a' };
}

function hasReceiptImage(r: Receipt): boolean {
  return Array.isArray(r.imagePaths) && r.imagePaths.length > 0;
}

// ── CSV Export ──────────────────────────────────────────────────────────────

function sanitizeCsvCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `\t${value}`;
  }
  return value;
}

export function exportCsv(receipts: Receipt[]) {
  const headers = ['Member', 'Merchant', 'Category', 'Amount', 'Currency', 'Date', 'Status'];
  const rows = receipts.map(r => [
    sanitizeCsvCell(r.memberName ?? ''),
    sanitizeCsvCell(getMerchant(r).replace(/,/g, ' ')),
    sanitizeCsvCell(translateCategory(r.category ?? '')),
    getAmount(r),
    sanitizeCsvCell(r.currency ?? ''),
    sanitizeCsvCell(getDate(r)),
    sanitizeCsvCell(getStatus(r)),
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `receipts-export-${new Date().toISOString().slice(0, 10)}.csv`);
}

// ── Excel Export ────────────────────────────────────────────────────────────

export async function exportExcel(receipts: Receipt[]) {
  const XLSX = await import('xlsx-js-style');

  const headers = ['Member', 'Merchant', 'Category', 'Amount', 'Currency', 'Date', 'Status'];
  const data = receipts.map(r => [
    r.memberName ?? '',
    getMerchant(r),
    translateCategory(r.category ?? ''),
    getAmount(r),
    r.currency ?? '',
    getDate(r),
    getStatus(r),
  ]);

  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);

  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '7B5EA7' } },
    alignment: { horizontal: 'center' as const },
  };
  headers.forEach((_, i) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: i })];
    if (cell) cell.s = headerStyle;
  });

  ws['!cols'] = headers.map((h, i) => {
    const maxLen = Math.max(h.length, ...data.map(row => String(row[i]).length));
    return { wch: maxLen + 4 };
  });

  data.forEach((_, rowIdx) => {
    const cell = ws[XLSX.utils.encode_cell({ r: rowIdx + 1, c: 3 })];
    if (cell) {
      cell.t = 'n';
      cell.z = '#,##0';
    }
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Receipts');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  triggerDownload(blob, `receipts-export-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// ── PDF Expense Report ──────────────────────────────────────────────────────

export async function exportPdfReport(receipts: Receipt[], opts: ExportOpts = {}) {
  const { default: jsPDF } = await import('jspdf');
  const { applyPlugin } = await import('jspdf-autotable');
  applyPlugin(jsPDF);

  const doc = new jsPDF();
  const fontName = await setupPdfFont(doc, receipts);
  const isCjk = fontName === CJK_FONT_NAME;
  const orgName = opts.orgName || 'Organization';
  const isPersonal = opts.isPersonal ?? false;
  const title = isPersonal ? t('pdfExport.personalExpenseReport') : t('pdfExport.expenseReport');
  const primaryCurrency = getPrimaryCurrency(receipts);
  const dateRange = getDateRange(receipts);

  // Header
  doc.setFontSize(22);
  doc.setTextColor(123, 94, 167);
  doc.text(title, 14, 22);
  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(orgName, 14, 30);
  doc.setFontSize(9);
  doc.setTextColor(130);
  const genDate = new Date().toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' });
  doc.text(t('pdfExport.generatedOn', { date: genDate }), 14, 36);
  if (dateRange) {
    doc.text(t('pdfExport.reportPeriod', { range: dateRange }), 14, 41);
  }
  // Purple rule
  const ruleY = dateRange ? 44 : 39;
  doc.setDrawColor(123, 94, 167);
  doc.setLineWidth(0.8);
  doc.line(14, ruleY, 196, ruleY);

  // Summary box
  const boxY = ruleY + 4;
  doc.setFillColor(250, 248, 253);
  doc.roundedRect(14, boxY, 182, 22, 2, 2, 'F');

  const totalAmount = receipts.reduce((s, r) => s + getAmount(r), 0);
  const catSet = new Set(receipts.map(r => r.category ?? 'Other'));

  doc.setFontSize(9);
  doc.setTextColor(74, 53, 112);
  // Column 1: Total Receipts
  setBold(doc, fontName);
  doc.text(t('pdfExport.totalReceipts'), 20, boxY + 8);
  setNormal(doc, fontName);
  doc.setFontSize(14);
  doc.text(String(receipts.length), 20, boxY + 16);

  // Column 2: Total Amount
  doc.setFontSize(9);
  setBold(doc, fontName);
  doc.text(t('pdfExport.totalAmount'), 75, boxY + 8);
  setNormal(doc, fontName);
  doc.setFontSize(14);
  doc.text(formatCurrency(totalAmount, primaryCurrency), 75, boxY + 16);

  // Column 3: Categories or Status
  doc.setFontSize(9);
  setBold(doc, fontName);
  if (isPersonal) {
    doc.text(t('pdfExport.categories'), 140, boxY + 8);
    setNormal(doc, fontName);
    doc.setFontSize(14);
    doc.text(String(catSet.size), 140, boxY + 16);
  } else {
    doc.text(t('pdfExport.statusBreakdown'), 130, boxY + 8);
    const approved = receipts.filter(r => getStatus(r) === 'approved').length;
    const pending = receipts.filter(r => getStatus(r) === 'pending').length;
    const rejected = receipts.filter(r => getStatus(r) === 'rejected').length;
    setNormal(doc, fontName);
    doc.setFontSize(10);
    doc.setTextColor(16, 185, 129);
    doc.text(`${approved}`, 130, boxY + 16);
    doc.setTextColor(245, 158, 11);
    doc.text(`${pending}`, 150, boxY + 16);
    doc.setTextColor(239, 68, 68);
    doc.text(`${rejected}`, 170, boxY + 16);
  }

  // Category breakdown table
  const catMap = new Map<string, { count: number; total: number; currency: string }>();
  receipts.forEach(r => {
    const cat = r.category ?? 'Other';
    const cur = r.currency || primaryCurrency;
    const entry = catMap.get(cat) ?? { count: 0, total: 0, currency: cur };
    entry.count++;
    entry.total += getAmount(r);
    catMap.set(cat, entry);
  });

  const catRows = Array.from(catMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([cat, v]) => [translateCategory(cat), String(v.count), formatCurrency(v.total, v.currency)]);

  const catTableY = boxY + 28;
  doc.setFontSize(11);
  doc.setTextColor(74, 53, 112);
  setBold(doc, fontName);
  doc.text(t('pdfExport.categoryBreakdown'), 14, catTableY);
  setNormal(doc, fontName);

  (doc as any).autoTable({
    startY: catTableY + 3,
    head: [[t('pdfExport.category'), t('pdfExport.count'), t('pdfExport.total')]],
    body: catRows,
    theme: 'grid',
    headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
    styles: { fontSize: 9, font: fontName },
    alternateRowStyles: { fillColor: [250, 248, 253] },
    margin: { left: 14, bottom: 25 },
  });

  // Full receipts table
  const tableY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFontSize(11);
  doc.setTextColor(74, 53, 112);
  setBold(doc, fontName);
  doc.text(t('pdfExport.itemizedReceipts'), 14, tableY);
  setNormal(doc, fontName);

  const statusColor: Record<string, [number, number, number]> = {
    approved: [16, 185, 129],
    pending: [245, 158, 11],
    rejected: [239, 68, 68],
  };

  if (isPersonal) {
    (doc as any).autoTable({
      startY: tableY + 3,
      head: [[t('pdfExport.merchant'), t('pdfExport.category'), t('pdfExport.amount'), t('pdfExport.date')]],
      body: receipts.map(r => [
        getMerchant(r),
        translateCategory(r.category ?? ''),
        formatCurrency(getAmount(r), r.currency || primaryCurrency),
        getDate(r),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
      styles: { fontSize: 8, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: { 2: { halign: 'right' } },
    });
  } else {
    (doc as any).autoTable({
      startY: tableY + 3,
      head: [[t('pdfExport.member'), t('pdfExport.merchant'), t('pdfExport.category'), t('pdfExport.amount'), t('pdfExport.date'), t('pdfExport.status')]],
      body: receipts.map(r => [
        r.memberName ?? '',
        getMerchant(r),
        translateCategory(r.category ?? ''),
        formatCurrency(getAmount(r), r.currency || primaryCurrency),
        getDate(r),
        getStatus(r).charAt(0).toUpperCase() + getStatus(r).slice(1),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
      styles: { fontSize: 8, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: { 3: { halign: 'right' } },
      didParseCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 5) {
          const st = data.cell.raw?.toLowerCase();
          if (st && statusColor[st]) {
            data.cell.styles.textColor = statusColor[st];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });
  }

  // Page footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(123, 94, 167);
    doc.setLineWidth(0.3);
    doc.line(14, 284, 196, 284);
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text(`${orgName}  \u2014  ${title}`, 14, 289);
    doc.text(t('pdfExport.page', { current: i, total: pageCount }), 196, 289, { align: 'right' });
  }

  doc.save(`expense-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ── Tax Report PDF ──────────────────────────────────────────────────────────

export async function exportTaxReport(receipts: Receipt[], opts: ExportOpts = {}) {
  const { default: jsPDF } = await import('jspdf');
  const { applyPlugin } = await import('jspdf-autotable');
  applyPlugin(jsPDF);

  // Step 1: Normalize currencies before any processing
  const normalizedReceipts = receipts.map(r => ({
    ...r,
    currency: normalizeCurrency(r.currency || 'JPY'),
  }));

  const doc = new jsPDF();
  const fontName = await setupPdfFont(doc, normalizedReceipts);
  const isCjk = fontName === CJK_FONT_NAME;
  const orgName = opts.orgName || 'Organization';
  const title = t('pdfExport.taxSummaryReport');
  const refNum = `TAX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const dateRange = getDateRange(normalizedReceipts);
  const primaryCurrency = getPrimaryCurrency(normalizedReceipts);

  // Determine compliance mode
  const isJpCompliance = i18n.language === 'ja' || primaryCurrency === 'JPY';
  const isUsCompliance = !isJpCompliance && primaryCurrency === 'USD';

  // ── Header ────────────────────────────────────────────────────────────────
  doc.setFontSize(22);
  doc.setTextColor(123, 94, 167);
  doc.text(title, 14, 22);

  // ReceiptSync badge (top-right)
  const badgeText = 'ReceiptSync';
  doc.setFontSize(8);
  const badgeWidth = doc.getTextWidth(badgeText) + 8;
  const badgeX = 196 - badgeWidth;
  doc.setDrawColor(123, 94, 167);
  doc.setLineWidth(0.5);
  doc.roundedRect(badgeX, 16, badgeWidth, 8, 3, 3, 'S');
  doc.setTextColor(123, 94, 167);
  doc.text(badgeText, badgeX + 4, 21.5);

  // Business entity info (JP compliance)
  let headerY = 30;
  doc.setFontSize(9);
  doc.setTextColor(130);

  if (isJpCompliance) {
    // Business/personal entity info
    setBold(doc, fontName);
    doc.setTextColor(74, 53, 112);
    doc.text(t('pdfExport.businessEntity'), 14, headerY);
    setNormal(doc, fontName);
    headerY += 5;
    doc.setTextColor(130);

    if (opts.isPersonal) {
      if (opts.userName) doc.text(`${opts.userName}`, 14, headerY);
      if (opts.userEmail) { headerY += 4; doc.text(opts.userEmail, 14, headerY); }
    } else {
      doc.text(`${t('pdfExport.businessName')}: ${orgName}`, 14, headerY);
      if (opts.taxId) { headerY += 4; doc.text(`${t('pdfExport.taxIdLabel')}: ${opts.taxId}`, 14, headerY); }
    }
    headerY += 5;

    // Taxable period
    if (dateRange) {
      doc.text(`${t('pdfExport.taxablePeriod')}: ${dateRange}`, 14, headerY);
      headerY += 5;
    }
  } else if (isUsCompliance) {
    // US business entity info
    setBold(doc, fontName);
    doc.setTextColor(74, 53, 112);
    doc.text(t('pdfExport.businessEntity'), 14, headerY);
    setNormal(doc, fontName);
    headerY += 5;
    doc.setTextColor(130);

    if (opts.isPersonal) {
      if (opts.userName) doc.text(`${opts.userName}`, 14, headerY);
      if (opts.userEmail) { headerY += 4; doc.text(opts.userEmail, 14, headerY); }
    } else {
      doc.text(`${t('pdfExport.businessName')}: ${orgName}`, 14, headerY);
      if (opts.taxId) { headerY += 4; doc.text(`${t('pdfExport.einLabel')}: ${opts.taxId}`, 14, headerY); }
    }
    headerY += 5;

    // Tax year
    const receiptDates = normalizedReceipts.map(r => r.purchaseDate || r.date).filter(Boolean).map(d => new Date(d!));
    const taxYear = receiptDates.length > 0 ? String(receiptDates.sort((a, b) => b.getTime() - a.getTime())[0].getFullYear()) : String(new Date().getFullYear());
    doc.text(`${t('pdfExport.taxYear')}: ${taxYear}`, 14, headerY);
    headerY += 5;

    if (dateRange) {
      doc.text(t('pdfExport.reportPeriod', { range: dateRange }), 14, headerY);
      headerY += 5;
    }

    // IRS disclaimer
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text(t('pdfExport.irsDisclaimer'), 14, headerY, { maxWidth: 182 });
    headerY += 5;
    doc.setFontSize(9);
  } else {
    if (dateRange) {
      doc.text(t('pdfExport.reportPeriod', { range: dateRange }), 14, headerY);
      headerY += 5;
    }
  }

  const ruleY = headerY;
  doc.setDrawColor(123, 94, 167);
  doc.setLineWidth(0.8);
  doc.line(14, ruleY, 196, ruleY);

  // ── Annual Summary box ────────────────────────────────────────────────────

  const totalAmount = normalizedReceipts.reduce((s, r) => s + getAmount(r), 0);
  const totalTax = normalizedReceipts.reduce((s, r) => s + (r.totalTax ?? 0), 0);
  const withTaxCount = normalizedReceipts.filter(r => r.totalTax != null && r.totalTax > 0).length;

  const boxY = ruleY + 4;

  if (isJpCompliance) {
    // JP compliance: tax rate breakdown instead of avg rate
    const standard = { count: 0, preTax: 0, tax: 0 };
    const reduced = { count: 0, preTax: 0, tax: 0 };
    normalizedReceipts.forEach(r => {
      const rate = inferTaxRate(r);
      const amt = getAmount(r);
      const tax = r.totalTax ?? 0;
      const preTax = amt - tax;
      if (rate <= 0.08) {
        reduced.count++;
        reduced.preTax += preTax;
        reduced.tax += tax;
      } else {
        standard.count++;
        standard.preTax += preTax;
        standard.tax += tax;
      }
    });

    const boxHeight = 34;
    doc.setFillColor(250, 248, 253);
    doc.roundedRect(14, boxY, 182, boxHeight, 2, 2, 'F');

    doc.setFontSize(9);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.annualSummary'), 20, boxY + 7);
    setNormal(doc, fontName);

    // 3 metric columns
    const colWidth = 182 / 3;
    const jpMetrics = [
      { value: String(normalizedReceipts.length), label: t('pdfExport.receiptCount') },
      { value: formatCurrency(totalAmount, primaryCurrency), label: t('pdfExport.totalExpenses') },
      { value: formatCurrency(totalTax, primaryCurrency), label: t('pdfExport.taxTotal') },
    ];
    jpMetrics.forEach((m, i) => {
      const x = 20 + i * colWidth;
      doc.setFontSize(14);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(m.value, x, boxY + 18);
      setNormal(doc, fontName);
      doc.setFontSize(8);
      doc.setTextColor(130);
      doc.text(m.label, x, boxY + 24);
    });

    // Mini rate breakdown inside box
    doc.setFontSize(7);
    doc.setTextColor(100);
    doc.text(`${t('pdfExport.standardRate')}: ${standard.count}${t('pdfExport.receipts')} / ${t('pdfExport.reducedRate')}: ${reduced.count}${t('pdfExport.receipts')}`, 20, boxY + 31);

    // Tax data note
    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(t('pdfExport.taxDataNote', { withTax: withTaxCount, total: normalizedReceipts.length }), 14, boxY + boxHeight + 5);

    let yPos = boxY + boxHeight + 12;

    // ── Tax Rate Breakdown Table (JP only) ────────────────────────────────
    doc.setFontSize(11);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.taxRateBreakdown'), 14, yPos);
    setNormal(doc, fontName);

    const rateBody = [
      [t('pdfExport.standardRate'), String(standard.count), formatCurrency(standard.preTax, primaryCurrency), formatCurrency(standard.tax, primaryCurrency)],
      [t('pdfExport.reducedRate'), String(reduced.count), formatCurrency(reduced.preTax, primaryCurrency), formatCurrency(reduced.tax, primaryCurrency)],
    ];
    const rateTotal = [
      t('pdfExport.total'),
      String(standard.count + reduced.count),
      formatCurrency(standard.preTax + reduced.preTax, primaryCurrency),
      formatCurrency(standard.tax + reduced.tax, primaryCurrency),
    ];

    (doc as any).autoTable({
      startY: yPos + 2,
      head: [[t('pdfExport.taxRate'), t('pdfExport.receiptCount'), t('pdfExport.preTaxAmount'), t('pdfExport.taxAmountCol')]],
      body: [...rateBody, rateTotal],
      theme: 'grid',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
      styles: { fontSize: 9, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
      didParseCell: (data: any) => {
        // Bold the total row
        if (data.section === 'body' && data.row.index === 2) {
          data.cell.styles.fillColor = [240, 235, 248];
          data.cell.styles.fontStyle = isCjk ? 'normal' : 'bold';
        }
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 8;

    // ── Monthly Breakdown (JP fiscal year: Apr-Mar) ────────────────────────
    // Group all normalized receipts by currency (should mostly be one section now)
    const currencyMap = new Map<string, Receipt[]>();
    normalizedReceipts.forEach(r => {
      const cur = r.currency || 'JPY';
      const list = currencyMap.get(cur) ?? [];
      list.push(r);
      currencyMap.set(cur, list);
    });

    for (const [currency, curReceipts] of currencyMap) {
      const total = curReceipts.reduce((s, r) => s + getAmount(r), 0);

      if (yPos > 240) { doc.addPage(); yPos = 20; }

      // Currency section header
      doc.setFontSize(13);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(`${currency} \u2014 ${t('pdfExport.total')}: ${formatCurrency(total, currency)}`, 14, yPos);
      setNormal(doc, fontName);
      doc.setDrawColor(74, 53, 112);
      doc.setLineWidth(0.4);
      doc.line(14, yPos + 2, 196, yPos + 2);
      yPos += 6;

      // JP fiscal year order: Apr(3), May(4), Jun(5), Jul(6), Aug(7), Sep(8), Oct(9), Nov(10), Dec(11), Jan(0), Feb(1), Mar(2)
      const fiscalMonthOrder = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2];
      // JP fiscal quarters: Q1=Apr-Jun, Q2=Jul-Sep, Q3=Oct-Dec, Q4=Jan-Mar
      const monthlyData = fiscalMonthOrder.map(monthIdx => {
        const monthReceipts = curReceipts.filter(r => {
          const d = r.purchaseDate || r.date;
          return d && new Date(d).getMonth() === monthIdx;
        });
        return {
          month: monthIdx + 1, // 1-indexed for translation key
          count: monthReceipts.length,
          total: monthReceipts.reduce((s, r) => s + getAmount(r), 0),
          tax: monthReceipts.reduce((s, r) => s + (r.totalTax ?? 0), 0),
        };
      });

      const monthlyBody: string[][] = [];
      const subtotalRowIndices: number[] = [];
      for (let q = 0; q < 4; q++) {
        const qMonths = monthlyData.slice(q * 3, q * 3 + 3);
        for (const m of qMonths) {
          monthlyBody.push([
            t(`pdfExport.monthNames.${m.month}`),
            String(m.count),
            formatCurrency(m.total, currency),
            formatCurrency(m.tax, currency),
          ]);
        }
        const qCount = qMonths.reduce((s, m) => s + m.count, 0);
        const qTotal = qMonths.reduce((s, m) => s + m.total, 0);
        const qTax = qMonths.reduce((s, m) => s + m.tax, 0);
        subtotalRowIndices.push(monthlyBody.length);
        monthlyBody.push([
          t('pdfExport.quarterSubtotal', { q: q + 1 }),
          String(qCount),
          formatCurrency(qTotal, currency),
          formatCurrency(qTax, currency),
        ]);
      }

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.monthlyBreakdown'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[t('pdfExport.month'), t('pdfExport.receipts'), t('pdfExport.totalSpending'), t('pdfExport.taxAmount')]],
        body: monthlyBody,
        theme: 'grid',
        headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
        styles: { fontSize: 9, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
        didParseCell: (data: any) => {
          if (data.section === 'body' && subtotalRowIndices.includes(data.row.index)) {
            data.cell.styles.fillColor = [240, 235, 248];
            data.cell.styles.fontStyle = isCjk ? 'normal' : 'bold';
          }
        },
      });

      yPos = (doc as any).lastAutoTable.finalY + 6;

      // Category breakdown
      const catMap = new Map<string, { count: number; total: number }>();
      curReceipts.forEach(r => {
        const cat = r.category ?? 'Other';
        const entry = catMap.get(cat) ?? { count: 0, total: 0 };
        entry.count++;
        entry.total += getAmount(r);
        catMap.set(cat, entry);
      });

      const taxRows = Array.from(catMap.entries())
        .sort((a, b) => b[1].total - a[1].total)
        .map(([cat, v]) => [translateCategory(cat), String(v.count), formatCurrency(v.total, currency)]);

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.categoryBreakdown'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[t('pdfExport.category'), t('pdfExport.count'), t('pdfExport.amount')]],
        body: taxRows,
        theme: 'grid',
        headStyles: { fillColor: [74, 53, 112], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
        styles: { fontSize: 9, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: { 2: { halign: 'right' } },
      });

      yPos = (doc as any).lastAutoTable.finalY + 6;

      // ── Itemized Receipts (JP: 7 columns) ──────────────────────────────
      const sortedReceipts = [...curReceipts].sort((a, b) => {
        const da = new Date(a.purchaseDate || a.date || 0).getTime();
        const db = new Date(b.purchaseDate || b.date || 0).getTime();
        return da - db;
      });

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.itemizedReceipts'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[
          t('pdfExport.date'),
          t('pdfExport.merchant'),
          t('pdfExport.registrationNumber'),
          t('pdfExport.category'),
          t('pdfExport.preTaxAmount'),
          t('pdfExport.taxRate'),
          t('pdfExport.taxAmountCol'),
        ]],
        body: sortedReceipts.map(r => {
          const rate = inferTaxRate(r);
          const amt = getAmount(r);
          const tax = r.totalTax ?? 0;
          const preTax = amt - tax;
          return [
            getDate(r),
            getMerchant(r),
            r.registrationNumber || t('pdfExport.notRegistered'),
            translateCategory(r.category ?? ''),
            formatCurrency(preTax, currency),
            `${Math.round(rate * 100)}%`,
            formatCurrency(tax, currency),
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 7 },
        styles: { fontSize: 7, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: {
          0: { cellWidth: 22 },
          2: { cellWidth: 28 },
          4: { halign: 'right' },
          5: { halign: 'center', cellWidth: 14 },
          6: { halign: 'right' },
        },
      });

      yPos = (doc as any).lastAutoTable.finalY + 10;

      // Section separator
      doc.setDrawColor(200);
      doc.setLineWidth(0.2);
      doc.line(14, yPos - 5, 196, yPos - 5);
    }
  } else if (isUsCompliance) {
    // ── US IRS Compliance Layout ──────────────────────────────────────────
    const withImagesCount = normalizedReceipts.filter(r => hasReceiptImage(r)).length;

    // Annual Summary box (4 metrics)
    const boxHeight = 30;
    doc.setFillColor(250, 248, 253);
    doc.roundedRect(14, boxY, 182, boxHeight, 2, 2, 'F');

    doc.setFontSize(9);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.annualSummary'), 20, boxY + 7);
    setNormal(doc, fontName);

    const usColWidth = 182 / 4;
    const usMetrics = [
      { value: String(normalizedReceipts.length), label: t('pdfExport.receiptCount') },
      { value: formatCurrency(totalAmount, primaryCurrency), label: t('pdfExport.totalExpenses') },
      { value: formatCurrency(totalTax, primaryCurrency), label: t('pdfExport.salesTax') },
      { value: `${withImagesCount}/${normalizedReceipts.length}`, label: t('pdfExport.receiptsWithImages') },
    ];
    usMetrics.forEach((m, i) => {
      const x = 20 + i * usColWidth;
      doc.setFontSize(14);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(m.value, x, boxY + 18);
      setNormal(doc, fontName);
      doc.setFontSize(8);
      doc.setTextColor(130);
      doc.text(m.label, x, boxY + 24);
    });

    let yPos = boxY + boxHeight + 8;

    // ── IRS Schedule C Category Breakdown Table ──────────────────────────
    const irsCatMap = new Map<string, { scheduleCLine: string; count: number; amount: number; tax: number; deductibilityNote?: string }>();
    normalizedReceipts.forEach(r => {
      const info = getIrsCategory(r.category ?? 'Other');
      const entry = irsCatMap.get(info.irsCategory) ?? { scheduleCLine: info.scheduleCLine, count: 0, amount: 0, tax: 0, deductibilityNote: info.deductibilityNote };
      entry.count++;
      entry.amount += getAmount(r);
      entry.tax += r.totalTax ?? 0;
      irsCatMap.set(info.irsCategory, entry);
    });

    doc.setFontSize(11);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.irsCategoryBreakdown'), 14, yPos);
    setNormal(doc, fontName);

    const irsCatRows = Array.from(irsCatMap.entries())
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([cat, v]) => {
        let notes = v.deductibilityNote ?? '';
        if (cat === 'Meals' && notes) {
          notes = `${notes} (${formatCurrency(v.amount * 0.5, primaryCurrency)})`;
        }
        return [cat, v.scheduleCLine, String(v.count), formatCurrency(v.amount, primaryCurrency), formatCurrency(v.tax, primaryCurrency), notes];
      });

    const irsCatTotalAmount = normalizedReceipts.reduce((s, r) => s + getAmount(r), 0);
    const irsCatTotalTax = normalizedReceipts.reduce((s, r) => s + (r.totalTax ?? 0), 0);
    const irsCatTotalCount = normalizedReceipts.length;
    irsCatRows.push([t('pdfExport.total'), '', String(irsCatTotalCount), formatCurrency(irsCatTotalAmount, primaryCurrency), formatCurrency(irsCatTotalTax, primaryCurrency), '']);

    (doc as any).autoTable({
      startY: yPos + 3,
      head: [[t('pdfExport.irsCategory'), t('pdfExport.scheduleCLine'), t('pdfExport.count'), t('pdfExport.amount'), t('pdfExport.salesTax'), 'Notes']],
      body: irsCatRows,
      theme: 'grid',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 8 },
      styles: { fontSize: 8, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
      didParseCell: (data: any) => {
        if (data.section === 'body' && data.row.index === irsCatRows.length - 1) {
          data.cell.styles.fillColor = [240, 235, 248];
          data.cell.styles.fontStyle = isCjk ? 'normal' : 'bold';
        }
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 8;

    // ── Monthly Breakdown (calendar year Jan-Dec with quarterly subtotals) ─
    const monthlyData = Array.from({ length: 12 }, (_, i) => {
      const monthReceipts = normalizedReceipts.filter(r => {
        const d = r.purchaseDate || r.date;
        return d && new Date(d).getMonth() === i;
      });
      return {
        month: i + 1,
        count: monthReceipts.length,
        total: monthReceipts.reduce((s, r) => s + getAmount(r), 0),
        tax: monthReceipts.reduce((s, r) => s + (r.totalTax ?? 0), 0),
      };
    });

    const monthlyBody: string[][] = [];
    const subtotalRowIndices: number[] = [];
    for (let q = 0; q < 4; q++) {
      const qMonths = monthlyData.slice(q * 3, q * 3 + 3);
      for (const m of qMonths) {
        monthlyBody.push([
          t(`pdfExport.monthNames.${m.month}`),
          String(m.count),
          formatCurrency(m.total, primaryCurrency),
          formatCurrency(m.tax, primaryCurrency),
        ]);
      }
      const qCount = qMonths.reduce((s, m) => s + m.count, 0);
      const qTotal = qMonths.reduce((s, m) => s + m.total, 0);
      const qTax = qMonths.reduce((s, m) => s + m.tax, 0);
      subtotalRowIndices.push(monthlyBody.length);
      monthlyBody.push([
        t('pdfExport.quarterSubtotal', { q: q + 1 }),
        String(qCount),
        formatCurrency(qTotal, primaryCurrency),
        formatCurrency(qTax, primaryCurrency),
      ]);
    }

    if (yPos > 240) { doc.addPage(); yPos = 20; }

    doc.setFontSize(10);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.monthlyBreakdown'), 14, yPos);
    setNormal(doc, fontName);

    (doc as any).autoTable({
      startY: yPos + 2,
      head: [[t('pdfExport.month'), t('pdfExport.receipts'), t('pdfExport.totalSpending'), t('pdfExport.salesTax')]],
      body: monthlyBody,
      theme: 'grid',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
      styles: { fontSize: 9, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
      didParseCell: (data: any) => {
        if (data.section === 'body' && subtotalRowIndices.includes(data.row.index)) {
          data.cell.styles.fillColor = [240, 235, 248];
          data.cell.styles.fontStyle = isCjk ? 'normal' : 'bold';
        }
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 8;

    // ── Itemized Receipts — 7 Columns (US) ────────────────────────────────
    const sortedReceipts = [...normalizedReceipts].sort((a, b) => {
      const da = new Date(a.purchaseDate || a.date || 0).getTime();
      const db = new Date(b.purchaseDate || b.date || 0).getTime();
      return da - db;
    });

    if (yPos > 240) { doc.addPage(); yPos = 20; }

    doc.setFontSize(10);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.itemizedReceipts'), 14, yPos);
    setNormal(doc, fontName);

    (doc as any).autoTable({
      startY: yPos + 2,
      head: [[
        t('pdfExport.date'),
        t('pdfExport.payee'),
        t('pdfExport.irsCategory'),
        t('pdfExport.amount'),
        t('pdfExport.salesTax'),
        t('pdfExport.businessPurpose'),
        t('pdfExport.receiptAttached'),
      ]],
      body: sortedReceipts.map(r => {
        const irsInfo = getIrsCategory(r.category ?? 'Other');
        return [
          getDate(r),
          getMerchant(r),
          irsInfo.irsCategory,
          formatCurrency(getAmount(r), primaryCurrency),
          formatCurrency(r.totalTax ?? 0, primaryCurrency),
          r.businessPurpose || '\u2014',
          hasReceiptImage(r) ? '\u2713' : '\u2014',
        ];
      }),
      theme: 'striped',
      headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 7 },
      styles: { fontSize: 7, font: fontName },
      alternateRowStyles: { fillColor: [250, 248, 253] },
      margin: { left: 14, bottom: 25 },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 30 },
        2: { cellWidth: 30 },
        3: { halign: 'right', cellWidth: 22 },
        4: { halign: 'right', cellWidth: 20 },
        5: { cellWidth: 45 },
        6: { halign: 'center', cellWidth: 15 },
      },
    });

    yPos = (doc as any).lastAutoTable.finalY + 8;

    // ── Meals & Entertainment Deductibility Summary ────────────────────────
    const mealsTotal = normalizedReceipts
      .filter(r => getIrsCategory(r.category ?? 'Other').irsCategory === 'Meals')
      .reduce((s, r) => s + getAmount(r), 0);
    const entertainmentTotal = normalizedReceipts
      .filter(r => getIrsCategory(r.category ?? 'Other').irsCategory === 'Entertainment')
      .reduce((s, r) => s + getAmount(r), 0);

    if (mealsTotal > 0 || entertainmentTotal > 0) {
      if (yPos > 260) { doc.addPage(); yPos = 20; }

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.mealsDeductibility'), 14, yPos);
      setNormal(doc, fontName);
      yPos += 5;

      // Purple-tinted info box
      const deductBoxH = (mealsTotal > 0 && entertainmentTotal > 0) ? 22 : 14;
      doc.setFillColor(245, 240, 253);
      doc.roundedRect(14, yPos, 182, deductBoxH, 2, 2, 'F');

      doc.setFontSize(8);
      doc.setTextColor(74, 53, 112);
      let deductY = yPos + 6;

      if (mealsTotal > 0) {
        doc.text(`${t('pdfExport.totalMeals')}: ${formatCurrency(mealsTotal, primaryCurrency)}`, 20, deductY);
        doc.text(`${t('pdfExport.deductibleAmount')}: ${formatCurrency(mealsTotal * 0.5, primaryCurrency)}`, 110, deductY);
        deductY += 8;
      }
      if (entertainmentTotal > 0) {
        doc.text(`${t('pdfExport.totalEntertainment')}: ${formatCurrency(entertainmentTotal, primaryCurrency)}`, 20, deductY);
        doc.setTextColor(150);
        doc.text(`(${t('pdfExport.limitedDeductibility')})`, 110, deductY);
      }

      yPos += deductBoxH + 6;
    }
  } else {
    // ── Non-JP: original layout ───────────────────────────────────────────
    const avgRate = totalAmount > 0 ? ((totalTax / totalAmount) * 100).toFixed(2) : '0.00';

    const boxHeight = 30;
    doc.setFillColor(250, 248, 253);
    doc.roundedRect(14, boxY, 182, boxHeight, 2, 2, 'F');

    doc.setFontSize(9);
    doc.setTextColor(74, 53, 112);
    setBold(doc, fontName);
    doc.text(t('pdfExport.annualSummary'), 20, boxY + 7);
    setNormal(doc, fontName);

    const colWidth = 182 / 4;
    const metrics = [
      { value: String(normalizedReceipts.length), label: t('pdfExport.receiptCount') },
      { value: formatCurrency(totalAmount, primaryCurrency), label: t('pdfExport.totalExpenses') },
      { value: formatCurrency(totalTax, primaryCurrency), label: t('pdfExport.taxTotal') },
      { value: `${avgRate}%`, label: t('pdfExport.avgTaxRate') },
    ];
    metrics.forEach((m, i) => {
      const x = 20 + i * colWidth;
      doc.setFontSize(14);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(m.value, x, boxY + 18);
      setNormal(doc, fontName);
      doc.setFontSize(8);
      doc.setTextColor(130);
      doc.text(m.label, x, boxY + 24);
    });

    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(t('pdfExport.taxDataNote', { withTax: withTaxCount, total: normalizedReceipts.length }), 14, boxY + boxHeight + 5);

    let yPos = boxY + boxHeight + 12;

    // Group by currency
    const currencyMap = new Map<string, Receipt[]>();
    normalizedReceipts.forEach(r => {
      const cur = r.currency || 'JPY';
      const list = currencyMap.get(cur) ?? [];
      list.push(r);
      currencyMap.set(cur, list);
    });

    for (const [currency, curReceipts] of currencyMap) {
      const total = curReceipts.reduce((s, r) => s + getAmount(r), 0);

      if (yPos > 240) { doc.addPage(); yPos = 20; }

      // Currency section header
      doc.setFontSize(13);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(`${currency} \u2014 ${t('pdfExport.total')}: ${formatCurrency(total, currency)}`, 14, yPos);
      setNormal(doc, fontName);
      doc.setDrawColor(74, 53, 112);
      doc.setLineWidth(0.4);
      doc.line(14, yPos + 2, 196, yPos + 2);
      yPos += 6;

      // Monthly breakdown (calendar year: Jan-Dec)
      const monthlyData = Array.from({ length: 12 }, (_, i) => {
        const monthReceipts = curReceipts.filter(r => {
          const d = r.purchaseDate || r.date;
          return d && new Date(d).getMonth() === i;
        });
        return {
          month: i + 1,
          count: monthReceipts.length,
          total: monthReceipts.reduce((s, r) => s + getAmount(r), 0),
          tax: monthReceipts.reduce((s, r) => s + (r.totalTax ?? 0), 0),
        };
      });

      const monthlyBody: string[][] = [];
      const subtotalRowIndices: number[] = [];
      for (let q = 0; q < 4; q++) {
        const qMonths = monthlyData.slice(q * 3, q * 3 + 3);
        for (const m of qMonths) {
          monthlyBody.push([
            t(`pdfExport.monthNames.${m.month}`),
            String(m.count),
            formatCurrency(m.total, currency),
            formatCurrency(m.tax, currency),
          ]);
        }
        const qCount = qMonths.reduce((s, m) => s + m.count, 0);
        const qTotal = qMonths.reduce((s, m) => s + m.total, 0);
        const qTax = qMonths.reduce((s, m) => s + m.tax, 0);
        subtotalRowIndices.push(monthlyBody.length);
        monthlyBody.push([
          t('pdfExport.quarterSubtotal', { q: q + 1 }),
          String(qCount),
          formatCurrency(qTotal, currency),
          formatCurrency(qTax, currency),
        ]);
      }

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.monthlyBreakdown'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[t('pdfExport.month'), t('pdfExport.receipts'), t('pdfExport.totalSpending'), t('pdfExport.taxAmount')]],
        body: monthlyBody,
        theme: 'grid',
        headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
        styles: { fontSize: 9, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
        didParseCell: (data: any) => {
          if (data.section === 'body' && subtotalRowIndices.includes(data.row.index)) {
            data.cell.styles.fillColor = [240, 235, 248];
            data.cell.styles.fontStyle = isCjk ? 'normal' : 'bold';
          }
        },
      });

      yPos = (doc as any).lastAutoTable.finalY + 6;

      // Category breakdown
      const catMap = new Map<string, { count: number; total: number }>();
      curReceipts.forEach(r => {
        const cat = r.category ?? 'Other';
        const entry = catMap.get(cat) ?? { count: 0, total: 0 };
        entry.count++;
        entry.total += getAmount(r);
        catMap.set(cat, entry);
      });

      const taxRows = Array.from(catMap.entries())
        .sort((a, b) => b[1].total - a[1].total)
        .map(([cat, v]) => [translateCategory(cat), String(v.count), formatCurrency(v.total, currency)]);

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.categoryBreakdown'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[t('pdfExport.category'), t('pdfExport.count'), t('pdfExport.amount')]],
        body: taxRows,
        theme: 'grid',
        headStyles: { fillColor: [74, 53, 112], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 9 },
        styles: { fontSize: 9, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: { 2: { halign: 'right' } },
      });

      yPos = (doc as any).lastAutoTable.finalY + 6;

      // Itemized receipts (original 4-column layout)
      const sortedReceipts = [...curReceipts].sort((a, b) => {
        const da = new Date(a.purchaseDate || a.date || 0).getTime();
        const db = new Date(b.purchaseDate || b.date || 0).getTime();
        return da - db;
      });

      doc.setFontSize(10);
      doc.setTextColor(74, 53, 112);
      setBold(doc, fontName);
      doc.text(t('pdfExport.itemizedReceipts'), 14, yPos);
      setNormal(doc, fontName);

      (doc as any).autoTable({
        startY: yPos + 2,
        head: [[t('pdfExport.date'), t('pdfExport.merchant'), t('pdfExport.category'), t('pdfExport.amount')]],
        body: sortedReceipts.map(r => [
          getDate(r),
          getMerchant(r),
          translateCategory(r.category ?? ''),
          formatCurrency(getAmount(r), currency),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [123, 94, 167], textColor: 255, fontStyle: isCjk ? 'normal' : 'bold', fontSize: 8 },
        styles: { fontSize: 8, font: fontName },
        alternateRowStyles: { fillColor: [250, 248, 253] },
        margin: { left: 14, bottom: 25 },
        columnStyles: { 3: { halign: 'right' } },
      });

      yPos = (doc as any).lastAutoTable.finalY + 10;

      // Section separator
      doc.setDrawColor(200);
      doc.setLineWidth(0.2);
      doc.line(14, yPos - 5, 196, yPos - 5);
    }
  }

  // ── Page headers (pages 2+) and footers ─────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    if (i > 1) {
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`${orgName}  \u2014  ${title}  \u2014  ${refNum}`, 14, 10);
    }
    doc.setDrawColor(123, 94, 167);
    doc.setLineWidth(0.3);
    doc.line(14, 284, 196, 284);
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text(`${orgName}  \u2014  ${refNum}`, 14, 289);
    doc.text(t('pdfExport.page', { current: i, total: pageCount }), 196, 289, { align: 'right' });
  }

  doc.save(`tax-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
