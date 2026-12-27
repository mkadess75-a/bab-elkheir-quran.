import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  HeartHandshake,
  LogIn,
  Menu,
  Palette,
  QrCode,
  Repeat,
  X,
} from 'lucide-react';
import {useState} from 'react';
import {
  type WorkspaceTab,
} from '../data/platformData';
import {AccessibilityControls} from './AccessibilityControls';
import {EasyQuranHub} from './EasyQuranHub';
import {Footer} from './Footer';
import {PillarSpecialtyModal, type SpecialtyPreviewId} from './PillarSpecialtyModal';
import {PlatformReminderTicker} from './PlatformReminderTicker';
import {ConnectivityBadge, PWAInstallButton} from './PWAInstallAndStatus';

interface LandingPageProps {
  onEnterWorkspace: () => void;
  onNavigateToSpecialty: (tab: WorkspaceTab) => void;
}

interface PillarDefinition {
  index: string;
  badge: string;
  title: string;
  description: string;
  features: string[];
  accentHex: string;
  buttonHex: string;
  targetTab: WorkspaceTab;
  icon: typeof BookOpen;
  primaryCtaLabel: string;
  previewLabel: string;
  previewKind: 'specialty-planner' | 'scroll-mushaf' | 'specialty-tajweed' | 'specialty-values';
}

const FOUR_PILLARS: PillarDefinition[] = [
  {
    index: '01',
    badge: 'المنهجية والتكرار والمراجعة',
    title: 'أدوات التكرار وجدول المراجعة',
    description:
      'خطة عملية لترسيخ المحفوظ عبر مؤقت الجلسة اليومية، عدّاد الترديد المتكرر، ومنهجية المراجعة المتباعدة لضمان الثبات دون نسيان.',
    features: [
      'مؤقت جلسة حفظ يومية (5 / 10 / 15 / 20 دقيقة) قابل للضبط',
      'عدّاد ترديد تفاعلي لـ 4 مراحل (استماع، ترديد، تسميع، تثبيت)',
      'جدول مراجعة متباعدة (اليوم 1 · 3 · 7 · 14) لترسيخ السور',
    ],
    accentHex: '#1F8A4C',
    buttonHex: '#19733F',
    targetTab: 'planner',
    icon: Repeat,
    primaryCtaLabel: 'فتح مخطط المراجعة والتقدم',
    previewLabel: 'تجربة مؤقت الجلسة وعدّاد التكرار',
    previewKind: 'specialty-planner',
  },
  {
    index: '02',
    badge: 'المرجع الرقمي عبر QR',
    title: 'مصحف التجويد الرقمي (EasyQuran)',
    description:
      'تم تعويض المقررات المصوّرة السابقة ببوابة مصحف التجويد الرسمية عبر رمز QR، مع قارئ تفاعلي ملوّن يضم السور الـ 23 المقرّرة حصراً للرابع والخامس والسادس ابتدائي برواية ورش عن نافع.',
    features: [
      'وصول فوري لمصحف التجويد الملوّن (دار المعرفة) عبر رمز QR',
      '23 سورة مقرّرة (الرابع: 8 · الخامس: 11 · السادس: 4) مع التفسير الميسّر دون إنترنت',
      'مرتبط بأشهر القراء المغاربة المجازين برواية ورش عن نافع',
    ],
    accentHex: '#C5A059',
    buttonHex: '#8A6826',
    targetTab: 'curriculums',
    icon: QrCode,
    primaryCtaLabel: 'فتح بوابة EasyQuran والمصحف',
    previewLabel: 'استعراض رمز QR بالأسفل',
    previewKind: 'scroll-mushaf',
  },
  {
    index: '03',
    badge: 'ورش عن نافع فقط',
    title: 'النطق الصحيح والتجويد الملوّن',
    description:
      'مختبر تجويد تفاعلي مخصّص حصرياً لرواية ورش عن نافع من طريق الأزرق: الألوان الـ 8 مع مؤشر إيقاع المدّ، خريطة مخارج الحروف، والأصول الـ 10.',
    features: [
      'أحكام الراء للسادس ابتدائي (الملك · المرسلات · القلم · الجن) مع 114 سورة ملوّنة',
      'خريطة تفاعلية لمخارج الحروف الـ 5 ومؤشر إيقاع بصري وصوتي (2 · 4 · 6 حركات)',
      'الأصول الـ 10 لورش وجدول الـ 28 حكماً واختبار تثبيت من 12 سؤالاً',
    ],
    accentHex: '#9F1A58',
    buttonHex: '#9F1A58',
    targetTab: 'tajweed',
    icon: Palette,
    primaryCtaLabel: 'دخول مختبر التجويد (ورش فقط)',
    previewLabel: 'فتح مختبر التجويد التفاعلي الآن',
    previewKind: 'specialty-tajweed',
  },
  {
    index: '04',
    badge: 'السيرة والقيم والتربية',
    title: 'القيم الأخلاقية والقصص الإسلامية',
    description:
      '8 رحلات قصصية تفاعلية تربط القيم اليومية بآيات السور المقرّرة برواية ورش عن نافع مع التفسير الميسّر ومفكرة العهود الأسبوعية.',
    features: [
      '8 قصص تفاعلية بمراحل القرار والتدبّر والقراءة الصوتية العربية',
      'ربط مباشر بآيات السور المقرّرة والتفسير الميسّر الموثق دون إنترنت',
      'مفكرة العهود الأسبوعية (7 أيام) وبطاقات إنجاز ووسام شامل للطباعة',
    ],
    accentHex: '#1D5B79',
    buttonHex: '#1D5B79',
    targetTab: 'values',
    icon: HeartHandshake,
    primaryCtaLabel: 'فتح قصص القيم ومفكرة العهود',
    previewLabel: 'تجربة قصص القيم التفاعلية الآن',
    previewKind: 'specialty-values',
  },
];

