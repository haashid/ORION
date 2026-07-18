'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useTranslation } from '../lib/translations';
import { useOrionStore } from '../lib/store';
import { Map, Gauge, Wrench, Settings, Cog, Shield, BarChart3, Cpu, Compass, Scale, FlaskConical, Mic, Monitor, Globe, Archive, Lock, Check, Zap, Hexagon } from 'lucide-react';
import VerdictBadge from './components/VerdictBadge';

// ── 7 agents from actual agent_configs (not invented copy) ─────────────────
const AGENTS = [
  {
    name: 'Exploration Intelligence Agent',
    role: 'Geologists & Geophysicists',
    Icon: Map,
    color: 'var(--orion-data-teal)', /* dataTeal */
    data: ['Geological reports', 'Seismic interpretations', 'GIS layers', 'Prospect evaluations'],
    tools: ['Document retrieval', 'GIS visualization', 'Seismic summarization'],
  },
  {
    name: 'Reservoir Intelligence Agent',
    role: 'Reservoir Engineers',
    Icon: Gauge,
    color: 'var(--orion-data-blue)', /* dataBlue */
    data: ['Well logs (LAS)', 'Production history', 'Core analysis', 'Pressure data'],
    tools: ['Arps decline analysis', 'Material balance', 'Monte Carlo simulation', 'Physics validation'],
    fullyLive: true,
  },
  {
    name: 'Drilling Intelligence Agent',
    role: 'Drilling Engineers',
    Icon: Wrench,
    color: 'var(--orion-data-violet)', /* dataViolet */
    data: ['Drilling programs', 'BHA data', 'Mud logs', 'Drilling performance metrics'],
    tools: ['Drilling risk assessment', 'Well planning support', 'Offset well analysis'],
  },
  {
    name: 'Production Intelligence Agent',
    role: 'Production Engineers',
    Icon: Settings,
    color: 'var(--orion-data-gold)', /* dataGold */
    data: ['SCADA extracts', 'Production rates', 'Flow measurements', 'Well performance history'],
    tools: ['Production optimization', 'Decline curve analysis', 'Well performance monitoring'],
    fullyLive: true,
  },
  {
    name: 'Maintenance Intelligence Agent',
    role: 'Maintenance & Reliability Engineers',
    Icon: Cog,
    color: 'var(--orion-data-slate)', /* dataSlate */
    data: ['Equipment history', 'Vibration/temperature data', 'Work orders', 'Failure records'],
    tools: ['Predictive maintenance', 'Failure probability estimation', 'RUL analysis', 'Root cause analysis'],
  },
  {
    name: 'HSE & Environmental Intelligence Agent',
    role: 'HSE Officers & Environmental Teams',
    Icon: Shield,
    color: 'var(--orion-data-coral)', /* dataCoral */
    data: ['Incident reports', 'Environmental monitoring', 'Drone inspection findings', 'Compliance events'],
    tools: ['Safety risk assessment', 'Environmental compliance', 'Incident analysis', 'Alert generation'],
  },
  {
    name: 'Executive Intelligence Agent',
    role: 'Asset Managers & Executives',
    Icon: BarChart3,
    color: 'var(--orion-data-teal)', /* dataTeal - repeated */
    data: ['Aggregated KPIs', 'Financial summaries', 'Production dashboards', 'Risk reports'],
    tools: ['Executive dashboard', 'Scenario analysis', 'KPI monitoring', 'Strategic decision support'],
  },
];

