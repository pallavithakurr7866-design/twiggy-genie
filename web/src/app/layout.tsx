import type { Metadata, Viewport } from 'next';
import { Anek_Devanagari, Bricolage_Grotesque, Host_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-bricolage',
});

const hostGrotesk = Host_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-host',
});

const anekDevanagari = Anek_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-devanagari',
});

export const metadata: Metadata = {
  title: 'Twiggy Genie — Say what you crave',
  description:
    'Order food by talking in English, Hinglish, or हिंदी across six Indian cities, with your diet, allergies, and rupee budget kept on every dish.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f2a71b',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${hostGrotesk.variable} ${anekDevanagari.variable}`}
    >
      <body className="font-sans antialiased selection:bg-ink selection:text-haldi">
        {children}
      </body>
    </html>
  );
}
