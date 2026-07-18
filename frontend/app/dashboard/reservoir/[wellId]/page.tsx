'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { FlaskConical, ChevronLeft, ChevronRight, Activity, Cpu, Box } from 'lucide-react';
import VerdictBadge from '../../../components/VerdictBadge';
import Skeleton from '../../../components/Skeleton';
import { useTranslation } from '../../../../lib/translations';
import { useOrionStore } from '../../../../lib/store';

const ProductionChart = dynamic(() => import('../../../components/ProductionChart'), {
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

export default function AssetProfilePage({ params }: { params: { wellId: string } }) {
  const router = useRouter();
  const rawWellId = params.wellId;
  const wellId = decodeURIComponent(rawWellId);
  
  const [token, setToken] = useState('');
  const [question, setQuestion] = useState('');
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loadingInvs, setLoadingInvs] = useState(true);
  
  const { lang } = useOrionStore();
  const t = useTranslation(lang);

  useEffect(() => {
    const t = localStorage.getItem('orion_token') ?? '';
    if (!t) { router.replace('/login'); return; }
    setToken(t);

    fetch(`${API_BASE}/api/v1/investigations?limit=5`, { headers: { Authorization: `Bearer ${t}` } })
      .then(r => r.json())
      .then(d => { 
        if (Array.isArray(d)) {
          setInvestigations(d.filter(inv => inv.well_id === wellId));
        } else {
          setInvestigations([]);
        }
        setLoadingInvs(false); 
      })
      .catch(() => setLoadingInvs(false));
  }, [wellId, router]);

  if (!token) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', background: 'transparent' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', flex: 1, overflowY: 'auto' }}>
        
        {/* Header with Back Button and Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button 
              onClick={() => router.push('/dashboard/reservoir')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', color: 'var(--orion-text-primary)', cursor: 'pointer', transition: 'all 0.2s' }}
            >
              <ChevronLeft size={20} />
            </button>
            <div>
              <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--orion-text-primary)', fontFamily: 'var(--orion-font-display)' }}>
                {wellId}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--orion-text-muted)', marginTop: 4 }}>
                Asset Profile & Performance Metrics
              </p>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 8, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-panel)', color: 'var(--orion-text-primary)', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
              onClick={() => router.push(`/viewer/${encodeURIComponent(wellId)}`)}
            >
              <Box size={16} strokeWidth={2} style={{ color: 'var(--orion-indigo-light)' }} />
              3D Digital Twin
            </button>
            <button
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 8, border: `1px solid ${ACCENT}40`, background: `${ACCENT}15`, color: ACCENT, fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
              onClick={() => router.push(`/dashboard/swarm?well=${encodeURIComponent(wellId)}`)}
            >
              <Cpu size={16} strokeWidth={2} />
              Risk Swarm
            </button>
          </div>
        </div>

        {/* Charts & Status Layout */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Main Chart */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', boxShadow: 'var(--glass-shadow)', height: 400 }}>
            <ProductionChart token={token} wellId={wellId} />
          </div>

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
              <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--orion-bg-input)', border: `1px solid ${ACCENT}44`, color: 'var(--orion-text-primary)', fontSize: 13, fontWeight: 600, flexShrink: 0 }}>
                {wellId}
              </div>
              <input
                type="text"
                style={{ flex: 1, padding: '10px 14px', borderRadius: 8, background: 'var(--orion-bg-input)', border: '1px solid var(--orion-border)', color: 'var(--orion-text-primary)', fontSize: 13, outline: 'none' }}
                placeholder={t('dashboard.ask_placeholder')}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && question.trim()) router.push(`/investigate/new?well=${encodeURIComponent(wellId)}&q=${encodeURIComponent(question)}`); }}
              />
              <button
                style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: `linear-gradient(135deg, ${ACCENT}, #257470)`, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s', opacity: (!question.trim()) ? 0.5 : 1 }}
                onClick={() => router.push(`/investigate/new?well=${encodeURIComponent(wellId)}&q=${encodeURIComponent(question)}`)}
                disabled={!question.trim()}
              >
                {t('dashboard.investigate_btn')}
              </button>
            </div>
          </div>

          {/* Recent Investigations */}
          <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: 12, padding: '20px', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: 'var(--glass-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--orion-text-primary)' }}>Asset Investigations History</h3>
            </div>

            {loadingInvs ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Skeleton variant="card" />
                <Skeleton variant="card" />
              </div>
            ) : investigations.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '32px 0', border: '1px dashed var(--orion-border)', borderRadius: 8 }}>
                <Activity size={36} strokeWidth={1} style={{ color: 'var(--orion-text-muted)', opacity: 0.5 }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--orion-text-secondary)' }}>No Investigations Found</div>
                  <div style={{ fontSize: 12, color: 'var(--orion-text-muted)', marginTop: 4 }}>This asset has no recent AI investigations on record.</div>
                </div>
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
    </div>
  );
}
