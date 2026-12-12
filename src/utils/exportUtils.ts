import { CustodyData, TransactionWithBalance } from '../types';
import {
  formatAmount,
  formatDateArabic,
  formatTimeArabic,
  getOutgoingCategory,
  getOutgoingCategoryLabel,
} from './formatters';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getTodayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportJsonBackup(data: CustodyData): void {
  const payload = {
    ...data,
    exportedAt: new Date().toISOString(),
    app: 'إدارة العهدة - By Evram',
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  downloadBlob(blob, `ohda-backup-${getTodayStamp()}.json`);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCsv(
  transactions: TransactionWithBalance[],
  totals: {
    totalReceived: number;
    totalDistributed: number;
    totalNewCustody: number;
    totalOldSettlement: number;
    availableBalance: number;
  },
  currencyLabel: string
): void {
  const summaryRows = [
    ['تقرير إدارة العهدة - By Evram', ''],
    ['تاريخ التصدير', new Date().toLocaleString('ar-EG')],
    [`إجمالي المستلم (${currencyLabel})`, totals.totalReceived],
    [`إجمالي المصروف / الموزع (${currencyLabel})`, totals.totalDistributed],
    [`إجمالي عهدة جديدة (${currencyLabel})`, totals.totalNewCustody],
    [`إجمالي تصفية قديمة (${currencyLabel})`, totals.totalOldSettlement],
    [`الرصيد المتبقي (${currencyLabel})`, totals.availableBalance],
    [],
    [
      'التاريخ',
      'الوقت',
      'نوع الحركة',
      'التصنيف',
      'الاسم / الجهة',
      'المسمى الوظيفي',
      `المبلغ (${currencyLabel})`,
      'الأثر على الرصيد',
      `الرصيد بعد الحركة (${currencyLabel})`,
      'ملاحظات / الغرض',
    ],
  ];

  const dataRows = transactions.map((tx) => {
    if (tx.type === 'transfer') {
      const label = `تحويل من ${tx.fromPersonName || '—'} إلى ${tx.toPersonName || '—'}`;
      const jobs = `${tx.fromJobTitle || '—'} ← ${tx.toJobTitle || '—'}`;
      return [
        formatDateArabic(tx.dateTime),
        formatTimeArabic(tx.dateTime),
        'تحويل بين الأشخاص',
        'تحويل داخلي',
        label,
        jobs,
        formatAmount(tx.amount),
        '0 (تحويل داخلي)',
        formatAmount(tx.balanceAfter),
        tx.notes || '—',
      ];
    }

    const impact = tx.type === 'received' ? `+${tx.amount}` : `-${tx.amount}`;
    const categoryLabel =
      tx.type === 'received' ? 'استلام عهدة' : getOutgoingCategoryLabel(getOutgoingCategory(tx));
    return [
      formatDateArabic(tx.dateTime),
      formatTimeArabic(tx.dateTime),
      tx.type === 'received' ? 'مستلم' : 'موزع',
      categoryLabel,
      tx.personName,
      tx.jobTitle || (tx.type === 'received' ? 'مصدر العهدة' : '—'),
      formatAmount(tx.amount),
      impact,
      formatAmount(tx.balanceAfter),
      tx.notes || '—',
    ];
  });

  const csvContent = [...summaryRows, ...dataRows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `ohda-report-${getTodayStamp()}.csv`);
}
