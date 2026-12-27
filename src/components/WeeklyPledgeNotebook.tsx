import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Printer,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {INTERACTIVE_VALUE_STORIES} from '../data/interactiveValuesStories';
import {
  loadCompletedWeeksCountSync,
  loadHabitChecksSync,
  saveCompletedWeeksCount,
  saveHabitChecks,
  type ValuesStoriesProgressMap,
  type WeeklyHabitChecksMap,
} from '../services/offlineStore';

interface WeeklyPledgeNotebookProps {
  progressMap: ValuesStoriesProgressMap;
  onJumpToStory: (storyId: string) => void;
}

const WEEK_DAYS = [
  {idx: 0, short: 'س', full: 'السبت'},
  {idx: 1, short: 'ح', full: 'الأحد'},
  {idx: 2, short: 'ن', full: 'الإثنين'},
  {idx: 3, short: 'ث', full: 'الثلاثاء'},
  {idx: 4, short: 'ر', full: 'الأربعاء'},
  {idx: 5, short: 'خ', full: 'الخميس'},
  {idx: 6, short: 'ج', full: 'الجمعة'},
] as const;

/** Map JavaScript Date.getDay() (0=Sun..6=Sat) to our Moroccan week index (0=Sat..6=Fri). */
function getTodayWeekIdx(): number {
  const jsDay = new Date().getDay();
  return (jsDay + 1) % 7;
}

