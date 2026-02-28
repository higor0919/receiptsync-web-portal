import DashboardLayout from '@/components/DashboardLayout';
import {
  org, members, receipts, formatAmount, getSpendChange,
  ROLE_COLORS, STATUS_COLORS, CATEGORY_COLORS, type Receipt
} from '@/lib/data';
import {
  Users, Receipt as ReceiptIcon, TrendingUp, Clock,
  ArrowUpRight, ArrowDownRight, Building2
} from 'lucide-react';

function KpiCard({
  label, value, sub, icon: Icon, iconBg, valueColor, trend
}: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; iconBg: string; valueColor: string;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <div className="rs-card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${valueColor}`} />
        </div>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-semibold px-2 py-1 rounded-full
            ${trend.positive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
            {trend.positive
              ? <ArrowUpRight className="w-3 h-3" />
              : <ArrowDownRight className="w-3 h-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <p className={`text-2xl font-bold rs-amount ${valueColor}`} style={{ fontFamily: 'var(--font-display)' }}>
        {value}
      </p>
      <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
  return (
    <span className={`rs-badge ${colors.bg} ${colors.text}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function CategoryBadge({ category }: { category: string }) {
  const colors = CATEGORY_COLORS[category] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
  return (
    <span className={`rs-badge ${colors.bg} ${colors.text}`}>{category}</span>
  );
}

function ReceiptRow({ receipt }: { receipt: Receipt }) {
  return (
    <tr className="border-b border-border/30 hover:bg-muted/30 transition-colors">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg ${receipt.memberColor} flex items-center justify-center flex-shrink-0`}>
            <span className="text-white text-xs font-bold">{receipt.memberInitials}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{receipt.memberName}</p>
          </div>
        </div>
      </td>
      <td className="py-3 px-4 text-sm font-medium">{receipt.merchant}</td>
      <td className="py-3 px-4"><CategoryBadge category={receipt.category} /></td>
      <td className="py-3 px-4 text-sm font-semibold rs-amount text-emerald-600">
        {formatAmount(receipt.amount, receipt.currency)}
      </td>
      <td className="py-3 px-4 text-sm text-muted-foreground">{receipt.date}</td>
      <td className="py-3 px-4"><StatusBadge status={receipt.status} /></td>
    </tr>
  );
}

export default function Home() {
  const spendChange = getSpendChange(org.monthlySpend, org.lastMonthSpend);
  const activeMembers = members.filter(m => m.status === 'active');

  return (
    <DashboardLayout>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
          Good morning, Higor
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">Here's what's happening with your organization today.</p>
      </div>

      {/* Org banner */}
      <div
        className="rounded-2xl p-6 mb-6 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #7B5EA7 0%, #4A3570 100%)' }}
      >
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)'
        }} />
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{org.name}</h2>
              <p className="text-white/70 text-sm">{org.plan} Plan · {org.memberCount} Members</p>
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            {[
              { label: 'Receipts', value: org.totalReceipts },
              { label: 'This Month', value: formatAmount(org.monthlySpend) },
              { label: 'Pending', value: org.pendingReceipts },
            ].map(stat => (
              <div key={stat.label} className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center min-w-[80px]">
                <p className="text-lg font-bold rs-amount" style={{ fontFamily: 'var(--font-display)' }}>{stat.value}</p>
                <p className="text-white/70 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Total Members" value={org.memberCount.toString()}
          sub="+2 this month"
          icon={Users} iconBg="bg-purple-100" valueColor="text-purple-700"
          trend={{ value: '+2', positive: true }}
        />
        <KpiCard
          label="Total Receipts" value={org.totalReceipts.toString()}
          sub="+23 this week"
          icon={ReceiptIcon} iconBg="bg-orange-100" valueColor="text-orange-600"
          trend={{ value: '+23', positive: true }}
        />
        <KpiCard
          label="Monthly Spend" value={formatAmount(org.monthlySpend)}
          sub={`vs last: ${formatAmount(org.lastMonthSpend)}`}
          icon={TrendingUp} iconBg="bg-emerald-100" valueColor="text-emerald-600"
          trend={{ value: spendChange.pct, positive: spendChange.positive }}
        />
        <KpiCard
          label="Pending Approval" value={org.pendingReceipts.toString()}
          sub="Needs review"
          icon={Clock} iconBg="bg-amber-100" valueColor="text-amber-600"
        />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Receipts table */}
        <div className="xl:col-span-2 rs-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
              Recent Receipts
            </h3>
            <a href="/receipts" className="text-xs text-primary font-medium hover:underline">View all</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Member</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Merchant</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Category</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Amount</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
                  <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map(r => <ReceiptRow key={r.id} receipt={r} />)}
              </tbody>
            </table>
          </div>
        </div>

        {/* Team Members sidebar */}
        <div className="rs-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
            <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
              Team Members
            </h3>
            <a href="/members" className="text-xs text-primary font-medium hover:underline">Manage</a>
          </div>
          <div className="divide-y divide-border/30">
            {activeMembers.map(member => (
              <div key={member.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                <div className={`w-9 h-9 rounded-full ${member.color} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-white text-xs font-bold">{member.initials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{member.name}</p>
                  <span className={`rs-badge text-xs ${ROLE_COLORS[member.role].bg} ${ROLE_COLORS[member.role].text}`}>
                    {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                  </span>
                </div>
                <span className="text-sm font-semibold rs-amount text-muted-foreground">{member.receiptCount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
