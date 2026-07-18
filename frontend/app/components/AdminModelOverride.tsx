'use client';

import React, { useState } from 'react';

interface AdminModelOverrideProps {
  value: string;
  onChange: (model: string) => void;
}

const MODELS = [
  { value: '',                   label: 'Auto (language default)',   desc: 'English → Llama 3 8B, Arabic → Aya 8B' },
  { value: 'llama3:8b-instruct', label: 'Llama 3 8B Instruct',       desc: 'Force English model for all queries' },
  { value: 'aya:8b',             label: 'Aya 8B',                    desc: 'Force Arabic model for all queries' },
];

/**
 * AdminModelOverride — renders ONLY for admin users (is_admin=true).
 * Sends model_override param with every API call.
 *
 * Security: non-admin override requests are silently ignored server-side
 * (per TDD §4.4). This component is not rendered for non-admins — it's
 * not just hidden in CSS, it's not mounted in the DOM at all.
 */
export default function AdminModelOverride({ value, onChange }: AdminModelOverrideProps) {
  const [open, setOpen] = useState(false);
  const current = MODELS.find((m) => m.value === value) ?? MODELS[0];

  return (
    <div style={styles.container} id="admin-model-override">
      <div style={styles.header}>
        <span style={styles.badge}>⚙ ADMIN</span>
        <span style={styles.label}>Model Override</span>
      </div>

      <div style={styles.selectorRow}>
        <button
          style={styles.selector}
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          id="admin-model-selector-btn"
        >
          <span style={styles.modelName}>{current.label}</span>
          <span style={styles.chevron}>{open ? '▲' : '▼'}</span>
        </button>
      </div>

      <p style={styles.desc}>{current.desc}</p>

      {open && (
        <div style={styles.dropdown} role="listbox">
          {MODELS.map((m) => (
            <button
              key={m.value || 'auto'}
              id={`model-option-${m.value || 'auto'}`}
              role="option"
              aria-selected={m.value === value}
              style={{
                ...styles.option,
                background: m.value === value ? 'var(--orion-indigo-dim)' : 'transparent',
                borderColor: m.value === value ? 'rgba(99,102,241,0.4)' : 'transparent',
              }}
              onClick={() => {
                onChange(m.value);
                setOpen(false);
              }}
            >
              <div style={styles.optionName}>{m.label}</div>
              <div style={styles.optionDesc}>{m.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    background: 'rgba(217,164,65,0.06)',
    border: '1px solid rgba(217,164,65,0.25)',
    borderRadius: 8,
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    position: 'relative',
  },
  header: { display: 'flex', alignItems: 'center', gap: 6 },
  badge: {
    fontSize: 9,
    fontWeight: 800,
    color: 'var(--orion-data-gold)',
    background: 'rgba(217,164,65,0.15)',
    borderRadius: 3,
    padding: '1px 5px',
    letterSpacing: '0.06em',
  },
  label: { fontSize: 11, color: 'var(--orion-text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' },
  selectorRow: { display: 'flex', gap: 6 },
  selector: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(245,158,11,0.3)',
    borderRadius: 6,
    padding: '6px 10px',
    color: 'var(--orion-text-primary)',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  modelName: { fontSize: 12, fontWeight: 600 },
  chevron: { fontSize: 10, color: 'var(--orion-text-muted)' },
  desc: { fontSize: 11, color: 'var(--orion-text-muted)', lineHeight: 1.4 },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 200,
    background: 'var(--orion-bg-app)',
    border: '1px solid rgba(51,65,85,0.8)',
    borderRadius: 8,
    overflow: 'hidden',
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    marginTop: 4,
  },
  option: {
    width: '100%',
    padding: '9px 12px',
    textAlign: 'left',
    border: '1px solid transparent',
    cursor: 'pointer',
    transition: 'background 0.1s',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  optionName: { fontSize: 12, color: 'var(--orion-text-primary)', fontWeight: 600 },
  optionDesc: { fontSize: 11, color: 'var(--orion-text-muted)' },
};
