import React, { useState } from 'react';
import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled && variant === 'compact') {
    return null;
  }

  const handlePrimaryInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F2942]/8 text-[#0F2942]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="text-sm">
              <span className="font-semibold text-slate-900">تثبيت التطبيق على جهازك</span>
              <span className="hidden sm:inline text-slate-500"> · يعمل بدون إنترنت من الشاشة الرئيسية</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isInstallable ? (
              <button
                type="button"
                onClick={handlePrimaryInstallClick}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>تثبيت الآن</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#0F2942]" />
                <span>{isIOS ? 'خطوات التثبيت على آيفون' : 'طريقة التثبيت'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">تثبيت التطبيق والعمل بدون إنترنت (PWA)</h3>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                {isInstalled
                  ? 'التطبيق مثبت حالياً ويعمل في الوضع المستقل بدون الحاجة لاتصال بالإنترنت.'
                  : 'يمكنك تثبيت «إدارة العهدة» على هاتفك أو جهاز الكمبيوتر للوصول السريع والعمل الكامل بدون إنترنت.'}
              </p>
            </div>
            {!isInstalled && (
              <button
                type="button"
                onClick={handlePrimaryInstallClick}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>{isInstallable ? 'تثبيت التطبيق الآن' : 'عرض خطوات التثبيت'}</span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600 leading-relaxed">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-1">
                <Smartphone className="h-3.5 w-3.5 text-[#0F2942]" />
                <span>أندرويد (Chrome)</span>
              </div>
              <p>اضغط «تثبيت التطبيق» أو افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية».</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-1">
                <Share className="h-3.5 w-3.5 text-[#0F2942]" />
                <span>آيفون وآيباد (Safari)</span>
              </div>
              <p>افتح التطبيق في متصفح Safari، اضغط زر المشاركة، ثم اختر «إضافة إلى الصفحة الرئيسية».</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-1">
                <Monitor className="h-3.5 w-3.5 text-[#0F2942]" />
                <span>الكمبيوتر (Windows / Chrome)</span>
              </div>
              <p>اضغط على أيقونة التثبيت في شريط العنوان أعلى المتصفح أو من القائمة «حفظ ومشاركة» ← «تثبيت».</p>
            </div>
          </div>
        </div>
      )}

      {showGuideModal && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-bold text-slate-900">
                تثبيت تطبيق إدارة العهدة
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="إغلاق"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-slate-700 leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <p className="font-semibold text-slate-900">خطوات التثبيت على iPhone / iPad:</p>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-700">
                    <li>تأكد من فتح التطبيق عبر متصفح <strong>Safari</strong>.</li>
                    <li>اضغط على زر <strong>المشاركة (Share)</strong> أسفل الشاشة.</li>
                    <li>مرر للأسفل واختر <strong>إضافة إلى الصفحة الرئيسية (Add to Home Screen)</strong>.</li>
                    <li>اضغط <strong>إضافة (Add)</strong> ليظهر التطبيق على شاشتك ويعمل بدون إنترنت.</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                    <p className="font-semibold text-slate-900">على الموبايل (Android / Chrome):</p>
                    <p>اضغط على قائمة المتصفح (⋮) أعلى الشاشة ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                    <p className="font-semibold text-slate-900">على الكمبيوتر (Windows / Chrome / Edge):</p>
                    <p>اضغط على أيقونة التثبيت الظاهرة في شريط العنوان بالأعلى، أو افتح القائمة واختر «تثبيت إدارة العهدة».</p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
            >
              فهمت، إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
};
