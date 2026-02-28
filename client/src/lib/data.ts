// ReceiptSync Admin Dashboard — shared data models and dummy data

export type MemberRole = 'owner' | 'admin' | 'manager' | 'member';
export type MemberStatus = 'active' | 'pending' | 'inactive';
export type ReceiptStatus = 'approved' | 'pending' | 'rejected';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  status: MemberStatus;
  initials: string;
  color: string;
  receiptCount: number;
  monthlySpend: number;
  pendingCount: number;
  joinedAt: string;
}

export interface Receipt {
  id: string;
  merchant: string;
  category: string;
  amount: number;
  currency: string;
  date: string;
  status: ReceiptStatus;
  memberId: string;
  memberName: string;
  memberInitials: string;
  memberColor: string;
}

export interface Organization {
  id: string;
  name: string;
  plan: string;
  memberCount: number;
  monthlySpend: number;
  totalReceipts: number;
  pendingReceipts: number;
  lastMonthSpend: number;
}

export const ROLE_COLORS: Record<MemberRole, { bg: string; text: string }> = {
  owner:   { bg: 'bg-purple-100',  text: 'text-purple-700'  },
  admin:   { bg: 'bg-blue-100',    text: 'text-blue-700'    },
  manager: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  member:  { bg: 'bg-gray-100',    text: 'text-gray-600'    },
};

export const STATUS_COLORS: Record<MemberStatus | ReceiptStatus, { bg: string; text: string }> = {
  active:   { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  pending:  { bg: 'bg-amber-100',   text: 'text-amber-700'   },
  inactive: { bg: 'bg-gray-100',    text: 'text-gray-500'    },
  approved: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  rejected: { bg: 'bg-red-100',     text: 'text-red-600'     },
};

export const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Dining:       { bg: 'bg-orange-100', text: 'text-orange-700' },
  Transport:    { bg: 'bg-blue-100',   text: 'text-blue-700'   },
  Convenience:  { bg: 'bg-purple-100', text: 'text-purple-700' },
  Health:       { bg: 'bg-emerald-100',text: 'text-emerald-700'},
  Other:        { bg: 'bg-gray-100',   text: 'text-gray-600'   },
};

export const org: Organization = {
  id: 'org_001',
  name: 'Acme Corp',
  plan: 'Corporate',
  memberCount: 8,
  monthlySpend: 284500,
  totalReceipts: 142,
  pendingReceipts: 5,
  lastMonthSpend: 253800,
};

export const members: Member[] = [
  { id: 'm1', name: 'Higor Guedes',   email: 'receiptsync@gmail.com', role: 'owner',   status: 'active',  initials: 'HG', color: 'bg-violet-500', receiptCount: 36, monthlySpend: 42000, pendingCount: 0, joinedAt: 'Jan 2026' },
  { id: 'm2', name: 'Sarah Jenkins',  email: 'sarah@acmecorp.com',    role: 'manager', status: 'active',  initials: 'SJ', color: 'bg-teal-500',   receiptCount: 47, monthlySpend: 52300, pendingCount: 2, joinedAt: 'Jan 2026' },
  { id: 'm3', name: 'David Chen',     email: 'david@acmecorp.com',    role: 'admin',   status: 'active',  initials: 'DC', color: 'bg-orange-500', receiptCount: 28, monthlySpend: 48900, pendingCount: 1, joinedAt: 'Jan 2026' },
  { id: 'm4', name: 'Mike Ross',      email: 'mike@acmecorp.com',     role: 'member',  status: 'active',  initials: 'MR', color: 'bg-red-500',    receiptCount: 19, monthlySpend: 38200, pendingCount: 2, joinedAt: 'Feb 2026' },
  { id: 'm5', name: 'Anna Kim',       email: 'anna@acmecorp.com',     role: 'member',  status: 'active',  initials: 'AK', color: 'bg-pink-500',   receiptCount: 12, monthlySpend: 30100, pendingCount: 0, joinedAt: 'Feb 2026' },
  { id: 'm6', name: 'alex@acmecorp.com', email: 'alex@acmecorp.com', role: 'member',  status: 'pending', initials: '?',  color: 'bg-gray-400',  receiptCount: 0,  monthlySpend: 0,     pendingCount: 0, joinedAt: '-' },
];

export const receipts: Receipt[] = [
  { id: 'r1', merchant: 'ENEOS',              category: 'Convenience', amount: 1100, currency: 'JPY', date: '03-Jan-2026', status: 'approved', memberId: 'm2', memberName: 'Sarah Jenkins', memberInitials: 'SJ', memberColor: 'bg-teal-500' },
  { id: 'r2', merchant: "McDonald's",         category: 'Dining',      amount: 730,  currency: 'JPY', date: '08-Jan-2026', status: 'pending',  memberId: 'm4', memberName: 'Mike Ross',     memberInitials: 'MR', memberColor: 'bg-red-500' },
  { id: 'r3', merchant: 'Starbucks',          category: 'Dining',      amount: 1111, currency: 'JPY', date: '30-Dec-2025', status: 'approved', memberId: 'm3', memberName: 'David Chen',    memberInitials: 'DC', memberColor: 'bg-orange-500' },
  { id: 'r4', merchant: 'ENEOS',              category: 'Transport',   amount: 1100, currency: 'JPY', date: '03-Jan-2026', status: 'pending',  memberId: 'm2', memberName: 'Sarah Jenkins', memberInitials: 'SJ', memberColor: 'bg-teal-500' },
  { id: 'r5', merchant: 'FamilyMart',         category: 'Convenience', amount: 1272, currency: 'JPY', date: '15-Jan-2026', status: 'approved', memberId: 'm1', memberName: 'Higor Guedes',  memberInitials: 'HG', memberColor: 'bg-violet-500' },
  { id: 'r6', merchant: 'Doutor Coffee',      category: 'Dining',      amount: 450,  currency: 'JPY', date: '20-Jan-2026', status: 'rejected', memberId: 'm4', memberName: 'Mike Ross',     memberInitials: 'MR', memberColor: 'bg-red-500' },
];

export const monthlyTrend = [
  { month: 'Aug', team: 180000, personal: 45000 },
  { month: 'Sep', team: 195000, personal: 48000 },
  { month: 'Oct', team: 210000, personal: 52000 },
  { month: 'Nov', team: 198000, personal: 49000 },
  { month: 'Dec', team: 220000, personal: 55000 },
  { month: 'Jan', team: 253800, personal: 60000 },
  { month: 'Feb', team: 284500, personal: 68000 },
];

export const categoryBreakdown = [
  { name: 'Dining',      value: 40, amount: 113800, color: '#f97316' },
  { name: 'Transport',   value: 25, amount: 71125,  color: '#3b82f6' },
  { name: 'Convenience', value: 20, amount: 56900,  color: '#7b5ea7' },
  { name: 'Health',      value: 10, amount: 28450,  color: '#22c55e' },
  { name: 'Other',       value: 5,  amount: 14225,  color: '#9ca3af' },
];

export function formatAmount(amount: number, currency = 'JPY'): string {
  const symbol = currency === 'JPY' ? '¥' : '$';
  return `${symbol}${amount.toLocaleString()}`;
}

export function getSpendChange(current: number, previous: number): { pct: string; positive: boolean } {
  if (previous === 0) return { pct: '0%', positive: true };
  const change = ((current - previous) / previous) * 100;
  return { pct: `${change > 0 ? '+' : ''}${change.toFixed(0)}%`, positive: change >= 0 };
}
