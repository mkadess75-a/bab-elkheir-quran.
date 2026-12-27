import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {memo, useMemo} from 'react';
import {
  type CurriculumBookId,
  getPrescribedSurahEntry,
  PRESCRIBED_SURAH_ENTRIES,
} from '../data/platformData';
import {
  diffDaysFromTodayLocal,
  type SpacedReviewEntry,
  type SpacedReviewScheduleMap,
} from '../services/offlineStore';

interface SpacedReviewBoardProps {
  scheduleMap: SpacedReviewScheduleMap;
  surahNameByNo: Record<number, string>;
  onMarkReviewed: (surahNo: number) => void;
  onRemoveScheduled: (surahNo: number) => void;
  onSeedGrade: (grade: CurriculumBookId) => void;
  onOpenSurah: (surahNo: number) => void;
}

const STAGE_LABELS: Record<SpacedReviewEntry['stage'], string> = {
  0: 'بداية الحفظ (اليوم)',
  1: 'المرحلة 1 (يوم واحد)',
  2: 'المرحلة 2 (3 أيام)',
  3: 'المرحلة 3 (7 أيام)',
  4: 'راسخة (دورة 14 يوماً)',
};

function formatRelativeDue(nextDueDate: string): string {
  const diff = diffDaysFromTodayLocal(nextDueDate);
  if (diff < 0) {
    const days = Math.abs(diff);
    return days === 1 ? 'متأخرة بيوم واحد' : `متأخرة بـ ${days} أيام`;
  }
  if (diff === 0) return 'مستحقة اليوم';
  if (diff === 1) return 'غداً';
  if (diff === 2) return 'بعد يومين';
  return `بعد ${diff} أيام`;
}

