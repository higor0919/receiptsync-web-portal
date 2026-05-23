import { useAuth } from '@/_core/hooks/useAuth';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard, Users, Receipt, BarChart3, Settings,
  Bell, Search, ChevronDown, LogOut, Building2, Menu, X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth({ redirectOnUnauthenticated: true });

  const NAV_ITEMS = [
    { icon: LayoutDashboard, label: t('nav.dashboard'),  path: '/admin'           },
    { icon: Users,           label: t('nav.members'),    path: '/admin/members'   },
    { icon: Receipt,         label: t('nav.receipts'),   path: '/admin/receipts'  },
    { icon: BarChart3,       label: t('nav.analytics'),  path: '/admin/analytics' },
    { icon: Settings,        label: t('nav.settings'),   path: '/admin/settings'  },
  ];

  const userName = user?.name ?? user?.email ?? 'Admin';
  const initials = userName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  const role = user?.orgMembership?.role ?? 'admin';

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30 w-60 flex flex-col
          transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{ background: 'oklch(0.2 0.04 290)' }}
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <img src="/receiptsync-logo.png" alt="ReceiptSync" className="w-10 h-10 rounded-xl flex-shrink-0" />
          <span className="text-white font-bold text-lg tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            ReceiptSync
          </span>
          <button className="ml-auto lg:hidden text-white/60 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ icon: Icon, label, path }) => {
            const isActive = location === path || (path !== '/admin' && location.startsWith(path));
            return (
              <Link key={path} href={path}>
                <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer
                    ${isActive ? 'bg-primary text-white' : 'text-white/60 hover:text-white hover:bg-white/10'}`}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer transition-colors">
            <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{userName}</p>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-primary/30 text-purple-300">
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-white/40 flex-shrink-0" />
          </div>
          <button onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            <LogOut className="w-4 h-4" /> {t('common.signOut')}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center gap-4 px-6 py-4 bg-card border-b border-border/40 flex-shrink-0">
          <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1 flex items-center gap-3">
            <div className="relative hidden sm:flex items-center">
              <Search className="absolute left-3 w-4 h-4 text-muted-foreground" />
              <input type="text" placeholder={t('common.search')}
                className="pl-9 pr-4 py-2 text-sm bg-muted/50 border border-border/40 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 rounded-lg hover:bg-muted transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" />
            </button>
            <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
