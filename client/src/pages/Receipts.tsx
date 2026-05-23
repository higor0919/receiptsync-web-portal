import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { trpc } from '@/lib/trpc';
import { useTranslation } from 'react-i18next';
import { Search, Download, Filter, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import ExportDialog from '@/components/ExportDialog';
import { translateCategory } from '@/lib/categoryTranslation';
import { formatAmount } from '@/lib/currencies';

const MEDIA_BASE_URL = 'https://receiptsync.net';

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Dining: { bg: 'bg-orange-100', text: 'text-orange-700' },
  Transport: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Convenience: { bg: 'bg-purple-100', text: 'text-purple-700' },
  Health: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Other: { bg: 'bg-gray-100', text: 'text-gray-600' },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  pending: { bg: 'bg-amber-100', text: 'text-amber-700' },
  rejected: { bg: 'bg-red-100', text: 'text-red-600' },
  active: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  inactive: { bg: 'bg-gray-100', text: 'text-gray-500' },
};

const FILTER_KEYS = ['All', 'Approved', 'Pending', 'Rejected'] as const;

function ReceiptImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative">
      {!loaded && (
        <div className="w-full h-48 rounded-xl bg-muted animate-pulse" />
      )}
      <img
        src={src}
        alt={alt}
        loading="eager"
        onLoad={() => setLoaded(true)}
        className={`${className ?? ''} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0 absolute inset-0'}`}
      />
    </div>
  );
}

