import Image from 'next/image';
import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Qorobi — The QR Menu Built for Modern Restaurants';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OGImage() {
  const heroImageUrl =
    'https://qorobi-landing.vercel.app/assets/qorobi-hero.png';
  const logoUrl = 'https://qorobi-landing.vercel.app/snail.png';

  return new ImageResponse(
    <div
      style={{
        width: 1200,
        height: 630,
        display: 'flex',
        background: '#FAF7F2',
        fontFamily: 'sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Left panel */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '64px 56px',
        }}
      >
        {/* Logo + wordmark */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginBottom: 40,
          }}
        >
          <Image
            alt='qorobi-logo'
            src={logoUrl}
            width={52}
            height={52}
            style={{ borderRadius: 12 }}
          />
          <span
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: '#1F2937',
              letterSpacing: '-0.5px',
            }}
          >
            Qorobi
          </span>
        </div>

        {/* Headline */}
        <div
          style={{
            fontSize: 48,
            fontWeight: 800,
            color: '#1F2937',
            lineHeight: 1.15,
            letterSpacing: '-1px',
            marginBottom: 20,
          }}
        >
          The QR menu your <span style={{ color: '#D97706' }}>customers</span>{' '}
          actually use
        </div>

        {/* Subtext */}
        <div
          style={{
            fontSize: 20,
            color: '#6B7280',
            lineHeight: 1.5,
            marginBottom: 36,
          }}
        >
          Multilingual menus · Real-time ordering · Analytics
        </div>

        {/* Pill badges */}
        <div style={{ display: 'flex', gap: 10 }}>
          {['🇹🇭 Thailand', '🇮🇩 Indonesia', '🇲🇾 Malaysia', '🇦🇪 UAE'].map(
            (flag) => (
              <div
                key={flag}
                style={{
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  borderRadius: 999,
                  padding: '6px 14px',
                  fontSize: 13,
                  color: '#92400E',
                  fontWeight: 500,
                }}
              >
                {flag}
              </div>
            ),
          )}
        </div>
      </div>

      {/* Right panel — hero image */}
      <div
        style={{
          width: 480,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F5EFE6',
          overflow: 'hidden',
        }}
      >
        <Image
          alt='hero-image'
          src={heroImageUrl}
          style={{
            width: 420,
            height: 560,
            objectFit: 'contain',
            objectPosition: 'center',
          }}
        />
      </div>
    </div>,
    { ...size },
  );
}
