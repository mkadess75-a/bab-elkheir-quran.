// Universal Warsh 'an Nafi' min tariq al-Azraq Ra' Analyzer across ALL 114 Surahs (6,214 ayahs)
// Strict non-repetition guarantees: each normalized word is tested AT MOST ONCE globally across sessions & prescribed surahs.

import type {Grade6RaaRuleRow} from '../components/Grade6RaaWarshLab';

export interface WarshSurahIndexItem {
  n: number;
  name: string;
  count: number;
  jozz: number;
  page: number;
}

export interface WarshSurahAyah {
  a: number;
  p: number;
  t: string;
}

export interface WarshSurahData {
  n: number;
  name: string;
  ayahs: WarshSurahAyah[];
}

export type PrescribedGroupId = 'all-prescribed' | 'grade4' | 'grade5' | 'grade6';

export interface PrescribedCurriculumGroup {
  id: PrescribedGroupId;
  label: string;
  shortLabel: string;
  surahNumbers: number[];
}

// Prescribed surah groupings (23 unique surahs across the three stages)
export const PRESCRIBED_CURRICULUM_GROUPS: Record<PrescribedGroupId, PrescribedCurriculumGroup> = {
  'all-prescribed': {
    id: 'all-prescribed',
    label: 'جميع السور المقررة (23 سورة)',
    shortLabel: 'جميع المقررات (23)',
    surahNumbers: [
      76, 82, 87, 86, 80, 78, 92, 96, 73, 98, 62,
      79, 83, 75, 81, 69, 70, 74, 71,
      67, 77, 68, 72,
    ],
  },
  grade4: {
    id: 'grade4',
    label: 'مقرر الرابع الابتدائي (11 سورة)',
    shortLabel: 'الرابع (11)',
    surahNumbers: [76, 82, 87, 86, 80, 78, 92, 96, 73, 98, 62],
  },
  grade5: {
    id: 'grade5',
    label: 'مقرر الخامس الابتدائي (11 سورة)',
    shortLabel: 'الخامس (11)',
    surahNumbers: [62, 86, 96, 79, 83, 75, 81, 69, 70, 74, 71],
  },
  grade6: {
    id: 'grade6',
    label: 'مقرر السادس الابتدائي (8 سور)',
    shortLabel: 'السادس (8)',
    surahNumbers: [69, 71, 74, 67, 77, 81, 68, 72],
  },
};

export const TESTED_WORDS_STORAGE_KEY = 'bab-elkheir-raa-tested-words-v1';

const ISTILA_LETTERS = new Set(['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']);
const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const FATHATAN_SET = /[\u064B\u0657]/;
const KASRATAN_SET = /[\u064D\u0656]/;
const SUKUN = '\u0652';
const SHADDA = '\u0651';
const WASL_MARK = '\u06EC';
const TAQLEEL_MARK = '\u06EA';
const DIACRITIC_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const COMBINING_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

const AJAMI_ROOTS = ['ابراهيم', 'اسرائيل', 'عمران', 'ارم', 'اسرافيل', 'جبريل'];
const DHIKRA_WORDS = ['ذكرا', 'سترا', 'امرا', 'وزرا', 'حجرا', 'صهرا'];

function stripMarks(word: string): string {
  return word
    .replace(DIACRITIC_RE, '')
    .replace(/\u06D2/g, 'ي')
    .replace(/\u0671/g, 'ا')
    .replace(/\u0640/g, '');
}

// Canonical deduplication key: ensures identical words with varying diacritics/definite-article NEVER repeat
export function normalizeRaaWordKey(word: string): string {
  let clean = stripMarks(word)
    .replace(/[\u06DE\u00A0\s.,;:!؟،؛«»()\[\]{}]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي');

  if (clean.startsWith('وال') && clean.length > 4) clean = clean.slice(3);
  else if (clean.startsWith('فال') && clean.length > 4) clean = clean.slice(3);
  else if (clean.startsWith('بال') && clean.length > 4) clean = clean.slice(3);
  else if (clean.startsWith('ال') && clean.length > 3) clean = clean.slice(2);

  return clean;
}

export function loadTestedWordKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(TESTED_WORDS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0));
  } catch {
    return new Set();
  }
}

