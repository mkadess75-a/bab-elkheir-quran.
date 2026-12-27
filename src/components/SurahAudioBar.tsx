import {
  CheckCircle2,
  Download,
  Gauge,
  Headphones,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {MOROCCAN_WARSH_RECITERS} from '../data/platformData';
import {
  AUDIO_CACHE_EVENT,
  downloadAudioForOffline,
  formatBytesMb,
  getCachedAudioBlobUrl,
  isAudioCached,
  removeCachedAudio,
} from '../services/offlineStore';
import {GradeAudioPackBar} from './GradeAudioPackBar';

interface SurahAudioBarProps {
  surahNumber: number;
  surahName: string;
  activeReciterId: string;
  onSelectReciterId: (reciterId: string) => void;
  scopeLabel: string;
  scopeSurahs: ReadonlyArray<{n: number; name: string}>;
}

const PLAYBACK_RATES: ReadonlyArray<number> = [0.75, 0.9, 1];

function buildAudioUrl(serverBaseUrl: string, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  return `${serverBaseUrl}/${padded}.mp3`;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    tag === 'A' ||
    target.isContentEditable
  );
}

/**
 * Isolated Hifz & Talqeen audio engine: supports playback speed (0.75x/0.9x/1x),
 * full-surah repeat, A–B segment looping, Spacebar toggle, and streaming offline MP3 caching
 * without ever re-rendering the colored Quranic ayahs during playback.
 */
