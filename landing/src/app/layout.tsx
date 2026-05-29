import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import ScrollProgress from '@/components/layout/scroll-progress';
import SmoothScrollProvider from '@/components/layout/smooth-scroll-provider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Qorobi — The QR Menu Built for Modern Restaurants',
  description:
    'Multilingual QR menus, real-time ordering, and kitchen management — no app required. Built for restaurants in Southeast Asia.',
  openGraph: {
    title: 'Qorobi — The QR Menu Built for Modern Restaurants',
    description:
      'Multilingual QR menus, real-time ordering, and kitchen management. No app required.',
    url: 'https://qorobi.vercel.app',
    siteName: 'Qorobi',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Qorobi — The QR Menu Built for Modern Restaurants',
    description:
      'Multilingual QR menus, real-time ordering, and kitchen management. No app required.',
  },
  robots: { index: true, follow: true },
  metadataBase: new URL('https://qorobi.vercel.app'),
  keywords: [
    'QR menu',
    'digital menu',
    'restaurant QR code',
    'multilingual menu',
    'Southeast Asia restaurant',
    'online ordering',
    'contactless menu',
  ],
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SmoothScrollProvider>
          <ScrollProgress />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
