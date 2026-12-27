import {
  type CurriculumBookId,
  MOROCCAN_WARSH_RECITERS,
  TAJWEED_COLOR_RULES,
} from '../data/platformData';

export type SurahExamStatus = 'not_started' | 'in_progress' | 'passed';
export type CurriculumExamMap = Record<string, Record<string, SurahExamStatus>>;

export type SurahDivisionCount = 2 | 3 | 4;
export type SurahSegmentsProgressMap = Record<string, Record<string, number[]>>;
export type SurahDivisionConfigMap = Record<string, Record<string, SurahDivisionCount>>;

export interface HifzPartRepetitionEntry {
  count: number;
  target: number;
  totalCompletedReps: number;
  completedSteps: string[];
  updatedAt: string;
}

export type HifzRepetitionStateMap = Record<
  string,
  Record<string, Record<string, HifzPartRepetitionEntry>>
>;

export interface StudentSession {
  studentCode: string;
  studentName: string;
  levelId: CurriculumBookId;
  levelLabel: string;
  reciterId: string;
  loggedInAt: string;
  offlinePackSyncedAt?: string;
}

export interface OfflinePackStatus {
  cached: boolean;
  cachedAssetsCount: number;
  totalAssetsCount: number;
  cachedSurahsCount: number;
  totalSurahsCount: number;
  syncing: boolean;
  syncedAt: string | null;
}

export interface AudioCacheSummary {
  count: number;
  totalBytes: number;
  urls: string[];
}

export const OFFLINE_CACHE_NAME = 'bab-elkheir-warsh-offline-v1';
export const OFFLINE_AUDIO_CACHE_NAME = 'bab-elkheir-warsh-audio-v1';
export const OFFLINE_PROGRESS_EVENT = 'bab-elkheir-offline-progress';
export const AUDIO_CACHE_EVENT = 'bab-elkheir-audio-cache-updated';

const DB_NAME = 'BabElKheirOfflineDB';
const DB_VERSION = 1;
const STORE_SESSION = 'session';
const STORE_PROGRESS = 'progress';
const STORE_CURRICULUM = 'curriculum_cache';

const SESSION_LS_KEY = 'bab-elkheir-student-session-v1';
const EXAM_PROGRESS_LS_KEY = 'bab-elkheir-primary-exam-status-v2';
const SEGMENTS_PROGRESS_LS_KEY = 'bab-elkheir-surah-segments-v1';
const DIVISION_CONFIG_LS_KEY = 'bab-elkheir-surah-divisions-v1';
const HIFZ_REPETITION_LS_KEY = 'bab-elkheir-hifz-repetition-v1';
const OFFLINE_STATUS_LS_KEY = 'bab-elkheir-offline-pack-v3';
const AUDIO_SIZES_LS_KEY = 'bab-elkheir-audio-sizes-v1';

const PRESCRIBED_TAFSIR_NUMBERS = [
  62, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 86, 87, 92, 96, 98,
];

const VALUES_PROGRESS_LS_KEY = 'bab-elkheir-values-stories-v1';
const SAVED_NOTES_LS_KEY = 'bab-elkheir-tadabbur-notes-v1';

export interface ValuesStoryProgressEntry {
  decisionId?: string;
  answers: Record<string, string>;
  checkedPledges: string[];
  reflectionNote?: string;
  completedAt?: string;
  updatedAt: string;
}

export type ValuesStoriesProgressMap = Record<string, ValuesStoryProgressEntry>;

export interface SavedTadabburNote {
  key: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  tafsirText: string;
  savedAt: string;
}

