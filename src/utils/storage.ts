import {
  CustodyData,
  MemberWeekSnapshot,
  OpenCustodySnapshotItem,
  OutgoingCategory,
  Transaction,
  WeeklyArchiveEntry,
  WeeklyTotals,
} from '../types';
import { computeMemberStatsMap, computeWeeklyTotals, getCurrentLocalDateTimeInput } from './formatters';

const STORAGE_KEY = 'ohda_custody_app_v1';

export const DEFAULT_SETTINGS = {
  currencyLabel: 'ج.م',
  lowBalanceThreshold: 1000,
  defaultSourceName: 'المهندس مصطفى ماهر',
};

export function createInitialCustodyData(): CustodyData {
  return {
    version: 3,
    members: [],
    transactions: [],
    settings: DEFAULT_SETTINGS,
    currentWeekNumber: 1,
    currentWeekStartDate: getCurrentLocalDateTimeInput(),
    openingBalance: 0,
    memberOpeningBalances: {},
    archives: [],
  };
}

export const INITIAL_CUSTODY_DATA: CustodyData = createInitialCustodyData();

function normalizeMemberOpeningBalances(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof key === 'string' && typeof value === 'number' && !Number.isNaN(value) && value !== 0) {
      result[key] = Math.round(value * 100) / 100;
    }
  }
  return result;
}

function normalizeTransaction(tx: Transaction): Transaction {
  const base: Transaction = {
    id: String(tx.id),
    type: tx.type,
    amount: Number(tx.amount),
    dateTime: String(tx.dateTime),
    personName: String(tx.personName),
    jobTitle: typeof tx.jobTitle === 'string' ? tx.jobTitle : '',
    memberId: typeof tx.memberId === 'string' ? tx.memberId : undefined,
    notes: typeof tx.notes === 'string' ? tx.notes : '',
    createdAt: typeof tx.createdAt === 'string' ? tx.createdAt : new Date().toISOString(),
  };

  if (tx.type === 'distributed') {
    const category: OutgoingCategory =
      tx.outgoingCategory === 'old_settlement' ? 'old_settlement' : 'new_custody';
    base.outgoingCategory = category;
  }

  if (tx.type === 'transfer') {
    base.fromMemberId = typeof tx.fromMemberId === 'string' ? tx.fromMemberId : undefined;
    base.fromPersonName = typeof tx.fromPersonName === 'string' ? tx.fromPersonName : '';
    base.fromJobTitle = typeof tx.fromJobTitle === 'string' ? tx.fromJobTitle : '';
    base.toMemberId = typeof tx.toMemberId === 'string' ? tx.toMemberId : undefined;
    base.toPersonName = typeof tx.toPersonName === 'string' ? tx.toPersonName : '';
    base.toJobTitle = typeof tx.toJobTitle === 'string' ? tx.toJobTitle : '';
  }

  return base;
}

function getEarliestTransactionDate(transactions: Transaction[]): string {
  if (transactions.length === 0) return getCurrentLocalDateTimeInput();
  let earliest = transactions[0].dateTime;
  let earliestTime = new Date(earliest).getTime();
  for (const tx of transactions) {
    const t = new Date(tx.dateTime).getTime();
    if (!Number.isNaN(t) && (Number.isNaN(earliestTime) || t < earliestTime)) {
      earliest = tx.dateTime;
      earliestTime = t;
    }
  }
  return earliest || getCurrentLocalDateTimeInput();
}

function isValidTransactionObject(t: unknown): t is Transaction {
  if (!t || typeof t !== 'object') return false;
  const tx = t as Record<string, unknown>;
  return (
    typeof tx.id === 'string' &&
    (tx.type === 'received' || tx.type === 'distributed' || tx.type === 'transfer') &&
    typeof tx.amount === 'number' &&
    !Number.isNaN(tx.amount) &&
    tx.amount > 0 &&
    typeof tx.dateTime === 'string' &&
    typeof tx.personName === 'string'
  );
}

