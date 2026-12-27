export type PillarId = 'hifz' | 'tajweed' | 'values';
export type NarrationType = 'warsh';
export type CurriculumBookId = 'grade4' | 'grade5' | 'grade6';

export type WorkspaceTab = 'planner' | 'curriculums' | 'tajweed' | 'values';

export interface HifzTrack {
  id: string;
  index: string;
  title: string;
  stage: string;
  duration: string;
  dailyLoad: string;
  linesPerDay: number;
  summary: string;
  outcomes: string[];
}

export interface CurriculumSurahItem {
  order: number;
  name: string;
  page: number;
  endPage: number;
}

export interface CurriculumLevelBook {
  id: CurriculumBookId;
  gradeNumber: 4 | 5 | 6;
  levelLabel: string;
  shortLabel: string;
  ageHint: string;
  enrollmentAgeGroup: string;
  bookTitle: string;
  subtitle: string;
  pdfPath: string;
  downloadFilename: string;
  totalBookPages: number;
  tajweedIntroPage: number;
  tajweedRulesPage: number;
  surahCount: number;
  summary: string;
  surahs: CurriculumSurahItem[];
}

export interface TajweedColorRule {
  id: string;
  familyId: 'red-madd' | 'green-ghunnah' | 'blue-gray-articulation';
  shortLabel: string;
  category: string;
  swatchHex: string;
  ruleName: string;
  timingOrScope: string;
  description: string;
  sampleBookId: CurriculumBookId;
  sampleSurahName: string;
  samplePage: number;
  appendixOffset: 0 | 1 | 2 | 3;
}

export interface TajweedColorFamily {
  id: 'red-madd' | 'green-ghunnah' | 'blue-gray-articulation';
  title: string;
  swatchHex: string;
  summary: string;
  ruleCountLabel: string;
}

export type TajweedRuleCategoryId =
  | 'silent-lam'
  | 'noon-sakinah'
  | 'meem-sakinah'
  | 'mushaddadah'
  | 'mudood'
  | 'idgham-pairs'
  | 'tafkheem-tarqeeq'
  | 'qalqalah';

export type WarshUsulCategoryId =
  | 'mudood-warsh'
  | 'hamz-naql'
  | 'fath-taqleel'
  | 'raa-laam-warsh'
  | 'meem-yaa';

export interface WarshUsulRuleItem {
  id: string;
  index: string;
  categoryId: WarshUsulCategoryId;
  categoryLabel: string;
  title: string;
  badge: string;
  swatchHex: string;
  ruleSummary: string;
  warshApplication: string;
  cautionNote: string;
  sampleBookId: CurriculumBookId;
  sampleSurahName: string;
  samplePage: number;
}

export interface TajweedRuleCatalogItem {
  number: number;
  categoryId: TajweedRuleCategoryId;
  categoryTitle: string;
  ruleTitle: string;
  swatchHex: string;
  colorName: string;
  timingOrScope: string;
  explanation: string;
  appendixOffset: 0 | 1 | 2 | 3;
  sampleBookId: CurriculumBookId;
  sampleSurahName: string;
  samplePage: number;
}

export interface AppendixPageDescriptor {
  pageNumber: number;
  offset: 0 | 1 | 2 | 3;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
}

export const OFFICIAL_QR_IMAGE_PATH = '/assets/aistudio/Screenshot_2026-12-17_at_09.13.22_f16cf3f0.png';

export const TAJWEED_WAQF_PRINCIPLE =
  'عند الوقف، يُعامل حرف المد الموجود قبل الحرف الأخير من الكلمة معاملة المد الجائز العارض للسكون (2 أو 4 أو 6 حركات)، وتُقلقل حروف (ق، ط، ب، ج، د) عند تسكينها في آخر الكلمة، علماً أن صفات الحروف ومخارجها لا بد من سماعها لتأديتها بشكل صحيح من خلال التلقي؛ فهذا المصحف الشريف لا يغني عن التلقي والمشافهة.';

export interface TajweedModule {
  id: string;
  index: string;
  title: string;
  makhrajArea: 'jawf' | 'halq' | 'lisan' | 'shafatan' | 'khayshum';
  makhrajLabel: string;
  level: string;
  referenceBookId: CurriculumBookId;
  referencePage: number;
  verseRef: string;
  articulationRule: string;
  commonMistake: string;
  practiceTip: string;
}

export interface ValuesModule {
  id: string;
  index: string;
  title: string;
  educationalStage: string;
  storyTitle: string;
  surahAnchor: string;
  referenceBookId: CurriculumBookId;
  referencePage: number;
  verseRef: string;
  pedagogicalGoal: string;
  weeklyPractice: string;
}

export interface MoroccanWarshReciter {
  id: string;
  name: string;
  title: string;
  city: string;
  narrationLabel: string;
  serverBaseUrl: string;
}

export const EASYQURAN_REFERENCE_URL = 'https://www.easyquran.com/ar/prepage-ar.htm';

// Keep Tajweed color-coding rules, 28-rules catalog, and Warsh Usul rules intact.
export const TAJWEED_COLOR_RULES_SOURCE = 'مصحف التجويد الملوّن — EasyQuran (دار المعرفة)';

export const TAJWEED_COLOR_FAMILIES: TajweedColorFamily[] = [
  {
    id: 'red-madd',
    title: 'الفئة الأولى: الأحمر بتدرجاته (المدود)',
    swatchHex: '#A51C5B',
    summary:
      'أربع درجات لونية لتمييز زمن المدّ بدقة وفق رواية ورش عن نافع من طريق الأزرق: الأحمر القاني (6 حركات لزوماً)، الوردي (المتصل والمنفصل: 6 حركات إشباعاً عند ورش)، البرتقالي (2 أو 4 أو 6 في البدل والعارض، و4 أو 6 في اللين المهموز)، والكموني (حركتان).',
    ruleCountLabel: '4 تدرجات لونية',
  },
  {
    id: 'green-ghunnah',
    title: 'الفئة الثانية: الأخضر (الغنة والإخفاء)',
    swatchHex: '#1F8A4C',
    summary:
      'يدل على مواضع الغنّة الخارجة من الخيشوم بمقدار حركتين في الإخفاء الحقيقي والشفوي، والإدغام بغنة، والقلب، والنون والميم المشددتين.',
    ruleCountLabel: 'غنة حركتان',
  },
  {
    id: 'blue-gray-articulation',
    title: 'الفئة الثالثة: الأزرق والرمادي (الصفات وما لا يُلفظ)',
    swatchHex: '#1D5B79',
    summary:
      'الأزرق الغامق لتفخيم الراء ولام الجلالة وحروف الاستعلاء، والأزرق الفاتح لقلقلة (قطب جد)، والرمادي للإدغام الكامل والحروف المكتوبة غير الملفوظة.',
    ruleCountLabel: '3 رموز أدائية',
  },
];

