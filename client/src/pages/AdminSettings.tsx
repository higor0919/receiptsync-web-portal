import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { trpc } from '@/lib/trpc';
import { Building2, Bell, Shield, CreditCard, Trash2, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="rs-card p-6">
      <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border/40">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <h3 className="font-semibold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Toggle({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0
          ${checked ? 'bg-primary' : 'bg-muted'}`}
      >
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200
          ${checked ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

export default function AdminSettings() {
  const { t } = useTranslation();
  const orgQuery = trpc.org.info.useQuery();
  const meQuery = trpc.auth.me.useQuery();
  const utils = trpc.useUtils();
  const updateSettingsMutation = trpc.org.updateSettings.useMutation({
    onSuccess: () => {
      toast.success(t('adminSettings.saved'));
      utils.org.info.invalidate();
    },
    onError: () => {
      toast.error(t('adminSettings.saveFailed'));
    },
  });

  const deleteOrgMutation = trpc.org.deleteOrganization.useMutation({
    onSuccess: () => {
      toast.success(t('adminSettings.orgDeleted'));
      window.location.href = '/';
    },
    onError: (err) => toast.error(err.message),
  });

  const [orgName, setOrgName] = useState('');
  const [currency, setCurrency] = useState('');
  const [country, setCountry] = useState('');
  const [taxId, setTaxId] = useState('');

  // 8 org toggle states
  const [requireApproval, setRequireApproval] = useState(true);
  const [allowMemberDelete, setAllowMemberDelete] = useState(false);
  const [autoCategorize, setAutoCategorize] = useState(true);
  const [requireNotesThreshold, setRequireNotesThreshold] = useState(true);
  const [notifyNewReceipt, setNotifyNewReceipt] = useState(true);
  const [notifyMonthlyReport, setNotifyMonthlyReport] = useState(true);
  const [notifyBudgetAlerts, setNotifyBudgetAlerts] = useState(false);
  const [notifyNewMember, setNotifyNewMember] = useState(true);

  // Delete org dialog
  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [deleteOrgName, setDeleteOrgName] = useState('');

  useEffect(() => {
    if (orgQuery.data) {
      setOrgName(orgQuery.data.name ?? '');
      setCurrency(orgQuery.data.currency ?? '');
      setCountry(orgQuery.data.country ?? '');
      setTaxId(orgQuery.data.taxId ?? '');
      setRequireApproval(orgQuery.data.requireApproval ?? true);
      setAllowMemberDelete(orgQuery.data.allowMemberDelete ?? false);
      setAutoCategorize(orgQuery.data.autoCategorize ?? true);
      setRequireNotesThreshold(orgQuery.data.requireNotesThreshold ?? true);
      setNotifyNewReceipt(orgQuery.data.notifyNewReceipt ?? true);
      setNotifyMonthlyReport(orgQuery.data.notifyMonthlyReport ?? true);
      setNotifyBudgetAlerts(orgQuery.data.notifyBudgetAlerts ?? false);
      setNotifyNewMember(orgQuery.data.notifyNewMember ?? true);
    }
  }, [orgQuery.data]);

  if (orgQuery.isLoading || meQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  const org = orgQuery.data;

  const handleSave = () => {
    updateSettingsMutation.mutate({
      name: orgName,
      currency,
      country,
      taxId,
      requireApproval,
      allowMemberDelete,
      autoCategorize,
      requireNotesThreshold,
      notifyNewReceipt,
      notifyMonthlyReport,
      notifyBudgetAlerts,
      notifyNewMember,
    });
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>{t('adminSettings.title')}</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{t('adminSettings.subtitle')}</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Organization Profile */}
        <Section title={t('adminSettings.orgProfile')} icon={Building2}>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('adminSettings.orgName')}</label>
              <input
                type="text"
                value={orgName}
                onChange={e => setOrgName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('adminSettings.currency')}</label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
              >
                {SUPPORTED_CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('adminSettings.country')}</label>
              <input
                type="text"
                value={country}
                onChange={e => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('adminSettings.taxId')}</label>
              <input
                type="text"
                value={taxId}
                onChange={e => setTaxId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('adminSettings.plan')}</label>
              <div className="flex items-center gap-3 px-3 py-2.5 bg-muted/50 border border-border/40 rounded-lg">
                <span className="text-sm font-semibold text-primary">{org?.planType}</span>
                <span className="text-xs text-muted-foreground">· {org?.memberCount} {t('common.members').toLowerCase()}</span>
                <button
                  onClick={() => toast.info(t('common.comingSoon'))}
                  className="ml-auto text-xs text-primary font-semibold hover:underline"
                >
                  {t('adminSettings.upgrade')}
                </button>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={updateSettingsMutation.isPending}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {updateSettingsMutation.isPending ? t('common.saving') : t('adminSettings.saveChanges')}
            </button>
          </div>
        </Section>

        {/* Receipt Settings */}
        <Section title={t('adminSettings.receiptSettings')} icon={Shield}>
          <Toggle label={t('adminSettings.requireApproval')} description={t('adminSettings.requireApprovalDesc')} checked={requireApproval} onChange={setRequireApproval} />
          <Toggle label={t('adminSettings.allowDelete')} description={t('adminSettings.allowDeleteDesc')} checked={allowMemberDelete} onChange={setAllowMemberDelete} />
          <Toggle label={t('adminSettings.autoCategorize')} description={t('adminSettings.autoCategorizeDesc')} checked={autoCategorize} onChange={setAutoCategorize} />
          <Toggle label={t('adminSettings.requireNotes')} description={t('adminSettings.requireNotesDesc')} checked={requireNotesThreshold} onChange={setRequireNotesThreshold} />
        </Section>

        {/* Notifications */}
        <Section title={t('adminSettings.notificationsTitle')} icon={Bell}>
          <Toggle label={t('adminSettings.notifyNewReceipt')} description={t('adminSettings.notifyNewReceiptDesc')} checked={notifyNewReceipt} onChange={setNotifyNewReceipt} />
          <Toggle label={t('adminSettings.notifyMonthly')} description={t('adminSettings.notifyMonthlyDesc')} checked={notifyMonthlyReport} onChange={setNotifyMonthlyReport} />
          <Toggle label={t('adminSettings.notifyBudget')} description={t('adminSettings.notifyBudgetDesc')} checked={notifyBudgetAlerts} onChange={setNotifyBudgetAlerts} />
          <Toggle label={t('adminSettings.notifyMember')} description={t('adminSettings.notifyMemberDesc')} checked={notifyNewMember} onChange={setNotifyNewMember} />
        </Section>

        {/* Billing */}
        <Section title={t('adminSettings.billing')} icon={CreditCard}>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium">{t('adminSettings.currentPlan')}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{org?.planType} · {t('adminSettings.billedMonthly')}</p>
            </div>
            <span className="rs-badge bg-primary/10 text-primary font-semibold">{org?.planType}</span>
          </div>
          <div className="flex items-center justify-between py-3 border-t border-border/30">
            <div>
              <p className="text-sm font-medium">{t('adminSettings.nextBilling')}</p>
              <p className="text-xs text-muted-foreground mt-0.5">March 1, 2026</p>
            </div>
            <button
              onClick={() => toast.info(t('common.comingSoon'))}
              className="text-xs text-primary font-semibold hover:underline"
            >
              {t('adminSettings.manageBilling')}
            </button>
          </div>
        </Section>

        {/* Danger Zone */}
        <div className="rs-card p-6 border border-red-200">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-red-100">
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-red-500" />
            </div>
            <h3 className="font-semibold text-red-600" style={{ fontFamily: 'var(--font-display)' }}>{t('adminSettings.dangerZone')}</h3>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-red-700">{t('adminSettings.deleteOrg')}</p>
              <p className="text-xs text-red-500 mt-0.5">{t('adminSettings.deleteOrgDesc')}</p>
            </div>
            <button
              onClick={() => { setDeleteOrgName(''); setDeleteOrgOpen(true); }}
              className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-semibold hover:bg-red-100 transition-colors flex-shrink-0 ml-4"
            >
              {t('common.delete')}
            </button>
          </div>
        </div>
      </div>

      {/* Delete Organization AlertDialog */}
      <AlertDialog open={deleteOrgOpen} onOpenChange={setDeleteOrgOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('adminSettings.deleteOrg')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('adminSettings.deleteOrgConfirm')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <input
              type="text"
              placeholder={org?.name}
              value={deleteOrgName}
              onChange={(e) => setDeleteOrgName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-300"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteOrgMutation.mutate({ confirmName: deleteOrgName })}
              disabled={deleteOrgName !== org?.name || deleteOrgMutation.isPending}
              className="bg-red-500 hover:bg-red-600 text-white disabled:opacity-50"
            >
              {deleteOrgMutation.isPending ? t('common.deleting') : t('adminSettings.deleteOrg')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
