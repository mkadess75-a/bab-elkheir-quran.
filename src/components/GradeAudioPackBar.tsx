import {
  CheckCircle2,
  Download,
  HardDrive,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AUDIO_CACHE_EVENT,
  downloadAudioForOffline,
  estimateBrowserStorage,
  formatBytesMb,
  getCachedAudioStatuses,
  removeCachedAudio,
} from '../services/offlineStore';

interface GradeAudioPackBarProps {
  reciterName: string;
  serverBaseUrl: string;
  scopeLabel: string;
  scopeSurahs: ReadonlyArray<{n: number; name: string}>;
}

function buildAudioUrl(serverBaseUrl: string, surahNumber: number): string {
  return `${serverBaseUrl}/${String(surahNumber).padStart(3, '0')}.mp3`;
}

/**
 * Compact grade-level offline audio pack manager for the 23 prescribed surahs.
 * Displays real Cache API counts, exact stored MB size, optional browser quota,
 * sequential batch download with AbortController cancellation, and 2-step delete.
 */
export const GradeAudioPackBar = memo(function GradeAudioPackBar({
  reciterName,
  serverBaseUrl,
  scopeLabel,
  scopeSurahs,
}: GradeAudioPackBarProps) {
  const [cachedCount, setCachedCount] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [cachedUrlsMap, setCachedUrlsMap] = useState<Record<string, boolean>>({});
  const [availableBytes, setAvailableBytes] = useState<number | null>(null);

  const [batchDownloading, setBatchDownloading] = useState(false);
  const [batchState, setBatchState] = useState<{
    done: number;
    total: number;
    currentName: string;
    loadedBytes: number;
    totalBytes: number | null;
  } | null>(null);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const scopeUrls = useMemo(
    () => scopeSurahs.map((s) => buildAudioUrl(serverBaseUrl, s.n)),
    [scopeSurahs, serverBaseUrl],
  );

  const refreshStatus = useCallback(async () => {
    const [{cachedMap, totalBytes: bytes}, estimate] = await Promise.all([
      getCachedAudioStatuses(scopeUrls),
      estimateBrowserStorage(),
    ]);
    let count = 0;
    for (const u of scopeUrls) {
      if (cachedMap[u]) count += 1;
    }
    setCachedUrlsMap(cachedMap);
    setCachedCount(count);
    setTotalBytes(bytes);
    setAvailableBytes(
      estimate ? Math.max(0, estimate.quotaBytes - estimate.usageBytes) : null,
    );
  }, [scopeUrls]);

  useEffect(() => {
    void refreshStatus();
    const onCacheChange = () => {
      void refreshStatus();
    };
    window.addEventListener(AUDIO_CACHE_EVENT, onCacheChange);
    return () => window.removeEventListener(AUDIO_CACHE_EVENT, onCacheChange);
  }, [refreshStatus]);

  useEffect(() => {
    setConfirmDelete(false);
    setBatchNotice(null);
    setBatchError(null);
  }, [serverBaseUrl, scopeLabel]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const missingSurahs = useMemo(
    () =>
      scopeSurahs.filter((s) => !cachedUrlsMap[buildAudioUrl(serverBaseUrl, s.n)]),
    [scopeSurahs, cachedUrlsMap, serverBaseUrl],
  );

  const handleDownloadPack = async () => {
    if (batchDownloading || missingSurahs.length === 0) return;
    setBatchError(null);
    setBatchNotice(null);
    setConfirmDelete(false);
    setBatchDownloading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let downloaded = 0;
    let failed = 0;
    const targetList = [...missingSurahs];

    for (let i = 0; i < targetList.length; i += 1) {
      if (controller.signal.aborted) break;
      const item = targetList[i];
      const url = buildAudioUrl(serverBaseUrl, item.n);
      setBatchState({
        done: i,
        total: targetList.length,
        currentName: item.name,
        loadedBytes: 0,
        totalBytes: null,
      });

      const res = await downloadAudioForOffline(
        url,
        (loadedBytes, totalFileBytes) => {
          if (controller.signal.aborted) return;
          setBatchState({
            done: i,
            total: targetList.length,
            currentName: item.name,
            loadedBytes,
            totalBytes: totalFileBytes,
          });
        },
        controller.signal,
      );

      if (controller.signal.aborted) break;
      if (res.ok) downloaded += 1;
      else failed += 1;
    }

    const wasAborted = controller.signal.aborted;
    abortRef.current = null;
    setBatchDownloading(false);
    setBatchState(null);
    await refreshStatus();

    if (wasAborted) {
      setBatchNotice(
        downloaded > 0
          ? `تم إيقاف التنزيل بعد حفظ ${downloaded} سورة من «${scopeLabel}».`
          : 'تم إلغاء تنزيل الحزمة الصوتية.',
      );
    } else if (failed === 0 && downloaded > 0) {
      setBatchNotice(
        `تم حفظ جميع سور «${scopeLabel}» صوتياً (${scopeSurahs.length}/${scopeSurahs.length}) بصوت ${reciterName}.`,
      );
    } else if (downloaded > 0) {
      setBatchNotice(
        `تم حفظ ${downloaded} سورة وتعذر تنزيل ${failed} سورة. يمكنك إعادة المحاولة لاحقاً.`,
      );
    } else {
      setBatchError('تعذر تنزيل صوتيات المستوى. تحقق من اتصالك بالإنترنت.');
    }
  };

  const handleCancelPack = () => {
    abortRef.current?.abort();
  };

  const handleDeletePack = async () => {
    setBatchError(null);
    setBatchNotice(null);
    const cachedList = scopeUrls.filter((u) => cachedUrlsMap[u]);
    for (const url of cachedList) {
      await removeCachedAudio(url);
    }
    setConfirmDelete(false);
    await refreshStatus();
    setBatchNotice(`تم تحرير مساحة صوتيات «${scopeLabel}» من جهازك.`);
  };

  const isFullyCached = scopeSurahs.length > 0 && cachedCount >= scopeSurahs.length;
  const pct =
    batchState && batchState.total > 0
      ? Math.min(
          100,
          Math.round(
            ((batchState.done +
              (batchState.totalBytes ? batchState.loadedBytes / batchState.totalBytes : 0.35)) /
              batchState.total) *
              100,
          ),
        )
      : 0;

  return (
    <div className="mt-3 rounded-lg border border-[#FAF8F5]/14 bg-[#222A1E] px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
          <HardDrive className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" aria-hidden="true" />
          <span className="text-[#F5DF9D]">
            حزمة صوتيات {scopeLabel}:
          </span>
          <span className="text-[#FAF8F5]">
            {cachedCount}/{scopeSurahs.length} سورة
          </span>
          {totalBytes > 0 && (
            <span className="rounded bg-[#FAF8F5]/10 px-1.5 py-0.5 text-[11px] text-[#C6F4D6]">
              {formatBytesMb(totalBytes)}
            </span>
          )}
          {availableBytes !== null && (
            <span className="hidden text-[11px] font-semibold text-[#B9BFB4] md:inline">
              · متاح بالجهاز نحو {formatBytesMb(availableBytes)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {batchDownloading ? (
            <button
              type="button"
              onClick={handleCancelPack}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#E5989B]/60 bg-[#51212A] px-2.5 py-1 text-[11px] font-bold text-[#FFE3E8] hover:bg-[#642833] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إلغاء التنزيل</span>
            </button>
          ) : isFullyCached ? (
            <span className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#5CE08F]/40 bg-[#183824] px-2.5 py-1 text-[11px] font-bold text-[#8FF0B3] whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>محفوظة كاملاً دون إنترنت</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void handleDownloadPack()}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#5CE08F]/55 bg-[#183824] px-2.5 py-1 text-[11px] font-bold text-[#C6F4D6] hover:bg-[#1E472D] cursor-pointer whitespace-nowrap tabular-nums"
            >
              <Download className="h-3.5 w-3.5 text-[#5CE08F]" aria-hidden="true" />
              <span>تنزيل الباقي ({missingSurahs.length})</span>
            </button>
          )}

          {!batchDownloading && cachedCount > 0 && (
            confirmDelete ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleDeletePack()}
                  className="inline-flex min-h-[30px] items-center rounded-md border border-[#E5989B] bg-[#642833] px-2.5 py-1 text-[11px] font-bold text-[#FFE3E8] cursor-pointer"
                >
                  تأكيد الحذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="inline-flex min-h-[30px] items-center rounded-md border border-[#FAF8F5]/20 bg-[#3D4836] px-2 py-1 text-[11px] font-bold text-[#FAF8F5] cursor-pointer"
                >
                  تراجع
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#FAF8F5]/18 bg-[#313B2C] px-2 py-1 text-[11px] font-bold text-[#EDE9E0] hover:border-[#E5989B]/70 hover:text-[#FFE3E8] cursor-pointer"
                title="حذف الملفات الصوتية المحفوظة لهذا المستوى"
              >
                <Trash2 className="h-3 w-3 text-[#E5989B]" aria-hidden="true" />
                <span>تحرير المساحة</span>
              </button>
            )
          )}
        </div>
      </div>

      {batchDownloading && batchState && (
        <div className="mt-2 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#F5DF9D]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>
                سورة {batchState.currentName} ({batchState.done + 1}/{batchState.total})
              </span>
            </span>
            <span className="text-[#FAF8F5]">
              {pct}%
              {batchState.totalBytes
                ? ` · ${formatBytesMb(batchState.loadedBytes)} / ${formatBytesMb(batchState.totalBytes)}`
                : batchState.loadedBytes > 0
                  ? ` · ${formatBytesMb(batchState.loadedBytes)}`
                  : ''}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#151A12]">
            <div
              className="h-full rounded-full bg-[#5CE08F] transition-all duration-150"
              style={{width: `${pct}%`}}
            />
          </div>
        </div>
      )}

      {batchNotice && (
        <p className="mt-2 text-[11px] font-bold text-[#8FF0B3]">{batchNotice}</p>
      )}
      {batchError && (
        <p className="mt-2 text-[11px] font-bold text-[#FFE3E8]">{batchError}</p>
      )}
    </div>
  );
});