// Exact 8-color legend printed at the bottom of EVERY official Mushaf page and book cover
export const TAJWEED_COLOR_RULES: TajweedColorRule[] = [
  {
    id: 'madd-6-required',
    familyId: 'red-madd',
    shortLabel: 'مد 6 حركات لزوماً',
    category: 'الأحمر القاني (مد 6 حركات لزوماً)',
    swatchHex: '#9F1A58',
    ruleName: 'المد اللازم بأنواعه ومد الفرق والصلة الكبرى',
    timingOrScope: '6 حركات لزوماً',
    description:
      'يرمز إلى موضع المد المشبع اللازم بمقدار 6 حركات (نحو 3 ألفات)، ويشمل المد اللازم الكلمي والحرفي، ومد الفرق، والصلة الكبرى في رواية ورش.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة الحاقة',
    samplePage: 20,
    appendixOffset: 0,
  },
  {
    id: 'madd-4-5-wajib',
    familyId: 'red-madd',
    shortLabel: 'مد واجب 6 حركات (ورش)',
    category: 'الوردي (المتصل والمنفصل — 6 حركات عند ورش)',
    swatchHex: '#D92B6B',
    ruleName: 'المد المتصل والمد المنفصل عند ورش',
    timingOrScope: '6 حركات إشباعاً (ورش)',
    description:
      'يميز مواضع المد المتصل والمنفصل عند اجتماع حرف المد بالهمزة، وفي رواية ورش عن نافع من طريق الأزرق المعتمدة في منصتنا يُمدّ كلاهما وجوباً بالإشباع (6 حركات) وجهاً واحداً.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة الجن',
    samplePage: 31,
    appendixOffset: 2,
  },
  {
    id: 'madd-2-4-6-optional',
    familyId: 'red-madd',
    shortLabel: 'بدل 2/4/6 ولين مهموز 4/6',
    category: 'البرتقالي (مد البدل والعارض واللين عند ورش)',
    swatchHex: '#E07B24',
    ruleName: 'مد البدل والمد العارض للسكون ومد اللين المهموز',
    timingOrScope: 'بدل 2/4/6 · لين مهموز 4/6',
    description:
      'في رواية ورش من طريق الأزرق: يُمدّ البدل بالقصر (2) أو التوسط (4) أو الإشباع (6) مع التزام الوجه المختار في القراءة الواحدة، ويُمدّ اللين المهموز بالتوسط (4) أو الإشباع (6)، والعارض للسكون (2 أو 4 أو 6).',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة الجمعة',
    samplePage: 1,
    appendixOffset: 0,
  },
  {
    id: 'madd-2-natural',
    familyId: 'red-madd',
    shortLabel: 'مد حركتان',
    category: 'الكموني (مد حركتان طبيعياً)',
    swatchHex: '#D9A520',
    ruleName: 'المد الطبيعي وألفات الإشارة والصلة الصغرى',
    timingOrScope: 'حركتان',
    description:
      'يرمز إلى حالات المد الطبيعي الملحقة بضبط المصحف (الألف والياء والواو الصغيرة والصلة الصغرى) للإشارة إلى وجوب مدّها حركتين.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة القلم',
    samplePage: 26,
    appendixOffset: 0,
  },
  {
    id: 'ghunnah',
    familyId: 'green-ghunnah',
    shortLabel: 'إخفاء، ومواقع الغنة',
    category: 'الأخضر (إخفاء ومواقع الغنة)',
    swatchHex: '#1F8A4C',
    ruleName: 'الإدغام بغنة والإخفاء والقلب والنون والميم المشددتان',
    timingOrScope: 'غنة حركتان',
    description:
      'يرمز إلى مواضع الغنة الخارجة من الخيشوم بمقدار حركتين: الإخفاء الحقيقي والشفوي، الإدغام بغنة، القلب، وتشديد النون والميم.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة المعارج',
    samplePage: 25,
    appendixOffset: 0,
  },
  {
    id: 'silent',
    familyId: 'blue-gray-articulation',
    shortLabel: 'إدغام، وما لا يلفظ',
    category: 'الرمادي (إدغام وما لا يُلفظ)',
    swatchHex: '#7A8580',
    ruleName: 'اللام الشمسية وهمزة الوصل والإدغام الكامل بلا غنة',
    timingOrScope: 'إسقاط النطق',
    description:
      'يرمز إلى الحروف المكتوبة غير الملفوظة مطلقاً (اللام الشمسية، ألف التفريق، همزة الوصل وصلاً) والحروف المدغمة إدغاماً كاملاً بلا غنة.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة المطففين',
    samplePage: 12,
    appendixOffset: 1,
  },
  {
    id: 'tafkheem',
    familyId: 'blue-gray-articulation',
    shortLabel: 'تفخيم',
    category: 'الأزرق الغامق (التفخيم)',
    swatchHex: '#1D5B79',
    ruleName: 'تفخيم الراء ولام الجلالة وحروف الاستعلاء (خص ضغط قظ)',
    timingOrScope: 'امتلاء الفم بالصوت',
    description:
      'يميز حروف الاستعلاء السبعة، ولام لفظ الجلالة المفخمة، والراء المفخمة وفق أصول رواية ورش عن نافع.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة القيامة',
    samplePage: 15,
    appendixOffset: 1,
  },
  {
    id: 'qalqalah',
    familyId: 'blue-gray-articulation',
    shortLabel: 'قلقلة',
    category: 'الأزرق الفاتح (القلقلة)',
    swatchHex: '#25A4C7',
    ruleName: 'اضطراب مخرج حروف القلقلة عند السكون (ق ط ب ج د)',
    timingOrScope: 'صغرى أو كبرى',
    description:
      'ينبّه إلى نبرة القلقلة الواضحة عند سكون أحد حروف (ق، ط، ب، ج، د) وسط الكلمة أو عند الوقف عليها في رؤوس الآي.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة الطارق',
    samplePage: 4,
    appendixOffset: 1,
  },
];

// Structured catalog of the 28 practical rules printed in the official Mushaf appendix tables
// Zero hand-typed Quranic verses: each rule opens the untouched official appendix image or Surah page
export const TAJWEED_28_RULES_CATEGORIES: Array<{
  id: TajweedRuleCategoryId;
  title: string;
  swatchHex: string;
}> = [
  {id: 'silent-lam', title: 'اللام الشمسية وما لا يُلفظ', swatchHex: '#7A8580'},
  {id: 'noon-sakinah', title: 'أحكام النون الساكنة والتنوين', swatchHex: '#1F8A4C'},
  {id: 'meem-sakinah', title: 'أحكام الميم الساكنة', swatchHex: '#1F8A4C'},
  {id: 'mushaddadah', title: 'النون والميم المشددتين', swatchHex: '#1F8A4C'},
  {id: 'mudood', title: 'أحكام المدود', swatchHex: '#9F1A58'},
  {id: 'idgham-pairs', title: 'إدغام المتجانسين والمتقاربين والمتماثلين', swatchHex: '#7A8580'},
  {id: 'tafkheem-tarqeeq', title: 'التفخيم والترقيق', swatchHex: '#1D5B79'},
  {id: 'qalqalah', title: 'القلقلة', swatchHex: '#25A4C7'},
];

