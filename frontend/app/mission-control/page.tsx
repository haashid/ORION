'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Globe } from 'lucide-react';
import GlobalTopHeader from '../components/GlobalTopHeader';
import { InvestigationProvider } from '../components/InvestigationContext';
import Skeleton from '../components/Skeleton';

const AssetMap = dynamic(() => import('../components/AssetMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
      <Skeleton height="100%" />
    </div>
  ),
});

export default function MissionControlPage() {
  const router = useRouter();
  const [token, setToken] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('orion_token') || '';
    if (!t) { router.replace('/login'); return; }
    setToken(t);
  }, []);

  return (
    <InvestigationProvider>
      <div style={{ minHeight: '100vh', background: 'var(--orion-midnight)', color: 'var(--orion-text-primary)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--orion-font-sans)' }}>
        <GlobalTopHeader agentName="Mission Control" />

        <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Globe size={20} strokeWidth={1.5} style={{ color: 'var(--orion-indigo)' }} />
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, fontFamily: 'var(--orion-font-display)', color: 'var(--orion-text-primary)' }}>Mission Control</h1>
              <p style={{ fontSize: 12, color: 'var(--orion-text-muted)', margin: 0 }}>Global asset tracking · CesiumJS 3D globe · Real well positions</p>
            </div>
          </div>

          <div style={{ flex: 1, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', boxShadow: 'var(--glass-shadow)', minHeight: 500 }}>
            {token ? <AssetMap token={token} /> : (
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Skeleton height={20} width="30%" />
                <Skeleton height={400} />
              </div>
            )}
          </div>
        </div>
      </div>
    </InvestigationProvider>
  );
}
