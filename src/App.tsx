import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Database,
  History,
  LayoutDashboard,
  UserPlus,
  Users,
} from 'lucide-react';
import { BackupAndSettingsSection } from './components/BackupAndSettingsSection';
import { DistributeCustodyModal } from './components/DistributeCustodyModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrintableReport } from './components/PrintableReport';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { ReceiveCustodyModal } from './components/ReceiveCustodyModal';
import { SummaryCards } from './components/SummaryCards';
import { TeamManagementSection } from './components/TeamManagementSection';
import { TeamMemberModal } from './components/TeamMemberModal';
import { TransactionHistorySection } from './components/TransactionHistorySection';
import { TransferCustodyModal } from './components/TransferCustodyModal';
import { ActiveTab, AppSettings, CustodyData, OutgoingCategory, TeamMember, Transaction } from './types';
import {
  computeMemberStatsMap,
  computeRunningBalances,
  generateId,
  getOutgoingCategory,
  getOutgoingCategoryLabel,
} from './utils/formatters';
import {
  clearCustodyData,
  INITIAL_CUSTODY_DATA,
  loadCustodyData,
  saveCustodyData,
} from './utils/storage';

export default function App() {
  const [data, setData] = useState<CustodyData>(() => loadCustodyData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [isDistributeOpen, setIsDistributeOpen] = useState(false);
  const [distributeTargetMemberId, setDistributeTargetMemberId] = useState<string | undefined>(undefined);
  const [distributeCategory, setDistributeCategory] = useState<OutgoingCategory>('new_custody');

  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [transferInitialFromId, setTransferInitialFromId] = useState<string | undefined>(undefined);

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveCustodyData(data);
  }, [data]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const transactionsWithBalance = useMemo(
    () => computeRunningBalances(data.transactions),
    [data.transactions]
  );

  const memberStatsMap = useMemo(
    () => computeMemberStatsMap(data.transactions),
    [data.transactions]
  );

  const totals = useMemo(() => {
    let totalReceived = 0;
    let totalNewCustody = 0;
    let totalOldSettlement = 0;
    let receivedCount = 0;
    let newCustodyCount = 0;
    let oldSettlementCount = 0;

    for (const tx of data.transactions) {
      if (tx.type === 'received') {
        totalReceived += tx.amount;
        receivedCount += 1;
      } else if (tx.type === 'distributed') {
        const category = getOutgoingCategory(tx);
        if (category === 'old_settlement') {
          totalOldSettlement += tx.amount;
          oldSettlementCount += 1;
        } else {
          totalNewCustody += tx.amount;
          newCustodyCount += 1;
        }
      }
      // 'transfer' does not change totalReceived, totalDistributed, or my overall availableBalance
    }

    const totalDistributed = totalNewCustody + totalOldSettlement;
    const distributedCount = newCustodyCount + oldSettlementCount;

    return {
      totalReceived: Math.round(totalReceived * 100) / 100,
      totalDistributed: Math.round(totalDistributed * 100) / 100,
      totalNewCustody: Math.round(totalNewCustody * 100) / 100,
      totalOldSettlement: Math.round(totalOldSettlement * 100) / 100,
      availableBalance: Math.round((totalReceived - totalDistributed) * 100) / 100,
      receivedCount,
      distributedCount,
      newCustodyCount,
      oldSettlementCount,
    };
  }, [data.transactions]);

  const handleReceiveCustody = (payload: {
    sourceName: string;
    amount: number;
    dateTime: string;
    notes: string;
  }) => {
    const newTx: Transaction = {
      id: generateId(),
      type: 'received',
      amount: payload.amount,
      dateTime: payload.dateTime,
      personName: payload.sourceName,
      jobTitle: 'مصدر العهدة',
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    setToastMessage(`تم تسجيل استلام ${payload.amount} ${data.settings.currencyLabel} بنجاح`);
  };

  const handleDistributeCustody = (payload: {
    memberId: string;
    outgoingCategory: OutgoingCategory;
    amount: number;
    dateTime: string;
    notes: string;
  }) => {
    const member = data.members.find((m) => m.id === payload.memberId);
    if (!member) return;

    const newTx: Transaction = {
      id: generateId(),
      type: 'distributed',
      outgoingCategory: payload.outgoingCategory,
      amount: payload.amount,
      dateTime: payload.dateTime,
      personName: member.name,
      jobTitle: member.jobTitle,
      memberId: member.id,
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    const categoryLabel = getOutgoingCategoryLabel(payload.outgoingCategory);
    setToastMessage(`تم صرف ${payload.amount} ${data.settings.currencyLabel} (${categoryLabel}) إلى ${member.name}`);
  };

  const handleTransferCustody = (payload: {
    fromMemberId: string;
    toMemberId: string;
    amount: number;
    dateTime: string;
    notes: string;
  }) => {
    const sender = data.members.find((m) => m.id === payload.fromMemberId);
    const receiver = data.members.find((m) => m.id === payload.toMemberId);
    if (!sender || !receiver || sender.id === receiver.id) return;

    const newTx: Transaction = {
      id: generateId(),
      type: 'transfer',
      amount: payload.amount,
      dateTime: payload.dateTime,
      personName: `من ${sender.name} إلى ${receiver.name}`,
      jobTitle: 'تحويل داخلي بين الفريق',
      fromMemberId: sender.id,
      fromPersonName: sender.name,
      fromJobTitle: sender.jobTitle,
      toMemberId: receiver.id,
      toPersonName: receiver.name,
      toJobTitle: receiver.jobTitle,
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));
    setToastMessage(
      `تم تحويل ${payload.amount} ${data.settings.currencyLabel} من ${sender.name} إلى ${receiver.name}`
    );
  };

  const handleSaveMember = (payload: { name: string; jobTitle: string; memberId?: string }) => {
    if (payload.memberId) {
      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === payload.memberId ? { ...m, name: payload.name, jobTitle: payload.jobTitle } : m
        ),
        transactions: prev.transactions.map((tx) => {
          if (tx.type === 'distributed' && tx.memberId === payload.memberId) {
            return { ...tx, personName: payload.name, jobTitle: payload.jobTitle };
          }
          if (tx.type === 'transfer') {
            const isFrom = tx.fromMemberId === payload.memberId;
            const isTo = tx.toMemberId === payload.memberId;
            if (!isFrom && !isTo) return tx;
            const nextFromName = isFrom ? payload.name : tx.fromPersonName;
            const nextFromJob = isFrom ? payload.jobTitle : tx.fromJobTitle;
            const nextToName = isTo ? payload.name : tx.toPersonName;
            const nextToJob = isTo ? payload.jobTitle : tx.toJobTitle;
            return {
              ...tx,
              fromPersonName: nextFromName,
              fromJobTitle: nextFromJob,
              toPersonName: nextToName,
              toJobTitle: nextToJob,
              personName: `من ${nextFromName || '—'} إلى ${nextToName || '—'}`,
            };
          }
          return tx;
        }),
      }));
      setToastMessage('تم تحديث بيانات العضو بنجاح');
    } else {
      const newMember: TeamMember = {
        id: generateId(),
        name: payload.name,
        jobTitle: payload.jobTitle,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
      }));
      setToastMessage(`تم إضافة ${payload.name} إلى الفريق`);
    }
  };

  const handleToggleMemberActive = (memberId: string) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, isActive: !m.isActive } : m)),
    }));
  };

  const handleDeleteMember = (memberId: string) => {
    setData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
    setToastMessage('تم حذف العضو من القائمة');
  };

  const handleDeleteTransaction = (txId: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== txId),
    }));
    setToastMessage('تم حذف الحركة وإعادة احتساب الأرصدة');
  };

  const handleImportBackup = (imported: CustodyData) => {
    setData(imported);
    setToastMessage('تم استيراد النسخة الاحتياطية بنجاح');
  };

  const handleUpdateSettings = (settings: AppSettings) => {
    setData((prev) => ({
      ...prev,
      settings,
    }));
  };

  const handleResetAll = () => {
    clearCustodyData();
    setData(INITIAL_CUSTODY_DATA);
    setActiveTab('overview');
  };

  const openDistributeForMember = (memberId?: string, category: OutgoingCategory = 'new_custody') => {
    setDistributeTargetMemberId(memberId);
    setDistributeCategory(category);
    setIsDistributeOpen(true);
  };

  const openTransferFromMember = (memberId?: string) => {
    setTransferInitialFromId(memberId);
    setIsTransferOpen(true);
  };

  const navItems: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'team', label: 'الفريق', icon: Users },
    { id: 'history', label: 'السجل', icon: History },
    { id: 'backup', label: 'النسخ الاحتياطي', icon: Database },
  ];

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900 pb-20 md:pb-0">
        {/* Top Bar Contract: 3 zones on desktop, non-sticky on mobile to respect <=15% sticky height */}
        <header className="md:sticky md:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 cursor-pointer"
            >
              إدارة العهدة
            </button>

            <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-6">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-[#0F2942] font-semibold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F2942] rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => openDistributeForMember(undefined, 'new_custody')}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" />
                <span>صرف عهدة</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6">
          <PWAInstallBanner variant="compact" />

          {activeTab === 'overview' && (
            <>
              <SummaryCards
                totalReceived={totals.totalReceived}
                totalDistributed={totals.totalDistributed}
                totalNewCustody={totals.totalNewCustody}
                totalOldSettlement={totals.totalOldSettlement}
                availableBalance={totals.availableBalance}
                receivedCount={totals.receivedCount}
                distributedCount={totals.distributedCount}
                newCustodyCount={totals.newCustodyCount}
                oldSettlementCount={totals.oldSettlementCount}
                currencyLabel={data.settings.currencyLabel}
                lowBalanceThreshold={data.settings.lowBalanceThreshold}
                sourceName={data.settings.defaultSourceName}
              />

              {/* Primary Workflow Action Bar */}
              <section aria-label="إجراءات سريعة" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setIsReceiveOpen(true)}
                  className="min-h-[50px] flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <ArrowDownLeft className="h-4 w-4 shrink-0" />
                  <span>استلام عهدة</span>
                </button>

                <button
                  type="button"
                  onClick={() => openDistributeForMember(undefined, 'new_custody')}
                  className="min-h-[50px] flex items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-4 py-3 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                  <span>صرف (عهدة / تصفية)</span>
                </button>

                <button
                  type="button"
                  onClick={() => openTransferFromMember(undefined)}
                  className="min-h-[50px] flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="h-4 w-4 shrink-0 text-sky-700" />
                  <span>تحويل بين الأشخاص</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingMember(null);
                    setIsMemberModalOpen(true);
                  }}
                  className="min-h-[50px] flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4 shrink-0 text-[#0F2942]" />
                  <span>إضافة عضو فريق</span>
                </button>
              </section>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-5">
                  <TeamManagementSection
                    compact
                    members={data.members}
                    transactions={data.transactions}
                    currencyLabel={data.settings.currencyLabel}
                    onAddMember={() => {
                      setEditingMember(null);
                      setIsMemberModalOpen(true);
                    }}
                    onEditMember={(member) => {
                      setEditingMember(member);
                      setIsMemberModalOpen(true);
                    }}
                    onToggleActive={handleToggleMemberActive}
                    onDeleteMember={handleDeleteMember}
                    onDistributeToMember={(memberId, category) => openDistributeForMember(memberId, category)}
                    onTransferFromMember={(memberId) => openTransferFromMember(memberId)}
                  />
                </div>

                <div className="xl:col-span-7">
                  <TransactionHistorySection
                    compact
                    transactions={transactionsWithBalance}
                    members={data.members}
                    sourceName={data.settings.defaultSourceName}
                    currencyLabel={data.settings.currencyLabel}
                    onDeleteTransaction={handleDeleteTransaction}
                    onViewAll={() => setActiveTab('history')}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'team' && (
            <TeamManagementSection
              members={data.members}
              transactions={data.transactions}
              currencyLabel={data.settings.currencyLabel}
              onAddMember={() => {
                setEditingMember(null);
                setIsMemberModalOpen(true);
              }}
              onEditMember={(member) => {
                setEditingMember(member);
                setIsMemberModalOpen(true);
              }}
              onToggleActive={handleToggleMemberActive}
              onDeleteMember={handleDeleteMember}
              onDistributeToMember={(memberId, category) => openDistributeForMember(memberId, category)}
              onTransferFromMember={(memberId) => openTransferFromMember(memberId)}
            />
          )}

          {activeTab === 'history' && (
            <TransactionHistorySection
              transactions={transactionsWithBalance}
              members={data.members}
              sourceName={data.settings.defaultSourceName}
              currencyLabel={data.settings.currencyLabel}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'backup' && (
            <BackupAndSettingsSection
              data={data}
              transactionsWithBalance={transactionsWithBalance}
              totals={totals}
              onImportBackup={handleImportBackup}
              onUpdateSettings={handleUpdateSettings}
              onResetAll={handleResetAll}
            />
          )}
        </main>

        <footer className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 border-t border-slate-200/80 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>إدارة العهدة · محفوظة محلياً على جهازك وتعمل بدون إنترنت</span>
          <span className="font-semibold text-slate-700">By Evram</span>
        </footer>

        {/* Mobile Bottom Tab Bar (Thumb Zone) */}
        <nav
          aria-label="التنقل السريع للموبايل"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-4 h-[60px]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-[#0F2942] font-bold' : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Subtle Action Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-lg whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}

        <OfflineIndicator />

        <ReceiveCustodyModal
          isOpen={isReceiveOpen}
          onClose={() => setIsReceiveOpen(false)}
          onSubmit={handleReceiveCustody}
          defaultSourceName={data.settings.defaultSourceName}
          currentBalance={totals.availableBalance}
          currencyLabel={data.settings.currencyLabel}
        />

        <DistributeCustodyModal
          isOpen={isDistributeOpen}
          onClose={() => setIsDistributeOpen(false)}
          onSubmit={handleDistributeCustody}
          onQuickAddMember={() => {
            setEditingMember(null);
            setIsMemberModalOpen(true);
          }}
          members={data.members}
          initialMemberId={distributeTargetMemberId}
          initialCategory={distributeCategory}
          currentBalance={totals.availableBalance}
          currencyLabel={data.settings.currencyLabel}
        />

        <TransferCustodyModal
          isOpen={isTransferOpen}
          onClose={() => setIsTransferOpen(false)}
          onSubmit={handleTransferCustody}
          onQuickAddMember={() => {
            setEditingMember(null);
            setIsMemberModalOpen(true);
          }}
          members={data.members}
          memberStatsMap={memberStatsMap}
          initialFromMemberId={transferInitialFromId}
          sourceName={data.settings.defaultSourceName}
          currencyLabel={data.settings.currencyLabel}
        />

        <TeamMemberModal
          isOpen={isMemberModalOpen}
          onClose={() => {
            setIsMemberModalOpen(false);
            setEditingMember(null);
          }}
          onSave={handleSaveMember}
          editingMember={editingMember}
        />
      </div>

      {/* Print-only executive Arabic statement */}
      <PrintableReport
        sourceName={data.settings.defaultSourceName}
        currencyLabel={data.settings.currencyLabel}
        totals={totals}
        members={data.members}
        transactions={transactionsWithBalance}
      />
    </>
  );
}