export function saveTestedWordKeys(keys: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TESTED_WORDS_STORAGE_KEY, JSON.stringify(Array.from(keys)));
  } catch {
    // ignore storage quota errors
  }
}

export function clearTestedWordKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TESTED_WORDS_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function deduplicateRaaCards(
  cards: Grade6RaaRuleRow[],
  excludeKeys?: Set<string>,
): Grade6RaaRuleRow[] {
  const seen = new Set<string>(excludeKeys ?? []);
  const result: Grade6RaaRuleRow[] = [];

  for (const card of cards) {
    const key = normalizeRaaWordKey(card.exampleWord);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(card);
  }

  return result;
}

function splitWordClusters(word: string): Array<{base: string; marks: string; raw: string}> {
  const clusters: Array<{base: string; marks: string; raw: string}> = [];
  for (const ch of word) {
    if (COMBINING_RE.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1].marks += ch;
      clusters[clusters.length - 1].raw += ch;
    } else {
      clusters.push({base: ch, marks: '', raw: ch});
    }
  }
  return clusters;
}

function isYaa(ch: string): boolean {
  return ch === 'ي' || ch === 'ے' || ch === 'ى';
}

function isAlef(ch: string): boolean {
  return ch === 'ا' || ch === 'ى';
}

function isWa(ch: string): boolean {
  return ch === 'و';
}

function hasKasra(marks: string): boolean {
  return marks.includes(KASRA) || KASRATAN_SET.test(marks);
}

function hasFatha(marks: string): boolean {
  return marks.includes(FATHA) || FATHATAN_SET.test(marks);
}

function hasDamma(marks: string): boolean {
  return marks.includes(DAMMA) || marks.includes('\u064C') || marks.includes('\u065E');
}

function hasNoVowel(marks: string): boolean {
  return !hasFatha(marks) && !hasDamma(marks) && !hasKasra(marks) && !marks.includes(SHADDA);
}

interface RaaClassification {
  correctChoice: 'tarqeeq' | 'tafkheem';
  verdictType: 'tarqeeq' | 'tafkheem' | 'exception' | 'two-faces';
  verdictBadge: string;
  rulingTitle: string;
  justification: string;
}

