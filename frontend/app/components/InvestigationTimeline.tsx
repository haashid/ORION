'use client';

import React from 'react';
import { useInvestigation } from './InvestigationContext';

const STEP_LABELS: Record<string, string> = {
  investigation_started: 'Investigation Started',
  identifying_engineering_domain: 'Identifying Engineering Domain',
  retrieving_reports_and_lessons_learned: 'Retrieving Reports & Lessons Learned',
  loading_well_logs: 'Loading Well Logs',
  reviewing_drone_inspection_images: 'Reviewing Drone Inspection Images',
  running_arps_decline_analysis: 'Running Arps Decline Analysis',
  running_material_balance: 'Running Material Balance',
  executing_monte_carlo_simulation: 'Executing Monte Carlo Simulation',
  validating_engineering_assumptions: 'Validating Engineering Assumptions',
  calculating_confidence_score: 'Calculating Confidence Score',
  lessons_learned_recorded: 'Lessons Learned Recorded',
  recommendation_ready: 'Recommendation Ready',
};

const STATUS_ICON: Record<string, string> = {
  done: '✔',
  error: '✗',
  skipped: '⊘',
};

const STATUS_COLOR: Record<string, string> = {
  done: '#22c55e',
  error: '#ef4444',
  skipped: '#94a3b8',
};

const VERDICT_COLORS: Record<string, string> = {
  validated: '#22c55e',
  corrected: '#f59e0b',
  flagged: '#ef4444',
};

export default function InvestigationTimeline() {
  const { state } = useInvestigation();

  if (!state.question && !state.isRunning && state.steps.length === 0) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyIcon}>🔍</div>
        <p style={styles.emptyText}>Submit an investigation to see the live pipeline trace</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>Investigation Timeline</span>
        {state.isRunning && <span style={styles.spinner}>⟳</span>}
      </div>

      {state.question && (
        <div style={styles.questionBox}>
          <span style={styles.questionLabel}>QUERY</span>
          <p style={styles.questionText}>{state.question}</p>
          {state.wellId && <span style={styles.wellBadge}>{state.wellId}</span>}
        </div>
      )}

      <div style={styles.stepList}>
        {state.steps.map((s, i) => (
          <div key={i} style={styles.stepRow}>
            <span style={{ ...styles.stepIcon, color: STATUS_COLOR[s.status] || '#94a3b8' }}>
              {STATUS_ICON[s.status] || '○'}
            </span>
            <div style={styles.stepContent}>
              <span style={styles.stepLabel}>{STEP_LABELS[s.step] || s.step}</span>
              {s.detail && <span style={styles.stepDetail}>{s.detail}</span>}
            </div>
          </div>
        ))}
        {state.isRunning && (
          <div style={styles.stepRow}>
            <span style={{ ...styles.stepIcon, color: '#60a5fa' }}>◌</span>
            <span style={styles.stepLabel}>Running…</span>
          </div>
        )}
      </div>

      {state.verdict && (
        <div style={{ ...styles.verdictBox, borderColor: VERDICT_COLORS[state.verdict.status as string] || '#64748b' }}>
          <span style={{ ...styles.verdictBadge, background: VERDICT_COLORS[state.verdict.status as string] || '#64748b' }}>
            {(state.verdict.status as string)?.toUpperCase()}
          </span>
          <p style={styles.verdictText}>{state.verdict.explanation as string}</p>
        </div>
      )}

      {state.answerText && (
        <div style={styles.answerBox}>
          <span style={styles.answerLabel}>RECOMMENDATION</span>
          <p style={styles.answerText}>{state.answerText}</p>
          {state.modelUsed && (
            <span style={styles.modelBadge}>via {state.modelUsed}</span>
          )}
        </div>
      )}

      {state.error && (
        <div style={styles.errorBox}>⚠ {state.error}</div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflowY: 'auto' },
  header: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: 1 },
  spinner: { fontSize: 16, color: '#60a5fa', animation: 'spin 1s linear infinite' },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, opacity: 0.5 },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: '#94a3b8', fontSize: 13, textAlign: 'center' },
  questionBox: { background: 'rgba(99,102,241,0.12)', borderRadius: 8, padding: '10px 14px', border: '1px solid rgba(99,102,241,0.3)' },
  questionLabel: { fontSize: 10, fontWeight: 700, color: '#818cf8', letterSpacing: 1 },
  questionText: { margin: '4px 0', color: '#e2e8f0', fontSize: 13 },
  wellBadge: { fontSize: 11, background: 'rgba(99,102,241,0.25)', color: '#a5b4fc', borderRadius: 4, padding: '2px 8px' },
  stepList: { display: 'flex', flexDirection: 'column', gap: 6 },
  stepRow: { display: 'flex', alignItems: 'flex-start', gap: 10 },
  stepIcon: { fontSize: 14, fontWeight: 700, minWidth: 16, marginTop: 1 },
  stepContent: { display: 'flex', flexDirection: 'column', gap: 2 },
  stepLabel: { fontSize: 13, color: '#cbd5e1' },
  stepDetail: { fontSize: 11, color: '#64748b', fontFamily: 'monospace' },
  verdictBox: { borderRadius: 8, border: '1px solid', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  verdictBadge: { fontSize: 10, fontWeight: 700, color: '#fff', borderRadius: 4, padding: '2px 8px', alignSelf: 'flex-start' },
  verdictText: { margin: 0, fontSize: 12, color: '#94a3b8' },
  answerBox: { background: 'rgba(15,23,42,0.6)', borderRadius: 8, padding: '12px 14px', border: '1px solid rgba(51,65,85,0.6)' },
  answerLabel: { fontSize: 10, fontWeight: 700, color: '#94a3b8', letterSpacing: 1 },
  answerText: { margin: '6px 0', color: '#e2e8f0', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  modelBadge: { fontSize: 11, color: '#64748b' },
  errorBox: { background: 'rgba(239,68,68,0.12)', borderRadius: 6, padding: '8px 12px', color: '#fca5a5', fontSize: 13 },
};
