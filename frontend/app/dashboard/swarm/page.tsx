'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SwarmDebate from '../../components/SwarmDebate';

export default function SwarmPage() {
  const router = useRouter();
  const [token, setToken] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('orion_token') ?? '';
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
  }, [router]);

  if (!token) return null;

  return (
    <div style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--orion-text-primary)' }}>Risk Swarm</h2>
        <p style={{ fontSize: 13, color: 'var(--orion-text-muted)', marginTop: 4 }}>
          Run multi-agent "What-If" scenarios with Reservoir, Drilling, and HSE agents.
        </p>
      </div>
      
      <div style={{ flex: 1, minHeight: 0 }}>
        <SwarmDebate token={token} />
      </div>
    </div>
  );
}