export function classifyWarshRaaWord(word: string): RaaClassification | null {
  const clusters = splitWordClusters(word);
  const raaIndices = clusters
    .map((c, idx) => (c.base === 'ر' ? idx : -1))
    .filter((idx) => idx >= 0);

  if (raaIndices.length === 0) return null;

  const plain = stripMarks(word);

  // Special famous Warsh case: بشرر
  if (plain.includes('شرر') && raaIndices.length >= 2) {
    const secondRaa = clusters[raaIndices[1]];
    if (hasKasra(secondRaa.marks)) {
      return {
        correctChoice: 'tarqeeq',
        verdictType: 'tarqeeq',
        verdictBadge: 'مرقّقتان وصلاً ووقفاً',
        rulingTitle: 'ترقيق الراء الأولى تبعاً للثانية المكسورة (باب بِشَرَرٍ)',
        justification:
          'الراء الثانية مكسورة فحكمها الترقيق، واستثنى ورش من طريق الأزرق الراء الأولى المفتوحة فرققها أيضاً تبعاً للثانية المكسورة ومراعاةً للتناسق الصوتي وصلاً ووقفاً.',
      };
    }
  }

  // Bab Dhikra (6 words)
  for (const dk of DHIKRA_WORDS) {
    if (plain === dk || plain === `و${dk}` || plain === `ف${dk}`) {
      return {
        correctChoice: 'tarqeeq',
        verdictType: 'two-faces',
        verdictBadge: 'وجهان (الترقيق مقدّم)',
        rulingTitle: 'الراء المفتوحة المنوّنة بعد ساكن مستفل سبقه كسر (باب ذِكْراً)',
        justification:
          'حُجز بين الكسرة اللازمة والراء المفتوحة المنوّنة حرف استفال ساكن، وفيها لورش من طريق الأزرق وجهان: الترقيق وهو المقدّم أداءً، والتفخيم.',
      };
    }
  }

  // Non-Arabic proper names
  if (AJAMI_ROOTS.some((name) => plain.includes(name))) {
    return {
      correctChoice: 'tafkheem',
      verdictType: 'exception',
      verdictBadge: 'مستثنى (مفخّمة)',
      rulingTitle: 'تفخيم الراء في الأسماء الأعجمية',
      justification:
        'الكلمة من الأسماء الأعجمية المستثناة من الترقيق عند ورش عن نافع من طريق الأزرق، فحكم الراء فيها التفخيم.',
    };
  }

  const rIdx = raaIndices[0];
  const r = clusters[rIdx];
  const prev = rIdx > 0 ? clusters[rIdx - 1] : undefined;
  const prev2 = rIdx > 1 ? clusters[rIdx - 2] : undefined;
  const next = rIdx + 1 < clusters.length ? clusters[rIdx + 1] : undefined;

  // Repeated Ra' exception (e.g. فراراً، مدراراً، ضراراً)
  if (raaIndices.length >= 2 && hasFatha(r.marks)) {
    const r2 = clusters[raaIndices[1]];
    if (rIdx > 0 && hasKasra(clusters[rIdx - 1].marks) && hasFatha(r2.marks)) {
      return {
        correctChoice: 'tafkheem',
        verdictType: 'exception',
        verdictBadge: 'مستثنى (مفخّمة)',
        rulingTitle: 'تفخيم الراء المكرّرة المستثناة',
        justification:
          'تكررت الراء في الكلمة نفسها وكانت الراء الأخرى مفتوحة، فاستثناها ورش من طريق الأزرق وأوجب تفخيمها بشروطها.',
      };
    }
  }

  if (r.marks.includes(TAQLEEL_MARK)) {
    return {
      correctChoice: 'tarqeeq',
      verdictType: 'tarqeeq',
      verdictBadge: 'مرقّقة (للتقليل)',
      rulingTitle: 'ترقيق الراء لمجاورتها ألفاً مقلّلة',
      justification:
        'جاءت الراء قبل ألف مقلّلة (الإمالة الصغرى) عند ورش عن نافع من طريق الأزرق، فترقّق الراء تبعاً للتقليل.',
    };
  }

  if (hasKasra(r.marks)) {
    return {
      correctChoice: 'tarqeeq',
      verdictType: 'tarqeeq',
      verdictBadge: 'مرقّقة وصلاً',
      rulingTitle: 'ترقيق الراء المكسورة لذاتها',
      justification:
        'الراء مكسورة كسرةً أصلية لازمة، والراء المكسورة تُرقّق عند ورش في جميع الأحوال دون اشتراط ما قبلها أو ما بعدها.',
    };
  }

  const isAfterWasl =
    prev &&
    isAlef(prev.base) &&
    (prev.marks.includes(WASL_MARK) || prev.marks.includes(TAQLEEL_MARK) || rIdx === 1);
  if (r.marks.includes(SUKUN) && isAfterWasl && prev && prev.base === 'ا') {
    return {
      correctChoice: 'tafkheem',
      verdictType: 'exception',
      verdictBadge: 'مستثنى (مفخّمة)',
      rulingTitle: 'تفخيم الراء الساكنة بعد كسرة عارضة (همزة وصل)',
      justification:
        'الكسرة التي قبل الراء الساكنة هنا كسرة عارضة (همزة وصل) وليست كسرة لازمة، ولذلك تُفخّم الراء عند ورش.',
    };
  }

  const hasIstilaAfter = clusters.slice(rIdx + 1).some((c) => ISTILA_LETTERS.has(c.base));
  const prevIsKasra = prev && hasKasra(prev.marks);
  const prevIsYaaSakin =
    prev &&
    isYaa(prev.base) &&
    (prev.marks.includes(SUKUN) || (hasNoVowel(prev.marks) && prev2 && hasKasra(prev2.marks)));

  if (prevIsKasra || prevIsYaaSakin) {
    if (hasIstilaAfter && next && (ISTILA_LETTERS.has(next.base) || isAlef(next.base))) {
      const afterLetter = isAlef(next.base) && rIdx + 2 < clusters.length ? clusters[rIdx + 2] : next;
      if (afterLetter && ISTILA_LETTERS.has(afterLetter.base) && !hasKasra(afterLetter.marks)) {
        return {
          correctChoice: 'tafkheem',
          verdictType: 'exception',
          verdictBadge: 'مستثنى (مفخّمة)',
          rulingTitle: 'تفخيم الراء المستثناة لوجود حرف استعلاء بعدها',
          justification:
            'رغم سبق الراء بكسرة لازمة أو ياء ساكنة، فقد وقع بعدها حرف استعلاء في الكلمة نفسها، فاستثناها ورش من طريق الأزرق وأوجب تفخيمها.',
        };
      }
    }

    if (r.marks.includes(SUKUN)) {
      return {
        correctChoice: 'tarqeeq',
        verdictType: 'tarqeeq',
        verdictBadge: 'مرقّقة وصلاً ووقفاً',
        rulingTitle: 'ترقيق الراء الساكنة بعد كسرة لازمة متصلة بها',
        justification:
          'الراء ساكنة وقد سبقتها كسرة لازمة متصلة بها في الكلمة نفسها دون حرف استعلاء مانع بعدها، فتُرقّق عند ورش عن نافع من طريق الأزرق.',
      };
    }

    if (prevIsYaaSakin) {
      const yaaType = prev?.marks.includes(SUKUN) && prev2 && hasFatha(prev2.marks) ? 'ياء لين ساكنة' : 'ياء مدّية ساكنة';
      const vowelLabel = hasDamma(r.marks) ? 'المضمومة' : 'المفتوحة';
      return {
        correctChoice: 'tarqeeq',
        verdictType: 'tarqeeq',
        verdictBadge: 'مرقّقة وصلاً ووقفاً',
        rulingTitle: `ترقيق الراء ${vowelLabel} بعد ${yaaType}`,
        justification: `وقعت الراء ${vowelLabel} عقب ${yaaType} متصلة بها في الكلمة نفسها دون مانع من موانع الترقيق، فتُرقّق عند ورش عن نافع من طريق الأزرق.`,
      };
    }

    const vowelLabel = hasDamma(r.marks) ? 'المضمومة' : 'المفتوحة';
    return {
      correctChoice: 'tarqeeq',
      verdictType: 'tarqeeq',
      verdictBadge: 'مرقّقة',
      rulingTitle: `ترقيق الراء ${vowelLabel} بعد كسرة لازمة متصلة بها`,
      justification: `سبقت الراء ${vowelLabel} كسرة لازمة متصلة بها في الكلمة نفسها ولم يقع بعدها حرف استعلاء مانع للترقيق، فتُرقّق عند ورش.`,
    };
  }

  const prevReason =
    prev && hasDamma(prev.marks)
      ? 'بحرف مضموم'
      : prev && hasFatha(prev.marks)
        ? 'بحرف مفتوح'
        : prev && isWa(prev.base)
          ? 'بواو مدّية أو لينة'
          : prev && isAlef(prev.base)
            ? 'بألف مدّية'
            : 'دون كسرة لازمة أو ياء ساكنة';

  const rState = r.marks.includes(SUKUN)
    ? 'الساكنة'
    : hasDamma(r.marks)
      ? 'المضمومة'
      : 'المفتوحة';

  return {
    correctChoice: 'tafkheem',
    verdictType: 'tafkheem',
    verdictBadge: 'مفخّمة',
    rulingTitle: `تفخيم الراء ${rState} لانتفاء سبب الترقيق`,
    justification: `الراء ${rState} جاءت مسبوقة ${prevReason}، فلم تُسبق بكسرة لازمة متصلة بها ولا بياء ساكنة، فتُفخّم عند ورش عن نافع من طريق الأزرق.`,
  };
}

