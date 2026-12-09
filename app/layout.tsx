import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Anton, Mukta, Tiro_Devanagari_Hindi } from 'next/font/google';
import './tokens.css';
import './globals.css';

const anton = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-anton',
  display: 'swap',
});

const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600'],
  variable: '--font-mukta',
  display: 'swap',
});

const tiro = Tiro_Devanagari_Hindi({
  subsets: ['latin', 'devanagari'],
  weight: '400',
  style: 'italic',
  variable: '--font-tiro',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Matka & Mathani — slow dairy, set in clay and churned by hand',
  description:
    'Curd set overnight in an earthen pot, churned by hand into butter and ghee. Scroll through one morning on the farm.',
};

export const viewport: Viewport = {
  themeColor: '#fbfaf4',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="day" className={`${anton.variable} ${mukta.variable} ${tiro.variable}`}>
      <body>{children}</body>
    </html>
  );
}
