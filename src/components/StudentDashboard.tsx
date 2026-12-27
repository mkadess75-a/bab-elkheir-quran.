import {
  Award,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Home,
  Palette,
  QrCode,
  RotateCcw,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  type CurriculumBookId,
  getPrescribedSurahEntry,
  PRESCRIBED_SURAH_ENTRIES,
  PRESCRIBED_SURAH_NUMBERS_SET,
  type WorkspaceTab,
} from '../data/platformData';
import {
  advanceSpacedReviewEntry,
  diffDaysFromTodayLocal,
  getTodayIsoLocal,
  inspectRealOfflinePackStatus,
  loadExamProgressSync,
  loadOfflinePackStatusSync,
  loadSpacedReviewSync,
  OFFLINE_PROGRESS_EVENT,
  type OfflinePackStatus,
  saveExamProgress,
  saveSpacedReview,
  type SpacedReviewScheduleMap,
  type StudentSession,
  type SurahExamStatus,
  syncWorkspaceDataToOfflineStorage,
} from '../services/offlineStore';
import {loadWarshSurahIndex, type WarshSurahIndexItem} from '../utils/warshRaaAnalyzer';
import {AccessibilityControls} from './AccessibilityControls';
import {EasyQuranHub} from './EasyQuranHub';
import {Footer} from './Footer';
import {InteractiveValuesStories} from './InteractiveValuesStories';
import {OfflineProgressBar} from './OfflineProgressBar';
import {ConnectivityBadge, PWAInstallButton} from './PWAInstallAndStatus';
import {RepetitionPlannerWidget} from './RepetitionPlannerWidget';
import {TajweedOfficialLab} from './TajweedOfficialLab';

interface StudentDashboardProps {
  session: StudentSession;
  initialTab?: WorkspaceTab;
  onTabChange?: (tab: WorkspaceTab) => void;
  selectedReciterId: string;
  onSelectReciterId: (reciterId: string) => void;
  onReturnHome: () => void;
}

const WORKSPACE_TABS: Array<{id: WorkspaceTab; label: string; icon: typeof Award}> = [
  {id: 'planner', label: 'مخطط التقدم والتكرار', icon: Award},
  {id: 'curriculums', label: 'مصحف التجويد الرقمي (EasyQuran)', icon: QrCode},
  {id: 'tajweed', label: 'النطق الصحيح والتجويد الملوّن', icon: Palette},
  {id: 'values', label: 'القيم الأخلاقية والقصص الإسلامية', icon: HeartHandshake},
];

