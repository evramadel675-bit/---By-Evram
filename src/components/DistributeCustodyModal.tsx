import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpRight, UserPlus, X } from 'lucide-react';
import { TeamMember } from '../types';
import { formatAmount, getCurrentLocalDateTimeInput } from '../utils/formatters';

interface DistributeCustodyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: { memberId: string; amount: number; dateTime: string; notes: string }) => void;
  onQuickAddMember: () => void;
  members: TeamMember[];
  initialMemberId?: string;
  currentBalance: number;
  currencyLabel: string;
}

export const DistributeCustodyModal: React.FC<DistributeCustodyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onQuickAddMember,
  members,
  initialMemberId,
  currentBalance,
  currencyLabel,
}) => {
  const activeMembers = members.filter((m) => m.isActive);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dateTime, setDateTime] = useState(getCurrentLocalDateTimeInput());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultId =
        initialMemberId && activeMembers.some((m) => m.id === initialMemberId)
          ? initialMemberId
          : activeMembers[0]?.id || '';
      setSelectedMemberId(defaultId);
      setAmountStr('');
      setDateTime(getCurrentLocalDateTimeInput());
      setNotes('');
      setError('');
    }
  }, [isOpen, initialMemberId]);

  if (!isOpen) return null;

  const parsedAmount = parseFloat(amountStr);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isValidAmount ? currentBalance - parsedAmount : currentBalance;
  const willGoNegative = isValidAmount && projectedBalance < 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setError('يرجى اختيار أحد أعضاء الفريق أولاً.');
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
      memberId: selectedMemberId,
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
        aria-labelledby="distribute-modal-title"
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F2942]/10 text-[#0F2942]">
              <ArrowUpRight className="h-5 w-5" />
            </div>
            <h2 id="distribute-modal-title" className="text-lg font-bold text-slate-900">
              صرف عهدة لعضو الفريق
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

        {activeMembers.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">لا يوجد أعضاء فريق نشطين حالياً</p>
            <p className="text-xs text-slate-600">أضف أعضاء الفريق أولاً لتتمكن من صرف العهدة لهم ومتابعة مصروفاتهم.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickAddMember();
              }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>إضافة عضو فريق جديد</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="distribute-member" className="text-sm font-semibold text-slate-800">
                  عضو الفريق المستلم
                </label>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onQuickAddMember();
                  }}
                  className="text-xs font-semibold text-[#0F2942] hover:underline cursor-pointer"
                >
                  + إضافة عضو جديد
                </button>
              </div>
              <select
                id="distribute-member"
                value={selectedMemberId}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.jobTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="distribute-amount" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  المبلغ المصروف ({currencyLabel})
                </label>
                <input
                  id="distribute-amount"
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
                <label htmlFor="distribute-datetime" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  التاريخ والوقت
                </label>
                <input
                  id="distribute-datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="font-num w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="distribute-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
                غرض الصرف / ملاحظات العمل (اختياري)
              </label>
              <textarea
                id="distribute-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: شراء مستلزمات صيانة، مصاريف انتقالات..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs border flex items-center justify-between gap-2 ${
                willGoNegative
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {willGoNegative && <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />}
                <span>الرصيد المتاح بعد الصرف:</span>
              </div>
              <span className={`font-num text-sm font-bold ${willGoNegative ? 'text-red-700' : 'text-slate-900'}`}>
                {projectedBalance < 0
                  ? `-${formatAmount(Math.abs(projectedBalance))}`
                  : formatAmount(projectedBalance)}{' '}
                {currencyLabel}
              </span>
            </div>

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
              >
                تأكيد صرف العهدة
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
        )}
      </div>
    </div>
  );
};
