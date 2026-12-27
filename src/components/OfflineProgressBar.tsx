import {CheckCircle2, DownloadCloud, Headphones, Loader2, RefreshCw, WifiOff} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {
  AUDIO_CACHE_EVENT,
  type AudioCacheSummary,
  formatBytesMb,
  getCachedAudioSummary,
  inspectRealOfflinePackStatus,
  loadOfflinePackStatusSync,
  OFFLINE_PROGRESS_EVENT,
  type OfflinePackStatus,
  syncWorkspaceDataToOfflineStorage,
} from '../services/offlineStore';

interface OfflineProgressBarProps {
  variant?: 'full' | 'compact';
  onSyncRequest?: () => void;
}

export function OfflineProgressBar({variant = 'full', onSyncRequest}: OfflineProgressBarProps) {
  const [status, setStatus] = useState<OfflinePackStatus>(() => loadOfflinePackStatusSync());
  const [audioSummary, setAudioSummary] = useState<AudioCacheSummary>({
    count: 0,
    totalBytes: 0,
    urls: [],
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [hasInspected, setHasInspected] = useState(false);

  const refreshState = useCallback(async () => {
    const [realStatus, realAudio] = await Promise.all([
      inspectRealOfflinePackStatus(),
      getCachedAudioSummary(),
    ]);
    setStatus((prev) => (prev.syncing ? prev : realStatus));
    setAudioSummary(realAudio);
    setHasInspected(true);
  }, []);

  useEffect(() => {
    void refreshState();

    const handleOfflineProgress = (event: Event) => {
      const customEvent = event as CustomEvent<OfflinePackStatus>;
      if (customEvent.detail) {
        setStatus(customEvent.detail);
        setHasInspected(true);
      }
    };

    const handleAudioUpdated = () => {
      void getCachedAudioSummary().then(setAudioSummary);
    };

    const handleOnline = () => {
      setIsOnline(true);
      void refreshState();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener(OFFLINE_PROGRESS_EVENT, handleOfflineProgress);
    window.addEventListener(AUDIO_CACHE_EVENT, handleAudioUpdated);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener(OFFLINE_PROGRESS_EVENT, handleOfflineProgress);
      window.removeEventListener(AUDIO_CACHE_EVENT, handleAudioUpdated);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshState]);

  const totalSurahs = status.totalSurahsCount || 114;
  const cachedSurahs = Math.min(status.cachedSurahsCount, totalSurahs);
  const percent = Math.min(100, Math.round((cachedSurahs / totalSurahs) * 100));
  const isComplete = status.cached && cachedSurahs >= totalSurahs;
  const isPartial = !isComplete && cachedSurahs > 0;

  const handleSyncClick = () => {
    if (status.syncing) return;
    if (onSyncRequest) {
      onSyncRequest();
      return;
    }
    void syncWorkspaceDataToOfflineStorage();
  };

  const headlineText = status.syncing
    ? `جارٍ حفظ السور الـ 114 تلقائياً دون إنترنت... (${cachedSurahs}/${totalSurahs})`
    : isComplete
      ? 'جاهز دون إنترنت 100% — جميع السور الـ 114 محفوظة على جهازك'
      : isPartial
        ? `محفوظ جزئياً (${cachedSurahs} من ${totalSurahs} سورة) — أكمل الحفظ للعمل دون إنترنت`
        : hasInspected
          ? 'السور الـ 114 غير محفوظة بالكامل بعد (1.5 MB فقط)'
          : 'جارٍ التحقق من الملفات المحفوظة على جهازك...';

  const barColorClass = isComplete
    ? 'bg-[#1F8A4C]'
    : status.syncing
      ? 'bg-[#C5A059]'
      : isPartial
        ? 'bg-[#D4A43C]'
        : 'bg-[#8A6826]';

  if (variant === 'compact') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-5 rounded-xl border border-[#C5A059]/35 bg-[#2D3628] px-4 py-3 text-[#FAF8F5]"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            {status.syncing ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#F5DF9D]" aria-hidden="true" />
            ) : isComplete ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5CE08F]" aria-hidden="true" />
            ) : !isOnline ? (
              <WifiOff className="h-4 w-4 shrink-0 text-[#F5DF9D]" aria-hidden="true" />
            ) : (
              <DownloadCloud className="h-4 w-4 shrink-0 text-[#F5DF9D]" aria-hidden="true" />
            )}
            <span className="truncate text-xs font-bold text-[#FAF8F5] sm:text-sm">
              {headlineText}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums">
            <span className="text-[#F5DF9D]">
              {cachedSurahs} / {totalSurahs} سورة ({percent}%)
            </span>
            {audioSummary.count > 0 && (
              <span className="inline-flex items-center gap-1 text-[#C6EED5]">
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {audioSummary.count} صوتية · {formatBytesMb(audioSummary.totalBytes)}
                </span>
              </span>
            )}
            {!isComplete && !status.syncing && isOnline && (
              <button
                type="button"
                onClick={handleSyncClick}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#C5A059] bg-[#C5A059] px-2.5 py-1 text-[11px] font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>{isPartial ? 'إكمال الحفظ' : 'حفظ الآن'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#1E251B]">
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${barColorClass}`}
            style={{width: `${percent}%`}}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 rounded-2xl border border-[#C5A059]/35 bg-[#FFFFFF] px-4 py-3.5 shadow-xs sm:px-5"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isComplete
                ? 'bg-[#EBF4EE] text-[#1F8A4C]'
                : status.syncing
                  ? 'bg-[#FBF6E9] text-[#8A6826]'
                  : 'bg-[#F4F0E8] text-[#3D4836]'
            }`}
          >
            {status.syncing ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : isComplete ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : !isOnline ? (
              <WifiOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <DownloadCloud className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#22291E]">{headlineText}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#4B5544] tabular-nums">
              <span>
                نص المصحف (ورش عن نافع): <strong className="text-[#22291E]">{cachedSurahs} / {totalSurahs}</strong> سورة ({percent}%)
              </span>
              <span className="inline-flex items-center gap-1">
                <Headphones className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
                <span>
                  التلاوات المحفوظة:{' '}
                  <strong className="text-[#22291E]">{audioSummary.count}</strong>
                  {audioSummary.count > 0 ? ` (${formatBytesMb(audioSummary.totalBytes)})` : ''}
                </span>
              </span>
              {!isOnline && (
                <span className="font-bold text-[#8A6826]">وضع عدم الاتصال نشط</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isComplete && !status.syncing && (
            <button
              type="button"
              onClick={handleSyncClick}
              disabled={!isOnline}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#2F3829] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#F5DF9D]" aria-hidden="true" />
              <span>{isPartial ? 'إكمال الحفظ' : 'إعادة المحاولة'}</span>
            </button>
          )}
          {isComplete && (
            <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1F8A4C]/35 bg-[#EBF4EE] px-3 py-1 text-xs font-bold text-[#145831] whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مكتمل · 1.5 MB</span>
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE3]">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${barColorClass}`}
          style={{width: `${percent}%`}}
        />
      </div>
    </div>
  );
}
