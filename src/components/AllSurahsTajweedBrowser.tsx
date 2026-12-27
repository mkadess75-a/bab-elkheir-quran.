import {CheckCircle2, Gamepad2, Loader2, Palette, Search, Volume2} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  extractSurahRaaCards,
  loadWarshSurah,
  loadWarshSurahIndex,
  normalizeRaaWordKey,
  PRESCRIBED_CURRICULUM_GROUPS,
  type WarshSurahData,
  type WarshSurahIndexItem,
} from '../utils/warshRaaAnalyzer';
import type {TajweedTokenKind} from '../utils/warshTajweedColorizer';
import {
  AyahEndRosette,
  ColoredWarshText,
  TajweedColorLegendBar,
} from './ColoredWarshText';
import type {Grade6RaaRuleRow} from './Grade6RaaWarshLab';

export interface ColoredMushafFocusRequest {
  surahNo: number;
  legendFilter?: TajweedTokenKind | 'all';
  nonce: number;
}

interface AllSurahsTajweedBrowserProps {
  colorsEnabled: boolean;
  onToggleColors: () => void;
  testedWordKeys: Set<string>;
  onStartSurahGame: (cards: Grade6RaaRuleRow[], surahTitle: string, startAyah?: number) => void;
  externalFocus?: ColoredMushafFocusRequest | null;
  onOpenSurahInReader?: (surahNo: number) => void;
}

const PRESCRIBED_SET = new Set(PRESCRIBED_CURRICULUM_GROUPS['all-prescribed'].surahNumbers);
const FEATURED_SURAH_NUMBERS = [67, 77, 68, 72, 69, 71, 74, 81, 73, 76, 78, 79, 80, 82, 83, 86, 87, 92, 96, 98, 62, 70, 75];

