import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  Mic,
  Palette,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {type ReactNode, useCallback, useEffect, useMemo, useState} from 'react';
import {
  EASYQURAN_REFERENCE_URL,
  PRESCRIBED_SURAH_NUMBERS_SET,
  TAJWEED_28_RULES,
  TAJWEED_28_RULES_CATEGORIES,
  TAJWEED_COLOR_FAMILIES,
  TAJWEED_COLOR_RULES,
  TAJWEED_MODULES,
  type TajweedRuleCategoryId,
  TAJWEED_WAQF_PRINCIPLE,
  WARSH_ONLY_USUL_RULES,
  WARSH_USUL_CATEGORIES,
  type WarshUsulCategoryId,
} from '../data/platformData';
import {
  loadTajweedLabProgressSync,
  saveTajweedLabProgress,
  type TajweedLabProgressState,
} from '../services/offlineStore';
import {
  mapColorRuleIdToTokenKind,
  mapRuleCategoryToTokenKind,
  mapWarshUsulCategoryToTokenKind,
  resolveSurahNumberByName,
} from '../utils/tajweedNavigation';
import {loadTestedWordKeys} from '../utils/warshRaaAnalyzer';
import type {TajweedTokenKind} from '../utils/warshTajweedColorizer';
import type {ColoredMushafFocusRequest} from './AllSurahsTajweedBrowser';
import {EasyQuranHub} from './EasyQuranHub';
import {EasyQuranQRCode} from './EasyQuranQRCode';
import {Grade6RaaWarshLab} from './Grade6RaaWarshLab';
import {MakharijInteractiveMap} from './MakharijInteractiveMap';

interface TajweedOfficialLabProps {
  levelTabsNode?: ReactNode;
  onJumpToCurriculumsTab: () => void;
  onOpenSurahInReader?: (surahNo: number) => void;
}

type LabSectionTab = 'colors' | 'raa-grade6' | 'makharij' | 'warsh-usul' | 'appendix' | 'quiz';

interface QuizQuestion {
  id: string;
  question: string;
  swatchHex?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const BEAT_PACE_OPTIONS: ReadonlyArray<{ms: 400 | 550 | 750; label: string}> = [
  {ms: 750, label: 'تحقيق بطيء'},
  {ms: 550, label: 'معتدل'},
  {ms: 400, label: 'حدر سريع'},
];

const TAJWEED_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'ما مقدار المدّ الذي يرمز إليه اللون الأحمر القاني في مصحف التجويد؟',
    swatchHex: '#9F1A58',
    options: ['حركتان طبيعياً', '6 حركات لزوماً', 'بلا مدّ (إسقاط النطق)', 'غنة حركتان'],
    correctIndex: 1,
    explanation:
      'يرمز الأحمر القاني إلى المد المشبع اللازم بمقدار 6 حركات (اللازم بأنواعه، مد الفرق، والصلة الكبرى عند ورش).',
  },
  {
    id: 'q2',
    question: 'أي حكم من أحكام التجويد يرمز إليه اللون الأخضر في المصحف؟',
    swatchHex: '#1F8A4C',
    options: ['القلقلة', 'الإدغام بلا غنة', 'الإخفاء ومواقع الغنة (حركتان)', 'التفخيم'],
    correctIndex: 2,
    explanation:
      'اللون الأخضر يميز مواضع الغنة الخارجة من الخيشوم بمقدار حركتين: الإخفاء، الإدغام بغنة، القلب، والمشددتين.',
  },
  {
    id: 'q3',
    question: 'ما الحروف التي يرمز إليها اللون الأزرق الفاتح (القلقلة) عند السكون أو الوقف؟',
    swatchHex: '#25A4C7',
    options: ['خ، ص، ض، غ، ط، ق، ظ', 'ق، ط، ب، ج، د', 'ي، ر، م، ل، و، ن', 'ء، هـ، ع، ح، غ، خ'],
    correctIndex: 1,
    explanation: 'حروف القلقلة الخمسة مجموعة في عبارة (قطب جد)، وتظهر باللون الأزرق الفاتح.',
  },
  {
    id: 'q4',
    question: 'علامَ يدل اللون الرمادي في صفحات مصحف التجويد الملوّن؟',
    swatchHex: '#7A8580',
    options: [
      'اللام الشمسية وما لا يُلفظ والإدغام الكامل بلا غنة',
      'المد العارض للسكون (2 / 4 / 6)',
      'تفخيم لام لفظ الجلالة',
      'مد اللين المهموز',
    ],
    correctIndex: 0,
    explanation:
      'يرمز الرمادي إلى الحروف المكتوبة غير الملفوظة (كاللام الشمسية وهمزة الوصل وصلاً) والحروف المدغمة بلا غنة.',
  },
  {
    id: 'q5',
    question: 'ما مقدار المدّ في المتصل والمنفصل والصلة الكبرى برواية ورش عن نافع من طريق الأزرق؟',
    swatchHex: '#D92B6B',
    options: ['حركتان فقط', '6 حركات إشباعاً وجوباً', '3 حركات فقط', 'إسقاط حرف المد'],
    correctIndex: 1,
    explanation:
      'في رواية ورش عن نافع من طريق الأزرق المعتمدة حصرياً في منصتنا يُمدّ المتصل والمنفصل والصلة الكبرى بالإشباع (6 حركات) وجهاً واحداً.',
  },
  {
    id: 'q6',
    question: 'ما مقدار مد اللين المهموز في رواية ورش عن نافع من طريق الأزرق؟',
    swatchHex: '#E07B24',
    options: ['قصر حركتين فقط', 'التوسط (4) أو الإشباع (6) حركات', 'بلا مدّ', 'غنة حركتان'],
    correctIndex: 1,
    explanation:
      'يُمدّ اللين المهموز عند ورش من طريق الأزرق بالتوسط (4 حركات) أو الإشباع (6 حركات) مع مراعاة التحريرات مع وجه البدل.',
  },
  {
    id: 'q7',
    question: 'ما الأوجه الثلاثة الجائزة في مدّ البدل عند ورش عن نافع من طريق الأزرق؟',
    swatchHex: '#C5A059',
    options: [
      'حركتان فقط',
      'القصر (2) · التوسط (4) · الإشباع (6)',
      'التوسط (4) فقط',
      'إسقاط حرف المد دائماً',
    ],
    correctIndex: 1,
    explanation:
      'يمتاز ورش من طريق الأزرق بجواز ثلاثة أوجه في مد البدل (2 أو 4 أو 6 حركات) مع التزام الوجه نفسه في القراءة.',
  },
  {
    id: 'q8',
    question: 'ما حكم الراء المفتوحة أو المضمومة إذا سبقها كسر لازم أو ياء ساكنة عند ورش؟',
    swatchHex: '#1D5B79',
    options: ['التفخيم دائماً', 'الترقيق', 'القلقلة', 'الإدغام بغنة'],
    correctIndex: 1,
    explanation:
      'يرقّق ورش الراء المفتوحة أو المضمومة إذا سُبقت بكسر لازم متصل بها أو ياء ساكنة (ما لم يأتِ بعدها حرف استعلاء أو كانت أعجمية أو مكررة).',
  },
  {
    id: 'q9',
    question: 'متى يغلّظ ورش اللام المفتوحة في غير لفظ الجلالة؟',
    swatchHex: '#0F4626',
    options: [
      'بعد حروف الإطباق (ص، ط، ظ) المفتوحة أو الساكنة',
      'بعد أي همزة',
      'بعد حروف القلقلة',
      'في أواخر كل السور',
    ],
    correctIndex: 0,
    explanation:
      'يغلّظ ورش اللام المفتوحة إذا سُبقت بصاد أو طاء أو ظاء مفتوحة أو ساكنة بشروطها المعروفة في رواية ورش.',
  },
  {
    id: 'q10',
    question: 'ما المقصود بالتقليل (الإمالة الصغرى) المميّز لرواية ورش عن نافع؟',
    swatchHex: '#7B3F8C',
    options: [
      'نطق الألف بين الفتح الخالص والإمالة الكبرى',
      'إسقاط حرف الألف نهائياً',
      'تشديد حرف النون والميم',
      'إخراج الصوت من الخيشوم دائماً',
    ],
    correctIndex: 0,
    explanation:
      'التقليل (بين اللفظين) من أبرز أصول ورش عن نافع من طريق الأزرق في ذوات الياء وذوات الراء بشروطها المعروفة.',
  },
  {
    id: 'q11',
    question: 'ماذا يفعل ورش عند التقاء ساكن صحيح آخر كلمة بهمزة قطع أول الكلمة التالية؟',
    swatchHex: '#7A8580',
    options: [
      'النقل (نقل حركة الهمزة إلى الساكن قبلها وحذف الهمزة)',
      'إشباع المد 6 حركات دائماً',
      'قلقلة الحرف الأخير',
      'زيادة غنة حركتين',
    ],
    correctIndex: 0,
    explanation:
      'ينقل ورش حركة همزة القطع إلى الحرف الساكن الصحيح المنفصل قبلها ويحذف الهمزة تخفيفاً (مثل: مَنَ اٰمَنَ، قَدَ اَفْلَحَ).',
  },
  {
    id: 'q12',
    question: 'ما القاعدة الذهبية التي يختم بها مصحف التجويد في صفحة جدول الأحكام؟',
    options: [
      'الألوان تغني عن السماع نهائياً',
      'هذا المصحف الشريف لا يغني عن التلقي والمشافهة',
      'يُكتفى بالقراءة الصامتة دون وقف',
      'لا توجد أحكام للراء في ورش',
    ],
    correctIndex: 1,
    explanation:
      'صفات الحروف ومخارجها لا بد من تلقيها سماعاً ومشافهةً، ولهذا ربطنا كل درس بقارئ مغربي مجاز برواية ورش.',
  },
];

