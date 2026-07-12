'use client';

import React, { useState } from 'react';
import { InvestigationProvider, useInvestigation } from './components/InvestigationContext';
import ReasoningTrace from './components/ReasoningTrace';
import ProductionChart from './components/ProductionChart';
import AssetMap from './components/AssetMap';
import InvestigationTimeline from './components/InvestigationTimeline';
import VoiceButton from './components/VoiceButton';

// ── Demo token (development only) ─────────────────────────────────────────────
// In production, token comes from /login. For demo, a reservoir_engineer token
// is pre-generated here. Replace with real login flow.
const DEMO_TOKEN = typeof window !== 'undefined'
  ? (localStorage.getItem('orion_token') ?? 'demo-token')
  : 'demo-token';

function CommandCenterInner() {
  const { state, startInvestigation, reset } = useInvestigation();
  const [question, setQuestion] = useState('');
  const [wellId, setWellId] = useState('15/9-F-5');
  const [token, setToken] = useState(DEMO_TOKEN);
  const [showVoice, setShowVoice] = useState(false);

  const handleInvestigate = () => {
    if (!question.trim() || !wellId.trim()) return;
    startInvestigation(question.trim(), wellId.trim(), token);
  };

  return (
    <div style={styles.root}>
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header style={styles.topBar}>
        <div style={styles.brand}>
          <span style={styles.brandIcon}>⬡</span>
          <span style={styles.brandName}>ORION</span>
          <span style={styles.brandSub}>Engineering Decision Intelligence</span>
        </div>

        <div style={styles.queryBar}>
          <input
            id="well-id-input"
            type="text"
            style={styles.wellInput}
            placeholder="Well ID (e.g. 15/9-F-5)"
            value={wellId}
            onChange={(e) => setWellId(e.target.value)}
          />
          <input
            id="question-input"
            type="text"
            style={styles.questionInput}
            placeholder="Ask a question or start an investigation…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleInvestigate(); }}
          />
          <button
            id="investigate-btn"
            style={{
              ...styles.investigateBtn,
              opacity: state.isRunning ? 0.6 : 1,
              cursor: state.isRunning ? 'not-allowed' : 'pointer',
            }}
            onClick={handleInvestigate}
            disabled={state.isRunning}
          >
            {state.isRunning ? '⟳ Running…' : '🔬 Investigate'}
          </button>
          <button
            id="voice-toggle-btn"
            style={{ ...styles.voiceToggleBtn, background: showVoice ? 'rgba(99,102,241,0.3)' : 'rgba(51,65,85,0.4)' }}
            onClick={() => setShowVoice(!showVoice)}
            title="Toggle Voice Copilot"
          >
            🎤
          </button>
          {(state.steps.length > 0 || state.error) && (
            <button id="reset-btn" style={styles.resetBtn} onClick={reset}>↺</button>
          )}
        </div>

        <div style={styles.statusBar}>
          {state.isRunning && (
            <span style={styles.statusRunning}>
              ● INVESTIGATING {state.wellId && `· ${state.wellId}`}
            </span>
          )}
          {!state.isRunning && state.modelUsed && (
            <span style={styles.statusDone}>✔ Complete · {state.modelUsed}</span>
          )}
        </div>
      </header>

      {/* ── Voice panel (collapsible) ─────────────────────────────────── */}
      {showVoice && (
        <div style={styles.voicePanel}>
          <VoiceButton wellId={wellId} token={token} />
        </div>
      )}

      {/* ── 4-panel Command Center grid ──────────────────────────────── */}
      <main style={styles.grid}>
        {/* Top-left: Reasoning Trace */}
        <div style={styles.panel} id="panel-reasoning">
          <ReasoningTrace />
        </div>

        {/* Top-right: Production Chart */}
        <div style={styles.panel} id="panel-production">
          <ProductionChart token={token} />
        </div>

        {/* Bottom-left: Mission Control / AssetMap */}
        <div style={styles.panel} id="panel-map">
          <AssetMap token={token} />
        </div>

        {/* Bottom-right: Investigation Timeline */}
        <div style={styles.panel} id="panel-timeline">
          <InvestigationTimeline />
        </div>
      </main>
    </div>
  );
}

export default function CommandCenterPage() {
  return (
    <InvestigationProvider>
      <CommandCenterInner />
    </InvestigationProvider>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: '100vh', background: 'radial-gradient(ellipse at top, #0f172a 0%, #020617 70%)',
    display: 'flex', flexDirection: 'column', fontFamily: "'Inter', system-ui, sans-serif",
    color: '#e2e8f0',
  },
  topBar: {
    display: 'flex', flexDirection: 'column', gap: 10, padding: '16px 24px 12px',
    borderBottom: '1px solid rgba(51,65,85,0.6)',
    background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(12px)',
    position: 'sticky', top: 0, zIndex: 100,
  },
  brand: { display: 'flex', alignItems: 'center', gap: 10 },
  brandIcon: { fontSize: 22, color: '#6366f1' },
  brandName: { fontSize: 18, fontWeight: 800, color: '#e2e8f0', letterSpacing: 2 },
  brandSub: { fontSize: 11, color: '#475569', letterSpacing: 1 },
  queryBar: { display: 'flex', gap: 8, alignItems: 'center' },
  wellInput: {
    width: 130, padding: '8px 12px', borderRadius: 8,
    background: 'rgba(51,65,85,0.4)', border: '1px solid rgba(99,102,241,0.3)',
    color: '#e2e8f0', fontSize: 13, outline: 'none',
  },
  questionInput: {
    flex: 1, padding: '8px 14px', borderRadius: 8,
    background: 'rgba(51,65,85,0.4)', border: '1px solid rgba(99,102,241,0.3)',
    color: '#e2e8f0', fontSize: 13, outline: 'none',
  },
  investigateBtn: {
    padding: '8px 18px', borderRadius: 8, border: 'none',
    background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer',
    transition: 'all 0.15s', whiteSpace: 'nowrap',
  },
  voiceToggleBtn: {
    width: 38, height: 38, borderRadius: 8, border: '1px solid rgba(51,65,85,0.5)',
    fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s',
  },
  resetBtn: {
    width: 38, height: 38, borderRadius: 8, border: '1px solid rgba(51,65,85,0.5)',
    background: 'rgba(51,65,85,0.3)', color: '#94a3b8', fontSize: 18,
    cursor: 'pointer',
  },
  statusBar: { height: 18 },
  statusRunning: { fontSize: 11, color: '#60a5fa', fontWeight: 600, letterSpacing: 1, animation: 'pulse 2s infinite' },
  statusDone: { fontSize: 11, color: '#22c55e', fontWeight: 600 },
  voicePanel: {
    background: 'rgba(15,23,42,0.9)', padding: '16px 24px',
    borderBottom: '1px solid rgba(51,65,85,0.5)',
  },
  grid: {
    flex: 1, display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gridTemplateRows: '1fr 1fr',
    gap: 1, background: 'rgba(51,65,85,0.3)',
    minHeight: 0,
  },
  panel: {
    background: 'rgba(15,23,42,0.95)', padding: '16px 20px',
    overflow: 'hidden', display: 'flex', flexDirection: 'column',
    minHeight: '35vh',
  },
};
