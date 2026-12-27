import {BookOpen, CheckCircle2, ExternalLink, Mic} from 'lucide-react';
import {useMemo, useState} from 'react';
import {EASYQURAN_REFERENCE_URL, TAJWEED_MODULES} from '../data/platformData';
import {mapMakhrajAreaToPracticeTarget} from '../utils/tajweedNavigation';
import type {TajweedTokenKind} from '../utils/warshTajweedColorizer';

const MAKHARIJ_NODES = [
  {id: 'jawf', label: 'الجوف', letters: 'حروف المد الثلاثة', cx: 115, cy: 135},
  {id: 'halq', label: 'الحلق', letters: 'ء هـ · ع ح · غ خ', cx: 145, cy: 175},
  {
    id: 'lisan',
    label: 'اللسان',
    letters: 'ق ك ج ش ي ض ل ن ر ط د ت ص ز س ظ ذ ث',
    cx: 185,
    cy: 118,
  },
  {id: 'shafatan', label: 'الشفتان', letters: 'ف ب م و', cx: 242, cy: 122},
  {id: 'khayshum', label: 'الخيشوم', letters: 'صوت الغنة (ن م)', cx: 205, cy: 74},
] as const;

interface MakharijInteractiveMapProps {
  practicedIds?: string[];
  onTogglePracticed?: (moduleId: string) => void;
  onPracticeInMushaf?: (surahNo: number, highlightKind: TajweedTokenKind | 'all') => void;
}