export function LandingPage({
  onEnterWorkspace,
  onNavigateToSpecialty,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);
  const [activeSpecialtyPreview, setActiveSpecialtyPreview] = useState<SpecialtyPreviewId | null>(
    null,
  );

  const primaryAction = onEnterWorkspace;
  const primaryLabel = 'ابدأ التعلم الآن';

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAF8F5] text-[#22291E]" dir="rtl">
      {/* Clean 3-Zone Top Navbar (Logo Appears Here Only) */}
      <header className="sticky top-0 z-40 border-b border-[#C5A059]/25 bg-[#FAF8F5]/95 backdrop-blur-sm">
        <div className="flex w-full items-center justify-between gap-8 px-5 py-3.5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
          {/* Zone 1: Brand Wordmark & Official Logo */}
          <a
            href="#landing-top"
            className="flex shrink-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D4836]"
          >
            <img
              src="/assets/aistudio/LOGO-BAB-ELKHEIR-._ec0a434c.png"
              alt="شعار مجموعة مدارس باب الخير الخصوصية"
              className="h-11 w-auto object-contain"
            />
            <span className="font-display text-lg font-bold text-[#3D4836] whitespace-nowrap sm:text-xl">
              منصة باب الخير لتعليم القرآن الكريم
            </span>
          </a>

          {/* Zone 2: Concise Text Nav Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden items-center gap-6 text-sm font-semibold text-[#3D4836] lg:flex"
          >
            <a
              href="#landing-top"
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#22291E] hover:underline hover:decoration-[#C5A059] hover:underline-offset-8"
            >
              الرئيسية
            </a>
            <a
              href="#pillars"
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#22291E] hover:underline hover:decoration-[#C5A059] hover:underline-offset-8"
            >
              الأركان الأربعة
            </a>
            <a
              href="#mushaf-curriculums"
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#22291E] hover:underline hover:decoration-[#C5A059] hover:underline-offset-8"
            >
              مقررات القرآن الكريم
            </a>
            <a
              href="#final-cta"
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#22291E] hover:underline hover:decoration-[#C5A059] hover:underline-offset-8"
            >
              الدخول المباشر والتواصل
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={primaryAction}
              className="hidden sm:inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C5A059] bg-[#3D4836] px-5 py-2 text-sm font-bold text-[#FAF8F5] whitespace-nowrap shrink-0 transition-colors hover:bg-[#2F3829] cursor-pointer"
            >
              <LogIn className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
              <span>{primaryLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3D4836]/25 bg-[#FFFFFF] text-[#3D4836] lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#C5A059]/20 bg-[#FAF8F5] px-6 py-4 lg:hidden">
            <nav aria-label="قائمة الجوال" className="flex flex-col gap-3">
              <a
                href="#landing-top"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#3D4836]/10 pb-2 text-base font-bold text-[#3D4836]"
              >
                الرئيسية
              </a>
              <a
                href="#pillars"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#3D4836]/10 pb-2 text-base font-bold text-[#3D4836]"
              >
                الأركان الأربعة
              </a>
              <a
                href="#mushaf-curriculums"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#3D4836]/10 pb-2 text-base font-bold text-[#3D4836]"
              >
                مقررات القرآن الكريم
              </a>
              <a
                href="#final-cta"
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#3D4836]/10 pb-2 text-base font-bold text-[#3D4836]"
              >
                الدخول المباشر والتواصل
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  primaryAction();
                }}
                className="mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#C5A059] bg-[#3D4836] px-5 py-2.5 text-base font-bold text-[#FAF8F5] cursor-pointer"
              >
                <LogIn className="h-4 w-4 text-[#C5A059]" aria-hidden="true" />
                <span>{primaryLabel}</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Continuous Animated Reminder & Values Ticker */}
      <PlatformReminderTicker />

      <main id="landing-top" className="flex-1">
        {/* Split Layout Hero Section (RTL: Right Column Copy, Left Column Clear Campus Image) */}
        <section className="border-b border-[#C5A059]/25 bg-[#FAF8F5] py-10 lg:py-16">
          <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
            {/* Compact Utility Row: Connectivity Status, Low-Vision Font Controls & PWA Install Prompt */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <ConnectivityBadge />
                <AccessibilityControls />
              </div>
              <PWAInstallButton />
            </div>

            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Right Column: Maghribi Mabsout Headline + Clean Modern Readable Body Copy */}
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="font-sans text-sm font-bold leading-[1.9] text-[#8A6826] sm:text-base">
                  <span>مُؤَسَّسَةُ بَابِ الْخَيْرِ الْخُصُوصِيَّةُ</span>
                  <span className="mx-2 opacity-60">·</span>
                  <span>رِوَايَةُ وَرْشٍ عَنْ نَافِعٍ</span>
                </p>

                <h1 className="mt-2 font-maghribi text-[clamp(1.95rem,3.1vw,2.95rem)] leading-[1.95] text-[#22291E] text-balance">
                  &laquo;مِنَصَّةُ بَابِ الْخَيْرِ&raquo;.. حَيْثُ يَرْتَقِي تَلَامِيذُنَا بِكِتَابِ
                  اللَّهِ عِلْماً وَخُلُقاً
                </h1>

                <p className="mt-5 font-sans text-[1.05rem] font-normal leading-[2.15] text-[#333D2D] sm:text-[1.125rem]">
                  تَتْوِيجاً لِرِيَادَةِ مُؤَسَّسَتِنَا عَبْرَ السِّنِينَ، أَبْدَعْنَا{' '}
                  <span className="font-bold text-[#3D4836]">&laquo;مِنَصَّةَ بَابِ الْخَيْرِ&raquo;</span>{' '}
                  مَحْضَناً قُرْآنِيّاً يَجْمَعُ لِأَطْفَالِنَا بَيْنَ جَمَالِ التَّلْقِينِ، وَضَبْطِ
                  التَّبْيِينِ، وَتَزْكِيَةِ النُّفُوسِ بِعَبَقِ السِّيرَةِ وَالْقَصَصِ الرَّزِينِ؛
                  تَحْتَ إِشْرَافٍ دَقِيقٍ يَبْعَثُ الطُّمَأْنِينَةَ فِي قَلْبِ الْوَالِدَيْنِ،
                  وَيَرْتَقِي بِالْأَبْنَاءِ إِلَى مَدَارِجِ الْمُتَفَوِّقِينَ.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={primaryAction}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg border border-[#C5A059] bg-[#3D4836] px-7 py-3 text-base font-bold text-[#FAF8F5] shadow-sm transition-colors hover:bg-[#2F3829] cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="h-5 w-5 text-[#C5A059]" aria-hidden="true" />
                    <span>{primaryLabel}</span>
                  </button>

                  <a
                    href="#mushaf-curriculums"
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border-2 border-[#3D4836] bg-transparent px-6 py-3 text-base font-bold text-[#3D4836] transition-colors hover:bg-[#3D4836]/8 whitespace-nowrap"
                  >
                    <BookOpen className="h-5 w-5 text-[#8A6826]" aria-hidden="true" />
                    <span>تصفح المصحف والمقررات</span>
                  </a>
                </div>
              </div>

              {/* Left Column: Properly Proportioned Campus Photo (Shows Full School Bus & Trims Excess Sky) */}
              <div className="lg:col-span-6">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#C5A059]/40 bg-[#EFECE3] shadow-md">
                  {!heroImageError ? (
                    <img
                      src="/assets/aistudio/1090242831193133897_5cc6c4ff.png"
                      alt="مقر مجموعة مدارس باب الخير الخصوصية"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageError(true)}
                      className="h-full w-full object-cover object-bottom"
                    />
                  ) : (
                    <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-[#3D4836] p-8 text-center text-[#FAF8F5]">
                      <BookOpen className="h-12 w-12 text-[#C5A059]" aria-hidden="true" />
                      <p className="mt-4 font-display text-2xl font-bold">
                        مجموعة مدارس باب الخير الخصوصية
                      </p>
                      <p className="mt-2 text-base text-[#E5E0D5]">تمارة — المملكة المغربية</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Concise Overview Cards of the Four Pillars */}
        <section id="pillars" className="bg-[#FAF8F5] py-16 lg:py-20">
          <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
            <div className="max-w-5xl">
              <p className="text-base font-bold text-[#8A6826]">منظومة التعليم القرآني</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#141A10] sm:text-4xl text-balance">
                الأركان الأربعة لمنصة باب الخير
              </h2>
              <p className="mt-3 text-lg leading-[1.9] text-[#22291E]">
                تتكامل أركان المنصة داخل فضاء المتعلم الرقمي لتيسير الحفظ والتلاوة والتجويد في
                المدرسة والبيت وحتى دون اتصال بالإنترنت.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {FOUR_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                const handlePreview = () => {
                  if (pillar.previewKind === 'specialty-planner') {
                    setActiveSpecialtyPreview('planner');
                  } else if (pillar.previewKind === 'scroll-mushaf') {
                    document
                      .getElementById('mushaf-curriculums')
                      ?.scrollIntoView({behavior: 'smooth', block: 'start'});
                  } else if (pillar.previewKind === 'specialty-tajweed') {
                    setActiveSpecialtyPreview('tajweed');
                  } else {
                    setActiveSpecialtyPreview('values');
                  }
                };

                return (
                  <article
                    key={pillar.index}
                    className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#C5A059]/35 bg-[#FFFFFF] shadow-xs transition-colors hover:border-[#C5A059]"
                  >
                    <div
                      className="h-1.5 w-full"
                      style={{backgroundColor: pillar.accentHex}}
                      aria-hidden="true"
                    />
                    <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#FAF8F5] shadow-xs"
                              style={{backgroundColor: pillar.accentHex}}
                            >
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="rounded-md bg-[#FAF6EC] px-3 py-1.5 text-sm font-bold text-[#22291E]">
                              {pillar.badge}
                            </span>
                          </div>
                          <span className="font-display text-3xl font-bold text-[#8A6826] tabular-nums">
                            {pillar.index}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-2xl font-bold text-[#141A10] sm:text-[1.65rem]">
                          {pillar.title}
                        </h3>
                        <p className="mt-3 text-[1.06rem] font-medium leading-[1.9] text-[#1E261A]">
                          {pillar.description}
                        </p>

                        <ul className="mt-5 space-y-2.5 border-t border-[#3D4836]/15 pt-4">
                          {pillar.features.map((feat) => (
                            <li
                              key={feat}
                              className="flex items-start gap-2.5 text-base font-semibold leading-[1.7] text-[#1B2316]"
                            >
                              <CheckCircle2
                                className="mt-1 h-5 w-5 shrink-0"
                                style={{color: pillar.buttonHex}}
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#3D4836]/15 pt-4">
                        <button
                          type="button"
                          onClick={() => onNavigateToSpecialty(pillar.targetTab)}
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-5 py-2.5 text-base font-bold text-[#FAF8F5] shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                          style={{backgroundColor: pillar.buttonHex}}
                        >
                          <span>{pillar.primaryCtaLabel}</span>
                          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={handlePreview}
                          className="inline-flex min-h-[42px] items-center gap-2 text-base font-bold transition-colors hover:underline cursor-pointer tabular-nums"
                          style={{color: pillar.buttonHex}}
                        >
                          <Eye className="h-5 w-5" aria-hidden="true" />
                          <span>{pillar.previewLabel}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* EasyQuran QR Digital Mushaf Hub (Replacing Taj Al-Hafed) */}
        <section
          id="mushaf-curriculums"
          className="scroll-mt-20 border-t border-[#C5A059]/25 bg-[#FFFFFF] py-16 lg:py-20"
        >
          <div className="w-full space-y-6 px-5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
            <div className="border-b border-[#C5A059]/30 pb-5">
              <p className="text-sm font-bold text-[#8A6826]">
                المصحف المقرّر حصراً للرابع والخامس والسادس ابتدائي (23 سورة · رواية ورش عن نافع) · يعمل دون إنترنت مع مرجع EasyQuran
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#22291E] sm:text-4xl">
                اقرأ واستمع للسور المقرّرة للرابع والخامس والسادس ابتدائي (23 سورة)
              </h2>
            </div>

            <EasyQuranHub
              onOpenOfflineTajweed={() => onNavigateToSpecialty('tajweed')}
            />
          </div>
        </section>

        {/* Open-Access Direct Entry CTA Banner (User's Ornamental Moroccan Design) */}
        <section id="final-cta" className="border-t border-[#C5A059]/25 bg-[#F2EFE7] py-14 lg:py-16">
          <div className="w-full px-5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
            <button
              type="button"
              onClick={primaryAction}
              aria-label="ابدأ رحلتك مع كتاب الله الآن مباشرةً — دخول مباشر إلى فضاء المتعلم"
              className="group relative block w-full overflow-hidden rounded-2xl border border-[#C5A059]/50 bg-[#1F3527] shadow-lg transition-all duration-300 hover:border-[#D8AD4D] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D4836] cursor-pointer"
            >
              <img
                src="/assets/aistudio/image_3c6372d0_4f319c72.jpg"
                alt="ابدأ رحلتك مع كتاب الله الآن مباشرةً — يتاح لجميع التلاميذ وأولياء الأمور الدخول الفوري دون كلمة مرور للاستفادة من مصحف التجويد الرقمي EasyQuran للسور الـ 23 المقرّرة للرابع والخامس والسادس ابتدائي برواية ورش عن نافع"
                className="block h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.008]"
              />
            </button>
          </div>
        </section>
      </main>

      <Footer onNavigateTab={onNavigateToSpecialty} />

      <PillarSpecialtyModal
        specialty={activeSpecialtyPreview}
        onClose={() => setActiveSpecialtyPreview(null)}
        onEnterWorkspaceTab={(tab) => onNavigateToSpecialty(tab)}
      />
    </div>
  );
}
