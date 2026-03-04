import UserPortalLayout from '@/components/UserPortalLayout';
import {
  currentUser, userReceipts, monthlyTrend, budgetCategories,
  formatJPY, CATEGORY_COLORS, STATUS_COLORS
} from '@/lib/userData';
import { ArrowUpRight, ArrowDownRight, QrCode, RefreshCw, ChevronRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'wouter';

// ── KPI icons (same custom SVGs as admin dashboard) ──────────────────────────
function IconReceipts({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <rect x="4" y="2" width="16" height="20" rx="2" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M4 18l2-2 2 2 2-2 2 2 2-2 2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}
function IconSpend({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8"/>
      <path d="M2 9h20" stroke="currentColor" strokeWidth="1.8"/>
      <circle cx="12" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M12 12.5V11M12 17v-1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
      <path d="M10.5 14h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}
function IconPending({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <rect x="9" y="3" width="6" height="4" rx="1.5" stroke="currentColor" strokeWidth="1.8"/>
      <circle cx="16.5" cy="16.5" r="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M16.5 15v1.8l1 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8 11h4M8 14h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  );
}
function IconCategories({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.8"/>
      <rect x="13" y="3" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.8"/>
      <rect x="3" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.8"/>
      <rect x="13" y="13" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="1.8"/>
    </svg>
  );
}

function KpiCard({ label, value, sub, icon: Icon, iconBg, iconColor, accentBar, trend }: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; iconBg: string; iconColor: string; accentBar: string;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <div className="rs-card p-5 relative overflow-hidden hover:shadow-md transition-shadow duration-200">
      <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${accentBar}`} />
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-2xl ${iconBg} flex items-center justify-center shadow-sm`}>
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-bold px-2.5 py-1 rounded-full
            ${trend.positive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
            {trend.positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <p className={`text-2xl font-bold rs-amount ${iconColor}`} style={{ fontFamily: 'var(--font-display)' }}>{value}</p>
      <p className="text-sm font-medium text-foreground/80 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

export default function PortalHome() {
  const totalSpend = userReceipts.reduce((s, r) => s + r.amount, 0);
  const pendingCount = userReceipts.filter(r => r.status === 'pending').length;
  const categories = new Set(userReceipts.map(r => r.category)).size;
  const recent = userReceipts.slice(0, 5);

  return (
    <UserPortalLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
            Good morning, {currentUser.name.split(' ')[0]} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Here's your receipt activity at a glance.</p>
        </div>
        {/* Quick action buttons */}
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #22C55E, #16A34A)' }}>
            <QrCode className="w-4 h-4" /> Scan Receipt
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-border bg-card hover:bg-muted transition-colors">
            <RefreshCw className="w-4 h-4 text-primary" /> Recurring
          </button>
        </div>
      </div>

      {/* User banner */}
      <div className="rounded-2xl p-6 mb-6 text-white relative overflow-hidden"
           style={{ background: 'linear-gradient(135deg, #7B5EA7 0%, #4A3570 100%)' }}>
        <div className="absolute inset-0 opacity-10"
             style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)' }} />
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg"
                 style={{ background: 'rgba(255,255,255,0.2)' }}>
              {currentUser.initials}
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{currentUser.name}</h2>
              <p className="text-white/70 text-sm">{currentUser.organization} · {currentUser.role} · {currentUser.plan} Plan</p>
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            {[
              { label: 'Receipts', value: userReceipts.length },
              { label: 'This Month', value: formatJPY(totalSpend) },
              { label: 'Pending', value: pendingCount },
            ].map(stat => (
              <div key={stat.label} className="rounded-xl px-4 py-2.5 text-center min-w-[80px]"
                   style={{ background: 'rgba(255,255,255,0.15)' }}>
                <p className="text-lg font-bold rs-amount" style={{ fontFamily: 'var(--font-display)' }}>{stat.value}</p>
                <p className="text-white/70 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Total Receipts" value={userReceipts.length.toString()} sub="+3 this week"
          icon={IconReceipts} iconBg="bg-orange-100" iconColor="text-orange-600" accentBar="bg-orange-500"
          trend={{ value: '+3', positive: true }} />
        <KpiCard label="This Month" value={formatJPY(totalSpend)} sub="vs last: ¥32,025"
          icon={IconSpend} iconBg="bg-emerald-100" iconColor="text-emerald-700" accentBar="bg-emerald-500"
          trend={{ value: '+4813%', positive: true }} />
        <KpiCard label="Pending" value={pendingCount.toString()} sub="Awaiting review"
          icon={IconPending} iconBg="bg-amber-100" iconColor="text-amber-700" accentBar="bg-amber-500" />
        <KpiCard label="Categories" value={categories.toString()} sub="Active this month"
          icon={IconCategories} iconBg="bg-violet-100" iconColor="text-violet-700" accentBar="bg-violet-500" />
      </div>

      {/* Two-column: chart + recent receipts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Spend trend chart */}
        <div className="xl:col-span-2 rs-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>Spending Trend</h3>
            <span className="text-xs text-muted-foreground">Last 6 months</span>
          </div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7B5EA7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7B5EA7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#888' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(v: number) => [formatJPY(v), 'Spend']}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="total" stroke="#7B5EA7" strokeWidth={2.5}
                      fill="url(#spendGrad)" dot={{ fill: '#7B5EA7', r: 4 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Budget snapshot */}
        <div className="rs-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>Budget</h3>
            <Link href="/portal/budget">
              <a className="text-xs text-primary font-medium hover:underline">View all</a>
            </Link>
          </div>
          <div className="space-y-3">
            {budgetCategories.slice(0, 4).map(b => {
              const pct = Math.min(100, Math.round((b.spent / b.limit) * 100));
              const over = pct >= 90;
              return (
                <div key={b.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-foreground">{b.category}</span>
                    <span className={over ? 'text-red-500 font-semibold' : 'text-muted-foreground'}>
                      {formatJPY(b.spent)} / {formatJPY(b.limit)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                         style={{ width: `${pct}%`, background: over ? '#EF4444' : b.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent receipts */}
      <div className="rs-card overflow-hidden mt-6">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
          <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>Recent Receipts</h3>
          <Link href="/portal/receipts">
            <a className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </a>
          </Link>
        </div>
        <div className="divide-y divide-border/30">
          {recent.map(r => {
            const cat = CATEGORY_COLORS[r.category] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
            const st  = STATUS_COLORS[r.status];
            return (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/30 transition-colors">
                <div className={`w-10 h-10 rounded-xl ${r.iconBg} flex items-center justify-center text-lg flex-shrink-0`}>
                  {r.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{r.merchant}</p>
                  <p className="text-xs text-muted-foreground">{r.date}</p>
                </div>
                <span className={`rs-badge ${cat.bg} ${cat.text} hidden sm:inline-flex`}>{r.category}</span>
                <p className="text-sm font-bold rs-amount text-emerald-600 flex-shrink-0">{formatJPY(r.amount)}</p>
                <span className={`rs-badge ${st.bg} ${st.text} flex-shrink-0`}>
                  {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </UserPortalLayout>
  );
}
