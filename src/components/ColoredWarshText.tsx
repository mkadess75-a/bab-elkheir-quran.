import {Palette} from 'lucide-react';
import {useMemo} from 'react';
import {
  colorizeWarshVerse,
  TAJWEED_HEX_MAP,
  type TajweedTokenKind,
  WARSH_TAJWEED_COLOR_LEGEND,
} from '../utils/warshTajweedColorizer';

// Royal octagonal ayah-end medallion rendered with crisp Western numerals (0-9)
export function AyahEndRosette({number, dark = false}: {number: number; dark?: boolean}) {
  return (
    <span
      className="relative mr-2 inline-flex h-9 w-9 items-center justify-center align-middle tabular-nums sm:h-10 sm:w-10"
      aria-label={`نهاية الآية ${number}`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        <rect
          x="9"
          y="9"
          width="26"
          height="26"
          rx="2"
          stroke={dark ? '#E6C570' : '#B68D3B'}
          strokeWidth="1.8"
          fill={dark ? 'rgba(218,174,72,0.18)' : 'rgba(218,174,72,0.14)'}
        />
        <rect
          x="9"
          y="9"
          width="26"
          height="26"
          rx="2"
          transform="rotate(45 22 22)"
          stroke={dark ? '#E6C570' : '#B68D3B'}
          strokeWidth="1.8"
          fill={dark ? 'rgba(18,52,71,0.7)' : 'rgba(255,252,240,0.68)'}
        />
      </svg>
      <span
        className={`relative z-10 font-sans text-xs font-bold leading-none sm:text-sm ${
          dark ? 'text-[#FCEAB5]' : 'text-[#5E400C]'
        }`}
      >
        {number}
      </span>
    </span>
  );
}

interface ColoredWarshTextProps {
  text: string;
  colorsEnabled: boolean;
  highlightKind?: TajweedTokenKind | 'all';
  maskRaaColor?: boolean;
  useKfgqpcFont?: boolean;
  className?: string;
}

export function ColoredWarshText({
  text,
  colorsEnabled,
  highlightKind = 'all',
  maskRaaColor = false,
  useKfgqpcFont = false,
  className = '',
}: ColoredWarshTextProps) {
  const clusters = useMemo(
    () => (colorsEnabled ? colorizeWarshVerse(text, {maskRaaColor}) : null),
    [colorsEnabled, maskRaaColor, text],
  );

  const fontClass = useKfgqpcFont ? 'font-warsh' : 'font-quran';

  if (!colorsEnabled || !clusters) {
    return <span className={`${fontClass} ${className}`}>{text}</span>;
  }

  return (
    <span className={`${fontClass} ${className}`}>
      {clusters.map((cluster, idx) => {
        if (cluster.isSpace) return <span key={idx}>{cluster.raw}</span>;
        const hex = TAJWEED_HEX_MAP[cluster.kind];
        const dimmed =
          highlightKind !== 'all' && cluster.kind !== highlightKind;

        return (
          <span
            key={idx}
            style={{
              color: dimmed ? 'rgba(43,51,40,0.28)' : hex,
              fontWeight:
                !dimmed && highlightKind !== 'all' && cluster.kind === highlightKind
                  ? 700
                  : undefined,
            }}
          >
            {cluster.raw}
          </span>
        );
      })}
    </span>
  );
}

interface TajweedColorLegendBarProps {
  colorsEnabled: boolean;
  onToggleColors: () => void;
  activeFilter?: TajweedTokenKind | 'all';
  onSelectFilter?: (kind: TajweedTokenKind | 'all') => void;
  darkSurface?: boolean;
  compact?: boolean;
}

export function TajweedColorLegendBar({
  colorsEnabled,
  onToggleColors,
  activeFilter = 'all',
  onSelectFilter,
  darkSurface = false,
  compact = false,
}: TajweedColorLegendBarProps) {
  return (
    <div
      className={`rounded-xl border p-3.5 sm:p-4 ${
        darkSurface
          ? 'border-[#D4AF5A]/35 bg-[#0C202E]/85 text-[#FAF8F5]'
          : 'border-[#C5A059]/35 bg-[#FFFFFF] text-[#1C2318]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Palette
            className={`h-4 w-4 shrink-0 ${darkSurface ? 'text-[#E6C570]' : 'text-[#9F1A58]'}`}
            aria-hidden="true"
          />
          <span className="text-sm font-bold">
            دليل الألوان التجويدية (رواية ورش من طريق الأزرق)
          </span>
        </div>

        <button
          type="button"
          aria-pressed={colorsEnabled}
          onClick={onToggleColors}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
            colorsEnabled
              ? darkSurface
                ? 'border-[#F5DC9B] bg-[#1D5B79] text-[#FCEAB5]'
                : 'border-[#1D5B79] bg-[#1D5B79] text-[#FAF8F5]'
              : darkSurface
                ? 'border-[#FAF8F5]/25 bg-[#123447] text-[#D4E6F0]'
                : 'border-[#3D4836]/25 bg-[#F2EFE7] text-[#333D2D]'
          }`}
        >
          <span>{colorsEnabled ? 'الألوان مفعّلة' : 'إظهار الألوان'}</span>
        </button>
      </div>

      {colorsEnabled && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {onSelectFilter && (
            <button
              type="button"
              onClick={() => onSelectFilter('all')}
              className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
                activeFilter === 'all'
                  ? darkSurface
                    ? 'border-[#F5DC9B] bg-[#F5DC9B] text-[#1A1204]'
                    : 'border-[#123447] bg-[#123447] text-[#F5DC9B]'
                  : darkSurface
                    ? 'border-[#FAF8F5]/20 bg-transparent text-[#E6EEF2]'
                    : 'border-[#3D4836]/20 bg-[#FAF8F5] text-[#333D2D]'
              }`}
            >
              جميع الألوان
            </button>
          )}

          {WARSH_TAJWEED_COLOR_LEGEND.map((item) => {
            const isSelected = activeFilter === item.kind;
            const Wrapper = onSelectFilter ? 'button' : 'span';
            return (
              <Wrapper
                key={item.kind}
                {...(onSelectFilter
                  ? {
                      type: 'button' as const,
                      onClick: () =>
                        onSelectFilter(isSelected ? 'all' : item.kind),
                    }
                  : {})}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${
                  onSelectFilter ? 'cursor-pointer' : ''
                } ${
                  darkSurface
                    ? isSelected
                      ? 'border-[#FCEAB5] bg-[#1B4259] text-[#FFFFFF]'
                      : 'border-[#FAF8F5]/16 bg-[#112A3A] text-[#E6EEF2]'
                    : isSelected
                      ? 'border-[#123447] bg-[#FAF4E6] text-[#141A10]'
                      : 'border-[#3D4836]/15 bg-[#FAF8F5] text-[#1C2318]'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                  style={{backgroundColor: item.hex}}
                  aria-hidden="true"
                />
                <span>{compact ? item.shortLabel : item.label}</span>
              </Wrapper>
            );
          })}
        </div>
      )}
    </div>
  );
}
