import UserPortalLayout from '@/components/UserPortalLayout';
import { trpc } from '@/lib/trpc';
import { Search, Download, Filter, X, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ExportDialog from '@/components/ExportDialog';
import ReceiptUploadDropzone from '@/components/ReceiptUploadDropzone';
import { translateCategory } from '@/lib/categoryTranslation';

import { formatAmount } from '@/lib/currencies';

const MEDIA_BASE_URL = 'https://receiptsync.net';

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Dining: { bg: 'bg-orange-100', text: 'text-orange-700' },
  Transport: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Convenience: { bg: 'bg-purple-100', text: 'text-purple-700' },
  Health: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Electronics: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Shopping: { bg: 'bg-amber-100', text: 'text-amber-700' },
  Other: { bg: 'bg-gray-100', text: 'text-gray-600' },
};

const CATEGORY_ICON_MAP: Record<string, string> = {
  Dining: '/category-icons/food_dining.png',
  Restaurant: '/category-icons/food_dining.png',
  Cafe: '/category-icons/food_dining.png',
  'Fast Food': '/category-icons/food_dining.png',
  Food: '/category-icons/food_dining.png',
  'Food & Beverage': '/category-icons/food_dining.png',
  'Food and Beverage': '/category-icons/food_dining.png',
  'Food Delivery': '/category-icons/food_dining.png',
  'Doughnuts & Coffee': '/category-icons/food_dining.png',
  Transport: '/category-icons/transportation.png',
  Transportation: '/category-icons/transportation.png',
  Taxi: '/category-icons/transportation.png',
  'Taxi Service': '/category-icons/transportation.png',
  Fuel: '/category-icons/transportation.png',
  'Gas Station': '/category-icons/transportation.png',
  Parking: '/category-icons/transportation.png',
  Convenience: '/category-icons/convenience_store.png',
  'Convenience Store': '/category-icons/convenience_store.png',
  Shopping: '/category-icons/shopping.png',
  'Online Shopping': '/category-icons/shopping.png',
  'Online Retail': '/category-icons/shopping.png',
  Retail: '/category-icons/shopping.png',
  Electronics: '/category-icons/shopping.png',
  Health: '/category-icons/healthcare.png',
  Healthcare: '/category-icons/healthcare.png',
  Pharmacy: '/category-icons/healthcare.png',
  'Eye Care': '/category-icons/healthcare.png',
  Groceries: '/category-icons/groceries.png',
  Grocery: '/category-icons/groceries.png',
  Supermarket: '/category-icons/groceries.png',
  Entertainment: '/category-icons/entertainment.png',
  Travel: '/category-icons/travel.png',
  'Bed & Breakfast': '/category-icons/travel.png',
  Utilities: '/category-icons/utilities.png',
  'Home Goods': '/category-icons/home.png',
  Hardware: '/category-icons/home.png',
  Construction: '/category-icons/home.png',
};
const DEFAULT_CATEGORY_ICON = '/category-icons/general.png';

function getCategoryIcon(category: string): string {
  return CATEGORY_ICON_MAP[category] ?? DEFAULT_CATEGORY_ICON;
}

const ALL_CATEGORIES = ['All', 'Dining', 'Transport', 'Convenience', 'Electronics', 'Shopping', 'Health', 'Other'];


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

