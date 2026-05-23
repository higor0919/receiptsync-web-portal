import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Download, FileSpreadsheet, FileText, FileBarChart } from 'lucide-react';
import { toast } from 'sonner';
import { subMonths, subYears, startOfMonth, endOfMonth, startOfDay, endOfDay } from 'date-fns';
import { enUS, ja, es, pt, zhCN, nl } from 'date-fns/locale';
import { exportCsv, exportExcel, exportPdfReport, exportTaxReport } from '@/lib/exportUtils';
import type { DateRange } from 'react-day-picker';

const DATE_FNS_LOCALES: Record<string, Locale> = { en: enUS, ja, es, pt, zh: zhCN, nl };

type Preset = 'lastMonth' | 'last3Months' | 'lastYear' | 'allTime' | 'custom';

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receipts: any[];
  orgName: string;
  isPersonal?: boolean;
  taxId?: string;
  userName?: string;
  userEmail?: string;
}

export default function ExportDialog({ open, onOpenChange, receipts, orgName, isPersonal, taxId, userName, userEmail }: ExportDialogProps) {
  const { t, i18n } = useTranslation();
  const [preset, setPreset] = useState<Preset>('allTime');
  const [customRange, setCustomRange] = useState<DateRange | undefined>();

  const dateRange = useMemo(() => {
    const now = new Date();
    switch (preset) {
      case 'lastMonth':
        return { from: startOfMonth(subMonths(now, 1)), to: endOfMonth(subMonths(now, 1)) };
      case 'last3Months':
        return { from: startOfMonth(subMonths(now, 3)), to: now };
      case 'lastYear':
        return { from: subYears(now, 1), to: now };
      case 'allTime':
        return null;
      case 'custom':
        if (customRange?.from && customRange?.to) {
          return { from: startOfDay(customRange.from), to: endOfDay(customRange.to) };
        }
        return undefined; // incomplete selection
    }
  }, [preset, customRange]);

  const filteredReceipts = useMemo(() => {
    if (!dateRange) return receipts; // allTime or incomplete custom
    if (dateRange === undefined) return receipts;
    return receipts.filter(r => {
      const d = new Date(r.purchaseDate || r.date);
      if (isNaN(d.getTime())) return false;
      return d >= dateRange.from && d <= dateRange.to;
    });
  }, [receipts, dateRange]);

  const isCustomIncomplete = preset === 'custom' && (!customRange?.from || !customRange?.to);
  const exportDisabled = isCustomIncomplete || filteredReceipts.length === 0;

  const calendarLocale = DATE_FNS_LOCALES[i18n.language] ?? enUS;

  const toastKeys = isPersonal
    ? { csv: 'portalReceipts.exportSuccess', excel: 'portalReceipts.exportExcelSuccess', pdf: 'portalReceipts.exportPdfSuccess', tax: 'portalReceipts.exportTaxSuccess', fail: 'portalReceipts.exportFailed' }
    : { csv: 'adminReceipts.exportSuccess', excel: 'adminReceipts.exportExcelSuccess', pdf: 'adminReceipts.exportPdfSuccess', tax: 'adminReceipts.exportTaxSuccess', fail: 'adminReceipts.exportFailed' };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf' | 'tax') => {
    try {
      switch (format) {
        case 'csv':
          exportCsv(filteredReceipts);
          toast.success(t(toastKeys.csv));
          break;
        case 'excel':
          await exportExcel(filteredReceipts);
          toast.success(t(toastKeys.excel));
          break;
        case 'pdf':
          await exportPdfReport(filteredReceipts, { orgName, isPersonal });
          toast.success(t(toastKeys.pdf));
          break;
        case 'tax':
          await exportTaxReport(filteredReceipts, { orgName, isPersonal, taxId, userName, userEmail });
          toast.success(t(toastKeys.tax));
          break;
      }
      onOpenChange(false);
    } catch {
      toast.error(t(toastKeys.fail));
    }
  };

  const presets: { key: Preset; label: string }[] = [
    { key: 'lastMonth', label: t('exportDialog.lastMonth') },
    { key: 'last3Months', label: t('exportDialog.last3Months') },
    { key: 'lastYear', label: t('exportDialog.lastYear') },
    { key: 'allTime', label: t('exportDialog.allTime') },
    { key: 'custom', label: t('exportDialog.customRange') },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('exportDialog.title')}</DialogTitle>
          <DialogDescription>{t('exportDialog.description')}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 mt-2">
          {presets.map(p => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                ${preset === p.key
                  ? 'text-white'
                  : 'bg-muted text-muted-foreground hover:text-foreground'}`}
              style={preset === p.key ? { background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' } : undefined}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex justify-center mt-2">
            <Calendar
              mode="range"
              selected={customRange}
              onSelect={setCustomRange}
              locale={calendarLocale}
              disabled={{ after: new Date() }}
              numberOfMonths={1}
            />
          </div>
        )}

        <div className="mt-2 text-sm text-muted-foreground">
          {filteredReceipts.length > 0
            ? t('exportDialog.receiptsInPeriod', { count: filteredReceipts.length })
            : t('exportDialog.noReceiptsInPeriod')}
        </div>

        <div className="mt-1">
          <p className="text-sm font-medium mb-2">{t('exportDialog.exportAs')}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={exportDisabled}
              onClick={() => handleExport('csv')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
            >
              <Download className="w-4 h-4" /> CSV
            </button>
            <button
              disabled={exportDisabled}
              onClick={() => handleExport('excel')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
            >
              <FileSpreadsheet className="w-4 h-4" /> Excel
            </button>
            <button
              disabled={exportDisabled}
              onClick={() => handleExport('pdf')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
            >
              <FileText className="w-4 h-4" /> PDF Report
            </button>
            <button
              disabled={exportDisabled}
              onClick={() => handleExport('tax')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
            >
              <FileBarChart className="w-4 h-4" /> Tax Report
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