function normalizeOpenCustodySnapshot(raw: unknown): OpenCustodySnapshotItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const remainingAmount =
        typeof item.remainingAmount === 'number' && !Number.isNaN(item.remainingAmount)
          ? Math.max(0, Math.round(item.remainingAmount * 100) / 100)
          : 0;

      let carriedOverAmount: number;
      if (typeof item.carriedOverAmount === 'number' && !Number.isNaN(item.carriedOverAmount)) {
        carriedOverAmount = Math.min(remainingAmount, Math.max(0, Math.round(item.carriedOverAmount * 100) / 100));
      } else if (item.resolution === 'settled') {
        carriedOverAmount = 0;
      } else {
        carriedOverAmount = remainingAmount;
      }

      const settledAmount = Math.max(0, Math.round((remainingAmount - carriedOverAmount) * 100) / 100);
      const resolution =
        carriedOverAmount <= 0
          ? 'settled'
          : carriedOverAmount >= remainingAmount
          ? 'carry_over'
          : 'partial';

      return {
        memberId: typeof item.memberId === 'string' ? item.memberId : '',
        name: typeof item.name === 'string' ? item.name : '—',
        jobTitle: typeof item.jobTitle === 'string' ? item.jobTitle : '',
        openingBalance: typeof item.openingBalance === 'number' ? item.openingBalance : 0,
        newCustodyTotal: typeof item.newCustodyTotal === 'number' ? item.newCustodyTotal : 0,
        netTransfers: typeof item.netTransfers === 'number' ? item.netTransfers : 0,
        remainingAmount,
        carriedOverAmount,
        settledAmount,
        resolution,
      };
    });
}

