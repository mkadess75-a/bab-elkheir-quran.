// Loader for authentic Al-Tafsir Al-Muyassar (King Fahd Complex) aligned to Warsh 'an Nafi'
// Covers the 23 prescribed surahs for Grades 4, 5, and 6 (Step 1).

export const PRESCRIBED_TAFSIR_SURAHS = new Set<number>([
  62, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 86, 87, 92, 96, 98,
]);

export interface WarshTafsirAyah {
  a: number;
  t: string;
  ref: number[];
}

export interface WarshTafsirSurah {
  n: number;
  name: string;
  source: string;
  ayahs: WarshTafsirAyah[];
}

const OFFLINE_CACHE_NAME = 'bab-elkheir-warsh-offline-v1';
const memoryCache = new Map<number, WarshTafsirSurah>();

export function hasPrescribedTafsir(surahNumber: number): boolean {
  return PRESCRIBED_TAFSIR_SURAHS.has(surahNumber);
}

export async function loadWarshMuyassarSurah(
  surahNumber: number,
): Promise<WarshTafsirSurah | null> {
  if (!PRESCRIBED_TAFSIR_SURAHS.has(surahNumber)) return null;
  const cached = memoryCache.get(surahNumber);
  if (cached) return cached;

  const url = `/data/warsh-muyassar/${surahNumber}.json`;

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(OFFLINE_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit) {
        const data = (await hit.json()) as WarshTafsirSurah;
        memoryCache.set(surahNumber, data);
        return data;
      }
      const res = await fetch(url);
      if (res.ok) {
        await cache.put(url, res.clone());
        const data = (await res.json()) as WarshTafsirSurah;
        memoryCache.set(surahNumber, data);
        return data;
      }
    } catch {
      // Fallback to regular fetch below
    }
  }

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as WarshTafsirSurah;
    memoryCache.set(surahNumber, data);
    return data;
  } catch {
    return null;
  }
}

