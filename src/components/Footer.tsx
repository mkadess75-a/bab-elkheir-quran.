import {ArrowUp} from 'lucide-react';
import type {WorkspaceTab} from '../data/platformData';

interface FooterProps {
  onNavigateTab?: (tab: WorkspaceTab) => void;
  onReturnHome?: () => void;
}

const FOOTER_SECTIONS: Array<{id: WorkspaceTab; label: string}> = [
  {id: 'planner', label: 'التكرار والمراجعة'},
  {id: 'curriculums', label: 'مصحف EasyQuran'},
  {id: 'tajweed', label: 'التجويد الملوّن'},
  {id: 'values', label: 'القيم والقصص'},
];

export function Footer({onNavigateTab, onReturnHome}: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <footer
      dir="rtl"
      className="relative border-t border-[#C5A059]/35 bg-[#F4F0E8] text-[#2D3627]"
    >
      {/* Subtle centered antique-gold top hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#C5A059]/75 to-transparent"
      />

      <div className="w-full px-5 py-5 sm:px-8 lg:px-10 xl:px-12 2xl:px-16">
        {/* Primary compact row */}
        <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center lg:gap-8">
          {/* Brand identity */}
          <div className="flex items-center gap-3 min-w-0">
            {onReturnHome ? (
              <button
                type="button"
                onClick={onReturnHome}
                className="flex shrink-0 items-center gap-2.5 text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D4836]"
              >
                <img
                  src="/assets/aistudio/LOGO-BAB-ELKHEIR-._ec0a434c.png"
                  alt="شعار منصة باب الخير"
                  className="h-8 w-auto shrink-0 object-contain"
                />
                <span className="font-display text-base font-bold text-[#2D3627] whitespace-nowrap">
                  منصة باب الخير لتعليم القرآن الكريم
                </span>
              </button>
            ) : (
              <a
                href="#landing-top"
                className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D4836]"
              >
                <img
                  src="/assets/aistudio/LOGO-BAB-ELKHEIR-._ec0a434c.png"
                  alt="شعار منصة باب الخير"
                  className="h-8 w-auto shrink-0 object-contain"
                />
                <span className="font-display text-base font-bold text-[#2D3627] whitespace-nowrap">
                  منصة باب الخير لتعليم القرآن الكريم
                </span>
              </a>
            )}
            <span className="hidden text-xs text-[#4A5442] xl:inline whitespace-nowrap">
              · رواية ورش عن نافع من طريق الأزرق
            </span>
          </div>

          {/* Interactive section links */}
          {onNavigateTab && (
            <nav
              aria-label="روابط الأركان الرئيسية"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#3D4836]"
            >
              {FOOTER_SECTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.id)}
                  className="whitespace-nowrap shrink-0 cursor-pointer py-0.5 transition-colors duration-150 hover:text-[#7A5B1E] hover:underline hover:decoration-[#C5A059] hover:underline-offset-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D4836]"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}

          {/* Back to top action */}
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-end rounded-md border border-[#3D4836]/20 bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#2D3627] whitespace-nowrap cursor-pointer transition-colors duration-150 hover:border-[#C5A059] hover:text-[#7A5B1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D4836] lg:self-auto"
          >
            <ArrowUp className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
            <span>أعلى الصفحة</span>
          </button>
        </div>

        {/* Quiet hairline copyright row */}
        <div className="mt-4 flex flex-col items-start justify-between gap-1.5 border-t border-[#3D4836]/12 pt-3 text-xs text-[#4A5442] sm:flex-row sm:items-center sm:gap-4">
          <p className="tabular-nums">
            © 1448 هـ / 2026 م منصة باب الخير · حي منصور الذهبي، 12000 تمارة — المملكة المغربية
          </p>
          <p className="font-semibold text-[#7A5B1E] whitespace-nowrap">
            تعمل بالاتصال ودون إنترنت · القراءة المغربية المعتمدة
          </p>
        </div>
      </div>
    </footer>
  );
}
