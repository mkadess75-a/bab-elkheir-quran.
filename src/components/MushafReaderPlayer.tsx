import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  Loader2,
  Minus,
  Palette,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {
  type CurriculumBookId,
  getPrescribedSurahEntry,
  MOROCCAN_WARSH_RECITERS,
  PRESCRIBED_GRADE_META,
  PRESCRIBED_SURAH_ENTRIES,
  PRESCRIBED_SURAH_NUMBERS_SET,
} from '../data/platformData';
import {
  AUDIO_CACHE_EVENT,
  getCachedAudioStatuses,
  type LastReadPosition,
  loadLastReadPositionSync,
  loadSavedTadabburNotesSync,
  saveLastReadPosition,
  type SavedTadabburNote,
  saveSavedTadabburNotes,
} from '../services/offlineStore';
import {
  loadWarshSurah,
  loadWarshSurahIndex,
  type WarshSurahAyah,
  type WarshSurahData,
  type WarshSurahIndexItem,
} from '../utils/warshRaaAnalyzer';
import {
  loadWarshMuyassarSurah,
  type WarshTafsirSurah,
} from '../utils/warshTafsirLoader';
import type {TajweedTokenKind} from '../utils/warshTajweedColorizer';
import {AyahMeaningPanel} from './AyahMeaningPanel';
import {
  AyahEndRosette,
  ColoredWarshText,
  TajweedColorLegendBar,
} from './ColoredWarshText';
import {MoroccanSurahBanner} from './MoroccanSurahBanner';
import {SurahAudioBar} from './SurahAudioBar';

interface MushafReaderPlayerProps {
  initialSurahNo?: number;
  externalSurahNo?: number;
  onSurahChange?: (surahNo: number) => void;
  selectedReciterId?: string;
  onSelectReciterId?: (reciterId: string) => void;
  onOpenOfflineTajweed?: () => void;
}

const DEFAULT_PRESCRIBED_SURAH_NO = 67; // سورة الملك (السادس ابتدائي)

function clampToPrescribedSurah(surahNo: number | undefined): number {
  if (typeof surahNo === 'number' && PRESCRIBED_SURAH_NUMBERS_SET.has(surahNo)) {
    return surahNo;
  }
  return DEFAULT_PRESCRIBED_SURAH_NO;
}

