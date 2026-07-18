'use client';

import React from 'react';
import { Check, X, MinusCircle, Loader, Download, Maximize2, AlertTriangle } from 'lucide-react';
import { useInvestigation } from './InvestigationContext';
import StrataEmptyState from './StrataEmptyState';
import VerdictBadge, { getVerdictMeta } from './VerdictBadge';
import ConfidenceGauge from './ConfidenceGauge';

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

const STATUS_ICON: Record<string, React.ReactNode> = {
  done: <Check size={9} strokeWidth={3} />,
  error: <X size={9} strokeWidth={3} />,
  skipped: <MinusCircle size={9} strokeWidth={2} />,
};

export default function InvestigationTimeline() {
  const { state } = useInvestigation();

  if (!state.question && !state.isRunning && state.steps.length === 0) {
    return (
      <StrataEmptyState
        accent="Investigation timeline"
        title="Pipeline idle"
        body="Submit an investigation to watch each retrieval, analysis, and validation step stream in live."
      />
    );
  }

  return (
    <div className="telemetry-panel" style={styles.container}>
      <style>
        {`
          @keyframes gradientSweep {
            0% { background-position: 0% 0%; }
            100% { background-position: 0% 100%; }
          }
          @keyframes nodePulse {
            0% { box-shadow: 0 0 0 0 rgba(142, 182, 155, 0.4); }
            70% { box-shadow: 0 0 0 6px rgba(142, 182, 155, 0); }
            100% { box-shadow: 0 0 0 0 rgba(142, 182, 155, 0); }
          }
          .timeline-line {
            position: absolute;
            left: 11px;
            top: 14px;
            bottom: -14px;
            width: 2px;
            background: linear-gradient(180deg, var(--orion-data-teal) 0%, rgba(46,158,143,0.1) 100%);
            background-size: 100% 200%;
            animation: gradientSweep 2s linear infinite;
            z-index: 0;
          }
        `}
      </style>

      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={styles.headerTitle}>Investigation Timeline</span>
          {state.isRunning && <Loader size={16} strokeWidth={2} style={{ color: 'var(--orion-data-blue)', animation: 'spin 1s linear infinite' }} />}
        </div>
        <div style={styles.panelActions}>
          <button className="action-btn" data-tooltip="Export Timeline" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--orion-text-muted)', display: 'flex', alignItems: 'center', padding: 4, borderRadius: 4 }}><Download size={14} strokeWidth={1.5} /></button>
          <button className="action-btn" data-tooltip="Fullscreen" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--orion-text-muted)', display: 'flex', alignItems: 'center', padding: 4, borderRadius: 4 }}><Maximize2 size={14} strokeWidth={1.5} /></button>
        </div>
      </div>

      {state.question && (
        <div style={styles.questionBox}>
          <span style={styles.questionLabel}>QUERY</span>
          <p style={styles.questionText}>{state.question}</p>
          {state.wellId && <span style={styles.wellBadge}>{state.wellId}</span>}
        </div>
      )}

      <div style={styles.stepList}>
        {state.steps.map((s, i) => {
          const isLast = i === state.steps.length - 1;
          const isActive = state.isRunning && isLast && s.status !== 'done';
          const nodeColor = isActive ? 'var(--orion-accent)' : (s.status === 'done' ? 'var(--orion-data-teal)' : 'var(--orion-text-muted)');
          
          return (
            <div key={i} style={styles.stepRow}>
              {/* Timeline Connector */}
              {!isLast && <div className="timeline-line" />}
              
              <div 
                style={{
                  ...styles.stepNode, 
                  borderColor: nodeColor,
                  background: isActive ? 'var(--orion-bg-panel)' : nodeColor,
                  animation: isActive ? 'nodePulse 1.5s infinite' : 'none',
                }}
              >
                {isActive ? (
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: nodeColor }} />
                ) : (
                  <span style={{ fontSize: 9, color: 'var(--orion-bg-card)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{STATUS_ICON[s.status] || ''}</span>
                )}
              </div>

              <div style={styles.stepContent}>
                <span style={{ ...styles.stepLabel, color: isActive ? 'var(--orion-text-primary)' : 'var(--orion-text-secondary)' }}>
                  {STEP_LABELS[s.step] || s.step}
                </span>
                {s.detail && <span style={styles.stepDetail}>{s.detail}</span>}
              </div>
            </div>
          );
        })}
        {state.isRunning && state.steps.length > 0 && state.steps[state.steps.length - 1].status === 'done' && (
          <div style={styles.stepRow}>
            <div style={{ ...styles.stepNode, borderColor: 'var(--orion-accent)', background: 'var(--orion-bg-panel)', animation: 'nodePulse 1.5s infinite' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--orion-accent)' }} />
            </div>
            <span style={{ ...styles.stepLabel, color: 'var(--orion-text-primary)' }}>Processing Analysis…</span>
          </div>
        )}
      </div>

      {state.verdict && (() => {
        const verdictMeta = getVerdictMeta(state.verdict.status as string);
        return (
          <div style={{ ...styles.verdictBox, borderColor: verdictMeta.border, background: verdictMeta.bg }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <VerdictBadge status={state.verdict.status as string} />
              {(state as any).confidenceScore != null && (
                <ConfidenceGauge score={(state as any).confidenceScore} size={28} showLabel={true} />
              )}
            </div>
            <p style={styles.verdictText}>{state.verdict.explanation as string}</p>
          </div>
        );
      })()}

      {state.answerText && (
        <div style={styles.answerBox}>
          <span style={styles.answerLabel}>RECOMMENDATION</span>
          <p style={styles.answerText}>{state.answerText}</p>
        </div>
      )}

      {state.error && (
        <div style={styles.errorBox}><AlertTriangle size={14} strokeWidth={1.5} style={{ marginRight: 6, flexShrink: 0 }} />{state.error}</div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflowY: 'auto' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, flexShrink: 0 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 },
  spinner: { fontSize: 16, color: 'var(--orion-data-blue)' },
  panelActions: { display: 'flex', gap: 4 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, opacity: 0.5 },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: 'var(--orion-text-muted)', fontSize: 13, textAlign: 'center' },
  questionBox: { background: 'var(--orion-bg-panel)', borderRadius: 8, padding: '10px 14px', border: '1px solid var(--orion-border)' },
  questionLabel: { fontSize: 10, fontWeight: 700, color: 'var(--orion-text-secondary)', letterSpacing: 1 },
  questionText: { margin: '4px 0', color: 'var(--orion-text-primary)', fontSize: 13 },
  wellBadge: { fontSize: 11, background: 'rgba(217, 164, 65, 0.15)', color: 'var(--orion-data-gold)', borderRadius: 4, padding: '2px 8px' },
  stepList: { display: 'flex', flexDirection: 'column', gap: 14, paddingLeft: 4, position: 'relative' },
  stepRow: { display: 'flex', alignItems: 'flex-start', gap: 14, position: 'relative' },
  stepNode: { 
    width: 16, height: 16, borderRadius: '50%', border: '2px solid',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, marginTop: 2, background: 'var(--orion-bg-panel)' 
  },
  stepContent: { display: 'flex', flexDirection: 'column', gap: 2 },
  stepLabel: { fontSize: 13, fontWeight: 500 },
  stepDetail: { fontSize: 11, color: 'var(--orion-text-muted)', fontFamily: 'var(--orion-font-mono)' },
  verdictBox: { borderRadius: 8, border: '1px solid', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 },
  verdictText: { margin: 0, fontSize: 13, color: 'var(--orion-text-primary)' },
  answerBox: { background: 'var(--orion-bg-panel)', borderRadius: 8, padding: '12px 14px', border: '1px solid var(--orion-border)' },
  answerLabel: { fontSize: 10, fontWeight: 700, color: 'var(--orion-text-secondary)', letterSpacing: 1 },
  answerText: { margin: '6px 0', color: 'var(--orion-text-primary)', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  errorBox: { background: 'rgba(228,87,46,0.12)', borderRadius: 6, padding: '8px 12px', color: 'var(--orion-flagged)', fontSize: 13 },
};
