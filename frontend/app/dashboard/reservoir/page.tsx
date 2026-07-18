'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { FlaskConical, Mic2, FileText, TrendingUp, BarChart3, Activity, Clock3, ChevronRight, Gauge } from 'lucide-react';
import VerdictBadge from '../../components/VerdictBadge';
import Skeleton from '../../components/Skeleton';
import { InvestigationProvider } from '../../components/InvestigationContext';
import AnimatedKPI from '../../components/AnimatedKPI';
import WellStatusGrid from '../../components/WellStatusGrid';
import { useTranslation } from '../../../lib/translations';
import { useOrionStore } from '../../../lib/store';

const AssetMap = dynamic(() => import('../../components/AssetMap'), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, borderRadius: 10, background: 'var(--orion-bg-card)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 200 }}>
      <div style={{ width: 18, height: 18, border: '2px solid var(--orion-indigo)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <span style={{ fontSize: 12, color: 'var(--orion-text-muted)' }}>{useTranslation(useOrionStore.getState().lang)('dashboard.loading_map')}</span>
    </div>
  ),
});

const ProductionChart = dynamic(() => import('../../components/ProductionChart'), {
  ssr: false,
  loading: () => (
    <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton height={16} width="35%" />
      <Skeleton height={180} />
      <div style={{ display: 'flex', gap: 8 }}>
        <Skeleton height={12} width="18%" />
        <Skeleton height={12} width="18%" />
        <Skeleton height={12} width="18%" />
      </div>
    </div>
  ),
});

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const ACCENT = '#3E7CB1';

interface Investigation {
  investigation_id: number;
  well_id: string;
  question: string;
  verdict?: string;
  model_used?: string;
  created_at: string;
}

const KPI_CONFIG = [
  { label: 'P50 Oil Rate', value: '1,298', unit: 'bbl/day', icon: TrendingUp, color: 'var(--orion-data-teal)', trend: '+3.1%' },
  { label: 'Monte Carlo P90', value: '1,620', unit: 'bbl/day', icon: BarChart3, color: 'var(--orion-data-blue)', trend: null },
  { label: 'Physics Checks', value: '98.2', unit: '%', icon: Activity, color: 'var(--orion-green)', trend: '+0.2%' },
  { label: 'Reservoir Pressure', value: '3,450', unit: 'psi', icon: Gauge, color: 'var(--orion-data-violet)', trend: '-1.2%' },
];