export const TAJWEED_28_RULES: TajweedRuleCatalogItem[] = [
  {number: 1, categoryId: 'silent-lam', categoryTitle: 'اللام الشمسية وما لا يُلفظ', ruleTitle: 'اللام الشمسية وما لا يُلفظ', swatchHex: '#7A8580', colorName: 'رمادي', timingOrScope: 'لا يُلفظ', explanation: 'تُسقط اللام الشمسية والحروف المرسومة غير المنطوقة في الوصل.', appendixOffset: 2, sampleBookId: 'grade4', sampleSurahName: 'سورة الإنسان', samplePage: 1},
  {number: 2, categoryId: 'noon-sakinah', categoryTitle: 'أحكام النون الساكنة والتنوين', ruleTitle: 'الإدغام الكامل (بلا غنة)', swatchHex: '#7A8580', colorName: 'رمادي', timingOrScope: 'بلا غنة', explanation: 'إدخال النون الساكنة أو التنوين في اللام أو الراء إدغاماً كاملاً بلا غنة.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة المطففين', samplePage: 12},
  {number: 3, categoryId: 'noon-sakinah', categoryTitle: 'أحكام النون الساكنة والتنوين', ruleTitle: 'الإخفاء الحقيقي', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'نطق النون الساكنة أو التنوين بصفة بين الإظهار والإدغام مع بقاء الغنة.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة المعارج', samplePage: 25},
  {number: 4, categoryId: 'noon-sakinah', categoryTitle: 'أحكام النون الساكنة والتنوين', ruleTitle: 'الإدغام بغنة', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'إدغام النون الساكنة أو التنوين في حروف (ينمو) مع غنة بمقدار حركتين.', appendixOffset: 2, sampleBookId: 'grade4', sampleSurahName: 'سورة الإنسان', samplePage: 1},
  {number: 5, categoryId: 'noon-sakinah', categoryTitle: 'أحكام النون الساكنة والتنوين', ruleTitle: 'القلب (الإقلاب)', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'قلب النون الساكنة أو التنوين ميماً مخفاة قبل الباء مع غنة خيشومية.', appendixOffset: 2, sampleBookId: 'grade6', sampleSurahName: 'سورة الجن', samplePage: 31},
  {number: 6, categoryId: 'noon-sakinah', categoryTitle: 'أحكام النون الساكنة والتنوين', ruleTitle: 'الإظهار الحلقي', swatchHex: '#22291E', colorName: 'أسود (عادي)', timingOrScope: 'نطق واضح', explanation: 'إخراج النون الساكنة والتنوين بوضوح من غير غنة زائدة قبل حروف الحلق الستة.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة الجمعة', samplePage: 1},
  {number: 7, categoryId: 'meem-sakinah', categoryTitle: 'أحكام الميم الساكنة', ruleTitle: 'الإدغام الشفوي', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'إدغام الميم الساكنة في ميم متحركة بعدها لتصيرا ميماً مشددة بغنة.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة الجمعة', samplePage: 1},
  {number: 8, categoryId: 'meem-sakinah', categoryTitle: 'أحكام الميم الساكنة', ruleTitle: 'الإخفاء الشفوي', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'إخفاء الميم الساكنة عند لقائها بحرف الباء مع إبقاء الغنة حركتين.', appendixOffset: 2, sampleBookId: 'grade6', sampleSurahName: 'سورة الملك', samplePage: 15},
  {number: 9, categoryId: 'meem-sakinah', categoryTitle: 'أحكام الميم الساكنة', ruleTitle: 'الإظهار الشفوي', swatchHex: '#22291E', colorName: 'أسود (عادي)', timingOrScope: 'نطق واضح', explanation: 'إظهار الميم الساكنة واضحة عند سائر الحروف عدا الميم والباء.', appendixOffset: 2, sampleBookId: 'grade4', sampleSurahName: 'سورة المزمل', samplePage: 22},
  {number: 10, categoryId: 'mushaddadah', categoryTitle: 'النون والميم المشددتين', ruleTitle: 'النون المشددة', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'وجوب إظهار الغنة الأكمل في كل نون مشددة بمقدار حركتين وصلاً ووقفاً.', appendixOffset: 2, sampleBookId: 'grade4', sampleSurahName: 'سورة النبأ', samplePage: 14},
  {number: 11, categoryId: 'mushaddadah', categoryTitle: 'النون والميم المشددتين', ruleTitle: 'الميم المشددة', swatchHex: '#1F8A4C', colorName: 'أخضر', timingOrScope: 'غنة حركتان', explanation: 'وجوب إظهار الغنة الأكمل في كل ميم مشددة بمقدار حركتين وصلاً ووقفاً.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة النازعات', samplePage: 8},
  {number: 12, categoryId: 'mudood', categoryTitle: 'أحكام المدود', ruleTitle: 'مد لازم كلمي مثقل', swatchHex: '#9F1A58', colorName: 'أحمر قاني', timingOrScope: '6 حركات', explanation: 'اجتماع حرف المد مع حرف مشدد في كلمة واحدة يُمد إشباعاً بست حركات.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة الحاقة', samplePage: 20},
  {number: 13, categoryId: 'mudood', categoryTitle: 'أحكام المدود', ruleTitle: 'مد لازم حرفي مثقل', swatchHex: '#9F1A58', colorName: 'أحمر قاني', timingOrScope: '6 حركات', explanation: 'في الحروف المقطعة أوائل السور عندما يُدغم آخر الحرف فيما بعده.', appendixOffset: 2, sampleBookId: 'grade6', sampleSurahName: 'سورة القلم', samplePage: 26},
  {number: 14, categoryId: 'mudood', categoryTitle: 'أحكام المدود', ruleTitle: 'مد لازم حرفي مخفف', swatchHex: '#9F1A58', colorName: 'أحمر قاني', timingOrScope: '6 حركات', explanation: 'في الحروف المقطعة الممدودة بست حركات من غير إدغام في الحرف التالي.', appendixOffset: 2, sampleBookId: 'grade6', sampleSurahName: 'سورة القلم', samplePage: 26},
  {number: 15, categoryId: 'mudood', categoryTitle: 'أحكام المدود', ruleTitle: 'مد الفرق', swatchHex: '#9F1A58', colorName: 'أحمر قاني', timingOrScope: '6 حركات', explanation: 'يمد بست حركات للتمييز بين الاستفهام والخبر في الكلمات المخصوصة.', appendixOffset: 2, sampleBookId: 'grade5', sampleSurahName: 'سورة الحاقة', samplePage: 20},
  {number: 16, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'المد المتصل والمنفصل', swatchHex: '#D92B6B', colorName: 'وردي / قاني', timingOrScope: '6 حركات إشباعاً (ورش)', explanation: 'وقوع الهمزة بعد حرف المد في كلمة واحدة أو في كلمتين متتاليتين؛ ويُمدّ وجوباً بالإشباع 6 حركات في طريق الأزرق.', appendixOffset: 2, sampleBookId: 'grade6', sampleSurahName: 'سورة الجن', samplePage: 31},
  {number: 17, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد صلة كبرى', swatchHex: '#9F1A58', colorName: 'أحمر قاني', timingOrScope: '6 حركات عند ورش', explanation: 'هاء الضمير المضمومة أو المكسورة الواقعة بين متحركين وبعدها همزة قطع، وتُمدّ إشباعاً 6 حركات عند ورش.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة المدثر', samplePage: 29},
  {number: 18, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد عارض للسكون', swatchHex: '#E07B24', colorName: 'برتقالي', timingOrScope: '2 / 4 / 6 حركات', explanation: 'مجيء حرف المد قبل آخر حرف في الكلمة عند الوقف عليه بالسكون العارض.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة الجمعة', samplePage: 1},
  {number: 19, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد اللين المهموز والعارض', swatchHex: '#E07B24', colorName: 'برتقالي', timingOrScope: 'مهموز: 4 أو 6 عند ورش', explanation: 'الواو أو الياء الساكنتان المفتوح ما قبلهما قبل همزة في كلمة واحدة (توسط 4 أو إشباع 6 عند ورش من طريق الأزرق).', appendixOffset: 3, sampleBookId: 'grade6', sampleSurahName: 'سورة القلم', samplePage: 26},
  {number: 20, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد البدل', swatchHex: '#E07B24', colorName: 'برتقالي', timingOrScope: 'قصر 2 / توسط 4 / إشباع 6', explanation: 'تقدم الهمزة على حرف المد؛ من أبرز أصول ورش عن نافع ويجوز فيه القصر والتوسط والإشباع مع التزام التحريرات.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة الجمعة', samplePage: 1},
  {number: 21, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد صلة صغرى وألف الإشارة', swatchHex: '#D9A520', colorName: 'كموني', timingOrScope: 'حركتان', explanation: 'الصلة الصغرى لهاء الضمير بين متحركين دون همز، وألفات الضبط الصغيرة.', appendixOffset: 3, sampleBookId: 'grade6', sampleSurahName: 'سورة القلم', samplePage: 26},
  {number: 22, categoryId: 'mudood', categoryTitle: 'أحكام المدود (ورش عن نافع)', ruleTitle: 'مد العوض', swatchHex: '#22291E', colorName: 'أسود (عادي)', timingOrScope: 'حركتان وقفاً', explanation: 'التعويض عن تنوين الفتح ألفاً ممدودة بمقدار حركتين عند الوقف.', appendixOffset: 3, sampleBookId: 'grade4', sampleSurahName: 'سورة الإنسان', samplePage: 1},
  {number: 23, categoryId: 'idgham-pairs', categoryTitle: 'إدغام المتجانسين والمتقاربين والمتماثلين', ruleTitle: 'إدغام المتجانسين', swatchHex: '#7A8580', colorName: 'رمادي', timingOrScope: 'إدغام كامل', explanation: 'تلاقي حرفين اتفقا مخرجاً واختلفا صفةً مع سكون الأول منهما.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة المطففين', samplePage: 12},
  {number: 24, categoryId: 'idgham-pairs', categoryTitle: 'إدغام المتجانسين والمتقاربين والمتماثلين', ruleTitle: 'إدغام المتقاربين', swatchHex: '#7A8580', colorName: 'رمادي', timingOrScope: 'إدغام كامل', explanation: 'تلاقي حرفين تقاربا مخرجاً وصفةً بحيث يُدغم الأول في الثاني.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة نوح', samplePage: 33},
  {number: 25, categoryId: 'idgham-pairs', categoryTitle: 'إدغام المتجانسين والمتقاربين والمتماثلين', ruleTitle: 'إدغام المتماثلين', swatchHex: '#22291E', colorName: 'أسود / رمادي', timingOrScope: 'إدغام حرف بمثله', explanation: 'التقاء حرفين متفقين اسماً ومخرجاً وصفةً مع سكون الأول وتشديد الثاني.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة المدثر', samplePage: 10},
  {number: 26, categoryId: 'tafkheem-tarqeeq', categoryTitle: 'التفخيم والترقيق (أصول ورش)', ruleTitle: 'ترقيق الراء وتغليظ اللام عند ورش', swatchHex: '#1D5B79', colorName: 'أزرق غامق', timingOrScope: 'ورش عن نافع', explanation: 'ترقيق الراء المفتوحة والمضمومة المسبوقة بكسرة لازمة أو ياء ساكنة في الكلمة نفسها، وتغليظ اللام المفتوحة بعد (ص، ط، ظ) المفتوحة أو الساكنة بشروط ورش.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة القيامة', samplePage: 15},
  {number: 27, categoryId: 'tafkheem-tarqeeq', categoryTitle: 'التفخيم والترقيق', ruleTitle: 'تفخيم أحرف الاستعلاء (خص ضغط قظ)', swatchHex: '#1D5B79', colorName: 'أزرق غامق', timingOrScope: 'امتلاء الفم بالصوت', explanation: 'تفخيم الحروف السبعة المستعلية دائماً مع مراعاة مراتب التفخيم حسب الحركة.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة التكوير', samplePage: 18},
  {number: 28, categoryId: 'qalqalah', categoryTitle: 'القلقلة', ruleTitle: 'حروف القلقلة (ق ط ب ج د)', swatchHex: '#25A4C7', colorName: 'أزرق فاتح', timingOrScope: 'صغرى أو كبرى', explanation: 'اهتزاز الصوت في المخرج عند سكون أحد حروف (قطب جد) وسط الكلمة أو وقفاً.', appendixOffset: 3, sampleBookId: 'grade5', sampleSurahName: 'سورة الطارق', samplePage: 4},
];

export const WARSH_USUL_CATEGORIES: Array<{
  id: WarshUsulCategoryId;
  title: string;
  swatchHex: string;
}> = [
  {id: 'mudood-warsh', title: 'مدود ورش (البدل واللين والإشباع)', swatchHex: '#9F1A58'},
  {id: 'hamz-naql', title: 'النقل والهمزتان', swatchHex: '#E07B24'},
  {id: 'fath-taqleel', title: 'الفتح والتقليل (الإمالة الصغرى)', swatchHex: '#D92B6B'},
  {id: 'raa-laam-warsh', title: 'ترقيق الراء وتغليظ اللام', swatchHex: '#1D5B79'},
  {id: 'meem-yaa', title: 'ميم الجمع والياءات', swatchHex: '#1F8A4C'},
];

// Exclusive Usul catalog strictly for Warsh 'an Nafi' min tariq al-Azraq (Zero typed Quranic verses)
export const WARSH_ONLY_USUL_RULES: WarshUsulRuleItem[] = [
  {
    id: 'warsh-ishbaa',
    index: '01',
    categoryId: 'mudood-warsh',
    categoryLabel: 'مدود ورش',
    title: 'إشباع المد المتصل والمنفصل والصلة الكبرى',
    badge: '6 حركات وجوباً',
    swatchHex: '#9F1A58',
    ruleSummary:
      'يُلزَم في رواية ورش عن نافع من طريق الأزرق مدّ كل من المد المتصل والمنفصل ومد الصلة الكبرى بمقدار 6 حركات (إشباع) وجهاً واحداً دون قصر أو توسط.',
    warshApplication:
      'حافظ على توازن زمن المد في كل آية: إن استمعت للشيخ عمر القزابري أو العيون الكوشي فستلاحظ امتداد الصوت ثلاث ألفات كاملة عند التقاء حرف المد بالهمزة.',
    cautionNote: 'لا تقصر المنفصل أو توسط المتصل أثناء القراءة برواية ورش عن نافع.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة الجن',
    samplePage: 31,
  },
  {
    id: 'warsh-badal',
    index: '02',
    categoryId: 'mudood-warsh',
    categoryLabel: 'مدود ورش',
    title: 'مد البدل وأوجهه الثلاثة',
    badge: '2 / 4 / 6 حركات',
    swatchHex: '#E07B24',
    ruleSummary:
      'كل همزة تقدمـت على حرف مد (ألف أو واو أو ياء) تُعدّ بدلاً عند ورش، وفيها ثلاثة أوجه صحيحة: القصر (حركتان)، والتوسط (4 حركات)، والإشباع (6 حركات)، مع مستثنيات محصورة يتلقاها الطالب مشافهةً.',
    warshApplication:
      'اختر وجهاً واحداً (المعتاد في التعليم المغربي: التوسط 4 حركات) والتزم به في سائر التلاوة مراعاةً لتحريرات اجتماع البدل مع ذوات الياء.',
    cautionNote: 'الانتقال العشوائي بين القصر والتوسط والإشباع في جلسة واحدة لحنٌ ينبغي تجنبه.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة الجمعة',
    samplePage: 1,
  },
  {
    id: 'warsh-leen-mahmooz',
    index: '03',
    categoryId: 'mudood-warsh',
    categoryLabel: 'مدود ورش',
    title: 'مد اللين المهموز',
    badge: '4 أو 6 حركات',
    swatchHex: '#E07B24',
    ruleSummary:
      'إذا وقعت الواو أو الياء الساكنتان المفتوح ما قبلهما قبل همزة قطع في كلمة واحدة، يمدّها ورش عن نافع من طريق الأزرق بالتوسط (4 حركات) أو الإشباع (6 حركات) وصلاً ووقفاً.',
    warshApplication:
      'إذا قرأت البدل بالقصر أو التوسط فلك في اللين المهموز التوسط (4)، وإذا قرأت البدل بالإشباع فلك التوسط أو الإشباع في اللين المهموز.',
    cautionNote: 'لا يُقصر اللين المهموز إلى حركتين في طريق الأزرق.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة القلم',
    samplePage: 26,
  },
  {
    id: 'warsh-naql',
    index: '04',
    categoryId: 'hamz-naql',
    categoryLabel: 'النقل والهمزتان',
    title: 'نقل حركة الهمزة إلى الساكن قبلها',
    badge: 'أصل أصيل لورش',
    swatchHex: '#E07B24',
    ruleSummary:
      'يسقط ورش همزة القطع المبدوء بها في أول الكلمة وينقل حركتها إلى الحرف الساكن الصحيح المفصول الذي قبلها (مثل لام التعريف الساكنة أو نون التنوين الساكنة).',
    warshApplication:
      'انتبه لعلامة الحركة المنقولة في ضبط المصحف المغربي الملوّن، وحقق وصل الكلمتين بسلاسة دون سكت أو نبرة همز.',
    cautionNote: 'لا يُنقل إلى حروف المد ولا إلى ميم الجمع ولا إلى الساكن المتصل في الكلمة نفسها.',
    sampleBookId: 'grade4',
    sampleSurahName: 'سورة الإنسان',
    samplePage: 1,
  },
  {
    id: 'warsh-hamzatan',
    index: '05',
    categoryId: 'hamz-naql',
    categoryLabel: 'النقل والهمزتان',
    title: 'تسهيل وإبدال الهمزتين من كلمة أو كلمتين',
    badge: 'تسهيل / إبدال',
    swatchHex: '#D92B6B',
    ruleSummary:
      'إذا التقت همزتا قطع في كلمة واحدة فورش يحقق الأولى ويسهّل الثانية أو يبدلها حرف مد بحسب حركتهما، وإذا التقتا في كلمتين متفقتين في الحركة فله التسهيل أو الإبدال أيضاً، وعند اختلاف الحركة تُغيَّر الثانية.',
    warshApplication:
      'التلقي السماعي من القراء المغاربة المجازين ضروري لإتقان نبرة التسهيل بين الهمزة وحرف الحركة دون إخراج هاء خالصة.',
    cautionNote: 'الحذر من قلب الهمزة المسهّلة هاءً أو مدّها مطلقاً في غير محل الإبدال.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة الحاقة',
    samplePage: 1,
  },
  {
    id: 'warsh-taqleel',
    index: '06',
    categoryId: 'fath-taqleel',
    categoryLabel: 'الفتح والتقليل',
    title: 'الفتح والتقليل (الإمالة الصغرى)',
    badge: 'بين الفتح والإمالة',
    swatchHex: '#D92B6B',
    ruleSummary:
      'يمتاز ورش عن نافع بالتقليل في ذوات الراء قولاً واحداً، وفي ذوات الياء بخلفٍ مرتبط بوجه البدل، وفي رؤوس آي السور الإحدى عشرة (مثل طه، النجم، القيامة، الأعلى، الليل، العلق وغيرها).',
    warshApplication:
      'عند اختيار التوسط في البدل (4 حركات) يُعتمد التقليل في ذوات الياء لتستقيم تحريرات طريق الأزرق كما يقرأ به المغاربة.',
    cautionNote: 'التقليل ليس إمالة كبرى؛ بل صوت وسط بين الفتحة والألف وبين الكسرة والياء.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة القيامة',
    samplePage: 15,
  },
  {
    id: 'warsh-raa-tarqeeq',
    index: '07',
    categoryId: 'raa-laam-warsh',
    categoryLabel: 'الراء واللام',
    title: 'ترقيق الراءات عند ورش',
    badge: 'أصول ورش',
    swatchHex: '#1D5B79',
    ruleSummary:
      'يرقّق ورش الراء المفتوحة أو المضمومة إذا سبقتها كسرة لازمة متصلة بها أو ياء ساكنة في الكلمة نفسها، ويُستثنى من ذلك ما بعده حرف استعلاء في كلمة واحدة، والأسماء الأعجمية، والمكرّر، بشروطها.',
    warshApplication:
      'راقب تمييز اللون الأزرق الغامق في صفحات المصحف الملوّن لتفريق الراء المفخمة عن المرقّقة أثناء التطبيق العملي.',
    cautionNote: 'احذر من ترقيق الراءات المستثناة أو تفخيم الراء المرقّقة عند مجاورتها لألف ممالة أو مقلّلة.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة التكوير',
    samplePage: 18,
  },
  {
    id: 'warsh-laam-taghleedh',
    index: '08',
    categoryId: 'raa-laam-warsh',
    categoryLabel: 'الراء واللام',
    title: 'تغليظ اللامات المفتوحة عند ورش',
    badge: 'بعد ص / ط / ظ',
    swatchHex: '#1D5B79',
    ruleSummary:
      'يغلّظ ورش اللام المفتوحة (مخففة أو مشددة) إذا تقدمها أحد الأحرف الثلاثة: الصاد أو الطاء أو الظاء، بشرط أن يكون الحرف قبلها مفتوحاً أو ساكناً في الكلمة نفسها.',
    warshApplication:
      'اضبط امتلاء الفم بالصوت عند اللام المغلّظة دون تحريف الألف بعدها أو ضم الشفتين عند النطق بها.',
    cautionNote: 'تُرقَّق اللام إذا فُصل بينها وبين الصاد/الطاء/الظاء بألف أو جاء بعدها ألف مقلَّلة في وجه التقليل.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة القيامة',
    samplePage: 15,
  },
  {
    id: 'warsh-meem-jam',
    index: '09',
    categoryId: 'meem-yaa',
    categoryLabel: 'ميم الجمع والياءات',
    title: 'صلة ميم الجمع قبل همزة القطع',
    badge: '6 حركات قبل الهمز',
    swatchHex: '#1F8A4C',
    ruleSummary:
      'يضم ورش ميم الجمع ويصلها بواو مدّية تُمدّ إشباعاً بمقدار 6 حركات إذا جاء بعدها همزة قطع فقط، ويسكّنها قبل سائر الحروف السواكن أو المتحركات غير الهمزة.',
    warshApplication:
      'ميّز ميم الجمع التي يليها همز قطع عن غيرها من الميمات الساكنة المظهرة في صفحات السور المقررة.',
    cautionNote: 'لا تُوصل ميم الجمع بواو مدّية عند الوقف عليها ولا قبل غير همزة القطع في رواية ورش.',
    sampleBookId: 'grade6',
    sampleSurahName: 'سورة الملك',
    samplePage: 15,
  },
  {
    id: 'warsh-yaat',
    index: '10',
    categoryId: 'meem-yaa',
    categoryLabel: 'ميم الجمع والياءات',
    title: 'ياءات الإضافة والياءات الزوائد',
    badge: 'ضبط ورش المغربي',
    swatchHex: '#1F8A4C',
    ruleSummary:
      'يفتح ورش ياءات الإضافة في مواضعها الخاصة عند التقائها بهمزة قطع أو لام التعريف وفق أصوله، ويُثبت الياءات الزوائد وصلاً ثم يحذفها وقفاً تبعاً لرسم المصحف المغربي.',
    warshApplication:
      'راجع ضبط الياءات الصغيرة المرسومة باللون الكموني/الأحمر في صفحات المصحف الثابتة وقلّد القارئ المغربي في وصلها ووقفها.',
    cautionNote: 'الانتباه لعدم إسقاط الياء الزائدة في الوصل أو إثباتها في الوقف.',
    sampleBookId: 'grade5',
    sampleSurahName: 'سورة المطففين',
    samplePage: 12,
  },
];

export const GRADE_SURAH_COLOR_THEMES: Record<string, {label: string; hex: string}> = {
  'سورة الإنسان': {label: 'الغنة والمدود', hex: '#1F8A4C'},
  'سورة الإنفطار': {label: 'الإدغام والقلقلة', hex: '#25A4C7'},
  'سورة الأعلى': {label: 'المد والتفخيم', hex: '#1D5B79'},
  'سورة عبس': {label: 'الغنة والإخفاء', hex: '#1F8A4C'},
  'سورة النبأ': {label: 'النون المشددة', hex: '#1F8A4C'},
  'سورة الليل': {label: 'الإدغام وما لا يلفظ', hex: '#7A8580'},
  'سورة المزمل': {label: 'المد العارض', hex: '#E07B24'},
  'سورة البينة': {label: 'المد والغنة', hex: '#D92B6B'},
  'سورة الجمعة': {label: 'المد العارض', hex: '#E07B24'},
  'سورة الطارق': {label: 'القلقلة', hex: '#25A4C7'},
  'سورة العلق': {label: 'القلقلة والغنة', hex: '#25A4C7'},
  'سورة النازعات': {label: 'الغنة والمد', hex: '#1F8A4C'},
  'سورة المطففين': {label: 'الإدغام', hex: '#7A8580'},
  'سورة القيامة': {label: 'التفخيم والمد', hex: '#1D5B79'},
  'سورة التكوير': {label: 'التفخيم والإدغام', hex: '#1D5B79'},
  'سورة الحاقة': {label: 'المد اللازم (6)', hex: '#9F1A58'},
  'سورة المعارج': {label: 'الإخفاء والغنة', hex: '#1F8A4C'},
  'سورة المدثر': {label: 'التفخيم والغنة', hex: '#1D5B79'},
  'سورة نوح': {label: 'المد والإدغام', hex: '#9F1A58'},
  'سورة الملك': {label: 'التفخيم والمد', hex: '#1D5B79'},
  'سورة المرسلات': {label: 'الإخفاء والقلقلة', hex: '#25A4C7'},
  'سورة القلم': {label: 'المد اللازم الحرفي', hex: '#9F1A58'},
  'سورة الجن': {label: 'المد الواجب والغنة', hex: '#D92B6B'},
};

export const GRADE5_SURAH_COLORS: Record<string, {label: string; hex: string}> = {
  'سورة الجمعة': {label: 'المد العارض', hex: '#D97724'},
  'سورة الطارق': {label: 'القلقلة', hex: '#25A4C7'},
  'سورة العلق': {label: 'القلقلة والغنة', hex: '#25A4C7'},
  'سورة النازعات': {label: 'الغنة والمد', hex: '#1F8A4C'},
  'سورة المطففين': {label: 'الإدغام', hex: '#7A8580'},
  'سورة القيامة': {label: 'التفخيم والمد', hex: '#1D5B79'},
  'سورة التكوير': {label: 'التفخيم والإدغام', hex: '#1D5B79'},
  'سورة الحاقة': {label: 'المد اللازم (6)', hex: '#A51C5B'},
  'سورة المعارج': {label: 'الإخفاء والغنة', hex: '#1F8A4C'},
  'سورة المدثر': {label: 'التفخيم والغنة', hex: '#1D5B79'},
  'سورة نوح': {label: 'المد والإدغام', hex: '#A51C5B'},
};

export const TAJWEED_MODULES: TajweedModule[] = [
  {
    id: 'makharij',
    index: '01',
    title: 'النطق الصحيح وتحقيق المخارج الخمسة',
    makhrajArea: 'halq',
    makhrajLabel: 'تأسيس اللسان العربي · خاصة لأبناء الجالية',
    level: 'مستوى تأسيسي وتقويمي · 4 – 18 سنة',
    referenceBookId: 'grade5',
    referencePage: 6,
    verseRef: 'سورة العلق (ص 6 من مقرر الخامس ابتدائي)',
    articulationRule:
      'تمكين الطفل والناشئ من النطق العربي الصحيح لكل حرف من مخرجه الحقيقي (الحلق واللسان والشفتين)، مع التمييز الدقيق بين الحروف التي تتأثر باللغات الأجنبية كالحاء والعين والقاف.',
    commonMistake:
      'إبدال الحاء هاءً أو الخاء كافاً لدى الأطفال النشأين في الخارج، أو ترقيق الحروف المفخمة.',
    practiceTip:
      'تدريب تفاعلي مباشر عبر مقارنة صورة الآيات الملوّنة مع سماع تلاوة القارئ المغربي المجاز وتكرار المقاطع القصيرة.',
  },
  {
    id: 'noon-tanween',
    index: '02',
    title: 'أحكام النون الساكنة والتنوين والغنة',
    makhrajArea: 'khayshum',
    makhrajLabel: 'الخيشوم والغنة · الترميز الأخضر (حركتان)',
    level: 'مستوى الناشئة واليافعين · 8 – 15 سنة',
    referenceBookId: 'grade5',
    referencePage: 39,
    verseRef: 'جدول أحكام النون الساكنة والتنوين (ص 39 من مقرر الخامس)',
    articulationRule:
      'تبسيط قواعد الإظهار الحلقي والإدغام والإقلاب والإخفاء الحقيقي بأمثلة المصحف المصوّرة وفق منهج الترميز الأخضر للغنن، مع التطبيق الفوري على السور المقررة.',
    commonMistake:
      'إهمال زمن الغنة (2 حركات) أو إلصاق طرف اللسان باللثة أثناء الإخفاء الحقيقي.',
    practiceTip:
      'نستخدم أسلوب المحاكاة الصوتية وتقسيم السورة إلى أجزاء متساوية حتى يستقر الإيقاع الصحيح في أذن المتعلم.',
  },
  {
    id: 'mudood',
    index: '03',
    title: 'أقسام المدود وضبط أزمنتها',
    makhrajArea: 'jawf',
    makhrajLabel: 'الجوف · تدرجات الأحمر للمدود (2 / 4 / 6 حركات — ورش عن نافع)',
    level: 'مستوى تطبيقي · 10 – 18 سنة',
    referenceBookId: 'grade5',
    referencePage: 20,
    verseRef: 'سورة الحاقة (ص 20 من مقرر الخامس ابتدائي)',
    articulationRule:
      'تدريب الطالب على الموازنة السمعية بين المد الطبيعي (حركتان) ومد البدل (2 أو 4 أو 6) والمد اللين المهموز (4 أو 6) والمد المتصل والمنفصل واللازم (6 حركات إشباعاً)، وفق أصول رواية ورش عن نافع من طريق الأزرق فقط.',
    commonMistake:
      'الاختلاس في المد الطبيعي أو عدم تساوي أزمنة المدود المتماثلة داخل التلاوة الواحدة.',
    practiceTip:
      'مراجعة الصفحة المصوّرة بالمدود الحمراء والبرتقالية أثناء الاستماع للقارئ ليتقن الطالب زمن المد بالسليقة.',
  },
  {
    id: 'tafkheem',
    index: '04',
    title: 'التفخيم والترقيق والقلقلة',
    makhrajArea: 'lisan',
    makhrajLabel: 'اللسان · الترميز الأزرق للتفخيم والقلقلة',
    level: 'مستوى الإتقان · 12 – 18 سنة',
    referenceBookId: 'grade5',
    referencePage: 4,
    verseRef: 'سورة الطارق وسورة القيامة (ص 4 و15)',
    articulationRule:
      'ضبط مراتب تفخيم حروف الاستعلاء (خص ضغط قظ) وتخليص الحروف المستفلة المجاورة لها، مع العناية بترقيق الراء عند ورش وضبط القلقلة لحروف (قطب جد).',
    commonMistake:
      'تفخيم الميم أو الدال إذا جاورت حرفاً مفخماً، أو ضم الشفتين عند نطق الحرف المفخم المفتوح.',
    practiceTip:
      'مراقبة الحروف الملوّنة بالأزرق الغامق للتفخيم والأزرق الفاتح للقلقلة مباشرة في صفحة المصحف دون تحريف.',
  },
  {
    id: 'tadabbur',
    index: '05',
    title: 'تدبر المعاني وربط الأداء بالخشوع',
    makhrajArea: 'shafatan',
    makhrajLabel: 'الوقف والابتداء وتدبر المعاني',
    level: 'جميع المراحل (8 – 18 سنة)',
    referenceBookId: 'grade6',
    referencePage: 15,
    verseRef: 'سورة الملك (ص 15 من مقرر السادس ابتدائي)',
    articulationRule:
      'التجويد وسيلة لفهم كلام الله؛ لذا نخصص فقرة في كل حصة لشرح المعاني الإجمالية للآيات وضبط مواضع الوقف التي تبرز المعنى وتُشعر الناشئ بجمال الخطاب القرآني.',
    commonMistake:
      'الوقف القبيح الذي يقطع المعنى المراد، أو التلاوة السريعة دون تأمل في مقاصد الآيات.',
    practiceTip:
      'يسأل المعلم الطلاب عن الفكرة الرئيسية في الجزء بعد تلاوته من المصحف المصوّر لربط اللسان بالقلب والعقل.',
  },
];

export const MOROCCAN_WARSH_RECITERS: MoroccanWarshReciter[] = [
  {
    id: 'omar-kazabri',
    name: 'الشيخ عمر القزابري',
    title: 'إمام وقارئ مسجد الحسن الثاني',
    city: 'الدار البيضاء · المغرب',
    narrationLabel: 'ورش عن نافع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1',
  },
  {
    id: 'laayoun-kouchi',
    name: 'الشيخ العيون الكوشي',
    title: 'قارئ مغربي مجوِّد للمصحف المرتل',
    city: 'آسفي / الدار البيضاء · المغرب',
    narrationLabel: 'ورش عن نافع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1',
  },
  {
    id: 'abdelmoujib-benkirane',
    name: 'الشيخ عبد المجيب بنكيران',
    title: 'من أعلام الإقراء بالطريقة المغربية',
    city: 'المملكة المغربية',
    narrationLabel: 'ورش عن نافع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1',
  },
  {
    id: 'mustapha-gharbi',
    name: 'الشيخ مصطفى غربي',
    title: 'قارئ مغربي برواية ورش عن نافع',
    city: 'المملكة المغربية',
    narrationLabel: 'ورش عن نافع',
    serverBaseUrl: 'https://cdn.mp3quran.net/audio/mustapha-gharbi/r1',
  },
];

export const SURAH_GLOBAL_NUMBERS: Record<string, number> = {
  'سورة الجمعة': 62,
  'سورة الملك': 67,
  'سورة القلم': 68,
  'سورة الحاقة': 69,
  'سورة المعارج': 70,
  'سورة نوح': 71,
  'سورة الجن': 72,
  'سورة المزمل': 73,
  'سورة المدثر': 74,
  'سورة القيامة': 75,
  'سورة الإنسان': 76,
  'سورة المرسلات': 77,
  'سورة النبأ': 78,
  'سورة النازعات': 79,
  'سورة عبس': 80,
  'سورة التكوير': 81,
  'سورة الإنفطار': 82,
  'سورة المطففين': 83,
  'سورة الطارق': 86,
  'سورة الأعلى': 87,
  'سورة الليل': 92,
  'سورة العلق': 96,
  'سورة البينة': 98,
};

export type PrescribedHighlightKind =
  | 'madd-lazim'
  | 'madd-wajib'
  | 'madd-badal'
  | 'madd-natural'
  | 'ghunnah'
  | 'silent'
  | 'tafkheem'
  | 'qalqalah'
  | 'taqleel';

export interface PrescribedSurahEntry {
  n: number;
  name: string;
  grade: CurriculumBookId;
  gradeLabel: string;
  shortGradeLabel: string;
  themeLabel: string;
  themeHex: string;
  highlightKind: PrescribedHighlightKind;
}

export const PRESCRIBED_GRADE_META: ReadonlyArray<{
  id: 'all' | CurriculumBookId;
  label: string;
  shortLabel: string;
  count: number;
}> = [
  {id: 'all', label: 'الكل', shortLabel: 'الكل', count: 23},
  {id: 'grade4', label: 'الرابع ابتدائي', shortLabel: 'الرابع', count: 8},
  {id: 'grade5', label: 'الخامس ابتدائي', shortLabel: 'الخامس', count: 11},
  {id: 'grade6', label: 'السادس ابتدائي', shortLabel: 'السادس', count: 4},
];

// Strictly the 23 prescribed elementary surahs (Grade 4: 8, Grade 5: 11, Grade 6: 4)
export const PRESCRIBED_SURAH_ENTRIES: ReadonlyArray<PrescribedSurahEntry> = [
  // الرابع ابتدائي (8 سور)
  {n: 76, name: 'الإنسان', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'الغنة والمدود', themeHex: '#1F8A4C', highlightKind: 'ghunnah'},
  {n: 82, name: 'الإنفطار', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'الإدغام والقلقلة', themeHex: '#25A4C7', highlightKind: 'qalqalah'},
  {n: 87, name: 'الأعلى', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'المد والتفخيم', themeHex: '#1D5B79', highlightKind: 'tafkheem'},
  {n: 80, name: 'عبس', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'الغنة والإخفاء', themeHex: '#1F8A4C', highlightKind: 'ghunnah'},
  {n: 78, name: 'النبأ', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'النون المشددة', themeHex: '#1F8A4C', highlightKind: 'ghunnah'},
  {n: 92, name: 'الليل', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'الإدغام وما لا يلفظ', themeHex: '#7A8580', highlightKind: 'silent'},
  {n: 73, name: 'المزمل', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'المد العارض', themeHex: '#E07B24', highlightKind: 'madd-badal'},
  {n: 98, name: 'البينة', grade: 'grade4', gradeLabel: 'الرابع ابتدائي', shortGradeLabel: 'الرابع', themeLabel: 'المد والغنة', themeHex: '#D92B6B', highlightKind: 'madd-wajib'},
  // الخامس ابتدائي (11 سورة)
  {n: 62, name: 'الجمعة', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'المد العارض', themeHex: '#E07B24', highlightKind: 'madd-badal'},
  {n: 86, name: 'الطارق', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'القلقلة', themeHex: '#25A4C7', highlightKind: 'qalqalah'},
  {n: 96, name: 'العلق', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'القلقلة والغنة', themeHex: '#25A4C7', highlightKind: 'qalqalah'},
  {n: 79, name: 'النازعات', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'الغنة والمد', themeHex: '#1F8A4C', highlightKind: 'ghunnah'},
  {n: 83, name: 'المطففين', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'الإدغام', themeHex: '#7A8580', highlightKind: 'silent'},
  {n: 75, name: 'القيامة', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'التفخيم والمد', themeHex: '#1D5B79', highlightKind: 'tafkheem'},
  {n: 81, name: 'التكوير', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'التفخيم والإدغام', themeHex: '#1D5B79', highlightKind: 'tafkheem'},
  {n: 69, name: 'الحاقة', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'المد اللازم (6)', themeHex: '#9F1A58', highlightKind: 'madd-lazim'},
  {n: 70, name: 'المعارج', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'الإخفاء والغنة', themeHex: '#1F8A4C', highlightKind: 'ghunnah'},
  {n: 74, name: 'المدثر', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'التفخيم والغنة', themeHex: '#1D5B79', highlightKind: 'tafkheem'},
  {n: 71, name: 'نوح', grade: 'grade5', gradeLabel: 'الخامس ابتدائي', shortGradeLabel: 'الخامس', themeLabel: 'المد والإدغام', themeHex: '#9F1A58', highlightKind: 'madd-lazim'},
  // السادس ابتدائي (4 سور)
  {n: 67, name: 'الملك', grade: 'grade6', gradeLabel: 'السادس ابتدائي', shortGradeLabel: 'السادس', themeLabel: 'التفخيم والمد', themeHex: '#1D5B79', highlightKind: 'tafkheem'},
  {n: 77, name: 'المرسلات', grade: 'grade6', gradeLabel: 'السادس ابتدائي', shortGradeLabel: 'السادس', themeLabel: 'الإخفاء والقلقلة', themeHex: '#25A4C7', highlightKind: 'qalqalah'},
  {n: 68, name: 'القلم', grade: 'grade6', gradeLabel: 'السادس ابتدائي', shortGradeLabel: 'السادس', themeLabel: 'المد اللازم الحرفي', themeHex: '#9F1A58', highlightKind: 'madd-lazim'},
  {n: 72, name: 'الجن', grade: 'grade6', gradeLabel: 'السادس ابتدائي', shortGradeLabel: 'السادس', themeLabel: 'المد الواجب والغنة', themeHex: '#D92B6B', highlightKind: 'madd-wajib'},
];

export const PRESCRIBED_SURAH_NUMBERS_SET: ReadonlySet<number> = new Set(
  PRESCRIBED_SURAH_ENTRIES.map((e) => e.n),
);

export function getPrescribedSurahEntry(surahNo: number): PrescribedSurahEntry | undefined {
  return PRESCRIBED_SURAH_ENTRIES.find((e) => e.n === surahNo);
}

export const VALUES_MODULES: ValuesModule[] = [
  {
    id: 'ihsan',
    index: '01',
    title: 'بر الوالدين وطاعة الإحسان',
    educationalStage: 'البراعم (4 – 7 سنوات)',
    storyTitle: 'قصة نبي الله إسماعيل عليه السلام ودعاء الوالدين في سورة نوح',
    surahAnchor: 'سورة نوح وسورة الإنسان',
    referenceBookId: 'grade5',
    referencePage: 36,
    verseRef: 'خاتمة سورة نوح — الدعاء للوالدين والمؤمنين (ص 36)',
    pedagogicalGoal:
      'غرس محبة الوالدين وخفض الصوت ولطف الخطاب والدعاء لهما في نفس الطفل عبر سرد قصصي حيّ يربط القصة بالتطبيق العملي.',
    weeklyPractice:
      'نشاط أسري تفاعلي: «مبادرة الكلمة الطيبة والدعاء للوالدين» التي يشاركها الطفل مع أسرته ويُثني عليه المعلم في بداية الحصة القادمة.',
  },
  {
    id: 'amana',
    index: '02',
    title: 'الصدق والأمانة وإتمام الكيل والعمل',
    educationalStage: 'الناشئة (8 – 11 سنة)',
    storyTitle: 'معاني العدل والأمانة في التعامل من خلال سورة المطففين',
    surahAnchor: 'سورة المطففين',
    referenceBookId: 'grade5',
    referencePage: 12,
    verseRef: 'سورة المطففين — التحذير من التطفيف والغش (ص 12)',
    pedagogicalGoal:
      'تعليم التلميذ معنى الأمانة في القول والعمل والوقت والواجبات المدرسية، من خلال مواقف مؤثرة من القصص الإسلامي وسور المقرر.',
    weeklyPractice:
      'تحدي الأسبوع: تطبيق موقف عملي في الصدق والأمانة مع الأصدقاء أو الإخوة ومناقشته في حلقة القيم.',
  },
  {
    id: 'identity',
    index: '03',
    title: 'الاعتزاز بالهوية والثبات على المبادئ',
    educationalStage: 'اليافعون (12 – 15 سنة)',
    storyTitle: 'قصة نبي الله نوح عليه السلام وصبره وثباته في الدعوة إلى الخير',
    surahAnchor: 'سورة نوح وسورة الجن',
    referenceBookId: 'grade6',
    referencePage: 6,
    verseRef: 'سورة نوح — الصبر والثبات على الدعوة (ص 6 من مقرر السادس)',
    pedagogicalGoal:
      'مساعدة المراهقين — خصوصاً أبناء الجالية بالخارج — على التوفيق الواعي بين الاندماج الإيجابي في مجتمعاتهم والاعتزاز بدينهم وأخلاقهم.',
    weeklyPractice:
      'حوار مفتوح بإشراف المربي حول مواقف الحياة اليومية بالمدرسة وكيفية اختيار الصحبة المعينة على الخير.',
  },
  {
    id: 'leadership',
    index: '04',
    title: 'الخلق العظيم والقدوة في سيرة المصطفى ﷺ',
    educationalStage: 'الشباب (16 – 18 سنة)',
    storyTitle: 'تزكية النفس والخلق الرفيع في مطلع سورة القلم وسيرة الصحابة',
    surahAnchor: 'سورة القلم وسورة المزمل',
    referenceBookId: 'grade6',
    referencePage: 26,
    verseRef: 'سورة القلم — قيمة الخلق العظيم والاستقامة (ص 26 من مقرر السادس)',
    pedagogicalGoal:
      'تأهيل الشباب لتحمل المسؤولية، وحسن التواصل، وتمثيل القيم الإسلامية السمحاء بأسلوب راقٍ في دراستهم وحياتهم الاجتماعية.',
    weeklyPractice:
      'مشروع شهري: تقديم خلاصة تربوية حول سورة مقررة وتطبيقها في محيط الأسرة والمجتمع.',
  },
];
