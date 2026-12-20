import React, { useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { Transaction, WeeklyArchiveEntry } from '../types';
import { exportArchivedWeekCsv } from '../utils/exportUtils';
import {
  computeRunningBalances,
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
  formatTimeArabic,
  getOutgoingCategory,
  getOutgoingCategoryLabel,
} from '../utils/formatters';

interface WeeklyArchiveSectionProps {
  archives: WeeklyArchiveEntry[];
  currencyLabel: string;
  currentTransactionCount: number;
  onUndoLastArchive: () => void;
  onPrintArchive: (entry: WeeklyArchiveEntry) => void;
}

export const WeeklyArchiveSection: React.FC<WeeklyArchiveSectionProps> = ({
  archives,
  currencyLabel,
  currentTransactionCount,
  onUndoLastArchive,
  onPrintArchive,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(archives[0]?.id || null);
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);

  const lastArchive = archives[0] || null;

  const getTxCategoryText = (tx: Transaction) => {
    if (tx.type === 'received') return 'مستلم';
    if (tx.type === 'transfer') return 'تحويل داخلي';
    return getOutgoingCategoryLabel(getOutgoingCategory(tx));
  };

  const getTxPersonText = (tx: Transaction) => {
    if (tx.type === 'transfer') {
      return `تحويل من ${tx.fromPersonName || '—'} إلى ${tx.toPersonName || '—'}`;
    }
    return tx.personName;
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">سجل الأسابيع السابقة</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            أرشيف كامل للتصفيات الأسبوعية المغلقة مع إجماليات الفريق وسجل الحركات
          </p>
        </div>

        {lastArchive && !showUndoConfirm && (
          <button
            type="button"
            onClick={() => setShowUndoConfirm(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-700" />
            <span>تراجع عن إغلاق الأسبوع {lastArchive.weekNumber}</span>
          </button>
        )}
      </div>

      {lastArchive && showUndoConfirm && (
        <div className="mx-5 my-4 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
          <p className="text-sm font-bold text-amber-950">
            تأكيد التراجع عن إغلاق الأسبوع {lastArchive.weekNumber}
          </p>
          <p className="text-xs text-amber-900 leading-relaxed">
            سيتم إعادة فتح الأسبوع {lastArchive.weekNumber} واستعادة حركاته (
            <strong className="font-num">{lastArchive.transactions.length}</strong> حركة) ورصيده الافتتاحي (
            <strong className="font-num">
              {formatSignedAmount(lastArchive.openingBalance)} {currencyLabel}
            </strong>
            ).
            {currentTransactionCount > 0 && (
              <>
                {' '}
                كما سيتم دمج الحركات الجديدة المسجلة حالياً ({currentTransactionCount} حركة) حتى لا تفقد أي بيانات.
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUndoLastArchive();
                setShowUndoConfirm(false);
              }}
              className="min-h-[40px] rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
            >
              نعم، استعادة الأسبوع {lastArchive.weekNumber}
            </button>
            <button
              type="button"
              onClick={() => setShowUndoConfirm(false)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {archives.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Archive className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">لا توجد أسابيع مؤرشفة بعد</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            عند الضغط على «إنهاء الأسبوع» في لوحة التحكم، سيتم حفظ نسخة كاملة من الأسبوع الحالي هنا وبدء أسبوع جديد.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {archives.map((entry, idx) => {
            const isExpanded = expandedId === entry.id;
            const txWithBalance = isExpanded
              ? computeRunningBalances(entry.transactions, entry.openingBalance)
              : [];

            return (
              <div key={entry.id} className="bg-white">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : entry.id);
                    }
                  }}
                  aria-expanded={isExpanded}
                  className="w-full px-5 py-4 text-right hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm sm:text-base font-bold text-slate-900">
                          الأسبوع {entry.weekNumber}
                          {entry.label ? ` — ${entry.label}` : ''}
                        </span>
                        {idx === 0 && (
                          <span className="text-xs font-medium text-[#0F2942]">· آخر إغلاق</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center flex-wrap gap-x-2 gap-y-0.5">
                        <span>
                          من {formatDateArabic(entry.startDate)} إلى {formatDateArabic(entry.endDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="font-num text-slate-700">{entry.transactions.length}</strong> حركة
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {entry.carryOverApplied
                            ? `ترحيل الرصيد (${formatSignedAmount(entry.carriedOverAmount)} ${currencyLabel})`
                            : 'تم تصفير الرصيد'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-right sm:text-left">
                        <span className="block text-[11px] text-slate-500">الرصيد عند الإغلاق</span>
                        <span
                          className={`font-num text-sm sm:text-base font-bold ${
                            entry.totals.availableBalance < 0 ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {formatSignedAmount(entry.totals.availableBalance)} {currencyLabel}
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-slate-400 shrink-0" />
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <span className="text-slate-500 block">المستلم</span>
                      <span className="font-num font-bold text-emerald-700">
                        {formatAmount(entry.totals.totalReceived)} {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">عهدة جديدة</span>
                      <span className="font-num font-bold text-[#0F2942]">
                        {formatAmount(entry.totals.totalNewCustody)} {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">تصفية قديمة</span>
                      <span className="font-num font-bold text-amber-800">
                        {formatAmount(entry.totals.totalOldSettlement)} {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">التحويلات</span>
                      <span className="font-num font-bold text-sky-900">
                        {formatAmount(entry.totals.totalTransfers)} {currencyLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 bg-slate-50/50 border-t border-slate-100 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-slate-600 space-y-0.5">
                        {entry.openingBalance !== 0 && (
                          <div>
                            الرصيد الافتتاحي المرحّل لهذا الأسبوع:{' '}
                            <strong className="font-num text-slate-900">
                              {formatSignedAmount(entry.openingBalance)} {currencyLabel}
                            </strong>
                          </div>
                        )}
                        {entry.notes && <div>ملاحظات: {entry.notes}</div>}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            exportArchivedWeekCsv(entry, currencyLabel);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                          <span>تصدير CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPrintArchive(entry);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5 text-slate-700" />
                          <span>طباعة</span>
                        </button>
                      </div>
                    </div>

                    {/* Member Snapshots */}
                    {entry.memberSnapshots.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold text-slate-700">ملخص أعضاء الفريق خلال الأسبوع</h3>
                        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                          <table className="w-full text-right border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="py-2 px-3">الاسم</th>
                                <th className="py-2 px-3">المسمى</th>
                                <th className="py-2 px-3 text-left">عهدة جديدة</th>
                                <th className="py-2 px-3 text-left">تصفية قديمة</th>
                                <th className="py-2 px-3 text-left">صافي التحويلات</th>
                                <th className="py-2 px-3 text-left">الإجمالي</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {entry.memberSnapshots.map((m) => (
                                <tr key={`${entry.id}-${m.memberId || m.name}`}>
                                  <td className="py-2 px-3 font-semibold text-slate-900">{m.name}</td>
                                  <td className="py-2 px-3 text-slate-500">{m.jobTitle || '—'}</td>
                                  <td className="py-2 px-3 text-left font-num text-[#0F2942]">
                                    {formatAmount(m.newCustodyTotal)}
                                  </td>
                                  <td className="py-2 px-3 text-left font-num text-amber-800">
                                    {formatAmount(m.oldSettlementTotal)}
                                  </td>
                                  <td
                                    className={`py-2 px-3 text-left font-num ${
                                      m.netTransfers > 0
                                        ? 'text-emerald-700'
                                        : m.netTransfers < 0
                                        ? 'text-red-700'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {formatSignedAmount(m.netTransfers)}
                                  </td>
                                  <td className="py-2 px-3 text-left font-num font-bold text-slate-900">
                                    {formatSignedAmount(m.overallTotal)} {currencyLabel}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Open Custody Snapshot at Close */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-700">
                          المتبقية معهم عهدة عند الإغلاق
                        </h3>
                        {entry.openCustodySnapshot && entry.openCustodySnapshot.length > 0 && (
                          <span className="text-[11px] text-slate-600">
                            <strong className="font-num text-slate-900">{entry.openCustodySnapshot.length}</strong> شخص
                            · مُرحّل:{' '}
                            <strong className="font-num text-[#0F2942]">
                              {formatAmount(
                                entry.openCustodySnapshot.reduce((acc, item) => acc + item.carriedOverAmount, 0)
                              )}{' '}
                              {currencyLabel}
                            </strong>
                            {' · '}مسوّى:{' '}
                            <strong className="font-num text-emerald-800">
                              {formatAmount(
                                entry.openCustodySnapshot.reduce((acc, item) => acc + item.settledAmount, 0)
                              )}{' '}
                              {currencyLabel}
                            </strong>
                          </span>
                        )}
                      </div>

                      {!entry.openCustodySnapshot || entry.openCustodySnapshot.length === 0 ? (
                        <p className="text-xs text-slate-500">لا توجد عهد مفتوحة متبقية مع الفريق عند إغلاق هذا الأسبوع.</p>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                          <table className="w-full text-right border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="py-2 px-3">الاسم</th>
                                <th className="py-2 px-3">المسمى الوظيفي</th>
                                <th className="py-2 px-3 text-left">قبل الترحيل</th>
                                <th className="py-2 px-3 text-left">مُرحّل للأسبوع الجديد</th>
                                <th className="py-2 px-3 text-left">مسوّى / مُغلق</th>
                                <th className="py-2 px-3 text-center">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {entry.openCustodySnapshot.map((item) => (
                                <tr key={`${entry.id}-open-${item.memberId || item.name}`}>
                                  <td className="py-2 px-3 font-semibold text-slate-900">{item.name}</td>
                                  <td className="py-2 px-3 text-slate-500">{item.jobTitle || '—'}</td>
                                  <td className="py-2 px-3 text-left font-num text-slate-700">
                                    {formatAmount(item.remainingAmount)} {currencyLabel}
                                  </td>
                                  <td className="py-2 px-3 text-left font-num font-bold text-[#0F2942]">
                                    {formatAmount(item.carriedOverAmount)} {currencyLabel}
                                  </td>
                                  <td className="py-2 px-3 text-left font-num text-emerald-800">
                                    {formatAmount(item.settledAmount)} {currencyLabel}
                                  </td>
                                  <td className="py-2 px-3 text-center whitespace-nowrap">
                                    <span
                                      className={`font-semibold ${
                                        item.resolution === 'settled'
                                          ? 'text-emerald-700'
                                          : item.resolution === 'partial'
                                          ? 'text-amber-800'
                                          : 'text-[#0F2942]'
                                      }`}
                                    >
                                      {item.resolution === 'settled'
                                        ? 'تمت التسوية / إغلاق'
                                        : item.resolution === 'partial'
                                        ? 'ترحيل جزئي'
                                        : 'ترحيل كامل'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Archived Week Transactions */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-700">
                        سجل حركات الأسبوع ({entry.transactions.length})
                      </h3>
                      {txWithBalance.length === 0 ? (
                        <p className="text-xs text-slate-500">لم تُسجل حركات مالية خلال هذا الأسبوع.</p>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                          <table className="w-full text-right border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                                <th className="py-2 px-3">التاريخ والوقت</th>
                                <th className="py-2 px-3">التصنيف</th>
                                <th className="py-2 px-3">الشخص / التفاصيل</th>
                                <th className="py-2 px-3">ملاحظات</th>
                                <th className="py-2 px-3 text-left">المبلغ</th>
                                <th className="py-2 px-3 text-left">الرصيد بعد</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {txWithBalance.map((tx) => {
                                const isReceived = tx.type === 'received';
                                const isTransfer = tx.type === 'transfer';
                                return (
                                  <tr key={tx.id}>
                                    <td className="py-2 px-3 whitespace-nowrap text-slate-700">
                                      {formatDateArabic(tx.dateTime)} ·{' '}
                                      <span className="font-num text-slate-500">{formatTimeArabic(tx.dateTime)}</span>
                                    </td>
                                    <td className="py-2 px-3 whitespace-nowrap font-semibold text-slate-800">
                                      {getTxCategoryText(tx)}
                                    </td>
                                    <td className="py-2 px-3 font-medium text-slate-900">{getTxPersonText(tx)}</td>
                                    <td className="py-2 px-3 text-slate-500 max-w-[200px] truncate">
                                      {tx.notes || '—'}
                                    </td>
                                    <td
                                      className={`py-2 px-3 text-left whitespace-nowrap font-num font-bold ${
                                        isReceived
                                          ? 'text-emerald-700'
                                          : isTransfer
                                          ? 'text-sky-900'
                                          : 'text-slate-900'
                                      }`}
                                    >
                                      {isTransfer ? '' : isReceived ? '+' : '-'}
                                      {formatAmount(tx.amount)} {currencyLabel}
                                    </td>
                                    <td className="py-2 px-3 text-left whitespace-nowrap font-num text-slate-600">
                                      {formatSignedAmount(tx.balanceAfter)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
