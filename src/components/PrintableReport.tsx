import React from 'react';
import {
  MemberWeekSnapshot,
  OpenCustodySnapshotItem,
  TeamMember,
  TransactionWithBalance,
  WeeklyTotals,
} from '../types';
import {
  computeMemberStatsMap,
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
  formatTimeArabic,
  getOutgoingCategory,
  getOutgoingCategoryLabel,
} from '../utils/formatters';

interface PrintableReportProps {
  sourceName: string;
  currencyLabel: string;
  weekTitle: string;
  weekPeriod?: string;
  weekNotes?: string;
  carryOverNote?: string;
  totals: WeeklyTotals;
  members: TeamMember[];
  memberOpeningBalances?: Record<string, number>;
  memberSnapshots?: MemberWeekSnapshot[];
  openCustodySnapshot?: OpenCustodySnapshotItem[];
  transactions: TransactionWithBalance[];
}

export const PrintableReport: React.FC<PrintableReportProps> = ({
  sourceName,
  currencyLabel,
  weekTitle,
  weekPeriod,
  weekNotes,
  carryOverNote,
  totals,
  members,
  memberOpeningBalances = {},
  memberSnapshots,
  openCustodySnapshot,
  transactions,
}) => {
  const computedSnapshots = (() => {
    if (memberSnapshots) return memberSnapshots;
    const memberStatsMap = computeMemberStatsMap(transactions, memberOpeningBalances);
    return members.map((member) => {
      const stats = memberStatsMap.get(member.id) || {
        openingBalance: 0,
        newCustodyTotal: 0,
        oldSettlementTotal: 0,
        transfersIn: 0,
        transfersOut: 0,
        netTransfers: 0,
        openCustody: 0,
        overallTotal: 0,
        count: 0,
      };
      return {
        memberId: member.id,
        name: member.name,
        jobTitle: member.jobTitle,
        ...stats,
      };
    });
  })();

  return (
    <div className="hidden print:block p-6 text-slate-900 bg-white" dir="rtl">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">تقرير كشف حساب العهدة — {weekTitle}</h1>
          <p className="text-sm text-slate-600 mt-1">
            مصدر العهدة الرئيسي: {sourceName} · إدارة العهدة - By Evram
          </p>
          {weekPeriod && <p className="text-xs text-slate-600 mt-1">{weekPeriod}</p>}
          {carryOverNote && <p className="text-xs text-slate-700 mt-1 font-medium">{carryOverNote}</p>}
          {weekNotes && <p className="text-xs text-slate-600 mt-1">ملاحظات: {weekNotes}</p>}
        </div>
        <div className="text-left text-xs text-slate-600">
          <div>تاريخ الطباعة</div>
          <div className="font-num font-semibold text-slate-900 mt-0.5">
            {new Date().toLocaleString('ar-EG')}
          </div>
        </div>
      </div>

      <div className={`grid gap-3 mb-6 ${totals.openingBalance !== 0 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {totals.openingBalance !== 0 && (
          <div className="border border-slate-300 rounded-lg p-3">
            <div className="text-xs text-slate-600">رصيد مرحّل</div>
            <div className="font-num text-base font-bold mt-1">
              {formatSignedAmount(totals.openingBalance)} {currencyLabel}
            </div>
          </div>
        )}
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
            {formatSignedAmount(totals.availableBalance)} {currencyLabel}
          </div>
        </div>
      </div>

      {computedSnapshots.length > 0 && (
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
                <th className="border border-slate-300 py-2 px-3 text-left">الإجمالي ({currencyLabel})</th>
              </tr>
            </thead>
            <tbody>
              {computedSnapshots.map((m) => (
                <tr key={m.memberId || m.name}>
                  <td className="border border-slate-300 py-1.5 px-3 font-semibold">{m.name}</td>
                  <td className="border border-slate-300 py-1.5 px-3">{m.jobTitle || '—'}</td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(m.newCustodyTotal)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(m.oldSettlementTotal)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatSignedAmount(m.netTransfers)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num font-bold">
                    {formatSignedAmount(m.overallTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openCustodySnapshot && openCustodySnapshot.length > 0 && (
        <div className="mb-6 print-break-inside-avoid">
          <h2 className="text-base font-bold mb-2">المتبقية معهم عهدة عند الإغلاق</h2>
          <table className="w-full text-right border-collapse border border-slate-300 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-2 px-3">الاسم</th>
                <th className="border border-slate-300 py-2 px-3">المسمى الوظيفي</th>
                <th className="border border-slate-300 py-2 px-3 text-left">قبل الترحيل ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-left">مُرحّل ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-left">مسوّى / مُغلق ({currencyLabel})</th>
                <th className="border border-slate-300 py-2 px-3 text-center">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {openCustodySnapshot.map((item) => (
                <tr key={item.memberId || item.name}>
                  <td className="border border-slate-300 py-1.5 px-3 font-semibold">{item.name}</td>
                  <td className="border border-slate-300 py-1.5 px-3">{item.jobTitle || '—'}</td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(item.remainingAmount)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num font-bold">
                    {formatAmount(item.carriedOverAmount)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-left font-num">
                    {formatAmount(item.settledAmount)}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-3 text-center">
                    {item.resolution === 'settled'
                      ? 'تمت التسوية / إغلاق'
                      : item.resolution === 'partial'
                      ? 'ترحيل جزئي'
                      : 'ترحيل كامل'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div>
        <h2 className="text-base font-bold mb-2">سجل الحركات التفصيلي</h2>
        {transactions.length === 0 ? (
          <p className="text-xs text-slate-600">لا توجد حركات مسجلة في هذا الأسبوع.</p>
        ) : (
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
                      {formatSignedAmount(tx.balanceAfter)}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2.5">{tx.notes || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
