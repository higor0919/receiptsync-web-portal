import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { members, ROLE_COLORS, STATUS_COLORS, formatAmount, type Member } from '@/lib/data';
import { Search, UserPlus, Mail, MoreVertical, Shield, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

function RoleBadge({ role }: { role: Member['role'] }) {
  const c = ROLE_COLORS[role];
  return <span className={`rs-badge ${c.bg} ${c.text}`}>{role.charAt(0).toUpperCase() + role.slice(1)}</span>;
}

function StatusBadge({ status }: { status: Member['status'] }) {
  const c = STATUS_COLORS[status];
  return <span className={`rs-badge ${c.bg} ${c.text}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>;
}

function MemberDetailPanel({ member, onClose }: { member: Member; onClose: () => void }) {
  return (
    <div className="w-80 flex-shrink-0 rs-card p-6 flex flex-col gap-5 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>Member Detail</h3>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Avatar + info */}
      <div className="flex flex-col items-center gap-3 py-2">
        <div className={`w-16 h-16 rounded-full ${member.color} flex items-center justify-center`}>
          <span className="text-white text-xl font-bold">{member.initials}</span>
        </div>
        <div className="text-center">
          <p className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{member.name}</p>
          <p className="text-sm text-muted-foreground">{member.email}</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <RoleBadge role={member.role} />
            <StatusBadge status={member.status} />
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Receipts', value: member.receiptCount.toString(), color: 'text-primary' },
          { label: 'This Month', value: formatAmount(member.monthlySpend), color: 'text-emerald-600' },
          { label: 'Pending', value: member.pendingCount.toString(), color: 'text-amber-600' },
        ].map(s => (
          <div key={s.label} className="bg-muted/50 rounded-xl p-3 text-center">
            <p className={`font-bold text-sm rs-amount ${s.color}`} style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="text-sm text-muted-foreground">
        Member since <span className="font-medium text-foreground">{member.joinedAt}</span>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 mt-auto">
        <button
          onClick={() => toast.info('Role change coming soon')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
        >
          <Shield className="w-4 h-4" /> Change Role
        </button>
        <button
          onClick={() => toast.info('Message feature coming soon')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-muted text-foreground text-sm font-medium hover:bg-muted/70 transition-colors"
        >
          <Mail className="w-4 h-4" /> Send Message
        </button>
        {member.role !== 'owner' && (
          <button
            onClick={() => toast.error('Remove member coming soon')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Remove Member
          </button>
        )}
      </div>
    </div>
  );
}

export default function Members() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const filtered = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'all' || m.role === roleFilter;
    const matchStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Members</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{members.length} total · {members.filter(m => m.status === 'active').length} active</p>
        </div>
        <button
          onClick={() => toast.info('Invite member coming soon')}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <UserPlus className="w-4 h-4" /> Invite Member
        </button>
      </div>

      <div className="flex gap-6">
        {/* Table area */}
        <div className="flex-1 min-w-0 rs-card overflow-hidden">
          {/* Filters */}
          <div className="flex items-center gap-3 p-4 border-b border-border/40 flex-wrap">
            <div className="relative flex items-center flex-1 min-w-[200px]">
              <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search members..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All Roles</option>
              <option value="owner">Owner</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="member">Member</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  {['Member', 'Role', 'Status', 'Receipts', 'Monthly Spend', 'Joined', ''].map(h => (
                    <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(member => (
                  <tr
                    key={member.id}
                    className={`border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer
                      ${selectedMember?.id === member.id ? 'bg-primary/5' : ''}`}
                    onClick={() => setSelectedMember(member.id === selectedMember?.id ? null : member)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full ${member.color} flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white text-xs font-bold">{member.initials}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4"><RoleBadge role={member.role} /></td>
                    <td className="py-3 px-4"><StatusBadge status={member.status} /></td>
                    <td className="py-3 px-4 text-sm font-semibold rs-amount">{member.receiptCount}</td>
                    <td className="py-3 px-4 text-sm font-semibold rs-amount text-emerald-600">{formatAmount(member.monthlySpend)}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{member.joinedAt}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={e => { e.stopPropagation(); toast.info('More options coming soon'); }}
                        className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">No members found.</div>
            )}
          </div>
        </div>

        {/* Detail panel */}
        {selectedMember && (
          <MemberDetailPanel member={selectedMember} onClose={() => setSelectedMember(null)} />
        )}
      </div>
    </DashboardLayout>
  );
}
