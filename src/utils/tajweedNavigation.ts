import {PRESCRIBED_SURAH_ENTRIES, type TajweedRuleCategoryId, type WarshUsulCategoryId} from '../data/platformData';
import type {TajweedTokenKind} from './warshTajweedColorizer';

const SURAH_NAME_TO_NUMBER: Record<string, number> = Object.fromEntries(
  PRESCRIBED_SURAH_ENTRIES.flatMap((entry) => [
    [entry.name, entry.n],
    [`سورة ${entry.name}`, entry.n],
  ]),
);

const EXTRA_SURAH_NUMBERS: Record<string, number> = {
  'الفاتحة': 1,
  'سورة الفاتحة': 1,
  'البقرة': 2,
  'سورة البقرة': 2,
  'آل عمران': 3,
  'سورة آل عمران': 3,
  'يوسف': 12,
  'سورة يوسف': 12,
  'الكهف': 18,
  'سورة الكهف': 18,
  'طه': 20,
  'سورة طه': 20,
  'يس': 36,
  'سورة يس': 36,
  'الرحمن': 55,
  'سورة الرحمن': 55,
  'الواقعة': 56,
  'سورة الواقعة': 56,
  'الشمس': 91,
  'سورة الشمس': 91,
  'الضحى': 93,
  'سورة الضحى': 93,
  'الإخلاص': 112,
  'سورة الإخلاص': 112,
  'الفلق': 113,
  'سورة الفلق': 113,
  'الناس': 114,
  'سورة الناس': 114,
};

/** Resolve an Arabic surah name (with or without «سورة») to its 1–114 surah number. */
export function resolveSurahNumberByName(name: string): number {
  const trimmed = name.trim();
  if (SURAH_NAME_TO_NUMBER[trimmed]) return SURAH_NAME_TO_NUMBER[trimmed];
  if (EXTRA_SURAH_NUMBERS[trimmed]) return EXTRA_SURAH_NUMBERS[trimmed];
  const withoutPrefix = trimmed.replace(/^سورة\s+/, '');
  if (SURAH_NAME_TO_NUMBER[withoutPrefix]) return SURAH_NAME_TO_NUMBER[withoutPrefix];
  if (EXTRA_SURAH_NUMBERS[withoutPrefix]) return EXTRA_SURAH_NUMBERS[withoutPrefix];
  for (const entry of PRESCRIBED_SURAH_ENTRIES) {
    if (trimmed.includes(entry.name)) return entry.n;
  }
  return 67;
}

export function mapColorRuleIdToTokenKind(ruleId: string): TajweedTokenKind | 'all' {
  switch (ruleId) {
    case 'madd-6-lazim':
      return 'madd-lazim';
    case 'madd-6-wajib-jaiz':
      return 'madd-wajib';
    case 'madd-2-4-6-optional':
      return 'madd-badal';
    case 'madd-2-natural':
      return 'madd-natural';
    case 'ghunnah':
      return 'ghunnah';
    case 'silent':
      return 'silent';
    case 'tafkheem':
      return 'tafkheem';
    case 'qalqalah':
      return 'qalqalah';
    default:
      return 'all';
  }
}

export function mapRuleCategoryToTokenKind(
  categoryId: TajweedRuleCategoryId,
  ruleNumber?: number,
): TajweedTokenKind | 'all' {
  if (ruleNumber === 12 || ruleNumber === 13 || ruleNumber === 14 || ruleNumber === 15) {
    return 'madd-lazim';
  }
  if (ruleNumber === 16 || ruleNumber === 17) return 'madd-wajib';
  if (ruleNumber === 18 || ruleNumber === 19 || ruleNumber === 20) return 'madd-badal';
  if (ruleNumber === 21 || ruleNumber === 22) return 'madd-natural';
  if (ruleNumber === 2) return 'silent';
  if (ruleNumber === 6 || ruleNumber === 9) return 'all';

  switch (categoryId) {
    case 'silent-lam':
    case 'idgham-pairs':
      return 'silent';
    case 'noon-sakinah':
    case 'meem-sakinah':
    case 'mushaddadah':
      return 'ghunnah';
    case 'mudood':
      return 'madd-lazim';
    case 'tafkheem-tarqeeq':
      return 'tafkheem';
    case 'qalqalah':
      return 'qalqalah';
    default:
      return 'all';
  }
}

export function mapWarshUsulCategoryToTokenKind(
  categoryId: WarshUsulCategoryId,
  usulId?: string,
): TajweedTokenKind | 'all' {
  if (usulId === 'warsh-ishbaa') return 'madd-wajib';
  if (usulId === 'warsh-badal' || usulId === 'warsh-leen-mahmooz') return 'madd-badal';
  switch (categoryId) {
    case 'mudood-warsh':
      return 'madd-badal';
    case 'fath-taqleel':
      return 'taqleel';
    case 'raa-laam-warsh':
      return 'tafkheem';
    case 'meem-yaa':
      return 'ghunnah';
    case 'hamz-naql':
      return 'silent';
    default:
      return 'all';
  }
}

export function mapMakhrajAreaToPracticeTarget(area: string): {
  surahNo: number;
  surahLabel: string;
  highlightKind: TajweedTokenKind | 'all';
} {
  switch (area) {
    case 'jawf':
      return {surahNo: 67, surahLabel: 'سورة الملك', highlightKind: 'madd-natural'};
    case 'halq':
      return {surahNo: 98, surahLabel: 'سورة البينة', highlightKind: 'madd-wajib'};
    case 'lisan':
      return {surahNo: 86, surahLabel: 'سورة الطارق', highlightKind: 'qalqalah'};
    case 'shafatan':
      return {surahNo: 76, surahLabel: 'سورة الإنسان', highlightKind: 'ghunnah'};
    case 'khayshum':
      return {surahNo: 78, surahLabel: 'سورة النبأ', highlightKind: 'ghunnah'};
    default:
      return {surahNo: 67, surahLabel: 'سورة الملك', highlightKind: 'all'};
  }
}