const LAB_SUB_TABS: Array<{id: LabSectionTab; label: string; icon: typeof Palette}> = [
  {id: 'raa-grade6', label: 'أحكام الراء والمصحف الملوّن', icon: ShieldCheck},
  {id: 'makharij', label: 'مخارج الحروف والنطق الصحيح', icon: Mic},
  {id: 'colors', label: 'الألوان الـ 8 وإيقاع المدّ', icon: Palette},
  {id: 'warsh-usul', label: 'أصول ورش الـ 10', icon: BookOpen},
  {id: 'appendix', label: 'جدول الـ 28 حكماً وبوابة EasyQuran', icon: LayoutGrid},
  {id: 'quiz', label: 'اختبار التثبيت (12 سؤالاً)', icon: Trophy},
];

function inferBeatsFromRule(timingOrScope: string): 2 | 4 | 6 {
  if (timingOrScope.includes('6')) return 6;
  if (timingOrScope.includes('4')) return 4;
  return 2;
}

/** Calm offline Web Audio metronome tick for Harakat duration & quiz feedback */
function playSoftTone(frequency: number, durationSec = 0.14, volume = 0.06): void {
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
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.02);
    window.setTimeout(() => void ctx.close().catch(() => {}), Math.round(durationSec * 1000) + 120);
  } catch {
    // Ignore autoplay/audio blocks
  }
}