function normalizeArchiveEntry(raw: unknown): WeeklyArchiveEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const entry = raw as Record<string, unknown>;
  if (typeof entry.id !== 'string' || typeof entry.weekNumber !== 'number') {
    return null;
  }

  const rawTxs = Array.isArray(entry.transactions) ? entry.transactions : [];
  const transactions = rawTxs.filter(isValidTransactionObject).map(normalizeTransaction);
  const openingBalance =
    typeof entry.openingBalance === 'number' && !Number.isNaN(entry.openingBalance)
      ? entry.openingBalance
      : 0;
  const memberOpeningBalances = normalizeMemberOpeningBalances(entry.memberOpeningBalances);

  const computedTotals = computeWeeklyTotals(transactions, openingBalance);
  const rawTotals = (entry.totals && typeof entry.totals === 'object' ? entry.totals : {}) as Partial<WeeklyTotals>;
  const totals: WeeklyTotals = {
    openingBalance: typeof rawTotals.openingBalance === 'number' ? rawTotals.openingBalance : computedTotals.openingBalance,
    totalReceived: typeof rawTotals.totalReceived === 'number' ? rawTotals.totalReceived : computedTotals.totalReceived,
    totalDistributed:
      typeof rawTotals.totalDistributed === 'number' ? rawTotals.totalDistributed : computedTotals.totalDistributed,
    totalNewCustody:
      typeof rawTotals.totalNewCustody === 'number' ? rawTotals.totalNewCustody : computedTotals.totalNewCustody,
    totalOldSettlement:
      typeof rawTotals.totalOldSettlement === 'number'
        ? rawTotals.totalOldSettlement
        : computedTotals.totalOldSettlement,
    totalTransfers: typeof rawTotals.totalTransfers === 'number' ? rawTotals.totalTransfers : computedTotals.totalTransfers,
    availableBalance:
      typeof rawTotals.availableBalance === 'number' ? rawTotals.availableBalance : computedTotals.availableBalance,
    receivedCount: typeof rawTotals.receivedCount === 'number' ? rawTotals.receivedCount : computedTotals.receivedCount,
    distributedCount:
      typeof rawTotals.distributedCount === 'number' ? rawTotals.distributedCount : computedTotals.distributedCount,
    newCustodyCount:
      typeof rawTotals.newCustodyCount === 'number' ? rawTotals.newCustodyCount : computedTotals.newCustodyCount,
    oldSettlementCount:
      typeof rawTotals.oldSettlementCount === 'number'
        ? rawTotals.oldSettlementCount
        : computedTotals.oldSettlementCount,
    transferCount: typeof rawTotals.transferCount === 'number' ? rawTotals.transferCount : computedTotals.transferCount,
  };

  let memberSnapshots: MemberWeekSnapshot[] = [];
  if (Array.isArray(entry.memberSnapshots)) {
    memberSnapshots = entry.memberSnapshots
      .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
      .map((s) => {
        const opBal = typeof s.openingBalance === 'number' ? s.openingBalance : 0;
        const newCust = typeof s.newCustodyTotal === 'number' ? s.newCustodyTotal : 0;
        const oldSett = typeof s.oldSettlementTotal === 'number' ? s.oldSettlementTotal : 0;
        const trIn = typeof s.transfersIn === 'number' ? s.transfersIn : 0;
        const trOut = typeof s.transfersOut === 'number' ? s.transfersOut : 0;
        const netTr = typeof s.netTransfers === 'number' ? s.netTransfers : 0;
        const openCust =
          typeof s.openCustody === 'number'
            ? s.openCustody
            : Math.round((opBal + newCust + netTr) * 100) / 100;
        return {
          memberId: typeof s.memberId === 'string' ? s.memberId : '',
          name: typeof s.name === 'string' ? s.name : '—',
          jobTitle: typeof s.jobTitle === 'string' ? s.jobTitle : '',
          openingBalance: opBal,
          newCustodyTotal: newCust,
          oldSettlementTotal: oldSett,
          transfersIn: trIn,
          transfersOut: trOut,
          netTransfers: netTr,
          openCustody: openCust,
          overallTotal: typeof s.overallTotal === 'number' ? s.overallTotal : 0,
          count: typeof s.count === 'number' ? s.count : 0,
        };
      });
  } else {
    const statsMap = computeMemberStatsMap(transactions, memberOpeningBalances);
    statsMap.forEach((stats, memberId) => {
      const tx = transactions.find(
        (t) => t.memberId === memberId || t.fromMemberId === memberId || t.toMemberId === memberId
      );
      const name =
        tx?.memberId === memberId
          ? tx.personName
          : tx?.fromMemberId === memberId
          ? tx.fromPersonName || '—'
          : tx?.toPersonName || '—';
      const jobTitle =
        tx?.memberId === memberId
          ? tx.jobTitle
          : tx?.fromMemberId === memberId
          ? tx.fromJobTitle || ''
          : tx?.toJobTitle || '';
      memberSnapshots.push({ memberId, name, jobTitle, ...stats });
    });
  }

  return {
    id: entry.id,
    weekNumber: entry.weekNumber,
    label: typeof entry.label === 'string' ? entry.label : '',
    notes: typeof entry.notes === 'string' ? entry.notes : '',
    startDate: typeof entry.startDate === 'string' ? entry.startDate : getEarliestTransactionDate(transactions),
    endDate: typeof entry.endDate === 'string' ? entry.endDate : getCurrentLocalDateTimeInput(),
    openingBalance,
    memberOpeningBalances,
    carryOverApplied: typeof entry.carryOverApplied === 'boolean' ? entry.carryOverApplied : false,
    carriedOverAmount:
      typeof entry.carriedOverAmount === 'number' && !Number.isNaN(entry.carriedOverAmount)
        ? entry.carriedOverAmount
        : 0,
    totals,
    memberSnapshots,
    openCustodySnapshot: normalizeOpenCustodySnapshot(entry.openCustodySnapshot),
    transactions,
  };
}

