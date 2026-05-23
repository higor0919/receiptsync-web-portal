import UserPortalLayout from '@/components/UserPortalLayout';
import { trpc } from '@/lib/trpc';
import { Plus, AlertTriangle, CheckCircle2, Edit2, Loader2, Check, X as XIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useTranslation } from 'react-i18next';
import { translateCategory } from '@/lib/categoryTranslation';
import { formatAmount } from '@/lib/currencies';

const BUDGET_COLORS: Record<string, string> = {
  Dining: '#F97316',
  Transport: '#7B5EA7',
  Convenience: '#22C55E',
  Electronics: '#3B82F6',
  Shopping: '#F59E0B',
  Health: '#10B981',
};

const ALL_CATEGORIES = ['Dining', 'Transport', 'Convenience', 'Electronics', 'Shopping', 'Health', 'Other'];

export default function PortalBudget() {
  const { t } = useTranslation();
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newLimit, setNewLimit] = useState('');

  const userQuery = trpc.auth.me.useQuery();
  const budgetQuery = trpc.budget.list.useQuery();
  const utils = trpc.useUtils();

  const updateMutation = trpc.budget.update.useMutation({
    onSuccess: () => {
      utils.budget.list.invalidate();
      setEditingCategory(null);
    },
  });

  const deleteMutation = trpc.budget.delete.useMutation({
    onSuccess: () => {
      utils.budget.list.invalidate();
    },
  });

  if (userQuery.isLoading || budgetQuery.isLoading) {
    return <UserPortalLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div></UserPortalLayout>;
  }

  const currentUser = userQuery.data;
  const userCurrency = currentUser?.currency ?? 'JPY';
  const budgetCategories = budgetQuery.data ?? [];

  const existingCategories = new Set(budgetCategories.map(b => b.category ?? ''));
  const availableCategories = ALL_CATEGORIES.filter(c => !existingCategories.has(c));

  const handleAddBudget = () => {
    const limit = Number(newLimit);
    if (newCategory && !isNaN(limit) && limit > 0) {
      updateMutation.mutate({ category: newCategory, monthlyLimit: limit }, {
        onSuccess: () => {
          setAddDialogOpen(false);
          setNewCategory('');
          setNewLimit('');
        },
      });
    }
  };

  const totalBudget = budgetCategories.reduce((s, b) => s + (b.monthlyLimit ?? 0), 0);
  const totalSpent  = budgetCategories.reduce((s, b) => s + b.spent, 0);
  const overBudget  = budgetCategories.filter(b => (b.monthlyLimit ?? 0) > 0 && b.spent >= (b.monthlyLimit ?? 0) * 0.9);

  const startEdit = (category: string, currentLimit: number) => {
    setEditingCategory(category);
    setEditValue(currentLimit.toString());
  };

  const saveEdit = (category: string) => {
    const newLimit = Number(editValue);
    if (!isNaN(newLimit) && newLimit >= 0) {
      updateMutation.mutate({ category, monthlyLimit: newLimit });
    }
  };

  return (
    <UserPortalLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'var(--font-display)' }}>
            {t('portalBudget.title')}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t('portalBudget.subtitle')}</p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
          disabled={availableCategories.length === 0}
          onClick={() => { setNewCategory(availableCategories[0] ?? ''); setNewLimit(''); setAddDialogOpen(true); }}
        >
          <Plus className="w-4 h-4" /> {t('portalBudget.addBudget')}
        </button>
      </div>

      {/* Summary banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: t('portalBudget.totalBudget'),   value: formatAmount(totalBudget, userCurrency), color: 'text-violet-700', bg: 'bg-violet-100', bar: 'bg-violet-500' },
          { label: t('portalBudget.totalSpent'),    value: formatAmount(totalSpent, userCurrency),  color: 'text-emerald-700', bg: 'bg-emerald-100', bar: 'bg-emerald-500' },
          { label: t('portalBudget.nearLimit'),     value: t('portalBudget.categories', { count: overBudget.length }), color: 'text-amber-700', bg: 'bg-amber-100', bar: 'bg-amber-500' },
        ].map(s => (
          <div key={s.label} className="rs-card p-5 relative overflow-hidden">
            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${s.bar}`} />
            <p className={`text-2xl font-bold rs-amount ${s.color}`} style={{ fontFamily: 'var(--font-display)' }}>{s.value}</p>
            <p className="text-sm text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Budget categories */}
        <div className="rs-card p-5">
          <h3 className="font-semibold mb-4" style={{ fontFamily: 'var(--font-display)' }}>{t('portalBudget.categoryBudgets')}</h3>
          <div className="space-y-4">
            {budgetCategories.map(b => {
              const limit = b.monthlyLimit ?? 0;
              const pct  = limit > 0 ? Math.min(100, Math.round((b.spent / limit) * 100)) : 0;
              const over = pct >= 90;
              const warn = pct >= 70 && pct < 90;
              const color = BUDGET_COLORS[b.category ?? ''] ?? '#7B5EA7';
              const catName = b.category ?? 'Other';
              const isEditing = editingCategory === catName;
              return (
                <div key={catName}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      {over
                        ? <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                        : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      }
                      <span className="text-sm font-semibold text-foreground">{translateCategory(catName)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${over ? 'text-red-500' : warn ? 'text-amber-600' : 'text-muted-foreground'}`}>
                        {pct}%
                      </span>
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            className="w-20 text-xs px-2 py-1 rounded-lg border border-border outline-none"
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            autoFocus
                            onKeyDown={e => { if (e.key === 'Enter') saveEdit(catName); if (e.key === 'Escape') setEditingCategory(null); }}
                          />
                          <button
                            onClick={() => saveEdit(catName)}
                            className="p-1 rounded-lg hover:bg-emerald-100 transition-colors"
                            disabled={updateMutation.isPending}
                          >
                            <Check className="w-3 h-3 text-emerald-600" />
                          </button>
                          <button
                            onClick={() => setEditingCategory(null)}
                            className="p-1 rounded-lg hover:bg-muted transition-colors"
                          >
                            <XIcon className="w-3 h-3 text-muted-foreground" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            className="p-1 rounded-lg hover:bg-muted transition-colors"
                            onClick={() => startEdit(catName, limit)}
                          >
                            <Edit2 className="w-3 h-3 text-muted-foreground" />
                          </button>
                          <button
                            className="p-1 rounded-lg hover:bg-red-100 transition-colors"
                            onClick={() => deleteMutation.mutate({ category: catName })}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="w-3 h-3 text-red-400 hover:text-red-600" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: over ? '#EF4444' : warn ? '#F59E0B' : color
                      }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{t('portalBudget.spent', { amount: formatAmount(b.spent, userCurrency) })}</span>
                    <span className="text-xs text-muted-foreground">{t('portalBudget.limit', { amount: formatAmount(limit, userCurrency) })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Add Budget Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('portalBudget.addBudget')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">{t('portalReceipts.category')}</label>
              <select
                className="w-full text-sm bg-muted rounded-xl px-3 py-2.5 outline-none border-none cursor-pointer"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
              >
                {availableCategories.map(c => <option key={c} value={c}>{translateCategory(c)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">{t('portalBudget.monthlyLimit')}</label>
              <input
                type="number"
                className="w-full text-sm bg-muted rounded-xl px-3 py-2.5 outline-none border-none"
                placeholder={t('portalBudget.placeholder')}
                value={newLimit}
                onChange={e => setNewLimit(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddBudget(); }}
              />
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={() => setAddDialogOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-border hover:bg-muted transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleAddBudget}
              disabled={!newCategory || !newLimit || Number(newLimit) <= 0 || updateMutation.isPending}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}
            >
              {updateMutation.isPending ? t('common.saving') : t('portalBudget.addBudget')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </UserPortalLayout>
  );
}
