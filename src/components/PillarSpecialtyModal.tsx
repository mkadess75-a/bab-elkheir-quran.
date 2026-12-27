import {
  ArrowLeft,
  HeartHandshake,
  Palette,
  Repeat,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  type CurriculumBookId,
  PRESCRIBED_SURAH_ENTRIES,
  type WorkspaceTab,
} from '../data/platformData';
import {
  advanceSpacedReviewEntry,
  getTodayIsoLocal,
  loadExamProgressSync,
  loadSpacedReviewSync,
  saveExamProgress,
  saveSpacedReview,
  type SpacedReviewScheduleMap,
  type SurahExamStatus,
} from '../services/offlineStore';
import {InteractiveValuesStories} from './InteractiveValuesStories';
import {RepetitionPlannerWidget} from './RepetitionPlannerWidget';
import {TajweedOfficialLab} from './TajweedOfficialLab';

export type SpecialtyPreviewId = 'planner' | 'tajweed' | 'values';

interface PillarSpecialtyModalProps {
  specialty: SpecialtyPreviewId | null;
  onClose: () => void;
  onEnterWorkspaceTab: (tab: WorkspaceTab) => void;
}

const SPECIALTY_HEADER_META: Record<
  SpecialtyPreviewId,
  {
    index: string;
    badge: string;
    title: string;
    subtitle: string;
    accentHex: string;
    ctaLabel: string;
    icon: typeof Repeat;
  }
> = {
  planner: {
    index: '01',
    badge: 'المنهجية والتكرار والمراجعة',
    title: 'أدوات التكرار وجدول المراجعة المتباعدة',
    subtitle: 'اضبط مؤقت جلستك اليومية، تتبّع عدد الترديدات، ونفّذ مراحل التثبيت الأربع دون نسيان.',
    accentHex: '#1F8A4C',
    ctaLabel: 'فتح مخطط المراجعة والتقدم',
    icon: Repeat,
  },
  tajweed: {
    index: '03',
    badge: 'ورش عن نافع فقط',
    title: 'مختبر النطق الصحيح والتجويد الملوّن',
    subtitle: 'الألوان الـ 8، الأصول الـ 10 لورش، أحكام الراء لجميع السور، وبوابة EasyQuran.',
    accentHex: '#9F1A58',
    ctaLabel: 'فتح مختبر التجويد الكامل داخل اللوحة',
    icon: Palette,
  },
  values: {
    index: '04',
    badge: 'السيرة والقيم والتربية',
    title: 'القيم الأخلاقية والقصص الإسلامية',
    subtitle: '8 رحلات قصصية تفاعلية مربوطة بالآيات والتفسير الميسّر ومفكرة العهود الأسبوعية.',
    accentHex: '#1D5B79',
    ctaLabel: 'فتح قصص القيم داخل لوحة المتعلم',
    icon: HeartHandshake,
  },
};

