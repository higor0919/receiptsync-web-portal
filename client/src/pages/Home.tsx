import DashboardLayout from '@/components/DashboardLayout';
import {
  org, members, receipts, formatAmount, getSpendChange,
  ROLE_COLORS, STATUS_COLORS, CATEGORY_COLORS, type Receipt
} from '@/lib/data';
import {
  ArrowUpRight, ArrowDownRight, Building2
} from 'lucide-react';

// Premium custom SVG icons for KPI cards
function IconActiveMembers({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2 20c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="18" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M22 19c0-2.485-1.79-4.5-4-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="17.5" cy="17.5" r="3" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16.5 17.5l.8.8 1.6-1.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconTotalReceipts({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="2" width="16" height="20" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 18l2-2 2 2 2-2 2 2 2-2 2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="18" cy="18" r="4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16.5 18h3M18 16.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconMonthlySpend({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2 9h20" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 12.5V11M12 17v-1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M10.5 14h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 13h1M17 13h1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M18 16l1.5 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconPendingApproval({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="9" y="3" width="6" height="4" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.5" cy="16.5" r="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16.5 15v1.8l1 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 11h4M8 14h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function KpiCard({
  label, value, sub, icon: Icon, iconBg, iconColor, accentBar, trend
}: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; iconBg: string; iconColor: string; accentBar: string;
  trend?: { value: string; positive: boolean };
}) {
  return (
    <div className="rs-card p-5 relative overflow-hidden group hover:shadow-md transition-shadow duration-200">
      {/* Accent bar on left edge */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${accentBar}`} />
      <div className="flex items-start justify-between mb-4">
        {/* Icon with layered background */}
        <div className="relative">
          <div className={`w-12 h-12 rounded-2xl ${iconBg} flex items-center justify-center shadow-sm`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
        </div>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-bold px-2.5 py-1 rounded-full
            ${trend.positive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
            {trend.positive
              ? <ArrowUpRight className="w-3 h-3" />
              : <ArrowDownRight className="w-3 h-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <p className={`text-2xl font-bold rs-amount ${iconColor}`} style={{ fontFamily: 'var(--font-display)' }}>
        {value}
      </p>
      <p className="text-sm font-medium text-foreground/80 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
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
          label="Active Members" value={org.memberCount.toString()}
          sub="+2 joined this month"
          icon={IconActiveMembers}
          iconBg="bg-violet-100" iconColor="text-violet-700" accentBar="bg-violet-500"
          trend={{ value: '+2', positive: true }}
        />
        <KpiCard
          label="Total Receipts" value={org.totalReceipts.toString()}
          sub="+23 this week"
          icon={IconTotalReceipts}
          iconBg="bg-orange-100" iconColor="text-orange-600" accentBar="bg-orange-500"
          trend={{ value: '+23', positive: true }}
        />
        <KpiCard
          label="This Month" value={formatAmount(org.monthlySpend)}
          sub={`vs last: ${formatAmount(org.lastMonthSpend)}`}
          icon={IconMonthlySpend}
          iconBg="bg-emerald-100" iconColor="text-emerald-700" accentBar="bg-emerald-500"
          trend={{ value: spendChange.pct, positive: spendChange.positive }}
        />
        <KpiCard
          label="Pending Approval" value={org.pendingReceipts.toString()}
          sub="Awaiting review"
          icon={IconPendingApproval}
          iconBg="bg-amber-100" iconColor="text-amber-700" accentBar="bg-amber-500"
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
