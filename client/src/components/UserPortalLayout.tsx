import { useAuth } from '@/_core/hooks/useAuth';
import {
  LayoutDashboard, BarChart2, Wallet, Settings,
  LogOut, Menu, X, Receipt, ChevronRight
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';

export default function UserPortalLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth({ redirectOnUnauthenticated: true });

  const NAV = [
    { href: '/portal',          label: t('nav.dashboard'),   icon: LayoutDashboard },
    { href: '/portal/receipts', label: t('nav.myReceipts'),  icon: Receipt },
    { href: '/portal/insights', label: t('nav.insights'),    icon: BarChart2 },
    { href: '/portal/budget',   label: t('nav.budget'),      icon: Wallet },
    { href: '/portal/settings', label: t('nav.settings'),    icon: Settings },
  ];

  const userName = user?.name ?? user?.email ?? 'User';
  const initials = userName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  const orgName = user?.org?.name;

  return (
    <div className="flex" style={{ background: 'var(--rs-bg, #F8F7FF)', minHeight: '100dvh' }}>
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 flex flex-col
          transition-transform duration-300
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:flex
        `}
        style={{ background: 'linear-gradient(180deg, #1E1B3A 0%, #2D2550 100%)' }}
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <img src="/receiptsync-logo.png" alt="ReceiptSync" className="w-10 h-10 rounded-xl flex-shrink-0" />
          <div>
            <p className="text-white font-bold text-base" style={{ fontFamily: 'var(--font-display)' }}>
              ReceiptSync
            </p>
            <p className="text-white/50 text-xs">{t('nav.personalPortal')}</p>
          </div>
          <button className="ml-auto lg:hidden text-white/60 hover:text-white" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-4 mt-4 mb-2 rounded-xl p-3 flex items-center gap-3"
             style={{ background: 'rgba(255,255,255,0.07)' }}>
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white"
               style={{ background: 'linear-gradient(135deg, #7B5EA7, #9B7EC8)' }}>
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold truncate">{userName}</p>
            <p className="text-white/50 text-xs truncate">{user?.email}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-white/30 flex-shrink-0" />
        </div>

        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = location === href || (href !== '/portal' && location.startsWith(href));
            return (
              <Link key={href} href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer
                  ${active ? 'bg-white/15 text-white shadow-sm' : 'text-white/60 hover:bg-white/8 hover:text-white/90'}`}
                onClick={() => setMobileOpen(false)}>
                <Icon className={`w-4.5 h-4.5 flex-shrink-0 ${active ? 'text-white' : 'text-white/50'}`} />
                {label}
                {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white/70" />}
              </Link>
            );
          })}
        </nav>

        <div className="px-4 pb-5 space-y-2">
          {orgName && (
            <div className="rounded-xl p-3 text-xs" style={{ background: 'rgba(123,94,167,0.25)' }}>
              <p className="text-white/50 mb-0.5">{t('nav.organization')}</p>
              <p className="text-white font-semibold">{orgName}</p>
            </div>
          )}
          <button onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            <LogOut className="w-4 h-4" /> {t('common.signOut')}
          </button>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0" style={{ background: 'var(--rs-bg, #F8F7FF)', minHeight: '100dvh' }}>
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card sticky top-0 z-20">
          <button className="p-1.5 rounded-lg hover:bg-muted" onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <img src="/receiptsync-logo.png" alt="ReceiptSync" className="w-7 h-7 rounded-lg" />
            <span className="font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>ReceiptSync</span>
          </div>
        </header>
        <main className="flex-1 p-6" style={{ background: 'var(--rs-bg, #F8F7FF)' }}>{children}</main>
      </div>
    </div>
  );
}
