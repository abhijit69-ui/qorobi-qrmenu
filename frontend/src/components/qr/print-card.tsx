'use client';

import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';

interface PrintCardProps {
  url: string;
  businessName: string;
  branchName: string;
  logoUrl?: string | null;
  themeColor: string;
}

const SIZE_PRESETS = [
  { label: 'Table Card', id: 'table', width: 340, height: 200 },
  { label: 'A5 Stand', id: 'a5', width: 360, height: 510 },
  { label: 'A4 Poster', id: 'a4', width: 480, height: 680 },
] as const;

// Feature taglines — pick one or rotate
const TAGLINES = [
  'Real-time menu updates. No app needed.',
  'Always up-to-date. Available in 6 languages.',
  'Instant menu access. No download required.',
  'Multilingual menu. Scan in your language.',
];

export function PrintCard({
  url,
  businessName,
  branchName,
  logoUrl,
  themeColor,
}: PrintCardProps) {
  const qrRef = useRef<HTMLDivElement>(null);
  const [activeSize, setActiveSize] = useState<(typeof SIZE_PRESETS)[number]>(
    SIZE_PRESETS[0],
  );
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [exporting, setExporting] = useState(false);

  const tagline = TAGLINES[taglineIndex];

  async function handleExport() {
    setExporting(true);
    try {
      const scale = 3;
      const W = activeSize.width * scale;
      const H = activeSize.height * scale;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;

      // ── Extract QR SVG as image ──
      const svg = qrRef.current?.querySelector('svg');
      let qrImg: HTMLImageElement | null = null;
      if (svg) {
        const svgData = new XMLSerializer().serializeToString(svg);
        qrImg = new window.Image();
        await new Promise<void>((resolve) => {
          qrImg!.onload = () => resolve();
          qrImg!.src =
            'data:image/svg+xml;base64,' +
            btoa(unescape(encodeURIComponent(svgData)));
        });
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      if (activeSize.id === 'table') {
        // ════════════════════════════════
        // TABLE CARD — horizontal layout
        // ════════════════════════════════
        const bandW = Math.round(W * 0.45);

        // Left colored band
        ctx.fillStyle = themeColor;
        ctx.fillRect(0, 0, bandW, H);

        // Business name
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${16 * scale}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          clamp(ctx, businessName, bandW - 24 * scale),
          bandW / 2,
          H * 0.28,
        );

        // Branch name
        ctx.font = `${10 * scale}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText(
          clamp(ctx, branchName, bandW - 24 * scale),
          bandW / 2,
          H * 0.42,
        );

        // Divider
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = scale;
        ctx.beginPath();
        ctx.moveTo(bandW * 0.2, H * 0.52);
        ctx.lineTo(bandW * 0.8, H * 0.52);
        ctx.stroke();

        // Tagline
        ctx.font = `bold ${8 * scale}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillText('SCAN TO VIEW MENU', bandW / 2, H * 0.63);

        ctx.font = `${7 * scale}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillText('Real-time • Multilingual • No app', bandW / 2, H * 0.75);

        // Powered by
        ctx.font = `${6.5 * scale}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillText('Powered by Qorobi', bandW / 2, H * 0.88);

        // QR on right — with quiet zone padding
        if (qrImg) {
          const padding = 12 * scale;
          const rightW = W - bandW;
          const maxQr = Math.min(rightW, H) - padding * 2;
          const qrSize = maxQr * 0.82;
          const qrX = bandW + (rightW - qrSize) / 2;
          const qrY = (H - qrSize) / 2;

          // White quiet zone
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(
            qrX - padding * 0.5,
            qrY - padding * 0.5,
            qrSize + padding,
            qrSize + padding,
          );
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
        }
      } else {
        // ════════════════════════════════
        // A5 / A4 — vertical layout
        // ════════════════════════════════
        const headerH = Math.round(H * 0.14);
        const footerH = Math.round(H * 0.18);
        const qrAreaH = H - headerH - footerH;

        // ── Header band ──
        ctx.fillStyle = themeColor;
        ctx.fillRect(0, 0, W, headerH);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${16 * scale}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          clamp(ctx, businessName, W - 32 * scale),
          W / 2,
          headerH * 0.38,
        );

        ctx.font = `${10 * scale}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText(
          clamp(ctx, branchName, W - 32 * scale),
          W / 2,
          headerH * 0.68,
        );

        // ── QR code — centered in its zone with quiet zone ──
        if (qrImg) {
          const padding = 14 * scale;
          const qrSize = Math.min(W, qrAreaH) - padding * 2;
          const qrX = (W - qrSize) / 2;
          const qrY = headerH + (qrAreaH - qrSize) / 2;

          // White quiet zone background
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(
            qrX - padding * 0.4,
            qrY - padding * 0.4,
            qrSize + padding * 0.8,
            qrSize + padding * 0.8,
          );
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

          // ── Footer — properly spaced ──
          const footerTop = headerH + qrAreaH;
          const footerCenter = footerTop + footerH / 2;

          // Thin accent line
          ctx.strokeStyle = themeColor;
          ctx.globalAlpha = 0.15;
          ctx.lineWidth = scale;
          ctx.beginPath();
          ctx.moveTo(W * 0.2, footerTop + 10 * scale);
          ctx.lineTo(W * 0.8, footerTop + 10 * scale);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Main CTA
          ctx.fillStyle = '#1f2937';
          ctx.font = `bold ${13 * scale}px system-ui, sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.fillText(
            'SCAN TO VIEW OUR MENU',
            W / 2,
            footerCenter - 18 * scale,
          );

          // Tagline
          ctx.font = `${9 * scale}px system-ui, sans-serif`;
          ctx.fillStyle = '#6b7280';
          ctx.fillText(tagline, W / 2, footerCenter + 4 * scale);

          // Feature pills text
          ctx.font = `${7.5 * scale}px system-ui, sans-serif`;
          ctx.fillStyle = themeColor;
          ctx.globalAlpha = 0.8;
          ctx.fillText(
            '✦ Real-time updates   ✦ 6 languages   ✦ No app needed',
            W / 2,
            footerCenter + 22 * scale,
          );
          ctx.globalAlpha = 1;

          // Powered by
          ctx.font = `${7 * scale}px system-ui, sans-serif`;
          ctx.fillStyle = '#d1d5db';
          ctx.fillText('Powered by Qorobi', W / 2, footerCenter + 38 * scale);
        }
      }

      const link = document.createElement('a');
      link.download = `qr-card-${businessName.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setExporting(false);
    }
  }

  // Clamp text to fit within maxWidth on canvas
  function clamp(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
  ): string {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth)
      t = t.slice(0, -1);
    return t + '…';
  }

  const qrSize = Math.min(activeSize.width * 0.6, activeSize.height * 0.5);

  return (
    <div className='space-y-4'>
      {/* Size presets */}
      <div className='flex gap-2'>
        {SIZE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => setActiveSize(preset)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeSize.id === preset.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Tagline picker */}
      <div className='flex gap-1.5 flex-wrap'>
        {TAGLINES.map((t, i) => (
          <button
            key={i}
            onClick={() => setTaglineIndex(i)}
            className={`px-2.5 py-1 rounded-md text-[10px] transition-colors border ${
              taglineIndex === i
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Card preview */}
      <div className='flex justify-center overflow-auto rounded-xl border bg-muted/30 p-6'>
        <div
          style={{
            width: activeSize.width,
            height: activeSize.height,
            backgroundColor: '#ffffff',
          }}
          className='relative flex overflow-hidden shadow-lg rounded-sm'
        >
          {activeSize.id === 'table' ? (
            <>
              {/* Left: colored band */}
              <div
                className='flex flex-col items-center justify-center px-4 gap-1'
                style={{
                  backgroundColor: themeColor,
                  width: '45%',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 14,
                    textAlign: 'center',
                  }}
                >
                  {businessName}
                </span>
                <span
                  style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 9,
                    textAlign: 'center',
                  }}
                >
                  {branchName}
                </span>
                <div
                  style={{
                    width: '60%',
                    height: 1,
                    background: 'rgba(255,255,255,0.2)',
                    margin: '6px 0',
                  }}
                />
                <span
                  style={{
                    color: 'rgba(255,255,255,0.9)',
                    fontSize: 7.5,
                    fontWeight: 700,
                    letterSpacing: 0.3,
                  }}
                >
                  SCAN TO VIEW MENU
                </span>
                <span
                  style={{
                    color: 'rgba(255,255,255,0.55)',
                    fontSize: 6.5,
                    textAlign: 'center',
                  }}
                >
                  Real-time · Multilingual · No app
                </span>
                <span
                  style={{
                    color: 'rgba(255,255,255,0.3)',
                    fontSize: 6,
                    marginTop: 4,
                  }}
                >
                  Powered by Qorobi
                </span>
              </div>
              {/* Right: QR with padding */}
              <div
                ref={qrRef}
                className='flex-1 flex items-center justify-center p-3'
              >
                <QRCodeSVG
                  value={url}
                  size={activeSize.height * 0.72}
                  level='H'
                  fgColor={themeColor}
                  bgColor='#ffffff'
                  imageSettings={
                    logoUrl
                      ? {
                          src: logoUrl,
                          height: activeSize.height * 0.12,
                          width: activeSize.height * 0.12,
                          excavate: true,
                        }
                      : undefined
                  }
                />
              </div>
            </>
          ) : (
            <div className='flex flex-col items-center w-full'>
              {/* Header band */}
              <div
                className='w-full flex flex-col items-center justify-center py-3 shrink-0'
                style={{
                  backgroundColor: themeColor,
                  minHeight: activeSize.height * 0.13,
                }}
              >
                <span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>
                  {businessName}
                </span>
                <span
                  style={{
                    color: 'rgba(255,255,255,0.7)',
                    fontSize: 9,
                    marginTop: 2,
                  }}
                >
                  {branchName}
                </span>
              </div>

              {/* QR — centered in remaining space above footer */}
              <div
                ref={qrRef}
                className='flex items-center justify-center flex-1 p-4'
              >
                <QRCodeSVG
                  value={url}
                  size={qrSize}
                  level='H'
                  fgColor={themeColor}
                  bgColor='#ffffff'
                  imageSettings={
                    logoUrl
                      ? {
                          src: logoUrl,
                          height: qrSize * 0.18,
                          width: qrSize * 0.18,
                          excavate: true,
                        }
                      : undefined
                  }
                />
              </div>

              {/* Footer */}
              <div
                className='w-full flex flex-col items-center justify-center shrink-0 pb-3 gap-1'
                style={{
                  minHeight: activeSize.height * 0.18,
                  borderTop: `1px solid rgba(0,0,0,0.06)`,
                }}
              >
                <p
                  style={{
                    color: '#1f2937',
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Scan to view our menu
                </p>
                <p style={{ color: '#6b7280', fontSize: 8 }}>{tagline}</p>
                <p style={{ color: themeColor, fontSize: 7, opacity: 0.75 }}>
                  ✦ Real-time updates &nbsp;·&nbsp; 6 languages &nbsp;·&nbsp; No
                  app needed
                </p>
                <p style={{ color: '#d1d5db', fontSize: 6.5, marginTop: 2 }}>
                  Powered by Qorobi
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export button */}
      <Button onClick={handleExport} disabled={exporting} className='w-full'>
        {exporting ? (
          <Loader2 className='w-4 h-4 animate-spin mr-2' />
        ) : (
          <Download className='w-4 h-4 mr-2' />
        )}
        Download Print Card
      </Button>
    </div>
  );
}
