import UserPortalLayout from '@/components/UserPortalLayout';
import {
  userReceipts, monthlyTrend, spendByCategory,
  formatJPY, CATEGORY_COLORS
} from '@/lib/userData';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const topMerchants = Object.entries(
  userReceipts.reduce((acc, r) => {
    acc[r.merchant] = (acc[r.merchant] || 0) + r.amount;
    return acc;
  }, {} as Record<string, number>)
)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, amount]) => ({ name, amount }));

const categoryBar = Object.entries(
  userReceipts.reduce((acc, r) => {
    acc[r.category] = (acc[r.category] || 0) + r.amount;
    return acc;
  }, {} as Record<string, number>)
).map(([category, amount]) => ({ category, amount }));

export default function PortalInsights() {
  const totalSpend = userReceipts.reduce((s, r) => s + r.amount, 0);

  return (
    <UserPortalLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
          Expense Analysis
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your personal spending breakdown and trends.</p>
      </div>

      {/* Month navigator (static display) */}
      <div className="rs-card p-4 mb-6 flex items-center justify-center gap-4">
        <button className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-white transition-colors text-lg font-bold">‹</button>
        <div className="text-center">
          <p className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>February</p>
          <p className="text-muted-foreground text-xs">2026</p>
        </div>
        <button className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-white transition-colors text-lg font-bold">›</button>
      </div>

      {/* Big spend number */}
      <div className="rs-card p-6 mb-6 text-center">
        <p className="text-5xl font-bold rs-amount" style={{ color: 'var(--rs-purple)', fontFamily: 'var(--font-display)' }}>
          {formatJPY(totalSpend)}
        </p>
        <p className="text-muted-foreground text-sm mt-1">Total spend this month</p>
        <div className="flex justify-center gap-6 mt-4">
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{userReceipts.length}</p>
            <p className="text-xs text-muted-foreground">Total Receipts</p>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{new Set(userReceipts.map(r => r.category)).size}</p>
            <p className="text-xs text-muted-foreground">Categories</p>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <p className="text-lg font-bold text-red-500">↑ 4813%</p>
            <p className="text-xs text-muted-foreground">vs last month</p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Spending trend */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>6-Month Trend</h3>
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
                  formatter={(v: number) => [formatJPY(v), 'Spend']}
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
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Spending by Category</h3>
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
                  formatter={(v: number) => [formatJPY(v), 'Spend']}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category bar chart + top merchants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category bar */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Spend by Category</h3>
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBar} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#888' }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(v: number) => [formatJPY(v), 'Spend']}
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {categoryBar.map((entry, i) => {
                    const colors = Object.values(CATEGORY_COLORS);
                    const colorSet = colors[i % colors.length];
                    const hex = colorSet.bg.replace('bg-', '');
                    const colorMap: Record<string, string> = {
                      'orange-100': '#F97316', 'violet-100': '#7B5EA7',
                      'emerald-100': '#22C55E', 'blue-100': '#3B82F6',
                      'amber-100': '#F59E0B', 'teal-100': '#14B8A6',
                    };
                    return <Cell key={i} fill={colorMap[hex] || '#7B5EA7'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top merchants */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Top Merchants</h3>
          <div className="space-y-3">
            {topMerchants.map((m, i) => {
              const maxAmt = topMerchants[0].amount;
              const pct = Math.round((m.amount / maxAmt) * 100);
              const colors = ['#7B5EA7', '#F97316', '#22C55E', '#3B82F6', '#F59E0B'];
              return (
                <div key={m.name}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                            style={{ background: colors[i] }}>
                        {i + 1}
                      </span>
                      <span className="font-medium truncate max-w-[140px]">{m.name}</span>
                    </div>
                    <span className="font-bold rs-amount text-emerald-600">{formatJPY(m.amount)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: colors[i] }} />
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