export function WeeklyPledgeNotebook({
  progressMap,
  onJumpToStory,
}: WeeklyPledgeNotebookProps) {
  const [habitChecks, setHabitChecks] = useState<WeeklyHabitChecksMap>(() =>
    loadHabitChecksSync(),
  );
  const [completedWeeks, setCompletedWeeks] = useState<number>(() =>
    loadCompletedWeeksCountSync(),
  );
  const [confirmNewWeek, setConfirmNewWeek] = useState(false);

  const todayIdx = useMemo(() => getTodayWeekIdx(), []);
  const todayLabel = WEEK_DAYS[todayIdx].full;

  const activePledges = useMemo(() => {
    const items: Array<{
      pledgeId: string;
      label: string;
      storyId: string;
      storyTitle: string;
      surahName: string;
      accentHex: string;
    }> = [];

    for (const story of INTERACTIVE_VALUE_STORIES) {
      const checkedIds = progressMap[story.id]?.checkedPledges ?? [];
      for (const pledge of story.weeklyPledges) {
        if (checkedIds.includes(pledge.id)) {
          items.push({
            pledgeId: pledge.id,
            label: pledge.label,
            storyId: story.id,
            storyTitle: story.title,
            surahName: story.surahName,
            accentHex: story.accentHex,
          });
        }
      }
    }
    return items;
  }, [progressMap]);

  const totalPossibleChecks = activePledges.length * WEEK_DAYS.length;
  const totalCheckedDays = useMemo(() => {
    let count = 0;
    for (const p of activePledges) {
      for (const d of WEEK_DAYS) {
        if (habitChecks[`${p.pledgeId}:${d.idx}`]) count++;
      }
    }
    return count;
  }, [activePledges, habitChecks]);

  const completionPct =
    totalPossibleChecks > 0
      ? Math.round((totalCheckedDays / totalPossibleChecks) * 100)
      : 0;

  const toggleDay = (pledgeId: string, dayIdx: number) => {
    const key = `${pledgeId}:${dayIdx}`;
    setHabitChecks((prev) => {
      const next = {...prev, [key]: !prev[key]};
      void saveHabitChecks(next);
      return next;
    });
  };

  const handleMarkAllToday = () => {
    const allCheckedToday = activePledges.every(
      (p) => habitChecks[`${p.pledgeId}:${todayIdx}`],
    );
    setHabitChecks((prev) => {
      const next = {...prev};
      for (const p of activePledges) {
        next[`${p.pledgeId}:${todayIdx}`] = !allCheckedToday;
      }
      void saveHabitChecks(next);
      return next;
    });
  };

  const handleConfirmNewWeek = () => {
    if (completionPct >= 70) {
      const nextWeeks = completedWeeks + 1;
      setCompletedWeeks(nextWeeks);
      saveCompletedWeeksCount(nextWeeks);
    }
    setHabitChecks({});
    void saveHabitChecks({});
    setConfirmNewWeek(false);
  };

  if (activePledges.length === 0) {
    return (
      <div className="rounded-2xl border border-[#CFA246]/40 bg-[#FAF5E8] p-8 text-center space-y-3">
        <CalendarCheck
          className="mx-auto h-10 w-10 text-[#C5A059]"
          aria-hidden="true"
        />
        <h3 className="font-display text-xl font-bold text-[#22291E]">
          مفكرة العهود الأسبوعية فارغة حالياً
        </h3>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-[#4B5544]">
          افتح أي قصة من مكتبة القيم، وانتقل إلى المرحلة الرابعة لتختار عهداً سلوكياً واحداً أو أكثر، وستظهر لك هنا لمتابعة تطبيقها يوماً بيوم دون إنترنت.
        </p>
        <button
          type="button"
          onClick={() => onJumpToStory(INTERACTIVE_VALUE_STORIES[0].id)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C5A059] bg-[#3D4836] px-5 py-2 text-sm font-bold text-[#FAF8F5] hover:bg-[#2E3729] cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#F5DF9D]" aria-hidden="true" />
          <span>ابدأ بقصة {INTERACTIVE_VALUE_STORIES[0].surahName}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Weekly Progress Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#1F8A4C]/35 bg-[#F2F9F4] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#145831]">
            <CalendarCheck className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
            <span>متابعة يومية عملية · اليوم: {todayLabel} · حفظ تلقائي على جهازك</span>
            {completedWeeks > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/60 bg-[#FAF5E8] px-2 py-0.5 text-[11px] font-bold text-[#6E4D12] tabular-nums">
                <Trophy className="h-3 w-3 text-[#C5A059]" aria-hidden="true" />
                <span>الأسابيع المكتملة: {completedWeeks}</span>
              </span>
            )}
          </p>
          <h3 className="font-display text-xl font-bold text-[#143D23]">
            عهودك الأسبوعية المفعّلة ({activePledges.length})
          </h3>
          <p className="text-xs font-semibold text-[#2E5D3F] tabular-nums">
            أنجزت {totalCheckedDays} من {totalPossibleChecks} تطبيقاً يومياً هذا الأسبوع ({completionPct}%)
          </p>
        </div>

        <div className="flex flex-col gap-2.5 lg:items-end print:hidden">
          <div className="h-2.5 w-full min-w-[210px] overflow-hidden rounded-full bg-[#DCECE2]">
            <div
              className="h-full rounded-full bg-[#1F8A4C] transition-all duration-300"
              style={{width: `${completionPct}%`}}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllToday}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1F8A4C] px-3 py-1 text-xs font-bold text-white hover:bg-[#166E3A] cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تحديد الكل لليوم ({todayLabel})</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#3D4836]/25 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
              <span>طباعة المفكرة</span>
            </button>

            {totalCheckedDays > 0 &&
              (confirmNewWeek ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2410C]/40 bg-[#FFF7ED] px-2.5 py-1">
                  <span className="text-[11px] font-bold text-[#9A3412]">
                    {completionPct >= 70 ? 'توثيق الأسبوع وبدء جديد؟' : 'تصفير الأسبوع؟'}
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmNewWeek}
                    className="min-h-[26px] rounded-md bg-[#C2410C] px-2 text-[11px] font-bold text-white cursor-pointer"
                  >
                    نعم
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmNewWeek(false)}
                    className="min-h-[26px] rounded-md border border-[#3D4836]/20 bg-white px-2 text-[11px] font-bold text-[#3D4836] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmNewWeek(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1F8A4C]/35 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#145831] hover:bg-[#EBF4EE] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>بداية أسبوع جديد</span>
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Pledge Cards with 7-Day Interactive Tracker */}
      <div className="space-y-3">
        {activePledges.map((item) => {
          const checkedDaysCount = WEEK_DAYS.filter(
            (d) => habitChecks[`${item.pledgeId}:${d.idx}`],
          ).length;
          return (
            <div
              key={item.pledgeId}
              className="rounded-2xl border border-[#CFA246]/35 bg-[#FFFFFF] p-4 sm:p-5 space-y-3.5 break-inside-avoid"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onJumpToStory(item.storyId)}
                    className="text-xs font-bold text-[#8A6826] hover:underline cursor-pointer"
                  >
                    {item.surahName} · {item.storyTitle}
                  </button>
                  <p className="text-sm font-bold text-[#22291E] leading-relaxed">
                    {item.label}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums whitespace-nowrap ${
                    checkedDaysCount === 7
                      ? 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                      : 'border-[#C5A059]/45 bg-[#FAF5E8] text-[#6E4D12]'
                  }`}
                >
                  {checkedDaysCount === 7 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1F8A4C]" aria-hidden="true" />
                  )}
                  <span>{checkedDaysCount} / 7 أيام</span>
                </span>
              </div>

              {/* 7 Days Toggle Row */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {WEEK_DAYS.map((day) => {
                  const isDone = Boolean(habitChecks[`${item.pledgeId}:${day.idx}`]);
                  const isToday = day.idx === todayIdx;
                  return (
                    <button
                      key={`${item.pledgeId}-${day.idx}`}
                      type="button"
                      aria-pressed={isDone}
                      aria-label={`${day.full} — ${item.label}`}
                      title={isToday ? `${day.full} (اليوم)` : day.full}
                      onClick={() => toggleDay(item.pledgeId, day.idx)}
                      className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        isDone
                          ? 'border-[#1F8A4C] bg-[#1F8A4C] text-[#FFFFFF]'
                          : isToday
                            ? 'border-2 border-[#C5A059] bg-[#FBF6E9] text-[#6E4D12]'
                            : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059]'
                      }`}
                    >
                      <span>{day.short}</span>
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isToday ? 'bg-[#C5A059]' : 'bg-[#3D4836]/20'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
