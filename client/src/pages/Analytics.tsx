import DashboardLayout from '@/components/DashboardLayout';
import {
  members, monthlyTrend, categoryBreakdown, formatAmount
} from '@/lib/data';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const PURPLE = '#7B5EA7';
const TEAL   = '#14b8a6';

export default function Analytics() {
  const activeMembers = members.filter(m => m.status === 'active');
  const sorted = [...activeMembers].sort((a, b) => b.monthlySpend - a.monthlySpend);
  const totalSpend = activeMembers.reduce((s, m) => s + m.monthlySpend, 0);

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Analytics</h1>
        <p className="text-muted-foreground text-sm mt-0.5">February 2026 · All team members</p>
      </div>

      {/* Monthly trend */}
      <div className="rs-card p-5 mb-6">
        <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Monthly Spending Trend</h3>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={monthlyTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="teamGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={PURPLE} stopOpacity={0.25} />
                <stop offset="95%" stopColor={PURPLE} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="personalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={TEAL} stopOpacity={0.25} />
                <stop offset="95%" stopColor={TEAL} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false}
              tickFormatter={v => `¥${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 10, fontSize: 12 }}
              formatter={(v: number) => [`¥${v.toLocaleString()}`, '']}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="team" name="Team Total" stroke={PURPLE} fill="url(#teamGrad)" strokeWidth={2} dot={false} />
            <Area type="monotone" dataKey="personal" name="Personal" stroke={TEAL} fill="url(#personalGrad)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Category breakdown */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Spending by Category</h3>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                  dataKey="value" paddingAngle={3}>
                  {categoryBreakdown.map((entry, i) => (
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
              {categoryBreakdown.map(cat => (
                <div key={cat.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                  <span className="text-sm flex-1">{cat.name}</span>
                  <span className="text-sm font-semibold rs-amount">{cat.value}%</span>
                  <span className="text-xs text-muted-foreground rs-amount">{formatAmount(cat.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top spenders */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Top Spenders</h3>
          <div className="space-y-3">
            {sorted.map((member, i) => {
              const pct = totalSpend > 0 ? (member.monthlySpend / totalSpend) * 100 : 0;
              return (
                <div key={member.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                  <div className={`w-8 h-8 rounded-full ${member.color} flex items-center justify-center flex-shrink-0`}>
                    <span className="text-white text-xs font-bold">{member.initials}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate">{member.name}</span>
                      <span className="text-sm font-bold rs-amount text-emerald-600 ml-2">{formatAmount(member.monthlySpend)}</span>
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
        <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Receipt Count by Member</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={activeMembers.map(m => ({ name: m.name.split(' ')[0], count: m.receiptCount, pending: m.pendingCount }))}
            margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--color-muted-foreground)' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 10, fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="count" name="Total" fill={PURPLE} radius={[4, 4, 0, 0]} />
            <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardLayout>
  );
}
