import UserPortalLayout from '@/components/UserPortalLayout';
import { trpc } from '@/lib/trpc';
import {
  User, Link2, Bell, Globe, Shield, LogOut,
  CheckCircle2, ChevronRight, Smartphone, Loader2
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';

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
  icon: Icon, label, value, toggle, onToggle, arrow, onClick
}: {
  icon: React.ElementType;
  label: string;
  value?: string;
  toggle?: boolean;
  onToggle?: () => void;
  arrow?: boolean;
  onClick?: () => void;
}) {
  return (
    <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors cursor-pointer"
         onClick={onClick ?? onToggle}>
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="flex-1 text-sm font-medium text-foreground">{label}</p>
      {value && <span className="text-sm text-muted-foreground">{value}</span>}
      {toggle !== undefined && (
        <button
          onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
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
  const { t, i18n } = useTranslation();
  const userQuery = trpc.auth.me.useQuery();
  const utils = trpc.useUtils();

  const [notifications, setNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));

  // Dialog states
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteReceiptsOpen, setDeleteReceiptsOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);

  // Profile form
  const [editName, setEditName] = useState('');
  const [editCurrency, setEditCurrency] = useState('');

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Delete account form
  const [deleteEmail, setDeleteEmail] = useState('');

  const currentUser = userQuery.data;

  useEffect(() => {
    if (currentUser) {
      setNotifications(currentUser.isNotification ?? false);
      setEditName(currentUser.name ?? '');
      setEditCurrency(currentUser.currency ?? 'JPY');
    }
  }, [currentUser]);

  const updateLanguageMutation = trpc.auth.updateLanguage.useMutation({
    onSuccess: () => {
      utils.auth.me.invalidate();
    },
  });

  const handleLanguageChange = (code: string) => {
    i18n.changeLanguage(code);
    updateLanguageMutation.mutate({ language: code });
    setLanguageOpen(false);
  };

  const updateProfileMutation = trpc.auth.updateProfile.useMutation({
    onSuccess: () => {
      toast.success(t('settings.profileUpdated'));
      utils.auth.me.invalidate();
      setProfileOpen(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const changePasswordMutation = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      toast.success(t('settings.passwordChanged'));
      setPasswordOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err) => toast.error(err.message),
  });

  const updateNotificationsMutation = trpc.auth.updateNotifications.useMutation({
    onError: () => {
      setNotifications((v) => !v);
      toast.error(t('settings.notificationsFailed'));
    },
  });

  const deleteAllReceiptsMutation = trpc.receipts.deleteAll.useMutation({
    onSuccess: (data) => {
      toast.success(t('settings.deletedReceipts', { count: data.deletedCount }));
      utils.receipts.invalidate();
      setDeleteReceiptsOpen(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteAccountMutation = trpc.auth.deleteAccount.useMutation({
    onSuccess: () => {
      toast.success(t('settings.accountDeleted'));
      window.location.href = '/';
    },
    onError: (err) => toast.error(err.message),
  });

  if (userQuery.isLoading) {
    return <UserPortalLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div></UserPortalLayout>;
  }

  const userName = currentUser?.name ?? currentUser?.email ?? 'User';
  const userEmail = currentUser?.email ?? '';
  const userInitials = userName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  const planName = currentUser?.org?.planType ?? (currentUser?.isPro ? 'Pro' : 'Free');
  const roleName = currentUser?.orgMembership?.role ?? 'Member';
  const userCurrency = currentUser?.currency ?? 'JPY';

  const handleToggleNotifications = () => {
    const next = !notifications;
    setNotifications(next);
    updateNotificationsMutation.mutate({ enabled: next });
  };

  const handleToggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({ name: editName, currency: editCurrency });
  };

  const handleChangePassword = () => {
    if (newPassword !== confirmPassword) {
      toast.error(t('settings.passwordsNoMatch'));
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const openProfileDialog = () => {
    setEditName(currentUser?.name ?? '');
    setEditCurrency(currentUser?.currency ?? 'JPY');
    setProfileOpen(true);
  };

  return (
    <UserPortalLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>{t('settings.title')}</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{t('settings.subtitle')}</p>
      </div>

      {/* Profile card */}
      <div className="rs-card p-5 mb-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
             style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
          {userInitials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-bold" style={{ fontFamily: 'var(--font-display)' }}>{userName}</p>
          <p className="text-sm text-muted-foreground">{userEmail}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="rs-badge bg-violet-100 text-violet-700">{planName} Plan</span>
            <span className="rs-badge bg-emerald-100 text-emerald-700">{roleName}</span>
          </div>
        </div>
        <button onClick={openProfileDialog} className="px-4 py-2 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors flex-shrink-0">
          {t('settings.editProfile')}
        </button>
      </div>

      {/* Account */}
      <Section title={t('settings.account')}>
        <SettingRow icon={User} label={t('settings.profileInfo')} arrow onClick={openProfileDialog} />
        <SettingRow icon={Shield} label={t('settings.changePassword')} arrow onClick={() => { setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setPasswordOpen(true); }} />
        <SettingRow icon={Smartphone} label={t('settings.connectedDevices')} value={t('settings.devices', { count: 2 })} arrow onClick={() => toast.info(t('common.comingSoon'))} />
      </Section>

      {/* Integrations */}
      <Section title={t('settings.integrations')}>
        <div className="flex items-center gap-4 px-5 py-3.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">{t('settings.googleSheets')}</p>
            <p className="text-xs text-muted-foreground">{t('settings.googleSheetsDesc')}</p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-xs font-semibold text-emerald-700">{t('settings.connected')}</span>
          </div>
        </div>
        <div className="flex items-center gap-4 px-5 py-3.5 opacity-60">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">{t('settings.quickBooks')}</p>
            <p className="text-xs text-muted-foreground">{t('settings.quickBooksDesc')}</p>
          </div>
          <button onClick={() => toast.info(t('common.comingSoon'))} className="px-3 py-1.5 rounded-full text-xs font-semibold border border-border hover:bg-muted transition-colors">
            {t('settings.connect')}
          </button>
        </div>
        <div className="flex items-center gap-4 px-5 py-3.5 opacity-60">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Link2 className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">{t('settings.slack')}</p>
            <p className="text-xs text-muted-foreground">{t('settings.slackDesc')}</p>
          </div>
          <button onClick={() => toast.info(t('common.comingSoon'))} className="px-3 py-1.5 rounded-full text-xs font-semibold border border-border hover:bg-muted transition-colors">
            {t('settings.connect')}
          </button>
        </div>
      </Section>

      {/* Preferences */}
      <Section title={t('settings.preferences')}>
        <SettingRow icon={Bell} label={t('settings.notifications')} toggle={notifications} onToggle={handleToggleNotifications} />
        <SettingRow icon={Globe} label={t('settings.currency')} value={userCurrency} arrow onClick={openProfileDialog} />
        <SettingRow icon={Globe} label={t('settings.language')} value={SUPPORTED_LANGUAGES.find(l => l.code === i18n.language)?.label ?? 'English'} arrow onClick={() => setLanguageOpen(true)} />
        <div className="flex items-center gap-4 px-5 py-3.5">
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4 text-muted-foreground" />
          </div>
          <p className="flex-1 text-sm font-medium text-foreground">{t('settings.darkMode')}</p>
          <button
            onClick={handleToggleDarkMode}
            className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0
              ${darkMode ? 'bg-violet-600' : 'bg-muted-foreground/30'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform
              ${darkMode ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </Section>

      {/* Support */}
      <Section title={t('settings.support')}>
        <SettingRow icon={Shield} label={t('settings.helpCenter')} arrow onClick={() => window.open('https://receiptsync.net', '_blank')} />
        <SettingRow icon={Shield} label={t('settings.contactUs')} arrow onClick={() => { window.location.href = 'mailto:receiptsync@gmail.com'; }} />
        <SettingRow icon={Shield} label={t('settings.privacyPolicy')} arrow onClick={() => window.open('https://receiptsync.net/privacy-policy', '_blank')} />
      </Section>

      {/* Danger zone */}
      <div className="rs-card p-5 border border-red-200 bg-red-50/50">
        <h3 className="font-semibold text-red-600 mb-3 text-sm" style={{ fontFamily: 'var(--font-display)' }}>{t('settings.dangerZone')}</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => setDeleteReceiptsOpen(true)} className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
            {t('settings.deleteAllReceipts')}
          </button>
          <button onClick={() => { setDeleteEmail(''); setDeleteAccountOpen(true); }} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors flex items-center gap-2">
            <LogOut className="w-4 h-4" /> {t('settings.deleteAccount')}
          </button>
        </div>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.editProfile')}</DialogTitle>
            <DialogDescription>{t('settings.updateProfileDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('settings.name')}</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('settings.currency')}</label>
              <select
                value={editCurrency}
                onChange={(e) => setEditCurrency(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {SUPPORTED_CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button className="px-4 py-2 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors">{t('common.cancel')}</button>
            </DialogClose>
            <button
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {updateProfileMutation.isPending ? t('common.saving') : t('common.save')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.changePassword')}</DialogTitle>
            <DialogDescription>{t('settings.changePasswordDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('settings.currentPassword')}</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('settings.newPassword')}</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">{t('settings.confirmPassword')}</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <button className="px-4 py-2 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors">{t('common.cancel')}</button>
            </DialogClose>
            <button
              onClick={handleChangePassword}
              disabled={changePasswordMutation.isPending}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {changePasswordMutation.isPending ? t('settings.changingPassword') : t('settings.changePassword')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete All Receipts AlertDialog */}
      <AlertDialog open={deleteReceiptsOpen} onOpenChange={setDeleteReceiptsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.deleteAllReceipts')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.deleteAllDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAllReceiptsMutation.mutate()}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {deleteAllReceiptsMutation.isPending ? t('common.deleting') : t('settings.deleteAll')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Account AlertDialog */}
      <AlertDialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('settings.deleteAccount')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.deleteAccountDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <input
              type="email"
              placeholder={userEmail}
              value={deleteEmail}
              onChange={(e) => setDeleteEmail(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-muted/50 border border-border/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-300"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAccountMutation.mutate({ confirmEmail: deleteEmail })}
              disabled={deleteEmail.toLowerCase() !== userEmail.toLowerCase() || deleteAccountMutation.isPending}
              className="bg-red-500 hover:bg-red-600 text-white disabled:opacity-50"
            >
              {deleteAccountMutation.isPending ? t('common.deleting') : t('settings.deleteAccount')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Language Picker Dialog */}
      <Dialog open={languageOpen} onOpenChange={setLanguageOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.selectLanguage')}</DialogTitle>
            <DialogDescription>{t('settings.selectLanguageDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1 py-2">
            {SUPPORTED_LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors
                  ${i18n.language === lang.code ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-foreground'}`}
              >
                <span className="flex-1 text-left">{lang.label}</span>
                {i18n.language === lang.code && <CheckCircle2 className="w-4 h-4 text-primary" />}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </UserPortalLayout>
  );
}
