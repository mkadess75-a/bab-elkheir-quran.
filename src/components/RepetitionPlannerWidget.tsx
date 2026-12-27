import {
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Flame,
  Minus,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  type CurriculumBookId,
  getPrescribedSurahEntry,
  PRESCRIBED_SURAH_ENTRIES,
} from '../data/platformData';
import {
  computeNextStreak,
  diffDaysFromTodayLocal,
  getTodayIsoLocal,
  loadPlannerStateSync,
  type PlannerRepetitionState,
  savePlannerState,
  type SpacedReviewScheduleMap,
} from '../services/offlineStore';
import {SpacedReviewBoard} from './SpacedReviewBoard';

const SESSION_MINUTES_OPTIONS = [5, 10, 15, 20] as const;
const REP_TARGET_OPTIONS = [3, 5, 7, 10, 15, 20] as const;

const SPACED_REVIEW_STAGES = [
  {
    step: '01',
    title: 'الاستماع النموذجي',
    reps: '3 مرات',
    detail: 'الإنصات لتلاوة القارئ المغربي برواية ورش مع تتبّع مخارج الحروف والمدود.',
  },
  {
    step: '02',
    title: 'الترديد البصري',
    reps: '5 مرات',
    detail: 'القراءة المتأنية مع إيقاف مؤقت للترديد ومراعاة الوقف والابتداء.',
  },
  {
    step: '03',
    title: 'التسميع الغيبي',
    reps: '3 مرات',
    detail: 'تلاوة المقطع من الذاكرة مع التحقق من ثبات الألفاظ وعدم التردد.',
  },
  {
    step: '04',
    title: 'المراجعة المتباعدة',
    reps: 'اليوم 1 · 3 · 7 · 14',
    detail: 'إعادة تثبيت المحفوظ في فترات متباعدة لترسيخه في الذاكرة طويلة المدى.',
  },
] as const;

/** Calm offline Web Audio API completion chime (no external audio assets needed) */
function playGentleChime(highTone = false): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(highTone ? 659.25 : 523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(highTone ? 880 : 659.25, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.48);
    window.setTimeout(() => void ctx.close().catch(() => {}), 600);
  } catch {
    // Ignore audio context blocks
  }
}

interface RepetitionPlannerWidgetProps {
  scheduleMap: SpacedReviewScheduleMap;
  surahNameByNo: Record<number, string>;
  onMarkReviewed: (surahNo: number) => void;
  onRemoveScheduled: (surahNo: number) => void;
  onSeedGrade: (grade: CurriculumBookId) => void;
  onOpenSurah: (surahNo: number) => void;
}

