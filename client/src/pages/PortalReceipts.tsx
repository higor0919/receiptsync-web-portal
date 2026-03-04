import UserPortalLayout from '@/components/UserPortalLayout';
import { userReceipts, formatJPY, CATEGORY_COLORS, STATUS_COLORS, type Receipt } from '@/lib/userData';
import { Search, Download, Filter, X } from 'lucide-react';
import { useState } from 'react';

const ALL_CATEGORIES = ['All', ...Array.from(new Set(userReceipts.map(r => r.category)))];
const ALL_STATUSES   = ['All', 'approved', 'pending', 'rejected'];

export default function PortalReceipts() {
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus]     = useState('All');
  const [selected, setSelected] = useState<Receipt | null>(null);

  const filtered = userReceipts.filter(r => {
    const matchSearch   = r.merchant.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'All' || r.category === category;
    const matchStatus   = status === 'All' || r.status === status;
    return matchSearch && matchCategory && matchStatus;
  });

  return (
    <UserPortalLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>My Receipts</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{filtered.length} receipts found</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="rs-card p-4 mb-5 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] bg-muted rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <input
            className="bg-transparent text-sm outline-none flex-1 placeholder:text-muted-foreground"
            placeholder="Search by merchant name..."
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
            {ALL_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select
            className="text-sm bg-muted rounded-xl px-3 py-2 outline-none border-none cursor-pointer"
            value={status} onChange={e => setStatus(e.target.value)}
          >
            {ALL_STATUSES.map(s => <option key={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-5">
        {/* Receipt list */}
        <div className="flex-1 rs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  {['Merchant', 'Category', 'Amount', 'Date', 'Status'].map(h => (
                    <th key={h} className="py-3 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="py-12 text-center text-muted-foreground text-sm">No receipts found</td></tr>
                ) : filtered.map(r => {
                  const cat = CATEGORY_COLORS[r.category] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                  const st  = STATUS_COLORS[r.status];
                  const isSelected = selected?.id === r.id;
                  return (
                    <tr
                      key={r.id}
                      className={`border-b border-border/30 cursor-pointer transition-colors
                        ${isSelected ? 'bg-violet-50' : 'hover:bg-muted/30'}`}
                      onClick={() => setSelected(isSelected ? null : r)}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl ${r.iconBg} flex items-center justify-center text-base flex-shrink-0`}>
                            {r.icon}
                          </div>
                          <p className="text-sm font-semibold">{r.merchant}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4"><span className={`rs-badge ${cat.bg} ${cat.text}`}>{r.category}</span></td>
                      <td className="py-3 px-4 text-sm font-bold rs-amount text-emerald-600">{formatJPY(r.amount)}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{r.date}</td>
                      <td className="py-3 px-4"><span className={`rs-badge ${st.bg} ${st.text}`}>{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-72 flex-shrink-0 rs-card p-5 self-start sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>Receipt Detail</h3>
              <button onClick={() => setSelected(null)} className="p-1 rounded-lg hover:bg-muted">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <div className={`w-16 h-16 rounded-2xl ${selected.iconBg} flex items-center justify-center text-3xl mx-auto mb-4`}>
              {selected.icon}
            </div>
            <p className="text-center font-bold text-lg mb-1" style={{ fontFamily: 'var(--font-display)' }}>{selected.merchant}</p>
            <p className="text-center text-3xl font-bold rs-amount text-emerald-600 mb-4">{formatJPY(selected.amount)}</p>
            <div className="space-y-2.5 text-sm">
              {[
                { label: 'Date', value: selected.date },
                { label: 'Category', value: selected.category },
                { label: 'Currency', value: selected.currency },
                { label: 'Status', value: selected.status.charAt(0).toUpperCase() + selected.status.slice(1) },
              ].map(row => (
                <div key={row.label} className="flex justify-between">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-medium">{row.value}</span>
                </div>
              ))}
              {selected.note && (
                <div className="mt-3 p-3 rounded-xl bg-red-50 text-red-600 text-xs">
                  <strong>Note:</strong> {selected.note}
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-5">
              <button className="flex-1 py-2 rounded-xl text-xs font-semibold border border-border hover:bg-muted transition-colors">Edit</button>
              <button className="flex-1 py-2 rounded-xl text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                      style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>Download</button>
            </div>
          </div>
        )}
      </div>
    </UserPortalLayout>
  );
}
