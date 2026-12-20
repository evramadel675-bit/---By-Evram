import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarCheck2,
  Database,
  History,
  LayoutDashboard,
  UserPlus,
  Users,
} from 'lucide-react';
import { BackupAndSettingsSection } from './components/BackupAndSettingsSection';
import { DistributeCustodyModal } from './components/DistributeCustodyModal';
import { EndWeekModal } from './components/EndWeekModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrintableReport } from './components/PrintableReport';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { ReceiveCustodyModal } from './components/ReceiveCustodyModal';
import { SummaryCards } from './components/SummaryCards';
import { TeamManagementSection } from './components/TeamManagementSection';
import { TeamMemberModal } from './components/TeamMemberModal';
import { TransactionHistorySection } from './components/TransactionHistorySection';
import { TransferCustodyModal } from './components/TransferCustodyModal';
import { WeeklyArchiveSection } from './components/WeeklyArchiveSection';
import {
  ActiveTab,
  AppSettings,
  CustodyData,
  MemberWeekSnapshot,
  OpenCustodyResolution,
  OpenCustodySnapshotItem,
  OutgoingCategory,
  TeamMember,
  Transaction,
  WeeklyArchiveEntry,
} from './types';
import {
  computeMemberStatsMap,
  computeRunningBalances,
  computeWeeklyTotals,
  formatAmount,
  formatDateArabic,
  formatSignedAmount,
  generateId,
  getCurrentLocalDateTimeInput,
  getOpenCustodyMembers,
  getOutgoingCategoryLabel,
} from './utils/formatters';
import {
  clearCustodyData,
  createInitialCustodyData,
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

  const [isEndWeekOpen, setIsEndWeekOpen] = useState(false);
  const [printArchiveEntry, setPrintArchiveEntry] = useState<WeeklyArchiveEntry | null>(null);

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

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintArchiveEntry(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const transactionsWithBalance = useMemo(
    () => computeRunningBalances(data.transactions, data.openingBalance),
    [data.transactions, data.openingBalance]
  );

  const memberStatsMap = useMemo(
    () => computeMemberStatsMap(data.transactions, data.memberOpeningBalances),
    [data.transactions, data.memberOpeningBalances]
  );

  const openCustodyMembers = useMemo(
    () => getOpenCustodyMembers(data.members, data.transactions, data.memberOpeningBalances),
    [data.members, data.transactions, data.memberOpeningBalances]
  );

  const totals = useMemo(
    () => computeWeeklyTotals(data.transactions, data.openingBalance),
    [data.transactions, data.openingBalance]
  );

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

  const handleEndWeek = (payload: {
    label: string;
    notes: string;
    carryOver: boolean;
    memberRollovers: Record<string, number>;
  }) => {
    const endDate = getCurrentLocalDateTimeInput();
    const weekTotals = computeWeeklyTotals(data.transactions, data.openingBalance);
    const statsMap = computeMemberStatsMap(data.transactions, data.memberOpeningBalances);
    const currentOpenCustody = getOpenCustodyMembers(
      data.members,
      data.transactions,
      data.memberOpeningBalances
    );

    const snapshotIds = new Set<string>();
    const memberSnapshots: MemberWeekSnapshot[] = [];
    for (const member of data.members) {
      const stats = statsMap.get(member.id);
      if (stats || member.isActive) {
        snapshotIds.add(member.id);
        memberSnapshots.push({
          memberId: member.id,
          name: member.name,
          jobTitle: member.jobTitle,
          openingBalance: stats?.openingBalance || 0,
          newCustodyTotal: stats?.newCustodyTotal || 0,
          oldSettlementTotal: stats?.oldSettlementTotal || 0,
          transfersIn: stats?.transfersIn || 0,
          transfersOut: stats?.transfersOut || 0,
          netTransfers: stats?.netTransfers || 0,
          openCustody: stats?.openCustody || 0,
          overallTotal: stats?.overallTotal || 0,
          count: stats?.count || 0,
        });
      }
    }
    statsMap.forEach((stats, memberId) => {
      if (snapshotIds.has(memberId)) return;
      const sampleTx = data.transactions.find(
        (t) => t.memberId === memberId || t.fromMemberId === memberId || t.toMemberId === memberId
      );
      const name =
        sampleTx?.memberId === memberId
          ? sampleTx.personName
          : sampleTx?.fromMemberId === memberId
          ? sampleTx.fromPersonName || '—'
          : sampleTx?.toPersonName || '—';
      const jobTitle =
        sampleTx?.memberId === memberId
          ? sampleTx.jobTitle
          : sampleTx?.fromMemberId === memberId
          ? sampleTx.fromJobTitle || ''
          : sampleTx?.toJobTitle || '';
      memberSnapshots.push({ memberId, name, jobTitle, ...stats });
    });

    const openCustodySnapshot: OpenCustodySnapshotItem[] = currentOpenCustody.map((item) => {
      const requested = payload.memberRollovers[item.memberId];
      const safeCarry =
        typeof requested === 'number' && !Number.isNaN(requested)
          ? Math.min(item.remainingAmount, Math.max(0, Math.round(requested * 100) / 100))
          : 0;
      const settledAmount = Math.max(0, Math.round((item.remainingAmount - safeCarry) * 100) / 100);
      const resolution: OpenCustodyResolution =
        safeCarry <= 0 ? 'settled' : safeCarry >= item.remainingAmount ? 'carry_over' : 'partial';

      return {
        ...item,
        carriedOverAmount: safeCarry,
        settledAmount,
        resolution,
      };
    });

    const nextMemberOpeningBalances: Record<string, number> = {};
    let totalMembersCarried = 0;
    for (const item of openCustodySnapshot) {
      if (item.carriedOverAmount > 0) {
        nextMemberOpeningBalances[item.memberId] = item.carriedOverAmount;
        totalMembersCarried += item.carriedOverAmount;
      }
    }

    const carriedOverAmount = payload.carryOver ? weekTotals.availableBalance : 0;
    const closedWeekNumber = data.currentWeekNumber;

    const archiveEntry: WeeklyArchiveEntry = {
      id: generateId(),
      weekNumber: closedWeekNumber,
      label: payload.label,
      notes: payload.notes,
      startDate: data.currentWeekStartDate,
      endDate,
      openingBalance: data.openingBalance,
      memberOpeningBalances: { ...data.memberOpeningBalances },
      carryOverApplied: payload.carryOver,
      carriedOverAmount,
      totals: weekTotals,
      memberSnapshots,
      openCustodySnapshot,
      transactions: [...data.transactions],
    };

    setData((prev) => ({
      ...prev,
      transactions: [],
      currentWeekNumber: prev.currentWeekNumber + 1,
      currentWeekStartDate: endDate,
      openingBalance: carriedOverAmount,
      memberOpeningBalances: nextMemberOpeningBalances,
      archives: [archiveEntry, ...prev.archives],
    }));

    const carriedMembersCount = Object.keys(nextMemberOpeningBalances).length;
    setToastMessage(
      carriedMembersCount > 0
        ? `تم إغلاق الأسبوع ${closedWeekNumber} وبدء الأسبوع ${closedWeekNumber + 1} (ترحيل ${formatAmount(Math.round(totalMembersCarried * 100) / 100)} ${data.settings.currencyLabel} لـ ${carriedMembersCount} عضو)`
        : `تم إغلاق الأسبوع ${closedWeekNumber} وبدء الأسبوع ${closedWeekNumber + 1}`
    );
  };

  const handleUndoLastArchive = () => {
    setData((prev) => {
      if (prev.archives.length === 0) return prev;
      const [latestArchive, ...remainingArchives] = prev.archives;
      const existingIds = new Set(latestArchive.transactions.map((tx) => tx.id));
      const newCurrentTxs = prev.transactions.filter((tx) => !existingIds.has(tx.id));
      return {
        ...prev,
        currentWeekNumber: latestArchive.weekNumber,
        currentWeekStartDate: latestArchive.startDate,
        openingBalance: latestArchive.openingBalance,
        memberOpeningBalances: latestArchive.memberOpeningBalances || {},
        transactions: [...newCurrentTxs, ...latestArchive.transactions],
        archives: remainingArchives,
      };
    });
    setToastMessage('تم التراجع عن آخر إغلاق أسبوع واستعادة بياناته');
  };

  const handlePrintArchive = (entry: WeeklyArchiveEntry) => {
    setPrintArchiveEntry(entry);
    setTimeout(() => {
      window.print();
    }, 80);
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
    setData(createInitialCustodyData());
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

  const navItems: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'نظرة عامة', mobileLabel: 'الرئيسية', icon: LayoutDashboard },
    { id: 'team', label: 'الفريق', mobileLabel: 'الفريق', icon: Users },
    { id: 'history', label: 'السجل', mobileLabel: 'السجل', icon: History },
    { id: 'archive', label: 'الأسابيع السابقة', mobileLabel: 'الأرشيف', icon: Archive },
    { id: 'backup', label: 'النسخ الاحتياطي', mobileLabel: 'النسخ', icon: Database },
  ];

  const printableTransactions = useMemo(() => {
    if (printArchiveEntry) {
      return computeRunningBalances(printArchiveEntry.transactions, printArchiveEntry.openingBalance);
    }
    return transactionsWithBalance;
  }, [printArchiveEntry, transactionsWithBalance]);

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
              {/* Active Week Bar & End Week Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2 text-sm">
                    <span className="font-bold text-slate-900">الأسبوع {data.currentWeekNumber}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-xs text-slate-600">
                      بدأ في {formatDateArabic(data.currentWeekStartDate)}
                    </span>
                    {data.openingBalance !== 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-xs text-slate-600">
                          مرحل:{' '}
                          <strong className="font-num text-slate-900">
                            {formatSignedAmount(data.openingBalance)} {data.settings.currencyLabel}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {data.archives.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('archive')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Archive className="h-3.5 w-3.5 text-slate-500" />
                      <span>الأسابيع السابقة ({data.archives.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsEndWeekOpen(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F2942]/25 bg-[#0F2942]/5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0F2942] hover:bg-[#0F2942]/10 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CalendarCheck2 className="h-4 w-4 shrink-0" />
                    <span>إنهاء الأسبوع</span>
                  </button>
                </div>
              </div>

              <SummaryCards
                openingBalance={totals.openingBalance}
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
                    memberOpeningBalances={data.memberOpeningBalances}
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
              memberOpeningBalances={data.memberOpeningBalances}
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

          {activeTab === 'archive' && (
            <WeeklyArchiveSection
              archives={data.archives}
              currencyLabel={data.settings.currencyLabel}
              currentTransactionCount={data.transactions.length}
              onUndoLastArchive={handleUndoLastArchive}
              onPrintArchive={handlePrintArchive}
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
          <div className="grid grid-cols-5 h-[60px]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-[#0F2942] font-bold' : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="truncate max-w-full px-0.5">{item.mobileLabel}</span>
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

        <EndWeekModal
          isOpen={isEndWeekOpen}
          onClose={() => setIsEndWeekOpen(false)}
          onConfirm={handleEndWeek}
          weekNumber={data.currentWeekNumber}
          weekStartDate={data.currentWeekStartDate}
          totals={totals}
          openCustodyMembers={openCustodyMembers}
          transactionCount={data.transactions.length}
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

      {/* Print-only statement (either archived week or current week) */}
      <PrintableReport
        sourceName={data.settings.defaultSourceName}
        currencyLabel={data.settings.currencyLabel}
        weekTitle={
          printArchiveEntry
            ? `الأسبوع ${printArchiveEntry.weekNumber}${printArchiveEntry.label ? ` (${printArchiveEntry.label})` : ''}`
            : `الأسبوع ${data.currentWeekNumber} (الحالي)`
        }
        weekPeriod={
          printArchiveEntry
            ? `الفترة: من ${formatDateArabic(printArchiveEntry.startDate)} إلى ${formatDateArabic(printArchiveEntry.endDate)}`
            : `بداية الأسبوع: ${formatDateArabic(data.currentWeekStartDate)}`
        }
        weekNotes={printArchiveEntry?.notes}
        carryOverNote={
          printArchiveEntry
            ? printArchiveEntry.carryOverApplied
              ? `تم ترحيل الرصيد المتبقي (${formatSignedAmount(printArchiveEntry.carriedOverAmount)} ${data.settings.currencyLabel}) للأسبوع التالي.`
              : 'تم تصفير الرصيد عند إغلاق هذا الأسبوع.'
            : undefined
        }
        totals={printArchiveEntry ? printArchiveEntry.totals : totals}
        members={data.members}
        memberOpeningBalances={
          printArchiveEntry ? printArchiveEntry.memberOpeningBalances : data.memberOpeningBalances
        }
        memberSnapshots={printArchiveEntry ? printArchiveEntry.memberSnapshots : undefined}
        openCustodySnapshot={printArchiveEntry ? printArchiveEntry.openCustodySnapshot : undefined}
        transactions={printableTransactions}
      />
    </>
  );
}
