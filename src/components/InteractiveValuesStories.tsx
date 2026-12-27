import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Compass,
  Crown,
  Gift,
  HeartHandshake,
  HelpCircle,
  Loader2,
  MessageCircleHeart,
  Printer,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  INTERACTIVE_VALUE_STORIES,
  type InteractiveValueStory,
  type ValueStoryIconKey,
  type ValueStoryStageKey,
} from '../data/interactiveValuesStories';
import {
  loadValuesLearnerNameSync,
  loadValuesProgressSync,
  saveValuesLearnerName,
  saveValuesProgress,
  type ValuesStoriesProgressMap,
  type ValuesStoryProgressEntry,
} from '../services/offlineStore';
import {loadWarshSurah, type WarshSurahAyah} from '../utils/warshRaaAnalyzer';
import {loadWarshMuyassarSurah, type WarshTafsirAyah} from '../utils/warshTafsirLoader';
import {AyahEndRosette, ColoredWarshText} from './ColoredWarshText';
import {WeeklyPledgeNotebook} from './WeeklyPledgeNotebook';

interface InteractiveValuesStoriesProps {
  onOpenSurah: (surahNumber: number) => void;
}

type StoryStep = 1 | 2 | 3 | 4;
type StageFilter = 'all' | ValueStoryStageKey;
type StoryStatusFilter = 'all' | 'not_started' | 'in_progress' | 'completed';
type HubView = 'stories' | 'notebook';

function pickBestArabicVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('ar-ma')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ar'))
  );
}

const STORY_STEPS: Array<{step: StoryStep; shortTitle: string}> = [
  {step: 1, shortTitle: 'الحكاية والقرار'},
  {step: 2, shortTitle: 'النور القرآني'},
  {step: 3, shortTitle: 'سؤالا التدبّر'},
  {step: 4, shortTitle: 'العهد والبطاقة'},
];

const STAGE_FILTERS: Array<{id: StageFilter; label: string}> = [
  {id: 'all', label: 'كل المستويات (8)'},
  {id: 'grade4', label: 'الرابع ابتدائي'},
  {id: 'grade5', label: 'الخامس ابتدائي'},
  {id: 'grade6', label: 'السادس ابتدائي'},
];

function StoryIcon({
  iconKey,
  className,
}: {
  iconKey: ValueStoryIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'heart':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'scale':
      return <Scale className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'hand':
      return <Gift className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
  }
}

function isStoryComplete(
  story: InteractiveValueStory,
  entry: ValuesStoryProgressEntry | undefined,
): boolean {
  if (!entry) return false;
  const hasDecision = Boolean(entry.decisionId);
  const allQuestionsAnswered = story.questions.every((q) => Boolean(entry.answers[q.id]));
  const hasPledge = entry.checkedPledges.length > 0;
  return hasDecision && allQuestionsAnswered && hasPledge;
}

function getStoryStatus(
  story: InteractiveValueStory,
  entry: ValuesStoryProgressEntry | undefined,
): 'not_started' | 'in_progress' | 'completed' {
  if (!entry) return 'not_started';
  if (isStoryComplete(story, entry)) return 'completed';
  if (
    entry.decisionId ||
    Object.keys(entry.answers).length > 0 ||
    entry.checkedPledges.length > 0
  ) {
    return 'in_progress';
  }
  return 'not_started';
}

