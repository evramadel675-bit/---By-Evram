import { CustodyData, TransactionWithBalance, WeeklyArchiveEntry, WeeklyTotals } from '../types';
import {
  computeRunningBalances,
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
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
  totals: WeeklyTotals,
  currencyLabel: string,
  meta?: { title?: string; weekLabel?: string; filenamePrefix?: string }
): void {
  const summaryRows: (string | number)[][] = [
    [meta?.title || 'تقرير إدارة العهدة - By Evram', ''],
  ];

  if (meta?.weekLabel) {
    summaryRows.push(['الأسبوع', meta.weekLabel]);
  }

  summaryRows.push(
    ['تاريخ التصدير', new Date().toLocaleString('ar-EG')],
    [`الرصيد الافتتاحي المرحّل (${currencyLabel})`, totals.openingBalance],
    [`إجمالي المستلم (${currencyLabel})`, totals.totalReceived],
    [`إجمالي المصروف / الموزع (${currencyLabel})`, totals.totalDistributed],
    [`إجمالي عهدة جديدة (${currencyLabel})`, totals.totalNewCustody],
    [`إجمالي تصفية قديمة (${currencyLabel})`, totals.totalOldSettlement],
    [`إجمالي التحويلات الداخلية (${currencyLabel})`, totals.totalTransfers],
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
    ]
  );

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
  downloadBlob(blob, `${meta?.filenamePrefix || 'ohda-report'}-${getTodayStamp()}.csv`);
}

export function exportArchivedWeekCsv(entry: WeeklyArchiveEntry, currencyLabel: string): void {
  const txWithBalances = computeRunningBalances(entry.transactions, entry.openingBalance);
  const weekTitle = entry.label
    ? `الأسبوع ${entry.weekNumber} - ${entry.label}`
    : `الأسبوع ${entry.weekNumber}`;

  const headerRows: (string | number)[][] = [
    ['أرشيف أسبوعي - إدارة العهدة - By Evram', ''],
    ['الأسبوع', weekTitle],
    ['الفترة', `من ${formatDateArabic(entry.startDate)} إلى ${formatDateArabic(entry.endDate)}`],
    ['ملاحظات الأسبوع', entry.notes || '—'],
    [
      'تسوية الرصيد عند الإغلاق',
      entry.carryOverApplied
        ? `ترحيل الرصيد (${formatAmount(entry.carriedOverAmount)} ${currencyLabel})`
        : 'تصفير الرصيد والبدء من صفر',
    ],
    [`الرصيد الافتتاحي (${currencyLabel})`, entry.openingBalance],
    [`إجمالي المستلم (${currencyLabel})`, entry.totals.totalReceived],
    [`إجمالي عهدة جديدة (${currencyLabel})`, entry.totals.totalNewCustody],
    [`إجمالي تصفية قديمة (${currencyLabel})`, entry.totals.totalOldSettlement],
    [`إجمالي التحويلات (${currencyLabel})`, entry.totals.totalTransfers],
    [`الرصيد المتبقي (${currencyLabel})`, entry.totals.availableBalance],
    [],
    ['ملخص أعضاء الفريق لهذا الأسبوع'],
    [
      'الاسم',
      'المسمى الوظيفي',
      `عهدة جديدة (${currencyLabel})`,
      `تصفية قديمة (${currencyLabel})`,
      `صافي التحويلات (${currencyLabel})`,
      `الإجمالي (${currencyLabel})`,
    ],
    ...entry.memberSnapshots.map((m) => [
      m.name,
      m.jobTitle,
      formatAmount(m.newCustodyTotal),
      formatAmount(m.oldSettlementTotal),
      formatSignedAmount(m.netTransfers),
      formatAmount(m.overallTotal),
    ]),
    ...(entry.openCustodySnapshot && entry.openCustodySnapshot.length > 0
      ? [
          [],
          ['المتبقية معهم عهدة عند إغلاق الأسبوع'],
          [
            'الاسم',
            'المسمى الوظيفي',
            `العهدة المتبقية قبل الترحيل (${currencyLabel})`,
            `مُرحّل للأسبوع الجديد (${currencyLabel})`,
            `مسوّى / مُغلق (${currencyLabel})`,
            'الحالة',
          ],
          ...entry.openCustodySnapshot.map((item) => [
            item.name,
            item.jobTitle || '—',
            formatAmount(item.remainingAmount),
            formatAmount(item.carriedOverAmount),
            formatAmount(item.settledAmount),
            item.resolution === 'settled'
              ? 'تمت التسوية / إغلاق'
              : item.resolution === 'partial'
              ? 'ترحيل جزئي'
              : 'ترحيل كامل',
          ]),
        ]
      : []),
    [],
    ['سجل الحركات التفصيلي'],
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

  const txRows = txWithBalances.map((tx) => {
    if (tx.type === 'transfer') {
      return [
        formatDateArabic(tx.dateTime),
        formatTimeArabic(tx.dateTime),
        'تحويل بين الأشخاص',
        'تحويل داخلي',
        `تحويل من ${tx.fromPersonName || '—'} إلى ${tx.toPersonName || '—'}`,
        `${tx.fromJobTitle || '—'} ← ${tx.toJobTitle || '—'}`,
        formatAmount(tx.amount),
        '0 (تحويل داخلي)',
        formatAmount(tx.balanceAfter),
        tx.notes || '—',
      ];
    }
    const isReceived = tx.type === 'received';
    return [
      formatDateArabic(tx.dateTime),
      formatTimeArabic(tx.dateTime),
      isReceived ? 'مستلم' : 'موزع',
      isReceived ? 'استلام عهدة' : getOutgoingCategoryLabel(getOutgoingCategory(tx)),
      tx.personName,
      tx.jobTitle || (isReceived ? 'مصدر العهدة' : '—'),
      formatAmount(tx.amount),
      isReceived ? `+${tx.amount}` : `-${tx.amount}`,
      formatAmount(tx.balanceAfter),
      tx.notes || '—',
    ];
  });

  const csvContent = [...headerRows, ...txRows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `ohda-week-${entry.weekNumber}-${getTodayStamp()}.csv`);
}
