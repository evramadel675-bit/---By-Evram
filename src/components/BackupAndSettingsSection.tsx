import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { AppSettings, CustodyData, TransactionWithBalance, WeeklyTotals } from '../types';
import { exportJsonBackup, exportTransactionsCsv } from '../utils/exportUtils';
import { validateBackupPayload } from '../utils/storage';
import { PWAInstallBanner } from './PWAInstallBanner';

interface BackupAndSettingsSectionProps {
  data: CustodyData;
  transactionsWithBalance: TransactionWithBalance[];
  totals: WeeklyTotals;
  onImportBackup: (imported: CustodyData) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onResetAll: () => void;
}

export const BackupAndSettingsSection: React.FC<BackupAndSettingsSectionProps> = ({
  data,
  transactionsWithBalance,
  totals,
  onImportBackup,
  onUpdateSettings,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingImport, setPendingImport] = useState<CustodyData | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [currencyLabel, setCurrencyLabel] = useState(data.settings.currencyLabel);
  const [lowThreshold, setLowThreshold] = useState(String(data.settings.lowBalanceThreshold));
  const [defaultSource, setDefaultSource] = useState(data.settings.defaultSourceName);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateBackupPayload(parsed);
      if (result.valid === false) {
        setFeedback({ type: 'error', message: result.error });
        setPendingImport(null);
      } else {
        setPendingImport(result.data);
        setFeedback(null);
      }
    } catch {
      setFeedback({ type: 'error', message: 'تعذر قراءة الملف. تأكد من اختيار ملف JSON صالح.' });
      setPendingImport(null);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    onImportBackup(pendingImport);
    setCurrencyLabel(pendingImport.settings.currencyLabel);
    setLowThreshold(String(pendingImport.settings.lowBalanceThreshold));
    setDefaultSource(pendingImport.settings.defaultSourceName);
    setFeedback({
      type: 'success',
      message: `تم استيراد ${pendingImport.members.length} عضو و ${pendingImport.transactions.length} حركة بنجاح.`,
    });
    setPendingImport(null);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedThreshold = parseFloat(lowThreshold);
    onUpdateSettings({
      currencyLabel: currencyLabel.trim() || 'ج.م',
      lowBalanceThreshold: !Number.isNaN(parsedThreshold) && parsedThreshold >= 0 ? parsedThreshold : 1000,
      defaultSourceName: defaultSource.trim() || 'المهندس مصطفى ماهر',
    });
    setFeedback({ type: 'success', message: 'تم حفظ إعدادات التطبيق بنجاح.' });
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Export & Reports */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">النسخ الاحتياطي والتصدير والطباعة</h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            بياناتك مخزنة محلياً على هذا المتصفح. قم بتصدير نسخة احتياطية بانتظام أو لنقل البيانات إلى جهاز آخر.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => {
              exportJsonBackup(data);
              setFeedback({ type: 'success', message: 'تم تنزيل ملف النسخة الاحتياطية (JSON).' });
            }}
            className="min-h-[48px] flex items-center justify-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>تصدير نسخة (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4 shrink-0 text-[#0F2942]" />
            <span>استيراد نسخة (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportTransactionsCsv(transactionsWithBalance, totals, data.settings.currencyLabel, {
                weekLabel: `الأسبوع ${data.currentWeekNumber}`,
              });
              setFeedback({ type: 'success', message: 'تم تصدير تقرير الإكسل (CSV) بنجاح.' });
            }}
            className="min-h-[48px] flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>تصدير إكسل (CSV)</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[48px] flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4 shrink-0 text-slate-700" />
            <span>طباعة التقرير</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {pendingImport && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
            <div className="text-sm text-amber-950">
              <p className="font-bold">تأكيد استبدال البيانات الحالية</p>
              <p className="mt-1 text-xs leading-relaxed">
                يحتوي الملف المحدد على <strong className="font-num">{pendingImport.members.length}</strong> عضو و{' '}
                <strong className="font-num">{pendingImport.transactions.length}</strong> حركة مالية
                {pendingImport.archives.length > 0 && (
                  <>
                    {' '}
                    و <strong className="font-num">{pendingImport.archives.length}</strong> أسبوع مؤرشف
                  </>
                )}
                . سيؤدي الاستيراد إلى استبدال البيانات المحفوظة حالياً بهذه النسخة.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmImport}
                className="min-h-[40px] rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A5E] cursor-pointer"
              >
                نعم، استيراد الآن
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PWA Install Card */}
      <PWAInstallBanner variant="card" />

      {/* App Preferences */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base sm:text-lg font-bold text-slate-900">تفضيلات الحساب والتنبيهات</h2>
        <form onSubmit={handleSaveSettings} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="setting-source" className="block text-xs font-semibold text-slate-700 mb-1.5">
              الاسم الافتراضي لمصدر العهدة
            </label>
            <input
              id="setting-source"
              type="text"
              value={defaultSource}
              onChange={(e) => setDefaultSource(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="setting-currency" className="block text-xs font-semibold text-slate-700 mb-1.5">
              العملة
            </label>
            <input
              id="setting-currency"
              type="text"
              value={currencyLabel}
              onChange={(e) => setCurrencyLabel(e.target.value)}
              placeholder="ج.م"
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="setting-threshold" className="block text-xs font-semibold text-slate-700 mb-1.5">
              حد تنبيه انخفاض الرصيد
            </label>
            <input
              id="setting-threshold"
              type="number"
              min="0"
              step="1"
              value={lowThreshold}
              onChange={(e) => setLowThreshold(e.target.value)}
              className="font-num w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4 text-[#0F2942]" />
              <span>حفظ الإعدادات</span>
            </button>
          </div>
        </form>
      </section>

      {/* Safe Reset */}
      <section className="rounded-xl border border-red-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-red-700">إعادة ضبط التطبيق ومسح البيانات</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              يحذف جميع أعضاء الفريق وسجل الحركات والأسابيع المؤرشفة من هذا الجهاز. يُنصح بتصدير نسخة احتياطية JSON قبل المسح.
            </p>
          </div>
          {!showResetConfirm && (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>مسح جميع البيانات</span>
            </button>
          )}
        </div>

        {showResetConfirm && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
            <p className="text-sm font-bold text-red-900">
              هل أنت متأكد من مسح كافة السجلات والأعضاء نهائياً؟ لا يمكن التراجع عن هذه الخطوة.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setShowResetConfirm(false);
                  setFeedback({ type: 'success', message: 'تم مسح كافة البيانات وإعادة ضبط التطبيق.' });
                }}
                className="min-h-[40px] rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                نعم، امسح الكل
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
