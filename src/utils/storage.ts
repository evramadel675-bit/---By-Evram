import { CustodyData, OutgoingCategory, Transaction } from '../types';

const STORAGE_KEY = 'ohda_custody_app_v1';

export const DEFAULT_SETTINGS = {
  currencyLabel: 'ج.م',
  lowBalanceThreshold: 1000,
  defaultSourceName: 'المهندس مصطفى ماهر',
};

export const INITIAL_CUSTODY_DATA: CustodyData = {
  version: 1,
  members: [],
  transactions: [],
  settings: DEFAULT_SETTINGS,
};

function normalizeTransaction(tx: Transaction): Transaction {
  if (tx.type === 'distributed') {
    const category: OutgoingCategory =
      tx.outgoingCategory === 'old_settlement' ? 'old_settlement' : 'new_custody';
    return { ...tx, outgoingCategory: category };
  }
  return tx;
}

export function loadCustodyData(): CustodyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CUSTODY_DATA;
    const parsed = JSON.parse(raw) as Partial<CustodyData>;
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions.map(normalizeTransaction)
        : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return INITIAL_CUSTODY_DATA;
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
    if (!t || typeof t !== 'object') {
      return { valid: false, error: 'يوجد سجل حركة غير صالح داخل الملف.' };
    }
    const tx = t as Record<string, unknown>;
    if (
      typeof tx.id !== 'string' ||
      (tx.type !== 'received' && tx.type !== 'distributed' && tx.type !== 'transfer') ||
      typeof tx.amount !== 'number' ||
      Number.isNaN(tx.amount) ||
      tx.amount <= 0 ||
      typeof tx.dateTime !== 'string' ||
      typeof tx.personName !== 'string'
    ) {
      return { valid: false, error: 'بيانات إحدى الحركات المالية غير صالحة.' };
    }
  }

  const rawSettings = (candidate.settings && typeof candidate.settings === 'object' ? candidate.settings : {}) as Record<
    string,
    unknown
  >;

  return {
    valid: true,
    data: {
      version: 1,
      members: candidate.members.map((m) => ({
        id: String(m.id),
        name: String(m.name),
        jobTitle: String(m.jobTitle),
        isActive: typeof m.isActive === 'boolean' ? m.isActive : true,
        createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
      })),
      transactions: candidate.transactions.map((t) => {
        const base: Transaction = {
          id: String(t.id),
          type: t.type,
          amount: Number(t.amount),
          dateTime: String(t.dateTime),
          personName: String(t.personName),
          jobTitle: typeof t.jobTitle === 'string' ? t.jobTitle : '',
          memberId: typeof t.memberId === 'string' ? t.memberId : undefined,
          notes: typeof t.notes === 'string' ? t.notes : '',
          createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
        };
        if (t.type === 'distributed') {
          base.outgoingCategory = t.outgoingCategory === 'old_settlement' ? 'old_settlement' : 'new_custody';
        }
        if (t.type === 'transfer') {
          base.fromMemberId = typeof t.fromMemberId === 'string' ? t.fromMemberId : undefined;
          base.fromPersonName = typeof t.fromPersonName === 'string' ? t.fromPersonName : '';
          base.fromJobTitle = typeof t.fromJobTitle === 'string' ? t.fromJobTitle : '';
          base.toMemberId = typeof t.toMemberId === 'string' ? t.toMemberId : undefined;
          base.toPersonName = typeof t.toPersonName === 'string' ? t.toPersonName : '';
          base.toJobTitle = typeof t.toJobTitle === 'string' ? t.toJobTitle : '';
        }
        return base;
      }),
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
    },
  };
}
