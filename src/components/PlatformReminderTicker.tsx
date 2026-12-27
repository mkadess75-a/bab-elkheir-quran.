import {Megaphone, Pause, Play, Sparkles} from 'lucide-react';
import {useState} from 'react';

const PLATFORM_REMINDERS: ReadonlyArray<string> = [
  '«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ» — اجعل لكتاب الله نصيباً ثابتاً ومباركاً من يومك.',
  'المنهج المعتمد في منصة باب الخير: رواية ورش عن نافع من طريق الأزرق، والتلقي والمشافهة هما الأصل.',
  'تذكير تربوي: 10 دقائق يومياً من التكرار والمراجعة المتباعدة كافية لترسيخ السورة المقرّرة دون نسيان.',
  'جميع السور الـ 23 المقرّرة للرابع والخامس والسادس ابتدائي مزوّدة بالتفسير الميسّر وتعمل دون إنترنت.',
  'في ركن القيم الأخلاقية والقصص الإسلامية: لا تنسَ متابعة «ميثاق السلوك الأسبوعي» ومشاركته مع أسرتك.',
  'استفد من حزمة الصوتيات: احفظ تلاوات القراء المغاربة الأربعة داخل جهازك للاستماع إليها في أي وقت.',
  'مجموعة مدارس باب الخير الخصوصية — تمارة: عِلماً وخُلُقاً وتربيةً على هدي القرآن الكريم.',
];

/**
 * Calm, continuous Arabic news & reminder ticker aligned with the platform's
 * Warsh 'an Nafi' philosophy, daily memorization discipline, and moral values.
 */
export function PlatformReminderTicker() {
  const [paused, setPaused] = useState(false);

  const renderTrack = (keyPrefix: string, ariaHidden?: boolean) => (
    <div
      dir="rtl"
      aria-hidden={ariaHidden}
      className="flex shrink-0 items-center gap-8 pl-8"
    >
      {PLATFORM_REMINDERS.map((msg, idx) => (
        <span
          key={`${keyPrefix}-${idx}`}
          className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#FAF8F5] whitespace-nowrap sm:text-[13px]"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D8AD4D]" aria-hidden="true" />
          <span>{msg}</span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      dir="rtl"
      role="region"
      aria-label="شريط التذكيرات التربوية لمنصة باب الخير"
      className="border-b border-[#C5A059]/40 bg-[#273123] text-[#FAF8F5]"
    >
      <div className="flex w-full items-center gap-2 px-3 py-1.5 sm:px-6 lg:px-10 xl:px-12 2xl:px-16">
        {/* Static Badge */}
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#C5A059]/55 bg-[#3D4836] px-2.5 py-1 text-[11px] font-bold text-[#F5DF9D] whitespace-nowrap">
          <Megaphone className="h-3.5 w-3.5 text-[#D8AD4D]" aria-hidden="true" />
          <span>تذكير اليوم</span>
        </span>

        {/* Marquee Viewport */}
        <div
          dir="ltr"
          className="ticker-container relative flex-1 overflow-hidden"
        >
          <div
            className={`animate-arabic-ticker flex w-max items-center ${
              paused ? 'ticker-paused' : ''
            }`}
          >
            {renderTrack('a')}
            {renderTrack('b', true)}
          </div>
        </div>

        {/* Accessible Pause / Resume Control */}
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          aria-label={paused ? 'تشغيل الشريط التذكيري' : 'إيقاف الشريط التذكيري مؤقتاً'}
          title={paused ? 'متابعة الحركة' : 'إيقاف مؤقت للقراءة'}
          className="inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-md border border-[#C5A059]/40 bg-[#3D4836] text-[#F5DF9D] transition-colors hover:border-[#C5A059] hover:bg-[#495740] cursor-pointer"
        >
          {paused ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Pause className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
