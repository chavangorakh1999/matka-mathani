import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { preload } from 'react-dom';
import './tokens.css';
import './globals.css';

// Self-hosted (files from @fontsource, OFL licensed) so the page makes no third-party font requests.
const anton = localFont({
  src: [{ path: './fonts/anton-latin-400-normal.woff2', weight: '400', style: 'normal' }],
  variable: '--font-anton',
  display: 'swap',
});

const mukta = localFont({
  src: [
    { path: './fonts/mukta-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/mukta-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/mukta-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/mukta-devanagari-400-normal.woff2', weight: '400', style: 'normal' },
  ],
  variable: '--font-mukta',
  display: 'swap',
});

const tiro = localFont({
  src: [
    { path: './fonts/tiro-devanagari-hindi-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/tiro-devanagari-hindi-devanagari-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-tiro',
  display: 'swap',
});

const title = 'Matka & Mathani — slow dairy, set in clay and churned by hand';
const description =
  'Curd set overnight in an earthen pot, churned by hand into butter and ghee. Scroll through one morning on the farm.';

// Share previews: app/opengraph-image.jpg and app/twitter-image.jpg (1200x630) and the icons in app/
// are picked up by Next. Set NEXT_PUBLIC_SITE_URL to the deployed address so their links are absolute.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title,
  description,
  openGraph: { title, description, type: 'website', siteName: 'Matka & Mathani', locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title, description },
};

export const viewport: Viewport = {
  themeColor: '#fbfaf4',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  // The loading screen's 3D pot and lid: fetched with the page, so the pot appears straight away.
  preload('/models/clay-handi.glb', { as: 'fetch', crossOrigin: 'anonymous' });
  preload('/models/clay-handi-lid.glb', { as: 'fetch', crossOrigin: 'anonymous' });
  return (
    <html lang="en" data-theme="day" className={`${anton.variable} ${mukta.variable} ${tiro.variable}`}>
      <body>{children}</body>
    </html>
  );
}
