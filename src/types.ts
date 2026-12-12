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

export interface CustodyData {
  version: number;
  members: TeamMember[];
  transactions: Transaction[];
  settings: AppSettings;
}

export interface TransactionWithBalance extends Transaction {
  balanceAfter: number;
}

export type ActiveTab = 'overview' | 'team' | 'history' | 'backup';