// Core offline assets: branding, Arabic/Warsh fonts, 114 Warsh surah JSONs (~1.5 MB),
// and 23 prescribed Grades 4–6 Al-Tafsir Al-Muyassar JSONs (~396 KB)
export function buildAllOfflineAssetUrls(_priorityBookId?: CurriculumBookId): string[] {
  const urls: string[] = [
    '/assets/aistudio/LOGO-BAB-ELKHEIR-._ec0a434c.png',
    '/assets/aistudio/1090242831193133897_5cc6c4ff.png',
    '/fonts/BouazziMaghribi-Regular.woff2',
    '/fonts/BouazziMaghribi-Regular.woff',
    '/fonts/warsh.10.woff2',
    '/data/warsh-index.json',
  ];

  for (let n = 1; n <= 114; n++) {
    urls.push(`/data/warsh-surahs/${n}.json`);
  }
  for (const n of PRESCRIBED_TAFSIR_NUMBERS) {
    urls.push(`/data/warsh-muyassar/${n}.json`);
  }
  return urls;
}

export function createInitialExamMap(): CurriculumExamMap {
  return {};
}

export function createInitialSegmentsMap(): SurahSegmentsProgressMap {
  return {};
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_SESSION)) {
          db.createObjectStore(STORE_SESSION);
        }
        if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
          db.createObjectStore(STORE_PROGRESS);
        }
        if (!db.objectStoreNames.contains(STORE_CURRICULUM)) {
          db.createObjectStore(STORE_CURRICULUM);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(storeName: string, key: string, value: unknown): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function emitOfflineStatus(status: OfflinePackStatus): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<OfflinePackStatus>(OFFLINE_PROGRESS_EVENT, {detail: status}));
}

function emitAudioCacheUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUDIO_CACHE_EVENT));
}

export function loadLocalSessionSync(): StudentSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StudentSession;
  } catch {
    return null;
  }
}

export async function hydrateSessionFromOfflineDb(): Promise<StudentSession | null> {
  const ls = loadLocalSessionSync();
  if (ls) return ls;
  const fromIdb = await idbGet<StudentSession>(STORE_SESSION, 'current');
  if (fromIdb) {
    try {
      window.localStorage.setItem(SESSION_LS_KEY, JSON.stringify(fromIdb));
    } catch {
      // Ignore quota errors
    }
  }
  return fromIdb;
}

