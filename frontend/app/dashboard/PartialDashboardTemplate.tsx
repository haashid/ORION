'use client';

/**
 * Shared template factory for the 5 partial-wiring dashboards.
 * Used by: exploration, drilling, maintenance, hse, executive.
 *
 * What "partial" means:
 *   - /ask (ChatBox) — FULLY LIVE: all 7 roles hit the same POST /ask endpoint
 *   - VaultBrowser — FULLY LIVE: scoped to this role's accessible_data
 *   - Investigation Mode — COMING ONLINE (backend wired for Reservoir/Production; SSE streaming requires role-specific agent expansion)
 *   - Voice Copilot — COMING ONLINE (backend endpoint is live but role-specific language models need tuning)
 *   - Mission Control map — COMING ONLINE (all wells have coordinates now; map wiring per-role pending)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import ChatBox from '../components/ChatBox';
import VaultBrowser from '../components/VaultBrowser';
import SwarmDebate from '../components/SwarmDebate';
import ComingOnlineBadge from '../components/ComingOnlineBadge';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';

export interface PartialDashboardConfig {
  agentName: string;
  roleAccent: string;
  accessibleData: string[];
  availableTools: string[];
  defaultWellId?: string;
  partialReason?: string;
  // What to show in the "coming online" preview panel
  previewLabel?: string;
}

interface PartialDashboardTemplateProps {
  config: PartialDashboardConfig;
}

export function PartialDashboardTemplate({ config }: PartialDashboardTemplateProps) {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [role, setRole] = useState('');
  const [username, setUsername] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [modelOverride, setModelOverride] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'vault' | 'swarm'>('chat');
  const { lang } = useOrionStore();
  const t = useTranslation(lang);

  useEffect(() => {
    const t = localStorage.getItem('orion_token') ?? '';
    const r = localStorage.getItem('orion_role') ?? '';
    const u = localStorage.getItem('orion_username') ?? '';
    const a = localStorage.getItem('orion_is_admin') === 'true';
    if (!t) { router.replace('/login'); return; }
    setToken(t); setRole(r); setUsername(u); setIsAdmin(a);
  }, [router]);

  const handleLogout = useCallback(() => {
    ['orion_token','orion_role','orion_is_admin','orion_username'].forEach(k => localStorage.removeItem(k));
    router.push('/login');
  }, [router]);

  if (!token) return null;

  return (
    <div style={styles.root}>
      <div style={styles.main}>
        {/* Top bar */}
        <header style={{ ...styles.topBar, borderBottom: `1px solid ${config.roleAccent}22` }}>
          <div style={styles.topLeft}>
            <span style={styles.agentName}>{config.agentName}</span>
            <span style={{ ...styles.partialTag }}>
              {t('dashboard.partial.tag')}
            </span>
          </div>

          {/* Tab switcher */}
          <div style={styles.tabRow}>
            {[
              { key: 'chat', label: t('dashboard.partial.tab_chat'), live: true },
              { key: 'vault', label: t('dashboard.partial.tab_vault'), live: true },
              { key: 'swarm', label: 'Risk Swarm', live: true },
            ].map((tab) => (
              <button
                key={tab.key}
                id={`tab-${tab.key}-btn`}
                style={{
                  ...styles.tabBtn,
                  background: activeTab === tab.key ? `${config.roleAccent}20` : 'transparent',
                  color: activeTab === tab.key ? config.roleAccent : 'var(--orion-text-muted)',
                  borderColor: activeTab === tab.key ? `${config.roleAccent}44` : 'transparent',
                }}
                onClick={() => setActiveTab(tab.key as 'chat' | 'vault' | 'swarm')}
              >
                {tab.label}
                {!tab.live && <span style={styles.comingBadge}>{t('dashboard.partial.soon')}</span>}
              </button>
            ))}
          </div>
        </header>

        {/* Content */}
        <div style={styles.content}>

          {/* ── Chat tab (fully live) ─────────────────────────────── */}
          {activeTab === 'chat' && (
            <div style={styles.chatContainer}>
              <div style={styles.chatLiveNotice}>
                <span style={styles.liveGreen}>{t('dashboard.partial.live')}</span>
                <span style={styles.liveDesc}>
                  {t('dashboard.partial.chat_notice')}
                </span>
              </div>
              <div style={styles.chatBox}>
                <ChatBox
                  token={token}
                  wellId={config.defaultWellId}
                  modelOverride={modelOverride}
                  agentName={config.agentName}
                />
              </div>
            </div>
          )}

          {/* ── Vault tab (fully live) ────────────────────────────── */}
          {activeTab === 'vault' && (
            <div style={styles.vaultContainer}>
              <VaultBrowser token={token} username={username} />
            </div>
          )}

          {/* ── Risk Swarm (New Multimodal Feature) ─────────────── */}
          {activeTab === 'swarm' && (
            <div style={{ flex: 1, padding: 20, minHeight: 0, overflow: 'hidden' }}>
              <SwarmDebate token={token} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { display: 'flex', minHeight: '100%', background: 'transparent' },
  main: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, gap: 16 },
  topBar: {
    padding: '16px 20px',
    borderRadius: '16px',
    border: '1px solid var(--orion-border)',
    background: 'var(--orion-bg-panel)',
    backdropFilter: 'var(--glass-blur)',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    flexShrink: 0,
    zIndex: 40,
    boxShadow: 'var(--orion-shadow-sm)',
  },
  topLeft: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  agentName: { fontSize: 13, fontWeight: 700, color: 'var(--orion-text-primary)' },
  partialTag: {
    fontSize: 10,
    fontWeight: 700,
    color: 'var(--orion-amber)',
    background: 'rgba(245,158,11,0.1)',
    border: '1px solid rgba(245,158,11,0.25)',
    borderRadius: 4,
    padding: '2px 8px',
    letterSpacing: '0.04em',
  },
  tabRow: { display: 'flex', gap: 4, flexWrap: 'wrap' },
  tabBtn: {
    padding: '6px 14px',
    borderRadius: 6,
    border: '1px solid transparent',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  comingBadge: {
    fontSize: 8,
    fontWeight: 800,
    color: 'var(--orion-amber)',
    background: 'rgba(245,158,11,0.15)',
    borderRadius: 3,
    padding: '1px 4px',
    letterSpacing: '0.04em',
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    overflow: 'hidden',
  },

  // Chat
  chatContainer: { flex: 1, display: 'flex', flexDirection: 'column', gap: 0, minHeight: 0 },
  chatLiveNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 20px',
    background: 'rgba(34,197,94,0.06)',
    borderBottom: '1px solid rgba(34,197,94,0.2)',
    flexShrink: 0,
  },
  liveGreen: { fontSize: 9, fontWeight: 800, color: 'var(--orion-green)', letterSpacing: '0.05em', whiteSpace: 'nowrap', flexShrink: 0 },
  liveDesc: { fontSize: 11, color: 'var(--orion-text-muted)', lineHeight: 1.5 },
  chatBox: { flex: 1, minHeight: 0 },

  // Vault
  vaultContainer: { flex: 1, padding: '16px 20px', minHeight: 0, display: 'flex', flexDirection: 'column' },

  // Preview
  previewContainer: { flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto' },
  previewMockup: { display: 'flex', flexDirection: 'column', gap: 6, padding: '10px' },
  previewMockStep: { fontSize: 12, color: 'var(--orion-text-secondary)', fontFamily: "'Space Mono', monospace" },
  liveCapabilities: {
    background: 'var(--orion-bg-header)',
    border: '1px solid var(--orion-border)',
    borderRadius: 10,
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  liveCapTitle: { fontSize: 11, fontWeight: 700, color: 'var(--orion-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' },
  liveCapGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 },
  liveCap: {
    display: 'flex',
    gap: 10,
    background: 'rgba(34,197,94,0.06)',
    border: '1px solid rgba(34,197,94,0.15)',
    borderRadius: 8,
    padding: '10px 12px',
  },
  liveCapIcon: { fontSize: 18, flexShrink: 0 },
  liveCapLabel: { fontSize: 12, fontWeight: 700, color: 'var(--orion-text-primary)', marginBottom: 2 },
  liveCapDesc: { fontSize: 11, color: 'var(--orion-text-muted)', lineHeight: 1.4 },
};