export default function ReservoirDashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [wells, setWells] = useState<{ well_id: string }[]>([]);
  const [selectedWell, setSelectedWell] = useState('');
  const [question, setQuestion] = useState('');
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loadingInvs, setLoadingInvs] = useState(true);
  const { lang } = useOrionStore();
  const t = useTranslation(lang);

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

  if (!token) return null;

  return (
    <InvestigationProvider>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', background: 'transparent' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', flex: 1, overflowY: 'auto' }}>
          
          {/* Page header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--orion-text-primary)', fontFamily: 'var(--orion-font-display)' }}>
                {t('nav.command_center')}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--orion-text-muted)', marginTop: 4 }}>
                {t('dashboard.reservoir.subtitle')}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-input)', backdropFilter: 'blur(8px)', color: 'var(--orion-text-secondary)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                onClick={() => router.push(`/voice?well=${encodeURIComponent(selectedWell)}`)}
              >
                <Mic2 size={14} strokeWidth={1.5} />
                {t('voice.title')}
              </button>
              {selectedWell && (
                <a
                  href={`${API_BASE}/api/v1/reports/well/${encodeURIComponent(selectedWell)}`}
                  target="_blank" rel="noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: `1px solid ${ACCENT}40`, background: `${ACCENT}0e`, color: ACCENT, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
                >
                  <FileText size={14} strokeWidth={1.5} />
                  {t('dashboard.well_report')}
                </a>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }} className="orion-kpi-grid">
            <AnimatedKPI label={t('kpi.oil_rate')} value={1298} unit={t('kpi.unit.bbl_day')} icon={<TrendingUp size={18} />} trend={3.1} delay={0.1} />
            <AnimatedKPI label={t('kpi.monte_carlo')} value={1620} unit={t('kpi.unit.bbl_day')} icon={<BarChart3 size={18} />} delay={0.2} />
            <AnimatedKPI label={t('kpi.physics_checks')} value={98.2} unit={t('kpi.unit.percent')} icon={<Activity size={18} />} trend={0.2} delay={0.3} />
            <AnimatedKPI label={t('kpi.reservoir_pressure')} value={3450} unit={t('kpi.unit.psi')} icon={<Gauge size={18} />} trend={-1.2} delay={0.4} />
          </div>

          <WellStatusGrid 
            token={token} 
            selectedWell={selectedWell} 
            onSelectWell={setSelectedWell} 
          />

          {/* Investigation launcher */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderLeft: `3px solid ${ACCENT}`, borderRadius: 12, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: 'var(--glass-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FlaskConical size={15} strokeWidth={1.5} style={{ color: ACCENT }} />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--orion-text-primary)' }}>{t('dashboard.launch_inv')}</div>
                  <div style={{ fontSize: 11, color: 'var(--orion-text-muted)', marginTop: 1 }}>{t('dashboard.launch_desc')}</div>
                </div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--orion-green)', background: 'rgba(34,197,94,0.12)', borderRadius: 4, padding: '2px 8px', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>● LIVE</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <select
                value={selectedWell}
                onChange={(e) => setSelectedWell(e.target.value)}
                style={{ width: 170, padding: '10px 12px', borderRadius: 8, background: 'var(--orion-bg-input)', border: `1px solid ${ACCENT}44`, color: 'var(--orion-text-primary)', fontSize: 13, outline: 'none', flexShrink: 0 }}
              >
                {wells.length === 0 && <option>{t('dashboard.loading_wells')}</option>}
                {wells.map(w => <option key={w.well_id} value={w.well_id}>{w.well_id}</option>)}
              </select>
              <input
                type="text"
                style={{ flex: 1, padding: '10px 14px', borderRadius: 8, background: 'var(--orion-bg-input)', border: '1px solid var(--orion-border)', color: 'var(--orion-text-primary)', fontSize: 13, outline: 'none' }}
                placeholder={t('dashboard.ask_placeholder')}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && selectedWell && question.trim()) router.push(`/investigate/new?well=${encodeURIComponent(selectedWell)}&q=${encodeURIComponent(question)}`); }}
              />
              <button
                style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: `linear-gradient(135deg, ${ACCENT}, #257470)`, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s', opacity: (!selectedWell || !question.trim()) ? 0.5 : 1 }}
                onClick={() => router.push(`/investigate/new?well=${encodeURIComponent(selectedWell)}&q=${encodeURIComponent(question)}`)}
                disabled={!selectedWell || !question.trim()}
              >
                {t('dashboard.investigate_btn')}
              </button>
              <button
                style={{ padding: '10px 20px', borderRadius: 8, border: `1px solid ${ACCENT}`, background: 'transparent', color: ACCENT, fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                onClick={() => router.push(`/dashboard/swarm`)}
              >
                Risk Swarm
              </button>
            </div>
          </div>

          {/* Map + Chart grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, height: 420, minHeight: 420 }}>
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', overflow: 'hidden' }}>
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
                <AssetMap token={token} wellId={selectedWell} />
              </div>
            </div>
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', overflow: 'hidden' }}>
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
                <ProductionChart token={token} wellId={selectedWell} />
              </div>
            </div>
          </div>

          {/* Recent Investigations */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: '20px', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: 'var(--glass-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--orion-text-primary)' }}>{t('dashboard.recent_inv')}</h3>
              <a href="/investigate" style={{ fontSize: 11, color: 'var(--orion-indigo)', display: 'flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                {t('dashboard.view_all')} <ChevronRight size={12} />
              </a>
            </div>

            {loadingInvs ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Skeleton variant="card" />
                <Skeleton variant="card" />
              </div>
            ) : investigations.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '32px 0', border: '1px dashed var(--orion-border)', borderRadius: 8 }}>
                <FlaskConical size={36} strokeWidth={1} style={{ color: 'var(--orion-text-muted)', opacity: 0.5 }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--orion-text-secondary)' }}>{t('dashboard.no_inv')}</div>
                  <div style={{ fontSize: 12, color: 'var(--orion-text-muted)', marginTop: 4 }}>{t('dashboard.no_inv_desc')}</div>
                </div>
                <button
                  onClick={() => { setQuestion('What is the current production trend for this well and is it declining faster than expected?'); }}
                  style={{ padding: '8px 16px', borderRadius: 7, border: `1px solid ${ACCENT}50`, background: `${ACCENT}10`, color: ACCENT, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  {t('dashboard.try_sample')}
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
                {investigations.map((inv) => (
                  <a
                    key={inv.investigation_id}
                    href={`/investigate/${inv.investigation_id}`}
                    style={{ display: 'block', padding: '12px 14px', borderRadius: 8, background: 'var(--orion-bg-card)', backdropFilter: 'blur(8px)', border: '1px solid var(--orion-border)', textDecoration: 'none', color: 'inherit', transition: 'all 0.15s' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--orion-text-primary)' }}>{inv.well_id}</span>
                      {inv.verdict && <VerdictBadge status={inv.verdict} compact />}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--orion-text-muted)', marginBottom: 6 }}>{inv.question?.slice(0, 90)}{inv.question?.length > 90 ? '…' : ''}</div>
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