export async function saveStudentSession(session: StudentSession): Promise<void> {
  try {
    window.localStorage.setItem(SESSION_LS_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
  await idbPut(STORE_SESSION, 'current', session);
}

export async function clearStudentSession(): Promise<void> {
  try {
    window.localStorage.removeItem(SESSION_LS_KEY);
  } catch {
    // Ignore
  }
  await idbDelete(STORE_SESSION, 'current');
}

export function loadExamProgressSync(): CurriculumExamMap {
  try {
    const raw = window.localStorage.getItem(EXAM_PROGRESS_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as CurriculumExamMap;
    }
  } catch {
    // Ignore
  }
  return createInitialExamMap();
}

export async function hydrateExamProgressFromOfflineDb(): Promise<CurriculumExamMap> {
  const idbData = await idbGet<CurriculumExamMap>(STORE_PROGRESS, 'exam_map_v2');
  if (idbData) {
    try {
      window.localStorage.setItem(EXAM_PROGRESS_LS_KEY, JSON.stringify(idbData));
    } catch {
      // Ignore
    }
    return idbData;
  }
  return loadExamProgressSync();
}

export async function saveExamProgress(map: CurriculumExamMap): Promise<void> {
  try {
    window.localStorage.setItem(EXAM_PROGRESS_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'exam_map_v2', map);
}

export function loadSegmentsProgressSync(): SurahSegmentsProgressMap {
  try {
    const raw = window.localStorage.getItem(SEGMENTS_PROGRESS_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as SurahSegmentsProgressMap;
    }
  } catch {
    // Ignore
  }
  return createInitialSegmentsMap();
}

export async function hydrateSegmentsProgressFromOfflineDb(): Promise<SurahSegmentsProgressMap> {
  const idbData = await idbGet<SurahSegmentsProgressMap>(STORE_PROGRESS, 'surah_segments_v1');
  if (idbData) {
    try {
      window.localStorage.setItem(SEGMENTS_PROGRESS_LS_KEY, JSON.stringify(idbData));
    } catch {
      // Ignore
    }
    return idbData;
  }
  return loadSegmentsProgressSync();
}

export async function saveSegmentsProgress(map: SurahSegmentsProgressMap): Promise<void> {
  try {
    window.localStorage.setItem(SEGMENTS_PROGRESS_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'surah_segments_v1', map);
}

export function loadDivisionConfigSync(): SurahDivisionConfigMap {
  try {
    const raw = window.localStorage.getItem(DIVISION_CONFIG_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as SurahDivisionConfigMap;
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function hydrateDivisionConfigFromOfflineDb(): Promise<SurahDivisionConfigMap> {
  const idbData = await idbGet<SurahDivisionConfigMap>(STORE_PROGRESS, 'surah_divisions_v1');
  if (idbData) {
    try {
      window.localStorage.setItem(DIVISION_CONFIG_LS_KEY, JSON.stringify(idbData));
    } catch {
      // Ignore
    }
    return idbData;
  }
  return loadDivisionConfigSync();
}

export async function saveDivisionConfig(map: SurahDivisionConfigMap): Promise<void> {
  try {
    window.localStorage.setItem(DIVISION_CONFIG_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'surah_divisions_v1', map);
}

export function loadHifzRepetitionSync(): HifzRepetitionStateMap {
  try {
    const raw = window.localStorage.getItem(HIFZ_REPETITION_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as HifzRepetitionStateMap;
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function hydrateHifzRepetitionFromOfflineDb(): Promise<HifzRepetitionStateMap> {
  const idbData = await idbGet<HifzRepetitionStateMap>(STORE_PROGRESS, 'hifz_repetition_v1');
  if (idbData) {
    try {
      window.localStorage.setItem(HIFZ_REPETITION_LS_KEY, JSON.stringify(idbData));
    } catch {
      // Ignore
    }
    return idbData;
  }
  return loadHifzRepetitionSync();
}

export async function saveHifzRepetition(map: HifzRepetitionStateMap): Promise<void> {
  try {
    window.localStorage.setItem(HIFZ_REPETITION_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'hifz_repetition_v1', map);
}

export function loadOfflinePackStatusSync(): OfflinePackStatus {
  const allUrls = buildAllOfflineAssetUrls();
  try {
    const raw = window.localStorage.getItem(OFFLINE_STATUS_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OfflinePackStatus>;
      return {
        cached: Boolean(parsed.cached),
        cachedAssetsCount: Number(parsed.cachedAssetsCount) || 0,
        totalAssetsCount: Number(parsed.totalAssetsCount) || allUrls.length,
        cachedSurahsCount: Number(parsed.cachedSurahsCount) || 0,
        totalSurahsCount: 114,
        syncing: false,
        syncedAt: parsed.syncedAt ?? null,
      };
    }
  } catch {
    // Ignore
  }
  return {
    cached: false,
    cachedAssetsCount: 0,
    totalAssetsCount: allUrls.length,
    cachedSurahsCount: 0,
    totalSurahsCount: 114,
    syncing: false,
    syncedAt: null,
  };
}

// Inspect real Browser Cache API contents (source of truth)
export async function inspectRealOfflinePackStatus(): Promise<OfflinePackStatus> {
  const urls = buildAllOfflineAssetUrls();
  const prev = loadOfflinePackStatusSync();
  if (typeof window === 'undefined' || !('caches' in window)) {
    return prev;
  }

  try {
    const cache = await window.caches.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    const pathSet = new Set(
      keys.map((req) => {
        try {
          return new URL(req.url).pathname;
        } catch {
          return req.url;
        }
      }),
    );

    let cachedAssets = 0;
    let cachedSurahs = 0;
    for (const u of urls) {
      if (pathSet.has(u)) {
        cachedAssets++;
        if (u.startsWith('/data/warsh-surahs/')) cachedSurahs++;
      }
    }

    const fullyCached = cachedSurahs >= 114;
    const status: OfflinePackStatus = {
      cached: fullyCached,
      cachedAssetsCount: cachedAssets,
      totalAssetsCount: urls.length,
      cachedSurahsCount: cachedSurahs,
      totalSurahsCount: 114,
      syncing: false,
      syncedAt: fullyCached ? prev.syncedAt ?? new Date().toISOString() : prev.syncedAt,
    };

    try {
      window.localStorage.setItem(OFFLINE_STATUS_LS_KEY, JSON.stringify(status));
    } catch {
      // Ignore
    }
    return status;
  } catch {
    return prev;
  }
}

let inFlightSyncPromise: Promise<OfflinePackStatus> | null = null;

export async function syncWorkspaceDataToOfflineStorage(
  priorityBookId?: CurriculumBookId,
  onProgress?: (status: OfflinePackStatus) => void,
): Promise<OfflinePackStatus> {
  if (inFlightSyncPromise) return inFlightSyncPromise;

  const task = (async (): Promise<OfflinePackStatus> => {
    await idbPut(STORE_CURRICULUM, 'tajweed_rules', {
      colorRules: TAJWEED_COLOR_RULES,
      reciters: MOROCCAN_WARSH_RECITERS,
      updatedAt: new Date().toISOString(),
    });

    const urls = buildAllOfflineAssetUrls(priorityBookId);
    const total = urls.length;
    let cachedAssets = 0;
    let cachedSurahs = 0;

    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const cache = await window.caches.open(OFFLINE_CACHE_NAME);
        const batchSize = 12;

        // First emit immediate syncing status without dropping visible progress to 0
        const prevStatus = loadOfflinePackStatusSync();
        const startStatus: OfflinePackStatus = {
          cached: prevStatus.cached,
          cachedAssetsCount: prevStatus.cachedAssetsCount,
          totalAssetsCount: total,
          cachedSurahsCount: prevStatus.cachedSurahsCount,
          totalSurahsCount: 114,
          syncing: true,
          syncedAt: prevStatus.syncedAt,
        };
        emitOfflineStatus(startStatus);
        onProgress?.(startStatus);

        for (let i = 0; i < urls.length; i += batchSize) {
          const batch = urls.slice(i, i + batchSize);
          await Promise.all(
            batch.map(async (url) => {
              const isSurahFile = url.startsWith('/data/warsh-surahs/');
              try {
                const existing = await cache.match(url);
                if (existing) {
                  cachedAssets++;
                  if (isSurahFile) cachedSurahs++;
                  return;
                }
                const response = await fetch(url);
                if (response.ok) {
                  await cache.put(url, response.clone());
                  cachedAssets++;
                  if (isSurahFile) cachedSurahs++;
                }
              } catch {
                // Ignore individual failures (e.g. offline mid-sync)
              }
            }),
          );

          const liveStatus: OfflinePackStatus = {
            cached: cachedSurahs >= 114,
            cachedAssetsCount: cachedAssets,
            totalAssetsCount: total,
            cachedSurahsCount: cachedSurahs,
            totalSurahsCount: 114,
            syncing: i + batchSize < urls.length,
            syncedAt: cachedSurahs >= 114 ? new Date().toISOString() : null,
          };
          emitOfflineStatus(liveStatus);
          onProgress?.(liveStatus);
        }
      } catch {
        // Cache API unavailable
      }
    }

    const finalStatus: OfflinePackStatus = {
      cached: cachedSurahs >= 114,
      cachedAssetsCount: cachedAssets,
      totalAssetsCount: total,
      cachedSurahsCount: cachedSurahs,
      totalSurahsCount: 114,
      syncing: false,
      syncedAt: cachedSurahs >= 114 ? new Date().toISOString() : loadOfflinePackStatusSync().syncedAt,
    };

    try {
      window.localStorage.setItem(OFFLINE_STATUS_LS_KEY, JSON.stringify(finalStatus));
    } catch {
      // Ignore
    }
    await idbPut(STORE_CURRICULUM, 'pack_status', finalStatus);
    emitOfflineStatus(finalStatus);
    onProgress?.(finalStatus);
    return finalStatus;
  })();

  inFlightSyncPromise = task;
  try {
    return await task;
  } finally {
    inFlightSyncPromise = null;
  }
}

// ==========================================
// Real Offline Audio Cache (Moroccan Warsh)
// ==========================================

function loadAudioSizesMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(AUDIO_SIZES_LS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveAudioSizesMap(map: Record<string, number>): void {
  try {
    window.localStorage.setItem(AUDIO_SIZES_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export async function isAudioCached(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function getCachedAudioSummary(): Promise<AudioCacheSummary> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {count: 0, totalBytes: 0, urls: []};
  }
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    const urls = keys.map((k) => k.url);
    const sizes = loadAudioSizesMap();
    let totalBytes = 0;
    for (const u of urls) {
      totalBytes += sizes[u] ?? 0;
    }
    return {count: urls.length, totalBytes, urls};
  } catch {
    return {count: 0, totalBytes: 0, urls: []};
  }
}

export async function downloadAudioForOffline(
  url: string,
  onProgress?: (loadedBytes: number, totalBytes: number | null) => void,
  signal?: AbortSignal,
): Promise<{ok: boolean; sizeBytes?: number; error?: string}> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {ok: false, error: 'المتصفح لا يدعم التخزين دون إنترنت.'};
  }

  try {
    const response = await fetch(url, {mode: 'cors', signal});
    if (!response.ok) {
      return {ok: false, error: 'تعذر تحميل التلاوة الصوتية حالياً.'};
    }

    const totalHeader = response.headers.get('content-length');
    const totalBytes = totalHeader ? Number(totalHeader) || null : null;

    let blob: Blob;
    if (response.body) {
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let loaded = 0;
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          loaded += value.byteLength;
          onProgress?.(loaded, totalBytes);
        }
      }
      blob = new Blob(chunks, {type: response.headers.get('content-type') || 'audio/mpeg'});
    } else {
      blob = await response.blob();
      onProgress?.(blob.size, totalBytes ?? blob.size);
    }

    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const storedResponse = new Response(blob, {
      status: 200,
      headers: {
        'Content-Type': blob.type || 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    });
    await cache.put(url, storedResponse);

    const sizes = loadAudioSizesMap();
    sizes[url] = blob.size;
    saveAudioSizesMap(sizes);
    emitAudioCacheUpdated();

    return {ok: true, sizeBytes: blob.size};
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {ok: false, error: 'تم إلغاء التنزيل.'};
    }
    return {ok: false, error: 'تعذر تنزيل السورة صوتياً. تحقق من الاتصال بالإنترنت.'};
  }
}

export async function removeCachedAudio(url: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    await cache.delete(url);
    const sizes = loadAudioSizesMap();
    delete sizes[url];
    saveAudioSizesMap(sizes);
    emitAudioCacheUpdated();
  } catch {
    // Ignore
  }
}

export async function getCachedAudioBlobUrl(url: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const match = await cache.match(url);
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function getCachedAudioStatuses(
  urls: string[],
): Promise<{cachedMap: Record<string, boolean>; totalBytes: number}> {
  const cachedMap: Record<string, boolean> = {};
  if (typeof window === 'undefined' || !('caches' in window) || urls.length === 0) {
    return {cachedMap, totalBytes: 0};
  }
  try {
    const cache = await window.caches.open(OFFLINE_AUDIO_CACHE_NAME);
    const sizes = loadAudioSizesMap();
    let totalBytes = 0;
    await Promise.all(
      urls.map(async (url) => {
        const match = await cache.match(url);
        if (match) {
          cachedMap[url] = true;
          const storedSize = sizes[url];
          if (typeof storedSize === 'number' && storedSize > 0) {
            totalBytes += storedSize;
          } else {
            const len = Number(match.headers.get('content-length') || '0');
            if (len > 0) totalBytes += len;
          }
        }
      }),
    );
    return {cachedMap, totalBytes};
  } catch {
    return {cachedMap, totalBytes: 0};
  }
}

export async function estimateBrowserStorage(): Promise<{
  usageBytes: number;
  quotaBytes: number;
} | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return null;
  }
  try {
    const est = await navigator.storage.estimate();
    if (typeof est.usage === 'number' && typeof est.quota === 'number' && est.quota > 0) {
      return {usageBytes: est.usage, quotaBytes: est.quota};
    }
    return null;
  } catch {
    return null;
  }
}

export function formatBytesMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '0.0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${Math.round(bytes / 1024)} KB`;
  return `${mb.toFixed(1)} MB`;
}

// ==========================================
// Offline Values Stories Progress & Notes
// ==========================================

export function loadValuesProgressSync(): ValuesStoriesProgressMap {
  try {
    const raw = window.localStorage.getItem(VALUES_PROGRESS_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as ValuesStoriesProgressMap;
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function saveValuesProgress(map: ValuesStoriesProgressMap): Promise<void> {
  try {
    window.localStorage.setItem(VALUES_PROGRESS_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'values_stories_v1', map);
}

export function loadSavedTadabburNotesSync(): SavedTadabburNote[] {
  try {
    const raw = window.localStorage.getItem(SAVED_NOTES_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedTadabburNote[]) : [];
    }
  } catch {
    // Ignore
  }
  return [];
}

export async function saveSavedTadabburNotes(notes: SavedTadabburNote[]): Promise<void> {
  try {
    window.localStorage.setItem(SAVED_NOTES_LS_KEY, JSON.stringify(notes));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'tadabbur_notes_v1', notes);
}

const WEEKLY_HABIT_LS_KEY = 'bab-elkheir-weekly-habits-v1';
export type WeeklyHabitChecksMap = Record<string, boolean>;

export function loadHabitChecksSync(): WeeklyHabitChecksMap {
  try {
    const raw = window.localStorage.getItem(WEEKLY_HABIT_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as WeeklyHabitChecksMap;
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function saveHabitChecks(map: WeeklyHabitChecksMap): Promise<void> {
  try {
    window.localStorage.setItem(WEEKLY_HABIT_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'weekly_habits_v1', map);
}

const VALUES_LEARNER_NAME_LS_KEY = 'bab-elkheir-values-learner-name-v1';
const COMPLETED_WEEKS_LS_KEY = 'bab-elkheir-completed-weeks-v1';

export function loadValuesLearnerNameSync(): string {
  try {
    return window.localStorage.getItem(VALUES_LEARNER_NAME_LS_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveValuesLearnerName(name: string): void {
  try {
    window.localStorage.setItem(VALUES_LEARNER_NAME_LS_KEY, name);
  } catch {
    // Ignore
  }
}

export function loadCompletedWeeksCountSync(): number {
  try {
    const raw = window.localStorage.getItem(COMPLETED_WEEKS_LS_KEY);
    return raw ? Math.max(0, Number(raw) || 0) : 0;
  } catch {
    return 0;
  }
}

export function saveCompletedWeeksCount(count: number): void {
  try {
    window.localStorage.setItem(COMPLETED_WEEKS_LS_KEY, String(Math.max(0, count)));
  } catch {
    // Ignore
  }
}

const LAST_READ_LS_KEY = 'bab-elkheir-last-read-v1';

export interface LastReadPosition {
  surahNumber: number;
  surahName: string;
  pageNumber?: number;
  ayahNumber?: number;
  updatedAt: string;
}

export function loadLastReadPositionSync(): LastReadPosition | null {
  try {
    const raw = window.localStorage.getItem(LAST_READ_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReadPosition>;
    if (typeof parsed.surahNumber !== 'number' || typeof parsed.surahName !== 'string') {
      return null;
    }
    return {
      surahNumber: parsed.surahNumber,
      surahName: parsed.surahName,
      pageNumber: typeof parsed.pageNumber === 'number' ? parsed.pageNumber : undefined,
      ayahNumber: typeof parsed.ayahNumber === 'number' ? parsed.ayahNumber : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveLastReadPosition(pos: LastReadPosition): Promise<void> {
  try {
    window.localStorage.setItem(LAST_READ_LS_KEY, JSON.stringify(pos));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'last_read_v1', pos);
}

// ==========================================
// Pillar 1: Persistent Repetition Planner & Spaced Review (1 · 3 · 7 · 14 days)
// ==========================================

const PLANNER_STATE_LS_KEY = 'bab-elkheir-planner-state-v1';
const SPACED_REVIEW_LS_KEY = 'bab-elkheir-spaced-review-v1';

export interface PlannerRepetitionState {
  selectedMinutes: number;
  repTarget: number;
  repCount: number;
  completedStages: string[];
  activeSurahNo: number;
  soundEnabled: boolean;
  totalSessionsCompleted: number;
  totalMinutesLogged: number;
  totalRepsLogged: number;
  lastSessionDate: string | null;
  streakDays: number;
  updatedAt: string;
}

export interface SpacedReviewEntry {
  surahNumber: number;
  /** 0 = scheduled today, 1 = +1d done -> next +3d, 2 = +3d done -> next +7d, 3 = +7d done -> next +14d, 4 = mastered cycle */
  stage: 0 | 1 | 2 | 3 | 4;
  lastReviewedDate: string;
  nextDueDate: string;
  reviewCount: number;
}

export type SpacedReviewScheduleMap = Record<string, SpacedReviewEntry>;

export const SPACED_REVIEW_INTERVAL_DAYS: ReadonlyArray<number> = [1, 3, 7, 14];

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoLocal(baseIso: string, days: number): string {
  const parts = baseIso.split('-').map(Number);
  const dt =
    parts.length === 3 && parts.every((v) => Number.isFinite(v))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysFromTodayLocal(targetIso: string): number {
  const todayParts = getTodayIsoLocal().split('-').map(Number);
  const targetParts = targetIso.split('-').map(Number);
  if (targetParts.length !== 3 || targetParts.some((v) => !Number.isFinite(v))) return 0;
  const todayMs = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]).getTime();
  const targetMs = new Date(targetParts[0], targetParts[1] - 1, targetParts[2]).getTime();
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function createDefaultPlannerState(): PlannerRepetitionState {
  return {
    selectedMinutes: 10,
    repTarget: 5,
    repCount: 0,
    completedStages: [],
    activeSurahNo: 67,
    soundEnabled: true,
    totalSessionsCompleted: 0,
    totalMinutesLogged: 0,
    totalRepsLogged: 0,
    lastSessionDate: null,
    streakDays: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function loadPlannerStateSync(): PlannerRepetitionState {
  const defaults = createDefaultPlannerState();
  try {
    const raw = window.localStorage.getItem(PLANNER_STATE_LS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlannerRepetitionState>;
    return {
      selectedMinutes:
        typeof parsed.selectedMinutes === 'number' ? parsed.selectedMinutes : defaults.selectedMinutes,
      repTarget: typeof parsed.repTarget === 'number' ? parsed.repTarget : defaults.repTarget,
      repCount: typeof parsed.repCount === 'number' ? parsed.repCount : defaults.repCount,
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      activeSurahNo:
        typeof parsed.activeSurahNo === 'number' ? parsed.activeSurahNo : defaults.activeSurahNo,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      totalSessionsCompleted:
        typeof parsed.totalSessionsCompleted === 'number' ? parsed.totalSessionsCompleted : 0,
      totalMinutesLogged:
        typeof parsed.totalMinutesLogged === 'number' ? parsed.totalMinutesLogged : 0,
      totalRepsLogged: typeof parsed.totalRepsLogged === 'number' ? parsed.totalRepsLogged : 0,
      lastSessionDate: typeof parsed.lastSessionDate === 'string' ? parsed.lastSessionDate : null,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export async function savePlannerState(state: PlannerRepetitionState): Promise<void> {
  try {
    window.localStorage.setItem(PLANNER_STATE_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'planner_state_v1', state);
}

export function loadSpacedReviewSync(): SpacedReviewScheduleMap {
  try {
    const raw = window.localStorage.getItem(SPACED_REVIEW_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as SpacedReviewScheduleMap;
    }
  } catch {
    // Ignore
  }
  return {};
}

export async function saveSpacedReview(map: SpacedReviewScheduleMap): Promise<void> {
  try {
    window.localStorage.setItem(SPACED_REVIEW_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  await idbPut(STORE_PROGRESS, 'spaced_review_v1', map);
}

export function computeNextStreak(lastDate: string | null, currentStreak: number): number {
  const today = getTodayIsoLocal();
  if (lastDate === today) return Math.max(1, currentStreak);
  const yesterday = addDaysIsoLocal(today, -1);
  if (lastDate === yesterday) return Math.max(1, currentStreak) + 1;
  return 1;
}

export function advanceSpacedReviewEntry(
  prev: SpacedReviewEntry | undefined,
  surahNumber: number,
): SpacedReviewEntry {
  const today = getTodayIsoLocal();
  if (!prev) {
    // First schedule: reviewed today, next due in 1 day
    return {
      surahNumber,
      stage: 1,
      lastReviewedDate: today,
      nextDueDate: addDaysIsoLocal(today, SPACED_REVIEW_INTERVAL_DAYS[0]),
      reviewCount: 1,
    };
  }
  const nextStage = Math.min(4, prev.stage + 1) as 0 | 1 | 2 | 3 | 4;
  const intervalDays =
    nextStage === 4
      ? 14
      : SPACED_REVIEW_INTERVAL_DAYS[Math.min(SPACED_REVIEW_INTERVAL_DAYS.length - 1, nextStage - 1)];
  return {
    surahNumber,
    stage: nextStage,
    lastReviewedDate: today,
    nextDueDate: addDaysIsoLocal(today, intervalDays),
    reviewCount: prev.reviewCount + 1,
  };
}

// ============================================================
// Pillar 3: Colored Tajweed & Pronunciation Lab Progress Store
// ============================================================
const TAJWEED_LAB_LS_KEY = 'bab-elkheir-tajweed-lab-v1';

export interface TajweedLabProgressState {
  visitedColorRuleIds: string[];
  masteredUsulIds: string[];
  practicedMakharijIds: string[];
  bestQuizScore: number;
  lastQuizScore: number | null;
  totalQuizAttempts: number;
  beatPaceMs: 400 | 550 | 750;
  beatSoundEnabled: boolean;
  updatedAt: string;
}

export function createDefaultTajweedLabProgress(): TajweedLabProgressState {
  return {
    visitedColorRuleIds: [],
    masteredUsulIds: [],
    practicedMakharijIds: [],
    bestQuizScore: 0,
    lastQuizScore: null,
    totalQuizAttempts: 0,
    beatPaceMs: 550,
    beatSoundEnabled: true,
    updatedAt: new Date().toISOString(),
  };
}

export function loadTajweedLabProgressSync(): TajweedLabProgressState {
  const defaults = createDefaultTajweedLabProgress();
  try {
    const raw = window.localStorage.getItem(TAJWEED_LAB_LS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TajweedLabProgressState>;
    const validPace =
      parsed.beatPaceMs === 400 || parsed.beatPaceMs === 550 || parsed.beatPaceMs === 750
        ? parsed.beatPaceMs
        : 550;
    return {
      visitedColorRuleIds: Array.isArray(parsed.visitedColorRuleIds)
        ? parsed.visitedColorRuleIds
        : [],
      masteredUsulIds: Array.isArray(parsed.masteredUsulIds) ? parsed.masteredUsulIds : [],
      practicedMakharijIds: Array.isArray(parsed.practicedMakharijIds)
        ? parsed.practicedMakharijIds
        : [],
      bestQuizScore: typeof parsed.bestQuizScore === 'number' ? parsed.bestQuizScore : 0,
      lastQuizScore: typeof parsed.lastQuizScore === 'number' ? parsed.lastQuizScore : null,
      totalQuizAttempts: typeof parsed.totalQuizAttempts === 'number' ? parsed.totalQuizAttempts : 0,
      beatPaceMs: validPace,
      beatSoundEnabled:
        typeof parsed.beatSoundEnabled === 'boolean' ? parsed.beatSoundEnabled : true,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export async function saveTajweedLabProgress(state: TajweedLabProgressState): Promise<void> {
  try {
    window.localStorage.setItem(TAJWEED_LAB_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  await idbPut(STORE_PROGRESS, 'tajweed_lab_v1', state);
}




