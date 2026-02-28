import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { receipts, CATEGORY_COLORS, STATUS_COLORS, formatAmount, type Receipt } from '@/lib/data';
import { Search, Download, Filter } from 'lucide-react';
import { toast } from 'sonner';

const FILTERS = ['All', 'Approved', 'Pending', 'Rejected'];

export default function Receipts() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('all');

  const uniqueMembers = Array.from(new Set(receipts.map(r => r.memberName)));

  const filtered = receipts.filter(r => {
    const matchSearch = r.merchant.toLowerCase().includes(search.toLowerCase()) ||
      r.memberName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || r.status === statusFilter.toLowerCase();
    const matchMember = memberFilter === 'all' || r.memberName === memberFilter;
    return matchSearch && matchStatus && matchMember;
  });

  const totalAmount = filtered.reduce((sum, r) => sum + r.amount, 0);

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Team Receipts</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {filtered.length} receipts · Total: <span className="font-semibold text-emerald-600 rs-amount">{formatAmount(totalAmount)}</span>
          </p>
        </div>
        <button
          onClick={() => toast.info('Export feature coming soon')}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <Download className="w-4 h-4" /> Export
        </button>
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors
              ${statusFilter === f
                ? 'bg-primary text-white'
                : 'bg-card border border-border/40 text-muted-foreground hover:text-foreground'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="rs-card overflow-hidden">
        {/* Search + filter bar */}
        <div className="flex items-center gap-3 p-4 border-b border-border/40 flex-wrap">
          <div className="relative flex items-center flex-1 min-w-[200px]">
            <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by merchant or member..."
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
            <option value="all">All Members</option>
            {uniqueMembers.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <button
            onClick={() => toast.info('Advanced filters coming soon')}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
          >
            <Filter className="w-4 h-4" /> Filters
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/40 bg-muted/30">
                {['Member', 'Merchant', 'Category', 'Amount', 'Date', 'Status', 'Actions'].map(h => (
                  <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((receipt: Receipt) => {
                const catColors = CATEGORY_COLORS[receipt.category] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                const stColors = STATUS_COLORS[receipt.status] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
                return (
                  <tr key={receipt.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full ${receipt.memberColor} flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white text-xs font-bold">{receipt.memberInitials}</span>
                        </div>
                        <span className="text-sm font-medium">{receipt.memberName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold">{receipt.merchant}</td>
                    <td className="py-3 px-4">
                      <span className={`rs-badge ${catColors.bg} ${catColors.text}`}>{receipt.category}</span>
                    </td>
                    <td className="py-3 px-4 text-sm font-bold rs-amount text-emerald-600">
                      {formatAmount(receipt.amount, receipt.currency)}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{receipt.date}</td>
                    <td className="py-3 px-4">
                      <span className={`rs-badge ${stColors.bg} ${stColors.text}`}>
                        {receipt.status.charAt(0).toUpperCase() + receipt.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        {receipt.status === 'pending' && (
                          <>
                            <button
                              onClick={() => toast.success('Receipt approved')}
                              className="px-2.5 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => toast.error('Receipt rejected')}
                              className="px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {receipt.status !== 'pending' && (
                          <button
                            onClick={() => toast.info('View receipt coming soon')}
                            className="px-2.5 py-1 text-xs font-semibold bg-muted text-muted-foreground rounded-lg hover:bg-muted/70 transition-colors"
                          >
                            View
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
            <div className="py-12 text-center text-muted-foreground text-sm">No receipts found.</div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
