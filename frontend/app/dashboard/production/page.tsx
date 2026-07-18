'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { FlaskConical, Mic2, FileText, TrendingUp, Droplets, Activity, Clock3, ChevronRight } from 'lucide-react';
import GlobalTopHeader from '../../components/GlobalTopHeader';
import VerdictBadge from '../../components/VerdictBadge';
import Skeleton from '../../components/Skeleton';
import { InvestigationProvider } from '../../components/InvestigationContext';
import WellStatusGrid from '../../components/WellStatusGrid';

// Lazy-load heavy components so they don't block initial render
const AssetMap = dynamic(() => import('../../components/AssetMap'), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, borderRadius: 12, background: 'var(--orion-bg-card)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 20, height: 20, border: '2px solid var(--orion-indigo)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <span style={{ fontSize: 12, color: 'var(--orion-text-muted)' }}>Loading map…</span>
    </div>
  ),
});

const ProductionChart = dynamic(() => import('../../components/ProductionChart'), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, borderRadius: 12, background: 'var(--orion-bg-card)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton height={18} width="35%" />
      <Skeleton height={200} />
      <div style={{ display: 'flex', gap: 8 }}>
        <Skeleton height={12} width="20%" />
        <Skeleton height={12} width="20%" />
      </div>
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const ACCENT = '#D9A441';

interface Investigation {
  investigation_id: number;
  well_id: string;
  question: string;
  verdict?: string;
  model_used?: string;
  created_at: string;
}

const KPI_CONFIG = [
  { label: 'Oil Rate', value: null, unit: 'bbl/day', icon: TrendingUp, color: 'var(--orion-data-teal)', trend: '+2.4%' },
  { label: 'Water Cut', value: null, unit: '%', icon: Droplets, color: 'var(--orion-data-violet)', trend: '-0.8%' },
  { label: 'Uptime', value: null, unit: '%', icon: Activity, color: 'var(--orion-green)', trend: '+0.2%' },
  { label: 'Investigations', value: null, unit: 'this week', icon: Clock3, color: 'var(--orion-data-blue)', trend: '' },
];

export default function ProductionDashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [wells, setWells] = useState<{ well_id: string }[]>([]);
  const [selectedWell, setSelectedWell] = useState('');
  const [question, setQuestion] = useState('');
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loadingInvs, setLoadingInvs] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('orion_token') ?? '';
    if (!t) { router.replace('/login'); return; }
    setToken(t);

    fetch(`${API_BASE}/api/v1/wells`, { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.json())
      .then(d => {
        if (d.wells?.length > 0) { setWells(d.wells); setSelectedWell(d.wells[0].well_id); }
      }).catch(() => {});

    fetch(`${API_BASE}/api/v1/investigations?limit=5`, { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.json())
      .then(d => { setInvestigations(Array.isArray(d) ? d : []); setLoadingInvs(false); })
      .catch(() => setLoadingInvs(false));
  }, []);

  const handleStartInvestigation = () => {
    if (!selectedWell) return;
    router.push(`/investigate/new?well=${encodeURIComponent(selectedWell)}&q=${encodeURIComponent(question)}`);
  };

  if (!token) return null;

  return (
    <InvestigationProvider>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--orion-midnight)' }}>
        <GlobalTopHeader agentName="Production Optimization Agent" />

        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', flex: 1, overflowY: 'auto' }}>

          {/* Page title */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: 'var(--orion-text-primary)', fontFamily: 'var(--orion-font-display)' }}>
                Production Dashboard
              </h2>
              <p style={{ fontSize: 12, color: 'var(--orion-text-muted)', marginTop: 4 }}>
                Real-time production monitoring · Physics-validated engineering intelligence
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-input)', backdropFilter: 'blur(8px)', color: 'var(--orion-text-secondary)', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                onClick={() => router.push(`/voice?well=${encodeURIComponent(selectedWell)}`)}
              >
                <Mic2 size={14} strokeWidth={1.5} />
                Voice Copilot
              </button>
              {selectedWell && (
                <a
                  href={`${API_BASE}/api/v1/reports/well/${encodeURIComponent(selectedWell)}`}
                  target="_blank" rel="noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(6,182,212,0.3)', background: 'rgba(6,182,212,0.08)', color: ACCENT, fontSize: 13, fontWeight: 600, textDecoration: 'none', transition: 'all 0.2s' }}
                >
                  <FileText size={14} strokeWidth={1.5} />
                  Well Report
                </a>
              )}
            </div>
          </div>

          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }} className="orion-kpi-grid">
            {KPI_CONFIG.map((kpi) => (
              <div key={kpi.label} className="orion-kpi-card" style={{ padding: '16px 18px', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--orion-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{kpi.label}</span>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: `${kpi.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <kpi.icon size={15} strokeWidth={1.5} style={{ color: kpi.color }} />
                  </div>
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--orion-text-primary)', lineHeight: 1 }}>
                  {kpi.value ?? '—'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'var(--orion-text-muted)' }}>{kpi.unit}</span>
                  {kpi.trend && <span style={{ fontSize: 10, fontWeight: 700, color: kpi.trend.startsWith('+') ? 'var(--orion-green)' : 'var(--orion-red)', background: kpi.trend.startsWith('+') ? 'rgba(34,197,94,0.1)' : 'var(--orion-red-dim)', borderRadius: 4, padding: '2px 6px' }}>{kpi.trend}</span>}
                </div>
              </div>
            ))}
          </div>

          <WellStatusGrid 
            token={token} 
            selectedWell={selectedWell} 
            onSelectWell={setSelectedWell} 
          />

          {/* Investigation launcher */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: `1px solid var(--orion-border)`, borderLeft: `3px solid ${ACCENT}`, borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: 'var(--glass-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FlaskConical size={15} strokeWidth={1.5} style={{ color: ACCENT }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--orion-text-primary)' }}>New Investigation</span>
              </div>
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--orion-green)', background: 'rgba(34,197,94,0.12)', borderRadius: 4, padding: '2px 8px', letterSpacing: '0.05em' }}>● LIVE</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select
                value={selectedWell}
                onChange={(e) => setSelectedWell(e.target.value)}
                style={{ width: 170, padding: '10px 12px', borderRadius: 8, background: 'var(--orion-bg-input)', border: `1px solid ${ACCENT}44`, color: 'var(--orion-text-primary)', fontSize: 13, outline: 'none', backdropFilter: 'blur(8px)', flexShrink: 0 }}
              >
                {wells.length === 0 && <option>Loading wells…</option>}
                {wells.map(w => <option key={w.well_id} value={w.well_id}>{w.well_id}</option>)}
              </select>
              <input
                type="text"
                style={{ flex: 1, padding: '10px 14px', borderRadius: 8, background: 'var(--orion-bg-input)', border: '1px solid var(--orion-border)', color: 'var(--orion-text-primary)', fontSize: 13, outline: 'none', backdropFilter: 'blur(8px)' }}
                placeholder="Ask a question or describe an issue…"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleStartInvestigation(); }}
              />
              <button
                style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: `linear-gradient(135deg, ${ACCENT}, #0891b2)`, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s', opacity: (!selectedWell || !question.trim()) ? 0.5 : 1 }}
                onClick={handleStartInvestigation}
                disabled={!selectedWell || !question.trim()}
              >
                Start Investigation
              </button>
            </div>
          </div>

          {/* Main grid: Map + Chart on top, Investigations below */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, height: 420, minHeight: 420 }}>
            {/* Mission Control Map */}
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', overflow: 'hidden' }}>
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
                <AssetMap token={token} wellId={selectedWell} />
              </div>
            </div>

            {/* Production Chart */}
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', overflow: 'hidden' }}>
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
                <ProductionChart token={token} wellId={selectedWell} />
              </div>
            </div>
          </div>

          {/* Recent Investigations */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: '20px', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: 'var(--glass-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--orion-text-primary)' }}>Recent Investigations</h3>
              <a href="/investigate" style={{ fontSize: 11, color: 'var(--orion-indigo)', display: 'flex', alignItems: 'center', gap: 4 }}>
                View all <ChevronRight size={12} />
              </a>
            </div>

            {loadingInvs ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Skeleton variant="card" />
                <Skeleton variant="card" />
                <Skeleton variant="card" />
              </div>
            ) : investigations.length === 0 ? (
              /* Designed empty state */
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '32px 0', border: '1px dashed var(--orion-border)', borderRadius: 8 }}>
                <FlaskConical size={36} strokeWidth={1} style={{ color: 'var(--orion-text-muted)', opacity: 0.5 }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--orion-text-secondary)', marginBottom: 4 }}>No investigations yet</div>
                  <div style={{ fontSize: 12, color: 'var(--orion-text-muted)' }}>Run your first physics-validated investigation above</div>
                </div>
                <button
                  style={{ padding: '8px 16px', borderRadius: 7, border: `1px solid ${ACCENT}50`, background: `${ACCENT}12`, color: ACCENT, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  onClick={() => { setQuestion('What is the current production rate and trend?'); }}
                >
                  Try a sample question →
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {investigations.map(inv => (
                  <a
                    key={inv.investigation_id}
                    href={`/investigate/${inv.investigation_id}`}
                    style={{ display: 'block', padding: '12px 14px', borderRadius: 8, background: 'var(--orion-bg-card)', backdropFilter: 'blur(8px)', border: '1px solid var(--orion-border)', textDecoration: 'none', color: 'inherit', transition: 'all 0.15s' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--orion-text-primary)' }}>{inv.well_id}</span>
                      {inv.verdict && <VerdictBadge status={inv.verdict} compact />}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--orion-text-muted)', marginBottom: 6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {inv.question}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--orion-text-muted)' }}>
                      {new Date(inv.created_at).toLocaleDateString()} · {inv.model_used}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </InvestigationProvider>
  );
}
