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
import { WeeklyTotals } from '../types';
import {
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
  OpenCustodyMemberInfo,
} from '../utils/formatters';

interface RolloverEntryState {
  enabled: boolean;
  amountStr: string;
}

interface EndWeekModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    label: string;
    notes: string;
    carryOver: boolean;
    memberRollovers: Record<string, number>;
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
  const [rollovers, setRollovers] = useState<Record<string, RolloverEntryState>>({});

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setNotes('');
      setCarryOver(true);
      const defaults: Record<string, RolloverEntryState> = {};
      for (const m of openCustodyMembers) {
        defaults[m.memberId] = {
          enabled: true,
          amountStr: String(m.remainingAmount),
        };
      }
      setRollovers(defaults);
    }
  }, [isOpen, openCustodyMembers]);

  const parseMemberRollover = (member: OpenCustodyMemberInfo): number => {
    const state = rollovers[member.memberId];
    if (!state || !state.enabled) return 0;
    const raw = parseFloat(state.amountStr);
    if (Number.isNaN(raw) || raw <= 0) return 0;
    const clamped = Math.min(member.remainingAmount, Math.max(0, raw));
    return Math.round(clamped * 100) / 100;
  };

  const summaryStats = useMemo(() => {
    let totalRemaining = 0;
    let totalCarriedOver = 0;
    let carriedMembersCount = 0;
    let settledOnlyMembersCount = 0;

    for (const m of openCustodyMembers) {
      totalRemaining += m.remainingAmount;
      const carried = parseMemberRollover(m);
      totalCarriedOver += carried;
      if (carried > 0) carriedMembersCount += 1;
      else settledOnlyMembersCount += 1;
    }

    const safeRemaining = Math.round(totalRemaining * 100) / 100;
    const safeCarried = Math.round(totalCarriedOver * 100) / 100;
    const safeSettled = Math.max(0, Math.round((safeRemaining - safeCarried) * 100) / 100);

    return {
      totalRemaining: safeRemaining,
      totalCarriedOver: safeCarried,
      totalSettled: safeSettled,
      carriedMembersCount,
      settledOnlyMembersCount,
    };
  }, [openCustodyMembers, rollovers]);

  if (!isOpen) return null;

  const isNegative = totals.availableBalance < 0;
  const nextWeekNumber = weekNumber + 1;

  const handleCarryAll = () => {
    const next: Record<string, RolloverEntryState> = {};
    for (const m of openCustodyMembers) {
      next[m.memberId] = {
        enabled: true,
        amountStr: String(m.remainingAmount),
      };
    }
    setRollovers(next);
  };

  const handleZeroAll = () => {
    const next: Record<string, RolloverEntryState> = {};
    for (const m of openCustodyMembers) {
      next[m.memberId] = {
        enabled: false,
        amountStr: '0',
      };
    }
    setRollovers(next);
  };

  const handleToggleMember = (member: OpenCustodyMemberInfo) => {
    setRollovers((prev) => {
      const current = prev[member.memberId];
      const nextEnabled = !(current?.enabled ?? true);
      const currentNum = parseFloat(current?.amountStr || '0');
      const restoredAmount =
        nextEnabled && (Number.isNaN(currentNum) || currentNum <= 0)
          ? String(member.remainingAmount)
          : nextEnabled
          ? String(Math.min(member.remainingAmount, currentNum))
          : '0';
      return {
        ...prev,
        [member.memberId]: {
          enabled: nextEnabled,
          amountStr: restoredAmount,
        },
      };
    });
  };

  const handleAmountChange = (member: OpenCustodyMemberInfo, value: string) => {
    if (value === '') {
      setRollovers((prev) => ({
        ...prev,
        [member.memberId]: { enabled: true, amountStr: '' },
      }));
      return;
    }
    const parsed = parseFloat(value);
    if (Number.isNaN(parsed)) return;
    if (parsed > member.remainingAmount) {
      setRollovers((prev) => ({
        ...prev,
        [member.memberId]: { enabled: true, amountStr: String(member.remainingAmount) },
      }));
      return;
    }
    if (parsed < 0) {
      setRollovers((prev) => ({
        ...prev,
        [member.memberId]: { enabled: false, amountStr: '0' },
      }));
      return;
    }
    setRollovers((prev) => ({
      ...prev,
      [member.memberId]: {
        enabled: parsed > 0,
        amountStr: value,
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const memberRollovers: Record<string, number> = {};
    for (const m of openCustodyMembers) {
      memberRollovers[m.memberId] = parseMemberRollover(m);
    }
    onConfirm({
      label: label.trim(),
      notes: notes.trim(),
      carryOver,
      memberRollovers,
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
              <span className="text-sm font-bold text-slate-900">الرصيد المتبقي الحالي معي</span>
              <span
                className={`font-num text-base font-bold ${
                  isNegative ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {formatSignedAmount(totals.availableBalance)} {currencyLabel}
              </span>
            </div>
          </div>

          {/* Open Custody Checklist with Per-Member Rollover Inputs */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#0F2942] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">نقل باقي العهدة للأسبوع الجديد</h3>
                  {openCustodyMembers.length > 0 && (
                    <p className="text-[11px] text-slate-600">
                      المتبقية معهم عهدة: <strong className="font-num text-slate-900">{openCustodyMembers.length}</strong> شخص ·
                      الإجمالي:{' '}
                      <strong className="font-num text-[#0F2942]">
                        {formatAmount(summaryStats.totalRemaining)} {currencyLabel}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {openCustodyMembers.length > 0 && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={handleCarryAll}
                    className="min-h-[34px] rounded-md border border-[#0F2942]/30 bg-white px-2.5 py-1 font-semibold text-[#0F2942] hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    ترحيل الكل
                  </button>
                  <button
                    type="button"
                    onClick={handleZeroAll}
                    className="min-h-[34px] rounded-md border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    عدم ترحيل / تصفير الكل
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
                  const state = rollovers[member.memberId] || {
                    enabled: true,
                    amountStr: String(member.remainingAmount),
                  };
                  const carriedAmount = parseMemberRollover(member);
                  const settledRemainder = Math.max(
                    0,
                    Math.round((member.remainingAmount - carriedAmount) * 100) / 100
                  );

                  return (
                    <div key={member.memberId} className="px-4 py-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={state.enabled}
                            onChange={() => handleToggleMember(member)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0F2942] shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">{member.name}</div>
                            <div className="text-[11px] text-slate-500 flex items-center flex-wrap gap-x-1.5">
                              <span>{member.jobTitle || 'عضو فريق'}</span>
                              {member.openingBalance > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    مرحّل سابقاً: <span className="font-num">{formatAmount(member.openingBalance)}</span>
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
                        </label>

                        <div className="text-left shrink-0">
                          <span className="block text-[10px] text-slate-500">المتبقي الحالي</span>
                          <span className="font-num text-sm font-bold text-slate-900">
                            {formatAmount(member.remainingAmount)}
                          </span>{' '}
                          <span className="text-[11px] text-slate-500">{currencyLabel}</span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pr-6">
                        <div className="flex items-center gap-2 flex-1">
                          <label
                            htmlFor={`rollover-amount-${member.memberId}`}
                            className="text-xs font-semibold text-slate-700 whitespace-nowrap"
                          >
                            مبلغ الترحيل
                          </label>
                          <input
                            id={`rollover-amount-${member.memberId}`}
                            type="number"
                            step="0.01"
                            min="0"
                            max={member.remainingAmount}
                            inputMode="decimal"
                            disabled={!state.enabled}
                            value={state.enabled ? state.amountStr : '0'}
                            onChange={(e) => handleAmountChange(member, e.target.value)}
                            className={`font-num w-full sm:w-32 min-h-[38px] rounded-lg border px-3 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 ${
                              state.enabled
                                ? 'border-slate-300 bg-white text-[#0F2942] focus:border-[#0F2942]'
                                : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          />
                          <span className="text-xs text-slate-500 shrink-0">{currencyLabel}</span>
                        </div>

                        <div className="text-[11px] flex items-center flex-wrap gap-x-2 shrink-0">
                          <span className="text-[#0F2942] font-semibold">
                            مُرحّل: <span className="font-num">{formatAmount(carriedAmount)}</span>
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className={settledRemainder > 0 ? 'text-emerald-800 font-semibold' : 'text-slate-500'}>
                            مسوّى / مُغلق: <span className="font-num">{formatAmount(settledRemainder)}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="px-4 py-2.5 bg-slate-50 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    إجمالي مبلغ الترحيل للأسبوع {nextWeekNumber}:{' '}
                    <strong className="font-num text-[#0F2942]">
                      {formatAmount(summaryStats.totalCarriedOver)} {currencyLabel}
                    </strong>{' '}
                    ({summaryStats.carriedMembersCount} عضو)
                  </span>
                  <span>
                    إجمالي المسوّى / المُغلق:{' '}
                    <strong className="font-num text-emerald-800">
                      {formatAmount(summaryStats.totalSettled)} {currencyLabel}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {openCustodyMembers.length > 0 && (
              <div className="px-4 py-2 bg-sky-50/70 border-t border-sky-100 text-[11px] text-sky-950">
                المبلغ المرحّل يُسجّل كـ«رصيد مرحّل من الأسبوع السابق» لكل عضو ولا يُخصم مرة أخرى من رصيدك المتبقي مع{' '}
                {sourceName}.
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
