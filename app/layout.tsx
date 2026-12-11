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

const FULL_HEIGHT = `(function(){function f(){var sa=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;var d=document.documentElement;if(sa&&screen.height>innerHeight&&innerWidth<600){d.style.setProperty('--app-h',screen.height+'px')}else{d.style.removeProperty('--app-h')}}f();addEventListener('resize',f);addEventListener('orientationchange',function(){setTimeout(f,300)})})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body>
        {/* iOS-Fehler bei Home-Bildschirm-Apps: Die Fensterhöhe ist um die Statusleiste zu kurz,
            unten bleibt ein Streifen frei. Dann die volle Bildschirmhöhe verwenden. */}
        <script dangerouslySetInnerHTML={{ __html: FULL_HEIGHT }} />
        <div className="app">
          <main className="scr" id="main">{children}</main>
          <TabBar />
        </div>
        <SwRegister />
      </body>
    </html>
  );
}
