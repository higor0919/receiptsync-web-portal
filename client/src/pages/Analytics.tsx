import DashboardLayout from '@/components/DashboardLayout';
import { trpc } from '@/lib/trpc';
import { useTranslation } from 'react-i18next';
import { translateCategory } from '@/lib/categoryTranslation';
import { Loader2 } from 'lucide-react';
import { formatAmount } from '@/lib/currencies';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const CHART_COLORS = ['#f97316', '#3b82f6', '#7b5ea7', '#22c55e', '#f59e0b', '#ec4899', '#9ca3af'];
const PURPLE = '#7B5EA7';

export default function Analytics() {
  const { t } = useTranslation();
  const orgQuery = trpc.org.info.useQuery();
  const monthlyTrendQuery = trpc.analytics.orgMonthlyTrend.useQuery({});
  const categoryQuery = trpc.analytics.orgCategoryBreakdown.useQuery();
  const topSpendersQuery = trpc.analytics.topSpenders.useQuery();
  const membersQuery = trpc.members.list.useQuery({});

  if (orgQuery.isLoading || monthlyTrendQuery.isLoading || categoryQuery.isLoading || topSpendersQuery.isLoading || membersQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  const monthlyTrend = monthlyTrendQuery.data ?? [];
  const categoryBreakdown = (categoryQuery.data ?? []).map((cat: any, i: number) => ({
    ...cat,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));
  const topSpenders = topSpendersQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const orgCurrency = orgQuery.data?.currency ?? 'JPY';
  const totalSpend = topSpenders.reduce((s: number, m: any) => s + (m.total ?? 0), 0);

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{t('adminAnalytics.title')}</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{orgQuery.data?.name ?? 'Organization'} · {t('adminAnalytics.allTeam')}</p>
      </div>

      {/* Monthly trend */}
      <div className="rs-card p-5 mb-6">
        <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('adminAnalytics.monthlyTrend')}</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={monthlyTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="teamGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={PURPLE} stopOpacity={0.25} />
                <stop offset="95%" stopColor={PURPLE} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false}
              tickFormatter={v => formatAmount(v / 1000, orgCurrency) + 'k'} />
            <Tooltip
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 10, fontSize: 12 }}
              formatter={(v: number) => [formatAmount(v, orgCurrency), '']}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="total" name={t('adminAnalytics.teamTotal')} stroke={PURPLE} fill="url(#teamGrad)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Category breakdown */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('adminAnalytics.spendByCategory')}</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                  dataKey="value" paddingAngle={3}>
                  {categoryBreakdown.map((entry: any, i: number) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 10, fontSize: 12 }}
                  formatter={(v: number) => [`${v}%`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {categoryBreakdown.map((cat: any) => (
                <div key={cat.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                  <span className="text-sm flex-1">{translateCategory(cat.name)}</span>
                  <span className="text-sm font-semibold rs-amount">{cat.value}%</span>
                  <span className="text-xs text-muted-foreground rs-amount">{formatAmount(cat.amount, orgCurrency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top spenders */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('adminAnalytics.topSpenders')}</h3>
          <div className="space-y-3">
            {topSpenders.map((spender: any, i: number) => {
              const pct = totalSpend > 0 ? ((spender.total ?? 0) / totalSpend) * 100 : 0;
              const initials = spender.name
                ? spender.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
                : '?';
              return (
                <div key={spender.userId} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                  <div className={`w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center flex-shrink-0`}>
                    <span className="text-white text-xs font-bold">{initials}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate">{spender.name}</span>
                      <span className="text-sm font-bold rs-amount text-emerald-600 ml-2">{formatAmount(spender.total ?? 0, orgCurrency)}</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, background: PURPLE }}
                      />
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground w-8 text-right">{pct.toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Member receipt count bar chart */}
      <div className="rs-card p-5">
        <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('adminAnalytics.receiptCount')}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={members.map((m: any) => ({ name: m.name?.split(' ')[0] ?? '?', count: m.receiptCount ?? 0 }))}
            margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 10, fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="count" name={t('adminAnalytics.total')} fill={PURPLE} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardLayout>
  );
}
