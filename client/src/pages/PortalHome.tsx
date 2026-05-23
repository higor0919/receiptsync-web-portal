import UserPortalLayout from '@/components/UserPortalLayout';
import { trpc } from '@/lib/trpc';
import { ArrowUpRight, ArrowDownRight, ChevronRight, Loader2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'wouter';
import { useTranslation } from 'react-i18next';
import { translateCategory } from '@/lib/categoryTranslation';
import { formatAmount } from '@/lib/currencies';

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

const BUDGET_COLORS: Record<string, string> = {
  Dining: '#F97316',
  Transport: '#7B5EA7',
  Convenience: '#22C55E',
  Electronics: '#3B82F6',
  Shopping: '#F59E0B',
  Health: '#10B981',
};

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
  const { t } = useTranslation();
  const userQuery = trpc.auth.me.useQuery();
  const receiptsQuery = trpc.receipts.list.useQuery();
  const statsQuery = trpc.receipts.stats.useQuery();
  const trendQuery = trpc.analytics.monthlyTrend.useQuery();
  const budgetQuery = trpc.budget.list.useQuery();

  if (userQuery.isLoading || receiptsQuery.isLoading || statsQuery.isLoading || trendQuery.isLoading || budgetQuery.isLoading) {
    return <UserPortalLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div></UserPortalLayout>;
  }

  const currentUser = userQuery.data;
  const receipts = receiptsQuery.data ?? [];
  const stats = statsQuery.data;
  const monthlyTrend = trendQuery.data ?? [];
  const budgetCategories = budgetQuery.data ?? [];

  const userName = currentUser?.name ?? currentUser?.email ?? 'User';
  const userInitials = userName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  const orgName = currentUser?.org?.name ?? '';
  const roleName = currentUser?.orgMembership?.role ?? '';
  const planName = currentUser?.org?.planType ?? '';
  const userCurrency = currentUser?.currency ?? 'JPY';

  const totalSpend = stats?.monthlySpend ?? 0;

  const totalReceipts = stats?.totalReceipts ?? 0;
  const lastMonthSpend = stats?.lastMonthSpend ?? 0;
  const categories = new Set(receipts.map(r => r.category)).size;
  const recent = receipts.slice(0, 5);

  // Compute spend trend
  const spendChange = lastMonthSpend > 0
    ? Math.round(((totalSpend - lastMonthSpend) / lastMonthSpend) * 100)
    : totalSpend > 0 ? 100 : 0;

  return (
    <UserPortalLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
            {t('portalHome.greeting', { name: userName.split(' ')[0] })} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t('portalHome.subtitle')}</p>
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
              {userInitials}
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{userName}</h2>
              <p className="text-white/70 text-sm">{orgName}{orgName && ' \u00b7 '}{roleName}{roleName && ' \u00b7 '}{planName && `${planName} Plan`}</p>
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            {[
              { label: t('common.receipts'), value: totalReceipts },
              { label: t('common.thisMonth'), value: formatAmount(totalSpend, userCurrency) },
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
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <KpiCard label={t('portalHome.totalReceipts')} value={totalReceipts.toString()} sub={t('portalHome.loaded', { count: receipts.length })}
          icon={IconReceipts} iconBg="bg-orange-100" iconColor="text-orange-600" accentBar="bg-orange-500" />
        <KpiCard label={t('common.thisMonth')} value={formatAmount(totalSpend, userCurrency)} sub={t('portalHome.vsLast', { amount: formatAmount(lastMonthSpend, userCurrency) })}
          icon={IconSpend} iconBg="bg-emerald-100" iconColor="text-emerald-700" accentBar="bg-emerald-500"
          trend={spendChange !== 0 ? { value: `${spendChange > 0 ? '+' : ''}${spendChange}%`, positive: spendChange > 0 } : undefined} />
        <KpiCard label={t('portalHome.categories')} value={categories.toString()} sub={t('portalHome.activeThisMonth')}
          icon={IconCategories} iconBg="bg-violet-100" iconColor="text-violet-700" accentBar="bg-violet-500" />
      </div>

      {/* Two-column: chart + recent receipts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Spend trend chart */}
        <div className="xl:col-span-2 rs-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('portalHome.spendingTrend')}</h3>
            <span className="text-xs text-muted-foreground">{t('portalHome.last6Months')}</span>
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
                  formatter={(v: number) => [formatAmount(v, userCurrency), t('portalHome.spend')]}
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
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('nav.budget')}</h3>
            <Link href="/portal/budget" className="text-xs text-primary font-medium hover:underline">{t('common.viewAll')}</Link>
          </div>
          <div className="space-y-3">
            {budgetCategories.slice(0, 4).map(b => {
              const limit = b.monthlyLimit ?? 0;
              const pct = limit > 0 ? Math.min(100, Math.round((b.spent / limit) * 100)) : 0;
              const over = pct >= 90;
              const color = BUDGET_COLORS[b.category ?? ''] ?? '#7B5EA7';
              return (
                <div key={b.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-foreground">{translateCategory(b.category)}</span>
                    <span className={over ? 'text-red-500 font-semibold' : 'text-muted-foreground'}>
                      {formatAmount(b.spent, userCurrency)} / {formatAmount(limit, userCurrency)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                         style={{ width: `${pct}%`, background: over ? '#EF4444' : color }} />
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
          <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('portalHome.recentReceipts')}</h3>
          <Link href="/portal/receipts" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
            {t('common.viewAll')} <ChevronRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="divide-y divide-border/30">
          {recent.map(r => {
            const catKey = r.category ?? 'Other';
            const cat = CATEGORY_COLORS[catKey] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
            return (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/30 transition-colors">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <img src={getCategoryIcon(catKey)} alt={catKey} className="w-8 h-8 object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{r.merchantName}</p>
                  <p className="text-xs text-muted-foreground">{r.purchaseDate ? new Date(r.purchaseDate).toLocaleDateString() : ''}</p>
                </div>
                <span className={`rs-badge ${cat.bg} ${cat.text} hidden sm:inline-flex`}>{translateCategory(catKey)}</span>
                <p className="text-sm font-bold rs-amount text-emerald-600 flex-shrink-0">{formatAmount(r.totalAmount ?? 0, r.currency ?? userCurrency)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </UserPortalLayout>
  );
}
