import {Download} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import {useRef} from 'react';
import {EASYQURAN_REFERENCE_URL} from '../data/platformData';

interface EasyQuranQRCodeProps {
  value?: string;
  size?: number;
  className?: string;
  showDownloadActions?: boolean;
}

export function EasyQuranQRCode({
  value = EASYQURAN_REFERENCE_URL,
  size = 224,
  className = '',
  showDownloadActions = false,
}: EasyQuranQRCodeProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadSvg = () => {
    const svg = wrapperRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'easyquran-qr.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const svg = wrapperRef.current?.querySelector('svg');
    if (!svg) return;
    const exportSize = 1024;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const svgBlob = new Blob([source], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, exportSize, exportSize);
        ctx.drawImage(img, 0, 0, exportSize, exportSize);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'easyquran-qr-1024.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={wrapperRef}
        className={`inline-flex items-center justify-center rounded-xl bg-[#FFFFFF] p-2 ${className}`}
      >
        <QRCodeSVG
          value={value}
          size={size}
          level="H"
          marginSize={2}
          bgColor="#FFFFFF"
          fgColor="#1B2316"
          title="رمز QR لبوابة مصحف التجويد EasyQuran"
          aria-label="رمز الاستجابة السريعة لبوابة مصحف التجويد EasyQuran"
          style={{width: '100%', height: 'auto', maxWidth: `${size}px`, display: 'block'}}
        />
      </div>

      {showDownloadActions && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#2D3627] cursor-pointer transition-colors hover:border-[#C5A059] hover:text-[#7A5B1E]"
          >
            <Download className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
            <span>تحميل SVG للطباعة</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#3D4836]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#2D3627] cursor-pointer transition-colors hover:border-[#C5A059] hover:text-[#7A5B1E]"
          >
            <Download className="h-3.5 w-3.5 text-[#8A6826]" aria-hidden="true" />
            <span>تحميل PNG عالي الدقة</span>
          </button>
        </div>
      )}
    </div>
  );
}
