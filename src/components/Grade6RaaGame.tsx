import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Hand,
  Loader2,
  Palette,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {EASYQURAN_REFERENCE_URL} from '../data/platformData';
import {
  deduplicateRaaCards,
  extractSurahRaaCards,
  loadPrescribedRaaDeck,
  loadWarshSurah,
  loadWarshSurahIndex,
  normalizeRaaWordKey,
  PRESCRIBED_CURRICULUM_GROUPS,
  type PrescribedGroupId,
  type WarshSurahIndexItem,
} from '../utils/warshRaaAnalyzer';
import {
  AyahEndRosette,
  ColoredWarshText,
  TajweedColorLegendBar,
} from './ColoredWarshText';
import type {Grade6RaaRuleRow, RaaSurahFilter} from './Grade6RaaWarshLab';

type RaChoice = 'tarqeeq' | 'tafkheem';
type GameStage = 'PLAYING' | 'FEEDBACK' | 'SUMMARY' | 'ALL_DONE';
type ActiveScope = 'curated' | PrescribedGroupId | 'single-surah' | 'external';

const SOUND_STORAGE_KEY = 'bab-elkheir-raa-game-sound-v1';
const BEST_SCORE_STORAGE_KEY = 'bab-elkheir-raa-game-best-v1';

function splitArabicClusters(word: string): Array<{text: string; isRaa: boolean}> {
  const clusters: Array<{text: string; isRaa: boolean}> = [];
  const markRegex = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

  for (const ch of word) {
    if (markRegex.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1].text += ch;
    } else {
      clusters.push({text: ch, isRaa: ch === 'ر'});
    }
  }
  return clusters;
}

function shuffleItems<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function useGameAudio(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const getContext = useCallback((): AudioContext | null => {
    if (!enabled || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      if (ctxRef.current.state === 'suspended') {
        void ctxRef.current.resume();
      }
      return ctxRef.current;
    } catch {
      return null;
    }
  }, [enabled]);

  const playCorrect = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(idx === notes.length - 1 ? 0.14 : 0.095, now + idx * 0.085 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.58);
    });
  }, [getContext]);

  const playWrong = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pulses = [
      {time: 0, freqStart: 310, freqEnd: 245, duration: 0.19},
      {time: 0.22, freqStart: 255, freqEnd: 196, duration: 0.26},
    ];
    pulses.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(720, now + p.time);

      osc.frequency.setValueAtTime(p.freqStart, now + p.time);
      osc.frequency.exponentialRampToValueAtTime(p.freqEnd, now + p.time + p.duration);

      gain.gain.setValueAtTime(0.0001, now + p.time);
      gain.gain.exponentialRampToValueAtTime(0.11, now + p.time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.time + p.duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + p.time);
      osc.stop(now + p.time + p.duration + 0.03);
    });
  }, [getContext]);

  const playVictory = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.9);
    });
  }, [getContext]);

  return {playCorrect, playWrong, playVictory};
}

function TarqeeqGoldEmblem({className = 'h-12 w-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke="#5A3D08" strokeWidth="1.5" strokeOpacity="0.45" />
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        rx="3"
        stroke="#2B1D05"
        strokeWidth="2"
        fill="rgba(255,249,224,0.38)"
      />
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        rx="3"
        transform="rotate(45 32 32)"
        stroke="#2B1D05"
        strokeWidth="2"
        fill="rgba(255,249,224,0.22)"
      />
      <path
        d="M21 36C24.5 29.5 28.5 26 32 26C35.5 26 39.5 29.5 43 36"
        stroke="#1C1303"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="32" cy="36" r="2.6" fill="#1C1303" />
    </svg>
  );
}

function TafkheemRoyalEmblem({className = 'h-12 w-12'}: {className?: string}) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke="#E8C97E" strokeWidth="1.5" strokeOpacity="0.45" />
      <path
        d="M16 42L21 24L32 16L43 24L48 42H16Z"
        stroke="#F5DC9B"
        strokeWidth="2"
        fill="rgba(218,178,86,0.14)"
        strokeLinejoin="round"
      />
      <path
        d="M22 39C25 31 28.5 27.5 32 27.5C35.5 27.5 39 31 42 39"
        stroke="#F5DC9B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M19 45H45" stroke="#E8C97E" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="32" cy="21" r="2.4" fill="#F5DC9B" />
    </svg>
  );
}

function CornerFiligree({className = ''}: {className?: string}) {
  return (
    <svg viewBox="0 0 40 40" className={`h-8 w-8 pointer-events-none ${className}`} fill="none" aria-hidden="true">
      <path d="M2 38V10C2 5.58 5.58 2 10 2H38" stroke="#D4AF5A" strokeWidth="1.6" strokeOpacity="0.72" />
      <path d="M7 34V13C7 9.69 9.69 7 13 7H34" stroke="#D4AF5A" strokeWidth="0.9" strokeOpacity="0.4" />
      <circle cx="10.5" cy="10.5" r="2" fill="#D4AF5A" fillOpacity="0.75" />
    </svg>
  );
}

interface ExternalDeckConfig {
  cards: Grade6RaaRuleRow[];
  title: string;
  startAyah?: number;
  nonce: number;
}

