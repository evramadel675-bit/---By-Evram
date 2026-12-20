import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Edit3,
  Power,
  ReceiptText,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { OutgoingCategory, TeamMember, Transaction } from '../types';
import { computeMemberStatsMap, formatAmount } from '../utils/formatters';

interface TeamManagementSectionProps {
  members: TeamMember[];
  transactions: Transaction[];
  memberOpeningBalances?: Record<string, number>;
  currencyLabel: string;
  onAddMember: () => void;
  onEditMember: (member: TeamMember) => void;
  onToggleActive: (memberId: string) => void;
  onDeleteMember: (memberId: string) => void;
  onDistributeToMember: (memberId: string, category: OutgoingCategory) => void;
  onTransferFromMember: (memberId: string) => void;
  compact?: boolean;
}

export const TeamManagementSection: React.FC<TeamManagementSectionProps> = ({
  members,
  transactions,
  memberOpeningBalances = {},
  currencyLabel,
  onAddMember,
  onEditMember,
  onToggleActive,
  onDeleteMember,
  onDistributeToMember,
  onTransferFromMember,
  compact = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberStats = useMemo(
    () => computeMemberStatsMap(transactions, memberOpeningBalances),
    [transactions, memberOpeningBalances]
  );

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (!compact) {
        if (statusFilter === 'active' && !m.isActive) return false;
        if (statusFilter === 'inactive' && m.isActive) return false;
      } else {
        if (!m.isActive) return false;
      }
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.jobTitle.toLowerCase().includes(q);
    });
  }, [members, searchQuery, statusFilter, compact]);

  const inactiveCount = members.filter((m) => !m.isActive).length;
  const activeCount = members.length - inactiveCount;

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">أعضاء الفريق والعُهد والتصفيات</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            صرف عهدة جديدة أو تصفية قديمة أو تحويل بين الأعضاء مع متابعة صافي كل عضو
          </p>
        </div>
        <button
          type="button"
          onClick={onAddMember}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>إضافة عضو</span>
        </button>
      </div>

      {!compact && members.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-slate-50/70 border-b border-slate-100">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو المسمى الوظيفي..."
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white pr-9 pl-3 py-1.5 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              النشطون ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === 'inactive' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              المؤرشفون ({inactiveCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الكل ({members.length})
            </button>
          </div>
        </div>
      )}

      {members.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Users className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">لم يتم إضافة أعضاء فريق بعد</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              أضف أعضاء فريق العمل بمسمياتهم الوظيفية لتتمكن من صرف عهدة جديدة أو تصفية قديمة أو تحويل المبالغ بينهم.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddMember}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4 text-[#0F2942]" />
            <span>إضافة أول عضو</span>
          </button>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          لا توجد نتائج مطابقة للبحث أو الفلتر المحدد.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredMembers.map((member) => {
            const stats = memberStats.get(member.id) || {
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
            const isDeleting = confirmDeleteId === member.id;

            return (
              <div
                key={member.id}
                className={`px-5 py-4 transition-colors hover:bg-slate-50/70 ${
                  !member.isActive ? 'opacity-70 bg-slate-50/40' : ''
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">{member.name}</h3>
                        {!member.isActive && (
                          <span className="text-xs font-medium text-slate-500">· غير نشط</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 flex items-center flex-wrap gap-x-2">
                        <span>{member.jobTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          عدد الحركات: <strong className="font-num text-slate-700">{stats.count}</strong>
                        </span>
                        {stats.openingBalance !== 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0F2942] font-medium">
                              مرحّل من الأسبوع السابق:{' '}
                              <strong className="font-num">
                                {formatAmount(stats.openingBalance)} {currencyLabel}
                              </strong>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditMember(member)}
                        title="تعديل بيانات العضو"
                        aria-label={`تعديل ${member.name}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleActive(member.id)}
                        title={member.isActive ? 'تعطيل العضو مؤقتاً' : 'إعادة تفعيل العضو'}
                        aria-label={member.isActive ? `تعطيل ${member.name}` : `تفعيل ${member.name}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Power className={`h-4 w-4 ${member.isActive ? 'text-slate-600' : 'text-emerald-600'}`} />
                      </button>

                      {!isDeleting ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(member.id)}
                          title="حذف العضو"
                          aria-label={`حذف ${member.name}`}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMember(member.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[38px] rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Separate totals breakdown including transfers */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <span className="text-slate-500 block">عهدة جديدة</span>
                      <span className="font-num font-bold text-[#0F2942]">
                        {formatAmount(stats.newCustodyTotal)} {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">تصفية قديمة</span>
                      <span className="font-num font-bold text-amber-800">
                        {formatAmount(stats.oldSettlementTotal)} {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">صافي التحويلات</span>
                      <span
                        className={`font-num font-bold ${
                          stats.netTransfers > 0
                            ? 'text-emerald-700'
                            : stats.netTransfers < 0
                            ? 'text-red-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {stats.netTransfers > 0
                          ? `+${formatAmount(stats.netTransfers)}`
                          : stats.netTransfers < 0
                          ? `-${formatAmount(Math.abs(stats.netTransfers))}`
                          : '0'}{' '}
                        {currencyLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">الإجمالي الحالي</span>
                      <span
                        className={`font-num font-bold ${
                          stats.overallTotal < 0 ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        {stats.overallTotal < 0
                          ? `-${formatAmount(Math.abs(stats.overallTotal))}`
                          : formatAmount(stats.overallTotal)}{' '}
                        {currencyLabel}
                      </span>
                    </div>
                  </div>

                  {member.isActive && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onDistributeToMember(member.id, 'new_custody')}
                        className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F2942] px-3 py-2 text-xs font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>عهدة جديدة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDistributeToMember(member.id, 'old_settlement')}
                        className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ReceiptText className="h-3.5 w-3.5 text-amber-700" />
                        <span>تصفية قديمة</span>
                      </button>

                      {activeCount >= 2 && (
                        <button
                          type="button"
                          onClick={() => onTransferFromMember(member.id)}
                          className="flex-1 sm:flex-initial min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5 text-sky-700" />
                          <span>تحويل</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