export function RepetitionPlannerWidget({
  scheduleMap,
  surahNameByNo,
  onMarkReviewed,
  onRemoveScheduled,
  onSeedGrade,
  onOpenSurah,
}: RepetitionPlannerWidgetProps) {
  const [state, setState] = useState<PlannerRepetitionState>(() => loadPlannerStateSync());
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const initial = loadPlannerStateSync();
    return initial.selectedMinutes * 60;
  });
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedMinutesRef = useRef(state.selectedMinutes);
  const soundEnabledRef = useRef(state.soundEnabled);
  selectedMinutesRef.current = state.selectedMinutes;
  soundEnabledRef.current = state.soundEnabled;

  const updateState = useCallback(
    (updater: (prev: PlannerRepetitionState) => PlannerRepetitionState) => {
      setState((prev) => {
        const next: PlannerRepetitionState = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        void savePlannerState(next);
        return next;
      });
    },
    [],
  );

  // Countdown timer with automatic session logging & streak update on completion
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (soundEnabledRef.current) playGentleChime(true);
          const minsLogged = selectedMinutesRef.current;
          updateState((curr) => ({
            ...curr,
            totalSessionsCompleted: curr.totalSessionsCompleted + 1,
            totalMinutesLogged: curr.totalMinutesLogged + minsLogged,
            streakDays: computeNextStreak(curr.lastSessionDate, curr.streakDays),
            lastSessionDate: getTodayIsoLocal(),
          }));
          setNotice(`أحسنت! تم تسجيل إتمام جلسة حفظ مدتها ${minsLogged} دقائق وحفظها في سجلك.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, updateState]);

  const handleSelectMinutes = (mins: number) => {
    setIsRunning(false);
    setSecondsLeft(mins * 60);
    updateState((curr) => ({...curr, selectedMinutes: mins}));
  };

  const handleAddRep = () => {
    const willHitTarget = state.repCount + 1 === state.repTarget;
    updateState((curr) => {
      const nextCount = Math.min(curr.repTarget, curr.repCount + 1);
      const incremented = nextCount > curr.repCount;
      return {
        ...curr,
        repCount: nextCount,
        totalRepsLogged: incremented ? curr.totalRepsLogged + 1 : curr.totalRepsLogged,
        streakDays: incremented ? computeNextStreak(curr.lastSessionDate, curr.streakDays) : curr.streakDays,
        lastSessionDate: incremented ? getTodayIsoLocal() : curr.lastSessionDate,
      };
    });
    if (willHitTarget) {
      if (state.soundEnabled) playGentleChime(false);
      setNotice(`مبارك! أتممت ${state.repTarget} ترديدات للسورة الحالية.`);
    }
  };

  const handleUndoRep = () => {
    updateState((curr) => {
      if (curr.repCount <= 0) return curr;
      return {
        ...curr,
        repCount: curr.repCount - 1,
        totalRepsLogged: Math.max(0, curr.totalRepsLogged - 1),
      };
    });
  };

  const toggleStage = (step: string) => {
    updateState((curr) => {
      const exists = curr.completedStages.includes(step);
      const completedStages = exists
        ? curr.completedStages.filter((item) => item !== step)
        : [...curr.completedStages, step];
      return {...curr, completedStages};
    });
  };

  const handleCompleteActiveSurahCycle = () => {
    onMarkReviewed(state.activeSurahNo);
    if (state.soundEnabled) playGentleChime(true);
    updateState((curr) => ({
      ...curr,
      repCount: 0,
      completedStages: [],
      streakDays: computeNextStreak(curr.lastSessionDate, curr.streakDays),
      lastSessionDate: getTodayIsoLocal(),
    }));
    const entry = getPrescribedSurahEntry(state.activeSurahNo);
    setNotice(
      `تم تسجيل مراجعة اليوم لسورة ${entry?.name ?? state.activeSurahNo} وجدولتها تلقائياً في المراجعة المتباعدة.`,
    );
  };

  const dueTodayCount = useMemo(() => {
    let count = 0;
    for (const entry of Object.values(scheduleMap)) {
      if (diffDaysFromTodayLocal(entry.nextDueDate) <= 0) count += 1;
    }
    return count;
  }, [scheduleMap]);

  const activeEntry =
    getPrescribedSurahEntry(state.activeSurahNo) ?? PRESCRIBED_SURAH_ENTRIES[0];
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const repPercent = Math.min(100, Math.round((state.repCount / Math.max(1, state.repTarget)) * 100));
  const allFourDone = state.completedStages.length === SPACED_REVIEW_STAGES.length;

  return (
    <div className="space-y-6">
      {/* Live Persistent Stats Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-4 shadow-xs tabular-nums">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#8A6826]">
            <Flame className="h-4 w-4 text-[#C46414]" aria-hidden="true" />
            <span>أيام المواظبة</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#22291E]">
            {state.streakDays} {state.streakDays === 1 ? 'يوم' : 'أيام'}
          </p>
        </div>

        <div className="rounded-xl border border-[#1F8A4C]/30 bg-[#FFFFFF] p-4 shadow-xs tabular-nums">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#146C38]">
            <Trophy className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
            <span>جلسات مكتملة</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#22291E]">
            {state.totalSessionsCompleted}
            {state.totalMinutesLogged > 0 && (
              <span className="mr-1.5 text-xs font-bold text-[#4B5544]">
                ({state.totalMinutesLogged} د)
              </span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-[#1F8A4C]/30 bg-[#FFFFFF] p-4 shadow-xs tabular-nums">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#146C38]">
            <Repeat className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
            <span>إجمالي الترديدات</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#22291E]">
            {state.totalRepsLogged}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-xs tabular-nums ${
            dueTodayCount > 0
              ? 'border-[#C5A059] bg-[#FBF6E9]'
              : 'border-[#3D4836]/15 bg-[#FFFFFF]'
          }`}
        >
          <p className="text-xs font-bold text-[#6E4D12]">مستحقة للمراجعة اليوم</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#22291E]">
            {dueTodayCount} سورة
          </p>
        </div>
      </div>

      {/* Active Surah Focus Bar Linked Directly to Pillar 2 (EasyQuran 23 Prescribed Surahs) */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#C5A059]/40 bg-[#FAF6EC] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="active-hifz-surah-select"
            className="text-sm font-bold text-[#22291E] whitespace-nowrap"
          >
            السورة قيد الحفظ اليوم:
          </label>
          <select
            id="active-hifz-surah-select"
            value={activeEntry.n}
            onChange={(e) =>
              updateState((curr) => ({
                ...curr,
                activeSurahNo: Number(e.target.value),
              }))
            }
            className="min-h-[40px] rounded-lg border border-[#C5A059]/65 bg-[#FFFFFF] px-3 py-1.5 text-sm font-bold text-[#22291E] cursor-pointer"
          >
            {PRESCRIBED_SURAH_ENTRIES.map((s) => (
              <option key={`plan-opt-${s.n}`} value={s.n}>
                سورة {s.name} — {s.gradeLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenSurah(activeEntry.n)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#8A6826] bg-[#3D4836] px-4 py-1.5 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
            <span>افتح {activeEntry.name} في المصحف</span>
          </button>

          <button
            type="button"
            onClick={handleCompleteActiveSurahCycle}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#19733F] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#145C32] cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>
              {scheduleMap[String(activeEntry.n)]
                ? 'سجّل مراجعة اليوم للسورة'
                : 'جدوِلها للمراجعة المتباعدة'}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1F8A4C]/40 bg-[#EBF6EF] px-4 py-2.5 text-xs font-bold text-[#145831]"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F8A4C]" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] underline cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      {/* Live Persistent Timer + Interactive Repetition Counter */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Session Countdown Timer */}
        <div className="rounded-xl border border-[#1F8A4C]/30 bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#3D4836]/10 pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#22291E]">
              <Timer className="h-5 w-5 text-[#1F8A4C]" aria-hidden="true" />
              <span>مؤقت جلسة الحفظ اليومية</span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateState((curr) => ({...curr, soundEnabled: !curr.soundEnabled}))
                }
                aria-label={state.soundEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
                title={state.soundEnabled ? 'التنبيه الصوتي مفعّل' : 'التنبيه الصوتي مكتوم'}
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-lg border border-[#3D4836]/15 bg-[#FAF8F5] text-[#3D4836] hover:border-[#1F8A4C] cursor-pointer"
              >
                {state.soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#6B7364]" aria-hidden="true" />
                )}
              </button>
              <span className="rounded-md bg-[#E8F5EE] px-2.5 py-0.5 text-xs font-bold text-[#146C38] tabular-nums">
                {state.selectedMinutes} د
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {SESSION_MINUTES_OPTIONS.map((mins) => {
              const active = state.selectedMinutes === mins;
              return (
                <button
                  key={`timer-${mins}`}
                  type="button"
                  onClick={() => handleSelectMinutes(mins)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'border-[#1F8A4C] bg-[#1F8A4C] text-[#FAF8F5]'
                      : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#22291E] hover:border-[#1F8A4C]'
                  }`}
                >
                  {mins} دقائق
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-xl bg-[#F2F9F5] p-5 sm:flex-row">
            <span className="font-display text-4xl font-bold text-[#146C38] tabular-nums tracking-wider">
              {mm}:{ss}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  if (secondsLeft === 0) setSecondsLeft(state.selectedMinutes * 60);
                  setIsRunning((prev) => !prev);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#19733F] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:opacity-90 cursor-pointer"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{secondsLeft === 0 ? 'جلسة جديدة' : 'بدء الجلسة'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(state.selectedMinutes * 60);
                }}
                aria-label="إعادة ضبط المؤقت"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-[#1F8A4C]/30 bg-[#FFFFFF] text-[#146C38] hover:bg-[#E2F3EA] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Persistent Repetition Counter */}
        <div className="rounded-xl border border-[#1F8A4C]/30 bg-[#FFFFFF] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#3D4836]/10 pb-3">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#22291E]">
              <Repeat className="h-5 w-5 text-[#1F8A4C]" aria-hidden="true" />
              <span>عدّاد الترديد والتثبيت</span>
            </h3>
            <span className="rounded-md bg-[#E8F5EE] px-2.5 py-0.5 text-xs font-bold text-[#146C38] tabular-nums">
              {state.repCount} / {state.repTarget}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {REP_TARGET_OPTIONS.map((target) => {
              const active = state.repTarget === target;
              return (
                <button
                  key={`rep-target-${target}`}
                  type="button"
                  onClick={() =>
                    updateState((curr) => ({
                      ...curr,
                      repTarget: target,
                      repCount: Math.min(curr.repCount, target),
                    }))
                  }
                  className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                    active
                      ? 'border-[#1F8A4C] bg-[#1F8A4C] text-[#FAF8F5]'
                      : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#22291E] hover:border-[#1F8A4C]'
                  }`}
                >
                  {target} مرات
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl bg-[#F2F9F5] p-5">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#146C38] tabular-nums">
              <span>تقدم الترديد الحالي</span>
              <span>{repPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCECE2]">
              <div
                className="h-full rounded-full bg-[#1F8A4C] transition-all"
                style={{width: `${repPercent}%`}}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleAddRep}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#19733F] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:opacity-90 cursor-pointer tabular-nums"
              >
                <Repeat className="h-4 w-4" aria-hidden="true" />
                <span>
                  {state.repCount >= state.repTarget ? 'اكتمل التكرار المطلوب' : 'تسجيل ترديدة (+1)'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleUndoRep}
                disabled={state.repCount === 0}
                aria-label="تراجع ترديدة واحدة"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-[#1F8A4C]/30 bg-[#FFFFFF] text-[#146C38] hover:bg-[#E2F3EA] cursor-pointer disabled:opacity-35"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => updateState((curr) => ({...curr, repCount: 0}))}
                aria-label="تصفير عدّاد الترديد"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-[#1F8A4C]/30 bg-[#FFFFFF] text-[#146C38] hover:bg-[#E2F3EA] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Spaced Repetition Methodology (Persisted Offline) */}
      <div className="rounded-xl border border-[#1F8A4C]/25 bg-[#FFFFFF] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D4836]/10 pb-3">
          <h3 className="font-display text-lg font-bold text-[#22291E]">
            خطوات جلسة الحفظ الأربع لسورة {activeEntry.name} (محفوظة تلقائياً)
          </h3>
          <span className="text-xs font-bold text-[#1F8A4C] tabular-nums">
            {state.completedStages.length} / {SPACED_REVIEW_STAGES.length} مراحل
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SPACED_REVIEW_STAGES.map((stage) => {
            const done = state.completedStages.includes(stage.step);
            return (
              <button
                key={stage.step}
                type="button"
                onClick={() => toggleStage(stage.step)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                  done
                    ? 'border-[#1F8A4C] bg-[#E8F5EE]'
                    : 'border-[#3D4836]/15 bg-[#FAF8F5] hover:border-[#1F8A4C]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-[#1F8A4C] tabular-nums">
                      {stage.step}
                    </span>
                    <CheckCircle2
                      className={`h-5 w-5 ${done ? 'text-[#1F8A4C]' : 'text-[#B8C4BC]'}`}
                      aria-hidden="true"
                    />
                  </div>
                  <h4 className="mt-2 font-display text-base font-bold text-[#22291E]">
                    {stage.title}
                  </h4>
                  <p className="mt-1 text-xs font-bold text-[#8A6826] tabular-nums">{stage.reps}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#3E4739]">{stage.detail}</p>
                </div>
              </button>
            );
          })}
        </div>

        {allFourDone && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F8A4C]/40 bg-[#EBF6EF] px-4 py-3">
            <span className="text-sm font-bold text-[#145831]">
              ممتاز! أكملت جميع خطوات الحفظ الأربع لسورة {activeEntry.name}.
            </span>
            <button
              type="button"
              onClick={handleCompleteActiveSurahCycle}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#19733F] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#145C32] cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>سجّل مراجعة اليوم وابدأ سورة جديدة</span>
            </button>
          </div>
        )}
      </div>

      {/* Real Dated Spaced-Repetition Schedule Board (1 · 3 · 7 · 14 days) */}
      <SpacedReviewBoard
        scheduleMap={scheduleMap}
        surahNameByNo={surahNameByNo}
        onMarkReviewed={onMarkReviewed}
        onRemoveScheduled={onRemoveScheduled}
        onSeedGrade={onSeedGrade}
        onOpenSurah={onOpenSurah}
      />
    </div>
  );
}
