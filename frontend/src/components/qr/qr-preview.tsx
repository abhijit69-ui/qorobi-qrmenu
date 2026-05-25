'use client';

import { QRCodeSVG } from 'qrcode.react';

interface QrPreviewProps {
  url: string;
  color: string;
  logoUrl?: string | null;
  size?: number;
}

export function QrPreview({ url, color, logoUrl, size = 220 }: QrPreviewProps) {
  return (
    <div className='flex items-center justify-center p-6 bg-white rounded-xl'>
      <QRCodeSVG
        value={url}
        size={size}
        level='H'
        fgColor={color}
        bgColor='#ffffff'
        imageSettings={
          logoUrl
            ? {
                src: logoUrl,
                height: size * 0.2,
                width: size * 0.2,
                excavate: true,
              }
            : undefined
        }
      />
    </div>
  );
}
