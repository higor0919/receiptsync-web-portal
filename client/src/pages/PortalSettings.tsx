import UserPortalLayout from '@/components/UserPortalLayout';
import { currentUser } from '@/lib/userData';
import {
  User, Link2, Bell, Globe, Shield, LogOut,
  CheckCircle2, ChevronRight, Smartphone
} from 'lucide-react';
import { useState } from 'react';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rs-card overflow-hidden mb-5">
      <div className="px-5 py-3.5 border-b border-border/40 bg-muted/20">
        <h3 className="font-semibold text-sm text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{title}</h3>
      </div>
      <div className="divide-y divide-border/30">{children}</div>
    </div>
  );
}

function SettingRow({
  icon: Icon, label, value, toggle, onToggle, arrow
}: {
  icon: React.ElementType;
  label: string;
  value?: string;
  toggle?: boolean;
  onToggle?: () => void;
  arrow?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors cursor-pointer"
         onClick={onToggle}>
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="flex-1 text-sm font-medium text-foreground">{label}</p>
      {value && <span className="text-sm text-muted-foreground">{value}</span>}
      {toggle !== undefined && (
        <button
          className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0
            ${toggle ? 'bg-violet-600' : 'bg-muted-foreground/30'}`}
        >
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform
            ${toggle ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </button>
      )}
      {arrow && <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
    </div>
  );
}

export default function PortalSettings() {
  const [notifications, setNotifications] = useState(currentUser.notificationsEnabled);
  const [darkMode, setDarkMode]           = useState(currentUser.darkMode);

  return (
    <UserPortalLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Manage your account preferences and integrations.</p>
      </div>

      {/* Profile card */}
      <div className="rs-card p-5 mb-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
             style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
          {currentUser.initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>{currentUser.name}</p>
          <p className="text-sm text-muted-foreground">{currentUser.email}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="rs-badge bg-violet-100 text-violet-700">{currentUser.plan} Plan</span>
            <span className="rs-badge bg-emerald-100 text-emerald-700">{currentUser.role}</span>
          </div>
        </div>
        <button className="px-4 py-2 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors flex-shrink-0">
          Edit Profile
        </button>
      </div>

      {/* Account */}
      <Section title="Account">
        <SettingRow icon={User}   label="Profile Information" arrow />
        <SettingRow icon={Shield} label="Change Password"     arrow />
        <SettingRow icon={Smartphone} label="Connected Devices" value="2 devices" arrow />
      </Section>

      {/* Integrations */}
      <Section title="Integrations">
        <div className="flex items-center gap-4 px-5 py-3.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Google Sheets</p>
            <p className="text-xs text-muted-foreground">Auto-sync receipts to your spreadsheet</p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-xs font-semibold text-emerald-700">Connected</span>
          </div>
        </div>
        <div className="flex items-center gap-4 px-5 py-3.5 opacity-60">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">QuickBooks</p>
            <p className="text-xs text-muted-foreground">Export to accounting software</p>
          </div>
          <button className="px-3 py-1.5 rounded-full text-xs font-semibold border border-border hover:bg-muted transition-colors">
            Connect
          </button>
        </div>
        <div className="flex items-center gap-4 px-5 py-3.5 opacity-60">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Slack</p>
            <p className="text-xs text-muted-foreground">Get receipt alerts in Slack</p>
          </div>
          <button className="px-3 py-1.5 rounded-full text-xs font-semibold border border-border hover:bg-muted transition-colors">
            Connect
          </button>
        </div>
      </Section>

      {/* Preferences */}
      <Section title="Preferences">
        <SettingRow icon={Bell}  label="Notifications" toggle={notifications} onToggle={() => setNotifications(v => !v)} />
        <SettingRow icon={Globe} label="Currency"      value={currentUser.currency} arrow />
        <SettingRow icon={Globe} label="Language"      value={currentUser.language} arrow />
        <div className="flex items-center gap-4 px-5 py-3.5">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4 text-muted-foreground" />
          </div>
          <p className="flex-1 text-sm font-medium text-foreground">Dark Mode</p>
          <button
            onClick={() => setDarkMode(v => !v)}
            className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0
              ${darkMode ? 'bg-violet-600' : 'bg-muted-foreground/30'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform
              ${darkMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </Section>

      {/* Support */}
      <Section title="Support">
        <SettingRow icon={Shield} label="Help Center"  arrow />
        <SettingRow icon={Shield} label="Contact Us"   arrow />
        <SettingRow icon={Shield} label="Privacy Policy" arrow />
      </Section>

      {/* Danger zone */}
      <div className="rs-card p-5 border border-red-200 bg-red-50/50">
        <h3 className="font-semibold text-red-600 mb-3 text-sm" style={{ fontFamily: 'var(--font-display)' }}>Danger Zone</h3>
        <div className="flex flex-wrap gap-3">
          <button className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
            Delete All Receipts
          </button>
          <button className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors flex items-center gap-2">
            <LogOut className="w-4 h-4" /> Delete Account
          </button>
        </div>
      </div>
    </UserPortalLayout>
  );
}
