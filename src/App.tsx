import {useEffect, useState} from 'react';
import {LandingPage} from './components/LandingPage';
import {StudentDashboard} from './components/StudentDashboard';
import {
  MOROCCAN_WARSH_RECITERS,
  type WorkspaceTab,
} from './data/platformData';
import {
  hydrateSessionFromOfflineDb,
  inspectRealOfflinePackStatus,
  loadLocalSessionSync,
  type StudentSession,
  syncWorkspaceDataToOfflineStorage,
} from './services/offlineStore';

type ActiveRoute = 'landing' | 'dashboard';

const DEFAULT_LEARNER_SESSION: StudentSession = {
  studentCode: 'OPEN',
  studentName: 'متعلم منصة باب الخير',
  levelId: 'grade5',
  levelLabel: 'متعلم منصة باب الخير',
  reciterId: MOROCCAN_WARSH_RECITERS[0].id,
  loggedInAt: new Date().toISOString(),
};

export default function App() {
  const [session, setSession] = useState<StudentSession>(
    () => loadLocalSessionSync() ?? DEFAULT_LEARNER_SESSION,
  );
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('landing');
  const [targetDashboardTab, setTargetDashboardTab] = useState<WorkspaceTab>('planner');
  const [selectedReciterId, setSelectedReciterId] = useState<string>(
    () => loadLocalSessionSync()?.reciterId ?? MOROCCAN_WARSH_RECITERS[0].id,
  );

  useEffect(() => {
    let mounted = true;
    void hydrateSessionFromOfflineDb().then((stored) => {
      if (mounted && stored) {
        setSession(stored);
        setSelectedReciterId(stored.reciterId);
      }
    });

    // Silently auto-cache all 114 Warsh surah JSONs (~1.5 MB) and Arabic fonts from first visit
    void inspectRealOfflinePackStatus().then((status) => {
      if (!mounted) return;
      if (!status.cached && navigator.onLine) {
        void syncWorkspaceDataToOfflineStorage();
      }
    });

    const handleOnlineResume = () => {
      void inspectRealOfflinePackStatus().then((status) => {
        if (mounted && !status.cached) {
          void syncWorkspaceDataToOfflineStorage();
        }
      });
    };
    window.addEventListener('online', handleOnlineResume);

    return () => {
      mounted = false;
      window.removeEventListener('online', handleOnlineResume);
    };
  }, []);

  const handleOpenSpecialtyTab = (tab: WorkspaceTab = 'planner') => {
    setTargetDashboardTab(tab);
    setActiveRoute('dashboard');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleReturnHome = () => {
    setActiveRoute('landing');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return activeRoute === 'dashboard' ? (
    <StudentDashboard
      session={session}
      initialTab={targetDashboardTab}
      onTabChange={setTargetDashboardTab}
      selectedReciterId={selectedReciterId}
      onSelectReciterId={setSelectedReciterId}
      onReturnHome={handleReturnHome}
    />
  ) : (
    <LandingPage
      onEnterWorkspace={() => handleOpenSpecialtyTab('planner')}
      onNavigateToSpecialty={handleOpenSpecialtyTab}
    />
  );
}