function formatArabicDate(iso: string | undefined): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function InteractiveValuesStories({onOpenSurah}: InteractiveValuesStoriesProps) {
  const [progressMap, setProgressMap] = useState<ValuesStoriesProgressMap>(() =>
    loadValuesProgressSync(),
  );
  const [hubView, setHubView] = useState<HubView>('stories');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StoryStatusFilter>('all');
  const [storySearch, setStorySearch] = useState('');
  const [selectedStoryId, setSelectedStoryId] = useState<string>(
    INTERACTIVE_VALUE_STORIES[0].id,
  );
  const [activeStep, setActiveStep] = useState<StoryStep>(1);
  const [confirmResetStory, setConfirmResetStory] = useState(false);
  const [learnerName, setLearnerName] = useState<string>(() => loadValuesLearnerNameSync());
  const [showGrandCert, setShowGrandCert] = useState(false);

  // Live verified Warsh ayah(s) & Al-Tafsir Al-Muyassar loaded from offline cache
  const [linkedAyahData, setLinkedAyahData] = useState<{
    surahNumber: number;
    ayahs: WarshSurahAyah[];
    tafsir: WarshTafsirAyah | null;
    source: string;
  } | null>(null);
  const [loadingLinkedAyah, setLoadingLinkedAyah] = useState(false);
  const [ayahLoadError, setAyahLoadError] = useState(false);
  const [ayahLoadNonce, setAyahLoadNonce] = useState(0);

  // Optional browser Arabic Read-Aloud for the story text
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const filteredStories = useMemo(() => {
    const q = storySearch.trim();
    return INTERACTIVE_VALUE_STORIES.filter((s) => {
      if (stageFilter !== 'all' && s.stageKey !== stageFilter) return false;
      if (statusFilter !== 'all' && getStoryStatus(s, progressMap[s.id]) !== statusFilter) {
        return false;
      }
      if (q && !s.title.includes(q) && !s.surahName.includes(q) && !s.badgeTitle.includes(q)) {
        return false;
      }
      return true;
    });
  }, [stageFilter, statusFilter, storySearch, progressMap]);

  const activeStory = useMemo(
    () =>
      INTERACTIVE_VALUE_STORIES.find((s) => s.id === selectedStoryId) ??
      INTERACTIVE_VALUE_STORIES[0],
    [selectedStoryId],
  );

  // Load real Warsh verse(s) + authentic Muyassar tafsir whenever story changes
  useEffect(() => {
    let alive = true;
    stopSpeech();
    setLoadingLinkedAyah(true);
    setAyahLoadError(false);
    setLinkedAyahData(null);

    Promise.all([
      loadWarshSurah(activeStory.surahNumber),
      loadWarshMuyassarSurah(activeStory.surahNumber),
    ])
      .then(([surahData, tafsirData]) => {
        if (!alive) return;
        const matchedAyahs = surahData.ayahs.filter((a) =>
          activeStory.linkedAyahs.includes(a.a),
        );
        const firstAyahNo = activeStory.linkedAyahs[0];
        const matchedTafsir =
          tafsirData?.ayahs.find((t) => t.a === firstAyahNo) ?? null;

        setLinkedAyahData({
          surahNumber: activeStory.surahNumber,
          ayahs: matchedAyahs,
          tafsir: matchedTafsir,
          source: tafsirData?.source ?? 'التفسير الميسّر (مجمع الملك فهد)',
        });
        setLoadingLinkedAyah(false);
      })
      .catch(() => {
        if (alive) {
          setLinkedAyahData(null);
          setAyahLoadError(true);
          setLoadingLinkedAyah(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [activeStory, ayahLoadNonce, stopSpeech]);

  const activeEntry: ValuesStoryProgressEntry = progressMap[activeStory.id] ?? {
    answers: {},
    checkedPledges: [],
    updatedAt: '',
  };

  const completedCount = useMemo(
    () =>
      INTERACTIVE_VALUE_STORIES.filter((story) =>
        isStoryComplete(story, progressMap[story.id]),
      ).length,
    [progressMap],
  );

  const activePledgesTotalCount = useMemo(
    () =>
      INTERACTIVE_VALUE_STORIES.reduce(
        (sum, story) => sum + (progressMap[story.id]?.checkedPledges.length ?? 0),
        0,
      ),
    [progressMap],
  );

  const correctAnswersInStory = useMemo(() => {
    let score = 0;
    for (const q of activeStory.questions) {
      const chosenId = activeEntry.answers[q.id];
      const opt = q.options.find((o) => o.id === chosenId);
      if (opt?.isCorrect) score++;
    }
    return score;
  }, [activeStory, activeEntry.answers]);

  const updateStoryEntry = (
    story: InteractiveValueStory,
    updater: (prev: ValuesStoryProgressEntry) => ValuesStoryProgressEntry,
  ) => {
    setProgressMap((prevMap) => {
      const prevEntry: ValuesStoryProgressEntry = prevMap[story.id] ?? {
        answers: {},
        checkedPledges: [],
        updatedAt: new Date().toISOString(),
      };
      const nextRaw = updater(prevEntry);
      const completed = isStoryComplete(story, nextRaw);
      const nextEntry: ValuesStoryProgressEntry = {
        ...nextRaw,
        completedAt: completed
          ? prevEntry.completedAt ?? new Date().toISOString()
          : undefined,
        updatedAt: new Date().toISOString(),
      };
      const nextMap = {...prevMap, [story.id]: nextEntry};
      void saveValuesProgress(nextMap);
      return nextMap;
    });
  };

  const handleSelectStory = (storyId: string) => {
    setSelectedStoryId(storyId);
    setActiveStep(1);
    setHubView('stories');
    setConfirmResetStory(false);
    setShowGrandCert(false);
    stopSpeech();
  };

  const handleReadAloud = () => {
    if (!speechSupported) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    try {
      const text = `${activeStory.title}. ${activeStory.openingScene}. ${activeStory.decisionPrompt}`;
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickBestArabicVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = 'ar-SA';
      }
      utterance.rate = 0.92;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    } catch {
      setIsSpeaking(false);
    }
  };

  const handleSelectDecision = (optionId: string) => {
    updateStoryEntry(activeStory, (prev) => ({...prev, decisionId: optionId}));
  };

  const handleSelectAnswer = (questionId: string, optionId: string) => {
    updateStoryEntry(activeStory, (prev) => ({
      ...prev,
      answers: {...prev.answers, [questionId]: optionId},
    }));
  };

  const handleTogglePledge = (pledgeId: string) => {
    updateStoryEntry(activeStory, (prev) => {
      const exists = prev.checkedPledges.includes(pledgeId);
      return {
        ...prev,
        checkedPledges: exists
          ? prev.checkedPledges.filter((id) => id !== pledgeId)
          : [...prev.checkedPledges, pledgeId],
      };
    });
  };

  const handleUpdateReflection = (note: string) => {
    updateStoryEntry(activeStory, (prev) => ({...prev, reflectionNote: note}));
  };

  const handleUpdateLearnerName = (nextName: string) => {
    setLearnerName(nextName);
    saveValuesLearnerName(nextName);
  };

  const handleResetActiveStory = () => {
    stopSpeech();
    setProgressMap((prevMap) => {
      const nextMap = {...prevMap};
      delete nextMap[activeStory.id];
      void saveValuesProgress(nextMap);
      return nextMap;
    });
    setConfirmResetStory(false);
    setActiveStep(1);
  };

  const handleNextStory = () => {
    const idx = INTERACTIVE_VALUE_STORIES.findIndex((s) => s.id === activeStory.id);
    const nextStory =
      INTERACTIVE_VALUE_STORIES[(idx + 1) % INTERACTIVE_VALUE_STORIES.length];
    handleSelectStory(nextStory.id);
  };

  const activeStatus = getStoryStatus(activeStory, progressMap[activeStory.id]);
  const selectedDecision = activeStory.decisionOptions.find(
    (o) => o.id === activeEntry.decisionId,
  );
  const progressPct = Math.round(
    (completedCount / INTERACTIVE_VALUE_STORIES.length) * 100,
  );

  const stepCompletion: Record<StoryStep, boolean> = {
    1: Boolean(activeEntry.decisionId),
    2: Boolean(linkedAyahData),
    3: activeStory.questions.every((q) => Boolean(activeEntry.answers[q.id])),
    4: activeEntry.checkedPledges.length > 0,
  };

  return (
    <div className="rounded-2xl border border-[#C5A059]/35 bg-[#FFFFFF] p-5 sm:p-6 space-y-6">
      {/* Header & Overall Progress Summary */}
      <div className="flex flex-col gap-5 border-b border-[#3D4836]/15 pb-5 lg:flex-row lg:items-center lg:justify-between print:hidden">
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#8A6826]">
            <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
            <span>الركن الرابع · قصص تفاعلية موثقة برواية ورش عن نافع · دون إنترنت</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-[#22291E] sm:text-3xl">
            القيم الأخلاقية والقصص الإسلامية
          </h2>
          <p className="max-w-xl text-xs leading-relaxed text-[#4B5544] sm:text-sm">
            8 رحلات قصصية قصيرة تربط القيم اليومية بآيات السور المقرّرة (الرابع–السادس ابتدائي)، مع تدبّر وتطبيق أسبوعي وبطاقة إنجاز.
          </p>
        </div>

        <div className="min-w-[260px] max-w-md rounded-xl border border-[#C5A059]/45 bg-[#FAF5E8] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#3D4836] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
              <span>مسار الشارات القرآنية</span>
            </span>
            <span className="text-[#6E4D12]">
              {completedCount} / {INTERACTIVE_VALUE_STORIES.length} مكتملة
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6DFCE]">
            <div
              className="h-full rounded-full bg-[#1F8A4C] transition-all duration-300"
              style={{width: `${progressPct}%`}}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {INTERACTIVE_VALUE_STORIES.map((story) => {
              const done = isStoryComplete(story, progressMap[story.id]);
              return (
                <button
                  key={`badge-${story.id}`}
                  type="button"
                  onClick={() => handleSelectStory(story.id)}
                  title={`انتقل إلى قصة: ${story.title}`}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    done
                      ? 'border-[#1F8A4C]/55 bg-[#EBF4EE] text-[#145831]'
                      : 'border-[#3D4836]/15 bg-[#FFFFFF] text-[#6B7364] hover:border-[#C5A059]'
                  }`}
                >
                  <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{story.badgeTitle}</span>
                </button>
              );
            })}
          </div>
          {completedCount === INTERACTIVE_VALUE_STORIES.length && (
            <button
              type="button"
              onClick={() => setShowGrandCert((prev) => !prev)}
              className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#3D4836] px-3 py-1.5 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer"
            >
              <Trophy className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
              <span>{showGrandCert ? 'إخفاء الوسام الشامل' : 'عرض وسام القيم القرآنية الشامل'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Grand All-8-Stories Master Certificate (shown when all 8 stories are completed) */}
      {showGrandCert && completedCount === INTERACTIVE_VALUE_STORIES.length && (
        <div className="rounded-2xl border-2 border-[#C5A059] bg-gradient-to-b from-[#FFFDF7] via-[#FAF1DA] to-[#F3E4BC] p-6 sm:p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#3D4836] text-[#F5DF9D]">
            <Trophy className="h-8 w-8" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#8A6826]">
              وسام التميّز التربوي — منصة باب الخير لتعليم القرآن الكريم
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#22291E]">
              وسام القيم القرآنية الشامل (8 / 8 شارات)
            </h3>
            <p className="text-base font-bold text-[#3D4836]">
              {learnerName.trim()
                ? `يُمنح بكل فخر وتقدير إلى المتعلّم: ${learnerName.trim()}`
                : 'يُمنح بكل فخر وتقدير لإتمام جميع رحلات القيم الأخلاقية الثمانية'}
            </p>
          </div>
          <div className="mx-auto grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
            {INTERACTIVE_VALUE_STORIES.map((s) => (
              <div
                key={`grand-${s.id}`}
                className="flex items-center justify-center gap-1 rounded-lg border border-[#1F8A4C]/40 bg-white/90 px-2.5 py-2 text-xs font-bold text-[#145831]"
              >
                <Award className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" aria-hidden="true" />
                <span className="truncate">{s.badgeTitle}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#3D4836] px-5 py-2 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>طباعة الوسام الشامل</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGrandCert(false)}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[#3D4836]/25 bg-white px-4 py-2 text-xs font-bold text-[#3D4836] hover:bg-[#FAF8F5] cursor-pointer"
            >
              العودة للقصص
            </button>
          </div>
        </div>
      )}

      {/* Hub Mode Switcher: Stories Library vs Weekly Habit Notebook */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex overflow-hidden rounded-xl border border-[#3D4836]/20 bg-[#FAF8F5] p-1">
          <button
            type="button"
            onClick={() => setHubView('stories')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer transition-colors sm:text-sm ${
              hubView === 'stories'
                ? 'bg-[#3D4836] text-[#F5DF9D]'
                : 'text-[#333D2D] hover:bg-[#EFEBE2]'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>مكتبة القصص (8)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setHubView('notebook');
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer transition-colors sm:text-sm tabular-nums ${
              hubView === 'notebook'
                ? 'bg-[#1F8A4C] text-[#FFFFFF]'
                : 'text-[#333D2D] hover:bg-[#EFEBE2]'
            }`}
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>مفكرة العهود الأسبوعية ({activePledgesTotalCount})</span>
          </button>
        </div>

        {/* Search + Grade & Status Filter Chips (shown in stories view) */}
        {hubView === 'stories' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7364]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={storySearch}
                onChange={(e) => setStorySearch(e.target.value)}
                placeholder="ابحث عن قصة أو سورة..."
                aria-label="بحث في قصص القيم"
                className="min-h-[34px] w-44 rounded-lg border border-[#3D4836]/20 bg-[#FAF8F5] pr-8 pl-2.5 text-xs font-bold text-[#22291E] placeholder:text-[#6B7364] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            {STAGE_FILTERS.map((f) => {
              const active = stageFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStageFilter(f.id)}
                  className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#C5A059] bg-[#FBF3DC] text-[#6E4D12]'
                      : 'border-[#3D4836]/15 bg-[#FFFFFF] text-[#4B5544] hover:border-[#C5A059]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}

            <select
              aria-label="تصفية القصص حسب الحالة"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StoryStatusFilter)}
              className="min-h-[34px] rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold text-[#3D4836] cursor-pointer focus:border-[#C5A059] focus:outline-none"
            >
              <option value="all">كل الحالات</option>
              <option value="not_started">جديدة</option>
              <option value="in_progress">قيد التدبّر</option>
              <option value="completed">مكتملة</option>
            </select>
          </div>
        )}
      </div>

      {/* VIEW A: Weekly Habit Pledge Notebook */}
      {hubView === 'notebook' && (
        <WeeklyPledgeNotebook
          progressMap={progressMap}
          onJumpToStory={(storyId) => {
            handleSelectStory(storyId);
            setActiveStep(4);
          }}
        />
      )}

      {/* VIEW B: Stories Library + Guided 4-Step Interactive Reader */}
      {hubView === 'stories' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Story Cards Sidebar */}
          <div className="flex flex-col gap-2.5 lg:col-span-4 print:hidden">
            {filteredStories.length === 0 && (
              <div className="rounded-xl border border-dashed border-[#3D4836]/25 bg-[#FAF8F5] p-5 text-center text-xs font-bold text-[#4B5544]">
                لا توجد قصص مطابقة للبحث أو التصفية الحالية.
              </div>
            )}
            {filteredStories.map((story) => {
              const isActive = story.id === activeStory.id;
              const st = getStoryStatus(story, progressMap[story.id]);
              return (
                <button
                  key={`story-card-${story.id}`}
                  type="button"
                  onClick={() => handleSelectStory(story.id)}
                  className={`group rounded-xl border p-3.5 text-right transition-all cursor-pointer ${
                    isActive
                      ? 'border-[#3D4836] bg-[#3D4836] text-[#FAF8F5] shadow-sm'
                      : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#C5A059]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#FFFFFF]"
                      style={{
                        backgroundColor: isActive ? '#C5A059' : story.accentHex,
                        color: isActive ? '#22291E' : '#FFFFFF',
                      }}
                    >
                      <StoryIcon iconKey={story.iconKey} className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-bold tabular-nums ${
                            isActive ? 'text-[#F5DF9D]' : 'text-[#8A6826]'
                          }`}
                        >
                          {story.index} · {story.surahName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                            st === 'completed'
                              ? isActive
                                ? 'bg-[#183824] text-[#8FF0B3]'
                                : 'bg-[#EBF4EE] text-[#145831]'
                              : st === 'in_progress'
                                ? isActive
                                  ? 'bg-[#5E400C] text-[#F5DF9D]'
                                  : 'bg-[#FBF3DC] text-[#6E4D12]'
                                : isActive
                                  ? 'bg-[#2A3325] text-[#DCE0D7]'
                                  : 'bg-[#EFECE4] text-[#5C6455]'
                          }`}
                        >
                          {st === 'completed' ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              <span>مكتملة</span>
                            </>
                          ) : st === 'in_progress' ? (
                            <>
                              <CircleDot className="h-3 w-3" aria-hidden="true" />
                              <span>قيد التدبّر</span>
                            </>
                          ) : (
                            <span>جديدة</span>
                          )}
                        </span>
                      </div>
                      <span className="mt-1 block truncate text-sm font-bold">
                        {story.title}
                      </span>
                      <span
                        className={`mt-0.5 block text-[11px] ${
                          isActive ? 'text-[#E5E0D5]' : 'text-[#4B5544]'
                        }`}
                      >
                        {story.stageShortLabel}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Guided 4-Step Story Workspace */}
          <div className="rounded-2xl border border-[#CFA246]/40 bg-[#FAF8F5] p-5 sm:p-6 lg:col-span-8 space-y-5">
            {/* Story Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D4836]/12 pb-4 print:hidden">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[#FFFFFF]"
                  style={{backgroundColor: activeStory.accentHex}}
                >
                  <StoryIcon iconKey={activeStory.iconKey} className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1D5B79]">
                    {activeStory.educationalStage} · {activeStory.ayahAnchor}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-[#22291E] sm:text-2xl">
                    {activeStory.title}
                  </h3>
                </div>
              </div>

              {activeStatus !== 'not_started' &&
                (confirmResetStory ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2410C]/40 bg-[#FFF7ED] px-2.5 py-1">
                    <span className="text-[11px] font-bold text-[#9A3412]">إعادة القصة؟</span>
                    <button
                      type="button"
                      onClick={handleResetActiveStory}
                      className="min-h-[26px] rounded-md bg-[#C2410C] px-2 text-[11px] font-bold text-white cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetStory(false)}
                      className="min-h-[26px] rounded-md border border-[#3D4836]/20 bg-white px-2 text-[11px] font-bold text-[#3D4836] cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetStory(true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إعادة القصة</span>
                  </button>
                ))}
            </div>

            {/* Horizontal 4-Step Guided Progress Stepper */}
            <div
              role="tablist"
              aria-label="مراحل القصة التفاعلية"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4 print:hidden"
            >
              {STORY_STEPS.map(({step, shortTitle}) => {
                const isCurrent = activeStep === step;
                const isDone = stepCompletion[step];
                return (
                  <button
                    key={`step-${step}`}
                    role="tab"
                    type="button"
                    aria-selected={isCurrent}
                    onClick={() => {
                      stopSpeech();
                      setActiveStep(step);
                    }}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer transition-colors tabular-nums ${
                      isCurrent
                        ? 'border-[#3D4836] bg-[#3D4836] text-[#F5DF9D]'
                        : isDone
                          ? 'border-[#1F8A4C]/45 bg-[#EBF4EE] text-[#145831] hover:border-[#1F8A4C]'
                          : 'border-[#3D4836]/15 bg-[#FFFFFF] text-[#4B5544] hover:border-[#C5A059]'
                    }`}
                  >
                    {isDone && !isCurrent ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" aria-hidden="true" />
                    ) : (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
                        {step}
                      </span>
                    )}
                    <span className="truncate">{shortTitle}</span>
                  </button>
                );
              })}
            </div>

            {/* STEP 1: Story Scene + Optional Audio Read-Aloud + Decision */}
            {activeStep === 1 && (
              <div className="space-y-4 rounded-xl border border-[#CFA246]/35 bg-[#FFFFFF] p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#8A6826]">
                    المرحلة 1 · المشهد القصصي ولحظة القرار
                  </p>
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleReadAloud}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                        isSpeaking
                          ? 'border-[#630E13] bg-[#630E13] text-[#FBF1DC]'
                          : 'border-[#C5A059]/60 bg-[#FAF5E8] text-[#6E4D12] hover:bg-[#FBF3DC]'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>إيقاف القراءة</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>استمع للقصة</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-[#CFA246]/25 bg-[#FFFDF7] p-4 sm:p-5">
                  <p className="text-base leading-[2] font-medium text-[#1F271B]">
                    {activeStory.openingScene}
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <p className="text-sm font-bold text-[#3D4836]">
                    {activeStory.decisionPrompt}
                  </p>

                  <div className="grid grid-cols-1 gap-2.5">
                    {activeStory.decisionOptions.map((opt) => {
                      const chosen = activeEntry.decisionId === opt.id;
                      const classes = chosen
                        ? opt.isBest
                          ? 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                          : 'border-[#C5A059] bg-[#FBF3DC] text-[#6E4D12]'
                        : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#C5A059]';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectDecision(opt.id)}
                          className={`rounded-xl border px-4 py-3 text-right text-sm font-bold leading-relaxed transition-colors cursor-pointer ${classes}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {selectedDecision && (
                    <div
                      className={`rounded-xl border p-4 text-xs leading-relaxed font-bold sm:text-sm ${
                        selectedDecision.isBest
                          ? 'border-[#1F8A4C]/45 bg-[#EBF4EE] text-[#145831]'
                          : 'border-[#C5A059]/60 bg-[#FBF3DC] text-[#6E4D12]'
                      }`}
                    >
                      {selectedDecision.feedback}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: Authentic Verified Warsh Verse(s) + Al-Tafsir Al-Muyassar + Family Prompt */}
            {activeStep === 2 && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#CFA246]/45 bg-[#FFFEFA] p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#8A6826]">
                      المرحلة 2 · النور القرآني ({activeStory.surahName} — رواية ورش عن نافع)
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenSurah(activeStory.surahNumber)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#3D4836] px-3.5 py-1.5 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>افتح {activeStory.surahName} واستمع إليها</span>
                    </button>
                  </div>

                  {loadingLinkedAyah && (
                    <div className="flex items-center justify-center gap-2 py-6 text-sm font-bold text-[#3D4836]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#C5A059]" aria-hidden="true" />
                      <span>جارٍ عرض الآية الموثقة برواية ورش...</span>
                    </div>
                  )}

                  {!loadingLinkedAyah && ayahLoadError && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#C5A059]/60 bg-[#FAF5E8] p-4 text-xs font-bold text-[#6E4D12]">
                      <span>تعذّر تحميل نص الآية أو التفسير مؤقتاً. تأكد من الحفظ المسبق دون إنترنت أو أعد المحاولة.</span>
                      <button
                        type="button"
                        onClick={() => setAyahLoadNonce((n) => n + 1)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#3D4836] px-3 py-1 text-xs font-bold text-[#F5DF9D] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>إعادة المحاولة</span>
                      </button>
                    </div>
                  )}

                  {!loadingLinkedAyah && linkedAyahData && linkedAyahData.ayahs.length > 0 && (
                    <div
                      dir="rtl"
                      className="rounded-xl border border-[#CFA246]/35 bg-[#FAF5E8] p-4 text-center text-[1.45rem] leading-[2.3] text-[#1A2117] sm:text-[1.7rem]"
                    >
                      {linkedAyahData.ayahs.map((ayah) => (
                        <span key={`story-ayah-${activeStory.id}-${ayah.a}`} className="inline">
                          <ColoredWarshText
                            text={ayah.t}
                            colorsEnabled={true}
                            useKfgqpcFont={true}
                          />
                          <AyahEndRosette number={ayah.a} />{' '}
                        </span>
                      ))}
                    </div>
                  )}

                  {!loadingLinkedAyah && linkedAyahData?.tafsir && (
                    <div className="rounded-xl border border-[#3D4836]/15 bg-[#FFFFFF] p-4 space-y-1.5">
                      <span className="block text-xs font-bold text-[#1D5B79]">
                        التفسير الميسّر للآية
                      </span>
                      <p className="text-sm leading-[1.9] font-medium text-[#1F271B]">
                        {linkedAyahData.tafsir.t}
                      </p>
                      <p className="pt-1 text-[11px] font-bold text-[#6B7364]">
                        المصدر: {linkedAyahData.source} · مضبوط على ترقيم آيات رواية ورش عن نافع
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#1D5B79]/30 bg-[#1D5B79] p-4 text-[#FAF8F5]">
                    <p className="text-xs font-bold text-[#F5DF9D]">
                      كيف ترتبط الآية بقصتنا؟
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#F0F7FB]">
                      {activeStory.quranConnection}
                    </p>
                  </div>
                </div>

                {/* Family Discussion Card */}
                <div className="rounded-xl border border-[#1F8A4C]/30 bg-[#F2F9F4] p-4 sm:p-5 flex items-start gap-3">
                  <MessageCircleHeart
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#1F8A4C]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#145831]">
                      حوار أسري سريع (للبيت والمائدة)
                    </p>
                    <p className="text-sm font-bold leading-relaxed text-[#1E3B28]">
                      {activeStory.familyPrompt}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Two Reflection & Practice MCQs */}
            {activeStep === 3 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#8A6826]">
                    <HelpCircle className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
                    <span>المرحلة 3 · سؤالا التدبّر والموقف العملي</span>
                  </p>
                  <span className="rounded-lg border border-[#C5A059]/45 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#3D4836] tabular-nums">
                    الإجابات الصحيحة: {correctAnswersInStory} / 2
                  </span>
                </div>

                {activeStory.questions.map((q) => {
                  const selectedOptId = activeEntry.answers[q.id];
                  const selectedOpt = q.options.find((o) => o.id === selectedOptId);
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#CFA246]/35 bg-[#FFFFFF] p-4 sm:p-5 space-y-3"
                    >
                      <p className="text-[11px] font-bold text-[#1D5B79]">{q.kindLabel}</p>
                      <p className="text-sm font-bold text-[#22291E] sm:text-base">{q.prompt}</p>
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt) => {
                          const isSelected = selectedOptId === opt.id;
                          const style = isSelected
                            ? opt.isCorrect
                              ? 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                              : 'border-[#C5A059] bg-[#FBF3DC] text-[#6E4D12]'
                            : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#1D5B79]';
                          return (
                            <button
                              key={`${q.id}-${opt.id}`}
                              type="button"
                              onClick={() => handleSelectAnswer(q.id, opt.id)}
                              className={`rounded-lg border px-4 py-2.5 text-right text-xs font-bold leading-relaxed cursor-pointer transition-colors sm:text-sm ${style}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {selectedOpt && (
                        <p
                          className={`rounded-lg border px-3.5 py-2.5 text-xs font-bold leading-relaxed ${
                            selectedOpt.isCorrect
                              ? 'border-[#1F8A4C]/40 bg-[#EBF4EE] text-[#145831]'
                              : 'border-[#C5A059]/60 bg-[#FBF3DC] text-[#6E4D12]'
                          }`}
                        >
                          {selectedOpt.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* STEP 4: Weekly Pledge Commitment + Printable Achievement Certificate */}
            {activeStep === 4 && (
              <div className="space-y-5">
                <div className="rounded-xl border border-[#CFA246]/35 bg-[#FFFFFF] p-4 sm:p-5 space-y-3 print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#8A6826]">
                      المرحلة 4 · عهدي السلوكي لهذا الأسبوع (اختر عهداً واحداً على الأقل)
                    </p>
                    <span className="text-xs font-bold text-[#1F8A4C] tabular-nums">
                      {activeEntry.checkedPledges.length} / {activeStory.weeklyPledges.length} مفعّلة
                    </span>
                  </div>

                  <div className="space-y-2">
                    {activeStory.weeklyPledges.map((pledge) => {
                      const checked = activeEntry.checkedPledges.includes(pledge.id);
                      return (
                        <label
                          key={pledge.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-sm font-bold transition-colors ${
                            checked
                              ? 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                              : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#1F8A4C]/55'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleTogglePledge(pledge.id)}
                            className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#1F8A4C]"
                          />
                          <span className="leading-relaxed">{pledge.label}</span>
                        </label>
                      );
                    })}
                  </div>

                  {activeEntry.checkedPledges.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHubView('notebook')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1F8A4C]/45 bg-[#F2F9F4] px-4 py-1.5 text-xs font-bold text-[#145831] hover:bg-[#EBF4EE] cursor-pointer"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#1F8A4C]" aria-hidden="true" />
                      <span>تابع تطبيق عهودك يومياً في مفكرة الأسبوع</span>
                    </button>
                  )}

                  {/* Optional Personal Reflection Note (Saved Offline) */}
                  <div className="space-y-1.5 border-t border-[#3D4836]/12 pt-3">
                    <label
                      htmlFor={`reflection-${activeStory.id}`}
                      className="block text-xs font-bold text-[#3D4836]"
                    >
                      تأمّل شخصي قصير (اختياري · يُحفظ على جهازك): كيف طبّقت هذه القيمة اليوم؟
                    </label>
                    <textarea
                      id={`reflection-${activeStory.id}`}
                      rows={2}
                      value={activeEntry.reflectionNote ?? ''}
                      onChange={(e) => handleUpdateReflection(e.target.value)}
                      placeholder="اكتب موقفاً طيّباً قمت به أو تنوي القيام به..."
                      className="w-full rounded-xl border border-[#3D4836]/20 bg-[#FAF8F5] px-3 py-2 text-sm text-[#22291E] placeholder:text-[#6B7364] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Moroccan Ornate Completion Card (Personalized & Printable!) */}
                {activeStatus === 'completed' ? (
                  <div className="rounded-2xl border-2 border-[#C5A059] bg-gradient-to-b from-[#FFFDF7] to-[#F7EDD4] p-6 text-center shadow-sm space-y-4">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#3D4836] text-[#F5DF9D]">
                      <Trophy className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#8A6826]">
                        بطاقة إنجاز القيمة — منصة باب الخير لتعليم القرآن الكريم
                      </p>
                      <h4 className="font-display text-2xl font-bold text-[#22291E]">
                        شارة «{activeStory.badgeTitle}»
                      </h4>
                      <p className="text-sm font-semibold text-[#3D4836]">
                        {learnerName.trim()
                          ? `أتمّ المتعلّم «${learnerName.trim()}» قصة «${activeStory.title}» المرتبطة بـ${activeStory.surahName}`
                          : `أتمّ المتعلّم قصة «${activeStory.title}» المرتبطة بـ${activeStory.surahName}`}
                      </p>
                      {activeEntry.completedAt && (
                        <p className="text-xs font-bold text-[#6E4D12]">
                          تاريخ الإنجاز: {formatArabicDate(activeEntry.completedAt)}
                        </p>
                      )}
                    </div>

                    <div className="mx-auto max-w-sm print:hidden">
                      <label htmlFor="values-learner-name" className="mb-1 block text-[11px] font-bold text-[#6E4D12]">
                        اسم المتعلّم على البطاقة (اختياري للطباعة):
                      </label>
                      <input
                        id="values-learner-name"
                        type="text"
                        value={learnerName}
                        onChange={(e) => handleUpdateLearnerName(e.target.value)}
                        placeholder="أدخل اسمك أو اسم طفلك..."
                        className="min-h-[38px] w-full rounded-lg border border-[#C5A059]/60 bg-white px-3 text-center text-sm font-bold text-[#22291E] placeholder:text-[#7A8172] focus:border-[#3D4836] focus:outline-none"
                      />
                    </div>

                    <div className="mx-auto max-w-md rounded-xl border border-[#CFA246]/45 bg-[#FFFFFF] p-3.5 text-right space-y-1.5">
                      <p className="text-[11px] font-bold text-[#145831]">
                        العهد الأسبوعي الذي التزمت به:
                      </p>
                      {activeStory.weeklyPledges
                        .filter((p) => activeEntry.checkedPledges.includes(p.id))
                        .map((p) => (
                          <p key={`cert-${p.id}`} className="flex items-start gap-2 text-xs font-bold text-[#22291E]">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F8A4C]" aria-hidden="true" />
                            <span>{p.label}</span>
                          </p>
                        ))}
                      {activeEntry.reflectionNote?.trim() && (
                        <p className="mt-2 border-t border-[#3D4836]/12 pt-2 text-xs font-semibold text-[#4B5544]">
                          تأمّلي: {activeEntry.reflectionNote.trim()}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 print:hidden">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3D4836] bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#3D4836] hover:bg-[#FAF5E8] cursor-pointer"
                      >
                        <Printer className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
                        <span>طباعة البطاقة</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNextStory}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C5A059] bg-[#3D4836] px-5 py-2 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer"
                      >
                        <span>القصة التالية</span>
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#C5A059]/45 bg-[#FAF5E8] p-4 text-xs font-bold leading-relaxed text-[#6E4D12] print:hidden">
                    لإصدار بطاقة «{activeStory.badgeTitle}» القابلة للطباعة، أكمل المراحل الثلاث الأولى (اختيار القرار + سؤالا التدبّر) واختر عهداً واحداً على الأقل هنا.
                  </div>
                )}
              </div>
            )}

            {/* Step Footer Prev / Next Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D4836]/12 pt-4 print:hidden">
              <button
                type="button"
                disabled={activeStep === 1}
                onClick={() => {
                  stopSpeech();
                  setActiveStep((s) => Math.max(1, s - 1) as StoryStep);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C5A059]/55 bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#3D4836] hover:bg-[#FAF6EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
                <span>المرحلة السابقة</span>
              </button>

              <span className="text-xs font-bold text-[#5E400C] tabular-nums">
                مرحلة {activeStep} من 4
              </span>

              {activeStep < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setActiveStep((s) => Math.min(4, s + 1) as StoryStep);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#3D4836] bg-[#3D4836] px-4 py-2 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer"
                >
                  <span>المرحلة التالية</span>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextStory}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C5A059] bg-[#C5A059] px-4 py-2 text-xs font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer"
                >
                  <span>القصة التالية</span>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
