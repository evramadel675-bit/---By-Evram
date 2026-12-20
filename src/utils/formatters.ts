import {
  OutgoingCategory,
  TeamMember,
  Transaction,
  TransactionWithBalance,
  WeeklyTotals,
} from '../types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function getOutgoingCategory(tx: Pick<Transaction, 'type' | 'outgoingCategory'>): OutgoingCategory {
  return tx.outgoingCategory === 'old_settlement' ? 'old_settlement' : 'new_custody';
}

export function getOutgoingCategoryLabel(category: OutgoingCategory): string {
  return category === 'old_settlement' ? 'تصفية قديمة' : 'عهدة جديدة';
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatSignedAmount(amount: number): string {
  if (amount > 0) return `+${formatAmount(amount)}`;
  if (amount < 0) return `-${formatAmount(Math.abs(amount))}`;
  return '0';
}

export function formatDateArabic(dateTimeStr: string): string {
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function formatTimeArabic(dateTimeStr: string): string {
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatDateKey(dateTimeStr: string): string {
  if (dateTimeStr.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(dateTimeStr)) {
    return dateTimeStr.slice(0, 10);
  }
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeWeeklyTotals(
  transactions: Transaction[],
  openingBalance = 0
): WeeklyTotals {
  let totalReceived = 0;
  let totalNewCustody = 0;
  let totalOldSettlement = 0;
  let totalTransfers = 0;
  let receivedCount = 0;
  let newCustodyCount = 0;
  let oldSettlementCount = 0;
  let transferCount = 0;

  for (const tx of transactions) {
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
    } else if (tx.type === 'transfer') {
      totalTransfers += tx.amount;
      transferCount += 1;
    }
  }

  const totalDistributed = totalNewCustody + totalOldSettlement;
  const distributedCount = newCustodyCount + oldSettlementCount;
  const safeOpening = Math.round(openingBalance * 100) / 100;

  return {
    openingBalance: safeOpening,
    totalReceived: Math.round(totalReceived * 100) / 100,
    totalDistributed: Math.round(totalDistributed * 100) / 100,
    totalNewCustody: Math.round(totalNewCustody * 100) / 100,
    totalOldSettlement: Math.round(totalOldSettlement * 100) / 100,
    totalTransfers: Math.round(totalTransfers * 100) / 100,
    availableBalance: Math.round((safeOpening + totalReceived - totalDistributed) * 100) / 100,
    receivedCount,
    distributedCount,
    newCustodyCount,
    oldSettlementCount,
    transferCount,
  };
}

export function computeRunningBalances(
  transactions: Transaction[],
  openingBalance = 0
): TransactionWithBalance[] {
  const chronological = [...transactions].sort((a, b) => {
    const timeDiff = new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
    if (timeDiff !== 0) return timeDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  let running = openingBalance;
  const withBalance: TransactionWithBalance[] = chronological.map((tx) => {
    if (tx.type === 'received') {
      running += tx.amount;
    } else if (tx.type === 'distributed') {
      running -= tx.amount;
    }
    return {
      ...tx,
      balanceAfter: Math.round(running * 100) / 100,
    };
  });

  return withBalance.reverse();
}

export interface MemberBalanceStats {
  openingBalance: number;
  newCustodyTotal: number;
  oldSettlementTotal: number;
  transfersIn: number;
  transfersOut: number;
  netTransfers: number;
  openCustody: number; // openingBalance + newCustodyTotal + netTransfers (excludes old_settlement reimbursements)
  overallTotal: number; // openingBalance + newCustodyTotal + oldSettlementTotal + netTransfers
  count: number;
}

export function computeMemberStatsMap(
  transactions: Transaction[],
  memberOpeningBalances: Record<string, number> = {}
): Map<string, MemberBalanceStats> {
  const map = new Map<string, MemberBalanceStats>();

  const ensure = (memberId: string): MemberBalanceStats => {
    const existing = map.get(memberId);
    if (existing) return existing;
    const opening =
      typeof memberOpeningBalances[memberId] === 'number' && !Number.isNaN(memberOpeningBalances[memberId])
        ? memberOpeningBalances[memberId]
        : 0;
    const fresh: MemberBalanceStats = {
      openingBalance: opening,
      newCustodyTotal: 0,
      oldSettlementTotal: 0,
      transfersIn: 0,
      transfersOut: 0,
      netTransfers: 0,
      openCustody: 0,
      overallTotal: 0,
      count: 0,
    };
    map.set(memberId, fresh);
    return fresh;
  };

  for (const [memberId, opening] of Object.entries(memberOpeningBalances)) {
    if (typeof opening === 'number' && opening !== 0 && !Number.isNaN(opening)) {
      ensure(memberId);
    }
  }

  for (const tx of transactions) {
    if (tx.type === 'distributed' && tx.memberId) {
      const stats = ensure(tx.memberId);
      if (getOutgoingCategory(tx) === 'old_settlement') {
        stats.oldSettlementTotal += tx.amount;
      } else {
        stats.newCustodyTotal += tx.amount;
      }
      stats.count += 1;
    } else if (tx.type === 'transfer') {
      if (tx.fromMemberId) {
        const senderStats = ensure(tx.fromMemberId);
        senderStats.transfersOut += tx.amount;
        senderStats.count += 1;
      }
      if (tx.toMemberId) {
        const receiverStats = ensure(tx.toMemberId);
        receiverStats.transfersIn += tx.amount;
        receiverStats.count += 1;
      }
    }
  }

  for (const [id, stats] of map.entries()) {
    const openingBalance = Math.round(stats.openingBalance * 100) / 100;
    const newCustodyTotal = Math.round(stats.newCustodyTotal * 100) / 100;
    const oldSettlementTotal = Math.round(stats.oldSettlementTotal * 100) / 100;
    const transfersIn = Math.round(stats.transfersIn * 100) / 100;
    const transfersOut = Math.round(stats.transfersOut * 100) / 100;
    const netTransfers = Math.round((transfersIn - transfersOut) * 100) / 100;
    const openCustody = Math.round((openingBalance + newCustodyTotal + netTransfers) * 100) / 100;
    const overallTotal = Math.round((openCustody + oldSettlementTotal) * 100) / 100;
    map.set(id, {
      openingBalance,
      newCustodyTotal,
      oldSettlementTotal,
      transfersIn,
      transfersOut,
      netTransfers,
      openCustody,
      overallTotal,
      count: stats.count,
    });
  }

  return map;
}

export interface OpenCustodyMemberInfo {
  memberId: string;
  name: string;
  jobTitle: string;
  openingBalance: number;
  newCustodyTotal: number;
  netTransfers: number;
  remainingAmount: number;
}

export function getOpenCustodyMembers(
  members: TeamMember[],
  transactions: Transaction[],
  memberOpeningBalances: Record<string, number> = {}
): OpenCustodyMemberInfo[] {
  const statsMap = computeMemberStatsMap(transactions, memberOpeningBalances);
  const memberById = new Map<string, TeamMember>();
  for (const m of members) memberById.set(m.id, m);

  const list: OpenCustodyMemberInfo[] = [];

  statsMap.forEach((stats, memberId) => {
    if (stats.openCustody <= 0) return;
    const member = memberById.get(memberId);
    let name = member?.name || '';
    let jobTitle = member?.jobTitle || '';

    if (!name) {
      const sampleTx = transactions.find(
        (t) => t.memberId === memberId || t.fromMemberId === memberId || t.toMemberId === memberId
      );
      if (sampleTx) {
        if (sampleTx.memberId === memberId) {
          name = sampleTx.personName;
          jobTitle = sampleTx.jobTitle;
        } else if (sampleTx.fromMemberId === memberId) {
          name = sampleTx.fromPersonName || 'عضو سابق';
          jobTitle = sampleTx.fromJobTitle || '';
        } else if (sampleTx.toMemberId === memberId) {
          name = sampleTx.toPersonName || 'عضو سابق';
          jobTitle = sampleTx.toJobTitle || '';
        }
      } else {
        name = 'عضو سابق';
      }
    }

    list.push({
      memberId,
      name,
      jobTitle,
      openingBalance: stats.openingBalance,
      newCustodyTotal: stats.newCustodyTotal,
      netTransfers: stats.netTransfers,
      remainingAmount: stats.openCustody,
    });
  });

  return list.sort((a, b) => b.remainingAmount - a.remainingAmount);
}
