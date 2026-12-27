// Warsh 'an Nafi' min tariq al-Azraq Tajweed Color-Coding Engine
// Aligned strictly with the official 8-color Moroccan Tajweed Mushaf legend.
// Handles both KFGQPC Warsh v10 Unicode (ے، ۬، ۪، ٖ، ٗ، ٞ، ۢ) and standard Arabic Quran text.

export type TajweedTokenKind =
  | 'normal'
  | 'madd-lazim'
  | 'madd-wajib'
  | 'madd-badal'
  | 'madd-natural'
  | 'ghunnah'
  | 'silent'
  | 'tafkheem'
  | 'qalqalah'
  | 'taqleel';

export interface TajweedColorSpec {
  kind: Exclude<TajweedTokenKind, 'normal'>;
  label: string;
  shortLabel: string;
  hex: string;
  timing: string;
}

export const WARSH_TAJWEED_COLOR_LEGEND: TajweedColorSpec[] = [
  {
    kind: 'madd-lazim',
    label: 'مد لازم (6 حركات)',
    shortLabel: 'لازم 6',
    hex: '#9F1A58',
    timing: '6 حركات لزوماً',
  },
  {
    kind: 'madd-wajib',
    label: 'متصل ومنفصل (6 حركات عند ورش)',
    shortLabel: 'متصل/منفصل 6',
    hex: '#D92B6B',
    timing: '6 حركات إشباعاً',
  },
  {
    kind: 'madd-badal',
    label: 'مد البدل واللين المهموز',
    shortLabel: 'بدل/لين',
    hex: '#C46414',
    timing: '2 / 4 / 6 حركات',
  },
  {
    kind: 'madd-natural',
    label: 'مد طبيعي وصلة صغرى',
    shortLabel: 'طبيعي 2',
    hex: '#AE7E09',
    timing: 'حركتان',
  },
  {
    kind: 'ghunnah',
    label: 'غنة وإخفاء وإدغام بغنة وقلب',
    shortLabel: 'غنة وإخفاء',
    hex: '#198245',
    timing: 'غنة حركتان',
  },
  {
    kind: 'tafkheem',
    label: 'تفخيم (الاستعلاء والراء المفخّمة)',
    shortLabel: 'تفخيم',
    hex: '#1D5B79',
    timing: 'تغليظ وتفخيم',
  },
  {
    kind: 'qalqalah',
    label: 'قلقلة (قطب جد)',
    shortLabel: 'قلقلة',
    hex: '#0B89AD',
    timing: 'اضطراب المخرج',
  },
  {
    kind: 'silent',
    label: 'إدغام بلا غنة وما لا يُلفظ',
    shortLabel: 'لا يُلفظ',
    hex: '#7A8580',
    timing: 'إسقاط النطق',
  },
  {
    kind: 'taqleel',
    label: 'التقليل (الإمالة الصغرى — ورش)',
    shortLabel: 'تقليل',
    hex: '#7B3F8C',
    timing: 'بين الفتح والإمالة',
  },
];

export const TAJWEED_HEX_MAP: Record<TajweedTokenKind, string | undefined> = {
  normal: undefined,
  'madd-lazim': '#9F1A58',
  'madd-wajib': '#D92B6B',
  'madd-badal': '#C46414',
  'madd-natural': '#AE7E09',
  ghunnah: '#198245',
  tafkheem: '#1D5B79',
  qalqalah: '#0B89AD',
  silent: '#7A8580',
  taqleel: '#7B3F8C',
};

export interface ArabicCluster {
  base: string;
  marks: string;
  raw: string;
  kind: TajweedTokenKind;
  isSpace: boolean;
  isRaa: boolean;
}

const COMBINING_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const FATHA_SET = /[\u064E]/;
const DAMMA_SET = /[\u064F]/;
const KASRA_SET = /[\u0650]/;
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const MADDAH = '\u0653';
const ROUND_ZERO = '\u06DF';
const SMALL_MEEM = '\u06E2';
const SMALL_WAW = '\u06E5';
const SMALL_YEH = '\u06E6';
const SUPERSCRIPT_ALEF = '\u0670';
const WASL_DOT_HIGH = '\u06EC';
const TAQLEEL_DOT_LOW = '\u06EA';
const TANWEEN_RE = /[\u064B\u064C\u064D\u0656\u0657\u065E]/;