export default function PortalReceipts() {
  const { t } = useTranslation();
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('All');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'purchaseDate' | 'createdOn'>('purchaseDate');

  const userQuery = trpc.auth.me.useQuery();
  const receiptsQuery = trpc.receipts.list.useQuery({ orderBy: sortBy });
  const flagsQuery = trpc.flags.get.useQuery();

  // Preload first image of visible receipts (limit to 15 to avoid excess bandwidth)
  // Must be before the loading guard to satisfy Rules of Hooks
  useEffect(() => {
    const data = receiptsQuery.data;
    if (!data) return;
    const preload = () => {
      data.slice(0, 15).forEach(r => {
        if (r.imagePaths?.length) {
          const img = new Image();
          img.src = `${MEDIA_BASE_URL}/${r.imagePaths[0]}`;
        }
      });
    };
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(preload);
      return () => cancelIdleCallback(id);
    } else {
      preload();
    }
  }, [receiptsQuery.data]);

  if (userQuery.isLoading || receiptsQuery.isLoading) {
    return <UserPortalLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div></UserPortalLayout>;
  }

  const currentUser = userQuery.data;
  const userCurrency = currentUser?.currency ?? 'JPY';
  const allReceipts = receiptsQuery.data ?? [];

  const filtered = allReceipts.filter(r => {
    const matchSearch   = (r.merchantName ?? '').toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'All' || r.category === category;
    return matchSearch && matchCategory;
  });

  const selected = selectedId !== null ? allReceipts.find(r => r.id === selectedId) ?? null : null;
  const userName = currentUser?.name ?? currentUser?.email ?? 'My Receipts';
  const userEmail = currentUser?.email ?? '';
  const exportData = filtered.map(r => ({
    merchantName: r.merchantName ?? '',
    category: r.category ?? 'Other',
    totalAmount: r.totalAmount ?? 0,
    totalTax: r.totalTax ?? 0,
    currency: r.currency ?? userCurrency,
    purchaseDate: r.purchaseDate ?? '',
    status: 'approved' as const,
    taxRate: (r as any).taxRate ?? null,
    registrationNumber: (r as any).registrationNumber ?? null,
    imagePaths: (r as any).imagePaths ?? [],
    businessPurpose: (r as any).businessPurpose ?? null,
    attendees: (r as any).attendees ?? null,
  }));

  return (
    <UserPortalLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('portalReceipts.title')}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t('portalReceipts.receiptsFound', { count: filtered.length })}</p>
        </div>
        <button
          onClick={() => setExportOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
          style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
        >
          <Download className="w-4 h-4" /> {t('common.export')}
        </button>
        <ExportDialog open={exportOpen} onOpenChange={setExportOpen} receipts={exportData} orgName={userName} isPersonal userName={userName} userEmail={userEmail} />
      </div>

      {/* Drag-and-drop upload — gated by server-side feature flag */}
      {flagsQuery.data?.uploadEnabled ? (
        <div className="mb-5">
          <ReceiptUploadDropzone
            onReceiptSaved={(merchantId) => setSelectedId(merchantId)}
          />
        </div>
      ) : null}

      {/* Filters */}
      <div className="rs-card p-4 mb-5 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-muted rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            className="bg-transparent text-sm outline-none flex-1 placeholder:text-muted-foreground"
            placeholder={t('portalReceipts.searchPlaceholder')}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch('')}><X className="w-3.5 h-3.5 text-muted-foreground" /></button>}
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <select
            className="text-sm bg-muted rounded-xl px-3 py-2 outline-none border-none cursor-pointer"
            value={category} onChange={e => setCategory(e.target.value)}
          >
            {ALL_CATEGORIES.map(c => <option key={c} value={c}>{translateCategory(c)}</option>)}
          </select>
        </div>
        {/* Sort toggle: purchase date (default) vs. recently added (scan time) */}
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          <button
            type="button"
            onClick={() => setSortBy('purchaseDate')}
            className={[
              'text-xs font-medium px-3 py-1.5 rounded-lg transition-colors',
              sortBy === 'purchaseDate'
                ? 'bg-white text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            {t('portalReceipts.sort.purchaseDate', 'Purchase date')}
          </button>
          <button
            type="button"
            onClick={() => setSortBy('createdOn')}
            className={[
              'text-xs font-medium px-3 py-1.5 rounded-lg transition-colors',
              sortBy === 'createdOn'
                ? 'bg-white text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            {t('portalReceipts.sort.recentlyAdded', 'Recently added')}
          </button>
        </div>
      </div>

      <div className="flex gap-5">
        {/* Receipt list */}
        <div className="flex-1 rs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  {[t('portalReceipts.merchant'), t('portalReceipts.category'), t('portalReceipts.amount'), t('portalReceipts.date')].map(h => (
                    <th key={h} className="py-3 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={4} className="py-12 text-center text-muted-foreground text-sm">{t('portalReceipts.noReceipts')}</td></tr>
                ) : filtered.map(r => {
                  const catKey = r.category ?? 'Other';
                  const cat = CATEGORY_COLORS[catKey] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                  const isSelected = selected?.id === r.id;
                  return (
                    <tr
                      key={r.id}
                      className={`border-b border-border/30 cursor-pointer transition-colors
                        ${isSelected ? 'bg-violet-50' : 'hover:bg-muted/30'}`}
                      onClick={() => setSelectedId(isSelected ? null : r.id)}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0">
                            <img src={getCategoryIcon(catKey)} alt={catKey} className="w-7 h-7 object-contain" />
                          </div>
                          <p className="text-sm font-semibold">{r.merchantName}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4"><span className={`rs-badge ${cat.bg} ${cat.text}`}>{translateCategory(catKey)}</span></td>
                      <td className="py-3 px-4 text-sm font-bold rs-amount text-emerald-600">{formatAmount(r.totalAmount ?? 0, r.currency ?? userCurrency)}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{r.purchaseDate ? new Date(r.purchaseDate).toLocaleDateString() : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        {selected && (() => {
          const detailCatKey = selected.category ?? 'Other';
          return (
            <div className="w-72 flex-shrink-0 rs-card p-5 self-start sticky top-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>{t('portalReceipts.receiptDetail')}</h3>
                <button onClick={() => setSelectedId(null)} className="p-1 rounded-lg hover:bg-muted">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              {selected.imagePaths && selected.imagePaths.length > 0 ? (
                <div className="mb-4 space-y-2">
                  {selected.imagePaths.map((path, i) => (
                    <ReceiptImage
                      key={i}
                      src={`${MEDIA_BASE_URL}/${path}`}
                      alt={`Receipt ${i + 1}`}
                      className="w-full rounded-xl object-cover"
                    />
                  ))}
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <img src={getCategoryIcon(detailCatKey)} alt={detailCatKey} className="w-12 h-12 object-contain" />
                </div>
              )}
              <p className="text-center font-bold text-lg mb-1" style={{ fontFamily: 'var(--font-display)' }}>{selected.merchantName}</p>
              <p className="text-center text-3xl font-bold rs-amount text-emerald-600 mb-4">{formatAmount(selected.totalAmount ?? 0, selected.currency ?? userCurrency)}</p>
              <div className="space-y-2.5 text-sm">
                {[
                  { label: t('portalReceipts.date'), value: selected.purchaseDate ? new Date(selected.purchaseDate).toLocaleDateString() : '' },
                  { label: t('portalReceipts.category'), value: translateCategory(selected.category ?? 'Other') },
                  { label: t('portalReceipts.currency'), value: selected.currency ?? userCurrency },
                ].map(row => (
                  <div key={row.label} className="flex justify-between">
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-medium">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 mt-5">
                {selected.imagePaths && selected.imagePaths.length > 0 ? (
                  <button
                    onClick={async () => {
                      const url = `${MEDIA_BASE_URL}/${selected.imagePaths[0]}`;
                      const res = await fetch(url);
                      const blob = await res.blob();
                      const blobUrl = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = blobUrl;
                      a.download = selected.imagePaths[0].split('/').pop() ?? 'receipt';
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(blobUrl);
                    }}
                    className="flex-1 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 transition-opacity text-center flex items-center justify-center gap-1.5"
                    style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
                  >
                    <Download className="w-3.5 h-3.5" /> {t('portalReceipts.download')}
                  </button>
                ) : (
                  <button
                    disabled
                    className="flex-1 py-2 rounded-xl text-xs font-semibold text-muted-foreground border border-border opacity-50 cursor-not-allowed flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> {t('portalReceipts.noImage')}
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </UserPortalLayout>
  );
}
