export type AccountType = 'bank' | 'ewallet' | 'fund' | 'brokerage' | 'cash';
export type CategoryKind = 'expense' | 'income';
export type TxType = 'expense' | 'income' | 'transfer';
export type TxFilter = 'all' | 'expense' | 'income' | 'excluded' | 'pending';

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  currency: string;
  openingBalance: number;
  openingAt: string;
  archived: boolean;
  sortOrder: number;
  balance: number;
  txCount: number;
  lastTxAt: string | null;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  openingBalance: number;
  openingAt: string;
  archived?: boolean;
}

export interface Category {
  id: number;
  name: string;
  kind: CategoryKind;
  icon: string | null;
  isDefault: boolean;
  keywords: string | null;
  sortOrder: number;
  txCount: number;
}

export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  icon: string | null;
  keywords: string | null;
}

export interface Tx {
  id: number;
  type: TxType;
  /** Always positive; the sign comes from `type`. */
  amount: number;
  accountId: number;
  accountName: string;
  accountType: AccountType;
  toAccountId: number | null;
  toAccountName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  categoryIcon: string | null;
  description: string;
  occurredAt: string;
  excludeFromStats: boolean;
  source: 'manual' | 'webhook';
  status: 'confirmed' | 'pending';
  note: string | null;
}

export interface TxInput {
  type: TxType;
  amount: number;
  accountId: number;
  toAccountId: number | null;
  categoryId: number | null;
  description: string;
  occurredAt: string;
  note: string | null;
  excludeFromStats: boolean;
}

export interface TxPage {
  items: Tx[];
  hasMore: boolean;
}

export interface MonthTotals {
  income: number;
  incomeCount: number;
  expense: number;
  expenseCount: number;
  excludedCount: number;
}

export interface Overview {
  month: string;
  totalAssets: number;
  changeThisMonth: number;
  totals: MonthTotals;
  accounts: Account[];
  history: { month: string; income: number; expense: number }[];
  recent: Tx[];
  pendingCount: number;
}

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank', label: 'Ngân hàng' },
  { value: 'ewallet', label: 'Ví điện tử' },
  { value: 'fund', label: 'Quỹ mở' },
  { value: 'brokerage', label: 'Chứng khoán' },
  { value: 'cash', label: 'Tiền mặt' },
];

export const ACCOUNT_GROUPS: { label: string; types: AccountType[]; color: string }[] = [
  { label: 'Ngân hàng & ví', types: ['bank', 'ewallet'], color: '#7c9bff' },
  { label: 'Quỹ mở', types: ['fund'], color: '#9fe3c8' },
  { label: 'Chứng khoán', types: ['brokerage'], color: '#e8833a' },
  { label: 'Khác', types: ['cash'], color: '#c7cbd3' },
];

export function accountTypeLabel(type: AccountType): string {
  return ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;
}
