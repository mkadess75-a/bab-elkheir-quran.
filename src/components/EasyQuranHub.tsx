import {
  Check,
  Copy,
  ExternalLink,
  Maximize2,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import {useState} from 'react';
import {EASYQURAN_REFERENCE_URL} from '../data/platformData';
import {EasyQuranQRCode} from './EasyQuranQRCode';
import {MushafReaderPlayer} from './MushafReaderPlayer';

interface EasyQuranHubProps {
  onOpenOfflineTajweed?: () => void;
  externalSurahNo?: number;
  onSurahChange?: (surahNo: number) => void;
  selectedReciterId?: string;
  onSelectReciterId?: (reciterId: string) => void;
  variant?: 'full' | 'banner';
}

export function EasyQuranHub({
  onOpenOfflineTajweed,
  externalSurahNo,
  onSurahChange,
  selectedReciterId,
  onSelectReciterId,
  variant = 'full',
}: EasyQuranHubProps) {
  const [copied, setCopied] = useState(false);
  const [qrExpanded, setQrExpanded] = useState(false);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(EASYQURAN_REFERENCE_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('textarea');
      input.value = EASYQURAN_REFERENCE_URL;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.focus();
      input.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore
      }
      document.body.removeChild(input);
    }
  };

  // Compact reference strip (reused inside full reader footer & Tajweed lab banner)
  const renderReferenceStrip = (isStandaloneBanner: boolean) => (
    <div
      dir="rtl"
      className={
        isStandaloneBanner
          ? 'rounded-2xl border border-[#C5A059]/40 bg-[#FFFFFF] p-4 shadow-xs sm:p-5'
          : 'border-t border-[#C5A059]/30 bg-[#FAF8F5] px-4 py-3.5 sm:px-6'
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => setQrExpanded((prev) => !prev)}
            title="اضغط لتكبير رمز QR أو تحميله للطباعة"
            className="shrink-0 rounded-xl border border-[#C5A059]/45 bg-[#FFFFFF] p-1.5 shadow-xs transition-transform hover:scale-105 cursor-pointer"
          >
            <EasyQuranQRCode size={68} />
          </button>

          <div className="min-w-0 space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8A6826]">
              <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>مرجع للاستئناس والمطابقة · EasyQuran</span>
            </p>
            <h4 className="truncate font-display text-sm font-bold text-[#141A10] sm:text-base">
              بوابة مصحف التجويد الملوّن (دار المعرفة)
            </h4>
            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-[#4B5544]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A6826]" aria-hidden="true" />
              <span>
                يُفتح الموقع خارجياً عند توفر الاتصال (لأنه يمنع التضمين داخل صفحات أخرى)، ويمكنك مسح الرمز الصغير للعودة إليه في أي وقت.
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
          <a
            href={EASYQURAN_REFERENCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#3D4836] px-4 py-1.5 text-xs font-bold text-[#FAF8F5] whitespace-nowrap transition-colors hover:bg-[#2E3729]"
          >
            <span>فتح EasyQuran</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#C5A059]" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => void handleCopyUrl()}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#2D3627] whitespace-nowrap cursor-pointer transition-colors hover:border-[#C5A059] hover:text-[#7A5B1E]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#1F8A4C]" aria-hidden="true" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
                <span>نسخ الرابط</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setQrExpanded((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-[#3D4836]/18 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#3D4836] whitespace-nowrap cursor-pointer hover:border-[#C5A059]"
          >
            {qrExpanded ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إخفاء</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
                <span>تكبير / طباعة</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Print-Quality Vector QR Panel (On Demand Only) */}
      {qrExpanded && (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-[#C5A059]/40 bg-[#FFFFFF] p-5 text-center">
          <p className="text-xs font-bold text-[#8A6826]">
            رمز QR عالي الدقة لمشاركة البوابة أو طباعتها
          </p>
          <EasyQuranQRCode size={210} showDownloadActions={true} />
          <p className="dir-ltr select-all text-xs font-semibold text-[#4B5544]">
            www.easyquran.com/ar/prepage-ar.htm
          </p>
        </div>
      )}
    </div>
  );

  if (variant === 'banner') {
    return renderReferenceStrip(true);
  }

  return (
    <div
      dir="rtl"
      className="overflow-hidden rounded-2xl border border-[#C5A059]/45 bg-[#FFFFFF] shadow-sm"
    >
      {/* Main Hero Focus: Read AND Listen strictly to the 23 prescribed Grades 4–6 Warsh Surahs */}
      <MushafReaderPlayer
        externalSurahNo={externalSurahNo}
        onSurahChange={onSurahChange}
        selectedReciterId={selectedReciterId}
        onSelectReciterId={onSelectReciterId}
        onOpenOfflineTajweed={onOpenOfflineTajweed}
      />

      {/* Compact Reference Strip: EasyQuran QR stays visible & tasteful for reference */}
      {renderReferenceStrip(false)}
    </div>
  );
}
