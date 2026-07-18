import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from './components/ToastContext';
import { VaultProvider } from '../lib/VaultContext';

export const metadata: Metadata = {
  title: 'ORION — Engineering Decision Intelligence Platform',
  description:
    'Operational Reasoning Intelligence for Oil & Gas Networks. ' +
    'Physics-validated, RBAC-scoped engineering AI for upstream operations.',
  keywords: 'engineering intelligence, oil gas, reservoir, physics validation, ORION',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="var(--orion-slate)" />
        <link rel="icon" href="/icon.png" sizes="any" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=IBM+Plex+Mono:wght@400;500;600&family=Tajawal:wght@400;500;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/cesium/Widgets/widgets.css" />
        {/* Anti-FOUC: set data-theme and dir before first paint */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function(){
            try {
              var t = localStorage.getItem('orion_theme') || 'dark';
              document.documentElement.setAttribute('data-theme', t);
              
              var l = localStorage.getItem('orion_lang') || 'en';
              document.documentElement.lang = l;
              document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
            } catch(e) {
              document.documentElement.setAttribute('data-theme', 'dark');
              document.documentElement.dir = 'ltr';
            }
            // Set Cesium base URL before it loads
            window.CESIUM_BASE_URL = '/cesium';
          })();
        `}} />
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/cesium/Cesium.js"></script>
      </head>
      <body>
        <ToastProvider>
          <VaultProvider>
            {children}
          </VaultProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

