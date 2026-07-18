'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Globe, Activity, Droplets, Gauge, Wind, AlertCircle, FileText, ChevronRight } from 'lucide-react';
import GlobalTopHeader from '../components/GlobalTopHeader';
import { InvestigationProvider } from '../components/InvestigationContext';
import Skeleton from '../components/Skeleton';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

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
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    const t = localStorage.getItem('orion_token') || '';
    if (!t) { router.replace('/login'); return; }
    setToken(t);

    // Fetch field summary
    fetch(`${API_BASE}/api/v1/field-summary`, {
      headers: { Authorization: `Bearer ${t}` }
    })
    .then(res => {
      if (!res.ok) throw new Error('Failed to fetch summary');
      return res.json();
    })
    .then(data => setSummary(data))
    .catch(err => console.error("Error fetching summary:", err));


  }, []);

  return (
    <InvestigationProvider>
      <div style={{ minHeight: '100vh', background: 'var(--orion-midnight)', color: 'var(--orion-text-primary)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--orion-font-sans)' }}>
        <GlobalTopHeader agentName="Mission Control" />

        <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Globe size={24} strokeWidth={1.5} style={{ color: 'var(--orion-indigo)' }} />
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, fontFamily: 'var(--orion-font-display)', color: 'var(--orion-text-primary)' }}>Mission Control</h1>
              <p style={{ fontSize: 13, color: 'var(--orion-text-muted)', margin: 0 }}>Operational Reasoning Intelligence · Real-time Physics & Asset Tracking</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 24, flex: 1 }}>
            
            {/* LEFT PANEL - KPIs and Operations */}
            <div style={{ width: '380px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              
              {/* KPIs */}
              <div style={{ padding: '20px', borderRadius: 14, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', boxShadow: 'var(--glass-shadow)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--orion-text-primary)' }}>Field Physics & Production</h3>
                {summary && summary.production_kpis ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

                    <KPIWidget icon={<Activity size={18} color="#10b981" />} label="Oil Rate" value={`${summary.production_kpis.total_oil_rate_bbl_day} bbl/d`} />
                    <KPIWidget icon={<Droplets size={18} color="#3b82f6" />} label="Water Cut" value={`${summary.production_kpis.avg_water_cut_pct}%`} />
                    <KPIWidget icon={<Wind size={18} color="#f59e0b" />} label="GOR" value={`${summary.production_kpis.field_gor_mscf_per_bbl} mscf/bbl`} />
                    <KPIWidget icon={<Gauge size={18} color="#ef4444" />} label="Avg BHP" value={`${summary.production_kpis.avg_bhp_psi} psi`} />
                  </div>
                ) : (
                  <Skeleton height={140} />
                )}
              </div>

              {/* Operations & AI Investigations */}
              <div style={{ padding: '20px', borderRadius: 14, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', boxShadow: 'var(--glass-shadow)', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--orion-text-primary)' }}>Active AI Investigations</h3>
                {summary && summary.recent_investigations ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>

                    {summary.recent_investigations.length > 0 ? summary.recent_investigations.map((inv: any) => (
                      <div key={inv.investigation_id} style={{ padding: '12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--orion-indigo)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{inv.well_id}</span>
                          <StatusBadge status={inv.verdict} />
                        </div>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--orion-text-secondary)', lineHeight: 1.4 }}>{inv.question}</p>
                      </div>
                    )) : (
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--orion-text-muted)' }}>No recent investigations.</p>
                    )}
                  </div>
                ) : (
                  <Skeleton height={200} />
                )}
              </div>

            </div>

            {/* RIGHT PANEL - Map and Asset List */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              
              <div style={{ flex: 1, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', boxShadow: 'var(--glass-shadow)', minHeight: 400, position: 'relative' }}>
                {token ? <AssetMap token={token} /> : (
                  <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                    <Skeleton height={20} width="30%" />
                    <Skeleton height="100%" />
                  </div>
                )}
                {/* Floating Map Overlay stats */}
                {summary && summary.field && (
                  <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(10, 14, 26, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid var(--orion-border)', padding: '12px 16px', borderRadius: 8, display: 'flex', gap: 20 }}>

                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 11, color: 'var(--orion-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Active Wells</span>
                      <span style={{ fontSize: 18, color: 'var(--orion-text-primary)', fontWeight: 700 }}>{summary.field.total_wells}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 11, color: 'var(--orion-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Drone Findings</span>
                      <span style={{ fontSize: 18, color: '#ef4444', fontWeight: 700 }}>{summary.operations.total_drone_findings}</span>
                    </div>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      </div>
    </InvestigationProvider>
  );
}

function KPIWidget({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon}
        <span style={{ fontSize: 12, color: 'var(--orion-text-secondary)' }}>{label}</span>
      </div>
      <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--orion-text-primary)' }}>{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  let color = 'var(--orion-text-secondary)';
  let bg = 'rgba(255,255,255,0.1)';
  
  if (status === 'CONFIRMED' || status === 'validated') {
    color = '#10b981';
    bg = 'rgba(16, 185, 129, 0.1)';
  } else if (status === 'PLAUSIBLE' || status === 'corrected') {
    color = '#f59e0b';
    bg = 'rgba(245, 158, 11, 0.1)';
  } else if (status === 'CONTRADICTED' || status === 'flagged') {
    color = '#ef4444';
    bg = 'rgba(239, 68, 68, 0.1)';
  }

  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 100, color, background: bg }}>
      {status}
    </span>
  );
}