export function StudentDashboard({
  session,
  initialTab = 'planner',
  onTabChange,
  selectedReciterId,
  onSelectReciterId,
  onReturnHome,
}: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  // Quran 114-surah index for offline mastery tracker
  const [surahIndex, setSurahIndex] = useState<WarshSurahIndexItem[]>([]);
  const [surahSearch, setSurahSearch] = useState('');

  // Local offline progress across the 114 surahs
  const [progressMap, setProgressMap] = useState<Record<string, SurahExamStatus>>(
    () => loadExamProgressSync().warsh114 ?? {},
  );

  // Dated spaced-repetition schedule (1 · 3 · 7 · 14 days) persisted offline
  const [spacedReviewMap, setSpacedReviewMap] = useState<SpacedReviewScheduleMap>(() =>
    loadSpacedReviewSync(),
  );

  // Tracker scope and filter controls
  const [trackerScope, setTrackerScope] = useState<'prescribed' | CurriculumBookId | 'all114'>(
    'prescribed',
  );
  const [trackerStatusFilter, setTrackerStatusFilter] = useState<
    'all' | SurahExamStatus | 'due_today'
  >('all');
  const [confirmResetProgress, setConfirmResetProgress] = useState(false);

  // Offline pack sync state (114 Warsh surah JSONs + fonts)
  const [offlineStatus, setOfflineStatus] = useState<OfflinePackStatus>(() =>
    loadOfflinePackStatusSync(),
  );
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  // Controlled surah selection for jumping directly from interactive stories into the Mushaf reader
  const [focusedMushafSurahNo, setFocusedMushafSurahNo] = useState<number>(67);

  useEffect(() => {
    setActiveTab(initialTab);
    setIsHeaderVisible(true);
  }, [initialTab]);

  // Smooth auto-hide header on scroll down; reveal on scroll up
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const delta = currentY - lastScrollY;
        if (currentY <= 70) {
          setIsHeaderVisible(true);
        } else if (delta > 10 && currentY > 110) {
          setIsHeaderVisible(false);
          setMobileToolsOpen(false);
        } else if (delta < -8) {
          setIsHeaderVisible(true);
        }
        lastScrollY = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, {passive: true});
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    void loadWarshSurahIndex()
      .then((list) => {
        if (active) setSurahIndex(list);
      })
      .catch(() => {
        // Offline cache will serve when available
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep header offline status strictly synced with real Cache API & background auto-sync events
  useEffect(() => {
    let active = true;
    void inspectRealOfflinePackStatus().then((status) => {
      if (active) setOfflineStatus((prev) => (prev.syncing ? prev : status));
    });

    const handleOfflineProgress = (event: Event) => {
      const custom = event as CustomEvent<OfflinePackStatus>;
      if (custom.detail) {
        setOfflineStatus(custom.detail);
        setIsSyncingOffline(custom.detail.syncing);
      }
    };

    window.addEventListener(OFFLINE_PROGRESS_EVENT, handleOfflineProgress);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_PROGRESS_EVENT, handleOfflineProgress);
    };
  }, []);

  const selectWorkspaceTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      setIsHeaderVisible(true);
      onTabChange?.(tab);
    },
    [onTabChange],
  );

  const cycleSurahStatus = (surahNo: number) => {
    const key = String(surahNo);
    const current = progressMap[key] ?? 'not_started';
    const next: SurahExamStatus =
      current === 'not_started' ? 'in_progress' : current === 'in_progress' ? 'passed' : 'not_started';
    const updated = {...progressMap, [key]: next};
    setProgressMap(updated);
    const fullMap = loadExamProgressSync();
    void saveExamProgress({...fullMap, warsh114: updated});
  };

  const handleResetProgress = () => {
    setProgressMap({});
    const fullMap = loadExamProgressSync();
    void saveExamProgress({...fullMap, warsh114: {}});
    setConfirmResetProgress(false);
  };

  const handleMarkReviewed = useCallback(
    (surahNo: number) => {
      const key = String(surahNo);
      const nextEntry = advanceSpacedReviewEntry(spacedReviewMap[key], surahNo);
      const updatedSchedule = {...spacedReviewMap, [key]: nextEntry};
      setSpacedReviewMap(updatedSchedule);
      void saveSpacedReview(updatedSchedule);

      // Auto-sync surah mastery status when spaced review progresses
      setProgressMap((prev) => {
        const current = prev[key] ?? 'not_started';
        const targetStatus: SurahExamStatus =
          nextEntry.stage >= 4 ? 'passed' : current === 'not_started' ? 'in_progress' : current;
        if (targetStatus === current) return prev;
        const updated = {...prev, [key]: targetStatus};
        const fullMap = loadExamProgressSync();
        void saveExamProgress({...fullMap, warsh114: updated});
        return updated;
      });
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

  const handleScheduleToday = useCallback((surahNo: number) => {
    const key = String(surahNo);
    const today = getTodayIsoLocal();
    setSpacedReviewMap((prev) => {
      if (prev[key]) return prev;
      const updated: SpacedReviewScheduleMap = {
        ...prev,
        [key]: {
          surahNumber: surahNo,
          stage: 0,
          lastReviewedDate: today,
          nextDueDate: today,
          reviewCount: 0,
        },
      };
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

  const handleSyncOfflinePack = async () => {
    if (isSyncingOffline) return;
    setIsSyncingOffline(true);
    const result = await syncWorkspaceDataToOfflineStorage(session.levelId, (status) => {
      setOfflineStatus(status);
      setIsSyncingOffline(status.syncing);
    });
    setOfflineStatus(result);
    setIsSyncingOffline(false);
  };

  const surahNameByNo = useMemo(() => {
    const map: Record<number, string> = {};
    for (const entry of PRESCRIBED_SURAH_ENTRIES) {
      map[entry.n] = entry.name;
    }
    for (const s of surahIndex) {
      map[s.n] = s.name;
    }
    return map;
  }, [surahIndex]);

  const scopeSurahs = useMemo(() => {
    if (trackerScope === 'all114') {
      return surahIndex.map((s) => ({n: s.n, name: s.name}));
    }
    const entries =
      trackerScope === 'prescribed'
        ? PRESCRIBED_SURAH_ENTRIES
        : PRESCRIBED_SURAH_ENTRIES.filter((e) => e.grade === trackerScope);
    return entries.map((e) => ({n: e.n, name: surahNameByNo[e.n] ?? e.name}));
  }, [trackerScope, surahIndex, surahNameByNo]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    return scopeSurahs.filter((s) => {
      if (q && !s.name.includes(q) && String(s.n) !== q) return false;
      if (trackerStatusFilter === 'all') return true;
      if (trackerStatusFilter === 'due_today') {
        const scheduled = spacedReviewMap[String(s.n)];
        return Boolean(scheduled && diffDaysFromTodayLocal(scheduled.nextDueDate) <= 0);
      }
      const st = progressMap[String(s.n)] ?? 'not_started';
      return st === trackerStatusFilter;
    });
  }, [scopeSurahs, surahSearch, trackerStatusFilter, spacedReviewMap, progressMap]);

  const progressStats = useMemo(() => {
    let passed = 0;
    let inProgress = 0;
    let notStarted = 0;
    let dueToday = 0;
    for (const s of scopeSurahs) {
      const key = String(s.n);
      const st = progressMap[key] ?? 'not_started';
      if (st === 'passed') passed++;
      else if (st === 'in_progress') inProgress++;
      else notStarted++;
      const scheduled = spacedReviewMap[key];
      if (scheduled && diffDaysFromTodayLocal(scheduled.nextDueDate) <= 0) {
        dueToday++;
      }
    }
    const total = scopeSurahs.length || (trackerScope === 'all114' ? 114 : 23);
    const percent = total > 0 ? Math.round((passed / total) * 100) : 0;
    return {passed, inProgress, notStarted, dueToday, total, percent};
  }, [scopeSurahs, progressMap, spacedReviewMap, trackerScope]);

  const handleOpenSurahInReader = useCallback(
    (surahNo: number) => {
      setFocusedMushafSurahNo(surahNo);
      selectWorkspaceTab('curriculums');
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [selectWorkspaceTab],
  );

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAF8F5] text-[#22291E]" dir="rtl">
      {/* Subtle floating reveal button shown only when header auto-hides */}
      <button
        type="button"
        onClick={() => setIsHeaderVisible(true)}
        aria-label="إظهار القائمة العلوية"
        className={`fixed left-1/2 top-2 z-50 inline-flex min-h-[36px] -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#C5A059]/75 bg-[#3D4836]/95 px-4 py-1 text-xs font-bold text-[#FAF8F5] shadow-lg backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer hover:bg-[#2F3829] ${
          isHeaderVisible
            ? 'pointer-events-none -translate-y-12 opacity-0'
            : 'pointer-events-auto translate-y-0 opacity-100'
        }`}
      >
        <ChevronDown className="h-3.5 w-3.5 text-[#F5DF9D]" aria-hidden="true" />
        <span>إظهار القائمة</span>
      </button>

      {/* Smooth Auto-Hiding Workspace Header */}
      <header
        className={`sticky top-0 z-40 border-b border-[#C5A059]/35 bg-[#3D4836] text-[#FAF8F5] shadow-md transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform print:hidden ${
          isHeaderVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
        }`}
      >
        <div className="flex w-full flex-col gap-3 px-4 py-3 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10 xl:px-12 2xl:px-16">
          {/* Brand lockup + mobile compact toggles */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/assets/aistudio/LOGO-BAB-ELKHEIR-._ec0a434c.png"
                alt="شعار منصة باب الخير"
                className="h-10 w-auto shrink-0 rounded-lg bg-[#FAF8F5] p-1 object-contain"
              />
              <div className="min-w-0">
                <h1 className="truncate font-display text-base font-bold text-[#FAF8F5] sm:text-lg">
                  لوحة المتعلم — منصة باب الخير
                </h1>
                <p className="truncate text-xs text-[#F5DF9D]">
                  فضاء مفتوح · رواية ورش عن نافع من طريق الأزرق
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 md:hidden">
              <button
                type="button"
                onClick={() => setMobileToolsOpen((prev) => !prev)}
                aria-expanded={mobileToolsOpen}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FAF8F5]/25 bg-[#2E3729] px-3 py-1.5 text-xs font-bold text-[#FAF8F5] cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#F5DF9D]" aria-hidden="true" />
                <span>أدوات</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsHeaderVisible(false);
                  setMobileToolsOpen(false);
                }}
                aria-label="إخفاء الشريط العلوي"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#FAF8F5]/25 bg-[#2E3729] text-[#F5DF9D] cursor-pointer"
              >
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Utility controls (collapsible on mobile, single row on desktop) */}
          <div
            className={`${
              mobileToolsOpen ? 'flex' : 'hidden'
            } flex-wrap items-center gap-2 md:flex md:justify-end`}
          >
            <ConnectivityBadge />
            <AccessibilityControls variant="dark" />
            <PWAInstallButton variant="dark" />
            <button
              type="button"
              onClick={() => void handleSyncOfflinePack()}
              disabled={isSyncingOffline}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C5A059]/60 bg-[#2E3729] px-3 py-1.5 text-xs font-bold text-[#FAF8F5] hover:border-[#C5A059] cursor-pointer disabled:opacity-70 whitespace-nowrap"
            >
              <WifiOff className="h-3.5 w-3.5 text-[#F5DF9D]" aria-hidden="true" />
              <span>
                {isSyncingOffline || offlineStatus.syncing
                  ? `جارٍ الحفظ (${offlineStatus.cachedSurahsCount}/${offlineStatus.totalSurahsCount || 114})`
                  : offlineStatus.cached
                    ? 'المصحف محفوظ دون إنترنت'
                    : `حفظ الـ 114 سورة (${offlineStatus.cachedSurahsCount}/114)`}
              </span>
            </button>
            <button
              type="button"
              onClick={onReturnHome}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FAF8F5]/25 bg-[#2E3729] px-3 py-1.5 text-xs font-bold text-[#FAF8F5] hover:border-[#C5A059] cursor-pointer whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5 text-[#F5DF9D]" aria-hidden="true" />
              <span>الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => setIsHeaderVisible(false)}
              className="hidden min-h-[38px] items-center gap-1 rounded-lg border border-[#FAF8F5]/20 bg-[#2E3729] px-2.5 py-1.5 text-xs font-bold text-[#F5DF9D] hover:border-[#C5A059] cursor-pointer md:inline-flex whitespace-nowrap"
              title="إخفاء الشريط لتوسيع مساحة القراءة والاختبار"
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
              <span>إخفاء</span>
            </button>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <nav
          aria-label="أقسام لوحة المتعلم"
          className="flex w-full items-center gap-1 overflow-x-auto border-t border-[#FAF8F5]/12 bg-[#323B2C] px-4 sm:px-8 lg:px-10 xl:px-12 2xl:px-16"
        >
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectWorkspaceTab(tab.id)}
                className={`inline-flex min-h-[46px] shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#C5A059] text-[#F5DF9D]'
                    : 'border-transparent text-[#E5E0D5] hover:text-[#FFFFFF]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="w-full flex-1 px-4 py-7 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
        <div className="print:hidden">
          <OfflineProgressBar variant="full" onSyncRequest={() => void handleSyncOfflinePack()} />
        </div>
        {/* TAB 1: Repetition Planner & 114-Surah Offline Tracker */}
        {activeTab === 'planner' && (
          <section aria-label="مخطط التقدم القرآني وأدوات التكرار" className="space-y-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#C5A059]/30 pb-5 lg:flex-row lg:items-end">
              <div>
                <p className="text-sm font-bold text-[#1F8A4C]">
                  حفظ محلي تلقائي على جهازك دون حساب · متابعة السور الـ 23 المقرّرة أو المصحف الكامل (114 سورة)
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#22291E] sm:text-3xl">
                  أدوات التكرار وجدول المراجعة المتباعدة
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[#3D4836] tabular-nums">
                <span>متقَن: {progressStats.passed}</span>
                <span>قيد المراجعة: {progressStats.inProgress}</span>
                <span>مستحقة اليوم: {progressStats.dueToday}</span>
                <span>النطاق: {progressStats.total}</span>
              </div>
            </div>

            <RepetitionPlannerWidget
              scheduleMap={spacedReviewMap}
              surahNameByNo={surahNameByNo}
              onMarkReviewed={handleMarkReviewed}
              onRemoveScheduled={handleRemoveScheduled}
              onSeedGrade={handleSeedGrade}
              onOpenSurah={handleOpenSurahInReader}
            />

            {/* Upgraded Mastery Board (23 Prescribed Default / Grades 4–6 / Full 114 Surahs) */}
            <div className="rounded-2xl border border-[#C5A059]/35 bg-[#FFFFFF] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col justify-between gap-4 border-b border-[#3D4836]/12 pb-4 lg:flex-row lg:items-center">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold text-[#22291E]">
                    سجل متابعة الحفظ والإتقان ({progressStats.total} سورة)
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4B5544]">
                    اضغط على بطاقة أي سورة لتبديل حالتها: لم يبدأ ← قيد المراجعة ← متقَن، أو أضفها مباشرةً لجدول المراجعة.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={surahSearch}
                    onChange={(e) => setSurahSearch(e.target.value)}
                    placeholder="ابحث باسم السورة أو رقمها..."
                    className="min-h-[40px] rounded-lg border border-[#3D4836]/20 bg-[#FAF8F5] px-3 text-sm text-[#141A10] placeholder:text-[#6B7364]"
                  />

                  {confirmResetProgress ? (
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2410C]/40 bg-[#FFF7ED] px-2.5 py-1">
                      <span className="text-xs font-bold text-[#9A3412]">تصفير الكل؟</span>
                      <button
                        type="button"
                        onClick={handleResetProgress}
                        className="min-h-[30px] rounded-md bg-[#C2410C] px-2.5 text-xs font-bold text-white cursor-pointer hover:bg-[#9A3412]"
                      >
                        تأكيد التصفير
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetProgress(false)}
                        className="min-h-[30px] rounded-md border border-[#3D4836]/20 bg-white px-2.5 text-xs font-bold text-[#3D4836] cursor-pointer hover:bg-[#FAF8F5]"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetProgress(true)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تصفير السجل</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Scope Tabs + Completion Bar */}
              <div className="mt-4 flex flex-col gap-3 border-b border-[#3D4836]/10 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {id: 'prescribed', label: 'المقرّرة (23)'},
                      {id: 'grade4', label: 'الرابع (8)'},
                      {id: 'grade5', label: 'الخامس (11)'},
                      {id: 'grade6', label: 'السادس (4)'},
                      {id: 'all114', label: 'كل المصحف (114)'},
                    ] as const
                  ).map((scope) => {
                    const active = trackerScope === scope.id;
                    return (
                      <button
                        key={scope.id}
                        type="button"
                        onClick={() => {
                          setTrackerScope(scope.id);
                          setConfirmResetProgress(false);
                        }}
                        className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[#3D4836] bg-[#3D4836] text-[#FAF8F5]'
                            : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#3D4836] hover:border-[#C5A059]'
                        }`}
                      >
                        {scope.label}
                      </button>
                    );
                  })}
                </div>

                {/* Live Completion Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#3D4836] tabular-nums">
                    <span>
                      نسبة الإتقان في النطاق المختار: {progressStats.passed} / {progressStats.total}
                    </span>
                    <span className="text-[#1F8A4C]">{progressStats.percent}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#3D4836]/10">
                    <div
                      className="h-full rounded-full bg-[#1F8A4C] transition-all duration-300"
                      style={{width: `${progressStats.percent}%`}}
                    />
                  </div>
                </div>

                {/* Status Filter Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {id: 'all', label: `الكل (${progressStats.total})`},
                      {id: 'not_started', label: `لم يبدأ (${progressStats.notStarted})`},
                      {id: 'in_progress', label: `قيد المراجعة (${progressStats.inProgress})`},
                      {id: 'passed', label: `متقَن (${progressStats.passed})`},
                      {id: 'due_today', label: `مستحقة اليوم (${progressStats.dueToday})`},
                    ] as const
                  ).map((chip) => {
                    const active = trackerStatusFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setTrackerStatusFilter(chip.id)}
                        className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                          active
                            ? chip.id === 'due_today'
                              ? 'border-[#C5A059] bg-[#FBF6E9] text-[#6E4D12]'
                              : 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                            : 'border-[#3D4836]/15 bg-white text-[#4B5544] hover:border-[#C5A059]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredSurahs.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-[#3D4836]/25 bg-[#FAF8F5] p-6 text-center text-sm font-bold text-[#4B5544]">
                  لا توجد سور مطابقة للتصفية الحالية.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {filteredSurahs.map((s) => {
                    const st = progressMap[String(s.n)] ?? 'not_started';
                    const isPrescribed = PRESCRIBED_SURAH_NUMBERS_SET.has(s.n);
                    const prescribedMeta = isPrescribed ? getPrescribedSurahEntry(s.n) : undefined;
                    const scheduled = spacedReviewMap[String(s.n)];
                    const diffDays = scheduled ? diffDaysFromTodayLocal(scheduled.nextDueDate) : null;
                    const isDueNow = diffDays !== null && diffDays <= 0;

                    const styleClass =
                      st === 'passed'
                        ? 'border-[#1F8A4C] bg-[#EBF4EE] text-[#145831]'
                        : st === 'in_progress'
                          ? 'border-[#C5A059] bg-[#FBF6E9] text-[#6E4D12]'
                          : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#22291E] hover:border-[#C5A059]';

                    return (
                      <div
                        key={`track-${s.n}`}
                        className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${styleClass}`}
                      >
                        <button
                          type="button"
                          onClick={() => cycleSurahStatus(s.n)}
                          className="flex w-full flex-col items-start text-right cursor-pointer"
                          title="اضغط لتبديل حالة الحفظ"
                        >
                          <span className="flex w-full items-center justify-between gap-1 text-xs font-bold tabular-nums">
                            <span>{s.n}</span>
                            {st === 'passed' ? (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-[#1F8A4C]"
                                aria-hidden="true"
                              />
                            ) : prescribedMeta ? (
                              <span className="text-[10px] font-bold opacity-75">
                                {prescribedMeta.shortGradeLabel}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 truncate text-sm font-bold">{s.name}</span>
                          <span className="mt-0.5 text-[11px] font-semibold opacity-80">
                            {st === 'passed'
                              ? 'متقَن'
                              : st === 'in_progress'
                                ? 'قيد المراجعة'
                                : 'لم يبدأ'}
                          </span>
                        </button>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-current/12 pt-2">
                          {isPrescribed && (
                            <button
                              type="button"
                              onClick={() => handleOpenSurahInReader(s.n)}
                              className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-[#3D4836]/20 bg-white/85 px-2 py-0.5 text-[11px] font-bold text-[#22291E] hover:border-[#C5A059] cursor-pointer"
                            >
                              <BookOpen className="h-3 w-3 text-[#8A6826]" aria-hidden="true" />
                              <span>افتح</span>
                            </button>
                          )}

                          {!scheduled ? (
                            <button
                              type="button"
                              onClick={() => handleScheduleToday(s.n)}
                              className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-[#3D4836]/20 bg-white/85 px-2 py-0.5 text-[11px] font-bold text-[#3D4836] hover:border-[#1F8A4C] hover:text-[#145831] cursor-pointer"
                              title="أضف السورة لجدول المراجعة اليوم"
                            >
                              <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                              <span>جدول</span>
                            </button>
                          ) : isDueNow ? (
                            <button
                              type="button"
                              onClick={() => handleMarkReviewed(s.n)}
                              className="inline-flex min-h-[26px] items-center gap-1 rounded-md bg-[#C5A059] px-2 py-0.5 text-[11px] font-bold text-[#141A10] hover:bg-[#B08D46] cursor-pointer"
                              title="تسجيل المراجعة ونقلها للمرحلة التالية"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              <span>أنجزت</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarkReviewed(s.n)}
                              className="inline-flex min-h-[26px] items-center rounded-md border border-[#1F8A4C]/30 bg-white/80 px-2 py-0.5 text-[11px] font-bold text-[#145831] hover:border-[#1F8A4C] cursor-pointer tabular-nums"
                              title="تقديم مرحلة المراجعة"
                            >
                              {scheduled.stage >= 4 ? 'راسخة' : `بعد ${diffDays} ي`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: Prescribed 23-Surah Warsh Reader (Grades 4–6) + Moroccan Reciters + Compact EasyQuran QR */}
        {activeTab === 'curriculums' && (
          <section aria-label="مصحف التجويد الرقمي للسور المقررة للرابع والخامس والسادس ابتدائي" className="space-y-6">
            <div className="border-b border-[#C5A059]/30 pb-5">
              <p className="text-sm font-bold text-[#8A6826]">
                السور القرآنية المقرّرة حصراً للرابع والخامس والسادس ابتدائي (23 سورة) · رواية ورش عن نافع من طريق الأزرق
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#22291E] sm:text-3xl">
                مصحف التجويد الرقمي (EasyQuran)
              </h2>
            </div>

            <EasyQuranHub
              externalSurahNo={focusedMushafSurahNo}
              onSurahChange={setFocusedMushafSurahNo}
              selectedReciterId={selectedReciterId}
              onSelectReciterId={onSelectReciterId}
              onOpenOfflineTajweed={() => selectWorkspaceTab('tajweed')}
            />
          </section>
        )}

        {/* TAB 3: Colored Tajweed Lab + Ra' Game + 114 Offline Surahs */}
        {activeTab === 'tajweed' && (
          <TajweedOfficialLab
            onJumpToCurriculumsTab={() => selectWorkspaceTab('curriculums')}
            onOpenSurahInReader={handleOpenSurahInReader}
          />
        )}

        {/* TAB 4: Pure Islamic Values & Interactive Stories Pillar */}
        {activeTab === 'values' && (
          <section aria-label="القيم الأخلاقية والقصص الإسلامية">
            <InteractiveValuesStories onOpenSurah={handleOpenSurahInReader} />
          </section>
        )}
      </main>

      <div className="print:hidden">
        <Footer
          onNavigateTab={(tab) => {
            selectWorkspaceTab(tab);
            window.scrollTo({top: 0, behavior: 'smooth'});
          }}
          onReturnHome={onReturnHome}
        />
      </div>
    </div>
  );
}
