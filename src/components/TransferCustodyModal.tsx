import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Info, UserPlus, X } from 'lucide-react';
import { TeamMember } from '../types';
import { formatAmount, getCurrentLocalDateTimeInput, MemberBalanceStats } from '../utils/formatters';

interface TransferCustodyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    fromMemberId: string;
    toMemberId: string;
    amount: number;
    dateTime: string;
    notes: string;
  }) => void;
  onQuickAddMember: () => void;
  members: TeamMember[];
  memberStatsMap: Map<string, MemberBalanceStats>;
  initialFromMemberId?: string;
  sourceName: string;
  currencyLabel: string;
}

export const TransferCustodyModal: React.FC<TransferCustodyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onQuickAddMember,
  members,
  memberStatsMap,
  initialFromMemberId,
  sourceName,
  currencyLabel,
}) => {
  const activeMembers = members.filter((m) => m.isActive);
  const [fromMemberId, setFromMemberId] = useState('');
  const [toMemberId, setToMemberId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dateTime, setDateTime] = useState(getCurrentLocalDateTimeInput());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultFrom =
        initialFromMemberId && activeMembers.some((m) => m.id === initialFromMemberId)
          ? initialFromMemberId
          : activeMembers[0]?.id || '';
      const defaultTo = activeMembers.find((m) => m.id !== defaultFrom)?.id || '';
      setFromMemberId(defaultFrom);
      setToMemberId(defaultTo);
      setAmountStr('');
      setDateTime(getCurrentLocalDateTimeInput());
      setNotes('');
      setError('');
    }
  }, [isOpen, initialFromMemberId]);

  if (!isOpen) return null;

  const parsedAmount = parseFloat(amountStr);
  const isValidAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const senderCurrent = memberStatsMap.get(fromMemberId)?.overallTotal || 0;
  const receiverCurrent = memberStatsMap.get(toMemberId)?.overallTotal || 0;
  const senderProjected = isValidAmount ? senderCurrent - parsedAmount : senderCurrent;
  const receiverProjected = isValidAmount ? receiverCurrent + parsedAmount : receiverCurrent;

  const handleSwap = () => {
    setFromMemberId(toMemberId);
    setToMemberId(fromMemberId);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromMemberId || !toMemberId) {
      setError('يرجى اختيار المرسل والمستلم.');
      return;
    }
    if (fromMemberId === toMemberId) {
      setError('لا يمكن التحويل لنفس الشخص، يرجى اختيار شخصين مختلفين.');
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
      fromMemberId,
      toMemberId,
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
        aria-labelledby="transfer-modal-title"
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-800">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <h2 id="transfer-modal-title" className="text-lg font-bold text-slate-900">
              تحويل بين الأشخاص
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

        {activeMembers.length < 2 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">
              يتطلب التحويل وجود عضوين نشطين على الأقل في الفريق
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              يوجد حالياً {activeMembers.length} عضو نشط. أضف عضواً آخر لتتمكن من تحويل العهدة بين أعضاء الفريق.
            </p>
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
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-950 flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-sky-700 mt-0.5" />
              <span>
                التحويل ينقل المبلغ من عهدة المرسل إلى المستلم فقط، ولا يغيّر من رصيدك المتبقي المستلم من{' '}
                <strong>{sourceName}</strong>.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
              <div>
                <label htmlFor="transfer-from" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  من شخص (المرسل)
                </label>
                <select
                  id="transfer-from"
                  value={fromMemberId}
                  onChange={(e) => {
                    setFromMemberId(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                >
                  {activeMembers.map((m) => {
                    const bal = memberStatsMap.get(m.id)?.overallTotal || 0;
                    return (
                      <option key={m.id} value={m.id}>
                        {m.name} ({formatAmount(bal)} {currencyLabel})
                      </option>
                    );
                  })}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwap}
                title="تبديل المرسل والمستلم"
                aria-label="تبديل المرسل والمستلم"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer mx-auto sm:mx-0"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <div>
                <label htmlFor="transfer-to" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  إلى شخص (المستلم)
                </label>
                <select
                  id="transfer-to"
                  value={toMemberId}
                  onChange={(e) => {
                    setToMemberId(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                >
                  {activeMembers.map((m) => {
                    const bal = memberStatsMap.get(m.id)?.overallTotal || 0;
                    return (
                      <option key={m.id} value={m.id}>
                        {m.name} ({formatAmount(bal)} {currencyLabel})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="transfer-amount" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  المبلغ المحوّل ({currencyLabel})
                </label>
                <input
                  id="transfer-amount"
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
                <label htmlFor="transfer-datetime" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  التاريخ والوقت
                </label>
                <input
                  id="transfer-datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="font-num w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="transfer-notes" className="block text-sm font-semibold text-slate-800 mb-1.5">
                ملاحظات (اختياري)
              </label>
              <textarea
                id="transfer-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: تحويل باقي عهدة الموقع لاستكمال أعمال التركيب..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>

            {fromMemberId && toMemberId && fromMemberId !== toMemberId && (
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs border border-slate-200">
                <div>
                  <span className="text-slate-500 block">عهدة المرسل بعد التحويل:</span>
                  <span
                    className={`font-num text-sm font-bold ${
                      senderProjected < 0 ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {senderProjected < 0
                      ? `-${formatAmount(Math.abs(senderProjected))}`
                      : formatAmount(senderProjected)}{' '}
                    {currencyLabel}
                  </span>
                </div>
                <div className="border-r border-slate-200 pr-3">
                  <span className="text-slate-500 block">عهدة المستلم بعد التحويل:</span>
                  <span className="font-num text-sm font-bold text-emerald-700">
                    {formatAmount(receiverProjected)} {currencyLabel}
                  </span>
                </div>
              </div>
            )}

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
              >
                تأكيد التحويل بين الأشخاص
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
