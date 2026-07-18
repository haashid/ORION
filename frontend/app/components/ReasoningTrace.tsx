'use client';

import React from 'react';
import { useInvestigation } from './InvestigationContext';
import StrataEmptyState from './StrataEmptyState';
import VerdictBadge, { getVerdictMeta } from './VerdictBadge';

export default function ReasoningTrace() {
  const { state } = useInvestigation();

  if (!state.answerText && !state.isRunning) {
    return (
      <StrataEmptyState
        accent="Reasoning trace"
        title="Awaiting investigation"
        body="Run a well investigation to see retrieval, physics validation, and final assessment evidence here."
      />
    );
  }

  const status = (state.verdict?.status as string) || null;
  const verdictMeta = getVerdictMeta(status);

  return (
    <div className="telemetry-panel" style={styles.container}>
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={styles.headerTitle}>Reasoning Trace</span>
          {state.modelUsed && (
            <span style={styles.modelBadge}>
              {state.modelUsed.includes('aya') || state.modelUsed.includes('llama') ? '🤖 ' : ''}{state.modelUsed}
            </span>
          )}
        </div>
        <div style={styles.panelActions}>
          <button className="action-btn" data-tooltip="Export Trace">📥</button>
          <button className="action-btn" data-tooltip="Fullscreen">⛶</button>
        </div>
      </div>

      {state.question && (
        <div style={styles.questionBox}>
          <span style={styles.label}>QUERY</span>
          <p style={styles.questionText}>{state.question}</p>
        </div>
      )}

      {state.isRunning && !state.answerText && (
        <div style={styles.thinkingBox}>
          <span style={styles.thinkingDot} />
          <span style={styles.thinkingDot} />
          <span style={styles.thinkingDot} />
          <span style={styles.thinkingText}>Reasoning…</span>
        </div>
      )}

      {status && (
        <div style={{ ...styles.verdictBox, background: verdictMeta.bg, borderColor: verdictMeta.border }}>
          <div style={styles.verdictHeader}>
            <VerdictBadge status={status} />
            <span style={styles.verdictLabel}>Physics Validation</span>
          </div>
          {state.verdict?.explanation && (
            <p style={styles.verdictExplanation}>{state.verdict.explanation as string}</p>
          )}
          {state.verdict?.physics_p50 !== undefined && (
            <div style={styles.physicsRow}>
              <PhysicsStat label="P10" value={state.verdict.physics_p10 as number} />
              <PhysicsStat label="P50" value={state.verdict.physics_p50 as number} highlight />
              <PhysicsStat label="P90" value={state.verdict.physics_p90 as number} />
            </div>
          )}
        </div>
      )}

      {state.answerText && (
        <div style={styles.answerBox}>
          <span style={styles.label}>ENGINEERING ASSESSMENT</span>
          <div style={styles.answerScroll}>
            <p style={styles.answerText}>{state.answerText}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function PhysicsStat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div style={{ ...styles.statBox, background: highlight ? 'rgba(63,168,163,0.13)' : 'rgba(15,19,22,0.58)', border: highlight ? '1px solid rgba(63,168,163,0.38)' : '1px solid rgba(232,236,238,0.08)' }}>
      <span style={{ ...styles.statLabel, color: highlight ? '#75c7c2' : 'var(--orion-text-muted)' }}>{label}</span>
      <span style={{ ...styles.statValue, color: highlight ? 'var(--orion-text-primary)' : 'var(--orion-text-secondary)' }}>
        {typeof value === 'number' ? value.toFixed(1) : '—'} bbl/d
      </span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflowY: 'auto' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 },
  modelBadge: { fontSize: 11, background: 'var(--orion-border)', color: 'var(--orion-text-secondary)', borderRadius: 4, padding: '2px 8px', fontFamily: 'var(--orion-font-mono)' },
  panelActions: { display: 'flex', gap: 4 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, opacity: 0.5 },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: 'var(--orion-text-secondary)', fontSize: 13, textAlign: 'center' },
  questionBox: { background: 'var(--orion-indigo-dim)', borderRadius: 8, padding: '10px 14px' },
  label: { fontSize: 10, fontWeight: 700, color: 'var(--orion-text-muted)', letterSpacing: 1 },
  questionText: { margin: '4px 0', color: 'var(--orion-text-primary)', fontSize: 13 },
  thinkingBox: { display: 'flex', alignItems: 'center', gap: 6, padding: '8px 0' },
  thinkingDot: { width: 6, height: 6, borderRadius: '50%', background: 'var(--orion-indigo)', animation: 'pulse 1s infinite' },
  thinkingText: { color: 'var(--orion-text-muted)', fontSize: 13 },
  verdictBox: { borderRadius: 8, border: '1px solid', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 },
  verdictHeader: { display: 'flex', alignItems: 'center', gap: 10 },
  verdictBadge: { fontSize: 11, fontWeight: 700, color: '#fff', borderRadius: 4, padding: '3px 10px' },
  verdictLabel: { fontSize: 12, color: 'var(--orion-text-secondary)' },
  verdictExplanation: { margin: 0, fontSize: 12, color: 'var(--orion-text-primary)', lineHeight: 1.5 },
  physicsRow: { display: 'flex', gap: 8 },
  statBox: { flex: 1, borderRadius: 6, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 2 },
  statLabel: { fontSize: 10, fontWeight: 700, letterSpacing: 1 },
  statValue: { fontSize: 12, fontFamily: 'var(--orion-font-mono)' },
  answerBox: { display: 'flex', flexDirection: 'column', gap: 6, flex: 1 },
  answerScroll: { flex: 1, overflowY: 'auto', background: 'var(--orion-bg-input)', borderRadius: 8, padding: '12px 14px' },
  answerText: { margin: 0, color: 'var(--orion-text-primary)', fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap' },
};