export const SpacedReviewBoard = memo(function SpacedReviewBoard({
  scheduleMap,
  surahNameByNo,
  onMarkReviewed,
  onRemoveScheduled,
  onSeedGrade,
  onOpenSurah,
}: SpacedReviewBoardProps) {
  const {dueToday, upcoming, mastered} = useMemo(() => {
    const entries = Object.values(scheduleMap).sort((a, b) =>
      a.nextDueDate.localeCompare(b.nextDueDate),
    );
    const due: SpacedReviewEntry[] = [];
    const next: SpacedReviewEntry[] = [];
    const done: SpacedReviewEntry[] = [];

    for (const entry of entries) {
      const diff = diffDaysFromTodayLocal(entry.nextDueDate);
      if (entry.stage >= 4 && diff > 0) {
        done.push(entry);
      } else if (diff <= 0) {
        due.push(entry);
      } else {
        next.push(entry);
      }
    }
    return {dueToday: due, upcoming: next, mastered: done};
  }, [scheduleMap]);

  const totalCount = dueToday.length + upcoming.length + mastered.length;

  const getSurahTitle = (n: number) => {
    const p = getPrescribedSurahEntry(n);
    if (p) return p.name;
    return surahNameByNo[n]?.trim() || `سورة ${n}`;
  };

  const renderEntryCard = (entry: SpacedReviewEntry, tone: 'due' | 'upcoming' | 'mastered') => {
    const presc = getPrescribedSurahEntry(entry.surahNumber);
    const toneClass =
      tone === 'due'
        ? 'border-[#C5A059] bg-[#FBF6E9]'
        : tone === 'mastered'
          ? 'border-[#1F8A4C]/45 bg-[#EBF6EF]'
          : 'border-[#3D4836]/15 bg-[#FAF8F5]';

    return (
      <div
        key={`sr-${entry.surahNumber}`}
        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${toneClass}`}
      >
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-[#141A10]">
                سورة {getSurahTitle(entry.surahNumber)}
              </p>
              <p className="text-[11px] font-bold text-[#6E4D12]">
                {presc ? presc.gradeLabel : 'المصحف الشريف'} · {STAGE_LABELS[entry.stage]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemoveScheduled(entry.surahNumber)}
              aria-label={`إزالة سورة ${getSurahTitle(entry.surahNumber)} من جدول المراجعة`}
              className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-lg border border-[#3D4836]/15 bg-[#FFFFFF] text-[#6B7364] hover:border-[#E5989B] hover:text-[#9F1A3F] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#3E4739] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#8A6826]" aria-hidden="true" />
              <span>{formatRelativeDue(entry.nextDueDate)}</span>
            </span>
            <span>الموعد: {entry.nextDueDate}</span>
            <span>مرات المراجعة: {entry.reviewCount}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#3D4836]/10 pt-2.5">
          <button
            type="button"
            onClick={() => onMarkReviewed(entry.surahNumber)}
            className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tone === 'due'
                ? 'bg-[#19733F] text-[#FAF8F5] hover:bg-[#145C32]'
                : 'border border-[#1F8A4C]/35 bg-[#FFFFFF] text-[#145831] hover:bg-[#E8F5EE]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{entry.stage >= 4 ? 'مراجعة تثبيت (+14 ي)' : 'تمت المراجعة الآن'}</span>
          </button>

          {presc && (
            <button
              type="button"
              onClick={() => onOpenSurah(entry.surahNumber)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#C5A059]/55 bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold text-[#6E4D12] hover:bg-[#FDF6E3] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>افتح</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[#C5A059]/35 bg-[#FFFFFF] p-5 shadow-xs sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#3D4836]/12 pb-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#22291E] sm:text-xl">
            <CalendarClock className="h-5 w-5 text-[#1F8A4C]" aria-hidden="true" />
            <span>جدول المراجعة المتباعدة المؤرّخ (1 · 3 · 7 · 14 يوماً)</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#4B5544]">
            يُجدول كل مراجعة تلقائياً باليوم التالي ثم بعد 3 ثم 7 ثم 14 يوماً لضمان الثبات التام دون نسيان.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
          <span className="rounded-lg border border-[#C5A059]/55 bg-[#FBF6E9] px-2.5 py-1 text-[#6E4D12]">
            مستحقة اليوم: {dueToday.length}
          </span>
          <span className="rounded-lg border border-[#3D4836]/15 bg-[#FAF8F5] px-2.5 py-1 text-[#3D4836]">
            قادمة: {upcoming.length}
          </span>
          <span className="rounded-lg border border-[#1F8A4C]/35 bg-[#EBF6EF] px-2.5 py-1 text-[#145831]">
            راسخة: {mastered.length}
          </span>
        </div>
      </div>

      {/* Quick grade seeding buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-[#3D4836]">إضافة سريعة حسب المستوى:</span>
        {(
          [
            {id: 'grade4', label: 'الرابع ابتدائي (8)'},
            {id: 'grade5', label: 'الخامس ابتدائي (11)'},
            {id: 'grade6', label: 'السادس ابتدائي (4)'},
          ] as const
        ).map((g) => {
          const allScheduled = PRESCRIBED_SURAH_ENTRIES.filter((s) => s.grade === g.id).every(
            (s) => Boolean(scheduleMap[String(s.n)]),
          );
          return (
            <button
              key={`seed-${g.id}`}
              type="button"
              disabled={allScheduled}
              onClick={() => onSeedGrade(g.id)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#1F8A4C]/35 bg-[#F2F9F5] px-2.5 py-1 text-xs font-bold text-[#145831] hover:bg-[#E1F2E8] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{allScheduled ? `تمت إضافة ${g.label}` : g.label}</span>
            </button>
          );
        })}
      </div>

      {totalCount === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C5A059]/50 bg-[#FAF8F5] p-8 text-center">
          <Sparkles className="h-7 w-7 text-[#C5A059]" aria-hidden="true" />
          <p className="mt-2 font-display text-base font-bold text-[#22291E]">
            جدول المراجعة المتباعدة جاهز للبدء
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#4B5544]">
            اختر مستوى دراسياً من الأزرار أعلاه أو أضف أي سورة من السجل بالأسفل ليبدأ التطبيق بتذكيرك بمواعيد مراجعتها تلقائياً (اليوم 1 · 3 · 7 · 14).
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {dueToday.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#6E4D12] tabular-nums">
                مستحقة للمراجعة اليوم ({dueToday.length})
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {dueToday.map((e) => renderEntryCard(e, 'due'))}
              </div>
            </div>
          )}

          {upcoming.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#3D4836] tabular-nums">
                المراجعات القادمة ({upcoming.length})
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((e) => renderEntryCard(e, 'upcoming'))}
              </div>
            </div>
          )}

          {mastered.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#145831] tabular-nums">
                سور راسخة أتمّت دورة 14 يوماً ({mastered.length})
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {mastered.map((e) => renderEntryCard(e, 'mastered'))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
