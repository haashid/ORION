'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FlaskConical, MessageSquare, Archive, Mic2, ChevronRight, TrendingUp, Database, Cpu, CheckCircle2 } from 'lucide-react';
import GlobalTopHeader from './GlobalTopHeader';
import ChatBox from './ChatBox';
import VaultBrowser from '../components/VaultBrowser';
import VoiceButton from './VoiceButton';
import Skeleton from './Skeleton';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';

interface Props {
  agentName: string;
  accentColor?: string;
  metrics?: { label: string; value: string; sub?: string; icon: React.ElementType }[];
  children?: React.ReactNode;
}

const DEFAULT_METRIC_ICONS = [MessageSquare, Database, Cpu, CheckCircle2];

export default function OtherDashboard({ agentName, accentColor = 'var(--orion-indigo)', metrics, children }: Props) {
  const router = useRouter();
  const { lang } = useOrionStore();
  const t = useTranslation(lang);
  const [activeTab, setActiveTab] = useState<'chat' | 'vault' | 'voice'>('chat');
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [wellId, setWellId] = useState('');
  const [wells, setWells] = useState<{ well_id: string }[]>([]);
  const [question, setQuestion] = useState('');
  const [loadingWells, setLoadingWells] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('orion_token') ?? '';
    const u = localStorage.getItem('orion_username') ?? '';
    const r = localStorage.getItem('orion_role') ?? '';
    if (!t) { router.replace('/login'); return; }
    setToken(t); setUsername(u); setRole(r);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    fetch(`${apiUrl}/api/v1/wells`, { headers: { Authorization: `Bearer ${t}` } })
      .then(res => res.json())
      .then(data => {
        if (data.wells?.length > 0) { setWells(data.wells); setWellId(data.wells[0].well_id); }
        setLoadingWells(false);
      }).catch(() => setLoadingWells(false));
  }, [router]);

  const handleStartInvestigation = useCallback(() => {
    if (!wellId || !question.trim()) return;
    router.push(`/investigate/new?well=${encodeURIComponent(wellId)}&q=${encodeURIComponent(question)}`);
  }, [wellId, question, router]);

  const defaultMetrics = [
    { label: 'AI Queries Today', value: '142', sub: '+12% vs yesterday', icon: MessageSquare },
    { label: 'Vault Documents', value: '1,847', sub: 'Across 12 departments', icon: Archive },
    { label: 'Active Wells', value: loadingWells ? '…' : String(wells.length), sub: 'With live telemetry', icon: Database },
    { label: 'Physics Checks', value: '98.2%', sub: 'Claims validated', icon: CheckCircle2 },
  ];

  const displayMetrics = metrics ?? defaultMetrics;

  if (!token) return null;

  const TABS = [
    { key: 'chat', label: t('dashboard.other.tab_ai'), Icon: MessageSquare },
    { key: 'vault', label: t('dashboard.other.tab_vault'), Icon: Archive },
    { key: 'voice', label: t('voice.title'), Icon: Mic2 },
  ] as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--orion-midnight)' }}>
      <GlobalTopHeader agentName={agentName} />

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px' }} className="orion-kpi-grid">
          {displayMetrics.map((m, i) => {
            const Icon = m.icon ?? DEFAULT_METRIC_ICONS[i % DEFAULT_METRIC_ICONS.length];
            return (
              <div key={m.label} className="orion-kpi-card" style={{ padding: '16px 18px', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--orion-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{m.label}</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: `${accentColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={15} strokeWidth={1.5} style={{ color: accentColor }} />
                  </div>
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--orion-text-primary)', lineHeight: 1 }}>{m.value}</div>
                {m.sub && <div style={{ fontSize: 11, color: 'var(--orion-text-muted)' }}>{m.sub}</div>}
              </div>
            );
          })}
        </div>

        {/* Investigation launcher */}
        <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderLeft: `3px solid ${accentColor}`, borderRadius: 12, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: 'var(--glass-shadow)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FlaskConical size={15} strokeWidth={1.5} style={{ color: accentColor }} />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--orion-text-primary)' }}>{t('dashboard.launch_inv')}</div>
                <div style={{ fontSize: '11px', color: 'var(--orion-text-muted)', marginTop: 1 }}>{t('dashboard.launch_desc')}</div>
              </div>
            </div>
            <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--orion-green)', background: 'rgba(34,197,94,0.12)', borderRadius: '5px', padding: '2px 9px', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{t('dashboard.partial.live')}</span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <select
              style={{ width: '160px', padding: '9px 12px', borderRadius: '8px', flexShrink: 0, background: 'var(--orion-bg-input)', border: `1px solid ${accentColor}40`, color: 'var(--orion-text-primary)', fontSize: '13px', outline: 'none' }}
              value={wellId}
              onChange={e => setWellId(e.target.value)}
            >
              {wells.length === 0 && <option value="">{t('dashboard.loading_wells')}</option>}
              {wells.map(w => <option key={w.well_id} value={w.well_id}>{w.well_id}</option>)}
            </select>
            <input
              type="text"
              style={{ flex: 1, padding: '9px 14px', borderRadius: '8px', background: 'var(--orion-bg-input)', border: '1px solid var(--orion-border)', color: 'var(--orion-text-primary)', fontSize: '13px', outline: 'none' }}
              placeholder={t('dashboard.ask_placeholder')}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleStartInvestigation(); }}
            />
            <button
              style={{ padding: '9px 20px', borderRadius: '8px', border: 'none', background: accentColor, color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s', opacity: (!wellId || !question.trim()) ? 0.5 : 1 }}
              onClick={handleStartInvestigation}
              disabled={!wellId || !question.trim()}
            >
              {t('dashboard.other.start')}
            </button>
          </div>
        </div>

        {children}

        {/* Main tabbed area */}
        <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', flex: 1, minHeight: '460px', overflow: 'hidden', boxShadow: 'var(--glass-shadow)' }}>
          {/* Tab bar */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: '1px solid var(--orion-border)', background: 'var(--orion-bg-input)', flexShrink: 0 }}>
            {TABS.map(tab => (
              <button
                key={tab.key}
                id={`tab-${tab.key}`}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '12px 16px', background: 'transparent', border: 'none', borderBottom: activeTab === tab.key ? `2px solid ${accentColor}` : '2px solid transparent', fontSize: '13px', cursor: 'pointer', transition: 'all 0.15s', color: activeTab === tab.key ? accentColor : 'var(--orion-text-muted)', fontWeight: activeTab === tab.key ? 700 : 500, marginBottom: -1 }}
                onClick={() => setActiveTab(tab.key)}
              >
                <tab.Icon size={13} strokeWidth={1.5} />
                {tab.label}
              </button>
            ))}
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--orion-text-muted)', background: 'var(--orion-bg-card)', borderRadius: '4px', padding: '3px 8px', textTransform: 'capitalize', letterSpacing: '0.04em' }}>
              {role.replace(/_/g, ' ')}
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            {activeTab === 'chat' && <ChatBox token={token} wellId={wellId} agentName={agentName} />}
            {activeTab === 'vault' && <VaultBrowser token={token} username={username} />}
            {activeTab === 'voice' && (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', padding: '20px', overflowY: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '8px', padding: '10px 14px' }}>
                  <span style={{ color: 'var(--orion-green)', fontWeight: 800, fontSize: 10 }}>{t('dashboard.partial.live')}</span>
                  <span style={{ fontSize: 12, color: 'var(--orion-text-muted)' }}>
                    {t('dashboard.other.voice_desc')}
                  </span>
                </div>
                <VoiceButton wellId={wellId} token={token} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
