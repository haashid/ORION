'use client';

import React from 'react';

export type VerdictStatus = 'validated' | 'corrected' | 'flagged';

const VERDICT_META: Record<VerdictStatus, { label: string; color: string; bg: string; border: string }> = {
  validated: { label: 'VALIDATED', color: 'var(--orion-green)', bg: 'var(--orion-green-dim)', border: 'var(--orion-green)' },
  corrected: { label: 'CORRECTED', color: 'var(--orion-amber)', bg: 'var(--orion-amber-dim)', border: 'var(--orion-amber)' },
  flagged: { label: 'FLAGGED', color: 'var(--orion-flagged)', bg: 'var(--orion-flagged-dim)', border: 'var(--orion-flagged)' },
};

interface VerdictBadgeProps {
  status?: string | null;
  compact?: boolean;
  title?: string;
}

export function getVerdictMeta(status?: string | null) {
  return VERDICT_META[(status as VerdictStatus) || 'validated'] ?? VERDICT_META.flagged;
}

export default function VerdictBadge({ status, compact = false, title }: VerdictBadgeProps) {
  const meta = getVerdictMeta(status);

  return (
    <span
      title={title ?? `Physics verdict: ${meta.label.toLowerCase()}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: compact ? 20 : 24,
        padding: compact ? '2px 9px' : '4px 12px',
        borderRadius: 9999,
        border: `1px solid ${meta.border}`,
        background: meta.bg,
        color: meta.color,
        fontFamily: 'var(--orion-font-mono)',
        fontSize: compact ? 10 : 12,
        fontWeight: 700,
        lineHeight: 1,
        letterSpacing: 0,
        whiteSpace: 'nowrap',
        boxShadow: `0 0 0 1px rgba(232,236,238,0.03), 0 8px 24px ${meta.bg}`,
      }}
    >
      {meta.label}
    </span>
  );
}
