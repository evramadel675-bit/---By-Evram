export type TransactionType = 'received' | 'distributed' | 'transfer';

export type OutgoingCategory = 'new_custody' | 'old_settlement';

export interface TeamMember {
  id: string;
  name: string;
  jobTitle: string;
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  outgoingCategory?: OutgoingCategory;
  amount: number;
  dateTime: string; // Local ISO-like string YYYY-MM-DDTHH:mm
  personName: string;
  jobTitle: string;
  memberId?: string;
  fromMemberId?: string;
  fromPersonName?: string;
  fromJobTitle?: string;
  toMemberId?: string;
  toPersonName?: string;
  toJobTitle?: string;
  notes: string;
  createdAt: string;
}

export interface AppSettings {
  currencyLabel: string;
  lowBalanceThreshold: number;
  defaultSourceName: string;
}

export interface WeeklyTotals {
  openingBalance: number;
  totalReceived: number;
  totalDistributed: number;
  totalNewCustody: number;
  totalOldSettlement: number;
  totalTransfers: number;
  availableBalance: number;
  receivedCount: number;
  distributedCount: number;
  newCustodyCount: number;
  oldSettlementCount: number;
  transferCount: number;
}

export interface MemberWeekSnapshot {
  memberId: string;
  name: string;
  jobTitle: string;
  openingBalance: number;
  newCustodyTotal: number;
  oldSettlementTotal: number;
  transfersIn: number;
  transfersOut: number;
  netTransfers: number;
  openCustody: number;
  overallTotal: number;
  count: number;
}

export type OpenCustodyResolution = 'carry_over' | 'partial' | 'settled';

export interface OpenCustodySnapshotItem {
  memberId: string;
  name: string;
  jobTitle: string;
  openingBalance: number;
  newCustodyTotal: number;
  netTransfers: number;
  remainingAmount: number;
  carriedOverAmount: number;
  settledAmount: number;
  resolution: OpenCustodyResolution;
}

export interface WeeklyArchiveEntry {
  id: string;
  weekNumber: number;
  label: string;
  notes: string;
  startDate: string;
  endDate: string;
  openingBalance: number;
  memberOpeningBalances: Record<string, number>;
  carryOverApplied: boolean;
  carriedOverAmount: number;
  totals: WeeklyTotals;
  memberSnapshots: MemberWeekSnapshot[];
  openCustodySnapshot: OpenCustodySnapshotItem[];
  transactions: Transaction[];
}

export interface CustodyData {
  version: number;
  members: TeamMember[];
  transactions: Transaction[];
  settings: AppSettings;
  currentWeekNumber: number;
  currentWeekStartDate: string;
  openingBalance: number;
  memberOpeningBalances: Record<string, number>;
  archives: WeeklyArchiveEntry[];
}

export interface TransactionWithBalance extends Transaction {
  balanceAfter: number;
}

export type ActiveTab = 'overview' | 'team' | 'history' | 'archive' | 'backup';
