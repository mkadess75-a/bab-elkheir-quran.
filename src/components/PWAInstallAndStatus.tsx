import {Download, Share, Smartphone, Wifi, WifiOff, X} from 'lucide-react';
import {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWA';

export function ConnectivityBadge() {
  const isOnline = useOnlineStatus();

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold whitespace-nowrap ${
        isOnline
          ? 'border-[#3D4836]/20 bg-[#FFFFFF] text-[#3D4836]'
          : 'border-[#C5A059] bg-[#FFFBEB] text-[#92400E]'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="h-4 w-4 shrink-0 text-[#1F8A4C]" aria-hidden="true" />
          <span>متصل · البيانات محفوظة</span>
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4 shrink-0 text-[#D97724]" aria-hidden="true" />
          <span>وضع عدم الاتصال · البيانات محفوظة</span>
        </>
      )}
    </div>
  );
}

export function PWAInstallButton({variant = 'light'}: {variant?: 'light' | 'dark'}) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
          variant === 'dark'
            ? 'border-[#C5A059] bg-[#C5A059] text-[#22291E] hover:bg-[#D4B475]'
            : 'border-[#3D4836]/25 bg-[#FFFFFF] text-[#3D4836] hover:border-[#C5A059]'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
            variant === 'dark'
              ? 'border-[#C5A059]/60 bg-[#2E3729] text-[#FAF8F5] hover:border-[#C5A059]'
              : 'border-[#3D4836]/25 bg-[#FFFFFF] text-[#3D4836] hover:border-[#C5A059]'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0 text-[#C5A059]" aria-hidden="true" />
          <span>تثبيت على الآيفون</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="خطوات تثبيت المنصة على أجهزة آبل"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#22291E]/60 p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-[#C5A059]/45 bg-[#FAF8F5] p-6 text-[#22291E] shadow-xl">
              <div className="flex items-center justify-between border-b border-[#3D4836]/15 pb-3">
                <h3 className="font-display text-lg font-bold text-[#3D4836]">
                  تثبيت منصة باب الخير على iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="rounded p-1 text-[#3D4836] hover:bg-[#3D4836]/10 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#22291E] tabular-nums">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#C5A059]">1.</span>
                  <span>
                    اضغط على أيقونة <Share className="inline h-4 w-4 text-[#3D4836]" /> (مشاركة)
                    في شريط متصفح Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#C5A059]">2.</span>
                  <span>اختر «إضافة إلى الشاشة الرئيسية» لتعمل المنصة كتطبيق مستقل دون إنترنت.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-lg bg-[#3D4836] py-2 text-sm font-bold text-[#FAF8F5] cursor-pointer"
              >
                حسناً، فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
