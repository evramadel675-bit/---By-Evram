import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  FilterX,
  History,
  ReceiptText,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { TeamMember, TransactionWithBalance } from '../types';
import {
  formatAmount,
  formatDateArabic,
  formatDateKey,
  formatTimeArabic,
  getOutgoingCategory,
} from '../utils/formatters';

interface TransactionHistorySectionProps {
  transactions: TransactionWithBalance[];
  members: TeamMember[];
  sourceName: string;
  currencyLabel: string;
  onDeleteTransaction: (txId: string) => void;
  compact?: boolean;
  onViewAll?: () => void;
}

type HistoryFilter = 'all' | 'received' | 'distributed' | 'new_custody' | 'old_settlement' | 'transfer';

export const TransactionHistorySection: React.FC<TransactionHistorySectionProps> = ({
  transactions,
  members,
  sourceName,
  currencyLabel,
  onDeleteTransaction,
  compact = false,
  onViewAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<HistoryFilter>('all');
  const [personFilter, setPersonFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const uniquePeople = useMemo(() => {
    const names = new Set<string>();
    names.add(sourceName);
    for (const m of members) names.add(m.name);
    for (const tx of transactions) {
      if (tx.type === 'transfer') {
        if (tx.fromPersonName) names.add(tx.fromPersonName);
        if (tx.toPersonName) names.add(tx.toPersonName);
      } else {
        names.add(tx.personName);
      }
    }
    return Array.from(names);
  }, [members, transactions, sourceName]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter === 'received' && tx.type !== 'received') return false;
      if (typeFilter === 'distributed' && tx.type !== 'distributed') return false;
      if (typeFilter === 'transfer' && tx.type !== 'transfer') return false;
      if (
        typeFilter === 'new_custody' &&
        (tx.type !== 'distributed' || getOutgoingCategory(tx) !== 'new_custody')
      ) {
        return false;
      }
      if (
        typeFilter === 'old_settlement' &&
        (tx.type !== 'distributed' || getOutgoingCategory(tx) !== 'old_settlement')
      ) {
        return false;
      }

      if (personFilter !== 'all') {
        if (tx.type === 'transfer') {
          if (tx.fromPersonName !== personFilter && tx.toPersonName !== personFilter) {
            return false;
          }
        } else if (tx.personName !== personFilter) {
          return false;
        }
      }

      const txDate = formatDateKey(tx.dateTime);
      if (dateFrom && txDate < dateFrom) return false;
      if (dateTo && txDate > dateTo) return false;

      if (!q) return true;
      return (
        tx.personName.toLowerCase().includes(q) ||
        tx.jobTitle.toLowerCase().includes(q) ||
        (tx.fromPersonName || '').toLowerCase().includes(q) ||
        (tx.toPersonName || '').toLowerCase().includes(q) ||
        (tx.fromJobTitle || '').toLowerCase().includes(q) ||
        (tx.toJobTitle || '').toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q) ||
        String(tx.amount).includes(q)
      );
    });
  }, [transactions, typeFilter, personFilter, dateFrom, dateTo, searchQuery]);

  const displayedList = compact ? filtered.slice(0, 6) : filtered;
  const hasActiveFilters =
    typeFilter !== 'all' || personFilter !== 'all' || dateFrom !== '' || dateTo !== '' || searchQuery !== '';

  const filteredSummary = useMemo(() => {
    let incoming = 0;
    let newCustody = 0;
    let oldSettlement = 0;
    let transfersTotal = 0;
    for (const tx of filtered) {
      if (tx.type === 'received') {
        incoming += tx.amount;
      } else if (tx.type === 'transfer') {
        transfersTotal += tx.amount;
      } else if (getOutgoingCategory(tx) === 'old_settlement') {
        oldSettlement += tx.amount;
      } else {
        newCustody += tx.amount;
      }
    }
    return {
      incoming: Math.round(incoming * 100) / 100,
      newCustody: Math.round(newCustody * 100) / 100,
      oldSettlement: Math.round(oldSettlement * 100) / 100,
      transfersTotal: Math.round(transfersTotal * 100) / 100,
    };
  }, [filtered]);

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setPersonFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const renderCategoryBadge = (tx: TransactionWithBalance) => {
    if (tx.type === 'received') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          <ArrowDownLeft className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>مستلم</span>
        </span>
      );
    }
    if (tx.type === 'transfer') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-xs font-semibold text-sky-900 whitespace-nowrap">
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-sky-700" />
          <span>تحويل بين الأشخاص</span>
        </span>
      );
    }
    const category = getOutgoingCategory(tx);
    if (category === 'old_settlement') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900 whitespace-nowrap">
          <ReceiptText className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>تصفية قديمة</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-[#0F2942] whitespace-nowrap">
        <Wallet className="h-3.5 w-3.5 shrink-0 text-[#0F2942]" />
        <span>عهدة جديدة</span>
      </span>
    );
  };

  const getPrimaryTitle = (tx: TransactionWithBalance) => {
    if (tx.type === 'transfer') {
      return `تحويل من ${tx.fromPersonName || '—'} إلى ${tx.toPersonName || '—'}`;
    }
    return tx.personName;
  };

  const getSubtitle = (tx: TransactionWithBalance) => {
    if (tx.type === 'transfer') {
      if (tx.fromJobTitle || tx.toJobTitle) {
        return `${tx.fromJobTitle || '—'} ← ${tx.toJobTitle || '—'}`;
      }
      return 'تحويل داخلي بين الفريق';
    }
    return tx.jobTitle || (tx.type === 'received' ? 'مصدر العهدة' : '—');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {compact ? 'أحدث حركات العهدة' : 'سجل الحركات الكامل'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            سجل زمني للمبالغ المستلمة، العُهد الجديدة، التصفيات القديمة، والتحويلات بين الفريق
          </p>
        </div>

        {compact && onViewAll && transactions.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="min-h-[40px] text-xs sm:text-sm font-semibold text-[#0F2942] hover:underline px-2 cursor-pointer"
          >
            عرض كل السجل ({transactions.length})
          </button>
        )}
      </div>

      {!compact && transactions.length > 0 && (
        <div className="space-y-3 px-5 py-3.5 bg-slate-50/70 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم، المسمى الوظيفي، المبلغ أو الملاحظات..."
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white pr-9 pl-3 py-1.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
              />
            </div>

            <div className="flex items-center flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1">
              {(
                [
                  { id: 'all', label: 'الكل', activeCls: 'bg-white text-slate-900 shadow-xs' },
                  { id: 'received', label: 'مستلم', activeCls: 'bg-white text-emerald-700 shadow-xs' },
                  { id: 'distributed', label: 'كل المصروف', activeCls: 'bg-white text-slate-900 shadow-xs' },
                  { id: 'new_custody', label: 'عهدة جديدة', activeCls: 'bg-white text-[#0F2942] shadow-xs' },
                  { id: 'old_settlement', label: 'تصفية قديمة', activeCls: 'bg-white text-amber-800 shadow-xs' },
                  { id: 'transfer', label: 'تحويلات', activeCls: 'bg-white text-sky-900 shadow-xs' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === tab.id ? tab.activeCls : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[180px] flex-1 sm:flex-initial">
              <label htmlFor="filter-person" className="sr-only">
                تصفية حسب الشخص
              </label>
              <select
                id="filter-person"
                value={personFilter}
                onChange={(e) => setPersonFilter(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-800 focus:border-[#0F2942] focus:outline-none"
              >
                <option value="all">جميع الأشخاص</option>
                {uniquePeople.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>من:</span>
              <input
                type="date"
                aria-label="من تاريخ"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="font-num min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0F2942] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>إلى:</span>
              <input
                type="date"
                aria-label="إلى تاريخ"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="font-num min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0F2942] focus:outline-none"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>مسح الفلاتر</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-600">
            <span>
              النتائج: <strong className="font-num text-slate-900">{filtered.length}</strong> حركة
            </span>
            <span aria-hidden="true">·</span>
            <span>
              المستلم:{' '}
              <strong className="font-num text-emerald-700">
                +{formatAmount(filteredSummary.incoming)} {currencyLabel}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              عهدة جديدة:{' '}
              <strong className="font-num text-[#0F2942]">
                -{formatAmount(filteredSummary.newCustody)} {currencyLabel}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              تصفية قديمة:{' '}
              <strong className="font-num text-amber-800">
                -{formatAmount(filteredSummary.oldSettlement)} {currencyLabel}
              </strong>
            </span>
            {filteredSummary.transfersTotal > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  التحويلات:{' '}
                  <strong className="font-num text-sky-900">
                    {formatAmount(filteredSummary.transfersTotal)} {currencyLabel}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <History className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">لا توجد حركات مسجلة حتى الآن</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            ابدأ بتسجيل أول مبلغ عهدة مستلم من {sourceName} أو صرف عهدة أو تصفية أو تحويل بين أعضاء الفريق ليظهر السجل هنا.
          </p>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="px-6 py-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">لا توجد حركات مطابقة لمعايير البحث والتصفية.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#0F2942] hover:underline cursor-pointer"
            >
              إعادة تعيين الفلاتر
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Wide Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">التاريخ والوقت</th>
                  <th className="py-3 px-4">النوع / التصنيف</th>
                  <th className="py-3 px-4">الشخص / التفاصيل</th>
                  <th className="py-3 px-4">الملاحظات</th>
                  <th className="py-3 px-4 text-left">الأثر / المبلغ</th>
                  <th className="py-3 px-4 text-left">الرصيد بعد الحركة</th>
                  <th className="py-3 px-4 text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {displayedList.map((tx) => {
                  const isReceived = tx.type === 'received';
                  const isTransfer = tx.type === 'transfer';
                  const isDeleting = confirmDeleteId === tx.id;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 text-xs">{formatDateArabic(tx.dateTime)}</div>
                        <div className="font-num text-xs text-slate-500 mt-0.5">{formatTimeArabic(tx.dateTime)}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{renderCategoryBadge(tx)}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{getPrimaryTitle(tx)}</div>
                        <div className="text-xs text-slate-500">{getSubtitle(tx)}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[240px]">
                        <span className="line-clamp-2">{tx.notes || '—'}</span>
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        {isTransfer ? (
                          <div>
                            <span className="font-num font-bold text-sky-900">{formatAmount(tx.amount)}</span>{' '}
                            <span className="text-xs text-slate-500">{currencyLabel}</span>
                            <div className="text-[11px] text-slate-500">تحويل داخلي (0)</div>
                          </div>
                        ) : (
                          <>
                            <span
                              className={`font-num font-bold ${isReceived ? 'text-emerald-700' : 'text-slate-900'}`}
                            >
                              {isReceived ? '+' : '-'}
                              {formatAmount(tx.amount)}
                            </span>{' '}
                            <span className="text-xs text-slate-500">{currencyLabel}</span>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <span
                          className={`font-num text-xs font-semibold ${
                            tx.balanceAfter < 0 ? 'text-red-600' : 'text-slate-700'
                          }`}
                        >
                          {tx.balanceAfter < 0
                            ? `-${formatAmount(Math.abs(tx.balanceAfter))}`
                            : formatAmount(tx.balanceAfter)}{' '}
                          {currencyLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {!isDeleting ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tx.id)}
                            title="تراجع / حذف الحركة"
                            aria-label="حذف الحركة"
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTransaction(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                            >
                              حذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Clean Touch List */}
          <div className="lg:hidden divide-y divide-slate-100">
            {displayedList.map((tx) => {
              const isReceived = tx.type === 'received';
              const isTransfer = tx.type === 'transfer';
              const isDeleting = confirmDeleteId === tx.id;

              return (
                <div key={tx.id} className="px-4 py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">{getPrimaryTitle(tx)}</span>
                        {renderCategoryBadge(tx)}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center flex-wrap gap-x-1.5">
                        <span>{getSubtitle(tx)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateArabic(tx.dateTime)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">{formatTimeArabic(tx.dateTime)}</span>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <div
                        className={`font-num text-base font-bold ${
                          isReceived ? 'text-emerald-700' : isTransfer ? 'text-sky-900' : 'text-slate-900'
                        }`}
                      >
                        {isTransfer ? '' : isReceived ? '+' : '-'}
                        {formatAmount(tx.amount)} <span className="text-xs font-normal">{currencyLabel}</span>
                      </div>
                      <div
                        className={`font-num text-[11px] ${
                          tx.balanceAfter < 0 ? 'text-red-600 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {isTransfer ? 'داخلي · ' : ''}الرصيد:{' '}
                        {tx.balanceAfter < 0
                          ? `-${formatAmount(Math.abs(tx.balanceAfter))}`
                          : formatAmount(tx.balanceAfter)}
                      </div>
                    </div>
                  </div>

                  {tx.notes && <p className="text-xs text-slate-600 leading-relaxed">{tx.notes}</p>}

                  <div className="flex items-center justify-end pt-1">
                    {!isDeleting ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(tx.id)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>تراجع / حذف</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600">تأكيد حذف الحركة؟</span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteTransaction(tx.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                        >
                          نعم، حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
