import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Edit3, Power, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { TeamMember, Transaction } from '../types';
import { formatAmount } from '../utils/formatters';

interface TeamManagementSectionProps {
  members: TeamMember[];
  transactions: Transaction[];
  currencyLabel: string;
  onAddMember: () => void;
  onEditMember: (member: TeamMember) => void;
  onToggleActive: (memberId: string) => void;
  onDeleteMember: (memberId: string) => void;
  onDistributeToMember: (memberId: string) => void;
  compact?: boolean;
}

export const TeamManagementSection: React.FC<TeamManagementSectionProps> = ({
  members,
  transactions,
  currencyLabel,
  onAddMember,
  onEditMember,
  onToggleActive,
  onDeleteMember,
  onDistributeToMember,
  compact = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const memberStats = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const tx of transactions) {
      if (tx.type === 'distributed' && tx.memberId) {
        const current = map.get(tx.memberId) || { total: 0, count: 0 };
        map.set(tx.memberId, {
          total: current.total + tx.amount,
          count: current.count + 1,
        });
      }
    }
    return map;
  }, [transactions]);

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

  return (
    <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">أعضاء الفريق والعُهد المصروفة</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            إدارة أسماء الفريق والمسميات الوظيفية وصرف العهدة المباشر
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
              النشطون ({members.length - inactiveCount})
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
              أضف أعضاء فريق العمل بمسمياتهم الوظيفية لتتمكن من صرف العهدة لهم ومتابعة إجمالي ما استلمه كل عضو.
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
            const stats = memberStats.get(member.id) || { total: 0, count: 0 };
            const isDeleting = confirmDeleteId === member.id;

            return (
              <div
                key={member.id}
                className={`px-5 py-4 transition-colors hover:bg-slate-50/70 ${
                  !member.isActive ? 'opacity-70 bg-slate-50/40' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">{member.name}</h3>
                      {!member.isActive && (
                        <span className="text-xs font-medium text-slate-500">· غير نشط</span>
                      )}
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{member.jobTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        عدد الدفعات: <strong className="font-num text-slate-700">{stats.count}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        إجمالي العهدة المستلمة:{' '}
                        <strong className="font-num text-slate-900">
                          {formatAmount(stats.total)} {currencyLabel}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                    {member.isActive && (
                      <button
                        type="button"
                        onClick={() => onDistributeToMember(member.id)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        <span>صرف عهدة</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditMember(member)}
                      title="تعديل بيانات العضو"
                      aria-label={`تعديل ${member.name}`}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleActive(member.id)}
                      title={member.isActive ? 'تعطيل العضو مؤقتاً' : 'إعادة تفعيل العضو'}
                      aria-label={member.isActive ? `تعطيل ${member.name}` : `تفعيل ${member.name}`}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Power className={`h-4 w-4 ${member.isActive ? 'text-slate-600' : 'text-emerald-600'}`} />
                    </button>

                    {!isDeleting ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(member.id)}
                        title="حذف العضو"
                        aria-label={`حذف ${member.name}`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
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
                          className="min-h-[40px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
