import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { OpenCustodyResolution, WeeklyTotals } from '../types';
import {
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
  OpenCustodyMemberInfo,
} from '../utils/formatters';

interface EndWeekModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    label: string;
    notes: string;
    carryOver: boolean;
    memberResolutions: Record<string, OpenCustodyResolution>;
  }) => void;
  weekNumber: number;
  weekStartDate: string;
  totals: WeeklyTotals;
  openCustodyMembers: OpenCustodyMemberInfo[];
  transactionCount: number;
  sourceName: string;
  currencyLabel: string;
}

export const EndWeekModal: React.FC<EndWeekModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  weekNumber,
  weekStartDate,
  totals,
  openCustodyMembers,
  transactionCount,
  sourceName,
  currencyLabel,
}) => {
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [carryOver, setCarryOver] = useState(true);
  const [memberResolutions, setMemberResolutions] = useState<Record<string, OpenCustodyResolution>>({});

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setNotes('');
      setCarryOver(true);
      const defaults: Record<string, OpenCustodyResolution> = {};
      for (const m of openCustodyMembers) {
        defaults[m.memberId] = 'carry_over';
      }
      setMemberResolutions(defaults);
    }
  }, [isOpen, openCustodyMembers]);

  const totalOpenCustodySum = useMemo(
    () =>
      Math.round(
        openCustodyMembers.reduce((acc, m) => acc + m.remainingAmount, 0) * 100
      ) / 100,
    [openCustodyMembers]
  );

  const carriedOverMembersCount = openCustodyMembers.filter(
    (m) => (memberResolutions[m.memberId] || 'carry_over') === 'carry_over'
  ).length;
  const settledMembersCount = openCustodyMembers.length - carriedOverMembersCount;

  if (!isOpen) return null;

  const isNegative = totals.availableBalance < 0;
  const nextWeekNumber = weekNumber + 1;

  const setAllResolutions = (resolution: OpenCustodyResolution) => {
    const next: Record<string, OpenCustodyResolution> = {};
    for (const m of openCustodyMembers) {
      next[m.memberId] = resolution;
    }
    setMemberResolutions(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalResolutions: Record<string, OpenCustodyResolution> = {};
    for (const m of openCustodyMembers) {
      finalResolutions[m.memberId] = memberResolutions[m.memberId] || 'carry_over';
    }
    onConfirm({
      label: label.trim(),
      notes: notes.trim(),
      carryOver,
      memberResolutions: finalResolutions,
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-week-modal-title"
        className="w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F2942]/10 text-[#0F2942]">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="end-week-modal-title" className="text-lg font-bold text-slate-900">
                إنهاء الأسبوع {weekNumber}
              </h2>
              <p className="text-xs text-slate-500">
                من {formatDateArabic(weekStartDate)} · {transactionCount} حركة مسجلة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Current Week Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2 text-sm">
            <div className="text-xs font-bold text-slate-700 pb-1.5 border-b border-slate-200/80">
              ملخص تصفية الأسبوع {weekNumber}
            </div>

            {totals.openingBalance !== 0 && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">رصيد مرحّل من الأسبوع السابق</span>
                <span className="font-num font-semibold text-slate-800">
                  {formatSignedAmount(totals.openingBalance)} {currencyLabel}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">إجمالي المستلم من {sourceName}</span>
              <span className="font-num font-bold text-emerald-700">
                +{formatAmount(totals.totalReceived)} {currencyLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">إجمالي عهدة جديدة ({totals.newCustodyCount})</span>
              <span className="font-num font-bold text-[#0F2942]">
                -{formatAmount(totals.totalNewCustody)} {currencyLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">إجمالي تصفية قديمة ({totals.oldSettlementCount})</span>
              <span className="font-num font-bold text-amber-800">
                -{formatAmount(totals.totalOldSettlement)} {currencyLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">إجمالي التحويلات الداخلية ({totals.transferCount})</span>
              <span className="font-num font-semibold text-sky-900">
                {formatAmount(totals.totalTransfers)} {currencyLabel}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
              <span className="text-sm font-bold text-slate-900">الرصيد المتبقي الحالي</span>
              <span
                className={`font-num text-base font-bold ${
                  isNegative ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {formatSignedAmount(totals.availableBalance)} {currencyLabel}
              </span>
            </div>
          </div>

          {/* Open Custody Checklist */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#0F2942] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">المتبقية معهم عهدة</h3>
                  {openCustodyMembers.length > 0 && (
                    <p className="text-[11px] text-slate-600">
                      <strong className="font-num text-slate-900">{openCustodyMembers.length}</strong> شخص · الإجمالي:{' '}
                      <strong className="font-num text-[#0F2942]">
                        {formatAmount(totalOpenCustodySum)} {currencyLabel}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {openCustodyMembers.length > 1 && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAllResolutions('carry_over')}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    ترحيل الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllResolutions('settled')}
                    className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    تسوية الكل
                  </button>
                </div>
              )}
            </div>

            {openCustodyMembers.length === 0 ? (
              <div className="px-4 py-6 text-center flex flex-col items-center gap-1.5">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <p className="text-sm font-semibold text-slate-900">لا توجد عهد مفتوحة متبقية مع الفريق</p>
                <p className="text-xs text-slate-500">جميع عهد أعضاء الفريق مسوّاة لهذا الأسبوع.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {openCustodyMembers.map((member) => {
                  const resolution = memberResolutions[member.memberId] || 'carry_over';
                  return (
                    <div key={member.memberId} className="px-4 py-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">{member.name}</div>
                          <div className="text-[11px] text-slate-500 flex items-center flex-wrap gap-x-1.5">
                            <span>{member.jobTitle || 'عضو فريق'}</span>
                            {member.openingBalance > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  مرحّل: <span className="font-num">{formatAmount(member.openingBalance)}</span>
                                </span>
                              </>
                            )}
                            {member.newCustodyTotal > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  جديدة: <span className="font-num">{formatAmount(member.newCustodyTotal)}</span>
                                </span>
                              </>
                            )}
                            {member.netTransfers !== 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  تحويلات:{' '}
                                  <span className="font-num">{formatSignedAmount(member.netTransfers)}</span>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <span className="font-num text-sm font-bold text-[#0F2942]">
                            {formatAmount(member.remainingAmount)}
                          </span>{' '}
                          <span className="text-[11px] text-slate-500">{currencyLabel}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                        <button
                          type="button"
                          onClick={() =>
                            setMemberResolutions((prev) => ({
                              ...prev,
                              [member.memberId]: 'carry_over',
                            }))
                          }
                          className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            resolution === 'carry_over'
                              ? 'bg-white text-[#0F2942] shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          ترحيل للأسبوع الجديد
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMemberResolutions((prev) => ({
                              ...prev,
                              [member.memberId]: 'settled',
                            }))
                          }
                          className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            resolution === 'settled'
                              ? 'bg-white text-emerald-800 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          تمت التسوية / إغلاق
                        </button>
                      </div>
                    </div>
                  );
                })}
                <div className="px-4 py-2 bg-slate-50/70 text-[11px] text-slate-600 flex flex-wrap items-center gap-x-2">
                  <span>سيتم ترحيل: <strong className="font-num text-[#0F2942]">{carriedOverMembersCount}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>تمت تسويته: <strong className="font-num text-emerald-800">{settledMembersCount}</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Carry Over vs Reset My Main Balance */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-800">
              ماذا يحدث لرصيدك المتبقي مع {sourceName} في الأسبوع {nextWeekNumber}؟
            </span>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setCarryOver(true)}
                className={`w-full min-h-[56px] rounded-xl border p-3 text-right transition-colors flex items-start gap-3 cursor-pointer ${
                  carryOver
                    ? 'border-[#0F2942] bg-[#0F2942]/5 text-[#0F2942]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    carryOver
                      ? 'border-[#0F2942] bg-[#0F2942] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {carryOver && <Check className="h-3 w-3" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    <span>ترحيل الرصيد المتبقي للأسبوع الجديد</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    يبدأ الأسبوع {nextWeekNumber} برصيد افتتاحي{' '}
                    <strong className="font-num text-slate-900">
                      {formatSignedAmount(totals.availableBalance)} {currencyLabel}
                    </strong>
                    .
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCarryOver(false)}
                className={`w-full min-h-[56px] rounded-xl border p-3 text-right transition-colors flex items-start gap-3 cursor-pointer ${
                  !carryOver
                    ? 'border-amber-600 bg-amber-50 text-amber-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    !carryOver
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {!carryOver && <Check className="h-3 w-3" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <RotateCcw className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>تصفير الرصيد والبدء من صفر</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    يبدأ الأسبوع {nextWeekNumber} برصيد <strong className="font-num text-slate-900">0 {currencyLabel}</strong>.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="end-week-label" className="block text-sm font-semibold text-slate-800 mb-1.5">
                عنوان / وصف الأسبوع (اختياري)
              </label>
              <input
                id="end-week-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="مثال: أسبوع منتصف ديسمبر — موقع المعادي"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div>
              <label htmlFor="end-week-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
                ملاحظات التصفية الأسبوعية (اختياري)
              </label>
              <textarea
                id="end-week-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: تم استلام الفواتير ومطابقة العهدة مع جميع أعضاء الفريق"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
            >
              تأكيد إنهاء الأسبوع وبدء الأسبوع {nextWeekNumber}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