interface Grade6RaaGameProps {
  rows: Grade6RaaRuleRow[];
  surahTabs: Array<{key: RaaSurahFilter; label: string; pagesHint: string}>;
  colorsEnabled: boolean;
  onToggleColors: () => void;
  testedWordKeys: Set<string>;
  onMarkWordTested: (word: string) => void;
  onResetTestedWords: () => void;
  externalDeck?: ExternalDeckConfig | null;
  onClearExternalDeck?: () => void;
}

const PRESCRIBED_BUTTON_ORDER: PrescribedGroupId[] = [
  'all-prescribed',
  'grade4',
  'grade5',
  'grade6',
];

export function Grade6RaaGame({
  rows,
  surahTabs,
  colorsEnabled,
  onToggleColors,
  testedWordKeys,
  onMarkWordTested,
  onResetTestedWords,
  externalDeck,
  onClearExternalDeck,
}: Grade6RaaGameProps) {
  const [activeScope, setActiveScope] = useState<ActiveScope>('curated');
  const [surahFilter, setSurahFilter] = useState<RaaSurahFilter>('all');
  const [quranIndex, setQuranIndex] = useState<WarshSurahIndexItem[]>([]);
  const [selectedQuranSurahNo, setSelectedQuranSurahNo] = useState<number>(0);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [activeDeckTitle, setActiveDeckTitle] = useState<string>('مقرر السادس المختار (16 كلمة فريدة)');
  const [sourcePool, setSourcePool] = useState<Grade6RaaRuleRow[]>(() => deduplicateRaaCards(rows));

  const [shuffleMode, setShuffleMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SOUND_STORAGE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_STORAGE_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  });

  // Initial strictly deduplicated, untested-only deck
  const [deck, setDeck] = useState<Grade6RaaRuleRow[]>(() => {
    const fresh = deduplicateRaaCards(rows, testedWordKeys);
    return shuffleItems(fresh);
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stage, setStage] = useState<GameStage>(() => {
    const fresh = deduplicateRaaCards(rows, testedWordKeys);
    return fresh.length === 0 ? 'ALL_DONE' : 'PLAYING';
  });
  const [selectedChoice, setSelectedChoice] = useState<RaChoice | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [missedCards, setMissedCards] = useState<Grade6RaaRuleRow[]>([]);
  const [showMushafHint, setShowMushafHint] = useState(false);
  const [showRuleReminder, setShowRuleReminder] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const {playCorrect, playWrong, playVictory} = useGameAudio(soundEnabled);

  useEffect(() => {
    let active = true;
    loadWarshSurahIndex()
      .then((list) => {
        if (active) setQuranIndex(list);
      })
      .catch(() => {
        // ignore if unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  // Build a strictly non-repeating deck excluding every word already tested anywhere on the platform
  const startFreshDeck = useCallback(
    (
      items: Grade6RaaRuleRow[],
      useShuffle: boolean,
      excludeKeys: Set<string>,
      jumpToAyah?: number,
    ) => {
      const uniqueFresh = deduplicateRaaCards(items, excludeKeys);
      if (uniqueFresh.length === 0) {
        setDeck([]);
        setCurrentIndex(0);
        setSelectedChoice(null);
        setScore(0);
        setStreak(0);
        setMaxStreak(0);
        setMissedCards([]);
        setShowMushafHint(false);
        setStage('ALL_DONE');
        return;
      }

      const ordered = useShuffle && !jumpToAyah ? shuffleItems(uniqueFresh) : uniqueFresh;
      const startIdx = jumpToAyah
        ? Math.max(0, ordered.findIndex((c) => c.ayahNumber === jumpToAyah))
        : 0;

      setDeck(ordered);
      setCurrentIndex(startIdx);
      setStage('PLAYING');
      setSelectedChoice(null);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setMissedCards([]);
      setShowMushafHint(false);
      setConfirmResetOpen(false);
    },
    [],
  );

  // Ref for reading latest testedWordKeys inside effect without restarting mid-round when user answers
  const testedKeysRef = useRef<Set<string>>(testedWordKeys);
  useEffect(() => {
    testedKeysRef.current = testedWordKeys;
  }, [testedWordKeys]);

  // Launch when opened directly from the 114-surah Tajweed browser
  useEffect(() => {
    if (!externalDeck) return;
    const deduped = deduplicateRaaCards(externalDeck.cards);
    setActiveScope('external');
    setSourcePool(deduped);
    setActiveDeckTitle(externalDeck.title);
    setSelectedQuranSurahNo(-1);
    startFreshDeck(deduped, !externalDeck.startAyah && shuffleMode, testedKeysRef.current, externalDeck.startAyah);
  }, [externalDeck, shuffleMode, startFreshDeck]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCuratedSurahSelect = (nextKey: RaaSurahFilter) => {
    setActiveScope('curated');
    setSurahFilter(nextKey);
    setSelectedQuranSurahNo(0);
    onClearExternalDeck?.();
    const nextItems = deduplicateRaaCards(
      nextKey === 'all' ? rows : rows.filter((r) => r.surahKey === nextKey),
    );
    const tabLabel = surahTabs.find((t) => t.key === nextKey)?.label ?? 'مقرر السادس';
    setSourcePool(nextItems);
    setActiveDeckTitle(
      nextKey === 'all' ? 'مقرر السادس المختار (16 كلمة فريدة)' : `${tabLabel} (مقرر السادس)`,
    );
    startFreshDeck(nextItems, shuffleMode, testedKeysRef.current);
  };

  const handleLoadPrescribedGroup = async (groupId: PrescribedGroupId) => {
    setLoadingSurah(true);
    setActiveScope(groupId);
    setSelectedQuranSurahNo(0);
    onClearExternalDeck?.();
    try {
      const uniqueCards = await loadPrescribedRaaDeck(groupId);
      setSourcePool(uniqueCards);
      setActiveDeckTitle(`${PRESCRIBED_CURRICULUM_GROUPS[groupId].label} — دون تكرار`);
      startFreshDeck(uniqueCards, shuffleMode, testedKeysRef.current);
    } finally {
      setLoadingSurah(false);
    }
  };

  const handleLoadAnyQuranSurah = async (surahNo: number) => {
    if (surahNo === 0) {
      handleCuratedSurahSelect('all');
      return;
    }
    setLoadingSurah(true);
    setActiveScope('single-surah');
    setSelectedQuranSurahNo(surahNo);
    onClearExternalDeck?.();
    try {
      const data = await loadWarshSurah(surahNo);
      const uniqueCards = extractSurahRaaCards(data);
      const label = data.name.trim().startsWith('سورة') ? data.name.trim() : `سورة ${data.name.trim()}`;
      setSourcePool(uniqueCards);
      setActiveDeckTitle(`${label} — كلمات فريدة دون تكرار`);
      startFreshDeck(uniqueCards, false, testedKeysRef.current);
    } finally {
      setLoadingSurah(false);
    }
  };

  const handleToggleShuffle = () => {
    const nextShuffle = !shuffleMode;
    setShuffleMode(nextShuffle);
    startFreshDeck(sourcePool, nextShuffle, testedKeysRef.current);
  };

  const handleConfirmResetAll = () => {
    onResetTestedWords();
    setConfirmResetOpen(false);
    const empty = new Set<string>();
    testedKeysRef.current = empty;
    startFreshDeck(sourcePool, shuffleMode, empty);
  };

  const currentCard = deck[currentIndex];
  const isCorrect =
    currentCard && selectedChoice !== null && selectedChoice === currentCard.correctChoice;

  // Remaining untested unique words count inside the currently selected curriculum scope
  const remainingInScopeCount = useMemo(() => {
    return deduplicateRaaCards(sourcePool, testedWordKeys).length;
  }, [sourcePool, testedWordKeys]);

  const handleAnswer = useCallback(
    (choice: RaChoice) => {
      if (stage !== 'PLAYING' || !currentCard) return;
      setSelectedChoice(choice);
      setStage('FEEDBACK');

      // STRICT: mark this word as tested permanently immediately after its single attempt
      onMarkWordTested(currentCard.exampleWord);

      if (choice === currentCard.correctChoice) {
        playCorrect();
        setScore((prev) => {
          const next = prev + 1;
          if (next > bestScore) {
            setBestScore(next);
            try {
              localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(next));
            } catch {
              // ignore storage errors
            }
          }
          return next;
        });
        setStreak((prev) => {
          const next = prev + 1;
          setMaxStreak((m) => Math.max(m, next));
          return next;
        });
      } else {
        playWrong();
        setStreak(0);
        setMissedCards((prev) =>
          prev.some((c) => normalizeRaaWordKey(c.exampleWord) === normalizeRaaWordKey(currentCard.exampleWord))
            ? prev
            : [...prev, currentCard],
        );
      }
    },
    [bestScore, currentCard, onMarkWordTested, playCorrect, playWrong, stage],
  );

  const handleNext = useCallback(() => {
    if (stage !== 'FEEDBACK') return;
    // Skip ahead if any later card somehow shares a word key (belt-and-suspenders guard)
    let nextIdx = currentIndex + 1;
    while (
      nextIdx < deck.length &&
      testedKeysRef.current.has(normalizeRaaWordKey(deck[nextIdx].exampleWord))
    ) {
      nextIdx += 1;
    }

    if (nextIdx >= deck.length) {
      setStage('SUMMARY');
      playVictory();
      return;
    }
    setCurrentIndex(nextIdx);
    setSelectedChoice(null);
    setShowMushafHint(false);
    setStage('PLAYING');
  }, [currentIndex, deck, playVictory, stage]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (stage === 'PLAYING') {
        if (event.key === '1') {
          event.preventDefault();
          handleAnswer('tarqeeq');
        } else if (event.key === '2') {
          event.preventDefault();
          handleAnswer('tafkheem');
        }
      } else if (stage === 'FEEDBACK' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer, handleNext, stage]);

  const progressRatio =
    deck.length > 0 ? Math.min(1, (currentIndex + (stage === 'PLAYING' ? 0 : 1)) / deck.length) : 1;

  const wordClusters = useMemo(
    () => (currentCard ? splitArabicClusters(currentCard.exampleWord) : []),
    [currentCard],
  );

  const accuracyPercent = deck.length > 0 ? Math.round((score / deck.length) * 100) : 0;
  const rankLabel =
    accuracyPercent >= 90
      ? 'إتقان متميّز — تاج الأداء'
      : accuracyPercent >= 75
        ? 'مستوى متفوّق — بارك الله فيك'
        : accuracyPercent >= 50
          ? 'تقدّم طيّب — واصل التقدّم'
          : 'أحسنت المحاولة — طالع التعليلات أدناه';

  const verseFontClass = currentCard?.isKfgqpcWarsh ? 'font-warsh' : 'font-quran';

  return (
    <div className="space-y-5">
      {/* Scope & Non-Repetition Control Panel */}
      <div className="space-y-3 rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-4 shadow-xs">
        {/* Prescribed Curriculum Groups (All 23 Surahs + Grade 4 / 5 / 6) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#3D4836]/12 pb-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="اختر نطاق السور المقررة">
            <span className="text-xs font-bold text-[#6E4D12]">السور المقررة (دون تكرار):</span>
            {PRESCRIBED_BUTTON_ORDER.map((gid) => {
              const g = PRESCRIBED_CURRICULUM_GROUPS[gid];
              const active = activeScope === gid;
              return (
                <button
                  key={gid}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => void handleLoadPrescribedGroup(gid)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer sm:text-sm ${
                    active
                      ? 'border-[#B68D3B] bg-[#FDF6E3] text-[#5C3F09] shadow-xs'
                      : 'border-[#3D4836]/18 bg-[#FAF8F5] text-[#1C2318] hover:border-[#C5A059]'
                  }`}
                >
                  {g.shortLabel}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-bold text-[#145C32] tabular-nums">
            كل كلمة تُختَبر مرة واحدة فقط · المختَبَرة حتى الآن: {testedWordKeys.size}
          </span>
        </div>

        {/* Grade 6 Curated Chips + Utility Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="اختر سورة من مقرر السادس">
            {surahTabs.map((tab) => {
              const active = activeScope === 'curated' && surahFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCuratedSurahSelect(tab.key)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'border-[#123447] bg-[#123447] text-[#F5DC9B]'
                      : 'border-[#3D4836]/18 bg-[#FAF8F5] text-[#1C2318] hover:border-[#C5A059]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleColors}
              aria-pressed={colorsEnabled}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                colorsEnabled
                  ? 'border-[#9F1A58] bg-[#FCECF2] text-[#841347]'
                  : 'border-[#3D4836]/20 bg-[#F2EFE7] text-[#4B5544]'
              }`}
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>{colorsEnabled ? 'الألوان مفعّلة' : 'الألوان متوقفة'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleShuffle}
              aria-pressed={shuffleMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                shuffleMode
                  ? 'border-[#B68D3B] bg-[#FDF7E8] text-[#6B4A0D]'
                  : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#333D2D]'
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              <span>{shuffleMode ? 'عشوائي' : 'مرتّب'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-[#1D5B79]/40 bg-[#E6F2F7] text-[#134A66]'
                  : 'border-[#3D4836]/20 bg-[#F2EFE7] text-[#4B5544]'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>الصوت</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  <span>مكتوم</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* All 114 Surahs Selector Dropdown */}
        {quranIndex.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-t border-[#3D4836]/12 pt-3">
            <label htmlFor="all-surahs-game-select" className="text-sm font-bold text-[#1D5B79] whitespace-nowrap">
              أو اختر أي سورة من القرآن الكريم (114 سورة):
            </label>
            <select
              id="all-surahs-game-select"
              value={activeScope === 'single-surah' && selectedQuranSurahNo > 0 ? selectedQuranSurahNo : 0}
              onChange={(e) => void handleLoadAnyQuranSurah(Number(e.target.value))}
              className="min-h-[40px] flex-1 min-w-[230px] rounded-lg border border-[#1D5B79]/35 bg-[#FAF8F5] px-3 py-1.5 text-sm font-bold text-[#141A10] focus:border-[#1D5B79] focus:outline-none cursor-pointer tabular-nums"
            >
              <option value={0}>مقرر السادس الابتدائي المختار (16 تطبيقاً)</option>
              {quranIndex.map((s) => (
                <option key={s.n} value={s.n}>
                  {s.n}. سورة {s.name.trim()} ({s.count} آية)
                </option>
              ))}
            </select>
            {loadingSurah && (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D5B79]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>جاري التحميل...</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Luxury Royal Velvet Game Stage */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-[#C5A059]/65 bg-gradient-to-b from-[#0E2433] via-[#112B3B] to-[#0A1A25] p-5 text-[#FAF8F5] shadow-[0_24px_60px_-24px_rgba(8,22,32,0.72)] sm:p-7 lg:p-8">
        <CornerFiligree className="absolute right-3 top-3 -scale-x-100" />
        <CornerFiligree className="absolute left-3 top-3" />
        <CornerFiligree className="absolute right-3 bottom-3 -scale-x-100 -scale-y-100" />
        <CornerFiligree className="absolute left-3 bottom-3 -scale-y-100" />

        {/* Gold Progress Rail */}
        <div className="relative mx-auto mb-6 h-1.5 w-full max-w-5xl overflow-hidden rounded-full bg-[#FAF8F5]/12">
          <div
            className="h-full origin-right rounded-full bg-gradient-to-l from-[#F7E3A3] via-[#CFA246] to-[#9E721D] transition-transform duration-300 ease-out"
            style={{transform: `scaleX(${progressRatio})`}}
          />
        </div>

        {/* Clean Unboxed HUD Metadata Row */}
        <div className="relative mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 border-b border-[#D4AF5A]/22 pb-4 text-sm">
          <div className="flex flex-wrap items-center gap-2.5 text-[#F2E6C5]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#E6C570]" aria-hidden="true" />
            <span className="font-bold">{activeDeckTitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-bold tabular-nums">
            <span className="text-[#D8E5EC]">
              المتبقية: {remainingInScopeCount}
            </span>
            <span aria-hidden="true" className="text-[#D4AF5A]/45">·</span>
            <span className="text-[#D8E5EC]">
              السؤال {deck.length > 0 ? Math.min(currentIndex + 1, deck.length) : 0} من {deck.length}
            </span>
            <span aria-hidden="true" className="text-[#D4AF5A]/45">·</span>
            <span className="text-[#F5DC9B]">النقاط: {score}</span>
            <span aria-hidden="true" className="text-[#D4AF5A]/45">·</span>
            <span className="text-[#A7F3C6]">السلسلة: {streak}</span>
            {bestScore > 0 && (
              <>
                <span aria-hidden="true" className="text-[#D4AF5A]/45">·</span>
                <span className="text-[#D8E5EC]">الأفضل: {bestScore}</span>
              </>
            )}
          </div>
        </div>

        {/* All Unique Words in This Scope Have Been Tested (Strict Zero-Repetition Screen) */}
        {!loadingSurah && stage === 'ALL_DONE' && (
          <div className="animate-raa-enter relative mx-auto my-6 max-w-3xl space-y-5 py-6 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#FCEAB5] bg-gradient-to-br from-[#F7E29F] via-[#CFA246] to-[#986B19] text-[#1A1204] shadow-[0_14px_34px_-10px_rgba(230,197,112,0.75)]">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl font-bold text-[#FCEAB5] sm:text-3xl">
                اكتمل اختبار جميع الكلمات الفريدة في هذا النطاق دون تكرار
              </h3>
              <p className="text-base leading-[1.85] text-[#D8E5EC]">
                التزاماً بقاعدة عدم تكرار الكلمة مطلقاً، لا يُعاد اختبار أي كلمة سبق لك الإجابة عنها. اختر نطاقاً آخر من السور المقررة لمتابعة كلمات جديدة، أو صفّر السجل فقط إن أردت بدء دورة كاملة جديدة.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {activeScope !== 'all-prescribed' && (
                <button
                  type="button"
                  onClick={() => void handleLoadPrescribedGroup('all-prescribed')}
                  className="luxe-gold-btn inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#FCEAB5] px-6 py-2.5 text-base font-bold text-[#1C1303] cursor-pointer"
                >
                  <span>الانتقال إلى جميع السور المقررة (23 سورة)</span>
                </button>
              )}

              {!confirmResetOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#FAF8F5]/35 bg-[#15364A] px-5 py-2.5 text-sm font-bold text-[#E6EEF2] hover:border-[#E6C570] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>تصفير السجل لبدء دورة جديدة</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#E6C570]/60 bg-[#0B1E2A] p-3">
                  <span className="text-sm font-bold text-[#FCEAB5]">
                    تأكيد مسح سجل الكلمات المختَبَرة ({testedWordKeys.size})؟
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmResetAll}
                    className="min-h-[38px] rounded-lg bg-[#CFA246] px-4 py-1.5 text-sm font-bold text-[#1A1204] cursor-pointer"
                  >
                    نعم، ابدأ دورة جديدة
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(false)}
                    className="min-h-[38px] rounded-lg border border-[#FAF8F5]/30 px-3 py-1.5 text-sm font-bold text-[#E6EEF2] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Gameplay / Feedback Stage */}
        {stage !== 'SUMMARY' && stage !== 'ALL_DONE' && currentCard && (
          <div key={`${currentCard.id}-${currentIndex}`} className="animate-raa-enter relative mx-auto mt-6 max-w-5xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-base font-bold text-[#F5DC9B] tabular-nums">
                <span>{currentCard.surahName}</span>
                <span aria-hidden="true" className="text-[#D4AF5A]/50">·</span>
                <span>{currentCard.ayahRef}</span>
                <span aria-hidden="true" className="text-[#D4AF5A]/50">·</span>
                <span className="text-[#D5E6F0]">
                  ص {currentCard.page} {currentCard.isKfgqpcWarsh ? 'من المصحف' : 'من مقرر السادس'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLegend((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF5A]/45 bg-[#15364A] px-3 py-2 text-sm font-bold text-[#FCEAB5] hover:bg-[#1B455E] cursor-pointer whitespace-nowrap"
                >
                  <Palette className="h-4 w-4 text-[#E6C570]" aria-hidden="true" />
                  <span>{showLegend ? 'إخفاء الدليل' : 'دليل الألوان'}</span>
                </button>

                <a
                  href={EASYQURAN_REFERENCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF5A]/35 bg-[#0C1F2B] px-3.5 py-2 text-sm font-bold text-[#E8EEF2] transition-colors hover:border-[#D4AF5A] whitespace-nowrap"
                >
                  <ExternalLink className="h-4 w-4 text-[#E6C570]" aria-hidden="true" />
                  <span>EasyQuran</span>
                </a>
              </div>
            </div>

            {showLegend && (
              <TajweedColorLegendBar
                colorsEnabled={colorsEnabled}
                onToggleColors={onToggleColors}
                darkSurface={true}
                compact={true}
              />
            )}

            <div className="grid grid-cols-1 gap-6">
              <div
                className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-[#CFA246] bg-gradient-to-b from-[#FFFDF8] via-[#FAF4E6] to-[#F3E8CE] px-6 py-9 text-center shadow-[inset_0_0_0_5px_rgba(207,162,70,0.16),0_18px_40px_-20px_rgba(0,0,0,0.55)] sm:px-10 sm:py-11"
              >
                <p className="font-display text-lg font-bold text-[#6E4D12] sm:text-xl">
                  ما هو الحكم التجويدي في الكلمة المضغوطة ؟
                </p>

                <div
                  className="mt-6 w-full max-w-4xl"
                  aria-label={`الآية ${currentCard.ayahNumber} من ${currentCard.surahName} — الكلمة المستهدفة: ${currentCard.exampleWord}`}
                >
                  <p className={`${verseFontClass} text-[clamp(1.75rem,3vw,2.55rem)] leading-[2.45] text-[#22291F]`} dir="rtl">
                    {currentCard.ayahBefore && (
                      <>
                        <ColoredWarshText
                          text={currentCard.ayahBefore}
                          colorsEnabled={colorsEnabled}
                          maskRaaColor={false}
                          useKfgqpcFont={currentCard.isKfgqpcWarsh}
                        />{' '}
                      </>
                    )}
                    <strong
                      className="inline-block rounded-xl border-2 px-3 py-0.5 font-bold shadow-[0_6px_18px_-8px_rgba(18,52,71,0.45)] transition-colors duration-200 sm:px-4"
                      style={{
                        borderColor:
                          stage === 'FEEDBACK'
                            ? currentCard.correctChoice === 'tarqeeq'
                              ? '#B88622'
                              : '#1D5B79'
                            : '#1D5B79',
                        backgroundColor:
                          stage === 'FEEDBACK'
                            ? currentCard.correctChoice === 'tarqeeq'
                              ? 'rgba(229, 186, 84, 0.28)'
                              : 'rgba(29, 91, 121, 0.16)'
                            : '#123447',
                        color:
                          stage === 'FEEDBACK'
                            ? currentCard.correctChoice === 'tarqeeq'
                              ? '#4A3103'
                              : '#0B2F42'
                            : '#FCEAB5',
                      }}
                    >
                      {wordClusters.map((cluster, idx) =>
                        cluster.isRaa ? (
                          <span
                            key={idx}
                            style={{
                              color:
                                stage === 'FEEDBACK'
                                  ? currentCard.correctChoice === 'tarqeeq'
                                    ? '#8A5605'
                                    : '#0E4866'
                                  : '#FFFFFF',
                            }}
                          >
                            {cluster.text}
                          </span>
                        ) : (
                          <span key={idx}>{cluster.text}</span>
                        ),
                      )}
                    </strong>
                    {currentCard.ayahAfter && (
                      <>
                        {' '}
                        <ColoredWarshText
                          text={currentCard.ayahAfter}
                          colorsEnabled={colorsEnabled}
                          maskRaaColor={false}
                          useKfgqpcFont={currentCard.isKfgqpcWarsh}
                        />
                      </>
                    )}
                    <AyahEndRosette number={currentCard.ayahNumber} />
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-sm font-bold text-[#4D3B16] tabular-nums">
                  <span>{currentCard.surahName}</span>
                  <span aria-hidden="true" className="text-[#B68D3B]">·</span>
                  <span>{currentCard.ayahRef}</span>
                  <span aria-hidden="true" className="text-[#B68D3B]">·</span>
                  <span>ص {currentCard.page}</span>
                </div>
              </div>

            </div>

            {/* Dual Luxury Action Buttons */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <button
                type="button"
                disabled={stage !== 'PLAYING'}
                onClick={() => handleAnswer('tarqeeq')}
                className={`luxe-gold-btn group flex min-h-[112px] items-center justify-between gap-4 rounded-2xl border-2 px-6 py-5 text-right text-[#1C1303] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5DC9B]/70 ${
                  stage === 'PLAYING'
                    ? 'border-[#FCEAB5] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                    : currentCard.correctChoice === 'tarqeeq'
                      ? 'border-[#FFF6D6] ring-4 ring-[#F5DC9B]/70'
                      : selectedChoice === 'tarqeeq'
                        ? 'border-[#B91C1C] opacity-75'
                        : 'border-[#C5A059]/40 opacity-55'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <TarqeeqGoldEmblem className="h-14 w-14 sm:h-16 sm:w-16" />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold sm:text-3xl">التَّرْقِيق</p>
                    <p className="mt-1 text-sm font-bold text-[#3D2904]">
                      رِقّة الراء وخفّة النطق عند ورش
                    </p>
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-lg border border-[#3D2904]/25 bg-[#FFF9E3]/55 px-2.5 py-1 text-xs font-bold text-[#2D1E03] sm:inline-block tabular-nums">
                  1
                </span>
              </button>

              <button
                type="button"
                disabled={stage !== 'PLAYING'}
                onClick={() => handleAnswer('tafkheem')}
                className={`luxe-sapphire-btn group flex min-h-[112px] items-center justify-between gap-4 rounded-2xl border-2 px-6 py-5 text-right text-[#FAF4E4] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E6C570]/70 ${
                  stage === 'PLAYING'
                    ? 'border-[#D4AF5A] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer'
                    : currentCard.correctChoice === 'tafkheem'
                      ? 'border-[#F5DC9B] ring-4 ring-[#E6C570]/70'
                      : selectedChoice === 'tafkheem'
                        ? 'border-[#DC2626] opacity-75'
                        : 'border-[#5D87A0]/35 opacity-55'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <TafkheemRoyalEmblem className="h-14 w-14 sm:h-16 sm:w-16" />
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#F7E5AE] sm:text-3xl">التَّفْخِيم</p>
                    <p className="mt-1 text-sm font-bold text-[#D4E6F0]">
                      تغليظ الراء وامتلاء الفم بالصدى
                    </p>
                  </div>
                </div>
                <span className="hidden shrink-0 rounded-lg border border-[#F5DC9B]/35 bg-[#FAF8F5]/10 px-2.5 py-1 text-xs font-bold text-[#F5DC9B] sm:inline-block tabular-nums">
                  2
                </span>
              </button>
            </div>

            {stage === 'FEEDBACK' && (
              <div
                role="status"
                aria-live="polite"
                className={`animate-raa-enter rounded-2xl border-2 p-5 shadow-xl sm:p-6 ${
                  isCorrect
                    ? 'border-[#E6C570] bg-gradient-to-l from-[#123829] via-[#0F2F23] to-[#0B231A]'
                    : 'border-[#D46A7E] bg-gradient-to-l from-[#4A1722] via-[#3A111A] to-[#2B0C13]'
                }`}
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    {isCorrect ? (
                      <div className="animate-raa-seal flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FCEAB5] bg-gradient-to-br from-[#F7E29F] via-[#CFA246] to-[#986B19] text-[#1A1204] shadow-[0_10px_24px_-6px_rgba(230,197,112,0.65)]">
                        <CheckCircle2 className="h-9 w-9" strokeWidth={2.5} aria-hidden="true" />
                      </div>
                    ) : (
                      <div className="animate-raa-shake flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FCA5B5] bg-gradient-to-br from-[#9F1A3F] to-[#6E0E2A] text-[#FFF1F3] shadow-[0_10px_24px_-6px_rgba(190,42,78,0.65)]">
                        <Hand className="h-9 w-9" strokeWidth={2.3} aria-hidden="true" />
                      </div>
                    )}

                    <div className="space-y-2">
                      <p
                        className={`font-display text-xl font-bold sm:text-2xl ${
                          isCorrect ? 'text-[#FCEAB5]' : 'text-[#FFD1DA]'
                        }`}
                      >
                        {isCorrect
                          ? 'إجابة صحيحة — أحسنت!'
                          : `تمهّل! الصواب هو ${currentCard.correctChoice === 'tarqeeq' ? 'الترقيق' : 'التفخيم'}`}
                      </p>

                      <p className="text-base font-bold text-[#FAF8F5]">
                        الحكم: {currentCard.verdictBadge} · {currentCard.rulingTitle}
                      </p>

                      <p className="max-w-3xl text-base leading-[1.85] text-[#EDF2EE]">
                        {currentCard.justification}
                      </p>

                      <p className="text-xs font-bold text-[#D5E6F0]/80">
                        تم تسجيل هذه الكلمة في سجلّك ولن تتكرر مجدداً في الاختبار.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-col sm:items-stretch">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#FCEAB5] bg-gradient-to-b from-[#F5DD9B] to-[#CFA246] px-6 py-2.5 text-base font-bold text-[#1A1204] shadow-md transition-transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{currentIndex + 1 >= deck.length ? 'عرض النتيجة النهائية' : 'الكلمة التالية'}</span>
                      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <a
                      href={EASYQURAN_REFERENCE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#FAF8F5]/30 bg-[#FAF8F5]/10 px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:bg-[#FAF8F5]/20 whitespace-nowrap"
                    >
                      <ExternalLink className="h-4 w-4 text-[#F5DC9B]" aria-hidden="true" />
                      <span>فتح في EasyQuran</span>
                    </a>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-[#D4AF5A]/22 pt-4">
              <button
                type="button"
                aria-expanded={showRuleReminder}
                onClick={() => setShowRuleReminder((prev) => !prev)}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#E6C570] hover:text-[#FCEAB5] cursor-pointer"
              >
                {showRuleReminder ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>تذكير بالقاعدة الأساسية والتنبيه عند ورش</span>
              </button>

              {showRuleReminder && (
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
                  <div className="rounded-xl border border-[#D4AF5A]/28 bg-[#0B1C28] p-4">
                    <p className="text-sm font-bold text-[#F5DC9B]">القاعدة الأساسية</p>
                    <p className="mt-1.5 text-sm leading-[1.8] text-[#E6EEF2]">
                      يرقّق ورش الراء المفتوحة أو المضمومة إذا سبقتها كسرة لازمة متصلة بها أو ياء ساكنة في الكلمة نفسها، ويُستثنى ما بعده حرف استعلاء في كلمة واحدة، والأسماء الأعجمية، والمكرّر بشروطها.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D4AF5A]/28 bg-[#0B1C28] p-4">
                    <p className="text-sm font-bold text-[#A7F3C6]">التطبيق العملي</p>
                    <p className="mt-1.5 text-sm leading-[1.8] text-[#E6EEF2]">
                      راقب تمييز اللون الأزرق الغامق في صفحات المصحف الملوّن لتفريق الراء المفخمة عن المرقّقة أثناء التطبيق العملي.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5989B]/35 bg-[#2A141B] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#FCD4B8]">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>تنبيه</span>
                    </p>
                    <p className="mt-1.5 text-sm leading-[1.8] text-[#FAF0F2]">
                      احذر من ترقيق الراءات المستثناة أو تفخيم الراء المرقّقة عند مجاورتها لألف ممالة أو مقلّلة.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* End-of-Round Summary (Read-only Review — NEVER re-tests already answered words) */}
        {stage === 'SUMMARY' && (
          <div className="animate-raa-enter relative mx-auto mt-6 max-w-4xl space-y-6 py-4 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#FCEAB5] bg-gradient-to-br from-[#F7E29F] via-[#CFA246] to-[#986B19] text-[#1A1204] shadow-[0_14px_34px_-10px_rgba(230,197,112,0.75)]">
              <Trophy className="h-10 w-10" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold text-[#E6C570]">اكتملت الجولة — كل كلمة اختُبرت مرة واحدة فقط</p>
              <h3 className="font-display text-3xl font-bold text-[#FAF8F5] sm:text-4xl">
                {rankLabel}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#D4AF5A]/35 bg-[#153447] p-5">
                <p className="text-sm font-bold text-[#D5E6F0]">النتيجة النهائية</p>
                <p className="mt-2 font-display text-4xl font-bold text-[#F5DC9B] tabular-nums">
                  {score} / {deck.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#D4AF5A]/35 bg-[#153447] p-5">
                <p className="text-sm font-bold text-[#D5E6F0]">نسبة الإتقان</p>
                <p className="mt-2 font-display text-4xl font-bold text-[#A7F3C6] tabular-nums">
                  {accuracyPercent}%
                </p>
              </div>
              <div className="rounded-xl border border-[#D4AF5A]/35 bg-[#153447] p-5">
                <p className="text-sm font-bold text-[#D5E6F0]">أطول سلسلة صحيحة</p>
                <p className="mt-2 font-display text-4xl font-bold text-[#FCEAB5] tabular-nums">
                  {maxStreak}
                </p>
              </div>
            </div>

            {missedCards.length > 0 && (
              <div className="rounded-2xl border border-[#E5989B]/40 bg-[#2C131A] p-5 text-right">
                <p className="mb-3 text-base font-bold text-[#FFD1DA]">
                  كلمات للمراجعة والقراءة فقط ({missedCards.length} — لا يُعاد اختبارها):
                </p>
                <div className="divide-y divide-[#FAF8F5]/12">
                  {missedCards.map((row) => (
                    <div key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`${row.isKfgqpcWarsh ? 'font-warsh' : 'font-quran'} text-2xl font-bold text-[#F5DC9B]`}>
                            {row.exampleWord}
                          </span>
                          <span className="text-sm font-bold text-[#FFD1DA]">
                            {row.correctChoice === 'tarqeeq' ? 'الترقيق' : 'التفخيم'} · {row.verdictBadge}
                          </span>
                        </div>
                        <p className="max-w-2xl text-sm leading-[1.8] text-[#F2E9EC]">
                          {row.justification}
                        </p>
                      </div>
                      <a
                        href={EASYQURAN_REFERENCE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF5A]/60 bg-[#123447] px-3 py-1.5 text-sm font-bold text-[#F5DC9B]"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        <span>EasyQuran</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {remainingInScopeCount > 0 ? (
                <button
                  type="button"
                  onClick={() => startFreshDeck(sourcePool, shuffleMode, testedKeysRef.current)}
                  className="luxe-gold-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl border-2 border-[#FCEAB5] px-7 py-3 text-base font-bold text-[#1C1303] cursor-pointer tabular-nums"
                >
                  <span>تابع الكلمات الجديدة ({remainingInScopeCount})</span>
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleLoadPrescribedGroup('all-prescribed')}
                  className="luxe-gold-btn inline-flex min-h-[50px] items-center gap-2 rounded-xl border-2 border-[#FCEAB5] px-7 py-3 text-base font-bold text-[#1C1303] cursor-pointer"
                >
                  <span>جميع السور المقررة (كلمات جديدة دون تكرار)</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
