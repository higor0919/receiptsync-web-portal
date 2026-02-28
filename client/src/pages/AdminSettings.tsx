import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { org } from '@/lib/data';
import { Building2, Bell, Shield, CreditCard, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';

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

function Toggle({ label, description, defaultChecked = false }: { label: string; description?: string; defaultChecked?: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => setChecked(!checked)}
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
  const [orgName, setOrgName] = useState(org.name);

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Manage your organization preferences</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Organization Profile */}
        <Section title="Organization Profile" icon={Building2}>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-1.5">Organization Name</label>
              <input
                type="text"
                value={orgName}
                onChange={e => setOrgName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">Plan</label>
              <div className="flex items-center gap-3 px-3 py-2.5 bg-muted/50 border border-border/40 rounded-lg">
                <span className="text-sm font-semibold text-primary">{org.plan}</span>
                <span className="text-xs text-muted-foreground">· {org.memberCount} members</span>
                <button
                  onClick={() => toast.info('Plan upgrade coming soon')}
                  className="ml-auto text-xs text-primary font-semibold hover:underline"
                >
                  Upgrade
                </button>
              </div>
            </div>
            <button
              onClick={() => toast.success('Organization profile saved')}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </Section>

        {/* Receipt Settings */}
        <Section title="Receipt Settings" icon={Shield}>
          <Toggle label="Require receipt approval" description="Managers must approve member receipts before they are finalized" defaultChecked={true} />
          <Toggle label="Allow members to delete receipts" description="Members can delete their own submitted receipts" />
          <Toggle label="Auto-categorize receipts" description="Use AI to automatically categorize receipt types" defaultChecked={true} />
          <Toggle label="Require notes for expenses over ¥5,000" description="Members must add a note for large expenses" defaultChecked={true} />
        </Section>

        {/* Notifications */}
        <Section title="Notifications" icon={Bell}>
          <Toggle label="New receipt submitted" description="Notify admins when a member submits a receipt" defaultChecked={true} />
          <Toggle label="Monthly spend report" description="Send a monthly summary email to all admins" defaultChecked={true} />
          <Toggle label="Budget threshold alerts" description="Alert when team spend exceeds 80% of budget" />
          <Toggle label="New member joined" description="Notify when a pending invite is accepted" defaultChecked={true} />
        </Section>

        {/* Billing */}
        <Section title="Billing" icon={CreditCard}>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium">Current Plan</p>
              <p className="text-xs text-muted-foreground mt-0.5">Corporate · Billed monthly</p>
            </div>
            <span className="rs-badge bg-primary/10 text-primary font-semibold">{org.plan}</span>
          </div>
          <div className="flex items-center justify-between py-3 border-t border-border/30">
            <div>
              <p className="text-sm font-medium">Next billing date</p>
              <p className="text-xs text-muted-foreground mt-0.5">March 1, 2026</p>
            </div>
            <button
              onClick={() => toast.info('Billing portal coming soon')}
              className="text-xs text-primary font-semibold hover:underline"
            >
              Manage Billing
            </button>
          </div>
        </Section>

        {/* Danger Zone */}
        <div className="rs-card p-6 border border-red-200">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-red-100">
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-red-500" />
            </div>
            <h3 className="font-semibold text-red-600" style={{ fontFamily: 'var(--font-display)' }}>Danger Zone</h3>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-red-700">Delete Organization</p>
              <p className="text-xs text-red-500 mt-0.5">Permanently delete this organization and all its data. Cannot be undone.</p>
            </div>
            <button
              onClick={() => toast.error('This action is irreversible. Contact support to proceed.')}
              className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-semibold hover:bg-red-100 transition-colors flex-shrink-0 ml-4"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