// Extract strictly unique (non-repeating) Ra' challenge cards from ANY Warsh surah
export function extractSurahRaaCards(
  surah: WarshSurahData,
  existingSeenKeys?: Set<string>,
): Grade6RaaRuleRow[] {
  const seenKeys = existingSeenKeys ?? new Set<string>();
  const cards: Grade6RaaRuleRow[] = [];

  for (const ayah of surah.ayahs) {
    const tokens = ayah.t.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    let bestIdx = -1;
    let bestScore = -1;
    let bestKey = '';
    let bestClassification: RaaClassification | null = null;

    tokens.forEach((tok, idx) => {
      if (!tok.includes('ر')) return;
      const wordKey = normalizeRaaWordKey(tok);
      // STRICT: never select a word that was already selected/tested anywhere in this scope
      if (!wordKey || seenKeys.has(wordKey)) return;

      const cls = classifyWarshRaaWord(tok);
      if (!cls) return;

      const score =
        cls.verdictType === 'exception'
          ? 5
          : cls.verdictType === 'two-faces'
            ? 4
            : cls.verdictType === 'tarqeeq'
              ? 3
              : 2;

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
        bestKey = wordKey;
        bestClassification = cls;
      }
    });

    if (bestIdx >= 0 && bestClassification !== null && bestKey) {
      seenKeys.add(bestKey);
      const cls: RaaClassification = bestClassification;
      cards.push({
        id: `s${surah.n}-a${ayah.a}-${bestKey}`,
        surahKey: `surah-${surah.n}`,
        surahName: surah.name.trim().startsWith('سورة') ? surah.name.trim() : `سورة ${surah.name.trim()}`,
        ayahNumber: ayah.a,
        ayahRef: `الآية ${ayah.a}`,
        page: ayah.p,
        ayahBefore: tokens.slice(0, bestIdx).join(' '),
        exampleWord: tokens[bestIdx],
        ayahAfter: tokens.slice(bestIdx + 1).join(' '),
        rulingTitle: cls.rulingTitle,
        verdictType: cls.verdictType,
        correctChoice: cls.correctChoice,
        verdictBadge: cls.verdictBadge,
        justification: cls.justification,
        isKfgqpcWarsh: true,
      });
    }
  }

  return cards;
}

