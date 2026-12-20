import React from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CheckCircle2, Wallet } from 'lucide-react';
import { formatAmount } from '../utils/formatters';

interface SummaryCardsProps {
  openingBalance: number;
  totalReceived: number;
  totalDistributed: number;
  totalNewCustody: number;
  totalOldSettlement: number;
  availableBalance: number;
  receivedCount: number;
  distributedCount: number;
  newCustodyCount: number;
  oldSettlementCount: number;
  currencyLabel: string;
  lowBalanceThreshold: number;
  sourceName: string;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  openingBalance,
  totalReceived,
  totalDistributed,
  totalNewCustody,
  totalOldSettlement,
  availableBalance,
  receivedCount,
  distributedCount,
  newCustodyCount,
  oldSettlementCount,
  currencyLabel,
  lowBalanceThreshold,
  sourceName,
}) => {
  const isNegative = availableBalance < 0;
  const totalAvailableFunds = openingBalance + totalReceived;
  const isLow = !isNegative && totalAvailableFunds > 0 && availableBalance <= lowBalanceThreshold;
  const spentPercentage =
    totalAvailableFunds > 0 ? Math.min(100, Math.round((totalDistributed / totalAvailableFunds) * 100)) : 0;

  return (
    <section aria-label="ملخص العهدة" className="space-y-4">
      {isNegative && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <div className="text-sm leading-relaxed">
            <span className="font-bold">تنبيه عجز في الرصيد: </span>
            <span>
              إجمالي المبالغ الموزعة للفريق يتجاوز إجمالي المستلم بمقدار{' '}
              <strong className="font-num">{formatAmount(Math.abs(availableBalance))}</strong> {currencyLabel}. يرجى
              تسجيل عهدة مستلمة جديدة أو مراجعة الحركات.
            </span>
          </div>
        </div>
      )}

      {isLow && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-950"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="text-sm leading-relaxed">
            <span className="font-bold">تنبيه انخفاض الرصيد: </span>
            <span>
              الرصيد المتبقي معك الآن ({' '}
              <strong className="font-num">{formatAmount(availableBalance)}</strong> {currencyLabel}) وصل للحد الأدنى
              المحدد ({formatAmount(lowBalanceThreshold)} {currencyLabel}).
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {/* Card 1: Total Received */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-600">إجمالي المستلم من {sourceName}</span>
            <ArrowDownLeft className="h-5 w-5 shrink-0 text-emerald-600" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-num text-2xl sm:text-3xl font-bold text-slate-900">
              {formatAmount(totalReceived)}
            </span>
            <span className="text-sm font-medium text-slate-500">{currencyLabel}</span>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 flex items-center gap-1.5">
            <span>عدد دفعات الاستلام</span>
            <span aria-hidden="true">·</span>
            <span className="font-num font-semibold text-slate-700">{receivedCount}</span>
          </div>
        </div>

        {/* Card 2: Total Distributed + Category Counters */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">إجمالي المصروف / الموزع للفريق</span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-[#0F2942]" />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-num text-2xl sm:text-3xl font-bold text-slate-900">
                  {formatAmount(totalDistributed)}
                </span>
                <span className="text-sm font-medium text-slate-500">{currencyLabel}</span>
              </div>
              <span className="font-num text-xs text-slate-500">
                {spentPercentage}% · {distributedCount} حركة
              </span>
            </div>
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-500">عهدة جديدة ({newCustodyCount})</div>
              <div className="font-num font-bold text-[#0F2942] mt-0.5">
                {formatAmount(totalNewCustody)} <span className="font-sans font-normal text-slate-500">{currencyLabel}</span>
              </div>
            </div>
            <div className="border-r border-slate-100 pr-3">
              <div className="text-slate-500">تصفية قديمة ({oldSettlementCount})</div>
              <div className="font-num font-bold text-amber-800 mt-0.5">
                {formatAmount(totalOldSettlement)} <span className="font-sans font-normal text-slate-500">{currencyLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Current Available Balance */}
        <div
          className={`flex flex-col justify-between rounded-xl border p-5 ${
            isNegative
              ? 'border-red-300 bg-red-50/40'
              : isLow
              ? 'border-amber-300 bg-amber-50/40'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700">الرصيد المتبقي معي الآن</span>
            <Wallet
              className={`h-5 w-5 shrink-0 ${
                isNegative ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-[#0F2942]'
              }`}
            />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span
              className={`font-num text-2xl sm:text-3xl font-bold ${
                isNegative ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-slate-900'
              }`}
            >
              {availableBalance < 0 ? `-${formatAmount(Math.abs(availableBalance))}` : formatAmount(availableBalance)}
            </span>
            <span className="text-sm font-medium text-slate-500">{currencyLabel}</span>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3 text-xs space-y-1">
            {openingBalance !== 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>رصيد مرحّل من الأسبوع السابق</span>
                <span className="font-num font-semibold text-slate-900">
                  {openingBalance > 0
                    ? `+${formatAmount(openingBalance)}`
                    : `-${formatAmount(Math.abs(openingBalance))}`}{' '}
                  {currencyLabel}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              {isNegative ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  <span className="font-semibold text-red-700">رصيد بالسالب — يتطلب تغطية</span>
                </>
              ) : isLow ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span className="font-semibold text-amber-800">رصيد منخفض</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="text-slate-600">
                    {totalAvailableFunds === 0 ? 'جاهز لاستلام أول عهدة' : 'الرصيد متاح للصرف'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
