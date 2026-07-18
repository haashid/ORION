'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Search, Bell, Settings } from 'lucide-react';

interface GlobalTopHeaderProps {
  agentName: string;
}

export default function GlobalTopHeader({ agentName }: GlobalTopHeaderProps) {
  const router = useRouter();

  return (
    <header style={{
      height: 56, padding: '0 24px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'var(--orion-bg-header)',
      backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--orion-border)',
      position: 'sticky', top: 0, zIndex: 100, flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500 }}>
          <span
            style={{ color: 'var(--orion-text-muted)', cursor: 'pointer', transition: 'color 0.15s' }}
            onClick={() => router.push('/')}
          >
            ORION
          </span>
          <span style={{ color: 'var(--orion-border)' }}>/</span>
          <span style={{ color: 'var(--orion-text-muted)' }}>Dashboard</span>
          <span style={{ color: 'var(--orion-border)' }}>/</span>
          <span style={{ color: 'var(--orion-text-primary)', fontWeight: 600 }}>{agentName}</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'var(--orion-bg-input)',
          backdropFilter: 'blur(8px)',
          border: '1px solid var(--orion-border)',
          borderRadius: 6, padding: '6px 12px', width: 240,
          transition: 'border-color 0.15s',
        }}
          className="orion-global-search"
        >
          <Search size={13} strokeWidth={1.5} style={{ color: 'var(--orion-text-muted)', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Global search..."
            style={{
              background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--orion-text-primary)', fontSize: 13, width: '100%', fontFamily: 'inherit',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') router.push(`/vault?q=${encodeURIComponent(e.currentTarget.value)}`);
            }}
          />
        </div>
        <button
          style={{ background: 'transparent', border: 'none', color: 'var(--orion-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6, borderRadius: 6, cursor: 'pointer', transition: 'all 0.15s' }}
          title="Notifications"
        >
          <Bell size={17} strokeWidth={1.5} />
        </button>
        <button
          style={{ background: 'transparent', border: 'none', color: 'var(--orion-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6, borderRadius: 6, cursor: 'pointer', transition: 'all 0.15s' }}
          title="Settings"
          onClick={() => router.push('/settings')}
        >
          <Settings size={17} strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}
