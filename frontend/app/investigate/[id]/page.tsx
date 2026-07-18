'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { InvestigationProvider, useInvestigation } from '../../components/InvestigationContext';
import ReasoningTrace from '../../components/ReasoningTrace';
import ProductionChart from '../../components/ProductionChart';
import AssetMap from '../../components/AssetMap';
import InvestigationTimeline from '../../components/InvestigationTimeline';
import VerdictBadge from '../../components/VerdictBadge';

function RadarChart({ steps, isComplete }: { steps: any[], isComplete: boolean }) {
  const axes = ['Context', 'Telemetry', 'Infrastructure', 'Physics', 'Validation'];
  
  const getScore = (axis: string) => {
    switch (axis) {
      case 'Context':
        return steps.some(s => s.step === 'retrieving_reports_and_lessons_learned') ? 1.0 : 0.1;
      case 'Telemetry':
        return steps.some(s => s.step === 'loading_well_logs') ? 1.0 : 0.1;
      case 'Infrastructure':
        return steps.some(s => s.step === 'reviewing_drone_inspection_images') ? 1.0 : 0.1;
      case 'Physics':
        return steps.some(s => s.step === 'running_arps_decline_analysis' || s.step === 'running_material_balance' || s.step === 'executing_monte_carlo_simulation') ? 1.0 : 0.1;
      case 'Validation':
        return steps.some(s => s.step === 'calculating_confidence_score' || s.step === 'validating_engineering_assumptions') ? 1.0 : 0.1;
      default: return 0.1;
    }
  };

  const center = 50;
  const maxRadius = 35;
  const points = axes.map((axis, i) => {
    const score = getScore(axis);
    const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    return {
      x: center + (maxRadius * score) * Math.cos(angle),
      y: center + (maxRadius * score) * Math.sin(angle),
      labelX: center + (maxRadius + 10) * Math.cos(angle),
      labelY: center + (maxRadius + 10) * Math.sin(angle),
      label: axis,
      score
    };
  });

  const polygonPath = points.map(p => `${p.x},${p.y}`).join(' ');

  // Base background web
  const bgLevels = [0.25, 0.5, 0.75, 1.0];

  return (
    <div style={styles.brainContainer}>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--orion-indigo)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--orion-indigo)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Background Web */}
        {bgLevels.map(level => {
          const bgPoints = axes.map((_, i) => {
            const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
            const x = center + (maxRadius * level) * Math.cos(angle);
            const y = center + (maxRadius * level) * Math.sin(angle);
            return `${x},${y}`;
          }).join(' ');
          return <polygon key={level} points={bgPoints} fill="none" stroke="var(--orion-border)" strokeWidth="0.5" opacity="0.5" />;
        })}

        {/* Axis Lines */}
        {axes.map((_, i) => {
          const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const x = center + maxRadius * Math.cos(angle);
          const y = center + maxRadius * Math.sin(angle);
          return <line key={`axis-${i}`} x1={center} y1={center} x2={x} y2={y} stroke="var(--orion-border)" strokeWidth="0.5" opacity="0.5" />;
        })}

        {/* Data Polygon */}
        <polygon 
          points={polygonPath} 
          fill="url(#radarGlow)" 
          stroke="var(--orion-indigo)" 
          strokeWidth="1.5" 
          style={{ transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />

        {/* Data Nodes and Labels */}
        {points.map((p, i) => (
          <g key={`node-${i}`} style={{ transition: 'all 0.5s ease' }}>
            <circle cx={p.x} cy={p.y} r="2.5" fill="var(--orion-indigo)" />
            <text 
              x={p.labelX} y={p.labelY} 
              fontSize="4" fill={p.score > 0.1 ? 'var(--orion-text-primary)' : 'var(--orion-text-muted)'} 
              textAnchor="middle" dominantBaseline="middle"
              style={{ fontWeight: p.score > 0.1 ? 'bold' : 'normal', transition: 'all 0.3s' }}
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function InvestigateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, startInvestigation } = useInvestigation();
  const [token, setToken] = useState('');
  
  const hasStarted = useRef(false);

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
  }, [router]);

  useEffect(() => {
    if (token && !hasStarted.current) {
      const well = searchParams.get('well');
      const q = searchParams.get('q');
      if (well && q) {
        hasStarted.current = true;
        startInvestigation(q, well, token);
      }
    }
  }, [token, searchParams, startInvestigation]);

  const goBack = () => router.push('/dashboard');

  const currentStepIndex = state.steps.length - 1;
  const isComplete = !state.isRunning && state.steps.length > 0;

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={goBack}>← Back to Dashboard</button>
        <div style={styles.queryDisplay}>
          <span style={styles.badge}>{state.wellId || searchParams.get('well')}</span>
          <span style={styles.question}>{state.question || searchParams.get('q')}</span>
        </div>
        {/* PDF Export — shown once investigation is complete */}
        {isComplete && (
          <button
            onClick={async () => {
              try {
                const targetId = state.investigationId || 'last';
                const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/reports/investigation/${targetId}`;
                const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
                if (!res.ok) throw new Error('Export failed');
                const blob = await res.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = `orion_investigation_summary.pdf`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(blobUrl);
              } catch (err) {
                console.error(err);
                alert("Failed to export PDF. Please check authentication or logs.");
              }
            }}
            style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--orion-indigo-light)', textDecoration: 'none',
              padding: '6px 14px', border: '1px solid rgba(63,168,163,0.4)', cursor: 'pointer',
              borderRadius: 7, display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(63,168,163,0.08)', whiteSpace: 'nowrap' }}
          >
            📄 Export PDF
          </button>
        )}
      </div>

      <div style={styles.main}>
        {/* Radar Chart Visualization */}
        <div style={styles.brainSection}>
           <RadarChart steps={state.steps} isComplete={isComplete} />
           <div style={styles.timelineWrapper}>
             <InvestigationTimeline />
           </div>
        </div>
        
        {/* Verdict Badge */}
        {isComplete && state.verdict && (
           <div style={styles.verdictWrapper}>
              <VerdictBadge status={String((state.verdict as any).status ?? '')} />
           </div>
        )}

        {/* Data Panels (Show as they populate) */}
        <div style={styles.panelsGrid}>
          {state.steps.some(s => (s as any).agent === 'Reservoir Intelligence Agent') && (
            <div style={styles.panel}><ReasoningTrace /></div>
          )}
          {state.steps.some(s => (s as any).payload?.production_metrics) && (
            <div style={styles.panel}><ProductionChart token={token} /></div>
          )}
          {state.steps.length > 0 && (
            <div style={styles.panel}><AssetMap token={token} /></div>
          )}
        </div>
      </div>
    </div>
  );
}

import { Suspense } from 'react';

export default function InvestigatePage() {
  return (
    <InvestigationProvider>
      <Suspense fallback={<div style={{ padding: 24, color: '#fff' }}>Loading investigation...</div>}>
        <InvestigateInner />
      </Suspense>
    </InvestigationProvider>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'radial-gradient(ellipse at center, var(--orion-slate-700) 0%, var(--orion-midnight) 100%)' },
  header: { padding: '16px 24px', display: 'flex', alignItems: 'center', gap: '20px', borderBottom: '1px solid var(--orion-border)', flexWrap: 'wrap' },
  backBtn: { background: 'transparent', border: 'none', color: 'var(--orion-text-muted)', fontSize: '13px', cursor: 'pointer', transition: 'color 0.2s' },
  queryDisplay: { display: 'flex', alignItems: 'center', gap: '12px', flex: 1, flexWrap: 'wrap' },
  badge: { fontSize: '12px', background: 'var(--orion-indigo-dim)', color: 'var(--orion-indigo)', padding: '4px 10px', borderRadius: '6px', fontWeight: 600, fontFamily: 'var(--orion-font-mono)' },
  question: { fontSize: '15px', color: 'var(--orion-text-primary)' },
  main: { flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto' },
  brainSection: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '40px', minHeight: '200px' },
  brainContainer: { width: '200px', height: '200px', position: 'relative' },
  timelineWrapper: { flex: 1, maxWidth: '500px', borderRadius: '14px', padding: '16px', maxHeight: '250px', overflowY: 'auto',
    background: 'rgba(14,165,233,0.04)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(14,165,233,0.15)', borderTopColor: 'rgba(14,165,233,0.25)',
    boxShadow: '0 0 40px rgba(14,165,233,0.08), 0 8px 32px rgba(0,0,0,0.4)' },
  verdictWrapper: { display: 'flex', justifyContent: 'center', padding: '20px', animation: 'stagger-in 0.5s ease' },
  panelsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' },
  panel: { background: 'rgba(232,236,238,0.04)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)',
    border: '1px solid rgba(255,255,255,0.06)', borderTopColor: 'rgba(255,255,255,0.08)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
    borderRadius: '14px', padding: '16px', minHeight: '350px', display: 'flex', flexDirection: 'column', animation: 'fade-in 0.3s ease' }
};
