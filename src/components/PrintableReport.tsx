import React from 'react';
import { TeamMember, TransactionWithBalance } from '../types';
import {
  computeMemberStatsMap,
  formatAmount,
  formatDateArabic,
  formatTimeArabic,
  getOutgoingCategory,
  getOutgoingCategoryLabel,
} from '../utils/formatters';

interface PrintableReportProps {
  sourceName: string;
  currencyLabel: string;
  totals: {
    totalReceived: number;
    totalDistributed: number;
    totalNewCustody: number;
    totalOldSettlement: number;
    availableBalance: number;
  };
  members: TeamMember[];
  transactions: TransactionWithBalance[];
}

export const PrintableReport: React.FC<PrintableReportProps> = ({
  sourceName,
  currencyLabel,
  totals,
  members,
  transactions,
}) => {
  const memberStatsMap = computeMemberStatsMap(transactions);
  const memberTotals = members.map((member) => {
    const stats = memberStatsMap.get(member.id) || {
      newCustodyTotal: 0,
      oldSettlementTotal: 0,
      netTransfers: 0,
      overallTotal: 0,
    };
    return {
      ...member,
      newCustody: stats.newCustodyTotal,
      oldSettlement: stats.oldSettlementTotal,
      netTransfers: stats.netTransfers,
      totalReceived: stats.overallTotal,
    };
  });

  return (
    <div className="hidden print:block p-6 text-slate-900 bg-white" dir="rtl">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">تقرير كشف حساب العهدة</h1>
          <p className="text-sm text-slate-600 mt-1">
            مصدر العهدة الرئيسي: {sourceName} · إدارة العهدة - By Evram
          </p>
        </div>
        <div className="text-left text-xs text-slate-600">
          <div>تاريخ الطباعة</div>
          <div className="font-num font-semibold text-slate-900 mt-0.5">
            {new Date().toLocaleString('ar-EG')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-600">إجمالي المستلم</div>
          <div className="font-num text-base font-bold mt-1">
            {formatAmount(totals.totalReceived)} {currencyLabel}
          </div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-600">عهدة جديدة</div>
          <div className="font-num text-base font-bold mt-1">
            {formatAmount(totals.totalNewCustody)} {currencyLabel}
          </div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-600">تصفية قديمة</div>
          <div className="font-num text-base font-bold mt-1">
            {formatAmount(totals.totalOldSettlement)} {currencyLabel}
          </div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-600">الرصيد المتبقي</div>
          <div className="font-num text-base font-bold mt-1">
            {totals.availableBalance < 0
              ? `-${formatAmount(Math.abs(totals.availableBalance))}`
              : formatAmount(totals.availableBalance)}{' '}
            {currencyLabel}
          </div>
        </div>
      </div>

      {memberTotals.length > 0 && (
        <div className="mb-6 print-break-inside-avoid">
          <h2 className="text-base font-bold mb-2">ملخص عُهد وتصفيات وتحويلات أعضاء الفريق</h2>
          <table className="w-full text-right border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-2 px-3">الاسم</th>
                <th className="border border-slate-300 py-2 px-3">المسمى الوظيفي</th>
                <th className="border border-slate-300 py-2 px-3 text-left">عهدة جديدة ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-left">تصفية قديمة ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-left">صافي التحويلات ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-left">الإجمالي الحالي ({currencyLabel})</th>
              </tr>
            </thead>
            <tbody>
              {memberTotals.map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-300 py-1.5 px-3 font-semibold">{m.name}</td>
                  <td className="border border-slate-300 py-1.5 px-3">{m.jobTitle}</td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(m.newCustody)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(m.oldSettlement)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {m.netTransfers > 0
                      ? `+${formatAmount(m.netTransfers)}`
                      : m.netTransfers < 0
                      ? `-${formatAmount(Math.abs(m.netTransfers))}`
                      : '0'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num font-bold">
                    {m.totalReceived < 0
                      ? `-${formatAmount(Math.abs(m.totalReceived))}`
                      : formatAmount(m.totalReceived)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div>
        <h2 className="text-base font-bold mb-2">سجل الحركات التفصيلي</h2>
        <table className="w-full text-right border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 py-2 px-2.5">التاريخ والوقت</th>
              <th className="border border-slate-300 py-2 px-2.5">التصنيف</th>
              <th className="border border-slate-300 py-2 px-2.5">الشخص / التفاصيل</th>
              <th className="border border-slate-300 py-2 px-2.5">المسمى</th>
              <th className="border border-slate-300 py-2 px-2.5 text-left">المبلغ</th>
              <th className="border border-slate-300 py-2 px-2.5 text-left">الرصيد بعد</th>
              <th className="border border-slate-300 py-2 px-2.5">ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => {
              const isTransfer = tx.type === 'transfer';
              const isReceived = tx.type === 'received';
              return (
                <tr key={tx.id}>
                  <td className="border border-slate-300 py-1.5 px-2.5 whitespace-nowrap">
                    {formatDateArabic(tx.dateTime)} · <span className="font-num">{formatTimeArabic(tx.dateTime)}</span>
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5">
                    {isReceived
                      ? 'مستلم'
                      : isTransfer
                      ? 'تحويل بين الأشخاص'
                      : getOutgoingCategoryLabel(getOutgoingCategory(tx))}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5 font-semibold">
                    {isTransfer
                      ? `تحويل من ${tx.fromPersonName || '—'} إلى ${tx.toPersonName || '—'}`
                      : tx.personName}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5">
                    {isTransfer
                      ? `${tx.fromJobTitle || '—'} ← ${tx.toJobTitle || '—'}`
                      : tx.jobTitle || '—'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5 text-left font-num font-bold">
                    {isTransfer ? '' : isReceived ? '+' : '-'}
                    {formatAmount(tx.amount)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5 text-left font-num">
                    {tx.balanceAfter < 0
                      ? `-${formatAmount(Math.abs(tx.balanceAfter))}`
                      : formatAmount(tx.balanceAfter)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2.5">{tx.notes || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