export default function LandingPage() {
  const { lang } = useOrionStore();
  const t = useTranslation(lang);

  return (
    <div style={styles.page}>
      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav style={styles.nav}>
        <div style={styles.brand}>
          <Hexagon size={22} strokeWidth={2} style={{ color: 'var(--orion-indigo)', fill: 'var(--orion-indigo)', fillOpacity: 0.15 }} />
          <span style={styles.brandName}>ORION</span>
        </div>
        <Link href="/login" style={styles.loginBtn} id="nav-login-btn">
          {t('landing.login')}
        </Link>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section style={styles.hero} className="orion-hero-bg">
        <motion.div 
          style={styles.heroContent}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <div style={styles.heroBadge}>{t('landing.badge')}</div>
          <h1 style={styles.heroTitle}>
            ORION
          </h1>
          <p style={styles.heroTagline}>
            {t('landing.tagline')}
          </p>
          <p style={styles.heroDesc}>
            {t('landing.desc')}
          </p>
          <div style={styles.heroCTAs}>
            <Link href="/login" style={styles.heroCtaPrimary} id="hero-login-btn">
              {t('landing.cta_primary')}
            </Link>
            <a href="#physics" style={styles.heroCtaSecondary}>
              {t('landing.cta_secondary')}
            </a>
          </div>
        </motion.div>

        {/* Decorative panel mockup */}
        <div style={styles.heroPanel} aria-hidden="true">
          <div style={styles.heroPanelHeader}>
            <span style={styles.heroPanelDot} />
            <span style={{ ...styles.heroPanelDot, background: 'var(--orion-data-gold)' }} />
            <span style={{ ...styles.heroPanelDot, background: 'var(--orion-data-teal)' }} />
            <span style={styles.heroPanelTitle}>{t('landing.panel_title')}</span>
          </div>
          {[
          { icon: Check, text: 'Investigation Started' },
          { icon: Check, text: 'Identifying Engineering Domain' },
          { icon: Check, text: 'Loading Production History' },
          { icon: Check, text: 'Running Arps Decline Analysis' },
          { icon: Check, text: 'Executing Monte Carlo Simulation' },
          { icon: Zap, text: 'CORRECTED · LLM claim 12,000 bbl/day outside P10–P90 range', isCorrected: true },
          { icon: Check, text: 'Recommendation Ready' },
        ].map((step, i) => (
            <div key={i} style={{
              ...styles.heroPanelStep,
              color: step.isCorrected ? 'var(--orion-amber)' : 'var(--orion-green)',
              fontWeight: step.isCorrected ? 700 : 400,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <step.icon size={11} strokeWidth={3} />
              {step.text}
            </div>
          ))}
          <div style={styles.heroPanelVerdict}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <VerdictBadge status="corrected" compact />
              <span>Physics P50: 1,298.6 bbl/day · Model: llama3:8b-instruct</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Physics validation section ──────────────────────────────────── */}
      <section style={styles.section} id="physics">
        <div style={styles.sectionInner}>
          <div style={styles.sectionBadge}>{t('landing.physics_badge')}</div>
          <h2 style={styles.sectionTitle}>{t('landing.physics_title')}</h2>
          <p style={styles.sectionDesc}>
            {t('landing.physics_desc')}
          </p>

          <div style={styles.physicsSteps}>
            {[
              { n: '01', title: 'LLM generates a claim', desc: 'The foundation model produces a quantitative engineering estimate — e.g., "production rate ≈ 12,000 bbl/day."', Icon: Cpu },
              { n: '02', title: 'Physics engine fits the real data', desc: 'A separate deterministic Python engine fits an Arps hyperbolic decline curve against the well\'s actual production history from the Volve dataset.', Icon: Compass },
              { n: '03', title: 'Monte Carlo generates P10/P50/P90', desc: '2,000 simulations over parameter uncertainty produce confidence bands. This is not AI speculation — it is numerical simulation.', Icon: BarChart3 },
              { n: '04', title: 'Verdict: validated, corrected, or flagged', desc: 'If the LLM\'s claim falls within P10–P90, it is marked VALIDATED. If not, the physics-based P50 replaces it, marked CORRECTED. The engineer sees both numbers and the explanation.', Icon: Scale },
            ].map((step) => (
              <div key={step.n} style={styles.physicsStep}>
                <div style={styles.physicsStepNum}>{step.n}</div>
                <div style={styles.physicsStepIcon}><step.Icon size={24} strokeWidth={1.5} /></div>
                <div style={styles.physicsStepTitle}>{step.title}</div>
                <p style={styles.physicsStepDesc}>{step.desc}</p>
              </div>
            ))}
          </div>

          <div style={styles.physicsNote}>
            The LLM never overrides physics. Physics always overrides the LLM. This applies across all interaction modes — chat, Investigation Mode, and Voice Copilot — regardless of which of the seven agents or which language (English/Arabic) is being used.
          </div>
        </div>
      </section>

      {/* ── Agents section ──────────────────────────────────────────────── */}
      <section style={styles.sectionDark} id="agents">
        <div style={styles.sectionInner}>
          <div style={styles.sectionBadge}>{t('landing.agents_badge')}</div>
          <h2 style={styles.sectionTitle}>{t('landing.agents_title')}</h2>
          <p style={styles.sectionDesc}>
            {t('landing.agents_desc')}
          </p>

          <div style={styles.agentsGrid}>
            {AGENTS.map((agent) => (
              <div
                key={agent.name}
                style={{
                  ...styles.agentCard,
                  borderColor: `color-mix(in srgb, ${agent.color} 20%, transparent)`,
                }}
              >
                <div style={styles.agentCardHeader}>
                  <span style={{ ...styles.agentIcon, background: `color-mix(in srgb, ${agent.color} 10%, transparent)`, color: agent.color }}>
                    <agent.Icon size={20} strokeWidth={1.5} />
                  </span>
                  <div>
                    <div style={styles.agentName}>{agent.name}</div>
                    <div style={styles.agentRole}>{agent.role}</div>
                  </div>
                  {agent.fullyLive && (
                    <span style={styles.liveTag}>● LIVE</span>
                  )}
                </div>
                <div style={styles.agentDataList}>
                  {agent.data.map((d) => (
                    <span key={d} style={{ ...styles.dataTag, borderColor: `color-mix(in srgb, ${agent.color} 20%, transparent)`, color: agent.color }}>
                      {d}
                    </span>
                  ))}
                </div>
                <div style={styles.agentTools}>
                  {agent.tools.map((t) => (
                    <span key={t} style={styles.toolTag}><Cog size={10} strokeWidth={2} style={{ marginRight: 4, verticalAlign: 'middle' }} />{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={styles.agentsNote}>
            ● LIVE = fully wired end-to-end including Investigation Mode, Voice Copilot, physics validation, and Mission Control. All seven agents support the working /ask chat interface and RBAC-scoped Enterprise Knowledge Vault.
          </div>
        </div>
      </section>

      {/* ── Capabilities grid ───────────────────────────────────────────── */}
      <section style={styles.section} id="capabilities">
        <div style={styles.sectionInner}>
          <h2 style={styles.sectionTitle}>{t('landing.cap_title')}</h2>
          <div style={styles.capGrid}>
            {[
              { Icon: FlaskConical, title: 'Investigation Mode', desc: 'Streamed, step-by-step autonomous investigation with live SSE pipeline trace. Each step appears as it completes.' },
              { Icon: Mic, title: 'Voice Copilot', desc: 'Push-to-talk in English or Arabic. Whisper.cpp transcription, Piper TTS response. Same physics validation pipeline as typed queries.' },
              { Icon: Monitor, title: 'Command Center', desc: 'Synchronized 4-panel layout: Reasoning Trace, Production Chart, Mission Control map, and Investigation Timeline — all driven by one shared state.' },
              { Icon: Globe, title: 'Mission Control', desc: 'CesiumJS geospatial view. Investigation automatically flies the camera to the referenced well. Drone-finding markers colored by severity.' },
              { Icon: Archive, title: 'Enterprise Knowledge Vault', desc: 'Department/project/well-organized, version-controlled, semantically searchable. AI-suggested filing, one-click approval. Auto-generates Lessons Learned from every investigation.' },
              { Icon: Lock, title: 'RBAC at the Data Layer', desc: 'Seven role-scoped agents. Restricted data is unreachable at retrieval — not just hidden in the UI. A compromised frontend cannot bypass data boundaries.' },
            ].map((cap) => (
              <div key={cap.title} style={styles.capCard}>
                <div style={styles.capIcon}><cap.Icon size={28} strokeWidth={1.5} /></div>
                <div style={styles.capTitle}>{cap.title}</div>
                <p style={styles.capDesc}>{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <section style={styles.ctaSection} className="orion-hero-bg">
        <div style={styles.ctaInner}>
          <h2 style={styles.ctaTitle}>{t('landing.ready_title')}</h2>
          <p style={styles.ctaDesc}>{t('landing.ready_desc')}</p>
          <Link href="/login" style={styles.ctaBtn} id="cta-login-btn">
            {t('landing.ready_btn')}
          </Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <span style={styles.footerBrand}><Hexagon size={12} strokeWidth={2} style={{ color: 'var(--orion-indigo)', marginRight: 6, verticalAlign: 'middle' }} />ORION</span>
          <span style={styles.footerDesc}>Engineering Decision Intelligence Platform · Equinor Volve dataset · Zero cloud spend · Self-hosted</span>
          <span style={styles.footerTech}>FastAPI · Next.js · Llama 3 8B · CesiumJS · PostgreSQL · ChromaDB</span>
        </div>
      </footer>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: 'var(--orion-midnight)',
    color: 'var(--orion-text-primary)',
    fontFamily: "'Inter', system-ui, sans-serif",
  },

  // Nav
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 40px',
    borderBottom: '1px solid var(--orion-border)',
    background: 'var(--orion-bg-panel)',
    backdropFilter: 'blur(12px)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  brand: { display: 'flex', alignItems: 'center', gap: 10 },
  brandName: { fontSize: 18, fontWeight: 900, color: 'var(--orion-text-primary)', letterSpacing: '0.15em' },
  loginBtn: {
    padding: '8px 20px',
    borderRadius: 8,
    background: 'linear-gradient(135deg, var(--orion-indigo), var(--orion-indigo-light))',
    color: '#fff',
    fontSize: 13,
    fontWeight: 700,
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s',
    textDecoration: 'none',
  },

  // Hero
  hero: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 40,
    padding: '80px 40px',
    minHeight: '80vh',
    position: 'relative',
    flexWrap: 'wrap',
  },
  heroContent: {
    flex: '1 1 420px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    maxWidth: 560,
  },
  heroBadge: {
    fontSize: 11,
    fontWeight: 700,
    color: 'var(--orion-indigo)',
    background: 'var(--orion-indigo-dim)',
    border: '1px solid var(--orion-indigo-border)',
    borderRadius: 20,
    padding: '4px 14px',
    alignSelf: 'flex-start',
    letterSpacing: '0.07em',
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 'clamp(56px, 8vw, 96px)',
    fontWeight: 900,
    color: 'var(--orion-text-primary)',
    letterSpacing: '0.12em',
    lineHeight: 1,
    background: 'linear-gradient(135deg, var(--orion-text-primary) 0%, var(--orion-indigo-light) 60%, var(--orion-indigo) 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    margin: 0,
  },
  heroTagline: {
    fontSize: 18,
    color: 'var(--orion-text-secondary)',
    lineHeight: 1.4,
    fontWeight: 500,
  },
  heroDesc: {
    fontSize: 15,
    color: 'var(--orion-text-muted)',
    lineHeight: 1.7,
  },
  heroCTAs: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  heroCtaPrimary: {
    padding: '12px 28px',
    borderRadius: 10,
    background: 'linear-gradient(135deg, var(--orion-indigo), var(--orion-indigo-light))',
    color: '#fff',
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'none',
    border: 'none',
    boxShadow: '0 4px 20px var(--orion-shadow-glow)',
    transition: 'all 0.2s',
  },
  heroCtaSecondary: {
    padding: '12px 20px',
    borderRadius: 10,
    background: 'transparent',
    color: 'var(--orion-text-secondary)',
    fontSize: 14,
    fontWeight: 600,
    textDecoration: 'none',
    border: '1px solid var(--orion-border)',
    transition: 'all 0.15s',
  },

  // Hero panel (decorative)
  heroPanel: {
    flex: '0 1 380px',
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderTopColor: 'var(--glass-border-top)',
    borderRadius: 14,
    padding: '20px',
    fontFamily: "'Space Mono', monospace",
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
    boxShadow: 'var(--glass-shadow)',
  },
  heroPanelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottom: '1px solid var(--orion-border)',
  },
  heroPanelDot: { width: 10, height: 10, borderRadius: '50%', background: 'var(--orion-data-coral)', flexShrink: 0 },
  heroPanelTitle: { marginLeft: 4, fontSize: 10, color: 'var(--orion-text-secondary)', letterSpacing: '0.05em' },
  heroPanelStep: { fontSize: 11, padding: '3px 0', lineHeight: 1.4 },
  heroPanelVerdict: {
    marginTop: 10,
    paddingTop: 10,
    borderTop: '1px solid var(--orion-border)',
    fontSize: 10,
    color: 'var(--orion-indigo-light)',
    fontFamily: "'Space Mono', monospace",
  },

  // Section
  section: {
    padding: '80px 40px',
    background: 'var(--orion-midnight)',
  },
  sectionDark: {
    padding: '80px 40px',
    background: 'var(--orion-slate-700)',
  },
  sectionInner: { maxWidth: 1100, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 },
  sectionBadge: {
    fontSize: 11,
    fontWeight: 700,
    color: 'var(--orion-indigo)',
    background: 'var(--orion-indigo-dim)',
    border: '1px solid var(--orion-indigo-border)',
    borderRadius: 20,
    padding: '4px 14px',
    alignSelf: 'flex-start',
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
  },
  sectionTitle: {
    fontSize: 'clamp(22px, 3vw, 34px)',
    fontWeight: 800,
    color: 'var(--orion-text-primary)',
    lineHeight: 1.25,
    margin: 0,
  },
  sectionDesc: { fontSize: 15, color: 'var(--orion-text-secondary)', lineHeight: 1.7, maxWidth: 720 },

  // Physics steps
  physicsSteps: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 16,
  },
  physicsStep: {
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderTopColor: 'var(--glass-border-top)',
    borderRadius: 12,
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    position: 'relative',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
  },
  physicsStepNum: {
    position: 'absolute',
    top: 16,
    right: 16,
    fontSize: 11,
    fontWeight: 900,
    color: 'rgba(20, 241, 149, 0.3)',
    fontFamily: "'Space Mono', monospace",
  },
  physicsStepIcon: { fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  physicsStepTitle: { fontSize: 14, fontWeight: 700, color: 'var(--orion-text-primary)', lineHeight: 1.3 },
  physicsStepDesc: { fontSize: 12, color: 'var(--orion-text-secondary)', lineHeight: 1.6, margin: 0 },
  physicsNote: {
    background: 'var(--orion-indigo-dim)',
    border: '1px solid var(--orion-indigo-border)',
    borderRadius: 10,
    padding: '14px 18px',
    fontSize: 13,
    color: 'var(--orion-text-secondary)',
    lineHeight: 1.7,
    fontStyle: 'italic',
  },

  // Agents grid
  agentsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: 14,
  },
  agentCard: {
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderTopColor: 'var(--glass-border-top)',
    borderRadius: 12,
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    transition: 'transform 0.15s',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
  },
  agentCardHeader: { display: 'flex', alignItems: 'flex-start', gap: 12 },
  agentIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 20,
    flexShrink: 0,
  },
  agentName: { fontSize: 13, fontWeight: 700, color: 'var(--orion-text-primary)', lineHeight: 1.3 },
  agentRole: { fontSize: 11, color: 'var(--orion-text-secondary)', marginTop: 2 },
  liveTag: {
    marginLeft: 'auto',
    fontSize: 9,
    fontWeight: 800,
    color: 'var(--orion-green)',
    background: 'rgba(34,197,94,0.12)',
    border: '1px solid rgba(142, 182, 155, 0.3)',
    borderRadius: 4,
    padding: '2px 6px',
    letterSpacing: '0.05em',
    whiteSpace: 'nowrap',
  },
  agentDataList: { display: 'flex', flexWrap: 'wrap', gap: 4 },
  dataTag: {
    fontSize: 10,
    border: '1px solid',
    borderRadius: 4,
    padding: '2px 6px',
  },
  agentTools: { display: 'flex', flexDirection: 'column', gap: 3 },
  toolTag: { fontSize: 10, color: 'var(--orion-text-muted)' },
  agentsNote: {
    fontSize: 12,
    color: 'var(--orion-text-muted)',
    borderTop: '1px solid var(--orion-border)',
    paddingTop: 14,
    lineHeight: 1.6,
  },

  // Capabilities
  capGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 14,
  },
  capCard: {
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderTopColor: 'var(--glass-border-top)',
    borderRadius: 12,
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    transition: 'border-color 0.15s',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
  },
  capIcon: { fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  capTitle: { fontSize: 14, fontWeight: 700, color: 'var(--orion-text-primary)' },
  capDesc: { fontSize: 12, color: 'var(--orion-text-secondary)', lineHeight: 1.6, margin: 0 },

  // CTA section
  ctaSection: {
    padding: '80px 40px',
    position: 'relative',
    textAlign: 'center',
  },
  ctaInner: {
    maxWidth: 600,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    position: 'relative',
    zIndex: 1,
  },
  ctaTitle: { fontSize: 'clamp(24px, 4vw, 40px)', fontWeight: 800, color: 'var(--orion-text-primary)', margin: 0 },
  ctaDesc: { fontSize: 15, color: 'var(--orion-text-secondary)', lineHeight: 1.6 },
  ctaBtn: {
    padding: '14px 32px',
    borderRadius: 10,
    background: 'linear-gradient(135deg, var(--orion-slate-300), var(--orion-indigo))',
    color: '#051F20',
    fontSize: 15,
    fontWeight: 700,
    textDecoration: 'none',
    boxShadow: '0 4px 24px var(--orion-shadow-glow)',
    transition: 'all 0.2s',
  },

  // Footer
  footer: {
    borderTop: '1px solid var(--orion-border)',
    padding: '24px 40px',
    background: 'var(--orion-slate)',
  },
  footerInner: {
    maxWidth: 1100,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  footerBrand: { fontSize: 14, fontWeight: 800, color: 'var(--orion-indigo)', letterSpacing: '0.1em' },
  footerDesc: { fontSize: 11, color: 'var(--orion-text-secondary)' },
  footerTech: { fontSize: 10, color: 'var(--orion-text-muted)', marginTop: 2 },
};
