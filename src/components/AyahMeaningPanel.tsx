import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import type {WarshSurahAyah} from '../utils/warshRaaAnalyzer';
import {
  KEY_VOCABULARY_GLOSSES,
  type WarshTafsirAyah,
} from '../utils/warshTafsirLoader';
import {AyahEndRosette, ColoredWarshText} from './ColoredWarshText';

interface AyahMeaningPanelProps {
  surahNumber: number;
  surahName: string;
  ayah: WarshSurahAyah;
  tafsir: WarshTafsirAyah | null;
  tafsirSource: string;
  isPrescribed: boolean;
  isLoading: boolean;
  isSaved: boolean;
  onToggleSave: () => void;
  onPrevAyah: () => void;
  onNextAyah: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onJumpToPrescribedSurah?: (surahNumber: number) => void;
}

const RECOMMENDED_QUICK_LINKS = [
  {n: 67, name: 'الملك'},
  {n: 68, name: 'القلم'},
  {n: 71, name: 'نوح'},
  {n: 83, name: 'المطففين'},
  {n: 87, name: 'الأعلى'},
  {n: 96, name: 'العلق'},
];

export function AyahMeaningPanel({
  surahNumber,
  surahName,
  ayah,
  tafsir,
  tafsirSource,
  isPrescribed,
  isLoading,
  isSaved,
  onToggleSave,
  onPrevAyah,
  onNextAyah,
  hasPrev,
  hasNext,
  onClose,
  onJumpToPrescribedSurah,
}: AyahMeaningPanelProps) {
  const glossKey = `${surahNumber}:${ayah.a}`;
  const glosses = KEY_VOCABULARY_GLOSSES[glossKey] ?? [];
  const cleanName = surahName.trim();

  return (
    <aside
      dir="rtl"
      aria-label={`معاني وتفسير الآية ${ayah.a} من سورة ${cleanName}`}
      className="scroll-mt-24 rounded-2xl border-2 border-[#C5A059]/60 bg-gradient-to-b from-[#FFFEFA] to-[#FAF3E1] shadow-md overflow-hidden"
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/35 bg-[#3D4836] px-4 py-3 text-[#FAF8F5] sm:px-5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0 text-[#F5DF9D]" aria-hidden="true" />
          <h4 className="font-display text-base font-bold text-[#FAF8F5] tabular-nums">
            تدبّر الآية {ayah.a} — سورة {cleanName}
          </h4>
          <span className="rounded-md border border-[#C5A059]/45 bg-[#2A3325] px-2 py-0.5 text-[11px] font-bold text-[#F5DF9D] tabular-nums">
            ص {ayah.p}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {isPrescribed && tafsir && (
            <button
              type="button"
              onClick={onToggleSave}
              aria-pressed={isSaved}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border-[#5CE08F]/60 bg-[#183824] text-[#C6F4D6]'
                  : 'border-[#C5A059]/60 bg-[#2A3325] text-[#F5DF9D] hover:bg-[#333F2D]'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5 text-[#5CE08F]" aria-hidden="true" />
                  <span>محفوظة في فوائدي</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
                  <span>احفظ الفائدة</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة المعاني"
            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#FAF8F5]/20 bg-[#2A3325] text-[#FAF8F5] hover:border-[#C5A059] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-4 p-4 sm:p-6">
        {/* Selected Ayah */}
        <div className="rounded-xl border border-[#CFA246]/35 bg-[#FFFFFF] px-4 py-3.5 text-center text-[1.45rem] leading-[2.25] text-[#1A2117] sm:text-[1.65rem]">
          <ColoredWarshText text={ayah.t} colorsEnabled={true} useKfgqpcFont={true} />
          <AyahEndRosette number={ayah.a} />
        </div>

        {/* Loading */}
        {isPrescribed && isLoading && (
          <div className="flex items-center justify-center gap-2 py-5 text-sm font-bold text-[#3D4836]">
            <Loader2 className="h-4 w-4 animate-spin text-[#C5A059]" aria-hidden="true" />
            <span>جارٍ عرض التفسير الميسّر...</span>
          </div>
        )}

        {/* Non-prescribed Surah fallback notice */}
        {!isPrescribed && (
          <div className="rounded-xl border border-[#C5A059]/40 bg-[#FFFFFF] p-4 space-y-3">
            <p className="text-sm leading-relaxed font-semibold text-[#3D4836]">
              تتوفر معاني الكلمات والتفسير الميسّر حالياً للـ <strong className="text-[#6E4D12]">23 سورة الأساسية</strong> المقرّرة لمستويات الرابع والخامس والسادس ابتدائي (الخطوة الأولى)، وسيُضاف باقي المصحف لاحقاً بإذن الله.
            </p>
            {onJumpToPrescribedSurah && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#5E400C]">جرّب إحدى السور المتاحة الآن:</span>
                {RECOMMENDED_QUICK_LINKS.map((s) => (
                  <button
                    key={`taf-jump-${s.n}`}
                    type="button"
                    onClick={() => onJumpToPrescribedSurah(s.n)}
                    className="min-h-[30px] rounded-lg border border-[#C5A059]/55 bg-[#FAF5E8] px-2.5 py-0.5 text-xs font-bold text-[#3D4836] hover:bg-[#3D4836] hover:text-[#F5DF9D] cursor-pointer transition-colors"
                  >
                    سورة {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Key Vocabulary Glosses (when available) */}
        {isPrescribed && !isLoading && glosses.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#6E4D12]">
              <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
              <span>معاني الكلمات الميسّرة</span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {glosses.map((g) => (
                <div
                  key={`${glossKey}-${g.word}`}
                  className="rounded-xl border border-[#CFA246]/35 bg-[#FFFFFF] px-3.5 py-2.5"
                >
                  <span className="block text-sm font-bold text-[#630E13]">{g.word}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#333D2D]">
                    {g.meaning}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Authentic Al-Tafsir Al-Muyassar */}
        {isPrescribed && !isLoading && tafsir && (
          <div className="rounded-xl border border-[#3D4836]/18 bg-[#FFFFFF] p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#1D5B79]">
                التفسير الميسّر للآية
              </span>
              {tafsir.ref.length > 1 && (
                <span className="text-[11px] font-semibold text-[#5E400C] tabular-nums">
                  تفسير مجمّع يشمل الآيات المجاورة
                </span>
              )}
            </div>
            <p className="text-sm leading-[1.95] font-medium text-[#1F271B] sm:text-[15px]">
              {tafsir.t}
            </p>
            <p className="border-t border-[#3D4836]/10 pt-2 text-[11px] font-bold text-[#6B7364]">
              المصدر: {tafsirSource || 'التفسير الميسّر (مجمع الملك فهد)'} · مضبوط على ترقيم آيات رواية ورش عن نافع
            </p>
          </div>
        )}

        {isPrescribed && !isLoading && !tafsir && (
          <p className="rounded-xl border border-[#E5989B]/45 bg-[#FDF4F4] p-3 text-xs font-bold text-[#8B1E3F]">
            تعذر تحميل التفسير الميسّر لهذه الآية حالياً. يمكنك إعادة المحاولة عند توفر الاتصال ليُحفظ على جهازك تلقائياً.
          </p>
        )}

        {/* Prev / Next Ayah controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrevAyah}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C5A059]/55 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-bold text-[#3D4836] hover:bg-[#FAF6EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
            <span>الآية السابقة</span>
          </button>

          <span className="text-xs font-bold text-[#5E400C] tabular-nums">
            آية {ayah.a}
          </span>

          <button
            type="button"
            disabled={!hasNext}
            onClick={onNextAyah}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#3D4836] bg-[#3D4836] px-3.5 py-1.5 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>الآية التالية</span>
            <ChevronLeft className="h-4 w-4 text-[#F5DF9D]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