const ISTILA_LETTERS = new Set(['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']);
const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const IDGHAM_GHUNNAH = new Set(['ي', 'ن', 'م', 'و', 'ے']);
const IDGHAM_NO_GHUNNAH = new Set(['ل', 'ر']);
const IKHFA_LETTERS = new Set([
  'ت',
  'ث',
  'ج',
  'د',
  'ذ',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ف',
  'ق',
  'ك',
]);
const HAMZA_CHARS = new Set(['ء', 'أ', 'إ', 'آ', 'ؤ', 'ئ', 'ٔ', 'ٕ']);

function isYaaLetter(ch: string): boolean {
  return ch === 'ي' || ch === 'ے' || ch === 'ى';
}

function isAlefLetter(ch: string): boolean {
  return ch === 'ا' || ch === 'ى';
}

function isHamzaLetter(ch: string): boolean {
  return HAMZA_CHARS.has(ch) || ch === 'أ' || ch === 'إ';
}

function isHamzaCluster(c: ArabicCluster | undefined): boolean {
  if (!c) return false;
  return (
    isHamzaLetter(c.base) ||
    c.marks.includes('\u0654') ||
    c.marks.includes('\u0655')
  );
}

function clusterHasNoVowel(c: ArabicCluster): boolean {
  return (
    !FATHA_SET.test(c.marks) &&
    !DAMMA_SET.test(c.marks) &&
    !KASRA_SET.test(c.marks) &&
    !TANWEEN_RE.test(c.marks) &&
    !c.marks.includes(SHADDA)
  );
}

// Parse text into grapheme clusters keeping base + all combining diacritics intact
export function parseArabicClusters(text: string): ArabicCluster[] {
  const clusters: ArabicCluster[] = [];
  for (const ch of text) {
    if (COMBINING_RE.test(ch) && clusters.length > 0 && !clusters[clusters.length - 1].isSpace) {
      const last = clusters[clusters.length - 1];
      last.marks += ch;
      last.raw += ch;
    } else {
      const isSpace = /\s/.test(ch);
      clusters.push({
        base: ch,
        marks: '',
        raw: ch,
        kind: 'normal',
        isSpace,
        isRaa: ch === 'ر',
      });
    }
  }
  return clusters;
}

function findNextLetter(clusters: ArabicCluster[], fromIdx: number): ArabicCluster | undefined {
  for (let i = fromIdx + 1; i < clusters.length; i += 1) {
    const c = clusters[i];
    if (c.isSpace || c.base === '\u0640' || c.base === '\u06DE') continue;
    // Skip silent hamzat al-wasl carrier so noon sakinah / tanween connects to following letter
    if (isAlefLetter(c.base) && (c.marks.includes(WASL_DOT_HIGH) || c.marks.includes(ROUND_ZERO))) {
      continue;
    }
    return c;
  }
  return undefined;
}

function findPrevLetter(clusters: ArabicCluster[], fromIdx: number): ArabicCluster | undefined {
  for (let i = fromIdx - 1; i >= 0; i -= 1) {
    const c = clusters[i];
    if (c.isSpace || c.base === '\u0640' || c.base === '\u06DE') continue;
    return c;
  }
  return undefined;
}

function findNextLetterInSameWord(clusters: ArabicCluster[], fromIdx: number): ArabicCluster | undefined {
  for (let i = fromIdx + 1; i < clusters.length; i += 1) {
    if (clusters[i].isSpace) return undefined;
    if (clusters[i].base === '\u0640') continue;
    return clusters[i];
  }
  return undefined;
}

