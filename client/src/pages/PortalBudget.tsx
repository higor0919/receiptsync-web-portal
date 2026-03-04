import UserPortalLayout from '@/components/UserPortalLayout';
import { budgetCategories, formatJPY } from '@/lib/userData';
import { Plus, Bell, AlertTriangle, CheckCircle2, Edit2 } from 'lucide-react';
import { useState } from 'react';

type Alert = {
  id: string;
  label: string;
  threshold: number;
  enabled: boolean;
  type: 'warning' | 'critical';
};

const defaultAlerts: Alert[] = [
  { id: 'a1', label: 'Monthly spend exceeds ¥50,000',  threshold: 50000, enabled: true,  type: 'warning' },
  { id: 'a2', label: 'Single receipt over ¥10,000',    threshold: 10000, enabled: true,  type: 'warning' },
  { id: 'a3', label: 'Dining budget 90% used',          threshold: 90,    enabled: false, type: 'critical' },
  { id: 'a4', label: 'Pending receipts older than 7d',  threshold: 7,     enabled: true,  type: 'critical' },
];

export default function PortalBudget() {
  const [alerts, setAlerts] = useState<Alert[]>(defaultAlerts);

  const toggleAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  const totalBudget = budgetCategories.reduce((s, b) => s + b.limit, 0);
  const totalSpent  = budgetCategories.reduce((s, b) => s + b.spent, 0);
  const overBudget  = budgetCategories.filter(b => b.spent >= b.limit * 0.9);

  return (
    <UserPortalLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
            Budget &amp; Alerts
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Set spending limits and get notified when you're close.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
          <Plus className="w-4 h-4" /> Add Budget
        </button>
      </div>

      {/* Summary banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Budget',   value: formatJPY(totalBudget), color: 'text-violet-700', bg: 'bg-violet-100', bar: 'bg-violet-500' },
          { label: 'Total Spent',    value: formatJPY(totalSpent),  color: 'text-emerald-700', bg: 'bg-emerald-100', bar: 'bg-emerald-500' },
          { label: 'Near Limit',     value: `${overBudget.length} categories`, color: 'text-amber-700', bg: 'bg-amber-100', bar: 'bg-amber-500' },
        ].map(s => (
          <div key={s.label} className="rs-card p-5 relative overflow-hidden">
            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${s.bar}`} />
            <p className={`text-2xl font-bold rs-amount ${s.color}`} style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
            <p className="text-sm text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget categories */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>Category Budgets</h3>
          <div className="space-y-4">
            {budgetCategories.map(b => {
              const pct  = Math.min(100, Math.round((b.spent / b.limit) * 100));
              const over = pct >= 90;
              const warn = pct >= 70 && pct < 90;
              return (
                <div key={b.category}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      {over
                        ? <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                        : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      }
                      <span className="text-sm font-semibold text-foreground">{b.category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${over ? 'text-red-500' : warn ? 'text-amber-600' : 'text-muted-foreground'}`}>
                        {pct}%
                      </span>
                      <button className="p-1 rounded-lg hover:bg-muted transition-colors">
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: over ? '#EF4444' : warn ? '#F59E0B' : b.color
                      }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{formatJPY(b.spent)} spent</span>
                    <span className="text-xs text-muted-foreground">Limit: {formatJPY(b.limit)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alerts */}
        <div className="rs-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-4 h-4 text-primary" />
            <h3 className="font-semibold" style={{ fontFamily: 'var(--font-display)' }}>Smart Alerts</h3>
          </div>
          <div className="space-y-3">
            {alerts.map(alert => (
              <div key={alert.id}
                   className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all
                     ${alert.enabled
                       ? alert.type === 'critical' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'
                       : 'border-border bg-muted/30'
                     }`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
                  ${alert.enabled
                    ? alert.type === 'critical' ? 'bg-red-100' : 'bg-amber-100'
                    : 'bg-muted'
                  }`}>
                  <Bell className={`w-4 h-4 ${alert.enabled
                    ? alert.type === 'critical' ? 'text-red-500' : 'text-amber-600'
                    : 'text-muted-foreground'}`} />
                </div>
                <p className={`flex-1 text-sm font-medium ${alert.enabled ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {alert.label}
                </p>
                {/* Toggle switch */}
                <button
                  onClick={() => toggleAlert(alert.id)}
                  className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0
                    ${alert.enabled ? 'bg-violet-600' : 'bg-muted-foreground/30'}`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform
                    ${alert.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3.5 rounded-xl border border-dashed border-border flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
              <Plus className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Add custom alert rule...</p>
          </div>
        </div>
      </div>
    </UserPortalLayout>
  );
}
