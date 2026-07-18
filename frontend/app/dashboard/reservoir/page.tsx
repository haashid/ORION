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

          {/* Map + Action Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, height: 420, minHeight: 420 }}>
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', overflow: 'hidden' }}>
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', borderRadius: 8 }}>
                <AssetMap token={token} wellId={selectedWell} />
              </div>
            </div>
            
            <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderTop: `4px solid ${ACCENT}`, borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 16, boxShadow: 'var(--glass-shadow)', overflow: 'hidden', textAlign: 'center' }}>
              <FlaskConical size={48} strokeWidth={1} style={{ color: ACCENT, opacity: 0.8, marginBottom: 8 }} />
              <div>
                <h3 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px 0', color: 'var(--orion-text-primary)' }}>
                  {selectedWell || t('dashboard.loading_wells')}
                </h3>
                <p style={{ fontSize: 13, color: 'var(--orion-text-muted)', lineHeight: 1.5, margin: 0 }}>
                  Select an asset from the map or grid to drill down into its production profile and launch an AI investigation.
                </p>
              </div>
              
              <button
                style={{ marginTop: 12, width: '100%', padding: '14px 20px', borderRadius: 8, border: 'none', background: `linear-gradient(135deg, ${ACCENT}, #257470)`, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s', opacity: selectedWell ? 1 : 0.5 }}
                onClick={() => selectedWell && router.push(`/dashboard/reservoir/${encodeURIComponent(selectedWell)}`)}
                disabled={!selectedWell}
              >
                View Asset Profile <ChevronRight size={16} strokeWidth={3} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </InvestigationProvider>
  );
}
