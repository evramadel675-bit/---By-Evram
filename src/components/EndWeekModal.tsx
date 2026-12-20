import React, { useEffect, useState } from 'react';
import { CalendarCheck2, Check, RefreshCw, RotateCcw, X } from 'lucide-react';
import { WeeklyTotals } from '../types';
import { formatAmount, formatDateArabic, formatSignedAmount } from '../utils/formatters';

interface EndWeekModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: { label: string; notes: string; carryOver: boolean }) => void;
  weekNumber: number;
  weekStartDate: string;
  totals: WeeklyTotals;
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
  transactionCount,
  sourceName,
  currencyLabel,
}) => {
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [carryOver, setCarryOver] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setNotes('');
      setCarryOver(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isNegative = totals.availableBalance < 0;
  const nextWeekNumber = weekNumber + 1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      label: label.trim(),
      notes: notes.trim(),
      carryOver,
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
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Current Week Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-sm">
            <div className="text-xs font-bold text-slate-700 pb-1 border-b border-slate-200/80">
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

          {/* Carry Over vs Reset Balance */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-800">
              ماذا يحدث للرصيد المتبقي في الأسبوع {nextWeekNumber}؟
            </span>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => setCarryOver(true)}
                className={`w-full min-h-[60px] rounded-xl border p-3.5 text-right transition-colors flex items-start gap-3 cursor-pointer ${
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
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    يبدأ الأسبوع {nextWeekNumber} برصيد افتتاحي قدره{' '}
                    <strong className="font-num text-slate-900">
                      {formatSignedAmount(totals.availableBalance)} {currencyLabel}
                    </strong>{' '}
                    مع تصفير عدادات الصرف والأعضاء.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCarryOver(false)}
                className={`w-full min-h-[60px] rounded-xl border p-3.5 text-right transition-colors flex items-start gap-3 cursor-pointer ${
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
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    يتم تسوية الرصيد مع {sourceName} ويبدأ الأسبوع {nextWeekNumber} برصيد <strong className="font-num text-slate-900">0 {currencyLabel}</strong>.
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

          <p className="text-xs text-slate-500 leading-relaxed">
            سيتم حفظ نسخة كاملة من الأسبوع {weekNumber} وجميع حركاته وإجماليات الأعضاء داخل{' '}
            <strong>«سجل الأسابيع السابقة»</strong> قبل بدء الأسبوع {nextWeekNumber}.
          </p>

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