export function MakharijInteractiveMap({
  practicedIds = [],
  onTogglePracticed,
  onPracticeInMushaf,
}: MakharijInteractiveMapProps = {}) {
  const [selectedMakhrajId, setSelectedMakhrajId] = useState<string>(TAJWEED_MODULES[0].id);

  const activeTajweedModule = useMemo(
    () => TAJWEED_MODULES.find((m) => m.id === selectedMakhrajId) ?? TAJWEED_MODULES[0],
    [selectedMakhrajId],
  );

  const practicedSet = useMemo(() => new Set(practicedIds), [practicedIds]);
  const isCurrentPracticed = practicedSet.has(activeTajweedModule.id);
  const practicedPct = Math.round((practicedSet.size / TAJWEED_MODULES.length) * 100);
  const practiceTarget = mapMakhrajAreaToPracticeTarget(activeTajweedModule.makhrajArea);

  return (
    <div className="rounded-2xl border border-[#C5A059]/35 bg-[#FFFFFF] p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col justify-between gap-3 border-b border-[#3D4836]/15 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-[#8A6826]">
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>حصص النطق الصحيح وتحقيق المخارج الخمسة برواية ورش عن نافع</span>
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold text-[#22291E]">
            خريطة مخارج الحروف التفاعلية
          </h3>
        </div>
        {onTogglePracticed && (
          <div className="w-full sm:w-52 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#1D5B79] tabular-nums">
              <span>التدرّب على المخارج</span>
              <span>
                {practicedSet.size} / {TAJWEED_MODULES.length}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#1D5B79]/15">
              <div
                className="h-full rounded-full bg-[#1F8A4C] transition-all duration-300"
                style={{width: `${practicedPct}%`}}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {TAJWEED_MODULES.map((mod) => {
          const isActive = mod.id === activeTajweedModule.id;
          const isDone = practicedSet.has(mod.id);
          return (
            <button
              key={`tj-mk-${mod.id}`}
              type="button"
              onClick={() => setSelectedMakhrajId(mod.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-4 py-1.5 text-sm font-bold cursor-pointer tabular-nums transition-colors ${
                isActive
                  ? 'border-[#1D5B79] bg-[#1D5B79] text-[#FAF8F5]'
                  : isDone
                    ? 'border-[#1F8A4C]/50 bg-[#EBF4EE] text-[#145831]'
                    : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#22291E] hover:border-[#1D5B79]'
              }`}
            >
              {isDone && (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#A7F3C6]' : 'text-[#1F8A4C]'}`}
                  aria-hidden="true"
                />
              )}
              <span>
                {mod.index}. {mod.title}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-[#3D4836]/15 bg-[#FAF8F5] p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#1D5B79]">
                  {activeTajweedModule.level} · {activeTajweedModule.makhrajLabel}
                </p>
                <h4 className="mt-1 font-display text-2xl font-bold text-[#22291E]">
                  {activeTajweedModule.title}
                </h4>
              </div>
              {onTogglePracticed && (
                <button
                  type="button"
                  onClick={() => onTogglePracticed(activeTajweedModule.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    isCurrentPracticed
                      ? 'border-[#1F8A4C] bg-[#1F8A4C] text-white'
                      : 'border-[#1F8A4C]/45 bg-[#EBF4EE] text-[#145831] hover:bg-[#D7ECE0]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{isCurrentPracticed ? 'مُتدرَّب عليه' : 'أتممت التدريب'}</span>
                </button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h5 className="text-sm font-bold text-[#1D5B79]">الضابط الأدائي</h5>
                <p className="mt-1 text-sm leading-relaxed text-[#333D2D]">
                  {activeTajweedModule.articulationRule}
                </p>
              </div>
              <div>
                <h5 className="text-sm font-bold text-[#8A6826]">لحن شائع يُتجنّب</h5>
                <p className="mt-1 text-sm leading-relaxed text-[#333D2D]">
                  {activeTajweedModule.commonMistake}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#3D4836]/15 pt-4">
            <p className="text-sm font-bold text-[#3D4836]">
              تمرين المشافهة: {activeTajweedModule.practiceTip}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {onPracticeInMushaf && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeInMushaf(practiceTarget.surahNo, practiceTarget.highlightKind)
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1D5B79] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#15445B] cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تطبيق في {practiceTarget.surahLabel}</span>
                </button>
              )}
              <a
                href={EASYQURAN_REFERENCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#2E3729] whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
                <span>EasyQuran</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#1D5B79]/30 bg-[#1D5B79] p-5 text-[#FAF8F5] lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-lg font-bold">اضغط على المخرج</h4>
              <span className="text-xs text-[#E5F2F8]">5 مخارج رئيسية</span>
            </div>
            <svg
              viewBox="0 0 320 220"
              className="mt-3 h-48 w-full rounded-lg bg-[#15445B] p-2"
              role="img"
              aria-label="مخطط تفاعلي لمخارج الحروف الخمسة"
            >
              <path
                d="M80 198 C80 120, 95 45, 175 40 C225 38, 255 75, 255 122 C255 152, 232 162, 200 162 C180 162, 165 174, 165 198"
                fill="none"
                stroke="#B7D7E6"
                strokeWidth="2"
              />
              {MAKHARIJ_NODES.map((node) => {
                const isSelected = activeTajweedModule.makhrajArea === node.id;
                const matchModule = TAJWEED_MODULES.find((m) => m.makhrajArea === node.id);
                const isNodeDone = Boolean(matchModule && practicedSet.has(matchModule.id));
                return (
                  <g
                    key={`tj-node-${node.id}`}
                    onClick={() => {
                      if (matchModule) setSelectedMakhrajId(matchModule.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r={isSelected ? 19 : 14}
                      fill={isSelected ? '#C5A059' : isNodeDone ? '#1F8A4C' : '#1D5B79'}
                      stroke="#FAF8F5"
                      strokeWidth="1.5"
                    />
                    <text
                      x={node.cx}
                      y={node.cy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill={isSelected ? '#22291E' : '#FAF8F5'}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#E5F2F8]">
            حروف المخرج المختار:{' '}
            <strong className="text-[#F5DF9D]">
              {MAKHARIJ_NODES.find((n) => n.id === activeTajweedModule.makhrajArea)?.letters}
            </strong>
          </p>
        </div>
      </div>
    </div>
  );
}
