import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { trpc } from '@/lib/trpc';
import { useTranslation } from 'react-i18next';
import { Search, UserPlus, Mail, MoreVertical, Shield, Trash2, X, Loader2, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatAmount } from '@/lib/currencies';

const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  owner: { bg: 'bg-purple-100', text: 'text-purple-700' },
  admin: { bg: 'bg-blue-100', text: 'text-blue-700' },
  manager: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  member: { bg: 'bg-gray-100', text: 'text-gray-600' },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  pending: { bg: 'bg-amber-100', text: 'text-amber-700' },
  rejected: { bg: 'bg-red-100', text: 'text-red-600' },
  active: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  inactive: { bg: 'bg-gray-100', text: 'text-gray-500' },
};

function RoleBadge({ role }: { role: string }) {
  const c = ROLE_COLORS[role] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
  return <span className={`rs-badge ${c.bg} ${c.text}`}>{role.charAt(0).toUpperCase() + role.slice(1)}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_COLORS[status] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
  return <span className={`rs-badge ${c.bg} ${c.text}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>;
}

function SendMessageModal({ member, onClose }: {
  member: any;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const utils = trpc.useUtils();

  const sendMutation = trpc.members.sendMessage.useMutation({
    onSuccess: () => {
      toast.success(t('adminMembers.messageSent', 'Message sent successfully'));
      onClose();
    },
    onError: (err) => {
      toast.error(err.message || t('adminMembers.messageFailed', 'Failed to send message'));
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-2xl p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{t('adminMembers.sendMessage')}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.to', 'To')}</label>
            <input
              type="email"
              value={member.email}
              readOnly
              className="w-full px-3 py-2 text-sm bg-muted/30 border border-border/40 rounded-lg text-muted-foreground cursor-not-allowed"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.subject', 'Subject')}</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder={t('adminMembers.subjectPlaceholder', 'Enter subject...')}
              className="w-full px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.messageBody', 'Message')}</label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={t('adminMembers.messagePlaceholder', 'Type your message...')}
              rows={5}
              className="w-full px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>
          <button
            onClick={() => sendMutation.mutate({ memberId: member.id, subject, message })}
            disabled={!subject.trim() || !message.trim() || sendMutation.isPending}
            className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {sendMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : t('adminMembers.send', 'Send')}
          </button>
        </div>
      </div>
    </div>
  );
}

function MemberDetailPanel({ member, onClose, onRoleChange, onRemove, onSendMessage }: {
  member: any;
  onClose: () => void;
  onRoleChange: (memberId: number, role: string) => void;
  onRemove: (memberId: number) => void;
  onSendMessage: (member: any) => void;
}) {
  const { t } = useTranslation();
  const [showRolePicker, setShowRolePicker] = useState(false);
  const allRoles = ['admin', 'manager', 'member'];
  const availableRoles = allRoles.filter(r => r !== member.role);

  return (
    <div className="w-80 flex-shrink-0 rs-card p-6 flex flex-col gap-5 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('adminMembers.memberDetail')}</h3>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      {/* Avatar + info */}
      <div className="flex flex-col items-center gap-3 py-2">
        <div className={`w-16 h-16 rounded-full bg-violet-500 flex items-center justify-center`}>
          <span className="text-white text-xl font-bold">{member.initials}</span>
        </div>
        <div className="text-center">
          <p className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{member.name}</p>
          <p className="text-sm text-muted-foreground">{member.email}</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <RoleBadge role={member.role} />
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: t('common.receipts'), value: (member.receiptCount ?? 0).toString(), color: 'text-primary' },
          { label: t('common.thisMonth'), value: formatAmount(member.monthlySpend ?? 0), color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="bg-muted/50 rounded-xl p-3 text-center">
            <p className={`font-bold text-sm rs-amount ${s.color}`} style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="text-sm text-muted-foreground">
        {t('adminMembers.memberSince')} <span className="font-medium text-foreground">{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : ''}</span>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 mt-auto">
        {member.role !== 'owner' && (
          <div className="relative">
            <button
              onClick={() => setShowRolePicker(!showRolePicker)}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
            >
              <Shield className="w-4 h-4" /> {t('adminMembers.changeRole')}
            </button>
            {showRolePicker && (
              <div className="absolute left-0 right-0 mt-1 bg-card border border-border/40 rounded-lg shadow-lg overflow-hidden z-10">
                {availableRoles.map(role => (
                  <button
                    key={role}
                    onClick={() => {
                      onRoleChange(member.id, role);
                      setShowRolePicker(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <RoleBadge role={role} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <button
          onClick={() => onSendMessage(member)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-muted text-foreground text-sm font-medium hover:bg-muted/70 transition-colors"
        >
          <Mail className="w-4 h-4" /> {t('adminMembers.sendMessage')}
        </button>
        {member.role !== 'owner' && (
          <button
            onClick={() => {
              if (window.confirm(t('adminMembers.removeConfirm'))) {
                onRemove(member.id);
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> {t('adminMembers.removeMember')}
          </button>
        )}
      </div>
    </div>
  );
}

function InviteModal({ onClose, onSubmit, isLoading }: {
  onClose: () => void;
  onSubmit: (data: { email: string; role: string; department?: string }) => void;
  isLoading: boolean;
}) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [department, setDepartment] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-2xl p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg" style={{ fontFamily: 'var(--font-display)' }}>{t('adminMembers.inviteTitle')}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.inviteEmail')}</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="w-full px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.inviteRole')}</label>
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="admin">{t('adminMembers.admin')}</option>
              <option value="manager">{t('adminMembers.manager')}</option>
              <option value="member">{t('adminMembers.member')}</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">{t('adminMembers.inviteDepartment')}</label>
            <input
              type="text"
              value={department}
              onChange={e => setDepartment(e.target.value)}
              placeholder="Engineering, Marketing, etc."
              className="w-full px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <button
            onClick={() => onSubmit({ email, role, department: department || undefined })}
            disabled={!email || isLoading}
            className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : t('adminMembers.inviteSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Members() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [messageTarget, setMessageTarget] = useState<any | null>(null);

  const membersQuery = trpc.members.list.useQuery({
    role: roleFilter !== 'all' ? roleFilter : undefined,
    search: search || undefined,
  });
  const utils = trpc.useUtils();
  const updateRoleMutation = trpc.members.updateRole.useMutation({
    onSuccess: () => {
      toast.success(t('adminMembers.roleUpdated'));
      utils.members.list.invalidate();
    },
    onError: () => {
      toast.error(t('adminMembers.roleUpdateFailed'));
    },
  });

  const removeMemberMutation = trpc.members.removeMember.useMutation({
    onSuccess: () => {
      toast.success(t('adminMembers.memberRemoved'));
      utils.members.list.invalidate();
      setSelectedMember(null);
    },
    onError: (err) => {
      toast.error(err.message || t('adminMembers.removeFailed'));
    },
  });

  const inviteMutation = trpc.members.invite.useMutation({
    onSuccess: () => {
      toast.success(t('adminMembers.inviteSent'));
      setShowInviteModal(false);
      utils.members.listInvites.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || t('adminMembers.inviteFailed'));
    },
  });

  const invitesQuery = trpc.members.listInvites.useQuery();

  const cancelInviteMutation = trpc.members.cancelInvite.useMutation({
    onSuccess: () => {
      toast.success('Invite cancelled');
      utils.members.listInvites.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to cancel invite');
    },
  });

  if (membersQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  const members = membersQuery.data ?? [];

  const filtered = members.filter((m: any) => {
    const matchStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchStatus;
  });

  const handleRoleChange = (memberId: number, role: string) => {
    updateRoleMutation.mutate({ memberId, role: role as "admin" | "manager" | "member" });
  };

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{t('adminMembers.title')}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t('adminMembers.totalCount', { count: members.length })}</p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          <UserPlus className="w-4 h-4" /> {t('adminMembers.inviteMember')}
        </button>
      </div>

      {/* Pending Invites */}
      {(invitesQuery.data?.length ?? 0) > 0 && (
        <div className="mb-6 rs-card overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-border/40 bg-muted/30">
            <Clock className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-foreground">Pending Invites</h3>
            <span className="text-xs text-muted-foreground">({invitesQuery.data!.length})</span>
          </div>
          <div className="divide-y divide-border/30">
            {invitesQuery.data!.map((inv: any) => (
              <div key={inv.id} className={`flex items-center gap-4 px-4 py-3 ${inv.isExpired ? 'opacity-50' : ''}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{inv.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Invited by {inv.inviterName} &middot; Expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <RoleBadge role={inv.role} />
                {inv.isExpired && (
                  <span className="rs-badge bg-red-100 text-red-600">Expired</span>
                )}
                <button
                  onClick={() => {
                    if (window.confirm(`Cancel invite for ${inv.email}?`)) {
                      cancelInviteMutation.mutate({ inviteId: inv.id });
                    }
                  }}
                  disabled={cancelInviteMutation.isPending}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                  title="Cancel invite"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-6">
        {/* Table area */}
        <div className="flex-1 min-w-0 rs-card overflow-hidden">
          {/* Filters */}
          <div className="flex items-center gap-3 p-4 border-b border-border/40 flex-wrap">
            <div className="relative flex items-center flex-1 min-w-[200px]">
              <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={t('adminMembers.searchPlaceholder')}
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
              <option value="all">{t('adminMembers.allRoles')}</option>
              <option value="owner">{t('adminMembers.owner')}</option>
              <option value="admin">{t('adminMembers.admin')}</option>
              <option value="manager">{t('adminMembers.manager')}</option>
              <option value="member">{t('adminMembers.member')}</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t('adminMembers.allStatus')}</option>
              <option value="active">{t('adminMembers.active')}</option>
              <option value="pending">{t('adminMembers.pendingStatus')}</option>
              <option value="inactive">{t('adminMembers.inactive')}</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30">
                  {[
                    t('adminMembers.member'),
                    t('adminMembers.role'),
                    t('adminMembers.receipts'),
                    t('adminMembers.monthlySpend'),
                    t('adminMembers.joined'),
                    '',
                  ].map((h, i) => (
                    <th key={h || i} className="py-2.5 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((member: any) => (
                  <tr
                    key={member.id}
                    className={`border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer
                      ${selectedMember?.id === member.id ? 'bg-primary/5' : ''}`}
                    onClick={() => setSelectedMember(member.id === selectedMember?.id ? null : member)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full bg-violet-500 flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white text-xs font-bold">{member.initials}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4"><RoleBadge role={member.role} /></td>
                    <td className="py-3 px-4 text-sm font-semibold rs-amount">{member.receiptCount}</td>
                    <td className="py-3 px-4 text-sm font-semibold rs-amount text-emerald-600">{formatAmount(member.monthlySpend ?? 0)}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : ''}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={e => { e.stopPropagation(); toast.info(t('common.comingSoon')); }}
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
              <div className="py-12 text-center text-muted-foreground text-sm">{t('adminMembers.noMembers')}</div>
            )}
          </div>
        </div>

        {/* Detail panel */}
        {selectedMember && (
          <MemberDetailPanel
            member={selectedMember}
            onClose={() => setSelectedMember(null)}
            onRoleChange={handleRoleChange}
            onRemove={(memberId) => removeMemberMutation.mutate({ memberId })}
            onSendMessage={(m) => setMessageTarget(m)}
          />
        )}
      </div>

      {/* Invite modal */}
      {showInviteModal && (
        <InviteModal
          onClose={() => setShowInviteModal(false)}
          onSubmit={(data) => inviteMutation.mutate(data as any)}
          isLoading={inviteMutation.isPending}
        />
      )}

      {/* Send message modal */}
      {messageTarget && (
        <SendMessageModal
          member={messageTarget}
          onClose={() => setMessageTarget(null)}
        />
      )}
    </DashboardLayout>
  );
}