export function MushafReaderPlayer({
  initialSurahNo = DEFAULT_PRESCRIBED_SURAH_NO,
  externalSurahNo,
  onSurahChange,
  selectedReciterId,
  onSelectReciterId,
  onOpenOfflineTajweed,
}: MushafReaderPlayerProps) {
  const [surahIndex, setSurahIndex] = useState<WarshSurahIndexItem[]>([]);
  const [selectedSurahNo, setSelectedSurahNo] = useState<number>(() =>
    clampToPrescribedSurah(externalSurahNo ?? initialSurahNo),
  );
  const [gradeFilter, setGradeFilter] = useState<'all' | CurriculumBookId>('all');
  const [surahSearch, setSurahSearch] = useState('');
  const [surahData, setSurahData] = useState<WarshSurahData | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(true);
  const [surahError, setSurahError] = useState<string | null>(null);

  // Reading preferences
  const [colorsEnabled, setColorsEnabled] = useState(true);
  const [showLegend, setShowLegend] = useState(false);
  const [legendFilter, setLegendFilter] = useState<TajweedTokenKind | 'all'>('all');
  const [viewMode, setViewMode] = useState<'mushaf' | 'list'>('mushaf');
  const [fontScaleIndex, setFontScaleIndex] = useState(2); // 0..4
  const [selectedPageIdx, setSelectedPageIdx] = useState<number | 'all'>(0);
  const [highlightedAyahNo, setHighlightedAyahNo] = useState<number | null>(null);

  // Tadabbur (Al-Tafsir Al-Muyassar) & offline saved notes notebook
  const [tafsirSurah, setTafsirSurah] = useState<WarshTafsirSurah | null>(null);
  const [loadingTafsir, setLoadingTafsir] = useState(false);
  const [activeTadabburAyahNo, setActiveTadabburAyahNo] = useState<number | null>(null);
  const [savedNotes, setSavedNotes] = useState<SavedTadabburNote[]>(() =>
    loadSavedTadabburNotesSync(),
  );
  const [showSavedNotesDrawer, setShowSavedNotesDrawer] = useState(false);

  // Resume from last read position (offline local storage)
  const [resumeCandidate, setResumeCandidate] = useState<LastReadPosition | null>(() => {
    const saved = loadLastReadPositionSync();
    if (!saved || !PRESCRIBED_SURAH_NUMBERS_SET.has(saved.surahNumber)) return null;
    return saved;
  });
  const hasUserNavigatedRef = useRef(false);
  const pendingResumePageRef = useRef<number | null>(null);

  const pendingAyahJumpRef = useRef<{surahNo: number; ayahNo: number} | null>(null);
  const meaningPanelContainerRef = useRef<HTMLDivElement | null>(null);
  const readerTopRef = useRef<HTMLDivElement | null>(null);
  const loadSeqRef = useRef(0);

  // Reciter state (controlled if parent provides, else internal)
  const [internalReciterId, setInternalReciterId] = useState<string>(
    MOROCCAN_WARSH_RECITERS[0].id,
  );
  const activeReciterId = selectedReciterId ?? internalReciterId;
  const handleSelectReciter = (id: string) => {
    setInternalReciterId(id);
    onSelectReciterId?.(id);
  };

  // Track which of the 23 prescribed surahs have cached audio for the active reciter
  const [cachedSurahNumbers, setCachedSurahNumbers] = useState<Record<number, boolean>>({});
  const activeReciterMeta = useMemo(
    () =>
      MOROCCAN_WARSH_RECITERS.find((r) => r.id === activeReciterId) ??
      MOROCCAN_WARSH_RECITERS[0],
    [activeReciterId],
  );

  useEffect(() => {
    let active = true;
    const urls = PRESCRIBED_SURAH_ENTRIES.map(
      (s) => `${activeReciterMeta.serverBaseUrl}/${String(s.n).padStart(3, '0')}.mp3`,
    );
    const refresh = async () => {
      const {cachedMap} = await getCachedAudioStatuses(urls);
      if (!active) return;
      const next: Record<number, boolean> = {};
      for (const s of PRESCRIBED_SURAH_ENTRIES) {
        const u = `${activeReciterMeta.serverBaseUrl}/${String(s.n).padStart(3, '0')}.mp3`;
        if (cachedMap[u]) next[s.n] = true;
      }
      setCachedSurahNumbers(next);
    };
    void refresh();
    const handler = () => void refresh();
    window.addEventListener(AUDIO_CACHE_EVENT, handler);
    return () => {
      active = false;
      window.removeEventListener(AUDIO_CACHE_EVENT, handler);
    };
  }, [activeReciterMeta.serverBaseUrl]);

  const fontSizeClasses = [
    'text-[1.4rem] leading-[2.2]',
    'text-[1.6rem] leading-[2.3]',
    'text-[1.85rem] leading-[2.45] sm:text-[2.05rem]',
    'text-[2.1rem] leading-[2.55] sm:text-[2.35rem]',
    'text-[2.4rem] leading-[2.6] sm:text-[2.65rem]',
  ];

  // Map metadata from cached Warsh index by surah number
  const surahMetaByNumber = useMemo(() => {
    const map = new Map<number, WarshSurahIndexItem>();
    for (const item of surahIndex) {
      if (PRESCRIBED_SURAH_NUMBERS_SET.has(item.n)) {
        map.set(item.n, item);
      }
    }
    return map;
  }, [surahIndex]);

  // Load index metadata (only prescribed 23 surahs are ever exposed)
  useEffect(() => {
    let active = true;
    void loadWarshSurahIndex()
      .then((list) => {
        if (active) setSurahIndex(list);
      })
      .catch(() => {
        if (active) setSurahError('تعذر تحميل فهرس السور المقرّرة حالياً.');
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync externally requested surah strictly within the 23 prescribed surahs
  useEffect(() => {
    if (typeof externalSurahNo !== 'number') return;
    const target = clampToPrescribedSurah(externalSurahNo);
    if (target !== selectedSurahNo) {
      setSelectedSurahNo(target);
      const entry = getPrescribedSurahEntry(target);
      if (entry && gradeFilter !== 'all' && entry.grade !== gradeFilter) {
        setGradeFilter('all');
      }
    }
  }, [externalSurahNo, selectedSurahNo, gradeFilter]);

  // Load selected prescribed surah text + aligned Al-Tafsir Al-Muyassar (with race-condition guard)
  useEffect(() => {
    const seq = ++loadSeqRef.current;
    setLoadingSurah(true);
    setLoadingTafsir(true);
    setSurahError(null);
    setHighlightedAyahNo(null);

    const pending = pendingAyahJumpRef.current;
    const isPendingForThisSurah = pending && pending.surahNo === selectedSurahNo;
    if (!isPendingForThisSurah) {
      setActiveTadabburAyahNo(null);
    }

    void loadWarshMuyassarSurah(selectedSurahNo)
      .then((taf) => {
        if (loadSeqRef.current !== seq) return;
        setTafsirSurah(taf);
        setLoadingTafsir(false);
      })
      .catch(() => {
        if (loadSeqRef.current !== seq) return;
        setTafsirSurah(null);
        setLoadingTafsir(false);
      });

    void loadWarshSurah(selectedSurahNo)
      .then((data) => {
        if (loadSeqRef.current !== seq) return;
        setSurahData(data);
        const distinctPages = new Set(data.ayahs.map((a) => a.p)).size;
        if (isPendingForThisSurah && pending) {
          const groups: number[] = [];
          for (const a of data.ayahs) {
            if (groups[groups.length - 1] !== a.p) groups.push(a.p);
          }
          const targetAyah = data.ayahs.find((a) => a.a === pending.ayahNo);
          const targetPageIdx = targetAyah ? groups.indexOf(targetAyah.p) : 0;
          setSelectedPageIdx(distinctPages > 1 && targetPageIdx >= 0 ? targetPageIdx : 'all');
          setActiveTadabburAyahNo(pending.ayahNo);
          setHighlightedAyahNo(pending.ayahNo);
          pendingAyahJumpRef.current = null;
          window.setTimeout(() => {
            meaningPanelContainerRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'nearest',
            });
          }, 140);
        } else if (pendingResumePageRef.current !== null) {
          const targetPageNo = pendingResumePageRef.current;
          pendingResumePageRef.current = null;
          const groups: number[] = [];
          for (const a of data.ayahs) {
            if (groups[groups.length - 1] !== a.p) groups.push(a.p);
          }
          const idx = groups.indexOf(targetPageNo);
          setSelectedPageIdx(distinctPages > 1 && idx >= 0 ? idx : 'all');
        } else {
          setSelectedPageIdx(distinctPages > 1 ? 0 : 'all');
        }
        setLoadingSurah(false);
      })
      .catch(() => {
        if (loadSeqRef.current !== seq) return;
        setSurahError('تعذر عرض آيات هذه السورة المقرّرة حالياً.');
        setLoadingSurah(false);
      });
  }, [selectedSurahNo]);

  // All prescribed surahs matching the active grade filter
  const gradeScopedSurahs = useMemo(() => {
    const base =
      gradeFilter === 'all'
        ? PRESCRIBED_SURAH_ENTRIES
        : PRESCRIBED_SURAH_ENTRIES.filter((entry) => entry.grade === gradeFilter);
    return base.map((entry) => ({
      ...entry,
      meta: surahMetaByNumber.get(entry.n),
    }));
  }, [gradeFilter, surahMetaByNumber]);

  // Search strictly inside the grade-filtered prescribed surahs
  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    if (!q) return gradeScopedSurahs;
    return gradeScopedSurahs.filter(
      (s) =>
        s.name.includes(q) ||
        `سورة ${s.name}`.includes(q) ||
        s.gradeLabel.includes(q) ||
        s.themeLabel.includes(q) ||
        String(s.n) === q,
    );
  }, [gradeScopedSurahs, surahSearch]);

  const activeEntry = useMemo(
    () => getPrescribedSurahEntry(selectedSurahNo) ?? PRESCRIBED_SURAH_ENTRIES[0],
    [selectedSurahNo],
  );
  const selectedMeta = surahMetaByNumber.get(selectedSurahNo);

  // Determine active sequence for Previous / Next Surah buttons (strictly prescribed)
  const navigationList = useMemo(() => {
    const inCurrentGrade = gradeScopedSurahs.some((s) => s.n === selectedSurahNo);
    return inCurrentGrade ? gradeScopedSurahs : PRESCRIBED_SURAH_ENTRIES;
  }, [gradeScopedSurahs, selectedSurahNo]);

  const currentNavIndex = navigationList.findIndex((s) => s.n === selectedSurahNo);
  const prevSurahEntry = currentNavIndex > 0 ? navigationList[currentNavIndex - 1] : null;
  const nextSurahEntry =
    currentNavIndex >= 0 && currentNavIndex < navigationList.length - 1
      ? navigationList[currentNavIndex + 1]
      : null;

  // Group surah ayahs by authentic Mushaf page numbers for effortless navigation
  const surahPages = useMemo(() => {
    if (!surahData) return [];
    const groups: Array<{
      page: number;
      ayahs: WarshSurahAyah[];
      firstAyah: number;
      lastAyah: number;
    }> = [];
    for (const ayah of surahData.ayahs) {
      const last = groups[groups.length - 1];
      if (last && last.page === ayah.p) {
        last.ayahs.push(ayah);
        last.lastAyah = ayah.a;
      } else {
        groups.push({
          page: ayah.p,
          ayahs: [ayah],
          firstAyah: ayah.a,
          lastAyah: ayah.a,
        });
      }
    }
    return groups;
  }, [surahData]);

  const activePageGroup =
    selectedPageIdx !== 'all' && surahPages[selectedPageIdx]
      ? surahPages[selectedPageIdx]
      : null;

  const visibleAyahs = activePageGroup ? activePageGroup.ayahs : surahData?.ayahs ?? [];

  const handleJumpToAyah = (ayahNumber: number) => {
    if (!surahData) return;
    if (selectedPageIdx !== 'all') {
      const pIdx = surahPages.findIndex((pg) =>
        pg.ayahs.some((a) => a.a === ayahNumber),
      );
      if (pIdx >= 0) setSelectedPageIdx(pIdx);
    }
    setHighlightedAyahNo(ayahNumber);
    window.setTimeout(() => {
      const target = document.getElementById(`mushaf-ayah-${selectedSurahNo}-${ayahNumber}`);
      target?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 80);
    window.setTimeout(() => {
      setHighlightedAyahNo((curr) => (curr === ayahNumber ? null : curr));
    }, 2600);
  };

  const savedNoteKeys = useMemo(
    () => new Set(savedNotes.map((n) => n.key)),
    [savedNotes],
  );

  const activeTadabburAyah = useMemo(() => {
    if (!surahData || activeTadabburAyahNo === null) return null;
    return surahData.ayahs.find((a) => a.a === activeTadabburAyahNo) ?? null;
  }, [surahData, activeTadabburAyahNo]);

  const activeTadabburAyahIndex = useMemo(() => {
    if (!surahData || activeTadabburAyahNo === null) return -1;
    return surahData.ayahs.findIndex((a) => a.a === activeTadabburAyahNo);
  }, [surahData, activeTadabburAyahNo]);

  const activeTafsirEntry = useMemo(() => {
    if (!tafsirSurah || activeTadabburAyahNo === null) return null;
    return tafsirSurah.ayahs.find((a) => a.a === activeTadabburAyahNo) ?? null;
  }, [tafsirSurah, activeTadabburAyahNo]);

  const openAyahMeaning = (ayahNumber: number, scrollPanel = true) => {
    hasUserNavigatedRef.current = true;
    setActiveTadabburAyahNo(ayahNumber);
    setHighlightedAyahNo(ayahNumber);
    if (surahData && selectedPageIdx !== 'all') {
      const pIdx = surahPages.findIndex((pg) =>
        pg.ayahs.some((a) => a.a === ayahNumber),
      );
      if (pIdx >= 0 && pIdx !== selectedPageIdx) setSelectedPageIdx(pIdx);
    }
    if (surahData) {
      const targetAyah = surahData.ayahs.find((a) => a.a === ayahNumber);
      void saveLastReadPosition({
        surahNumber: selectedSurahNo,
        surahName: surahData.name.trim(),
        pageNumber: targetAyah?.p,
        ayahNumber,
        updatedAt: new Date().toISOString(),
      });
      setResumeCandidate(null);
    }
    if (scrollPanel) {
      window.setTimeout(() => {
        meaningPanelContainerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 90);
    }
  };

  const handleToggleSaveCurrentNote = () => {
    if (!surahData || !activeTadabburAyah || !activeTafsirEntry) return;
    const key = `${selectedSurahNo}:${activeTadabburAyah.a}`;
    setSavedNotes((prev) => {
      const exists = prev.some((n) => n.key === key);
      const next = exists
        ? prev.filter((n) => n.key !== key)
        : [
            {
              key,
              surahNumber: selectedSurahNo,
              surahName: surahData.name.trim(),
              ayahNumber: activeTadabburAyah.a,
              tafsirText: activeTafsirEntry.t,
              savedAt: new Date().toISOString(),
            },
            ...prev,
          ];
      void saveSavedTadabburNotes(next);
      return next;
    });
  };

  const handleRemoveSavedNote = (key: string) => {
    setSavedNotes((prev) => {
      const next = prev.filter((n) => n.key !== key);
      void saveSavedTadabburNotes(next);
      return next;
    });
  };

  const jumpToSurah = (surahNo: number, scroll = false) => {
    hasUserNavigatedRef.current = true;
    setResumeCandidate(null);
    const target = clampToPrescribedSurah(surahNo);
    setSelectedSurahNo(target);
    setLegendFilter('all');
    onSurahChange?.(target);
    const entry = getPrescribedSurahEntry(target);
    if (entry && gradeFilter !== 'all' && entry.grade !== gradeFilter) {
      setGradeFilter('all');
    }
    if (scroll) {
      readerTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const handleResumeReading = () => {
    if (!resumeCandidate) return;
    hasUserNavigatedRef.current = true;
    const targetSurah = clampToPrescribedSurah(resumeCandidate.surahNumber);
    const targetPage = resumeCandidate.pageNumber ?? null;
    const targetAyah = resumeCandidate.ayahNumber ?? null;
    setResumeCandidate(null);
    setLegendFilter('all');

    if (targetSurah === selectedSurahNo && surahData) {
      if (targetAyah) {
        handleJumpToAyah(targetAyah);
      } else if (targetPage !== null) {
        const idx = surahPages.findIndex((pg) => pg.page === targetPage);
        if (idx >= 0) handleSelectPage(idx, true);
      }
      return;
    }

    if (targetAyah) {
      pendingAyahJumpRef.current = {surahNo: targetSurah, ayahNo: targetAyah};
    } else if (targetPage !== null) {
      pendingResumePageRef.current = targetPage;
    }

    const entry = getPrescribedSurahEntry(targetSurah);
    if (entry && gradeFilter !== 'all' && entry.grade !== gradeFilter) {
      setGradeFilter('all');
    }
    setSelectedSurahNo(targetSurah);
    onSurahChange?.(targetSurah);
    readerTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const handleToggleSurahRuleSpotlight = () => {
    if (!colorsEnabled) setColorsEnabled(true);
    setLegendFilter((curr) =>
      curr === activeEntry.highlightKind ? 'all' : activeEntry.highlightKind,
    );
  };

  const handleSelectGradeFilter = (nextGrade: 'all' | CurriculumBookId) => {
    setGradeFilter(nextGrade);
    setSurahSearch('');
    if (nextGrade !== 'all' && activeEntry.grade !== nextGrade) {
      const firstInGrade = PRESCRIBED_SURAH_ENTRIES.find((s) => s.grade === nextGrade);
      if (firstInGrade) {
        hasUserNavigatedRef.current = true;
        setResumeCandidate(null);
        setLegendFilter('all');
        setSelectedSurahNo(firstInGrade.n);
        onSurahChange?.(firstInGrade.n);
      }
    }
  };

  const handleOpenSavedNote = (note: SavedTadabburNote) => {
    setShowSavedNotesDrawer(false);
    if (!PRESCRIBED_SURAH_NUMBERS_SET.has(note.surahNumber)) return;
    if (note.surahNumber === selectedSurahNo) {
      openAyahMeaning(note.ayahNumber, true);
    } else {
      pendingAyahJumpRef.current = {
        surahNo: note.surahNumber,
        ayahNo: note.ayahNumber,
      };
      jumpToSurah(note.surahNumber, true);
    }
  };

  const handleSelectPage = (pageChoice: number | 'all', scrollToReader = false) => {
    hasUserNavigatedRef.current = true;
    setSelectedPageIdx(pageChoice);
    setHighlightedAyahNo(null);
    if (scrollToReader) {
      readerTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  // Persist last read position automatically after the user navigates
  useEffect(() => {
    if (!hasUserNavigatedRef.current || !surahData || loadingSurah) return;
    const currentPageNo = activePageGroup?.page ?? surahPages[0]?.page;
    void saveLastReadPosition({
      surahNumber: selectedSurahNo,
      surahName: surahData.name.trim(),
      pageNumber: currentPageNo,
      ayahNumber: activeTadabburAyahNo ?? undefined,
      updatedAt: new Date().toISOString(),
    });
  }, [selectedSurahNo, surahData, loadingSurah, activePageGroup?.page, surahPages, activeTadabburAyahNo]);

  // Keyboard shortcuts for RTL page navigation (ArrowLeft = next page, ArrowRight = previous page)
  useEffect(() => {
    if (surahPages.length <= 1 || selectedPageIdx === 'all') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return;
        }
      }
      if (e.key === 'ArrowLeft' && selectedPageIdx < surahPages.length - 1) {
        e.preventDefault();
        handleSelectPage(selectedPageIdx + 1, true);
      } else if (e.key === 'ArrowRight' && selectedPageIdx > 0) {
        e.preventDefault();
        handleSelectPage(selectedPageIdx - 1, true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [surahPages.length, selectedPageIdx]);

  const displaySurahName = surahData?.name.trim() ?? activeEntry.name;
  const activeScopeLabel =
    gradeFilter !== 'all' && navigationList.length === gradeScopedSurahs.length
      ? PRESCRIBED_GRADE_META.find((g) => g.id === gradeFilter)?.label ?? 'المقرر'
      : 'مقرر الرابع–السادس';

  return (
    <div ref={readerTopRef} className="scroll-mt-20">
      {/* TOP CONTROL DECK: Strictly 23 Prescribed Grades 4–6 Surahs + Isolated Audio Bar */}
      <div className="bg-[#3D4836] p-4 text-[#FAF8F5] sm:p-6">
        {/* Row 1: Title, Grade & Tajweed Theme Badges + Search / Select */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#F5DF9D]">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" aria-hidden="true" />
              <span>المصحف المقرّر حصراً للرابع والخامس والسادس ابتدائي (23 سورة · ورش عن نافع)</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <h3 className="font-display text-2xl font-bold text-[#FAF8F5] tabular-nums">
                سورة {displaySurahName}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#C5A059]/45 bg-[#2A3325] px-2.5 py-0.5 text-[11px] font-bold text-[#F5DF9D]">
                <GraduationCap className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
                <span>{activeEntry.gradeLabel}</span>
              </span>
              <button
                type="button"
                aria-pressed={colorsEnabled && legendFilter === activeEntry.highlightKind}
                onClick={handleToggleSurahRuleSpotlight}
                title="اضغط لإضاءة مواضع هذه القاعدة فقط داخل آيات السورة"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  colorsEnabled && legendFilter === activeEntry.highlightKind
                    ? 'border-[#FAF8F5] text-[#FFFFFF] shadow-xs'
                    : 'border-[#FAF8F5]/25 bg-[#2A3325] text-[#EDE9E0] hover:border-[#C5A059]'
                }`}
                style={
                  colorsEnabled && legendFilter === activeEntry.highlightKind
                    ? {backgroundColor: activeEntry.themeHex}
                    : undefined
                }
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      colorsEnabled && legendFilter === activeEntry.highlightKind
                        ? '#FFFFFF'
                        : activeEntry.themeHex,
                  }}
                  aria-hidden="true"
                />
                <span>
                  {colorsEnabled && legendFilter === activeEntry.highlightKind
                    ? `تركيز: ${activeEntry.themeLabel}`
                    : `ركّز على: ${activeEntry.themeLabel}`}
                </span>
              </button>
            </div>
            {selectedMeta && (
              <p className="mt-1 text-xs font-semibold text-[#E5E0D5] tabular-nums">
                {selectedMeta.count} آية · الجزء {selectedMeta.jozz} · صفحة المصحف {selectedMeta.page}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 lg:col-span-6">
            <div className="relative sm:col-span-5">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C5A059]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={surahSearch}
                onChange={(e) => setSurahSearch(e.target.value)}
                placeholder="ابحث ضمن السور المقررة..."
                aria-label="بحث ضمن السور الـ 23 المقررة"
                className="min-h-[42px] w-full rounded-xl border border-[#C5A059]/45 bg-[#2A3325] py-2 pr-9 pl-3 text-sm font-bold text-[#FAF8F5] placeholder:text-[#C5C8BE] focus:border-[#C5A059] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-7">
              <select
                aria-label="اختيار سورة من السور المقررة"
                value={filteredSurahs.some((s) => s.n === selectedSurahNo) ? selectedSurahNo : ''}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val > 0) jumpToSurah(val);
                }}
                className="min-h-[42px] w-full rounded-xl border border-[#C5A059]/65 bg-[#2A3325] px-3.5 py-2 text-sm font-bold text-[#FAF8F5] cursor-pointer focus:border-[#C5A059] focus:outline-none tabular-nums"
              >
                {filteredSurahs.length === 0 ? (
                  <option value="">لا توجد سورة مطابقة للبحث</option>
                ) : (
                  <>
                    {!filteredSurahs.some((s) => s.n === selectedSurahNo) && (
                      <option value="">اختر من النتائج ({filteredSurahs.length})</option>
                    )}
                    {filteredSurahs.map((s) => (
                      <option key={`mushaf-opt-${s.n}`} value={s.n}>
                        سورة {s.name} — {s.shortGradeLabel}
                        {s.meta ? ` (${s.meta.count} آية)` : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Grade Level Filter Tabs (الكل 23 / الرابع 8 / الخامس 11 / السادس 4) */}
        <div
          role="tablist"
          aria-label="تصفية السور المقررة حسب المستوى الدراسي"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#FAF8F5]/12 pt-3"
        >
          {PRESCRIBED_GRADE_META.map((grade) => {
            const active = gradeFilter === grade.id;
            return (
              <button
                key={`grade-tab-${grade.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectGradeFilter(grade.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                  active
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#22291E]'
                    : 'border-[#FAF8F5]/20 bg-[#2E3729] text-[#F5DF9D] hover:border-[#C5A059]/65'
                }`}
              >
                <span>{grade.label}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] ${
                    active ? 'bg-[#22291E]/15 text-[#22291E]' : 'bg-[#FAF8F5]/12 text-[#EDE9E0]'
                  }`}
                >
                  {grade.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Prescribed Surah Chips for the Active Grade Filter */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
          {filteredSurahs.map((s) => {
            const active = selectedSurahNo === s.n;
            return (
              <button
                key={`presc-${s.n}`}
                type="button"
                onClick={() => jumpToSurah(s.n)}
                title={`سورة ${s.name} — ${s.gradeLabel} (${s.themeLabel})`}
                className={`inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-[#FAF8F5] bg-[#FAF8F5] text-[#22291E] shadow-xs'
                    : 'border-[#FAF8F5]/18 bg-[#2E3729] text-[#EDE9E0] hover:border-[#C5A059]/70'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{backgroundColor: s.themeHex}}
                  aria-hidden="true"
                />
                <span>{s.name}</span>
                {cachedSurahNumbers[s.n] && (
                  <CheckCircle2
                    className={`h-3 w-3 shrink-0 ${active ? 'text-[#198245]' : 'text-[#5CE08F]'}`}
                    aria-label="محفوظة صوتياً دون إنترنت"
                  />
                )}
              </button>
            );
          })}
          {filteredSurahs.length === 0 && (
            <span className="text-xs font-semibold text-[#E5E0D5]">
              لا توجد سورة مطابقة للبحث ضمن هذا المستوى.
            </span>
          )}
        </div>

        {/* Row 2: Isolated Audio Bar (never re-renders colored ayahs during playback) */}
        <SurahAudioBar
          surahNumber={selectedSurahNo}
          surahName={displaySurahName}
          activeReciterId={activeReciterId}
          onSelectReciterId={handleSelectReciter}
          scopeLabel={
            gradeFilter === 'all'
              ? 'المقرر كله'
              : PRESCRIBED_GRADE_META.find((g) => g.id === gradeFilter)?.label ?? 'المقرر'
          }
          scopeSurahs={gradeScopedSurahs}
        />
      </div>

      {/* READER TOOLBAR: Tajweed Color Toggle, Mushaf vs List, Font Size */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#C5A059]/25 bg-[#F4F0E8] px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={colorsEnabled}
            onClick={() => setColorsEnabled((prev) => !prev)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
              colorsEnabled
                ? 'border-[#1D5B79] bg-[#1D5B79] text-[#FAF8F5]'
                : 'border-[#3D4836]/20 bg-[#FFFFFF] text-[#333D2D]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{colorsEnabled ? 'التجويد الملوّن: مفعّل' : 'إظهار ألوان التجويد'}</span>
          </button>

          {colorsEnabled && legendFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setLegendFilter('all')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#C5A059] bg-[#FDF6E3] px-3 py-1 text-xs font-bold text-[#6E4D12] hover:bg-[#F7E8C1] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>عرض كل الألوان</span>
            </button>
          )}

          {colorsEnabled && (
            <button
              type="button"
              onClick={() => setShowLegend((prev) => !prev)}
              className="inline-flex min-h-[34px] items-center rounded-lg border border-[#C5A059]/45 bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#6E4D12] hover:bg-[#FDF6E3] cursor-pointer"
            >
              {showLegend ? 'إخفاء دليل الألوان' : 'دليل الألوان'}
            </button>
          )}

          <div className="inline-flex overflow-hidden rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF]">
            <button
              type="button"
              onClick={() => setViewMode('mushaf')}
              className={`min-h-[34px] px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                viewMode === 'mushaf'
                  ? 'bg-[#3D4836] text-[#F5DF9D]'
                  : 'text-[#333D2D] hover:bg-[#FAF8F5]'
              }`}
            >
              عرض المصحف
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`min-h-[34px] border-r border-[#3D4836]/15 px-3 py-1 text-xs font-bold cursor-pointer transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#3D4836] text-[#F5DF9D]'
                  : 'text-[#333D2D] hover:bg-[#FAF8F5]'
              }`}
            >
              آية بآية
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF]">
            <button
              type="button"
              onClick={() => setFontScaleIndex((i) => Math.max(0, i - 1))}
              disabled={fontScaleIndex === 0}
              aria-label="تصغير خط الآيات"
              className="inline-flex h-[34px] w-[34px] items-center justify-center text-[#3D4836] hover:bg-[#FAF8F5] cursor-pointer disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="border-x border-[#3D4836]/12 px-2.5 text-[11px] font-bold text-[#3D4836]">
              حجم الخط
            </span>
            <button
              type="button"
              onClick={() => setFontScaleIndex((i) => Math.min(fontSizeClasses.length - 1, i + 1))}
              disabled={fontScaleIndex === fontSizeClasses.length - 1}
              aria-label="تكبير خط الآيات"
              className="inline-flex h-[34px] w-[34px] items-center justify-center text-[#3D4836] hover:bg-[#FAF8F5] cursor-pointer disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {onOpenOfflineTajweed && (
            <button
              type="button"
              onClick={onOpenOfflineTajweed}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1F8A4C]/35 bg-[#EBF4EE] px-3 py-1 text-xs font-bold text-[#145831] cursor-pointer hover:bg-[#DCECE2] whitespace-nowrap"
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مختبر التجويد والراء</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Tajweed Legend */}
      {colorsEnabled && showLegend && (
        <div className="border-b border-[#C5A059]/25 bg-[#FAF8F5] px-4 py-3 sm:px-6">
          <TajweedColorLegendBar
            colorsEnabled={colorsEnabled}
            onToggleColors={() => setColorsEnabled(false)}
            activeFilter={legendFilter}
            onSelectFilter={setLegendFilter}
            compact={true}
          />
        </div>
      )}

      {/* MAIN MUSHAF READING CANVAS */}
      <div className="bg-gradient-to-b from-[#FFFDF8] to-[#F7F0DF] px-4 py-6 sm:px-8 sm:py-8">
        {loadingSurah && (
          <div className="flex items-center justify-center gap-3 py-16 text-base font-bold text-[#3D4836]">
            <Loader2 className="h-6 w-6 animate-spin text-[#C5A059]" aria-hidden="true" />
            <span>جارٍ عرض آيات سورة {displaySurahName} برواية ورش...</span>
          </div>
        )}

        {surahError && (
          <p className="py-12 text-center text-base font-bold text-[#9F1A3F]">{surahError}</p>
        )}

        {!loadingSurah && !surahError && surahData && (
          <div className="mx-auto max-w-5xl space-y-4">
            {/* Resume Last Read Position Strip (appears when returning to a saved spot) */}
            {resumeCandidate &&
              (resumeCandidate.surahNumber !== selectedSurahNo ||
                (resumeCandidate.pageNumber &&
                  activePageGroup &&
                  resumeCandidate.pageNumber !== activePageGroup.page) ||
                Boolean(resumeCandidate.ayahNumber)) && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#C5A059]/50 bg-[#FBF4E1] px-4 py-2.5">
                  <p className="flex items-center gap-2 text-xs font-bold text-[#5E400C] tabular-nums">
                    <History className="h-4 w-4 shrink-0 text-[#8A6826]" aria-hidden="true" />
                    <span>
                      آخر موضع قراءة: سورة <strong>{resumeCandidate.surahName}</strong>
                      {resumeCandidate.pageNumber ? ` · ص ${resumeCandidate.pageNumber}` : ''}
                      {resumeCandidate.ayahNumber ? ` · الآية ${resumeCandidate.ayahNumber}` : ''}
                    </span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResumeReading}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#8A6826] bg-[#3D4836] px-3 py-1 text-xs font-bold text-[#F5DF9D] hover:bg-[#2E3729] cursor-pointer whitespace-nowrap"
                    >
                      <span>أكمل من حيث توقفت</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setResumeCandidate(null)}
                      aria-label="إخفاء شريط المتابعة"
                      className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-lg border border-[#C5A059]/45 bg-[#FFFFFF] text-[#5E400C] hover:bg-[#FAF5E8] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

            {/* Compact Ornate Moroccan Mabsout Surah Name Banner (Name Only, Zero Overlap) */}
            <MoroccanSurahBanner surahName={surahData.name} />

            {/* Easy Navigation Between Surah Pages, Parts & Ayahs */}
            {(surahPages.length > 1 || surahData.ayahs.length > 10) && (
              <div className="flex flex-col gap-3 rounded-xl border border-[#CFA246]/40 bg-[#FAF5E8] p-3 sm:p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#3D4836] tabular-nums">
                    {activePageGroup ? (
                      <span>
                        الصفحة <strong className="text-[#6E4D12]">{activePageGroup.page}</strong> من المصحف
                        {' · '}الآيات {activePageGroup.firstAyah} – {activePageGroup.lastAyah}
                      </span>
                    ) : (
                      <span>
                        كامل سورة {displaySurahName} ({surahData.ayahs.length} آية)
                        {surahPages.length > 0 && ` · الصفحات ${surahPages[0].page}–${surahPages[surahPages.length - 1].page}`}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {surahData.ayahs.length > 10 && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D4836]">
                        <span>انتقال لآية:</span>
                        <select
                          aria-label="الانتقال السريع إلى آية داخل السورة"
                          value=""
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (val > 0) handleJumpToAyah(val);
                          }}
                          className="min-h-[32px] rounded-lg border border-[#C5A059]/60 bg-[#FFFFFF] px-2 text-xs font-bold text-[#22291E] cursor-pointer tabular-nums"
                        >
                          <option value="">اختر رقم الآية</option>
                          {surahData.ayahs.map((a) => (
                            <option key={`jmp-${a.a}`} value={a.a}>
                              آية {a.a} (ص {a.p})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {surahPages.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectPage(selectedPageIdx === 'all' ? 0 : 'all')
                        }
                        className={`min-h-[32px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                          selectedPageIdx === 'all'
                            ? 'border-[#3D4836] bg-[#3D4836] text-[#F5DF9D]'
                            : 'border-[#C5A059]/60 bg-[#FFFFFF] text-[#6E4D12] hover:bg-[#FDF6E3]'
                        }`}
                      >
                        {selectedPageIdx === 'all' ? 'عرض صفحة بصفحة' : `عرض كل السورة (${surahPages.length} ص)`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Clickable Page Chips for effortless jumping */}
                {surahPages.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {surahPages.map((pg, idx) => {
                      const isActive = selectedPageIdx === idx;
                      return (
                        <button
                          key={`pg-${pg.page}`}
                          type="button"
                          onClick={() => handleSelectPage(idx)}
                          className={`min-h-[32px] shrink-0 rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                            isActive
                              ? 'border-[#630E13] bg-[#630E13] text-[#FBF1DC]'
                              : 'border-[#CFA246]/45 bg-[#FFFFFF] text-[#3D4836] hover:border-[#630E13]/60'
                          }`}
                        >
                          ص {pg.page} ({pg.firstAyah}–{pg.lastAyah})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tadabbur Cue & Offline Saved Notes Notebook Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C5A059]/35 bg-[#FFFDF7] px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#3D4836]">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" aria-hidden="true" />
                <span>
                  جميع السور الـ 23 المقرّرة مزوّدة بـ <strong className="text-[#6E4D12]">معاني الكلمات والتفسير الميسّر</strong> دون إنترنت — اضغط على أي آية للتدبّر
                </span>
              </p>

              {savedNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSavedNotesDrawer((prev) => !prev)}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                    showSavedNotesDrawer
                      ? 'border-[#183824] bg-[#183824] text-[#C6F4D6]'
                      : 'border-[#1F8A4C]/45 bg-[#EBF4EE] text-[#145831] hover:bg-[#DCECE2]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>دفتر فوائدي ({savedNotes.length})</span>
                </button>
              )}
            </div>

            {/* Saved Notes Notebook Drawer */}
            {showSavedNotesDrawer && savedNotes.length > 0 && (
              <div className="rounded-xl border border-[#1F8A4C]/40 bg-[#F4FBF6] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#145831]">
                    دفتر فوائدي القرآنية المحفوظة محلياً ({savedNotes.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowSavedNotesDrawer(false)}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#1F8A4C]/30 bg-[#FFFFFF] text-[#145831] cursor-pointer"
                    aria-label="إغلاق دفتر الفوائد"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {savedNotes.map((note) => (
                    <div
                      key={note.key}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#1F8A4C]/25 bg-[#FFFFFF] p-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSavedNote(note)}
                        className="text-right cursor-pointer"
                      >
                        <span className="block text-xs font-bold text-[#6E4D12] tabular-nums">
                          سورة {note.surahName} · الآية {note.ayahNumber}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#333D2D]">
                          {note.tafsirText}
                        </span>
                      </button>
                      <div className="flex items-center justify-end gap-2 border-t border-[#3D4836]/10 pt-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveSavedNote(note.key)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B1E3F] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verse Content — Open Natural Flow (Interactive Clickable Ayahs) */}
            {viewMode === 'mushaf' ? (
              <div
                dir="rtl"
                className={`rounded-2xl border border-[#CFA246]/40 bg-[#FFFEFA] p-5 text-justify shadow-xs sm:p-8 ${fontSizeClasses[fontScaleIndex]} text-[#1A2117]`}
              >
                {visibleAyahs.map((ayah) => {
                  const isHighlighted =
                    highlightedAyahNo === ayah.a || activeTadabburAyahNo === ayah.a;
                  const isSaved = savedNoteKeys.has(`${selectedSurahNo}:${ayah.a}`);
                  return (
                    <span
                      key={`m-${ayah.a}`}
                      id={`mushaf-ayah-${selectedSurahNo}-${ayah.a}`}
                      role="button"
                      tabIndex={0}
                      title="اضغط لعرض معاني الكلمات والتفسير الميسّر"
                      onClick={() => openAyahMeaning(ayah.a)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openAyahMeaning(ayah.a);
                        }
                      }}
                      className={`inline scroll-mt-24 rounded-md px-0.5 transition-colors duration-200 cursor-pointer hover:bg-[#FBF3DC]/75 focus:outline-none focus:ring-2 focus:ring-[#C5A059] ${
                        isHighlighted ? 'bg-[#FBF0CC] ring-1 ring-[#C5A059]' : ''
                      }`}
                    >
                      <ColoredWarshText
                        text={ayah.t}
                        colorsEnabled={colorsEnabled}
                        highlightKind={legendFilter}
                        useKfgqpcFont={true}
                      />
                      <AyahEndRosette number={ayah.a} />
                      {isSaved && (
                        <Bookmark
                          className="mr-0.5 inline h-3.5 w-3.5 align-middle text-[#1F8A4C] fill-[#1F8A4C]"
                          aria-label="آية محفوظة في دفتر فوائدي"
                        />
                      )}{' '}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div
                dir="rtl"
                className="divide-y divide-[#CFA246]/25 rounded-2xl border border-[#CFA246]/40 bg-[#FFFEFA] px-4 shadow-xs sm:px-7"
              >
                {visibleAyahs.map((ayah) => {
                  const isHighlighted =
                    highlightedAyahNo === ayah.a || activeTadabburAyahNo === ayah.a;
                  const isSaved = savedNoteKeys.has(`${selectedSurahNo}:${ayah.a}`);
                  return (
                    <div
                      key={`l-${ayah.a}`}
                      id={`mushaf-ayah-${selectedSurahNo}-${ayah.a}`}
                      role="button"
                      tabIndex={0}
                      title="اضغط لعرض معاني الكلمات والتفسير الميسّر"
                      onClick={() => openAyahMeaning(ayah.a)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openAyahMeaning(ayah.a);
                        }
                      }}
                      className={`scroll-mt-24 rounded-lg py-4 px-2 text-right transition-colors duration-200 cursor-pointer hover:bg-[#FBF3DC]/60 focus:outline-none focus:ring-2 focus:ring-[#C5A059] ${
                        isHighlighted ? 'bg-[#FBF0CC] px-3 ring-1 ring-[#C5A059]' : ''
                      } ${fontSizeClasses[fontScaleIndex]} text-[#1A2117]`}
                    >
                      <ColoredWarshText
                        text={ayah.t}
                        colorsEnabled={colorsEnabled}
                        highlightKind={legendFilter}
                        useKfgqpcFont={true}
                      />
                      <AyahEndRosette number={ayah.a} />
                      {isSaved && (
                        <Bookmark
                          className="mr-1.5 inline h-4 w-4 align-middle text-[#1F8A4C] fill-[#1F8A4C]"
                          aria-label="آية محفوظة في دفتر فوائدي"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Ayah Meanings & Authentic Al-Tafsir Al-Muyassar Panel */}
            {activeTadabburAyah && (
              <div ref={meaningPanelContainerRef} className="scroll-mt-24">
                <AyahMeaningPanel
                  surahNumber={selectedSurahNo}
                  surahName={surahData.name}
                  ayah={activeTadabburAyah}
                  tafsir={activeTafsirEntry}
                  tafsirSource={tafsirSurah?.source ?? 'التفسير الميسّر (مجمع الملك فهد)'}
                  isPrescribed={true}
                  isLoading={loadingTafsir}
                  isSaved={savedNoteKeys.has(`${selectedSurahNo}:${activeTadabburAyah.a}`)}
                  onToggleSave={handleToggleSaveCurrentNote}
                  hasPrev={activeTadabburAyahIndex > 0}
                  hasNext={
                    activeTadabburAyahIndex >= 0 &&
                    activeTadabburAyahIndex < surahData.ayahs.length - 1
                  }
                  onPrevAyah={() => {
                    const prev = surahData.ayahs[activeTadabburAyahIndex - 1];
                    if (prev) openAyahMeaning(prev.a, false);
                  }}
                  onNextAyah={() => {
                    const next = surahData.ayahs[activeTadabburAyahIndex + 1];
                    if (next) openAyahMeaning(next.a, false);
                  }}
                  onClose={() => {
                    setActiveTadabburAyahNo(null);
                    setHighlightedAyahNo(null);
                  }}
                  onJumpToPrescribedSurah={(targetNo) => {
                    pendingAyahJumpRef.current = {surahNo: targetNo, ayahNo: 1};
                    jumpToSurah(targetNo, true);
                  }}
                />
              </div>
            )}

            {/* Page-by-Page Navigation Bar (when viewing multi-page surah) */}
            {activePageGroup && surahPages.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#CFA246]/35 bg-[#FAF5E8] px-4 py-2.5">
                <button
                  type="button"
                  disabled={selectedPageIdx === 0}
                  onClick={() =>
                    handleSelectPage(Math.max(0, Number(selectedPageIdx) - 1), true)
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#630E13]/35 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-bold text-[#630E13] hover:bg-[#FDF4F4] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  <span>الصفحة السابقة من السورة</span>
                </button>

                <span className="text-xs font-bold text-[#5E400C] tabular-nums">
                  صفحة {Number(selectedPageIdx) + 1} من {surahPages.length} (ص {activePageGroup.page})
                </span>

                <button
                  type="button"
                  disabled={selectedPageIdx === surahPages.length - 1}
                  onClick={() =>
                    handleSelectPage(
                      Math.min(surahPages.length - 1, Number(selectedPageIdx) + 1),
                      true,
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#630E13] bg-[#630E13] px-3.5 py-1.5 text-xs font-bold text-[#FBF1DC] hover:bg-[#4E0A0E] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>الصفحة التالية من السورة</span>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Previous / Next Prescribed Surah Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={!prevSurahEntry}
                onClick={() => prevSurahEntry && jumpToSurah(prevSurahEntry.n, true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C5A059]/50 bg-[#FFFFFF] px-4 py-1.5 text-sm font-bold text-[#3D4836] hover:bg-[#FAF6EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
                <span>
                  {prevSurahEntry ? `السابقة: ${prevSurahEntry.name}` : 'السورة السابقة'}
                </span>
              </button>

              <span className="text-xs font-bold text-[#5E400C] tabular-nums">
                {currentNavIndex + 1} من {navigationList.length} ({activeScopeLabel})
              </span>

              <button
                type="button"
                disabled={!nextSurahEntry}
                onClick={() => nextSurahEntry && jumpToSurah(nextSurahEntry.n, true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C5A059]/50 bg-[#FFFFFF] px-4 py-1.5 text-sm font-bold text-[#3D4836] hover:bg-[#FAF6EC] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>
                  {nextSurahEntry ? `التالية: ${nextSurahEntry.name}` : 'السورة التالية'}
                </span>
                <ChevronLeft className="h-4 w-4 text-[#8A6826]" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
