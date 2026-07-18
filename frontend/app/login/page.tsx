'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ROLE_DASHBOARD } from '../../lib/auth';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';
import { motion } from 'framer-motion';
import { Hexagon, AlertTriangle, Loader, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useOrionStore();
  const t = useTranslation(lang);
  const { auth, login, loading } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (!loading && auth.isAuthenticated && auth.role) {
      router.replace('/home');
    }
  }, [loading, auth.isAuthenticated, auth.role, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const resp = await login(username.trim(), password.trim());
      router.push('/home');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed. Check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  // Demo credential hints
  const DEMO_CREDS = [
    { user: 'reservoir_engineer_user', pass: 'reservoir_engineer_user_pass', label: t('role.reservoir') },
    { user: 'production_engineer_user', pass: 'production_engineer_user_pass', label: t('role.production') },
    { user: 'hse_officer_user', pass: 'hse_officer_user_pass', label: t('role.hse') },
    { user: 'orion_admin', pass: 'orion_admin_pass', label: t('role.admin') },
  ];

  const fillCreds = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  return (
    <div style={styles.page} className="orion-hero-bg">
      {/* Background grid overlay handled by orion-hero-bg CSS class */}

      <div style={styles.container}>
        {/* Brand */}
        <div style={styles.brand}>
          <Hexagon size={26} strokeWidth={2} style={{ color: 'var(--orion-indigo)', fill: 'var(--orion-indigo)', fillOpacity: 0.15 }} />
          <div>
            <div style={styles.brandName}>ORION</div>
            <div style={styles.brandSub}>Engineering Decision Intelligence</div>
          </div>
        </div>

        {/* Card */}
        <motion.div 
          style={styles.card}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
        >
          <div style={styles.cardHeader}>
            <h1 style={styles.cardTitle}>{t('login.title')}</h1>
            <p style={styles.cardDesc}>{t('login.subtitle')}</p>
          </div>

          {/* Error */}
          {error && (
            <div style={styles.errorBanner} id="login-error" role="alert">
              <AlertTriangle size={14} strokeWidth={1.5} style={{ color: 'var(--orion-red)', flexShrink: 0 }} />
              <span style={styles.errorText}>{error}</span>
            </div>
          )}

          {/* Form */}
          <form style={styles.form} onSubmit={handleSubmit} id="login-form">
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="login-username">{t('login.username')}</label>
              <input
                id="login-username"
                style={{
                  ...styles.input,
                  borderColor: error ? 'var(--orion-red)' : 'var(--orion-border)',
                }}
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(null); }}
                placeholder="e.g. reservoir_engineer_user"
                disabled={submitting}
                autoFocus
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="login-password">{t('login.password')}</label>
              <div style={styles.passwordRow}>
                <input
                  id="login-password"
                  style={{
                    ...styles.input,
                    flex: 1,
                    borderColor: error ? 'var(--orion-red)' : 'var(--orion-border)',
                  }}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder="••••••••"
                  disabled={submitting}
                />
                <button
                  type="button"
                  style={styles.showPwdBtn}
                  onClick={() => setShowPassword((s) => !s)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              style={{
                ...styles.submitBtn,
                opacity: submitting ? 0.7 : 1,
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
              disabled={submitting}
            >
              {submitting ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                  <Loader size={14} strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }} />
                  {t('login.authenticating')}
                </span>
              ) : (
                t('login.access_button')
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div style={styles.demoCreds}>
            <div style={styles.demoCredsTitle}>{t('login.demo_creds')}</div>
            <div style={styles.demoCredsGrid}>
              {DEMO_CREDS.map((c) => (
                <button
                  key={c.user}
                  id={`demo-cred-${c.user}`}
                  style={styles.demoCredBtn}
                  type="button"
                  onClick={() => fillCreds(c.user, c.pass)}
                  title={`${c.user} / ${c.pass}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <p style={styles.demoCredsNote}>
              {t('login.demo_note').split('<username>_pass').map((part, i, arr) => 
                <React.Fragment key={i}>
                  {part}
                  {i < arr.length - 1 && <code style={styles.code}>&lt;username&gt;_pass</code>}
                </React.Fragment>
              )}
            </p>
          </div>
        </motion.div>

        {/* Back to landing */}
        <a href="/" style={styles.backLink}>{t('login.back_home')}</a>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    position: 'relative',
  },
  container: {
    width: '100%',
    maxWidth: 440,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 24,
    position: 'relative',
    zIndex: 1,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  brandName: { fontSize: 20, fontWeight: 900, color: 'var(--orion-text-primary)', letterSpacing: '0.15em' },
  brandSub: { fontSize: 10, color: 'var(--orion-text-secondary)', letterSpacing: '0.06em' },

  card: {
    width: '100%',
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderTopColor: 'var(--glass-border-top)',
    borderRadius: 16,
    padding: '28px 28px 24px',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
    boxShadow: 'var(--glass-shadow)',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  cardHeader: { display: 'flex', flexDirection: 'column', gap: 6 },
  cardTitle: { fontSize: 22, fontWeight: 800, color: 'var(--orion-text-primary)', margin: 0 },
  cardDesc: { fontSize: 13, color: 'var(--orion-text-secondary)', lineHeight: 1.5, margin: 0 },

  errorBanner: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    background: 'var(--orion-red-dim)',
    border: '1px solid var(--orion-red)',
    borderRadius: 8,
    padding: '10px 14px',
    animation: 'fade-in 0.2s ease',
  },
  errorIcon: { color: 'var(--orion-red)', fontSize: 14, flexShrink: 0 },
  errorText: { fontSize: 13, color: 'var(--orion-red)', lineHeight: 1.4 },

  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: 'var(--orion-text-muted)', letterSpacing: '0.04em' },
  input: {
    padding: '10px 14px',
    borderRadius: 8,
    background: 'var(--orion-bg-input)',
    border: '1px solid',
    color: 'var(--orion-text-primary)',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    width: '100%',
  },
  passwordRow: { display: 'flex', gap: 8 },
  showPwdBtn: {
    flexShrink: 0,
    width: 40,
    height: 40,
    borderRadius: 8,
    border: '1px solid var(--orion-border)',
    background: 'var(--orion-bg-input)',
    color: 'var(--orion-text-muted)',
    fontSize: 16,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    padding: '12px',
    borderRadius: 8,
    border: 'none',
    background: 'linear-gradient(135deg, var(--orion-slate-300), var(--orion-indigo))',
    color: '#051F20',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
    boxShadow: '0 2px 12px var(--orion-shadow-glow)',
    marginTop: 4,
  },

  demoCreds: {
    borderTop: '1px solid var(--orion-border)',
    paddingTop: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  demoCredsTitle: { fontSize: 10, fontWeight: 700, color: 'var(--orion-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' },
  demoCredsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 },
  demoCredBtn: {
    padding: '7px 10px',
    borderRadius: 6,
    border: '1px solid var(--orion-border)',
    background: 'var(--orion-bg-input)',
    color: 'var(--orion-text-secondary)',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.12s',
    textAlign: 'center' as const,
  },
  demoCredsNote: { fontSize: 10, color: 'var(--orion-text-muted)', lineHeight: 1.5, margin: 0 },
  code: {
    fontFamily: "var(--orion-font-mono)",
    fontSize: 10,
    background: 'var(--orion-bg-card)',
    borderRadius: 3,
    padding: '0 4px',
    color: 'var(--orion-text-secondary)',
  },

  backLink: {
    fontSize: 12,
    color: 'var(--orion-text-secondary)',
    textDecoration: 'none',
    transition: 'color 0.15s',
  },
};
