import type { Metadata, Viewport } from 'next';
import './globals.css';
import TabBar from '@/components/TabBar';
import SwRegister from '@/components/SwRegister';

export const metadata: Metadata = {
  title: 'Streaminggott',
  description: 'Neue Folgen, Listen und Tipps für deinen Fernsehabend',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Streaminggott', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#000000' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <div className="app">
          <main className="scr" id="main">{children}</main>
          <TabBar />
        </div>
        <SwRegister />
      </body>
    </html>
  );
}
