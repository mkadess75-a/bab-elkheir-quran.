interface MoroccanSurahBannerProps {
  surahName: string;
}

// Compact symmetrical Moroccan arabesque corner flourish (top-left orientation, mirrored into all 4 corners)
function ArabesqueCorner({className}: {className: string}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-[32px] w-[32px] text-[#F5E8C8] sm:h-[38px] sm:w-[38px] ${className}`}
    >
      {/* Corner rosette */}
      <circle cx="13" cy="13" r="3.4" fill="currentColor" fillOpacity="0.96" />
      <circle cx="13" cy="13" r="6.8" stroke="currentColor" strokeWidth="1.2" />

      {/* Delicate diagonal leaf spear */}
      <path
        d="M19 19 C26 19.5, 32 23, 35 31 C27 29, 22 25, 19 19Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M19 19 C19.5 26, 23 32, 31 35 C29 27, 25 22, 19 19Z"
        fill="currentColor"
        fillOpacity="0.92"
      />

      {/* Top edge arabesque curl */}
      <path
        d="M23 9.5 C34 4, 46 6, 48 13 C42 12, 37 14, 33 18 C32 13, 36 9.5, 42 8.5"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M49 9.5 C58 7, 67 8, 74 11 C67 11, 61 13, 56 15 C55 12, 52 10.5, 49 9.5Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      <circle cx="77" cy="10" r="1.4" fill="currentColor" fillOpacity="0.8" />

      {/* Left edge arabesque curl */}
      <path
        d="M9.5 23 C4 34, 6 46, 13 48 C12 42, 14 37, 18 33 C13 32, 9.5 36, 8.5 42"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M9.5 49 C7 58, 8 67, 11 74 C11 67, 13 61, 15 56 C12 55, 10.5 52, 9.5 49Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      <circle cx="10" cy="77" r="1.4" fill="currentColor" fillOpacity="0.8" />

      {/* Fine quarter-arch rib */}
      <path
        d="M3 64 C3 42, 14 28, 28 14 C42 3, 42 3, 64 3"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeOpacity="0.85"
      />
    </svg>
  );
}

export function MoroccanSurahBanner({surahName}: MoroccanSurahBannerProps) {
  const cleanName = surahName.trim().replace(/^سورة\s+/u, '');

  return (
    <div
      dir="rtl"
      className="relative mx-auto w-full overflow-hidden rounded-xl bg-[#5A0C10] px-2.5 py-2.5 shadow-[0_10px_24px_-12px_rgba(45,6,9,0.5)] sm:px-3.5 sm:py-3"
    >
      {/* Rich crimson velvet textured background matching the Moroccan manuscript plate */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#8A1B20_0%,#630E13_55%,#3E0609_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12] bg-[repeating-radial-gradient(circle_at_25%_35%,#F5E8C8_0px,#F5E8C8_0.8px,transparent_1px,transparent_7px)]"
      />

      {/* Outer crisp ivory-cream border */}
      <div className="relative border-[1.5px] border-[#F5E8C8] p-[4px]">
        {/* Inner fine ivory-cream border with strictly non-overlapping corners */}
        <div className="relative flex min-h-[82px] items-center justify-center border border-[#F5E8C8]/90 px-12 py-3 sm:min-h-[96px] sm:px-16 sm:py-4">
          <ArabesqueCorner className="top-0.5 left-0.5" />
          <ArabesqueCorner className="top-0.5 right-0.5 -scale-x-100" />
          <ArabesqueCorner className="bottom-0.5 left-0.5 -scale-y-100" />
          <ArabesqueCorner className="bottom-0.5 right-0.5 -scale-x-100 -scale-y-100" />

          {/* Strictly ONLY the Surah name in authentic Moroccan Mabsout calligraphy */}
          <h4 className="relative z-10 text-center font-maghribi text-[clamp(1.6rem,3.1vw,2.45rem)] leading-[1.55] text-[#FBF1DC] drop-shadow-[0_2px_5px_rgba(24,2,4,0.6)]">
            سُورَةُ {cleanName}
          </h4>
        </div>
      </div>
    </div>
  );
}