export function AllSurahsTajweedBrowser({
  colorsEnabled,
  onToggleColors,
  testedWordKeys,
  onStartSurahGame,
  externalFocus,
  onOpenSurahInReader,
}: AllSurahsTajweedBrowserProps) {
  const [index, setIndex] = useState<WarshSurahIndexItem[]>([]);
  const [selectedSurahNo, setSelectedSurahNo] = useState<number>(externalFocus?.surahNo || 67);
  const [surahData, setSurahData] = useState<WarshSurahData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [legendFilter, setLegendFilter] = useState<TajweedTokenKind | 'all'>(
    externalFocus?.legendFilter ?? 'all',
  );

  useEffect(() => {
    if (!externalFocus) return;
    setSelectedSurahNo(externalFocus.surahNo);
    setLegendFilter(externalFocus.legendFilter ?? 'all');
  }, [externalFocus]);

  useEffect(() => {
    let active = true;
    loadWarshSurahIndex()
      .then((list) => {
        if (active) setIndex(list);
      })
      .catch(() => {
        if (active) setErrorMsg('تعذر تحميل فهرس السور القرآنية.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    loadWarshSurah(selectedSurahNo)
      .then((data) => {
        if (active) {
          setSurahData(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg('تعذر تحميل آيات هذه السورة.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedSurahNo]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return index;
    return index.filter(
      (s) => s.name.includes(q) || String(s.n) === q || `سورة ${s.name}`.includes(q),
    );
  }, [index, searchQuery]);

  // Unique deduplicated Ra' cards within the selected surah
  const allSurahRaaCards = useMemo(
    () => (surahData ? extractSurahRaaCards(surahData) : []),
    [surahData],
  );

  // Strictly untested Ra' cards (each word tested at most ONCE across the entire platform)
  const remainingSurahRaaCards = useMemo(
    () => allSurahRaaCards.filter((card) => !testedWordKeys.has(normalizeRaaWordKey(card.exampleWord))),
    [allSurahRaaCards, testedWordKeys],
  );

  const raaByAyah = useMemo(() => {
    const map = new Map<number, Grade6RaaRuleRow>();
    for (const c of allSurahRaaCards) map.set(c.ayahNumber, c);
    return map;
  }, [allSurahRaaCards]);

  const selectedMeta = index.find((s) => s.n === selectedSurahNo);

  return (
    <div className="space-y-5">
      {/* Top 114-Surah Selector + Search */}
      <div className="space-y-4 rounded-2xl border border-[#C5A059]/45 bg-[#FFFFFF] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-xl font-bold text-[#141A10] sm:text-2xl">
              المصحف الملوّن التفاعلي — جميع السور الـ 114
            </h4>
            <p className="mt-0.5 text-sm font-bold text-[#4B5544] tabular-nums">
              6214 آية برواية ورش عن نافع · كل كلمة يُختَبَر حكمها مرة واحدة فقط ولا تتكرر
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenSurahInReader && PRESCRIBED_SET.has(selectedSurahNo) && (
              <button
                type="button"
                onClick={() => onOpenSurahInReader(selectedSurahNo)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#C5A059] bg-[#3D4836] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:bg-[#2E3729] cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="h-4 w-4 text-[#F5DF9D]" aria-hidden="true" />
                <span>استمع بتلاوة مغربية</span>
              </button>
            )}
            {surahData && allSurahRaaCards.length > 0 && (
              remainingSurahRaaCards.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    onStartSurahGame(
                      remainingSurahRaaCards,
                      `سورة ${surahData.name.trim()}`,
                    )
                  }
                  className="luxe-gold-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#FCEAB5] px-5 py-2 text-sm font-bold text-[#1C1303] cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                  <span>اختبر الكلمات الجديدة ({remainingSurahRaaCards.length})</span>
                </button>
              ) : (
                <span className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1F8A4C]/35 bg-[#E8F5EE] px-4 py-2 text-sm font-bold text-[#145C32]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>اكتمل اختبار جميع كلمات السورة</span>
                </span>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6552]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم السورة أو رقمها (1 – 114)..."
              aria-label="بحث عن سورة"
              className="min-h-[44px] w-full rounded-xl border border-[#3D4836]/25 bg-[#FAF8F5] py-2 pr-10 pl-4 text-sm font-bold text-[#141A10] placeholder:text-[#6B7463] focus:border-[#1D5B79] focus:outline-none"
            />
          </div>

          <div className="md:col-span-7">
            <select
              aria-label="اختر سورة من القرآن الكريم"
              value={selectedSurahNo}
              onChange={(e) => setSelectedSurahNo(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border-2 border-[#1D5B79]/35 bg-[#FAF8F5] px-4 py-2 text-base font-bold text-[#141A10] focus:border-[#1D5B79] focus:outline-none cursor-pointer tabular-nums"
            >
              {filteredSurahs.map((s) => (
                <option key={s.n} value={s.n}>
                  {s.n}. سورة {s.name.trim()} {PRESCRIBED_SET.has(s.n) ? '★ مقررة' : ''} ({s.count} آية)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* All 23 Prescribed Surahs Quick Chips */}
        <div className="space-y-2 border-t border-[#3D4836]/12 pt-3">
          <p className="text-xs font-bold text-[#6E4D12]">
            السور المقررة في المستويات 4 و 5 و 6 (23 سورة):
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {FEATURED_SURAH_NUMBERS.map((num) => {
              const meta = index.find((s) => s.n === num);
              if (!meta) return null;
              const active = selectedSurahNo === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedSurahNo(num)}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[#123447] bg-[#123447] text-[#F5DC9B]'
                      : 'border-[#3D4836]/18 bg-[#FAF8F5] text-[#1C2318] hover:border-[#C5A059]'
                  }`}
                >
                  {meta.name.trim()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Tajweed Color Legend */}
      <TajweedColorLegendBar
        colorsEnabled={colorsEnabled}
        onToggleColors={onToggleColors}
        activeFilter={legendFilter}
        onSelectFilter={setLegendFilter}
      />

      {/* Full Color-Coded Verses Panel */}
      <div className="rounded-2xl border-2 border-[#CFA246]/55 bg-gradient-to-b from-[#FFFDF8] to-[#F7F0DF] p-5 shadow-sm sm:p-7">
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 text-base font-bold text-[#1D5B79]">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            <span>جاري تحميل آيات السورة بالخط الرسمي لورش...</span>
          </div>
        )}

        {errorMsg && (
          <p className="py-12 text-center text-base font-bold text-[#9F1A3F]">{errorMsg}</p>
        )}

        {!loading && !errorMsg && surahData && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#CFA246] bg-[#123447] px-5 py-4 text-[#FCEAB5]">
              <div className="flex items-center gap-2.5">
                <Palette className="h-5 w-5 text-[#E6C570]" aria-hidden="true" />
                <h5 className="font-display text-2xl font-bold sm:text-3xl">
                  سورة {surahData.name.trim()}
                </h5>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-[#E6EEF2] tabular-nums">
                <span>{surahData.ayahs.length} آية</span>
                {selectedMeta && (
                  <>
                    <span aria-hidden="true" className="text-[#D4AF5A]/60">·</span>
                    <span>الجزء {selectedMeta.jozz}</span>
                    <span aria-hidden="true" className="text-[#D4AF5A]/60">·</span>
                    <span>ص {selectedMeta.page} من المصحف</span>
                  </>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#CFA246]/25">
              {surahData.ayahs.map((ayah) => {
                const raaCard = raaByAyah.get(ayah.a);
                const alreadyTested =
                  raaCard ? testedWordKeys.has(normalizeRaaWordKey(raaCard.exampleWord)) : false;

                return (
                  <div
                    key={ayah.a}
                    className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <p
                      className="flex-1 text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[2.35] text-[#1A2117]"
                      dir="rtl"
                    >
                      <ColoredWarshText
                        text={ayah.t}
                        colorsEnabled={colorsEnabled}
                        highlightKind={legendFilter}
                        useKfgqpcFont={true}
                      />
                      <AyahEndRosette number={ayah.a} />
                    </p>

                    {raaCard && (
                      alreadyTested ? (
                        <span className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#1F8A4C]/30 bg-[#E8F5EE] px-3 py-1.5 text-xs font-bold text-[#145C32] whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>تم اختبار الكلمة</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onStartSurahGame(
                              remainingSurahRaaCards,
                              `سورة ${surahData.name.trim()}`,
                              ayah.a,
                            )
                          }
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#C5A059] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#6E4D12] hover:bg-[#FDF6E3] cursor-pointer whitespace-nowrap"
                        >
                          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>اختبر حكم الراء</span>
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
