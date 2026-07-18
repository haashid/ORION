'use client';

import React from 'react';
import { Cog, Lock } from 'lucide-react';

interface ComingOnlineBadgeProps {
  featureName: string;
  reason?: string;
  children?: React.ReactNode;
}

/**
 * ComingOnlineBadge — wraps a panel that isn't yet wired to the backend for
 * this role. Uses dashed border + amber badge so it's IMMEDIATELY visually
 * distinct from the solid working version on Reservoir/Production dashboards.
 *
 * Design rule: "coming online" ≠ broken ≠ hidden.
 * It is honest, clearly labeled, and never resembles the live controls.
 */
export default function ComingOnlineBadge({ featureName, reason, children }: ComingOnlineBadgeProps) {
  return (
    <div style={styles.wrapper}>
      {/* Header row */}
      <div style={styles.header}>
        <span style={styles.featureName}>{featureName}</span>
        <span style={styles.badge}><Cog size={10} strokeWidth={2.5} style={{ marginRight: 4, verticalAlign: 'middle' }} />COMING ONLINE</span>
      </div>

      {/* Reason */}
      <p style={styles.reason}>
        {reason ?? 'Full backend wiring for this role is in progress. The pipeline runs end-to-end for Reservoir and Production Engineers.'}
      </p>

      {/* Greyed-out children preview (pointer-events: none applied via CSS) */}
      {children && (
        <div style={styles.previewWrapper}>
          <div style={styles.previewOverlay} aria-hidden="true">
            <div style={styles.overlayText}>
              <Lock size={14} strokeWidth={2} style={{ color: 'var(--orion-text-muted)' }} />
              <span style={styles.overlayLabel}>Backend wiring pending</span>
            </div>
          </div>
          <div style={styles.previewChildren}>{children}</div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    border: '1.5px dashed rgba(51,65,85,0.7)',
    borderRadius: 10,
    padding: '14px 16px',
    background: 'rgba(15,23,42,0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  featureName: {
    fontSize: 12,
    fontWeight: 700,
    color: 'var(--orion-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  badge: {
    fontSize: 10,
    fontWeight: 700,
    color: 'var(--orion-data-gold)',
    background: 'rgba(217,164,65,0.12)',
    border: '1px solid rgba(217,164,65,0.3)',
    borderRadius: 4,
    padding: '2px 8px',
    letterSpacing: '0.05em',
    whiteSpace: 'nowrap',
  },
  reason: {
    fontSize: 12,
    color: 'var(--orion-text-secondary)',
    lineHeight: 1.5,
  },
  previewWrapper: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 8,
  },
  previewOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(2,6,23,0.75)',
    backdropFilter: 'blur(2px)',
    zIndex: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  overlayText: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(30,41,59,0.9)',
    border: '1px dashed rgba(51,65,85,0.8)',
    borderRadius: 8,
    padding: '8px 16px',
  },
  overlayIcon: { fontSize: 14 },
  overlayLabel: { fontSize: 11, color: 'var(--orion-text-muted)', fontWeight: 600 },
  previewChildren: {
    opacity: 0.25,
    pointerEvents: 'none',
    userSelect: 'none',
  },
};
