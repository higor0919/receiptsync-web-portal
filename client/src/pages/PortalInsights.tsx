import UserPortalLayout from '@/components/UserPortalLayout';
import { trpc } from '@/lib/trpc';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { translateCategory } from '@/lib/categoryTranslation';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { formatAmount } from '@/lib/currencies';

const CHART_COLORS = ['#f97316', '#3b82f6', '#7b5ea7', '#22c55e', '#f59e0b', '#ec4899', '#9ca3af'];

export default function PortalInsights() {
  const { t, i18n } = useTranslation();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const isCurrentMonth = selectedMonth === now.getMonth() + 1 && selectedYear === now.getFullYear();

  const goToPrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(y => y - 1);
    } else {
      setSelectedMonth(m => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (isCurrentMonth) return;
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(y => y + 1);
    } else {
      setSelectedMonth(m => m + 1);
    }
  };

  const userQuery = trpc.auth.me.useQuery();
  const statsQuery = trpc.receipts.stats.useQuery({ month: selectedMonth, year: selectedYear });
  const trendQuery = trpc.analytics.monthlyTrend.useQuery();
  const categoryQuery = trpc.analytics.categoryBreakdown.useQuery({ month: selectedMonth, year: selectedYear });

  if (userQuery.isLoading || statsQuery.isLoading || trendQuery.isLoading || categoryQuery.isLoading) {
    return <UserPortalLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div></UserPortalLayout>;
  }

  const currentUser = userQuery.data;
  const userCurrency = currentUser?.currency ?? 'JPY';
  const stats = statsQuery.data;
  const monthlyTrend = trendQuery.data ?? [];
  const categoryBreakdown = categoryQuery.data ?? [];

  const totalSpend = stats?.monthlySpend ?? 0;
  const monthReceipts = stats?.monthlyReceipts ?? 0;
  const lastMonthSpend = stats?.lastMonthSpend ?? 0;
  const categoriesCount = categoryBreakdown.length;

  // Compute percentage change
  const spendChange = lastMonthSpend > 0
    ? Math.round(((totalSpend - lastMonthSpend) / lastMonthSpend) * 100)
    : totalSpend > 0 ? 100 : 0;

  // Prepare pie chart data (use amount as value for the donut)
  const spendByCategory = categoryBreakdown.map((c, i) => ({
    name: translateCategory(c.name),
    value: c.amount,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  // Category bar chart
  const categoryBar = categoryBreakdown.map(c => ({
    category: translateCategory(c.name),
    amount: c.amount,
  }));

  // Top merchants: derive from category breakdown (we don't have a separate endpoint)
  // We'll show category breakdown as the "top" items instead
  const topItems = categoryBreakdown.slice(0, 5).map(c => ({
    name: translateCategory(c.name),
    amount: c.amount,
  }));
  const maxTopAmount = topItems.length > 0 ? topItems[0].amount : 1;

  // Selected month name
  const monthName = new Date(selectedYear, selectedMonth - 1).toLocaleString(i18n.language, { month: 'long' });
  const year = selectedYear;

  return (
    <UserPortalLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
          {t('portalInsights.title')}
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">{t('portalInsights.subtitle')}</p>
      </div>

      {/* Month navigator */}
      <div className="rs-card p-4 mb-6 flex items-center justify-center gap-4">
        <button
          onClick={goToPrevMonth}
          className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center min-w-[120px]">
          <p className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{monthName}</p>
          <p className="text-muted-foreground text-xs">{year}</p>
        </div>
        <button
          onClick={goToNextMonth}
          disabled={isCurrentMonth}
          className={`w-8 h-8 rounded-full bg-muted flex items-center justify-center transition-colors ${
            isCurrentMonth ? 'text-muted-foreground/30 cursor-not-allowed' : 'text-muted-foreground hover:bg-primary hover:text-white'
          }`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Big spend number */}
      <div className="rs-card p-6 mb-6 text-center">
        <p className="text-5xl font-bold rs-amount" style={{ color: 'var(--rs-purple)', fontFamily: 'var(--font-display)' }}>
          {formatAmount(totalSpend, userCurrency)}
        </p>
        <p className="text-muted-foreground text-sm mt-1">{t('portalInsights.totalSpend')}</p>
        <div className="flex justify-center gap-6 mt-4">
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{monthReceipts}</p>
            <p className="text-xs text-muted-foreground">{t('common.receipts')}</p>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{categoriesCount}</p>
            <p className="text-xs text-muted-foreground">{t('portalHome.categories')}</p>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <p className={`text-lg font-bold ${spendChange > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
              {spendChange > 0 ? '\u2191' : spendChange < 0 ? '\u2193' : ''} {Math.abs(spendChange)}%
            </p>
            <p className="text-xs text-muted-foreground">{t('portalInsights.vsLastMonth')}</p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Spending trend */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('portalInsights.sixMonthTrend')}</h3>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7B5EA7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7B5EA7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(v: number) => [formatAmount(v, userCurrency), t('portalInsights.spend')]}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="total" stroke="#7B5EA7" strokeWidth={2.5}
                  fill="url(#trendGrad)" dot={{ fill: '#7B5EA7', r: 4 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending by category donut */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('portalInsights.spendByCategory')}</h3>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={spendByCategory}
                  cx="50%" cy="50%"
                  innerRadius={60} outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {spendByCategory.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => [formatAmount(v, userCurrency), t('portalInsights.spend')]}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category bar chart + top categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category bar */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('portalInsights.spendByCategoryBar')}</h3>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBar} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#888' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(v: number) => [formatAmount(v, userCurrency), t('portalInsights.spend')]}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {categoryBar.map((_entry, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top categories */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('portalInsights.topCategories')}</h3>
          <div className="space-y-3">
            {topItems.map((m, i) => {
              const pct = Math.round((m.amount / maxTopAmount) * 100);
              return (
                <div key={m.name}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                            style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}>
                        {i + 1}
                      </span>
                      <span className="font-medium truncate max-w-[140px]">{m.name}</span>
                    </div>
                    <span className="font-bold rs-amount text-emerald-600">{formatAmount(m.amount, userCurrency)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </UserPortalLayout>
  );
}
