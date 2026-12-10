import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, X } from 'lucide-react';
import { formatAmount, getCurrentLocalDateTimeInput } from '../utils/formatters';

interface ReceiveCustodyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: { sourceName: string; amount: number; dateTime: string; notes: string }) => void;
  defaultSourceName: string;
  currentBalance: number;
  currencyLabel: string;
}

export const ReceiveCustodyModal: React.FC<ReceiveCustodyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  defaultSourceName,
  currentBalance,
  currencyLabel,
}) => {
  const [sourceName, setSourceName] = useState(defaultSourceName);
  const [amountStr, setAmountStr] = useState('');
  const [dateTime, setDateTime] = useState(getCurrentLocalDateTimeInput());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSourceName(defaultSourceName);
      setAmountStr('');
      setDateTime(getCurrentLocalDateTimeInput());
      setNotes('');
      setError('');
    }
  }, [isOpen, defaultSourceName]);

  if (!isOpen) return null;

  const parsedAmount = parseFloat(amountStr);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isValidAmount ? currentBalance + parsedAmount : currentBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceName.trim()) {
      setError('يرجى إدخال اسم مصدر العهدة.');
      return;
    }
    if (!isValidAmount) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!dateTime) {
      setError('يرجى تحديد التاريخ والوقت.');
      return;
    }

    onSubmit({
      sourceName: sourceName.trim(),
      amount: Math.round(parsedAmount * 100) / 100,
      dateTime,
      notes: notes.trim(),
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
        aria-labelledby="receive-modal-title"
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
            <h2 id="receive-modal-title" className="text-lg font-bold text-slate-900">
              استلام عهدة جديدة
            </h2>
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
          <div>
            <label htmlFor="receive-source" className="block text-sm font-semibold text-slate-800 mb-1.5">
              المُسلِّم / مصدر العهدة
            </label>
            <input
              id="receive-source"
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="المهندس مصطفى ماهر"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="receive-amount" className="block text-sm font-semibold text-slate-800 mb-1.5">
                المبلغ المستلم ({currencyLabel})
              </label>
              <input
                id="receive-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                autoFocus
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0.00"
                className="font-num w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div>
              <label htmlFor="receive-datetime" className="block text-sm font-semibold text-slate-800 mb-1.5">
                التاريخ والوقت
              </label>
              <input
                id="receive-datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="font-num w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="receive-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
              ملاحظات (اختياري)
            </label>
            <textarea
              id="receive-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: دفعة عهدة أسبوعية لمصاريف الموقع"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200">
            <span>الرصيد المتاح بعد الإضافة:</span>
            <span className="font-num text-sm font-bold text-emerald-700">
              {formatAmount(projectedBalance)} {currencyLabel}
            </span>
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              تأكيد استلام العهدة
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