export const SurahAudioBar = memo(function SurahAudioBar({
  surahNumber,
  surahName,
  activeReciterId,
  onSelectReciterId,
  scopeLabel,
  scopeSurahs,
}: SurahAudioBarProps) {
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [repeatSurah, setRepeatSurah] = useState(false);
  const [loopStart, setLoopStart] = useState<number | null>(null);
  const [loopEnd, setLoopEnd] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [isCurrentAudioCached, setIsCurrentAudioCached] = useState(false);
  const [cachedReciterIds, setCachedReciterIds] = useState<Record<string, boolean>>({});
  const [downloadingAudio, setDownloadingAudio] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    loaded: number;
    total: number | null;
  } | null>(null);
  const [playableAudioSrc, setPlayableAudioSrc] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);

  const activeReciter = useMemo(
    () =>
      MOROCCAN_WARSH_RECITERS.find((r) => r.id === activeReciterId) ??
      MOROCCAN_WARSH_RECITERS[0],
    [activeReciterId],
  );

  const audioUrl = useMemo(
    () => buildAudioUrl(activeReciter.serverBaseUrl, surahNumber),
    [activeReciter.serverBaseUrl, surahNumber],
  );

  const revokeActiveBlobUrl = useCallback(() => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  const refreshReciterCacheBadges = useCallback(async (targetSurahNo: number) => {
    const entries = await Promise.all(
      MOROCCAN_WARSH_RECITERS.map(async (r) => {
        const cached = await isAudioCached(buildAudioUrl(r.serverBaseUrl, targetSurahNo));
        return [r.id, cached] as const;
      }),
    );
    const map: Record<string, boolean> = {};
    for (const [id, cached] of entries) {
      map[id] = cached;
    }
    setCachedReciterIds(map);
  }, []);

  useEffect(() => {
    let active = true;
    void refreshReciterCacheBadges(surahNumber);

    const handleCacheUpdate = () => {
      if (active) void refreshReciterCacheBadges(surahNumber);
    };
    window.addEventListener(AUDIO_CACHE_EVENT, handleCacheUpdate);
    return () => {
      active = false;
      window.removeEventListener(AUDIO_CACHE_EVENT, handleCacheUpdate);
    };
  }, [surahNumber, refreshReciterCacheBadges]);

  // Swap audio src to local Blob URL when cached (100% offline playback)
  useEffect(() => {
    let active = true;
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
      downloadAbortRef.current = null;
      setDownloadingAudio(false);
      setDownloadProgress(null);
    }

    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setIsAudioPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setLoopStart(null);
    setLoopEnd(null);
    setAudioError(null);
    setAudioNotice(null);

    void getCachedAudioBlobUrl(audioUrl).then((blobUrl) => {
      if (!active) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        return;
      }
      revokeActiveBlobUrl();
      if (blobUrl) {
        activeBlobUrlRef.current = blobUrl;
        setPlayableAudioSrc(blobUrl);
        setIsCurrentAudioCached(true);
      } else {
        setPlayableAudioSrc(audioUrl);
        setIsCurrentAudioCached(false);
      }
    });

    return () => {
      active = false;
    };
  }, [audioUrl, revokeActiveBlobUrl]);

  // Keep native playbackRate synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, playableAudioSrc]);

  useEffect(() => {
    return () => {
      downloadAbortRef.current?.abort();
      revokeActiveBlobUrl();
    };
  }, [revokeActiveBlobUrl]);

  const toggleAudioPlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError(null);
    if (isAudioPlaying) {
      el.pause();
      setIsAudioPlaying(false);
      return;
    }
    el.playbackRate = playbackRate;
    try {
      await el.play();
      setIsAudioPlaying(true);
    } catch {
      setAudioError(
        isCurrentAudioCached
          ? 'تعذر تشغيل الملف الصوتي المحفوظ محلياً.'
          : 'تعذر تشغيل التلاوة دون إنترنت. اضغط «حفظ السورة صوتياً» عند توفر الاتصال.',
      );
      setIsAudioPlaying(false);
    }
  }, [isAudioPlaying, isCurrentAudioCached, playbackRate]);

  // Spacebar shortcut for effortless play/pause during memorization
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      void toggleAudioPlay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleAudioPlay]);

  const stopAudio = () => {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    el.currentTime = 0;
    setCurrentTime(0);
    setIsAudioPlaying(false);
  };

  const handleSeek = (value: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(value)) return;
    el.currentTime = value;
    setCurrentTime(value);
  };

  const handleSegmentLoopAction = () => {
    setAudioError(null);
    const el = audioRef.current;
    const now = el ? el.currentTime : currentTime;

    if (loopStart === null) {
      setLoopStart(now);
      setLoopEnd(null);
      setAudioNotice(`تم تثبيت بداية المقطع عند ${formatClock(now)} — شغّل التلاوة ثم اضغط لتحديد النهاية.`);
      return;
    }

    if (loopEnd === null) {
      if (now <= loopStart + 0.5) {
        setAudioError('اجعل نقطة النهاية بعد البداية بنصف ثانية على الأقل.');
        return;
      }
      setLoopEnd(now);
      setAudioNotice(`تم تفعيل تكرار المقطع من ${formatClock(loopStart)} إلى ${formatClock(now)}.`);
      if (el) {
        el.currentTime = loopStart;
        setCurrentTime(loopStart);
      }
      return;
    }

    setLoopStart(null);
    setLoopEnd(null);
    setAudioNotice('تم إلغاء تكرار المقطع.');
  };

  const clearSegmentLoop = () => {
    setLoopStart(null);
    setLoopEnd(null);
  };

  const handleTimeUpdate = (time: number) => {
    const el = audioRef.current;
    if (el && loopStart !== null && loopEnd !== null && time >= loopEnd) {
      el.currentTime = loopStart;
      setCurrentTime(loopStart);
      return;
    }
    setCurrentTime(time);
  };

  const handleDownloadAudio = async () => {
    if (downloadingAudio || isCurrentAudioCached) return;
    setAudioError(null);
    setAudioNotice(null);
    setDownloadingAudio(true);
    setDownloadProgress({loaded: 0, total: null});

    const controller = new AbortController();
    downloadAbortRef.current = controller;

    const result = await downloadAudioForOffline(
      audioUrl,
      (loaded, total) => setDownloadProgress({loaded, total}),
      controller.signal,
    );

    if (downloadAbortRef.current === controller) {
      downloadAbortRef.current = null;
    }
    setDownloadingAudio(false);
    setDownloadProgress(null);

    if (result.ok) {
      const blobUrl = await getCachedAudioBlobUrl(audioUrl);
      if (blobUrl) {
        revokeActiveBlobUrl();
        activeBlobUrlRef.current = blobUrl;
        setPlayableAudioSrc(blobUrl);
      }
      setIsCurrentAudioCached(true);
      setAudioNotice(
        `تم حفظ سورة ${surahName} (${activeReciter.name}) دون إنترنت${result.sizeBytes ? ` · ${formatBytesMb(result.sizeBytes)}` : ''}.`,
      );
      void refreshReciterCacheBadges(surahNumber);
    } else if (result.error && result.error !== 'تم إلغاء التنزيل.') {
      setAudioError(result.error);
    }
  };

  const handleCancelDownload = () => {
    downloadAbortRef.current?.abort();
    downloadAbortRef.current = null;
    setDownloadingAudio(false);
    setDownloadProgress(null);
  };

  const handleRemoveCachedAudio = async () => {
    stopAudio();
    await removeCachedAudio(audioUrl);
    revokeActiveBlobUrl();
    setPlayableAudioSrc(audioUrl);
    setIsCurrentAudioCached(false);
    setAudioNotice('تم حذف النسخة الصوتية المحفوظة من جهازك.');
    void refreshReciterCacheBadges(surahNumber);
  };

  const isSegmentLoopActive = loopStart !== null && loopEnd !== null;
  const loopStartPct = duration > 0 && loopStart !== null ? Math.min(100, (loopStart / duration) * 100) : 0;
  const loopEndPct = duration > 0 && loopEnd !== null ? Math.min(100, (loopEnd / duration) * 100) : 0;

  return (
    <div className="mt-4 rounded-xl border border-[#C5A059]/35 bg-[#2A3325] p-3.5 sm:p-4">
      <audio
        ref={audioRef}
        src={playableAudioSrc || audioUrl}
        loop={repeatSurah && !isSegmentLoopActive}
        preload="none"
        onTimeUpdate={(e) => handleTimeUpdate(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = playbackRate;
          setDuration(e.currentTarget.duration || 0);
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          if (isSegmentLoopActive && audioRef.current && loopStart !== null) {
            audioRef.current.currentTime = loopStart;
            void audioRef.current.play().catch(() => setIsAudioPlaying(false));
            return;
          }
          setIsAudioPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsAudioPlaying(false);
          setAudioError(
            isCurrentAudioCached
              ? 'تعذر تشغيل الملف الصوتي المحفوظ محلياً.'
              : 'تعذر تشغيل التلاوة دون إنترنت. اضغط «حفظ السورة صوتياً» عند توفر الاتصال.',
          );
        }}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleAudioPlay()}
            title="اختصار: مفتاح المسافة (Space)"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C5A059] bg-[#C5A059] px-5 py-2 text-sm font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer whitespace-nowrap"
          >
            {isAudioPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>استمع للسورة</span>
              </>
            )}
          </button>

          {(isAudioPlaying || currentTime > 0) && (
            <button
              type="button"
              onClick={stopAudio}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#FAF8F5]/25 bg-[#3D4836] px-3 py-2 text-xs font-bold text-[#FAF8F5] hover:border-[#C5A059] cursor-pointer"
              aria-label="إيقاف التلاوة"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إيقاف</span>
            </button>
          )}

          {downloadingAudio ? (
            <button
              type="button"
              onClick={handleCancelDownload}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#E5989B]/60 bg-[#51212A] px-3.5 py-2 text-xs font-bold text-[#FFE3E8] hover:bg-[#642833] cursor-pointer whitespace-nowrap"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>إلغاء</span>
            </button>
          ) : isCurrentAudioCached ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#5CE08F]/40 bg-[#183824] px-3 py-1 text-xs font-bold text-[#8FF0B3] whitespace-nowrap">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>محفوظة دون إنترنت</span>
              </span>
              <button
                type="button"
                onClick={() => void handleRemoveCachedAudio()}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#FAF8F5]/20 bg-[#3D4836] px-2.5 py-1 text-xs font-bold text-[#EDE9E0] hover:border-[#E5989B]/70 hover:text-[#FFE3E8] cursor-pointer whitespace-nowrap"
                title="حذف النسخة الصوتية لتحرير مساحة الجهاز"
              >
                <Trash2 className="h-3.5 w-3.5 text-[#E5989B]" aria-hidden="true" />
                <span>حذف</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleDownloadAudio()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#5CE08F]/55 bg-[#183824] px-3.5 py-2 text-xs font-bold text-[#C6F4D6] hover:bg-[#1E472D] cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#5CE08F]" aria-hidden="true" />
              <span>حفظ السورة صوتياً</span>
            </button>
          )}
        </div>

        {/* Audio timeline scrubber with A–B highlight track */}
        <div className="flex flex-1 items-center gap-2.5 lg:max-w-md">
          <Headphones className="h-4 w-4 shrink-0 text-[#C5A059]" aria-hidden="true" />
          <span className="min-w-[40px] text-center text-[11px] font-bold text-[#F5DF9D] tabular-nums">
            {formatClock(currentTime)}
          </span>
          <div className="relative flex flex-1 items-center">
            {isSegmentLoopActive && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#5CE08F]/45"
                style={{
                  right: `${loopStartPct}%`,
                  width: `${Math.max(1, loopEndPct - loopStartPct)}%`,
                }}
              />
            )}
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              disabled={!duration}
              aria-label="تقديم أو تأخير التلاوة"
              className="relative z-10 h-1.5 w-full cursor-pointer accent-[#C5A059] disabled:opacity-45"
            />
          </div>
          <span className="min-w-[40px] text-center text-[11px] font-bold text-[#E5E0D5] tabular-nums">
            {formatClock(duration)}
          </span>
        </div>
      </div>

      {/* Hifz Memorization Controls: Playback Speed + Surah Loop + A–B Segment Loop */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF8F5]/12 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5DF9D]">
            <Gauge className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
            <span>السرعة:</span>
          </span>
          <div className="inline-flex overflow-hidden rounded-lg border border-[#FAF8F5]/18 bg-[#232B1F]">
            {PLAYBACK_RATES.map((rate) => {
              const active = playbackRate === rate;
              return (
                <button
                  key={`rate-${rate}`}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  aria-pressed={active}
                  className={`min-h-[32px] px-2.5 py-1 text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#C5A059] text-[#22291E]'
                      : 'text-[#E5E0D5] hover:bg-[#3D4836]'
                  }`}
                >
                  {rate}x
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={repeatSurah}
            onClick={() => setRepeatSurah((prev) => !prev)}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
              repeatSurah
                ? 'border-[#C5A059] bg-[#3D4836] text-[#F5DF9D]'
                : 'border-[#FAF8F5]/18 bg-[#232B1F] text-[#E5E0D5] hover:border-[#C5A059]/55'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{repeatSurah ? 'إعادة السورة: مفعّل' : 'إعادة السورة'}</span>
          </button>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={handleSegmentLoopAction}
              disabled={!duration && loopStart === null}
              title="ثبّت بداية المقطع ثم نهايته لتكرار آية أو جزء صعب"
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed tabular-nums ${
                isSegmentLoopActive
                  ? 'border-[#5CE08F]/60 bg-[#183824] text-[#C6F4D6]'
                  : loopStart !== null
                    ? 'border-[#E0B55E] bg-[#4A3B1B] text-[#FCEAB5]'
                    : 'border-[#FAF8F5]/18 bg-[#232B1F] text-[#E5E0D5] hover:border-[#C5A059]/55'
              }`}
            >
              <Repeat1 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isSegmentLoopActive && loopStart !== null && loopEnd !== null
                  ? `تكرار ${formatClock(loopStart)}–${formatClock(loopEnd)}`
                  : loopStart !== null
                    ? `نهاية B (بدأ ${formatClock(loopStart)})`
                    : 'تكرار مقطع (A–B)'}
              </span>
            </button>

            {(loopStart !== null || loopEnd !== null) && (
              <button
                type="button"
                onClick={clearSegmentLoop}
                aria-label="إلغاء تكرار المقطع"
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-lg border border-[#FAF8F5]/20 bg-[#3D4836] text-[#F5DF9D] hover:border-[#E5989B] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <span className="hidden text-[11px] font-semibold text-[#C5C8BE] sm:inline">
          اختصار: Space للتشغيل/الإيقاف · الأسهم للتنقل بين الصفحات
        </span>
      </div>

      {/* 4 Moroccan Warsh Reciters Selector */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#FAF8F5]/12 pt-3">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5DF9D]">
          <Volume2 className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
          <span>القارئ (ورش):</span>
        </span>
        {MOROCCAN_WARSH_RECITERS.map((reciter) => {
          const isActive = reciter.id === activeReciter.id;
          const isCached = Boolean(cachedReciterIds[reciter.id]);
          return (
            <button
              key={`mrp-rec-${reciter.id}`}
              type="button"
              onClick={() => onSelectReciterId(reciter.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-[#C5A059] bg-[#3D4836] text-[#F5DF9D]'
                  : 'border-[#FAF8F5]/15 bg-[#232B1F] text-[#E5E0D5] hover:border-[#C5A059]/55'
              }`}
            >
              <span>{reciter.name}</span>
              {isCached && (
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#5CE08F]"
                  aria-label="محفوظة دون إنترنت"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Live byte-level download progress */}
      {downloadingAudio && downloadProgress && (
        <div className="mt-3 rounded-lg border border-[#C5A059]/35 bg-[#1F271B] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#F5DF9D]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>جارٍ حفظ سورة {surahName} دون إنترنت...</span>
            </span>
            <span className="text-[#FAF8F5]">
              {downloadProgress.total
                ? `${Math.min(100, Math.round((downloadProgress.loaded / downloadProgress.total) * 100))}% · ${formatBytesMb(downloadProgress.loaded)} / ${formatBytesMb(downloadProgress.total)}`
                : formatBytesMb(downloadProgress.loaded)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#151A12]">
            <div
              className="h-full rounded-full bg-[#5CE08F] transition-all duration-150"
              style={{
                width: downloadProgress.total
                  ? `${Math.min(100, Math.round((downloadProgress.loaded / downloadProgress.total) * 100))}%`
                  : '40%',
              }}
            />
          </div>
        </div>
      )}

      {audioNotice && (
        <p className="mt-2.5 flex items-center gap-2 rounded-lg border border-[#5CE08F]/40 bg-[#183824] px-3 py-1.5 text-xs font-bold text-[#C6F4D6]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5CE08F]" aria-hidden="true" />
          <span>{audioNotice}</span>
        </p>
      )}

      {audioError && (
        <p className="mt-2.5 rounded-lg border border-[#E5989B]/40 bg-[#51212A] px-3 py-1.5 text-xs font-bold text-[#FFE3E8]">
          {audioError}
        </p>
      )}

      {/* Grade-Level Batch Offline Audio Pack & Real Storage Meter */}
      <GradeAudioPackBar
        reciterName={activeReciter.name}
        serverBaseUrl={activeReciter.serverBaseUrl}
        scopeLabel={scopeLabel}
        scopeSurahs={scopeSurahs}
      />
    </div>
  );
});