export function loadCustodyData(): CustodyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCustodyData();
    const parsed = JSON.parse(raw) as Partial<CustodyData>;
    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions.filter(isValidTransactionObject).map(normalizeTransaction)
      : [];
    const archives = Array.isArray(parsed.archives)
      ? parsed.archives
          .map(normalizeArchiveEntry)
          .filter((a): a is WeeklyArchiveEntry => a !== null)
      : [];

    return {
      version: 3,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      transactions,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
      currentWeekNumber:
        typeof parsed.currentWeekNumber === 'number' && parsed.currentWeekNumber >= 1
          ? Math.floor(parsed.currentWeekNumber)
          : archives.length + 1,
      currentWeekStartDate:
        typeof parsed.currentWeekStartDate === 'string' && parsed.currentWeekStartDate.trim()
          ? parsed.currentWeekStartDate
          : getEarliestTransactionDate(transactions),
      openingBalance:
        typeof parsed.openingBalance === 'number' && !Number.isNaN(parsed.openingBalance)
          ? Math.round(parsed.openingBalance * 100) / 100
          : 0,
      memberOpeningBalances: normalizeMemberOpeningBalances(parsed.memberOpeningBalances),
      archives,
    };
  } catch {
    return createInitialCustodyData();
  }
}

export function saveCustodyData(data: CustodyData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearCustodyData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function validateBackupPayload(raw: unknown): { valid: true; data: CustodyData } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'ملف النسخة الاحتياطية غير صالح.' };
  }

  const candidate = raw as Record<string, unknown>;
  if (!Array.isArray(candidate.members) || !Array.isArray(candidate.transactions)) {
    return { valid: false, error: 'الملف لا يحتوي على بيانات الأعضاء أو الحركات المطلوبة.' };
  }

  for (const m of candidate.members) {
    if (!m || typeof m !== 'object') {
      return { valid: false, error: 'يوجد سجل عضو غير صالح داخل الملف.' };
    }
    const member = m as Record<string, unknown>;
    if (typeof member.id !== 'string' || typeof member.name !== 'string' || typeof member.jobTitle !== 'string') {
      return { valid: false, error: 'بيانات أحد أعضاء الفريق غير مكتملة.' };
    }
  }

  for (const t of candidate.transactions) {
    if (!isValidTransactionObject(t)) {
      return { valid: false, error: 'بيانات إحدى الحركات المالية غير صالحة.' };
    }
  }

  const transactions = candidate.transactions.map(normalizeTransaction);
  const archives = Array.isArray(candidate.archives)
    ? candidate.archives
        .map(normalizeArchiveEntry)
        .filter((a): a is WeeklyArchiveEntry => a !== null)
    : [];

  const rawSettings = (candidate.settings && typeof candidate.settings === 'object' ? candidate.settings : {}) as Record<
    string,
    unknown
  >;

  return {
    valid: true,
    data: {
      version: 3,
      members: candidate.members.map((m) => ({
        id: String(m.id),
        name: String(m.name),
        jobTitle: String(m.jobTitle),
        isActive: typeof m.isActive === 'boolean' ? m.isActive : true,
        createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
      })),
      transactions,
      settings: {
        currencyLabel:
          typeof rawSettings.currencyLabel === 'string' && rawSettings.currencyLabel.trim()
            ? rawSettings.currencyLabel.trim()
            : DEFAULT_SETTINGS.currencyLabel,
        lowBalanceThreshold:
          typeof rawSettings.lowBalanceThreshold === 'number' && rawSettings.lowBalanceThreshold >= 0
            ? rawSettings.lowBalanceThreshold
            : DEFAULT_SETTINGS.lowBalanceThreshold,
        defaultSourceName:
          typeof rawSettings.defaultSourceName === 'string' && rawSettings.defaultSourceName.trim()
            ? rawSettings.defaultSourceName.trim()
            : DEFAULT_SETTINGS.defaultSourceName,
      },
      currentWeekNumber:
        typeof candidate.currentWeekNumber === 'number' && candidate.currentWeekNumber >= 1
          ? Math.floor(candidate.currentWeekNumber)
          : archives.length + 1,
      currentWeekStartDate:
        typeof candidate.currentWeekStartDate === 'string' && candidate.currentWeekStartDate.trim()
          ? candidate.currentWeekStartDate
          : getEarliestTransactionDate(transactions),
      openingBalance:
        typeof candidate.openingBalance === 'number' && !Number.isNaN(candidate.openingBalance)
          ? Math.round(candidate.openingBalance * 100) / 100
          : 0,
      memberOpeningBalances: normalizeMemberOpeningBalances(candidate.memberOpeningBalances),
      archives,
    },
  };
}
