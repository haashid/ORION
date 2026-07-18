'use client';

import React from 'react';

interface StrataEmptyStateProps {
  title: string;
  body: string;
  accent?: string;
}

export default function StrataEmptyState({ title, body, accent }: StrataEmptyStateProps) {
  return (
    <div style={styles.empty}>
      <img src="/assets/hero-strata-bg.png" alt="" aria-hidden="true" style={styles.texture} />
      <div style={styles.content}>
        {accent && <span style={styles.accent}>{accent}</span>}
        <h3 style={styles.title}>{title}</h3>
        <p style={styles.body}>{body}</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  empty: {
    position: 'relative',
    isolation: 'isolate',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 10,
    background: 'var(--orion-midnight)',
  },
  texture: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: 0.24,
    filter: 'saturate(0.86) contrast(1.08)',
    zIndex: -2,
  },
  content: {
    maxWidth: 320,
    padding: '24px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  accent: {
    fontFamily: 'var(--orion-font-mono)',
    fontSize: 10,
    fontWeight: 700,
    color: 'var(--orion-indigo)',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  title: {
    margin: 0,
    fontFamily: 'var(--orion-font-display)',
    fontSize: 16,
    fontWeight: 700,
    color: 'var(--orion-text-primary)',
    lineHeight: 1.2,
  },
  body: {
    margin: 0,
    color: 'var(--orion-text-secondary)',
    fontSize: 12,
    lineHeight: 1.6,
  },
};