// Fetch helpers with in-memory cache so surahs load instantaneously offline/PWA
let indexCache: WarshSurahIndexItem[] | null = null;
const surahCache = new Map<number, WarshSurahData>();

const WARSH_CACHE_NAME = 'bab-elkheir-warsh-offline-v1';

async function fetchJsonWithOfflineCache<T>(url: string, errorMessage: string): Promise<T> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(WARSH_CACHE_NAME);
      const cachedRes = await cache.match(url);
      if (cachedRes) {
        return (await cachedRes.json()) as T;
      }
      const networkRes = await fetch(url);
      if (networkRes.ok) {
        await cache.put(url, networkRes.clone());
        return (await networkRes.json()) as T;
      }
    } catch {
      // Fall through to plain fetch
    }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(errorMessage);
  return (await res.json()) as T;
}

export async function loadWarshSurahIndex(): Promise<WarshSurahIndexItem[]> {
  if (indexCache) return indexCache;
  const data = await fetchJsonWithOfflineCache<WarshSurahIndexItem[]>(
    '/data/warsh-index.json',
    'تعذر تحميل فهرس السور القرآنية',
  );
  indexCache = data;
  return data;
}

export async function loadWarshSurah(surahNumber: number): Promise<WarshSurahData> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;
  const data = await fetchJsonWithOfflineCache<WarshSurahData>(
    `/data/warsh-surahs/${surahNumber}.json`,
    `تعذر تحميل السورة رقم ${surahNumber}`,
  );
  surahCache.set(surahNumber, data);
  return data;
}

// Load a globally deduplicated deck spanning ALL surahs in a prescribed curriculum group (Grades 4/5/6 or all 23)
export async function loadPrescribedRaaDeck(groupId: PrescribedGroupId): Promise<Grade6RaaRuleRow[]> {
  const group = PRESCRIBED_CURRICULUM_GROUPS[groupId];
  const surahs = await Promise.all(group.surahNumbers.map((sn) => loadWarshSurah(sn)));
  const globalSeenKeys = new Set<string>();
  const combined: Grade6RaaRuleRow[] = [];

  for (const surah of surahs) {
    const uniqueCards = extractSurahRaaCards(surah, globalSeenKeys);
    combined.push(...uniqueCards);
  }

  return combined;
}