// Compute Warsh 'an Nafi' Tajweed color classes for every cluster in a verse
export function colorizeWarshVerse(
  text: string,
  options?: {maskRaaColor?: boolean},
): ArabicCluster[] {
  const clusters = parseArabicClusters(text);
  const maskRaaColor = options?.maskRaaColor ?? false;

  for (let i = 0; i < clusters.length; i += 1) {
    const c = clusters[i];
    if (c.isSpace) continue;

    const prev = findPrevLetter(clusters, i);
    const next = findNextLetter(clusters, i);
    const nextSameWord = findNextLetterInSameWord(clusters, i);
    const hasShadda = c.marks.includes(SHADDA);
    const hasSukun = c.marks.includes(SUKUN);
    const hasMaddah = c.marks.includes(MADDAH);
    const hasTanween = TANWEEN_RE.test(c.marks);
    const hasSmallMeem = c.marks.includes(SMALL_MEEM);
    const hasSuperAlef = c.marks.includes(SUPERSCRIPT_ALEF);
    const hasTaqleelDot = c.marks.includes(TAQLEEL_DOT_LOW);
    const hasWaslMark = c.marks.includes(WASL_DOT_HIGH);
    const hasSmallWawOrYeh = c.marks.includes(SMALL_WAW) || c.marks.includes(SMALL_YEH);

    // 1. Silent marks / Hamzat al-wasl / Solar Lam / Rounded zero
    if (c.marks.includes(ROUND_ZERO)) {
      c.kind = 'silent';
      continue;
    }
    if (c.base === 'ا' && (hasWaslMark || (hasTaqleelDot && i >= 0))) {
      // KFGQPC marks hamzat al-wasl with ۬ or low dot on bare alif
      c.kind = 'silent';
      continue;
    }
    if (c.base === 'ل' && !hasSukun && !hasShadda && clusterHasNoVowel(c) && nextSameWord?.marks.includes(SHADDA)) {
      // اللام الشمسية
      c.kind = 'silent';
      continue;
    }

    // 2. Ghunnah: Shaddah on Noon/Meem, Iqlab (small meem), Noon sakinah / Tanween, Meem sakinah
    if ((c.base === 'ن' || c.base === 'م') && hasShadda) {
      c.kind = 'ghunnah';
      continue;
    }
    if (hasSmallMeem) {
      c.kind = 'ghunnah';
      continue;
    }
    if (c.base === 'ن' && (hasSukun || clusterHasNoVowel(c)) && next) {
      if (next.base === 'ب') {
        c.kind = 'ghunnah'; // Iqlab
        continue;
      }
      if (IDGHAM_GHUNNAH.has(next.base)) {
        // الإظهار المطلق: noon sakinah followed by ي or و in the same word (e.g. الدنيا، بنيان، صنوان، قنوان)
        const isSameWordIzharMutlaq =
          (next.base === 'ي' || next.base === 'و' || next.base === 'ے') &&
          nextSameWord === next;
        if (!isSameWordIzharMutlaq) {
          c.kind = 'ghunnah';
          continue;
        }
      }
      if (IDGHAM_NO_GHUNNAH.has(next.base)) {
        c.kind = 'silent';
        continue;
      }
      if (IKHFA_LETTERS.has(next.base)) {
        c.kind = 'ghunnah';
        continue;
      }
    }
    if (hasTanween && next) {
      if (next.base === 'ب' || IDGHAM_GHUNNAH.has(next.base) || IKHFA_LETTERS.has(next.base)) {
        c.kind = 'ghunnah';
        continue;
      }
      if (IDGHAM_NO_GHUNNAH.has(next.base)) {
        c.kind = 'silent';
        continue;
      }
    }
    if (c.base === 'م' && (hasSukun || clusterHasNoVowel(c)) && next && (next.base === 'ب' || next.base === 'م')) {
      c.kind = 'ghunnah'; // Ikhfa shafawi / Idgham shafawi
      continue;
    }

    // 3. Madd Rules (Warsh min tariq al-Azraq: متصل/منفصل = 6, لازم = 6, بدل = 2/4/6)
    if (hasMaddah) {
      if (nextSameWord && (nextSameWord.marks.includes(SHADDA) || nextSameWord.marks.includes(SUKUN))) {
        c.kind = 'madd-lazim';
      } else {
        c.kind = 'madd-wajib';
      }
      continue;
    }

    // 4. Taqleel (Warsh imalah sughra dot on non-alif letter like ر۪, ل۪, د۪)
    if (hasTaqleelDot && c.base !== 'ا') {
      if (c.isRaa && maskRaaColor) {
        c.kind = 'normal';
      } else {
        c.kind = 'taqleel';
      }
      continue;
    }

    // 5. Superscript Alef / Small Waw / Small Yeh (Natural madd 2 or Badal/Silah)
    if (hasSuperAlef || hasSmallWawOrYeh) {
      const prevIsHamza = isHamzaCluster(prev);
      const nextIsHamza = isHamzaCluster(next);
      if (nextIsHamza) {
        c.kind = 'madd-wajib';
      } else if (prevIsHamza) {
        c.kind = 'madd-badal';
      } else {
        c.kind = 'madd-natural';
      }
      continue;
    }

    // Regular Madd letters (ا, و, ي, ے without vowel)
    const isBareMaddAlef =
      c.base === 'ا' && clusterHasNoVowel(c) && prev && FATHA_SET.test(prev.marks) && i > 0;
    const isBareMaddWaw = c.base === 'و' && clusterHasNoVowel(c) && prev && DAMMA_SET.test(prev.marks);
    const isBareMaddYaa = isYaaLetter(c.base) && clusterHasNoVowel(c) && prev && KASRA_SET.test(prev.marks);

    if (isBareMaddAlef || isBareMaddWaw || isBareMaddYaa) {
      if (isHamzaCluster(next)) {
        c.kind = 'madd-wajib';
      } else if (isHamzaCluster(prev)) {
        c.kind = 'madd-badal';
      } else if (!nextSameWord && next && next.base === 'ا' && next.marks.includes(WASL_DOT_HIGH)) {
        c.kind = 'silent'; // التقاء الساكنين وصلاً
      } else {
        c.kind = 'madd-natural';
      }
      continue;
    }

    // 6. Qalqalah (ق ط ب ج د ساكنة)
    if (QALQALAH_LETTERS.has(c.base) && hasSukun) {
      c.kind = 'qalqalah';
      continue;
    }

    // 7. Tafkheem: Isti'la letters (خ ص ض غ ط ق ظ)
    if (ISTILA_LETTERS.has(c.base)) {
      c.kind = 'tafkheem';
      continue;
    }

    // 8. Heavy Ra' in non-target words (skipped when maskRaaColor is active for guessing)
    if (c.isRaa && !maskRaaColor) {
      const hasKasra = KASRA_SET.test(c.marks) || c.marks.includes('\u064D') || c.marks.includes('\u0656');
      if (!hasKasra) {
        const prevIdx = prev ? clusters.indexOf(prev) : -1;
        const prevIsSameWord = i > 0 && !clusters[i - 1].isSpace;
        const prevPrev = prevIdx > 0 && !clusters[prevIdx - 1].isSpace ? findPrevLetter(clusters, prevIdx) : undefined;
        const prevSakinAfterKasra = Boolean(
          prevIsSameWord &&
            prev &&
            !ISTILA_LETTERS.has(prev.base) &&
            prev.marks.includes(SUKUN) &&
            prevPrev &&
            KASRA_SET.test(prevPrev.marks),
        );
        const prevHasKasra =
          prevIsSameWord &&
          prev &&
          (KASRA_SET.test(prev.marks) ||
            (isYaaLetter(prev.base) && (prev.marks.includes(SUKUN) || clusterHasNoVowel(prev))) ||
            prevSakinAfterKasra);
        const nextIsIstilaSameWord = nextSameWord && ISTILA_LETTERS.has(nextSameWord.base);
        // Warsh exceptions: words like ذِكْراً / وِزْراً / إِصْراً / سِتْراً (tanween fath: U+064B or KFGQPC U+0657) are tafkheem
        const isFathTanweenAfterSakin =
          prevSakinAfterKasra && (c.marks.includes('\u064B') || c.marks.includes('\u0657'));
        if (!prevHasKasra || nextIsIstilaSameWord || isFathTanweenAfterSakin) {
          c.kind = 'tafkheem';
        }
      }
    }
  }

  return clusters;
}