export function TajweedOfficialLab({
  levelTabsNode,
  onJumpToCurriculumsTab,
  onOpenSurahInReader,
}: TajweedOfficialLabProps) {
  const [labTab, setLabTab] = useState<LabSectionTab>('raa-grade6');
  const [selectedColorRuleId, setSelectedColorRuleId] = useState<string>(
    TAJWEED_COLOR_RULES[0].id,
  );
  const [browserFocus, setBrowserFocus] = useState<ColoredMushafFocusRequest | null>(null);
  const [testedRaaCount, setTestedRaaCount] = useState<number>(() => loadTestedWordKeys().size);

  // Offline-persisted Pillar 3 mastery progress
  const [labProgress, setLabProgress] = useState<TajweedLabProgressState>(() =>
    loadTajweedLabProgressSync(),
  );

  const persistProgress = useCallback(
    (updater: (prev: TajweedLabProgressState) => TajweedLabProgressState) => {
      setLabProgress((prev) => {
        const next = {...updater(prev), updatedAt: new Date().toISOString()};
        void saveTajweedLabProgress(next);
        return next;
      });
    },
    [],
  );

  const [selectedRuleCategory, setSelectedRuleCategory] = useState<TajweedRuleCategoryId | 'all'>(
    'all',
  );
  const [selectedWarshCat, setSelectedWarshCat] = useState<WarshUsulCategoryId | 'all'>('all');
  const [warshSearch, setWarshSearch] = useState('');
  const [rulesSearch, setRulesSearch] = useState('');

  // Visual + Audio Timing / Beat Counter State (2 / 4 / 6 harakat)
  const [beatTarget, setBeatTarget] = useState<2 | 4 | 6>(6);
  const [beatStep, setBeatStep] = useState<number>(0);
  const [isBeatPlaying, setIsBeatPlaying] = useState<boolean>(false);

  // Interactive Quiz State (supports full 12-question deck OR retrying missed items only)
  const [quizDeck, setQuizDeck] = useState<QuizQuestion[]>(TAJWEED_QUIZ_QUESTIONS);
  const [isMissedRetryMode, setIsMissedRetryMode] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [missedQuestions, setMissedQuestions] = useState<QuizQuestion[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);

  // Rhythmic visual + optional Web Audio harakat beat trainer
  useEffect(() => {
    if (!isBeatPlaying) return;
    let step = 1;
    setBeatStep(step);
    if (labProgress.beatSoundEnabled) {
      playSoftTone(523.25, 0.12, 0.055);
    }
    const id = window.setInterval(() => {
      step += 1;
      if (step > beatTarget) {
        window.clearInterval(id);
        setIsBeatPlaying(false);
        return;
      }
      setBeatStep(step);
      if (labProgress.beatSoundEnabled) {
        const isFinal = step === beatTarget;
        playSoftTone(isFinal ? 783.99 : 523.25, isFinal ? 0.28 : 0.11, isFinal ? 0.08 : 0.05);
      }
      if (step >= beatTarget) {
        window.clearInterval(id);
        setIsBeatPlaying(false);
      }
    }, labProgress.beatPaceMs);
    return () => window.clearInterval(id);
  }, [isBeatPlaying, beatTarget, labProgress.beatPaceMs, labProgress.beatSoundEnabled]);

  const activeColorRule = useMemo(
    () =>
      TAJWEED_COLOR_RULES.find((r) => r.id === selectedColorRuleId) ?? TAJWEED_COLOR_RULES[0],
    [selectedColorRuleId],
  );

  const openSurahInColoredMushaf = useCallback(
    (surahNo: number, legendFilter: TajweedTokenKind | 'all' = 'all') => {
      setBrowserFocus({surahNo, legendFilter, nonce: Date.now()});
      setLabTab('raa-grade6');
      window.requestAnimationFrame(() => {
        window.scrollTo({top: 0, behavior: 'smooth'});
      });
    },
    [],
  );

  const handleSelectColorRule = (ruleId: string, timingOrScope: string) => {
    setSelectedColorRuleId(ruleId);
    const inferred = inferBeatsFromRule(timingOrScope);
    setBeatTarget(inferred);
    setIsBeatPlaying(false);
    setBeatStep(0);
    persistProgress((prev) =>
      prev.visitedColorRuleIds.includes(ruleId)
        ? prev
        : {...prev, visitedColorRuleIds: [...prev.visitedColorRuleIds, ruleId]},
    );
  };

  const handleToggleUsulMastered = useCallback(
    (usulId: string) => {
      persistProgress((prev) => {
        const exists = prev.masteredUsulIds.includes(usulId);
        return {
          ...prev,
          masteredUsulIds: exists
            ? prev.masteredUsulIds.filter((id) => id !== usulId)
            : [...prev.masteredUsulIds, usulId],
        };
      });
    },
    [persistProgress],
  );

  const handleToggleMakhrajPracticed = useCallback(
    (moduleId: string) => {
      persistProgress((prev) => {
        const exists = prev.practicedMakharijIds.includes(moduleId);
        return {
          ...prev,
          practicedMakharijIds: exists
            ? prev.practicedMakharijIds.filter((id) => id !== moduleId)
            : [...prev.practicedMakharijIds, moduleId],
        };
      });
    },
    [persistProgress],
  );

  const filteredRules = useMemo(() => {
    const q = rulesSearch.trim().toLowerCase();
    return TAJWEED_28_RULES.filter((item) => {
      if (selectedRuleCategory !== 'all' && item.categoryId !== selectedRuleCategory) return false;
      if (!q) return true;
      return (
        item.ruleTitle.toLowerCase().includes(q) ||
        item.categoryTitle.toLowerCase().includes(q) ||
        item.colorName.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        String(item.number).includes(q)
      );
    });
  }, [rulesSearch, selectedRuleCategory]);

  const filteredWarshUsul = useMemo(() => {
    const q = warshSearch.trim().toLowerCase();
    return WARSH_ONLY_USUL_RULES.filter((item) => {
      if (selectedWarshCat !== 'all' && item.categoryId !== selectedWarshCat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.ruleSummary.toLowerCase().includes(q) ||
        item.warshApplication.toLowerCase().includes(q) ||
        item.sampleSurahName.toLowerCase().includes(q)
      );
    });
  }, [selectedWarshCat, warshSearch]);

  const openAppendixSection = () => {
    setLabTab('appendix');
    window.requestAnimationFrame(() => {
      document
        .getElementById('official-appendix-stage')
        ?.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  };

  // Pillar 3 learner mastery summary
  const masteryPct = useMemo(() => {
    const colorRatio = Math.min(1, labProgress.visitedColorRuleIds.length / TAJWEED_COLOR_RULES.length);
    const usulRatio = Math.min(1, labProgress.masteredUsulIds.length / WARSH_ONLY_USUL_RULES.length);
    const makharijRatio = Math.min(1, labProgress.practicedMakharijIds.length / TAJWEED_MODULES.length);
    const quizRatio = Math.min(1, labProgress.bestQuizScore / TAJWEED_QUIZ_QUESTIONS.length);
    return Math.round(((colorRatio + usulRatio + makharijRatio + quizRatio) / 4) * 100);
  }, [labProgress]);

  const currentQuestion = quizDeck[quizIndex];
  const quizProgressPct =
    quizDeck.length > 0
      ? Math.round(((quizFinished ? quizDeck.length : answeredCount) / quizDeck.length) * 100)
      : 0;

  const handleSelectQuizOption = useCallback(
    (idx: number) => {
      if (selectedOption !== null || !currentQuestion) return;
      setSelectedOption(idx);
      setAnsweredCount((c) => c + 1);
      if (idx === currentQuestion.correctIndex) {
        setScore((s) => s + 1);
        if (labProgress.beatSoundEnabled) playSoftTone(659.25, 0.22, 0.065);
      } else {
        setMissedQuestions((prev) =>
          prev.some((q) => q.id === currentQuestion.id) ? prev : [...prev, currentQuestion],
        );
        if (labProgress.beatSoundEnabled) playSoftTone(246.94, 0.2, 0.055);
      }
    },
    [currentQuestion, labProgress.beatSoundEnabled, selectedOption],
  );

  const handleNextQuestion = useCallback(() => {
    if (quizIndex + 1 >= quizDeck.length) {
      setQuizFinished(true);
      if (!isMissedRetryMode) {
        persistProgress((prev) => ({
          ...prev,
          bestQuizScore: Math.max(prev.bestQuizScore, score),
          lastQuizScore: score,
          totalQuizAttempts: prev.totalQuizAttempts + 1,
        }));
      }
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  }, [isMissedRetryMode, persistProgress, quizDeck.length, quizIndex, score]);

  const handleRestartFullQuiz = () => {
    setQuizDeck(TAJWEED_QUIZ_QUESTIONS);
    setIsMissedRetryMode(false);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setAnsweredCount(0);
    setMissedQuestions([]);
    setQuizFinished(false);
  };

  const handleRetryMissedOnly = () => {
    if (missedQuestions.length === 0) return;
    setQuizDeck(missedQuestions);
    setIsMissedRetryMode(true);
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setAnsweredCount(0);
    setMissedQuestions([]);
    setQuizFinished(false);
  };

  // Keyboard shortcuts while on Quiz tab (1–4 pick option, Enter/Space advances)
  useEffect(() => {
    if (labTab !== 'quiz' || quizFinished) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (selectedOption === null) {
        const num = Number(event.key);
        if (num >= 1 && num <= 4) {
          event.preventDefault();
          handleSelectQuizOption(num - 1);
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextQuestion, handleSelectQuizOption, labTab, quizFinished, selectedOption]);

  const activeColorSurahNo = resolveSurahNumberByName(activeColorRule.sampleSurahName);
  const activeColorIsPrescribed = PRESCRIBED_SURAH_NUMBERS_SET.has(activeColorSurahNo);
  const activeColorTokenKind = mapColorRuleIdToTokenKind(activeColorRule.id);

  return (
    <section aria-label="مختبر النطق الصحيح والتجويد الملوّن" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#9F1A58]/25 pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-bold text-[#9F1A58]">
            رواية ورش عن نافع من طريق الأزرق فقط · 114 سورة ملوّنة دون إنترنت · ربط مباشر بالقراء المغاربة
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#22291E] sm:text-3xl">
            النطق الصحيح والتجويد الملوّن — الألوان الـ 8 والأصول الـ 10 لورش
          </h2>
        </div>
        {levelTabsNode}
      </div>

      {/* Offline Pillar 3 Mastery Strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#9F1A58]/25 bg-[#FFFFFF] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-[#3D4836] tabular-nums">
          <span>
            الألوان: <strong className="text-[#9F1A58]">{labProgress.visitedColorRuleIds.length}/{TAJWEED_COLOR_RULES.length}</strong>
          </span>
          <span>
            أصول ورش: <strong className="text-[#1F8A4C]">{labProgress.masteredUsulIds.length}/{WARSH_ONLY_USUL_RULES.length}</strong>
          </span>
          <span>
            المخارج: <strong className="text-[#1D5B79]">{labProgress.practicedMakharijIds.length}/{TAJWEED_MODULES.length}</strong>
          </span>
          <span>
            الراء (دون تكرار): <strong className="text-[#8A6826]">{testedRaaCount}</strong>
          </span>
          <span>
            الاختبار: <strong className="text-[#9F1A58]">{labProgress.bestQuizScore}/{TAJWEED_QUIZ_QUESTIONS.length}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3 lg:min-w-[240px]">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#9F1A58]/12">
            <div
              className="h-full rounded-full bg-[#9F1A58] transition-all duration-300"
              style={{width: `${masteryPct}%`}}
            />
          </div>
          <span className="shrink-0 text-xs font-bold text-[#9F1A58] tabular-nums">
            إتقانك: {masteryPct}%
          </span>
        </div>
      </div>

      {/* Focused 6-Tab Sub-Navigation */}
      <div
        role="tablist"
        aria-label="أقسام مختبر التجويد الملوّن"
        className="flex flex-wrap gap-2 rounded-xl border border-[#9F1A58]/25 bg-[#FFFFFF] p-2 shadow-xs"
      >
        {LAB_SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = labTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setLabTab(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#9F1A58] text-[#FAF8F5] shadow-xs'
                  : 'text-[#3D4836] hover:bg-[#FAF0F5] hover:text-[#9F1A58]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB A0: Ra' Rules + Full 114-Surah Color-Coded Offline Browser */}
      {labTab === 'raa-grade6' && (
        <Grade6RaaWarshLab
          externalBrowserFocus={browserFocus}
          onOpenSurahInReader={onOpenSurahInReader}
          onTestedCountChange={setTestedRaaCount}
        />
      )}

      {/* TAB A1: Articulation Points (Makharij) with Offline Practice Tracking */}
      {labTab === 'makharij' && (
        <MakharijInteractiveMap
          practicedIds={labProgress.practicedMakharijIds}
          onTogglePracticed={handleToggleMakhrajPracticed}
          onPracticeInMushaf={openSurahInColoredMushaf}
        />
      )}

      {/* TAB A: 8 Colors + Audio-Synced Harakat Timing Trainer + Direct Offline Mushaf Link */}
      {labTab === 'colors' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {TAJWEED_COLOR_FAMILIES.map((family) => (
              <div
                key={family.id}
                className="rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-[#000000]/10"
                    style={{backgroundColor: family.swatchHex}}
                  />
                  <span className="text-xs font-bold text-[#8A6826] tabular-nums">
                    {family.ruleCountLabel}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#22291E]">
                  {family.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4B5544]">{family.summary}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#22291E]">
                  مفتاح الألوان الـ 8 المطبوع أسفل كل صفحة مصحف
                </h3>
                <span className="text-xs font-bold text-[#9F1A58] tabular-nums">
                  المراجعة: {labProgress.visitedColorRuleIds.length} / {TAJWEED_COLOR_RULES.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TAJWEED_COLOR_RULES.map((rule) => {
                  const isSelected = rule.id === activeColorRule.id;
                  const isVisited = labProgress.visitedColorRuleIds.includes(rule.id);
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => handleSelectColorRule(rule.id, rule.timingOrScope)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#9F1A58] bg-[#3D4836] text-[#FAF8F5] shadow-sm'
                          : 'border-[#C5A059]/30 bg-[#FFFFFF] text-[#22291E] hover:border-[#9F1A58]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-bold">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-[#FFFFFF]/40"
                              style={{backgroundColor: rule.swatchHex}}
                            />
                            <span>{rule.shortLabel}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {isVisited && (
                              <CheckCircle2
                                className={`h-3.5 w-3.5 ${isSelected ? 'text-[#A7F3C6]' : 'text-[#1F8A4C]'}`}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                isSelected ? 'text-[#F5DF9D]' : 'text-[#8A6826]'
                              }`}
                            >
                              {rule.timingOrScope}
                            </span>
                          </span>
                        </div>
                        <p
                          className={`mt-2 text-sm font-bold ${
                            isSelected ? 'text-[#F5DF9D]' : 'text-[#3D4836]'
                          }`}
                        >
                          {rule.ruleName}
                        </p>
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            isSelected ? 'text-[#E5E0D5]' : 'text-[#4B5544]'
                          }`}
                        >
                          {rule.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-current/15 pt-2.5 text-xs font-bold tabular-nums">
                        <span className={isSelected ? 'text-[#F5DF9D]' : 'text-[#3D4836]'}>
                          {rule.sampleSurahName} (ص {rule.samplePage})
                        </span>
                        <span className="underline underline-offset-4">عرض التطبيق</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Audio-Synced Visual Harakat Rhythm / Duration Trainer */}
              <div className="rounded-xl border border-[#9F1A58]/30 bg-[#FAF0F5] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#9F1A58]">
                      تدريب بصري وصوتي دون إنترنت على قياس الزمن
                    </p>
                    <h4 className="mt-0.5 font-display text-lg font-bold text-[#22291E]">
                      مؤشر إيقاع زمن المدّ والغنة (حركتان · 4 · 6 حركات)
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {([2, 4, 6] as const).map((count) => {
                      const active = beatTarget === count;
                      return (
                        <button
                          key={`beat-opt-${count}`}
                          type="button"
                          onClick={() => {
                            setBeatTarget(count);
                            setIsBeatPlaying(false);
                            setBeatStep(0);
                          }}
                          className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer tabular-nums ${
                            active
                              ? 'border-[#9F1A58] bg-[#9F1A58] text-[#FAF8F5]'
                              : 'border-[#9F1A58]/30 bg-[#FFFFFF] text-[#9F1A58] hover:bg-[#F3DCE8]'
                          }`}
                        >
                          {count === 2 ? 'حركتان' : `${count} حركات`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pace + Audio Pulse Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#6E5662]">السرعة:</span>
                    {BEAT_PACE_OPTIONS.map((opt) => (
                      <button
                        key={opt.ms}
                        type="button"
                        onClick={() =>
                          persistProgress((prev) => ({...prev, beatPaceMs: opt.ms}))
                        }
                        className={`min-h-[30px] rounded-md border px-2.5 py-0.5 text-xs font-bold cursor-pointer ${
                          labProgress.beatPaceMs === opt.ms
                            ? 'border-[#3D4836] bg-[#3D4836] text-[#FAF8F5]'
                            : 'border-[#9F1A58]/25 bg-white text-[#3D4836] hover:border-[#9F1A58]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      persistProgress((prev) => ({
                        ...prev,
                        beatSoundEnabled: !prev.beatSoundEnabled,
                      }))
                    }
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#9F1A58]/30 bg-white px-2.5 py-0.5 text-xs font-bold text-[#9F1A58] cursor-pointer hover:bg-[#FAF0F5]"
                  >
                    {labProgress.beatSoundEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>نبضة صوتية</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>صامت</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col items-center justify-between gap-4 rounded-xl bg-[#FFFFFF] p-4 sm:flex-row">
                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    aria-label={`عدّاد ${beatTarget} حركات`}
                  >
                    {Array.from({length: beatTarget}, (_, idx) => {
                      const num = idx + 1;
                      const lit = num <= beatStep;
                      return (
                        <span
                          key={`beat-dot-${num}`}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold tabular-nums transition-all ${
                            lit
                              ? 'scale-110 border-[#9F1A58] bg-[#9F1A58] text-[#FAF8F5] shadow-sm'
                              : 'border-[#D9C0CC] bg-[#FAF8F5] text-[#6E5662]'
                          }`}
                        >
                          {num}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isBeatPlaying) {
                          setIsBeatPlaying(false);
                        } else {
                          setBeatStep(0);
                          setIsBeatPlaying(true);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#9F1A58] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:opacity-90 cursor-pointer whitespace-nowrap"
                    >
                      {isBeatPlaying ? (
                        <>
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          <span>جرّب إيقاع العدّ</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsBeatPlaying(false);
                        setBeatStep(0);
                      }}
                      aria-label="تصفير مؤشر الزمن"
                      className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-[#9F1A58]/30 bg-[#FFFFFF] text-[#9F1A58] hover:bg-[#FAF0F5] cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Direct Offline Application Card */}
            <div className="rounded-xl border border-[#C5A059]/45 bg-[#FFFFFF] p-5 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D4836]/15 pb-3">
                <div>
                  <p className="text-xs font-bold text-[#8A6826] tabular-nums">
                    موضع التطبيق · {activeColorRule.sampleSurahName} (ص {activeColorRule.samplePage})
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-[#22291E]">
                    {activeColorRule.category}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={openAppendixSection}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#3D4836]/25 bg-[#FAF8F5] px-3 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
                  <span>جدول الـ 28 حكماً</span>
                </button>
              </div>

              <div className="mt-4 space-y-3 rounded-xl border border-[#C5A059]/45 bg-[#FAF8F5] p-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-black/10"
                    style={{backgroundColor: activeColorRule.swatchHex}}
                  />
                  <p className="text-sm font-bold text-[#22291E]">{activeColorRule.ruleName}</p>
                </div>
                <p className="text-sm leading-relaxed text-[#3E4739]">
                  {activeColorRule.description}
                </p>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      openSurahInColoredMushaf(activeColorSurahNo, activeColorTokenKind)
                    }
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-2 text-xs font-bold text-[#FAF8F5] hover:bg-[#2E3729] cursor-pointer"
                  >
                    <Palette className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
                    <span>تظليل الحكم في {activeColorRule.sampleSurahName} (دون إنترنت)</span>
                  </button>

                  {onOpenSurahInReader && activeColorIsPrescribed && (
                    <button
                      type="button"
                      onClick={() => onOpenSurahInReader(activeColorSurahNo)}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#1D5B79]/35 bg-[#E6F2F7] px-4 py-2 text-xs font-bold text-[#134A66] hover:bg-[#D5E9F2] cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>الاستماع إلى {activeColorRule.sampleSurahName} بتلاوة مغربية</span>
                    </button>
                  )}

                  <a
                    href={EASYQURAN_REFERENCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-white px-4 py-1.5 text-xs font-bold text-[#3D4836] hover:border-[#9F1A58]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#9F1A58]" aria-hidden="true" />
                    <span>مرجع EasyQuran الخارجي</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: Exclusive Warsh Usul 10 with Mastery Checklists & Direct Offline Mushaf Links */}
      {labTab === 'warsh-usul' && (
        <div className="rounded-xl border-2 border-[#C5A059]/60 bg-[#3D4836] p-5 sm:p-6 text-[#FAF8F5] shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-[#FAF8F5]/15 pb-4 lg:flex-row lg:items-end">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-[#C5A059]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  ضابط الرواية الحصري: لا يُدرّس هنا إلا رواية ورش عن نافع من طريق الأزرق فقط
                </span>
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold">
                الأصول الـ 10 المميزة لقواعد التجويد عند ورش عن نافع ({labProgress.masteredUsulIds.length}/10)
              </h3>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#C5A059]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={warshSearch}
                onChange={(e) => setWarshSearch(e.target.value)}
                placeholder="ابحث عن أصل أو سورة..."
                aria-label="بحث في أصول ورش العشرة"
                className="min-h-[40px] w-full rounded-lg border border-[#C5A059]/45 bg-[#2A3325] pr-9 pl-3 text-sm font-semibold text-[#FAF8F5] placeholder:text-[#C5D1BA] focus:border-[#C5A059] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedWarshCat('all')}
              className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                selectedWarshCat === 'all'
                  ? 'border-[#C5A059] bg-[#C5A059] text-[#22291E]'
                  : 'border-[#FAF8F5]/25 bg-[#2E3729] text-[#EDE9E0] hover:border-[#C5A059]'
              }`}
            >
              جميع الأصول ({WARSH_ONLY_USUL_RULES.length})
            </button>
            {WARSH_USUL_CATEGORIES.map((cat) => {
              const selected = selectedWarshCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedWarshCat(cat.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#FAF8F5] bg-[#FAF8F5] text-[#22291E]'
                      : 'border-[#FAF8F5]/25 bg-[#2E3729] text-[#EDE9E0] hover:border-[#C5A059]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{backgroundColor: cat.swatchHex}}
                  />
                  <span>{cat.title}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredWarshUsul.map((item) => {
              const isMastered = labProgress.masteredUsulIds.includes(item.id);
              const surahNo = resolveSurahNumberByName(item.sampleSurahName);
              const tokenKind = mapWarshUsulCategoryToTokenKind(item.categoryId, item.id);
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                    isMastered
                      ? 'border-[#1F8A4C] bg-[#24392C]'
                      : 'border-[#C5A059]/35 bg-[#2E3729]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#C5A059] text-xs font-bold text-[#22291E] tabular-nums">
                          {item.index}
                        </span>
                        <h4 className="font-display text-lg font-bold text-[#FAF8F5]">
                          {item.title}
                        </h4>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#C5A059]/45 bg-[#22291E] px-2.5 py-0.5 text-xs font-bold text-[#F5DF9D]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{backgroundColor: item.swatchHex}}
                        />
                        <span>{item.badge}</span>
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#EDE9E0]">
                      {item.ruleSummary}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#C5D1BA]">
                      <span className="font-bold text-[#F5DF9D]">التطبيق العملي عند ورش: </span>
                      {item.warshApplication}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#F5C6AA]">
                      <span className="font-bold">تنبيه: </span>
                      {item.cautionNote}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF8F5]/12 pt-3">
                    <button
                      type="button"
                      onClick={() => handleToggleUsulMastered(item.id)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                        isMastered
                          ? 'border-[#A7F3C6] bg-[#1F8A4C] text-white'
                          : 'border-[#FAF8F5]/30 bg-[#22291E] text-[#EDE9E0] hover:border-[#A7F3C6]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMastered ? 'تم الإتقان' : 'فهمت الأصل'}</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openSurahInColoredMushaf(surahNo, tokenKind)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#C5A059] bg-[#C5A059] px-3 py-1 text-xs font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تطبيق في {item.sampleSurahName}</span>
                      </button>
                      <a
                        href={EASYQURAN_REFERENCE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#FAF8F5]/25 bg-[#22291E] px-2.5 py-1 text-xs font-bold text-[#F5DF9D] hover:border-[#C5A059]"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span>EasyQuran</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredWarshUsul.length === 0 && (
            <p className="py-8 text-center text-sm font-semibold text-[#E5E0D5]">
              لا توجد أصول مطابقة للبحث الحالي.
            </p>
          )}
        </div>
      )}

      {/* TAB C: EasyQuran QR Portal + Searchable 28 Rules Catalog with Direct Offline Jumps */}
      {labTab === 'appendix' && (
        <div className="space-y-6">
          <div id="official-appendix-stage" className="scroll-mt-24">
            <EasyQuranHub
              variant="banner"
              onOpenOfflineTajweed={() => setLabTab('raa-grade6')}
            />
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#C5A059]/50 bg-[#FFFFFF] p-5 sm:flex-row sm:items-center">
            <div className="max-w-3xl">
              <p className="text-xs font-bold text-[#8A6826]">تنبيه منهجي في الوقف والتلقي</p>
              <p className="mt-1.5 text-sm leading-relaxed font-semibold text-[#22291E]">
                {TAJWEED_WAQF_PRINCIPLE}
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToCurriculumsTab}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:bg-[#2E3729] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
              <span>التلقي عبر القراء المغاربة</span>
            </button>
          </div>

          <div className="rounded-xl border border-[#C5A059]/40 bg-[#FFFFFF] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-4 border-b border-[#3D4836]/15 pb-4 lg:flex-row lg:items-center">
              <div>
                <p className="text-sm font-bold text-[#8A6826] tabular-nums">
                  فهرس تفاعلي كامل (28 حكماً تجويدياً) مرتبط مباشرةً بالمصحف الملوّن دون إنترنت
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#22291E]">
                  جدول أحكام التجويد الـ 28 المعتمد
                </h3>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#4B5544]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={rulesSearch}
                  onChange={(e) => setRulesSearch(e.target.value)}
                  placeholder="ابحث عن حكم أو لون..."
                  aria-label="بحث في أحكام التجويد الـ 28"
                  className="min-h-[40px] w-full rounded-lg border border-[#3D4836]/25 bg-[#FAF8F5] pr-9 pl-3 text-sm font-semibold text-[#22291E] focus:border-[#C5A059] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedRuleCategory('all')}
                className={`min-h-[36px] rounded-lg border px-3 py-1 text-sm font-bold transition-colors cursor-pointer tabular-nums ${
                  selectedRuleCategory === 'all'
                    ? 'border-[#3D4836] bg-[#3D4836] text-[#FAF8F5]'
                    : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059]'
                }`}
              >
                الكل (28)
              </button>
              {TAJWEED_28_RULES_CATEGORIES.map((cat) => {
                const isSelected = selectedRuleCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedRuleCategory(cat.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#C5A059] bg-[#3D4836] text-[#FAF8F5]'
                        : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{backgroundColor: cat.swatchHex}}
                    />
                    <span>{cat.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredRules.map((rule) => {
                const surahNo = resolveSurahNumberByName(rule.sampleSurahName);
                const tokenKind = mapRuleCategoryToTokenKind(rule.categoryId, rule.number);
                return (
                  <article
                    key={`rule-${rule.number}`}
                    className="flex flex-col justify-between rounded-xl border border-[#3D4836]/15 bg-[#FAF8F5] p-4 transition-colors hover:border-[#C5A059]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#3D4836] text-xs font-bold text-[#C5A059] tabular-nums">
                            {String(rule.number).padStart(2, '0')}
                          </span>
                          <h4 className="font-display text-lg font-bold text-[#22291E]">
                            {rule.ruleTitle}
                          </h4>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#3D4836]/15 bg-[#FFFFFF] px-2 py-0.5 text-xs font-bold text-[#3D4836]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{backgroundColor: rule.swatchHex}}
                          />
                          <span>{rule.colorName}</span>
                        </span>
                      </div>

                      <p className="mt-2 text-xs font-bold text-[#8A6826]">
                        {rule.categoryTitle} · {rule.timingOrScope}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#3E4739]">
                        {rule.explanation}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#3D4836]/12 pt-3">
                      <button
                        type="button"
                        onClick={() => openSurahInColoredMushaf(surahNo, tokenKind)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#C5A059]/60 bg-[#3D4836] px-3 py-1 text-xs font-bold text-[#FAF8F5] hover:bg-[#2E3729] cursor-pointer"
                      >
                        <Palette className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
                        <span>معاينة {rule.sampleSurahName} ملوّنة</span>
                      </button>
                      <a
                        href={EASYQURAN_REFERENCE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#3D4836]/20 bg-white px-2.5 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059]"
                      >
                        <ExternalLink className="h-3 w-3 text-[#8A6826]" aria-hidden="true" />
                        <span>EasyQuran</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredRules.length === 0 && (
              <p className="py-8 text-center text-sm font-semibold text-[#4B5544]">
                لا توجد أحكام مطابقة للبحث الحالي.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB D: Interactive 12-Question Warsh Quiz + Missed Review + Retry Missed Only */}
      {labTab === 'quiz' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#C5A059]/45 bg-[#3D4836] p-6 text-[#FAF8F5] lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FAF8F5]/15 pb-4">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#C5A059]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isMissedRetryMode
                      ? 'جولة مراجعة الأسئلة الفائتة فقط'
                      : 'تدريب تفاعلي شامل لرواية ورش عن نافع (يدعم المفاتيح 1–4)'}
                  </span>
                </p>
                <h3 className="mt-1 font-display text-xl font-bold">
                  اختبار تمييز الألوان الـ 8 وأصول ورش ({quizDeck.length} أسئلة)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                <span className="rounded-lg border border-[#C5A059]/50 bg-[#2E3729] px-3 py-1.5 text-sm font-bold text-[#F5DF9D]">
                  النتيجة: {score} / {quizDeck.length}
                </span>
                {labProgress.bestQuizScore > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#9F1A58] px-3 py-1.5 text-xs font-bold text-[#FAF8F5]">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>الأفضل: {labProgress.bestQuizScore}/{TAJWEED_QUIZ_QUESTIONS.length}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#C5A059] tabular-nums">
                <span>
                  سؤال {Math.min(quizIndex + 1, quizDeck.length)} من {quizDeck.length}
                  {labProgress.totalQuizAttempts > 0
                    ? ` · المحاولات السابقة: ${labProgress.totalQuizAttempts}`
                    : ''}
                </span>
                <span>{quizProgressPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#2A3325]">
                <div
                  className="h-full rounded-full bg-[#C5A059] transition-all"
                  style={{width: `${quizProgressPct}%`}}
                />
              </div>
            </div>

            {quizFinished ? (
              <div className="py-6 space-y-5">
                <div className="text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-[#C5A059]" aria-hidden="true" />
                  <h4 className="mt-3 font-display text-2xl font-bold">
                    أتممت الاختبار بنتيجة {score} من {quizDeck.length} ({Math.round((score / Math.max(1, quizDeck.length)) * 100)}%)
                  </h4>
                  <p className="mt-2 text-sm text-[#E5E0D5]">
                    {missedQuestions.length === 0
                      ? 'إتقان كامل! جميع الإجابات صحيحة برواية ورش عن نافع.'
                      : `راجع الأسئلة الفائتة (${missedQuestions.length}) أدناه ثم أعد اختبارها لتثبيت المعلومة.`}
                  </p>
                </div>

                {missedQuestions.length > 0 && (
                  <div className="space-y-2.5 rounded-xl border border-[#C5A059]/35 bg-[#2A3325] p-4">
                    <p className="text-sm font-bold text-[#F5DF9D]">مراجعة الأسئلة الفائتة:</p>
                    {missedQuestions.map((mq) => (
                      <div
                        key={`missed-${mq.id}`}
                        className="rounded-lg border border-[#FAF8F5]/12 bg-[#22291E] p-3 text-right"
                      >
                        <p className="text-sm font-bold text-[#FAF8F5]">{mq.question}</p>
                        <p className="mt-1 text-xs font-bold text-[#A7F3C6]">
                          الصواب: {mq.options[mq.correctIndex]}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#E5E0D5]">
                          {mq.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {missedQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryMissedOnly}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#9F1A58] px-5 py-2 text-sm font-bold text-[#FAF8F5] hover:opacity-90 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>إعادة الفائتة فقط ({missedQuestions.length})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestartFullQuiz}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C5A059] bg-[#C5A059] px-5 py-2 text-sm font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>إعادة الاختبار الكامل</span>
                  </button>
                </div>
              </div>
            ) : currentQuestion ? (
              <div className="mt-5">
                <div className="flex items-center gap-3">
                  {currentQuestion.swatchHex && (
                    <span
                      className="h-7 w-7 shrink-0 rounded-full border-2 border-[#FAF8F5]/60 shadow-sm"
                      style={{backgroundColor: currentQuestion.swatchHex}}
                    />
                  )}
                  <p className="font-display text-xl font-bold leading-relaxed">
                    {currentQuestion.question}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    const showState = selectedOption !== null;
                    return (
                      <button
                        key={`q-opt-${currentQuestion.id}-${idx}`}
                        type="button"
                        disabled={showState}
                        onClick={() => handleSelectQuizOption(idx)}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-right text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${
                          showState && isCorrect
                            ? 'border-[#A7F3C6] bg-[#1F8A4C] text-[#FFFFFF]'
                            : showState && isPicked && !isCorrect
                              ? 'border-[#FCA5A5] bg-[#991B1B] text-[#FFFFFF]'
                              : 'border-[#FAF8F5]/25 bg-[#2E3729] text-[#FAF8F5] hover:border-[#C5A059]'
                        }`}
                      >
                        <span>{opt}</span>
                        <span className="shrink-0 rounded border border-current/25 px-1.5 py-0.5 text-[11px] opacity-75 tabular-nums">
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-[#C5A059]/45 bg-[#2A3325] p-4 sm:flex-row sm:items-center">
                    <p className="text-sm leading-relaxed text-[#F5DF9D]">
                      {currentQuestion.explanation}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#C5A059] px-4 py-1.5 text-sm font-bold text-[#22291E] hover:bg-[#D5B576] cursor-pointer whitespace-nowrap"
                    >
                      {quizIndex + 1 >= quizDeck.length ? 'عرض النتيجة' : 'السؤال التالي'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Official QR Reference Companion Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#C5A059]/45 bg-[#FFFFFF] p-5 lg:col-span-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-[#8A6826]">
                <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>رمز الاستجابة الرسمي للمصحف</span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-[#22291E]">
                مصحف التجويد الرقمي (EasyQuran)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5544]">
                امسح رمز QR المرفق للوصول إلى المصدر الرسمي لمصحف التجويد الملوّن (دار المعرفة)
                ومطالعة خدمات التلاوة والتفسير والتحفيظ التكميلية.
              </p>

              <div className="mt-4 flex justify-center rounded-xl border border-[#C5A059]/35 bg-[#FAF8F5] p-4">
                <EasyQuranQRCode size={168} showDownloadActions={true} />
              </div>
            </div>

            <a
              href={EASYQURAN_REFERENCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-2 text-sm font-bold text-[#FAF8F5] hover:bg-[#2E3729]"
            >
              <span>فتح بوابة EasyQuran الرسمية</span>
              <ExternalLink className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
