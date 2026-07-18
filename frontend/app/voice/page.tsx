'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../lib/auth';
import DashboardNav from '../components/DashboardNav';
import VoiceButton from '../components/VoiceButton';

function VoiceCopilotContent() {
  const { auth, logout } = useAuth();
  const searchParams = useSearchParams();
  const wellId = searchParams.get('well') || undefined;

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: 'var(--orion-bg)', overflow: 'hidden' }}>
      <DashboardNav isAdmin={auth.isAdmin || false} onLogout={logout} />

      <main style={{ flex: 1, padding: '48px', overflowY: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="orion-hero-bg">
        <div style={{
          background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          border: '1px solid var(--glass-border)',
          borderRadius: 24, padding: '48px',
          width: '100%', maxWidth: 700,
          boxShadow: 'var(--glass-shadow)',
          display: 'flex', flexDirection: 'column', gap: 24
        }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--orion-text-primary)', margin: '0 0 8px 0' }}>Voice Copilot</h1>
            <p style={{ color: 'var(--orion-text-secondary)', fontSize: 14, margin: 0 }}>
              Speak your engineering queries directly.
              {wellId ? ` Active Context: Well ${wellId}` : ' Global Context'}
            </p>
          </div>

          <div style={{ background: 'var(--orion-bg)', borderRadius: 16, padding: '24px', border: '1px solid var(--orion-border)' }}>
             <VoiceButton token={auth.token || ''} wellId={wellId} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function VoiceCopilotPage() {
  const { auth, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--orion-bg)', color: 'var(--orion-text-secondary)' }}>Loading...</div>;
  }

  if (!auth.isAuthenticated) {
    if (typeof window !== 'undefined') router.replace('/login');
    return null;
  }

  return (
    <Suspense fallback={<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--orion-bg)', color: 'var(--orion-text-secondary)' }}>Loading Voice...</div>}>
      <VoiceCopilotContent />
    </Suspense>
  );
}
