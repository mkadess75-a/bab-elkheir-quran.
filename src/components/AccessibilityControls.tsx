import {Contrast, Minus, Plus} from 'lucide-react';
import {useEffect, useState} from 'react';

export type A11yFontScale = 'normal' | 'lg' | 'xl';

const SCALE_LS_KEY = 'bab-elkheir-a11y-scale-v1';
const CONTRAST_LS_KEY = 'bab-elkheir-a11y-contrast-v1';

const SCALE_ORDER: A11yFontScale[] = ['normal', 'lg', 'xl'];

const SCALE_LABELS: Record<A11yFontScale, string> = {
  normal: 'خط قياسي',
  lg: 'خط كبير',
  xl: 'خط كبير جداً',
};

function applyA11yToDocument(scale: A11yFontScale, highContrast: boolean) {
  const root = document.documentElement;
  root.classList.remove('a11y-text-lg', 'a11y-text-xl');
  if (scale === 'lg') root.classList.add('a11y-text-lg');
  if (scale === 'xl') root.classList.add('a11y-text-xl');
  root.classList.toggle('a11y-high-contrast', highContrast);
}

interface AccessibilityControlsProps {
  variant?: 'light' | 'dark';
}

export function AccessibilityControls({variant = 'light'}: AccessibilityControlsProps) {
  const [fontScale, setFontScale] = useState<A11yFontScale>(() => {
    try {
      const saved = window.localStorage.getItem(SCALE_LS_KEY);
      if (saved === 'lg' || saved === 'xl') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'normal';
  });

  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(CONTRAST_LS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    applyA11yToDocument(fontScale, highContrast);
    try {
      window.localStorage.setItem(SCALE_LS_KEY, fontScale);
      window.localStorage.setItem(CONTRAST_LS_KEY, highContrast ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [fontScale, highContrast]);

  const currentIdx = SCALE_ORDER.indexOf(fontScale);
  const canDecrease = currentIdx > 0;
  const canIncrease = currentIdx < SCALE_ORDER.length - 1;

  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label="أدوات وضوح الخط وضعف البصر"
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-1 ${
        isDark
          ? 'border-[#FAF8F5]/30 bg-[#2F3829] text-[#FAF8F5]'
          : 'border-[#3D4836]/25 bg-[#FFFFFF] text-[#1C2318]'
      }`}
    >
      <button
        type="button"
        disabled={!canDecrease}
        onClick={() => canDecrease && setFontScale(SCALE_ORDER[currentIdx - 1])}
        aria-label="تصغير حجم الخط"
        title="تصغير الخط"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs font-bold transition-colors disabled:opacity-35 cursor-pointer ${
          isDark
            ? 'border-[#FAF8F5]/25 hover:bg-[#FAF8F5]/15'
            : 'border-[#3D4836]/20 hover:bg-[#F2EFE7]'
        }`}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <span
        className="px-1.5 text-xs font-bold whitespace-nowrap"
        aria-live="polite"
      >
        {SCALE_LABELS[fontScale]}
      </span>

      <button
        type="button"
        disabled={!canIncrease}
        onClick={() => canIncrease && setFontScale(SCALE_ORDER[currentIdx + 1])}
        aria-label="تكبير حجم الخط لضعاف البصر"
        title="تكبير الخط"
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs font-bold transition-colors disabled:opacity-35 cursor-pointer ${
          isDark
            ? 'border-[#FAF8F5]/25 hover:bg-[#FAF8F5]/15'
            : 'border-[#3D4836]/20 hover:bg-[#F2EFE7]'
        }`}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <span
        className={`mx-0.5 h-5 w-px ${isDark ? 'bg-[#FAF8F5]/25' : 'bg-[#3D4836]/20'}`}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-pressed={highContrast}
        onClick={() => setHighContrast((prev) => !prev)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
          highContrast
            ? 'border-[#C5A059] bg-[#0D110A] text-[#FFFFFF]'
            : isDark
              ? 'border-[#FAF8F5]/25 bg-transparent text-[#FAF8F5] hover:bg-[#FAF8F5]/15'
              : 'border-[#3D4836]/25 bg-[#FAF8F5] text-[#1C2318] hover:border-[#3D4836]'
        }`}
      >
        <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
        <span>تباين عالٍ</span>
      </button>
    </div>
  );
}
