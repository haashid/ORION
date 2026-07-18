'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import VaultBrowser from '../components/VaultBrowser';

function VaultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
    setUsername(localStorage.getItem('orion_username') || '');
  }, [router]);

  if (!token) return null;

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={() => router.push('/dashboard')}>← Back to Dashboard</button>
        <div style={styles.title}>Enterprise Knowledge Vault</div>
      </div>
      
      <div style={styles.content}>
        <div style={styles.vaultWrapper}>
           <VaultBrowser token={token} username={username} initialSearchQuery={q} />
        </div>
      </div>
    </div>
  );
}

export default function VaultPage() {
  return (
    <Suspense fallback={null}>
      <VaultContent />
    </Suspense>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--orion-midnight)' },
  header: { padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--orion-border)' },
  backBtn: { background: 'transparent', border: 'none', color: 'var(--orion-text-muted)', fontSize: '13px', cursor: 'pointer' },
  title: { fontSize: '14px', fontWeight: 700, color: 'var(--orion-text-primary)' },
  content: { flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', overflowY: 'auto' },
  vaultWrapper: { flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '1200px', margin: '0 auto', width: '100%' }
};
