import { OutgoingCategory, Transaction, TransactionWithBalance } from '../types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function getOutgoingCategory(tx: Pick<Transaction, 'type' | 'outgoingCategory'>): OutgoingCategory {
  return tx.outgoingCategory === 'old_settlement' ? 'old_settlement' : 'new_custody';
}

export function getOutgoingCategoryLabel(category: OutgoingCategory): string {
  return category === 'old_settlement' ? 'تصفية قديمة' : 'عهدة جديدة';
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateArabic(dateTimeStr: string): string {
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function formatTimeArabic(dateTimeStr: string): string {
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatDateKey(dateTimeStr: string): string {
  if (dateTimeStr.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(dateTimeStr)) {
    return dateTimeStr.slice(0, 10);
  }
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeRunningBalances(transactions: Transaction[]): TransactionWithBalance[] {
  const chronological = [...transactions].sort((a, b) => {
    const timeDiff = new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
    if (timeDiff !== 0) return timeDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  let running = 0;
  const withBalance: TransactionWithBalance[] = chronological.map((tx) => {
    running += tx.type === 'received' ? tx.amount : -tx.amount;
    return {
      ...tx,
      balanceAfter: Math.round(running * 100) / 100,
    };
  });

  return withBalance.reverse();
}