// Concise, child-friendly key vocabulary glosses for famous words in the 23 prescribed surahs
// Keyed by `${surahNumber}:${warshAyahNumber}` (optional enrichment shown above the official Muyassar text)
export const KEY_VOCABULARY_GLOSSES: Record<string, Array<{word: string; meaning: string}>> = {
  '62:2': [
    {word: 'الأُمِّيِّينَ', meaning: 'العرب الذين لم يكن لهم كتاب منزل ولا قراءة قبل البعثة'},
    {word: 'يُزَكِّيهِمْ', meaning: 'يطهّر قلوبهم وأخلاقهم من العادات السيئة'},
  ],
  '62:9': [
    {word: 'فَاسْعَوْا', meaning: 'امضوا بجدّ واهتمام دون استعجال مضطرب'},
    {word: 'ذَرُوا البَيْعَ', meaning: 'اتركوا البيع والشراء فور سماع أذان الجمعة'},
  ],
  '67:1': [
    {word: 'تَبَارَكَ', meaning: 'تعاظم خير الله وكثُرت بركاته وعطاؤه'},
    {word: 'بِيَدِهِ المُلْكُ', meaning: 'له وحده التصرف والتدبير في الكون كله'},
  ],
  '67:2': [
    {word: 'لِيَبْلُوَكُمْ', meaning: 'ليختبركم في هذه الحياة أيّكم أحسن عملاً'},
    {word: 'أَحْسَنُ عَمَلاً', meaning: 'أخلصُ للّه وأصوبُ وفق هديه'},
  ],
  '67:3': [
    {word: 'طِبَاقاً', meaning: 'متطابقة بعضها فوق بعض في إتقان بديع'},
    {word: 'تَفَاوُتٍ', meaning: 'خلل أو نقص أو اختلاف في الإتقان'},
    {word: 'فُطُورٍ', meaning: 'شقوق أو صدوع'},
  ],
  '67:15': [
    {word: 'ذَلُولاً', meaning: 'مسخّرة سهلة للمشي والعيش عليها'},
    {word: 'مَنَاكِبِهَا', meaning: 'طرقها ونواحيها وجبالها'},
  ],
  '68:1': [
    {word: 'وَمَا يَسْطُرُونَ', meaning: 'ما يكتبه الملائكة والكتّاب من الخير والعلم'},
  ],
  '68:4': [
    {word: 'خُلُقٍ عَظِيمٍ', meaning: 'أدب رفيع شامل لكل خصال الخير والرحمة'},
  ],
  '69:1': [
    {word: 'الحَاقَّةُ', meaning: 'يوم القيامة الذي يتحقق فيه الوعد والجزاء'},
  ],
  '70:19': [
    {word: 'هَلُوعاً', meaning: 'شديد الجزع عند المصيبة والبخل عند الخير'},
  ],
  '71:10': [
    {word: 'اسْتَغْفِرُوا', meaning: 'اطلبوا من الله المغفرة وتوبوا إليه بصدق'},
    {word: 'غَفَّاراً', meaning: 'كثير المغفرة لمن تاب ورجع إليه'},
  ],
  '71:11': [
    {word: 'مِدْرَاراً', meaning: 'مطراً غزيراً متتابعاً نافعاً'},
  ],
  '71:29': [
    {word: 'اغْفِرْ لِي وَلِوَالِدَيَّ', meaning: 'دعاء كريم يعلمنا البر والوفاء للوالدين دائماً'},
  ],
  '71:30': [
    {word: 'اغْفِرْ لِي وَلِوَالِدَيَّ', meaning: 'استغفار وبرّ مستمر بالوالدين والمؤمنين'},
  ],
  '72:1': [
    {word: 'قُرْآناً عَجَباً', meaning: 'قرآناً عظيماً بديعاً في بيانه وهدايته'},
  ],
  '72:2': [
    {word: 'الرُّشْدِ', meaning: 'الحق والهداية وطريق الصواب'},
  ],
  '73:1': [
    {word: 'المُزَّمِّلُ', meaning: 'المتلفّف بثيابه عند الراحة أو النوم'},
  ],
  '74:1': [
    {word: 'المُدَّثِّرُ', meaning: 'المتغطي بدثاره (ثوبه أو غطائه)'},
  ],
  '74:4': [
    {word: 'فَطَهِّرْ', meaning: 'احرص على النظافة والطهارة في ثوبك وقلبك'},
  ],
  '75:1': [
    {word: 'يَوْمِ القِيَامَةِ', meaning: 'يوم الحساب والبعث والجزاء'},
  ],
  '76:8': [
    {word: 'عَلَى حُبِّهِ', meaning: 'مع حاجتهم إلى الطعام ومحبتهم له'},
    {word: 'أَسِيراً', meaning: 'المقيّد أو المملوك الذي يحتاج إلى إطعام وإحسان'},
  ],
  '76:9': [
    {word: 'شُكُوراً', meaning: 'شكراً ولا ثناءً؛ بل نعمل لوجه الله وحده'},
  ],
  '77:1': [
    {word: 'المُرْسَلاَتِ عُرْفاً', meaning: 'الرياح أو الملائكة المرسَلة المتتابعة بالخير'},
  ],
  '78:1': [
    {word: 'النَّبَإِ العَظِيمِ', meaning: 'الخبر العظيم وهو البعث ويوم القيامة'},
  ],
  '78:6': [
    {word: 'مِهَاداً', meaning: 'ممهّدة مريحة كالفراش للحياة عليها'},
  ],
  '78:7': [
    {word: 'أَوْتَاداً', meaning: 'مثبّتات للأرض كي لا تضطرب بأهلها'},
  ],
  '79:40': [
    {word: 'خَافَ مَقَامَ رَبِّهِ', meaning: 'خشي الوقوف بين يدي الله فترك ما يضره'},
  ],
  '80:1': [
    {word: 'عَبَسَ', meaning: 'قطّب وجهه انشغالاً بدعوة غيره'},
  ],
  '81:1': [
    {word: 'كُوِّرَتْ', meaning: 'لُفّت وذهب ضوؤها يوم القيامة'},
  ],
  '82:1': [
    {word: 'انْفَطَرَتْ', meaning: 'انشقّت وتصدعت يوم القيامة'},
  ],
  '83:1': [
    {word: 'وَيْلٌ', meaning: 'تحذير شديد وعذاب للغاشّين'},
    {word: 'المُطَفِّفِينَ', meaning: 'الذين ينقصون الكيل أو الميزان أو الحقوق عند العطاء'},
  ],
  '83:3': [
    {word: 'يُخْسِرُونَ', meaning: 'ينقصون في الوزن أو الكيل ظلماً'},
  ],
  '86:1': [
    {word: 'الطَّارِقِ', meaning: 'النجم المضيء الثاقب الذي يظهر ليلاً'},
  ],
  '87:1': [
    {word: 'سَبِّحِ اسْمَ رَبِّكَ', meaning: 'نزّه الله ومجّده وعظّمه عن كل نقص'},
  ],
  '87:14': [
    {word: 'تَزَكَّى', meaning: 'طهّر نفسه بالطاعة وحسن الخلق'},
  ],
  '92:5': [
    {word: 'أَعْطَى وَاتَّقَى', meaning: 'أنفق في الخير واتقى ربه باجتناب الشر'},
  ],
  '92:7': [
    {word: 'لِلْيُسْرَى', meaning: 'نوفّقه للأعمال الصالحة السهلة المباركة'},
  ],
  '96:1': [
    {word: 'اقْرَأْ بِاسْمِ رَبِّكَ', meaning: 'افتح طريق العلم بالتوكل على الله وذكره'},
  ],
  '96:2': [
    {word: 'عَلَقٍ', meaning: 'طور من أطوار خلق الإنسان بعد النطفة'},
  ],
  '96:20': [
    {word: 'وَاسْجُدْ وَاقْتَرِبْ', meaning: 'داوم على الصلاة ففي السجود قرب من الله'},
  ],
  '98:5': [
    {word: 'مُخْلِصِينَ', meaning: 'يقصدون بعبادتهم وجه الله وحده دون رياء'},
  ],
};
