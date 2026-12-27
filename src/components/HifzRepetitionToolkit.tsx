import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  EyeOff,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {type HifzPartRepetitionEntry} from '../services/offlineStore';

interface HifzRepetitionToolkitProps {
  surahName: string;
  activePart: number;
  divisionCount: number;
  isPartMastered: boolean;
  entry: HifzPartRepetitionEntry;
  curtainEnabled: boolean;
  onUpdateEntry: (updater: (prev: HifzPartRepetitionEntry) => HifzPartRepetitionEntry) => void;
  onTogglePartMastered: (partIndex: number) => void;
  onToggleCurtain: () => void;
  onJumpToAudioPlayer?: () => void;
}

const TARGET_PRESETS = [3, 5, 7, 10, 15, 20, 40] as const;

const TIMER_MODES = [
  {id: 'stopwatch', label: 'مفتوح', seconds: 0},
  {id: '5m', label: '5 د', seconds: 5 * 60},
  {id: '10m', label: '10 د', seconds: 10 * 60},
  {id: '15m', label: '15 د', seconds: 15 * 60},
  {id: '20m', label: '20 د', seconds: 20 * 60},
] as const;

const HIFZ_STEPS = [
  {
    id: 'listen',
    label: '1. الاستماع المتأني للقارئ المغربي (ورش عن نافع) مع النظر في الصفحة المصوّرة',
  },
  {
    id: 'colors',
    label: '2. تتبّع ألوان المدود والغنن والتفخيم في الجزء قبل التسميع',
  },
  {
    id: 'blind',
    label: '3. التكرار الغيبي المتواصل مع تشغيل ستار التسميع حتى اكتمال الهدف',
  },
  {
    id: 'link',
    label: '4. وصل نهاية الجزء ببداية الجزء التالي لتثبيت الحفظ بلا تردّد',
  },
] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function HifzRepetitionToolkit({
  surahName,
  activePart,
  divisionCount,
  isPartMastered,
  entry,
  curtainEnabled,
  onUpdateEntry,
  onTogglePartMastered,
  onToggleCurtain,
  onJumpToAudioPlayer,
}: HifzRepetitionToolkitProps) {
  const [expanded, setExpanded] = useState(true);
  const [timerModeId, setTimerModeId] = useState<(typeof TIMER_MODES)[number]['id']>('10m');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const selectedTimerMode = useMemo(
    () => TIMER_MODES.find((m) => m.id === timerModeId) ?? TIMER_MODES[2],
    [timerModeId],
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (selectedTimerMode.seconds > 0 && next >= selectedTimerMode.seconds) {
          setTimerRunning(false);
          return selectedTimerMode.seconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [selectedTimerMode.seconds, timerRunning]);

  const progressPct =
    entry.target > 0 ? Math.min(100, Math.round((entry.count / entry.target) * 100)) : 0;
  const targetReached = entry.count >= entry.target && entry.target > 0;

  const displayClockSeconds =
    selectedTimerMode.seconds > 0
      ? Math.max(0, selectedTimerMode.seconds - elapsedSeconds)
      : elapsedSeconds;

  const timerDone = selectedTimerMode.seconds > 0 && elapsedSeconds >= selectedTimerMode.seconds;

  const handleIncrement = () => {
    onUpdateEntry((prev) => ({
      ...prev,
      count: prev.count + 1,
      totalCompletedReps: prev.totalCompletedReps + 1,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDecrement = () => {
    onUpdateEntry((prev) => ({
      ...prev,
      count: Math.max(0, prev.count - 1),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleResetCount = () => {
    onUpdateEntry((prev) => ({
      ...prev,
      count: 0,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSetTarget = (target: number) => {
    onUpdateEntry((prev) => ({
      ...prev,
      target,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleToggleStep = (stepId: string) => {
    onUpdateEntry((prev) => {
      const exists = prev.completedSteps.includes(stepId);
      const completedSteps = exists
        ? prev.completedSteps.filter((id) => id !== stepId)
        : [...prev.completedSteps, stepId];
      return {
        ...prev,
        completedSteps,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleChangeTimerMode = (modeId: (typeof TIMER_MODES)[number]['id']) => {
    setTimerModeId(modeId);
    setElapsedSeconds(0);
    setTimerRunning(false);
  };

  return (
    <div className="border-b border-[#C5A059]/30 bg-[#FAF6EC]">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#3D4836]">
            <Repeat className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
            <span>أدوات التكرار للتحفيظ — الجزء {activePart} من {divisionCount}</span>
          </span>
          <span
            className={`rounded-md px-2.5 py-0.5 text-xs font-bold tabular-nums ${
              targetReached
                ? 'bg-[#1F8A4C] text-[#FFFFFF]'
                : 'bg-[#3D4836] text-[#F5DF9D]'
            }`}
          >
            {entry.count} / {entry.target} تكرار ({progressPct}%)
          </span>
          {entry.totalCompletedReps > 0 && (
            <span className="text-xs font-semibold text-[#645C4B] tabular-nums">
              الإجمالي التراكمي: {entry.totalCompletedReps} مرة
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleIncrement}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#C5A059] bg-[#C5A059] px-3 py-1 text-xs font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer tabular-nums"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تكرار +1</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#3D4836]/25 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
          >
            <span>{expanded ? 'إخفاء الأدوات' : 'فتح أدوات التكرار'}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 gap-4 border-t border-[#C5A059]/25 px-5 py-4 lg:grid-cols-12">
          {/* Column 1: Smart Repetition Counter + Target Presets */}
          <div className="rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#8A6826]">
                عداد تكرار {surahName} (محفوظ دون إنترنت)
              </p>
              <button
                type="button"
                onClick={handleResetCount}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#4B5544] hover:text-[#3D4836] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تصفير العداد</span>
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={handleIncrement}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#C5A059] bg-[#3D4836] px-4 py-2 text-base font-bold text-[#FAF8F5] transition-colors hover:bg-[#2E3729] cursor-pointer tabular-nums"
              >
                <Plus className="h-5 w-5 text-[#C5A059]" aria-hidden="true" />
                <span>تسجيل تكرار (+1)</span>
              </button>
              <button
                type="button"
                onClick={handleDecrement}
                disabled={entry.count === 0}
                aria-label="إنقاص تكرار واحد"
                className="inline-flex min-h-[48px] w-12 items-center justify-center rounded-xl border border-[#3D4836]/25 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059] cursor-pointer disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECE7DA]">
                <div
                  className={`h-full transition-all duration-200 ${
                    targetReached ? 'bg-[#1F8A4C]' : 'bg-[#C5A059]'
                  }`}
                  style={{width: `${progressPct}%`}}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tabular-nums">
                <span className={targetReached ? 'text-[#146C38]' : 'text-[#3D4836]'}>
                  {targetReached
                    ? `اكتمل الهدف (${entry.count}/${entry.target})! جاهز لاعتماد الحفظ`
                    : `المتبقي لبلوغ الهدف: ${Math.max(0, entry.target - entry.count)} تكرار`}
                </span>
                {targetReached && !isPartMastered && (
                  <button
                    type="button"
                    onClick={() => onTogglePartMastered(activePart)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1F8A4C] px-2.5 py-1 text-xs font-bold text-[#FFFFFF] hover:bg-[#186F3D] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>اعتماد حفظ الجزء {activePart}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Target Repetition Presets */}
            <div className="mt-3 border-t border-[#3D4836]/10 pt-3">
              <span className="block text-xs font-bold text-[#4B5544]">عدد التكرار المستهدف:</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TARGET_PRESETS.map((preset) => {
                  const isSelected = entry.target === preset;
                  return (
                    <button
                      key={`rep-target-${preset}`}
                      type="button"
                      onClick={() => handleSetTarget(preset)}
                      className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                        isSelected
                          ? 'border-[#3D4836] bg-[#3D4836] text-[#F5DF9D]'
                          : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059]'
                      }`}
                    >
                      {preset} مرات
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Practice Session Timer & Quick Actions */}
          <div className="flex flex-col justify-between rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-4 lg:col-span-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A6826]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مؤقت جلسة التحفيظ</span>
                </span>
                {timerDone && (
                  <span className="text-xs font-bold text-[#146C38]">انتهى الوقت!</span>
                )}
              </div>

              <div className="mt-2.5 rounded-lg border border-[#3D4836]/15 bg-[#3D4836] py-3 text-center">
                <span className="font-mono text-2xl font-bold tracking-wider text-[#F5DF9D] tabular-nums">
                  {formatClock(displayClockSeconds)}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1">
                {TIMER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChangeTimerMode(m.id)}
                    className={`flex-1 min-w-[44px] rounded-md border px-2 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                      timerModeId === m.id
                        ? 'border-[#C5A059] bg-[#FAF4E4] text-[#3D4836]'
                        : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#4B5544] hover:border-[#C5A059]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (timerDone) setElapsedSeconds(0);
                  setTimerRunning((prev) => !prev);
                }}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#C5A059] px-3 py-1.5 text-xs font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer"
              >
                {timerRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{elapsedSeconds > 0 && !timerDone ? 'متابعة' : 'بدء الجلسة'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="إعادة ضبط المؤقت"
                className="inline-flex min-h-[38px] w-10 items-center justify-center rounded-lg border border-[#3D4836]/25 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Column 3: 4-Step Repetition Method Checklist */}
          <div className="flex flex-col justify-between rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-4 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#8A6826]">
                  خطوات التثبيت بالتكرار ({entry.completedSteps.length}/{HIFZ_STEPS.length})
                </span>
                <button
                  type="button"
                  onClick={onToggleCurtain}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3D4836] hover:text-[#8A6826] cursor-pointer"
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{curtainEnabled ? 'إزالة الستار' : 'ستار التسميع'}</span>
                </button>
              </div>

              <ul className="mt-2.5 space-y-2">
                {HIFZ_STEPS.map((step) => {
                  const checked = entry.completedSteps.includes(step.id);
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => handleToggleStep(step.id)}
                        className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-right text-xs font-semibold leading-snug transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#1F8A4C]/50 bg-[#EFFAF3] text-[#14532D]'
                            : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#C5A059]'
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            checked ? 'text-[#1F8A4C]' : 'text-[#9BA296]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={checked ? 'line-through opacity-85' : ''}>{step.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {onJumpToAudioPlayer && (
              <button
                type="button"
                onClick={onJumpToAudioPlayer}
                className="mt-3 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FAF8F5] px-3 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
              >
                <Repeat className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
                <span>الانتقال لتكرار التلاوة الصوتية (ورش)</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