function ReceiptDetailPanel({ receipt, onClose, onApprove, onReject }: {
  receipt: any;
  onClose: () => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}) {
  const { t } = useTranslation();
  const imagePaths: string[] = receipt.imagePaths ?? [];
  const hasImage = imagePaths.length > 0;

  return (
    <div className="w-80 flex-shrink-0 rs-card p-6 flex flex-col gap-5 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('adminReceipts.receiptDetail')}</h3>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Receipt image */}
      {hasImage ? (
        <div className="rounded-xl overflow-hidden border border-border/40">
          <ReceiptImage src={`${MEDIA_BASE_URL}/${imagePaths[0]}`} alt="Receipt" className="w-full object-contain max-h-48" />
        </div>
      ) : (
        <div className="rounded-xl border border-border/40 bg-muted/50 flex items-center justify-center h-32 text-muted-foreground text-sm">
          {t('adminReceipts.noImage')}
        </div>
      )}

      {/* Merchant + amount */}
      <div className="text-center">
        <p className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{receipt.merchant ?? receipt.merchantName}</p>
        <p className="text-2xl font-bold rs-amount text-emerald-600 mt-1">{formatAmount(receipt.amount ?? receipt.totalAmount ?? 0, receipt.currency)}</p>
      </div>

      {/* Details */}
      <div className="space-y-2.5 text-sm">
        {[
          { label: t('adminReceipts.date'), value: receipt.date || (receipt.purchaseDate ? new Date(receipt.purchaseDate).toLocaleDateString() : '') },
          { label: t('adminReceipts.category'), value: translateCategory(receipt.category ?? 'Other') },
          { label: t('adminReceipts.status'), value: (receipt.status ?? receipt.receiptStatus ?? 'approved').charAt(0).toUpperCase() + (receipt.status ?? receipt.receiptStatus ?? 'approved').slice(1) },
          { label: t('adminReceipts.paymentMethod'), value: receipt.paymentMethod ?? '-' },
          { label: t('adminReceipts.submittedBy'), value: receipt.memberName ?? 'Unknown' },
        ].map(row => (
          <div key={row.label} className="flex justify-between">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-medium">{row.value}</span>
          </div>
        ))}
        {receipt.memberEmail && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span className="font-medium text-xs">{receipt.memberEmail}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 mt-auto">
        {(receipt.status === 'pending' || receipt.receiptStatus === 'pending') && (
          <>
            <button
              onClick={() => onApprove(receipt.id)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-100 text-emerald-700 text-sm font-medium hover:bg-emerald-200 transition-colors"
            >
              {t('adminReceipts.approve')}
            </button>
            <button
              onClick={() => onReject(receipt.id)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors"
            >
              {t('adminReceipts.reject')}
            </button>
          </>
        )}
        {hasImage && (
          <button
            onClick={async () => {
              const url = `${MEDIA_BASE_URL}/${imagePaths[0]}`;
              const res = await fetch(url);
              const blob = await res.blob();
              const blobUrl = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = blobUrl;
              a.download = imagePaths[0].split('/').pop() ?? 'receipt';
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(blobUrl);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
          >
            <Download className="w-4 h-4" /> {t('adminReceipts.download')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Receipts() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const receiptsQuery = trpc.org.receipts.useQuery({
    status: statusFilter !== 'All' ? statusFilter.toLowerCase() : undefined,
    search: search || undefined,
  });
  const orgQuery = trpc.org.info.useQuery();

  const utils = trpc.useUtils();

  const updateStatusMutation = trpc.org.updateReceiptStatus.useMutation({
    onSuccess: (_data, variables) => {
      toast.success(t(variables.status === 'approved' ? 'adminReceipts.receiptApproved' : 'adminReceipts.receiptRejected'));
      utils.org.receipts.invalidate();
      setSelectedId(null);
    },
    onError: () => {
      toast.error(t('adminReceipts.statusUpdateFailed'));
    },
  });

  if (receiptsQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  const receipts = receiptsQuery.data ?? [];
  const uniqueMembers = Array.from(new Set(receipts.map((r: any) => r.memberName)));

  const filtered = receipts.filter((r: any) => {
    const matchMember = memberFilter === 'all' || r.memberName === memberFilter;
    return matchMember;
  });

  const totalAmount = filtered.reduce((sum: number, r: any) => sum + (r.amount ?? r.totalAmount ?? 0), 0);
  const selected = filtered.find((r: any) => r.id === selectedId) ?? null;

  const orgName = (orgQuery.data as any)?.name ?? 'Organization';
  const orgTaxId = (orgQuery.data as any)?.taxId ?? '';

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{t('adminReceipts.title')}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {t('adminReceipts.receiptsSummary', { count: filtered.length })} · {t('adminReceipts.total')} <span className="font-semibold text-emerald-600 rs-amount">{formatAmount(totalAmount)}</span>
          </p>
        </div>
        <button
          onClick={() => setExportOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <Download className="w-4 h-4" /> {t('common.export')}
        </button>
        <ExportDialog open={exportOpen} onOpenChange={setExportOpen} receipts={filtered} orgName={orgName} taxId={orgTaxId} />
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {FILTER_KEYS.map(f => {
          const filterLabels: Record<string, string> = {
            All: t('common.all'),
            Approved: t('common.approved'),
            Pending: t('common.pending'),
            Rejected: t('common.rejected'),
          };
          return (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors
                ${statusFilter === f
                  ? 'bg-primary text-white'
                  : 'bg-card border border-border/40 text-muted-foreground hover:text-foreground'}`}
            >
              {filterLabels[f]}
            </button>
          );
        })}
      </div>

      <div className="flex gap-6">
        <div className="flex-1 min-w-0 rs-card overflow-hidden">
          {/* Search + filter bar */}
          <div className="flex items-center gap-3 p-4 border-b border-border/40 flex-wrap">
            <div className="relative flex items-center flex-1 min-w-[200px]">
              <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={t('adminReceipts.searchPlaceholder')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <select
              value={memberFilter}
              onChange={e => setMemberFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t('adminReceipts.allMembers')}</option>
              {uniqueMembers.map((m: any) => <option key={m} value={m}>{m}</option>)}
            </select>
            <button
              onClick={() => toast.info(t('common.comingSoon'))}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              <Filter className="w-4 h-4" /> {t('adminReceipts.filters')}
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  {[
                    t('adminReceipts.member'),
                    t('adminReceipts.merchant'),
                    t('adminReceipts.category'),
                    t('adminReceipts.amount'),
                    t('adminReceipts.date'),
                    t('adminReceipts.status'),
                    t('adminReceipts.actions'),
                  ].map(h => (
                    <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((receipt: any) => {
                  const catColors = CATEGORY_COLORS[receipt.category] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                  const st = receipt.status ?? receipt.receiptStatus ?? 'approved';
                  const stColors = STATUS_COLORS[st] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                  return (
                    <tr
                      key={receipt.id}
                      className={`border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer ${selectedId === receipt.id ? 'bg-primary/5' : ''}`}
                      onClick={() => setSelectedId(receipt.id === selectedId ? null : receipt.id)}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full ${receipt.memberColor ?? 'bg-gray-400'} flex items-center justify-center flex-shrink-0`}>
                            <span className="text-white text-xs font-bold">{receipt.memberInitials ?? '?'}</span>
                          </div>
                          <span className="text-sm font-medium">{receipt.memberName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm font-semibold">{receipt.merchant ?? receipt.merchantName}</td>
                      <td className="py-3 px-4">
                        <span className={`rs-badge ${catColors.bg} ${catColors.text}`}>{translateCategory(receipt.category)}</span>
                      </td>
                      <td className="py-3 px-4 text-sm font-bold rs-amount text-emerald-600">
                        {formatAmount(receipt.amount ?? receipt.totalAmount ?? 0, receipt.currency)}
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{receipt.date || (receipt.purchaseDate ? new Date(receipt.purchaseDate).toLocaleDateString() : '')}</td>
                      <td className="py-3 px-4">
                        <span className={`rs-badge ${stColors.bg} ${stColors.text}`}>
                          {st.charAt(0).toUpperCase() + st.slice(1)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {st === 'pending' && (
                            <>
                              <button
                                onClick={(e) => { e.stopPropagation(); updateStatusMutation.mutate({ receiptId: receipt.id, status: 'approved' }); }}
                                className="px-2.5 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors"
                              >
                                {t('adminReceipts.approve')}
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); updateStatusMutation.mutate({ receiptId: receipt.id, status: 'rejected' }); }}
                                className="px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                              >
                                {t('adminReceipts.reject')}
                              </button>
                            </>
                          )}
                          {st !== 'pending' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedId(receipt.id); }}
                              className="px-2.5 py-1 text-xs font-semibold bg-muted text-muted-foreground rounded-lg hover:bg-muted/70 transition-colors"
                            >
                              {t('adminReceipts.view')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">{t('adminReceipts.noReceipts')}</div>
            )}
          </div>
        </div>

        {/* Detail panel */}
        {selected && (
          <ReceiptDetailPanel
            receipt={selected}
            onClose={() => setSelectedId(null)}
            onApprove={(id) => updateStatusMutation.mutate({ receiptId: id, status: 'approved' })}
            onReject={(id) => updateStatusMutation.mutate({ receiptId: id, status: 'rejected' })}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