export function PillarSpecialtyModal({
  specialty,
  onClose,
  onEnterWorkspaceTab,
}: PillarSpecialtyModalProps) {
  const [spacedReviewMap, setSpacedReviewMap] = useState<SpacedReviewScheduleMap>(() =>
    loadSpacedReviewSync(),
  );

  // Refresh schedule from offline storage whenever the planner preview opens
  useEffect(() => {
    if (specialty === 'planner') {
      setSpacedReviewMap(loadSpacedReviewSync());
    }
  }, [specialty]);

  const surahNameByNo = useMemo(() => {
    const map: Record<number, string> = {};
    for (const entry of PRESCRIBED_SURAH_ENTRIES) {
      map[entry.n] = entry.name;
    }
    return map;
  }, []);

  const handleMarkReviewed = useCallback(
    (surahNo: number) => {
      const key = String(surahNo);
      const nextEntry = advanceSpacedReviewEntry(spacedReviewMap[key], surahNo);
      const updatedSchedule = {...spacedReviewMap, [key]: nextEntry};
      setSpacedReviewMap(updatedSchedule);
      void saveSpacedReview(updatedSchedule);

      const fullMap = loadExamProgressSync();
      const warshMap = {...(fullMap.warsh114 ?? {})};
      const current = warshMap[key] ?? 'not_started';
      const targetStatus: SurahExamStatus =
        nextEntry.stage >= 4 ? 'passed' : current === 'not_started' ? 'in_progress' : current;
      if (targetStatus !== current) {
        warshMap[key] = targetStatus;
        void saveExamProgress({...fullMap, warsh114: warshMap});
      }
    },
    [spacedReviewMap],
  );

  const handleRemoveScheduled = useCallback((surahNo: number) => {
    const key = String(surahNo);
    setSpacedReviewMap((prev) => {
      if (!(key in prev)) return prev;
      const updated = {...prev};
      delete updated[key];
      void saveSpacedReview(updated);
      return updated;
    });
  }, []);

  const handleSeedGrade = useCallback((grade: CurriculumBookId) => {
    const today = getTodayIsoLocal();
    setSpacedReviewMap((prev) => {
      const updated: SpacedReviewScheduleMap = {...prev};
      let changed = false;
      for (const entry of PRESCRIBED_SURAH_ENTRIES) {
        if (entry.grade !== grade) continue;
        const key = String(entry.n);
        if (updated[key]) continue;
        updated[key] = {
          surahNumber: entry.n,
          stage: 0,
          lastReviewedDate: today,
          nextDueDate: today,
          reviewCount: 0,
        };
        changed = true;
      }
      if (!changed) return prev;
      void saveSpacedReview(updated);
      return updated;
    });
  }, []);

  useEffect(() => {
    if (!specialty) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [specialty, onClose]);

  if (!specialty) return null;

  const meta = SPECIALTY_HEADER_META[specialty];
  const HeaderIcon = meta.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="specialty-preview-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#22291E]/70 p-3 backdrop-blur-xs sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      dir="rtl"
    >
      <div className="my-auto w-full max-w-[1680px] overflow-hidden rounded-2xl border border-[#C5A059]/50 bg-[#FAF8F5] text-[#141A10] shadow-2xl">
        {/* Specialty-Coded Top Header */}
        <div
          className="flex items-start justify-between gap-4 px-5 py-4 text-[#FAF8F5] sm:px-7"
          style={{backgroundColor: meta.accentHex}}
        >
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFFFFF]/15">
              <HeaderIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#F5EFE0] tabular-nums">
                الركن {meta.index} · {meta.badge}
              </p>
              <h2 id="specialty-preview-title" className="mt-0.5 font-display text-xl font-bold sm:text-2xl">
                {meta.title}
              </h2>
              <p className="mt-1 text-sm text-[#FAF8F5]/90">{meta.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF]/15 text-[#FAF8F5] transition-colors hover:bg-[#FFFFFF]/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dedicated Specialty Body */}
        <div className="max-h-[72vh] overflow-y-auto p-5 sm:p-7">
          {specialty === 'planner' && (
            <RepetitionPlannerWidget
              scheduleMap={spacedReviewMap}
              surahNameByNo={surahNameByNo}
              onMarkReviewed={handleMarkReviewed}
              onRemoveScheduled={handleRemoveScheduled}
              onSeedGrade={handleSeedGrade}
              onOpenSurah={() => {
                onClose();
                onEnterWorkspaceTab('curriculums');
              }}
            />
          )}

          {specialty === 'tajweed' && (
            <TajweedOfficialLab
              onJumpToCurriculumsTab={() => {
                onClose();
                document
                  .getElementById('mushaf-curriculums')
                  ?.scrollIntoView({behavior: 'smooth', block: 'start'});
              }}
            />
          )}

          {specialty === 'values' && (
            <InteractiveValuesStories
              onOpenSurah={() => {
                onClose();
                onEnterWorkspaceTab('curriculums');
              }}
            />
          )}
        </div>

        {/* Sticky Specialty Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C5A059]/30 bg-[#FFFFFF] px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-[#3D4836]/25 px-4 py-2 text-sm font-bold text-[#3D4836] hover:bg-[#FAF8F5] cursor-pointer"
          >
            إغلاق المعاينة
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterWorkspaceTab(specialty);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 py-2 text-sm font-bold text-[#FAF8F5] cursor-pointer transition-opacity hover:opacity-90"
            style={{backgroundColor: meta.accentHex}}
          >
            <span>{meta.ctaLabel}</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
