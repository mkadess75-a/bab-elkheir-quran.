import {
  AlertTriangle,
  BookOpen,
  BookText,
  ExternalLink,
  Eye,
  EyeOff,
  Filter,
  Gamepad2,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {EASYQURAN_REFERENCE_URL} from '../data/platformData';
import {resolveSurahNumberByName} from '../utils/tajweedNavigation';
import {
  clearTestedWordKeys,
  loadTestedWordKeys,
  normalizeRaaWordKey,
  saveTestedWordKeys,
} from '../utils/warshRaaAnalyzer';
import {
  AllSurahsTajweedBrowser,
  type ColoredMushafFocusRequest,
} from './AllSurahsTajweedBrowser';
import {ColoredWarshText, TajweedColorLegendBar} from './ColoredWarshText';
import {Grade6RaaGame} from './Grade6RaaGame';

export type RaaSurahFilter = 'all' | 'al-mulk' | 'al-mursalat' | 'al-qalam' | 'al-jinn';
export type RaaVerdictType = 'tarqeeq' | 'tafkheem' | 'exception' | 'two-faces';

export interface Grade6RaaRuleRow {
  id: string;
  surahKey: string;
  surahName: string;
  ayahNumber: number;
  ayahRef: string;
  page: number;
  ayahBefore: string;
  exampleWord: string;
  ayahAfter: string;
  rulingTitle: string;
  verdictType: RaaVerdictType;
  correctChoice: 'tarqeeq' | 'tafkheem';
  verdictBadge: string;
  justification: string;
  isKfgqpcWarsh?: boolean;
}

const VERDICT_META: Record<
  RaaVerdictType,
  {bgHex: string; textHex: string; borderHex: string; label: string}
> = {
  tarqeeq: {
    bgHex: '#E6F2F7',
    textHex: '#134A66',
    borderHex: '#1D5B79',
    label: 'مرقّقة',
  },
  tafkheem: {
    bgHex: '#F9EFE0',
    textHex: '#6E470A',
    borderHex: '#B67B1B',
    label: 'مفخّمة',
  },
  exception: {
    bgHex: '#FCECF2',
    textHex: '#841347',
    borderHex: '#9F1A58',
    label: 'مستثنى (مفخّمة)',
  },
  'two-faces': {
    bgHex: '#E8F5EE',
    textHex: '#145C32',
    borderHex: '#1F8A4C',
    label: 'وجهان (الترقيق مقدّم)',
  },
};

const SURAH_TABS: Array<{key: RaaSurahFilter; label: string; pagesHint: string}> = [
  {key: 'all', label: 'جميع السور الـ 4', pagesHint: 'ص 15 – 34'},
  {key: 'al-mulk', label: 'سورة الملك', pagesHint: 'ص 15 – 19'},
  {key: 'al-mursalat', label: 'سورة المرسلات', pagesHint: 'ص 20 – 23'},
  {key: 'al-qalam', label: 'سورة القلم', pagesHint: 'ص 26 – 30'},
  {key: 'al-jinn', label: 'سورة الجن', pagesHint: 'ص 31 – 34'},
];

// Single-word authentic examples from Grade 6 prescribed surahs under Warsh 'an Nafi' min tariq al-Azraq
// Zero hand-typed Quranic verses; every row links straight to the immutable WebP Mushaf page.
export const GRADE6_RAA_ROWS: Grade6RaaRuleRow[] = [
  {
    id: 'mulk-qadeer',
    surahKey: 'al-mulk',
    surahName: 'سورة الملك',
    ayahNumber: 1,
    ayahRef: 'الآية 1',
    page: 15,
    ayahBefore: 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ',
    exampleWord: 'قَدِيرٌ',
    ayahAfter: '',
    rulingTitle: 'ترقيق الراء المضمومة بعد ياء مدّية ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'الراء مضمومة وقد سبقتها ياء مدّية ساكنة متصلة بها في الكلمة نفسها، فترقّق عند ورش عن نافع من طريق الأزرق وصلاً ووقفاً.',
  },
  {
    id: 'mulk-ghafoor',
    surahKey: 'al-mulk',
    surahName: 'سورة الملك',
    ayahNumber: 2,
    ayahRef: 'الآية 2',
    page: 15,
    ayahBefore: 'الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ الْعَزِيزُ',
    exampleWord: 'الْغَفُورُ',
    ayahAfter: '',
    rulingTitle: 'تفخيم الراء المضمومة لانتفاء سبب الترقيق',
    verdictType: 'tafkheem',
    correctChoice: 'tafkheem',
    verdictBadge: 'مفخّمة',
    justification:
      'الراء مضمومة وسبقها حرف مد واو ساكن مضموم ما قبله، فلم تُسبق بكسرة لازمة ولا بياء ساكنة، فتُفخّم عند ورش.',
  },
  {
    id: 'mulk-khabeer',
    surahKey: 'al-mulk',
    surahName: 'سورة الملك',
    ayahNumber: 14,
    ayahRef: 'الآية 14',
    page: 16,
    ayahBefore: 'أَلَا يَعْلَمُ مَنْ خَلَقَ وَهُوَ اللَّطِيفُ',
    exampleWord: 'الْخَبِيرُ',
    ayahAfter: '',
    rulingTitle: 'ترقيق الراء المضمومة بعد ياء مدّية ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'سبقت الراء المضمومة ياء مدّية ساكنة في الكلمة نفسها دون وجود حرف استعلاء مانع بعدها، فتُرقّق قراءةً.',
  },
  {
    id: 'mulk-baseer',
    surahKey: 'al-mulk',
    surahName: 'سورة الملك',
    ayahNumber: 19,
    ayahRef: 'الآية 19',
    page: 17,
    ayahBefore: 'أَوَلَمْ يَرَوْا إِلَى الطَّيْرِ فَوْقَهُمْ صَافَّاتٍ وَيَقْبِضْنَ ۚ مَا يُمْسِكُهُنَّ إِلَّا الرَّحْمَٰنُ ۚ إِنَّهُ بِكُلِّ شَيْءٍ',
    exampleWord: 'بَصِيرٌ',
    ayahAfter: '',
    rulingTitle: 'ترقيق الراء المضمومة بعد ياء مدّية ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'وقعت الراء المضمومة عقب ياء مدّية ساكنة متصلة بها في كلمة واحدة، ولم يعقها مانع من موانع الترقيق، فتُرقّق عند ورش.',
  },
  {
    id: 'mulk-sirat',
    surahKey: 'al-mulk',
    surahName: 'سورة الملك',
    ayahNumber: 22,
    ayahRef: 'الآية 22',
    page: 18,
    ayahBefore: 'أَفَمَنْ يَمْشِي مُكِبًّا عَلَىٰ وَجْهِهِ أَهْدَىٰ أَمَّنْ يَمْشِي سَوِيًّا عَلَىٰ',
    exampleWord: 'صِرَاطٍ',
    ayahAfter: 'مُسْتَقِيمٍ',
    rulingTitle: 'تفخيم الراء المستثناة لوجود حرف استعلاء بعدها',
    verdictType: 'exception',
    correctChoice: 'tafkheem',
    verdictBadge: 'مستثنى (مفخّمة)',
    justification:
      'رغم أن الراء المفتوحة مسبوقة بكسرة لازمة متصلة بها (الصاد المكسورة)، فقد جاء بعدها حرف استعلاء مفتوح (الطاء) في الكلمة نفسها، فاستثناها ورش وأوجب تفخيمها.',
  },
  {
    id: 'mursalat-mursalat',
    surahKey: 'al-mursalat',
    surahName: 'سورة المرسلات',
    ayahNumber: 1,
    ayahRef: 'الآية 1',
    page: 20,
    ayahBefore: '',
    exampleWord: 'وَالْمُرْسَلَاتِ',
    ayahAfter: 'عُرْفًا',
    rulingTitle: 'تفخيم الراء الساكنة المسبوقة بضم',
    verdictType: 'tafkheem',
    correctChoice: 'tafkheem',
    verdictBadge: 'مفخّمة',
    justification:
      'الراء ساكنة سكوناً أصلياً وقد سبقها حرف مضموم (الميم المضمومة)، فتُفخّم عند ورش قولاً واحداً لانتفاء الكسر أو الياء.',
  },
  {
    id: 'mursalat-fariqat',
    surahKey: 'al-mursalat',
    surahName: 'سورة المرسلات',
    ayahNumber: 4,
    ayahRef: 'الآية 4',
    page: 20,
    ayahBefore: '',
    exampleWord: 'فَالْفَارِقَاتِ',
    ayahAfter: 'فَرْقًا',
    rulingTitle: 'ترقيق الراء المكسورة لذاتها',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً',
    justification:
      'الراء مكسورة كسرةً أصلية لازمة، والراء المكسورة تُرقّق عند ورش في جميع الأحوال دون اشتراط ما قبلها أو ما بعدها.',
  },
  {
    id: 'mursalat-dhikra',
    surahKey: 'al-mursalat',
    surahName: 'سورة المرسلات',
    ayahNumber: 5,
    ayahRef: 'الآية 5',
    page: 20,
    ayahBefore: 'فَالْمُلْقِيَاتِ',
    exampleWord: 'ذِكْرًا',
    ayahAfter: '',
    rulingTitle: 'الراء المفتوحة المنوّنة بعد ساكن مستفل سبقه كسر (باب ذِكْراً)',
    verdictType: 'two-faces',
    correctChoice: 'tarqeeq',
    verdictBadge: 'وجهان (الترقيق مقدّم)',
    justification:
      'حُجز بين الكسرة اللازمة (الذال) والراء المفتوحة المنوّنة حرفُ استفال ساكن (الكاف). يجوز فيها لورش من طريق الأزرق وجهان: الترقيق وهو المقدّم أداءً، والتفخيم (وهي من الكلمات الست المعروفة: ذكراً، ستراً، إمراً، وزراً، حجراً، صهراً).',
  },
  {
    id: 'mursalat-sharar',
    surahKey: 'al-mursalat',
    surahName: 'سورة المرسلات',
    ayahNumber: 32,
    ayahRef: 'الآية 32',
    page: 22,
    ayahBefore: 'إِنَّهَا تَرْمِي',
    exampleWord: 'بِشَرَرٍ',
    ayahAfter: 'كَالْقَصْرِ',
    rulingTitle: 'ترقيق الراء الأولى تبعاً للثانية المكسورة (باب بِشَرَرٍ)',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقتان وصلاً ووقفاً',
    justification:
      'الراء الثانية مكسورة فحكمها الترقيق، واستثنى ورش من طريق الأزرق الراء الأولى المفتوحة فرققها أيضاً تبعاً للثانية المكسورة ومراعاةً للتناسق الصوتي بين الراءين وصلاً ووقفاً.',
  },
  {
    id: 'qalam-ghayra',
    surahKey: 'al-qalam',
    surahName: 'سورة القلم',
    ayahNumber: 3,
    ayahRef: 'الآية 3',
    page: 26,
    ayahBefore: 'وَإِنَّ لَكَ لَأَجْرًا',
    exampleWord: 'غَيْرَ',
    ayahAfter: 'مَمْنُونٍ',
    rulingTitle: 'ترقيق الراء المفتوحة بعد ياء لين ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'وقعت الراء المفتوحة بعد ياء لين ساكنة مفتوح ما قبلها في الكلمة نفسها، فحكمها الترقيق عند ورش عن نافع من طريق الأزرق.',
  },
  {
    id: 'qalam-fastubsir',
    surahKey: 'al-qalam',
    surahName: 'سورة القلم',
    ayahNumber: 5,
    ayahRef: 'الآية 5',
    page: 26,
    ayahBefore: '',
    exampleWord: 'فَسَتُبْصِرُ',
    ayahAfter: 'وَيُبْصِرُونَ',
    rulingTitle: 'ترقيق الراء المضمومة بعد كسرة لازمة متصلة بها',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة',
    justification:
      'سبقت الراء المضمومة كسرة لازمة متصلة بها في الكلمة نفسها (الصاد المكسورة)، ولم يقع بعدها حرف استعلاء، فتُرقّق عند ورش رغم أن الكسرة على حرف استعلاء قبلها.',
  },
  {
    id: 'qalam-asateer',
    surahKey: 'al-qalam',
    surahName: 'سورة القلم',
    ayahNumber: 15,
    ayahRef: 'الآية 15',
    page: 27,
    ayahBefore: 'إِذَا تُتْلَىٰ عَلَيْهِ آيَاتُنَا قَالَ',
    exampleWord: 'أَسَاطِيرُ',
    ayahAfter: 'الْأَوَّلِينَ',
    rulingTitle: 'ترقيق الراء المضمومة بعد ياء مدّية ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'الراء مضمومة ومسبوقة بياء مدّية ساكنة متصلة بها في كلمة واحدة، ولم يقع بعدها مانع للترقيق، فتُرقّق عند ورش.',
  },
  {
    id: 'qalam-fasbir',
    surahKey: 'al-qalam',
    surahName: 'سورة القلم',
    ayahNumber: 48,
    ayahRef: 'الآية 48',
    page: 29,
    ayahBefore: '',
    exampleWord: 'فَاصْبِرْ',
    ayahAfter: 'لِحُكْمِ رَبِّكَ وَلَا تَكُنْ كَصَاحِبِ الْحُوتِ إِذْ نَادَىٰ وَهُوَ مَكْظُومٌ',
    rulingTitle: 'ترقيق الراء الساكنة بعد كسرة لازمة متصلة بها',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة وصلاً ووقفاً',
    justification:
      'الراء ساكنة سكوناً لازماً (فعل أمر) وسبقتها كسرة لازمة متصلة بها في الكلمة نفسها (الباء المكسورة) ولم يعقبها حرف استعلاء، فتُرقّق وصلاً ووقفاً.',
  },
  {
    id: 'jinn-yujeerani',
    surahKey: 'al-jinn',
    surahName: 'سورة الجن',
    ayahNumber: 22,
    ayahRef: 'الآية 22',
    page: 33,
    ayahBefore: 'قُلْ إِنِّي لَنْ',
    exampleWord: 'يُجِيرَنِي',
    ayahAfter: 'مِنَ اللَّهِ أَحَدٌ وَلَنْ أَجِدَ مِنْ دُونِهِ مُلْتَحَدًا',
    rulingTitle: 'ترقيق الراء المفتوحة بعد ياء مدّية ساكنة',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة',
    justification:
      'الراء مفتوحة وقد سبقتها ياء مدّية ساكنة متصلة بها في الكلمة نفسها دون وجود حرف استعلاء بعدها، فترقّق عند ورش عن نافع.',
  },
  {
    id: 'jinn-yudhhir',
    surahKey: 'al-jinn',
    surahName: 'سورة الجن',
    ayahNumber: 26,
    ayahRef: 'الآية 26',
    page: 34,
    ayahBefore: 'عَالِمُ الْغَيْبِ فَلَا',
    exampleWord: 'يُظْهِرُ',
    ayahAfter: 'عَلَىٰ غَيْبِهِ أَحَدًا',
    rulingTitle: 'ترقيق الراء المضمومة بعد كسرة لازمة متصلة بها',
    verdictType: 'tarqeeq',
    correctChoice: 'tarqeeq',
    verdictBadge: 'مرقّقة',
    justification:
      'الراء مضمومة وسبقتها كسرة لازمة متصلة بها في الكلمة نفسها (الهاء المكسورة)، ولم يوجد بعدها حرف استعلاء مانع للترقيق، فتُرقّق عند ورش.',
  },
  {
    id: 'jinn-irtada',
    surahKey: 'al-jinn',
    surahName: 'سورة الجن',
    ayahNumber: 27,
    ayahRef: 'الآية 27',
    page: 34,
    ayahBefore: 'إِلَّا مَنِ',
    exampleWord: 'ارْتَضَىٰ',
    ayahAfter: 'مِنْ رَسُولٍ فَإِنَّهُ يَسْلُكُ مِنْ بَيْنِ يَدَيْهِ وَمِنْ خَلْفِهِ رَصَدًا',
    rulingTitle: 'تفخيم الراء الساكنة بعد كسرة عارضة (همزة وصل)',
    verdictType: 'exception',
    correctChoice: 'tafkheem',
    verdictBadge: 'مستثنى (مفخّمة)',
    justification:
      'الكسرة التي قبل الراء الساكنة هنا كسرةٌ عارضة (همزة وصل في الابتداء أو كسر نون منِ ارْتَضَىٰ في الوصل)، وليست كسرةً لازمة، ولذلك تُفخّم الراء عند ورش.',
  },
];

interface Grade6RaaWarshLabProps {
  externalBrowserFocus?: ColoredMushafFocusRequest | null;
  onOpenSurahInReader?: (surahNo: number) => void;
  onTestedCountChange?: (count: number) => void;
}

export function Grade6RaaWarshLab({
  externalBrowserFocus,
  onOpenSurahInReader,
  onTestedCountChange,
}: Grade6RaaWarshLabProps = {}) {
  const [viewMode, setViewMode] = useState<'game' | 'all-surahs' | 'table'>(
    externalBrowserFocus ? 'all-surahs' : 'game',
  );
  const [localBrowserFocus, setLocalBrowserFocus] = useState<ColoredMushafFocusRequest | null>(
    externalBrowserFocus ?? null,
  );
  const [colorsEnabled, setColorsEnabled] = useState<boolean>(true);
  const [testedWordKeys, setTestedWordKeys] = useState<Set<string>>(() => loadTestedWordKeys());
  const [externalDeck, setExternalDeck] = useState<{
    cards: Grade6RaaRuleRow[];
    title: string;
    startAyah?: number;
    nonce: number;
  } | null>(null);
  const [surahFilter, setSurahFilter] = useState<RaaSurahFilter>('all');
  const [verdictFilter, setVerdictFilter] = useState<RaaVerdictType | 'all'>('all');
  const [hideJustifications, setHideJustifications] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!externalBrowserFocus) return;
    setLocalBrowserFocus(externalBrowserFocus);
    setViewMode('all-surahs');
  }, [externalBrowserFocus]);

  useEffect(() => {
    onTestedCountChange?.(testedWordKeys.size);
  }, [onTestedCountChange, testedWordKeys.size]);

  const handleMarkWordTested = useCallback((word: string) => {
    const key = normalizeRaaWordKey(word);
    if (!key) return;
    setTestedWordKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      saveTestedWordKeys(next);
      return next;
    });
  }, []);

  const handleResetTestedWords = useCallback(() => {
    clearTestedWordKeys();
    setTestedWordKeys(new Set());
  }, []);

  const filteredRows = useMemo(() => {
    return GRADE6_RAA_ROWS.filter((row) => {
      if (surahFilter !== 'all' && row.surahKey !== surahFilter) return false;
      if (verdictFilter !== 'all' && row.verdictType !== verdictFilter) return false;
      return true;
    });
  }, [surahFilter, verdictFilter]);

  const toggleRevealRow = (id: string) => {
    setRevealedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleStartSurahGame = (cards: Grade6RaaRuleRow[], title: string, startAyah?: number) => {
    setExternalDeck({cards, title, startAyah, nonce: Date.now()});
    setViewMode('game');
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher: Interactive 114-Surah Game | All 114 Surahs Color-Coded Browser | Grade 6 Table */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C5A059]/30 pb-4">
        <div className="space-y-1">
          <h3 className="font-display text-2xl font-bold text-[#141A10] sm:text-3xl">
            أحكام الراء والمصحف الملوّن بالتجويد
          </h3>
          <p className="text-sm font-bold text-[#4B5544]">
            السور المقررة (23 سورة) وجميع السور الـ 114 · اختبار كل كلمة مرة واحدة فقط دون تكرار
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#C5A059]/45 bg-[#F4EFE4] p-1"
          role="tablist"
          aria-label="نمط عرض أحكام الراء والمصحف الملوّن"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'game'}
            onClick={() => setViewMode('game')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
              viewMode === 'game'
                ? 'bg-[#123447] text-[#F5DC9B] shadow-sm'
                : 'text-[#333D2D] hover:text-[#123447]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
            <span>اللعبة التفاعلية</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'all-surahs'}
            onClick={() => setViewMode('all-surahs')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
              viewMode === 'all-surahs'
                ? 'bg-[#123447] text-[#F5DC9B] shadow-sm'
                : 'text-[#333D2D] hover:text-[#123447]'
            }`}
          >
            <BookText className="h-4 w-4" aria-hidden="true" />
            <span>جميع الآيات الملوّنة</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'table'}
            onClick={() => setViewMode('table')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
              viewMode === 'table'
                ? 'bg-[#123447] text-[#F5DC9B] shadow-sm'
                : 'text-[#333D2D] hover:text-[#123447]'
            }`}
          >
            <Table2 className="h-4 w-4" aria-hidden="true" />
            <span>جدول المراجعة والتعليل</span>
          </button>
        </div>
      </div>

      {viewMode === 'game' ? (
        <Grade6RaaGame
          rows={GRADE6_RAA_ROWS}
          surahTabs={SURAH_TABS}
          colorsEnabled={colorsEnabled}
          onToggleColors={() => setColorsEnabled((prev) => !prev)}
          testedWordKeys={testedWordKeys}
          onMarkWordTested={handleMarkWordTested}
          onResetTestedWords={handleResetTestedWords}
          externalDeck={externalDeck}
          onClearExternalDeck={() => setExternalDeck(null)}
        />
      ) : viewMode === 'all-surahs' ? (
        <AllSurahsTajweedBrowser
          colorsEnabled={colorsEnabled}
          onToggleColors={() => setColorsEnabled((prev) => !prev)}
          testedWordKeys={testedWordKeys}
          onStartSurahGame={handleStartSurahGame}
          externalFocus={localBrowserFocus}
          onOpenSurahInReader={onOpenSurahInReader}
        />
      ) : (
        <div className="space-y-6">
          <TajweedColorLegendBar
            colorsEnabled={colorsEnabled}
            onToggleColors={() => setColorsEnabled((prev) => !prev)}
          />
          {/* 1. Core Warsh Ra' Rule, Practical Application & Caution Banner */}
          <div className="rounded-xl border-2 border-[#1D5B79]/45 bg-[#1D5B79] p-5 text-[#FAF8F5] shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FAF8F5]/20 pb-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[#F5DF9D]">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>المستوى السادس الابتدائي · رواية ورش عن نافع من طريق الأزرق فقط</span>
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              أحكام الراء في سور الملك والمرسلات والقلم والجن
            </h3>
          </div>
          <span className="rounded-lg border border-[#F5DF9D]/50 bg-[#15445B] px-3.5 py-1.5 text-sm font-bold text-[#F5DF9D] tabular-nums">
            {GRADE6_RAA_ROWS.length} تطبيقات معلّلة
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-[#FAF8F5]/20 bg-[#15445B] p-4">
            <p className="text-sm font-bold text-[#F5DF9D]">القاعدة الأساسية لترقيق الراء</p>
            <p className="mt-2 text-base leading-[1.85] text-[#FAF8F5]">
              يرقّق ورش الراء المفتوحة أو المضمومة إذا سبقتها كسرة لازمة متصلة بها أو ياء ساكنة في
              الكلمة نفسها، ويُستثنى من ذلك ما بعده حرف استعلاء في كلمة واحدة، والأسماء الأعجمية،
              والمكرّر، بشروطها.
            </p>
          </div>

          <div className="rounded-xl border border-[#FAF8F5]/20 bg-[#15445B] p-4">
            <p className="text-sm font-bold text-[#A7F3C6]">التطبيق العملي عند ورش</p>
            <p className="mt-2 text-base leading-[1.85] text-[#FAF8F5]">
              راقب تمييز اللون الأزرق الغامق في صفحات المصحف الملوّن لتفريق الراء المفخمة عن
              المرقّقة أثناء التطبيق العملي.
            </p>
          </div>

          <div className="rounded-xl border border-[#F5C6AA]/55 bg-[#4B232B] p-4">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#FCD4B8]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>تنبيه منهجي مهم</span>
            </p>
            <p className="mt-2 text-base leading-[1.85] text-[#FAF8F5]">
              احذر من ترقيق الراءات المستثناة أو تفخيم الراء المرقّقة عند مجاورتها لألف ممالة أو
              مقلّلة.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Surah Filter Bar + Verdict Filter + Classroom Quiz Mode Toggle */}
      <div className="space-y-4 rounded-xl border border-[#1D5B79]/30 bg-[#FFFFFF] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="تصفية حسب السورة">
            {SURAH_TABS.map((tab) => {
              const active = surahFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSurahFilter(tab.key)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'border-[#1D5B79] bg-[#1D5B79] text-[#FAF8F5]'
                      : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#1C2318] hover:border-[#1D5B79]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-xs ${active ? 'text-[#F5DF9D]' : 'text-[#5A6552]'}`}>
                    {tab.pagesHint}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={hideJustifications}
            onClick={() => {
              setHideJustifications((prev) => !prev);
              setRevealedIds([]);
            }}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
              hideJustifications
                ? 'border-[#9F1A58] bg-[#9F1A58] text-[#FAF8F5]'
                : 'border-[#1D5B79]/35 bg-[#E6F2F7] text-[#134A66] hover:bg-[#D5E9F2]'
            }`}
          >
            {hideJustifications ? (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>إظهار جميع التعليلات</span>
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>إخفاء التعليل للتسميع</span>
              </>
            )}
          </button>
        </div>

        {/* Verdict Filter */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#3D4836]/12 pt-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3D4836]">
            <Filter className="h-4 w-4" aria-hidden="true" />
            <span>حسب الحكم:</span>
          </span>
          <button
            type="button"
            onClick={() => setVerdictFilter('all')}
            className={`min-h-[36px] rounded-lg border px-3 py-1 text-sm font-bold cursor-pointer ${
              verdictFilter === 'all'
                ? 'border-[#3D4836] bg-[#3D4836] text-[#FAF8F5]'
                : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#1C2318] hover:border-[#3D4836]'
            }`}
          >
            الكل ({GRADE6_RAA_ROWS.length})
          </button>
          {(['tarqeeq', 'tafkheem', 'exception', 'two-faces'] as RaaVerdictType[]).map((type) => {
            const meta = VERDICT_META[type];
            const active = verdictFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setVerdictFilter(type)}
                className="min-h-[36px] rounded-lg border px-3 py-1 text-sm font-bold cursor-pointer transition-colors"
                style={{
                  borderColor: meta.borderHex,
                  backgroundColor: active ? meta.borderHex : meta.bgHex,
                  color: active ? '#FAF8F5' : meta.textHex,
                }}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Structured 3-Column Pedagogical Table: الحكم التجويدي | المثال | التعليل */}
      <div className="overflow-hidden rounded-xl border border-[#1D5B79]/35 bg-[#FFFFFF] shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-right">
            <thead className="border-b-2 border-[#1D5B79]/30 bg-[#1D5B79] text-base font-bold text-[#FAF8F5]">
              <tr>
                <th className="w-[26%] px-5 py-4">الحكم التجويدي</th>
                <th className="w-[24%] px-5 py-4">المثال من السورة</th>
                <th className="w-[38%] px-5 py-4">التعليل (عند ورش من طريق الأزرق)</th>
                <th className="w-[12%] px-4 py-4 text-center">المصحف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D4836]/15">
              {filteredRows.map((row) => {
                const vMeta = VERDICT_META[row.verdictType];
                const isJustificationHidden =
                  hideJustifications && !revealedIds.includes(row.id);

                return (
                  <tr key={row.id} className="align-top transition-colors hover:bg-[#F7FAFC]">
                    {/* Column 1: الحكم التجويدي */}
                    <td className="px-5 py-4">
                      <span
                        className="inline-flex items-center rounded-md border px-2.5 py-1 text-sm font-bold"
                        style={{
                          backgroundColor: vMeta.bgHex,
                          borderColor: vMeta.borderHex,
                          color: vMeta.textHex,
                        }}
                      >
                        {row.verdictBadge}
                      </span>
                      <p className="mt-2 text-base font-bold leading-snug text-[#141A10]">
                        {row.rulingTitle}
                      </p>
                    </td>

                    {/* Column 2: المثال */}
                    <td className="px-5 py-4">
                      <p className="text-3xl font-bold leading-relaxed text-[#1D5B79]">
                        <ColoredWarshText
                          text={row.exampleWord}
                          colorsEnabled={colorsEnabled}
                        />
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#4B5544] tabular-nums">
                        {row.surahName} · {row.ayahRef} (ص {row.page})
                      </p>
                    </td>

                    {/* Column 3: التعليل */}
                    <td className="px-5 py-4">
                      {isJustificationHidden ? (
                        <button
                          type="button"
                          onClick={() => toggleRevealRow(row.id)}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-dashed border-[#1D5B79] bg-[#E6F2F7] px-4 py-2 text-sm font-bold text-[#134A66] hover:bg-[#D5E9F2] cursor-pointer"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          <span>اضغط لإظهار التعليل</span>
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-base font-medium leading-[1.85] text-[#1B2316]">
                            {row.justification}
                          </p>
                          {hideJustifications && (
                            <button
                              type="button"
                              onClick={() => toggleRevealRow(row.id)}
                              className="text-xs font-bold text-[#1D5B79] underline cursor-pointer"
                            >
                              إخفاء التعليل
                            </button>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-col items-stretch gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const surahNo = resolveSurahNumberByName(row.surahName);
                            setLocalBrowserFocus({
                              surahNo,
                              legendFilter: 'tafkheem',
                              nonce: Date.now(),
                            });
                            setViewMode('all-surahs');
                          }}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#1D5B79] px-3 py-1.5 text-xs font-bold text-[#FAF8F5] hover:bg-[#15445B] cursor-pointer whitespace-nowrap"
                        >
                          <BookText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>عرض ملوّناً</span>
                        </button>
                        <a
                          href={EASYQURAN_REFERENCE_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-[#C5A059]/70 bg-[#FAF8F5] px-2.5 py-1 text-xs font-bold text-[#3D4836] hover:border-[#C5A059] whitespace-nowrap"
                        >
                          <ExternalLink className="h-3 w-3 text-[#8A6826]" aria-hidden="true" />
                          <span>EasyQuran</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredRows.length === 0 && (
          <p className="py-10 text-center text-base font-bold text-[#4B5544]">
            لا توجد أمثلة مطابقة للتصفية الحالية.
          </p>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
