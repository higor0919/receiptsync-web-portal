// ReceiptSync User Portal — shared data types and mock data

export type Receipt = {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  currency: string;
  date: string;
  status: 'approved' | 'pending' | 'rejected';
  note?: string;
  icon: string; // emoji or icon key
  iconBg: string;
};

export type BudgetCategory = {
  category: string;
  spent: number;
  limit: number;
  color: string;
};

export type MonthlyInsight = {
  month: string;
  total: number;
};

// ── Mock user ────────────────────────────────────────────────────────────────
export const currentUser = {
  name: 'Higor Guedes',
  email: 'receiptsync@gmail.com',
  initials: 'HG',
  currency: 'JPY',
  plan: 'Corporate',
  organization: 'Acme Corp',
  role: 'Owner',
  googleSheetsConnected: true,
  notificationsEnabled: false,
  darkMode: false,
  language: 'English',
};

// ── Mock receipts ─────────────────────────────────────────────────────────────
export const userReceipts: Receipt[] = [
  { id: 'r1', merchant: 'ENEOS', category: 'Transport', amount: 1100, currency: 'JPY', date: '03 Jan 2026', status: 'approved', iconBg: 'bg-blue-500', icon: '⛽' },
  { id: 'r2', merchant: "McDonald's", category: 'Dining', amount: 730, currency: 'JPY', date: '08 Jan 2026', status: 'approved', iconBg: 'bg-orange-500', icon: '🍔' },
  { id: 'r3', merchant: 'スターバックスコーヒー', category: 'Dining', amount: 1111, currency: 'JPY', date: '30 Dec 2025', status: 'approved', iconBg: 'bg-green-600', icon: '☕' },
  { id: 'r4', merchant: 'FamilyMart', category: 'Convenience', amount: 1272, currency: 'JPY', date: '15 Jan 2026', status: 'pending', iconBg: 'bg-teal-500', icon: '🛒' },
  { id: 'r5', merchant: 'Yodobashi Camera', category: 'Electronics', amount: 12800, currency: 'JPY', date: '20 Jan 2026', status: 'approved', iconBg: 'bg-red-500', icon: '📷' },
  { id: 'r6', merchant: 'Lawson', category: 'Convenience', amount: 540, currency: 'JPY', date: '22 Jan 2026', status: 'approved', iconBg: 'bg-blue-600', icon: '🏪' },
  { id: 'r7', merchant: 'Tokyo Metro', category: 'Transport', amount: 210, currency: 'JPY', date: '25 Jan 2026', status: 'approved', iconBg: 'bg-purple-600', icon: '🚇' },
  { id: 'r8', merchant: 'Sushiro', category: 'Dining', amount: 3200, currency: 'JPY', date: '28 Jan 2026', status: 'pending', iconBg: 'bg-pink-500', icon: '🍣' },
  { id: 'r9', merchant: 'Amazon JP', category: 'Shopping', amount: 4500, currency: 'JPY', date: '01 Feb 2026', status: 'approved', iconBg: 'bg-amber-500', icon: '📦' },
  { id: 'r10', merchant: 'Clinic Shinjuku', category: 'Health', amount: 878, currency: 'JPY', date: '03 Feb 2026', status: 'rejected', note: 'Missing receipt image', iconBg: 'bg-emerald-500', icon: '🏥' },
];

// ── Monthly trend ─────────────────────────────────────────────────────────────
export const monthlyTrend: MonthlyInsight[] = [
  { month: 'Sep', total: 28400 },
  { month: 'Oct', total: 31200 },
  { month: 'Nov', total: 29800 },
  { month: 'Dec', total: 32025 },
  { month: 'Jan', total: 25341 },
  { month: 'Feb', total: 1573497 },
];

// ── Budget categories ─────────────────────────────────────────────────────────
export const budgetCategories: BudgetCategory[] = [
  { category: 'Dining',      spent: 5041,  limit: 15000, color: '#F97316' },
  { category: 'Transport',   spent: 1310,  limit: 10000, color: '#7B5EA7' },
  { category: 'Convenience', spent: 1812,  limit: 5000,  color: '#22C55E' },
  { category: 'Electronics', spent: 12800, limit: 20000, color: '#3B82F6' },
  { category: 'Shopping',    spent: 4500,  limit: 10000, color: '#F59E0B' },
  { category: 'Health',      spent: 878,   limit: 5000,  color: '#10B981' },
];

// ── Spending by category (for pie/donut) ─────────────────────────────────────
export const spendByCategory = budgetCategories.map(b => ({
  name: b.category,
  value: b.spent,
  color: b.color,
}));

// ── Helpers ───────────────────────────────────────────────────────────────────
export function formatJPY(amount: number): string {
  return `¥${amount.toLocaleString('ja-JP')}`;
}

export const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Dining:      { bg: 'bg-orange-100', text: 'text-orange-700' },
  Transport:   { bg: 'bg-violet-100', text: 'text-violet-700' },
  Convenience: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Electronics: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Shopping:    { bg: 'bg-amber-100', text: 'text-amber-700' },
  Health:      { bg: 'bg-teal-100', text: 'text-teal-700' },
};

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  pending:  { bg: 'bg-amber-100',   text: 'text-amber-700' },
  rejected: { bg: 'bg-red-100',     text: 'text-red-600' },
};
