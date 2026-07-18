'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Moon, Sun, User, Shield, Palette, Bell, Activity, Key, LogOut, ChevronRight, CheckCircle2 } from 'lucide-react';
import AdminModelOverride from '../components/AdminModelOverride';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';
import { getMe } from '../../lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const { theme, toggleTheme, lang } = useOrionStore();
  const t = useTranslation(lang);
  const [modelOverride, setModelOverride] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [profileData, setProfileData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);

  // For transition animations
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
    setIsAdmin(localStorage.getItem('orion_is_admin') === 'true');
    setUsername(localStorage.getItem('orion_username') || 'Unknown User');
    setRole(localStorage.getItem('orion_role') || 'Unknown Role');
    const savedTheme = localStorage.getItem('orion_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      useOrionStore.setState({ theme: savedTheme });
    }

    getMe(t).then(data => {
      setProfileData(data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [router]);

  const handleLogout = () => {
    ['orion_token', 'orion_role', 'orion_is_admin', 'orion_username'].forEach(k => localStorage.removeItem(k));
    router.push('/login');
  };

  const handleTabChange = (newTab: string) => {
    if (newTab === activeTab) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveTab(newTab);
      setIsTransitioning(false);
    }, 150); // Small delay for fade out
  };

  if (!token) return null;

  const tabs = [
    { id: 'profile', label: 'Identity & Access', icon: <User size={16} /> },
    { id: 'security', label: 'Security & Sessions', icon: <Shield size={16} /> },
    { id: 'appearance', label: 'Interface Preferences', icon: <Palette size={16} /> },
    { id: 'notifications', label: 'Alert Configuration', icon: <Bell size={16} /> },
  ];
  if (isAdmin) {
    tabs.push({ id: 'admin', label: 'Command Center Controls', icon: <Activity size={16} /> });
  }

  return (
    <div style={styles.root}>
      {/* Dynamic Background Elements */}
      <div style={styles.bgGlow1} />
      <div style={styles.bgGlow2} />

      <div style={styles.container}>
        {/* Header Navigation */}
        <header style={styles.header}>
          <button style={styles.backBtn} onClick={() => router.push('/dashboard')}>
            <ChevronRight size={16} style={{ transform: 'rotate(180deg)' }}/> 
            <span style={{ fontWeight: 600 }}>{t('settings.back') || 'Return to Mission Control'}</span>
          </button>
          
          <button style={styles.logoutBtn} onClick={handleLogout}>
             <LogOut size={14} /> Sign Out
          </button>
        </header>

        {/* Hero Section */}
        <div style={styles.heroSection}>
          <div style={styles.heroGlass}>
            <div style={styles.avatarContainer}>
              <div style={styles.avatarRing} />
              <div style={styles.avatarCore}>
                {username.charAt(0).toUpperCase()}
              </div>
            </div>
            
            <div style={styles.heroInfo}>
              <h1 style={styles.heroName}>{username}</h1>
              <div style={styles.badgesWrapper}>
                <div style={styles.roleBadge}>
                   <Shield size={12} /> {role.replace(/_/g, ' ').toUpperCase()}
                </div>
                {isAdmin && (
                  <div style={styles.adminBadge}>
                     <Key size={12} /> SYSTEM ADMIN
                  </div>
                )}
                <div style={styles.statusBadge}>
                   <div style={styles.statusDot} />
                   ONLINE
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div style={styles.mainContent}>
          {/* Sidebar Nav */}
          <nav style={styles.sidebar}>
            <div style={styles.sidebarInner}>
              <div style={styles.sidebarLabel}>PROFILE CONFIGURATION</div>
              {tabs.map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button 
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className="sidebar-tab"
                    style={{
                      ...styles.tabBtn,
                      ...(isActive ? styles.tabBtnActive : {})
                    }}
                  >
                    <div style={{...styles.tabIconWrapper, color: isActive ? '#38bdf8' : 'var(--orion-text-muted)'}}>
                      {tab.icon}
                    </div>
                    {tab.label}
                    {isActive && <div style={styles.activeIndicator} />}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Content Area */}
          <main style={{...styles.contentArea, opacity: isTransitioning ? 0 : 1, transform: isTransitioning ? 'translateY(10px)' : 'translateY(0)'}}>
            {loading ? (
               <div style={styles.loadingState}>
                 <div className="spinner" />
                 <span>Synchronizing Profile Data...</span>
               </div>
            ) : (
              <>
                {activeTab === 'profile' && (
                  <div className="fade-in-up">
                    <div style={styles.sectionHeader}>
                      <h2 style={styles.sectionTitle}>Identity Verification</h2>
                      <p style={styles.sectionDesc}>Core details associated with your enterprise Single Sign-On (SSO) credential.</p>
                    </div>
                    <div style={styles.glassCard}>
                       <div style={styles.profileRow}>
                         <div style={styles.profileLabel}>Network Username</div>
                         <div style={styles.profileValue}>{username}</div>
                       </div>
                       <div style={styles.profileRow}>
                         <div style={styles.profileLabel}>Assigned Designation</div>
                         <div style={styles.profileValue}>{role.replace(/_/g, ' ').toUpperCase()}</div>
                       </div>
                       <div style={{...styles.profileRow, borderBottom: 'none'}}>
                         <div style={styles.profileLabel}>Clearance Level</div>
                         <div style={styles.profileValue}>{isAdmin ? 'Level 5 (Administrator)' : 'Level 2 (Standard)'}</div>
                       </div>
                    </div>

                    <div style={{...styles.sectionHeader, marginTop: '48px'}}>
                      <h2 style={styles.sectionTitle}>AI System Access Matrix</h2>
                      <p style={styles.sectionDesc}>
                        Your role defines the data modalities, analytical tools, and interaction protocols the AI agents use when assisting you.
                      </p>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                      <div style={styles.glassCardNested}>
                          <h4 style={styles.accessHeading}><Key size={16} color="#38bdf8"/> Data Modalities</h4>
                          <div style={styles.chipContainer}>
                            {profileData?.agent_config?.accessible_data?.map((d: string) => (
                               <span key={d} style={{...styles.premiumChip, ...styles.blueChip}}>
                                 {d} <CheckCircle2 size={12} style={{marginLeft: 4, opacity: 0.5}}/>
                               </span>
                            )) || <span style={styles.noData}>No data modalities assigned</span>}
                          </div>
                      </div>

                      <div style={styles.glassCardNested}>
                          <h4 style={styles.accessHeading}><Activity size={16} color="#a855f7"/> Agent Tooling</h4>
                          <div style={styles.chipContainer}>
                            {profileData?.agent_config?.available_tools?.map((t: string) => (
                               <span key={t} style={{...styles.premiumChip, ...styles.purpleChip}}>
                                 {t}
                               </span>
                            )) || <span style={styles.noData}>No tools authorized</span>}
                          </div>
                      </div>
                      
                      <div style={styles.glassCardNested}>
                          <h4 style={styles.accessHeading}><Shield size={16} color="#22c55e"/> Interface Protocols</h4>
                          <div style={styles.chipContainer}>
                            {profileData?.agent_config?.interaction_modes?.map((m: string) => (
                               <span key={m} style={{...styles.premiumChip, ...styles.greenChip}}>
                                 {m}
                               </span>
                            )) || <span style={styles.noData}>No interfaces configured</span>}
                          </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="fade-in-up">
                    <div style={styles.sectionHeader}>
                      <h2 style={styles.sectionTitle}>Security Posture</h2>
                      <p style={styles.sectionDesc}>Manage active sessions and cryptographic protocols.</p>
                    </div>
                    <div style={styles.glassCard}>
                       <h3 style={styles.cardTitle}>Identity Provider (IdP) Link</h3>
                       <p style={{ color: 'var(--orion-text-muted)', fontSize: '14px', margin: 0, lineHeight: 1.6 }}>
                         Your authentication is managed by the central corporate Active Directory. Direct password modifications are restricted on this terminal.
                       </p>
                    </div>
                    
                    <div style={styles.glassCard}>
                       <h3 style={styles.cardTitle}>Active Connection Nodes</h3>
                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, background: 'var(--orion-bg-input)', padding: '16px', borderRadius: '8px', border: '1px solid var(--orion-border-light)' }}>
                          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                             <div style={{ width: '40px', height: '40px', background: 'rgba(34,197,94,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                               <Shield size={20} color="#22c55e" />
                             </div>
                             <div>
                               <div style={{ color: 'var(--orion-text-primary)', fontWeight: 600, fontSize: '15px' }}>Terminal Session 0x1A4</div>
                               <div style={{ color: 'var(--orion-text-muted)', fontSize: '13px', marginTop: 4 }}>Origin: 127.0.0.1 • Protocol: HTTPS/WSS</div>
                             </div>
                          </div>
                          <div style={styles.activeBadge}>
                             <div style={styles.statusDot} /> ACTIVE NOW
                          </div>
                       </div>
                    </div>
                  </div>
                )}

                {activeTab === 'appearance' && (
                  <div className="fade-in-up">
                    <div style={styles.sectionHeader}>
                      <h2 style={styles.sectionTitle}>{t('settings.appearance') || 'Interface Visuals'}</h2>
                      <p style={styles.sectionDesc}>Customize the Command Center optical feedback.</p>
                    </div>
                    <div style={styles.glassCard}>
                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--orion-text-primary)'}}>{t('settings.theme') || 'Color Theme'}</div>
                            <div style={{ fontSize: '13px', color: 'var(--orion-text-muted)', marginTop: '4px'}}>Switch between Dark and Light chromatic modes.</div>
                          </div>
                          <button style={styles.themeToggleBtn} onClick={toggleTheme}>
                             {theme === 'dark' ? 
                               <><Sun size={16} /> Light Mode</> : 
                               <><Moon size={16} /> Dark Mode</>
                             }
                          </button>
                       </div>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="fade-in-up">
                    <div style={styles.sectionHeader}>
                      <h2 style={styles.sectionTitle}>Telemetry & Alerts</h2>
                      <p style={styles.sectionDesc}>Configure which operational events trigger immediate notifications.</p>
                    </div>
                    <div style={styles.glassCard}>
                       <p style={{ color: 'var(--orion-text-muted)', fontSize: '14px', margin: 0 }}>
                         You are currently receiving priority overrides for critical safety alerts based on your Role profile.
                       </p>
                    </div>
                  </div>
                )}

                {activeTab === 'admin' && isAdmin && (
                  <div className="fade-in-up">
                    <div style={styles.sectionHeader}>
                      <h2 style={styles.sectionTitle}>System Overrides</h2>
                      <p style={styles.sectionDesc}>Advanced configuration parameters for the AI Orchestrator.</p>
                    </div>
                    <div style={styles.glassCard}>
                       <AdminModelOverride value={modelOverride} onChange={setModelOverride} />
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
      
      {/* Global styles for animations & hovers */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulseRing {
          0% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(56, 189, 248, 0); }
          100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
        }
        .fade-in-up {
          animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .sidebar-tab:hover {
          background: var(--glass-bg-hover) !important;
        }
        .spinner {
          width: 24px; height: 24px;
          border: 3px solid rgba(56,189,248,0.2);
          border-top-color: #38bdf8;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
      `}} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { 
    position: 'relative',
    display: 'flex', flexDirection: 'column', minHeight: '100vh', 
    background: 'var(--orion-bg-body)',
    color: 'var(--orion-text-primary)',
    fontFamily: '"Inter", "Roboto", sans-serif',
    overflowX: 'hidden'
  },
  bgGlow1: {
    position: 'absolute', top: '-10%', left: '-10%', width: '50vw', height: '50vw',
    background: 'radial-gradient(circle, rgba(56,189,248,0.06) 0%, rgba(56,189,248,0) 70%)',
    borderRadius: '50%',
    zIndex: 0, pointerEvents: 'none'
  },
  bgGlow2: {
    position: 'absolute', bottom: '-20%', right: '-10%', width: '60vw', height: '60vw',
    background: 'radial-gradient(circle, rgba(168,85,247,0.04) 0%, rgba(168,85,247,0) 70%)',
    borderRadius: '50%',
    zIndex: 0, pointerEvents: 'none'
  },
  container: {
    position: 'relative', zIndex: 1,
    maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '0 32px 64px 32px',
    display: 'flex', flexDirection: 'column'
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '32px 0', borderBottom: '1px solid rgba(255,255,255,0.05)'
  },
  backBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    background: 'transparent', border: 'none', color: 'var(--orion-text-secondary)',
    fontSize: '14px', cursor: 'pointer', padding: '8px 16px', borderRadius: '8px',
    transition: 'color 0.2s', margin: '-8px -16px'
  },
  logoutBtn: {
    background: 'rgba(239, 68, 68, 0.08)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.2)',
    padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s',
    backdropFilter: 'blur(8px)'
  },
  heroSection: {
    marginTop: '40px', marginBottom: '48px',
  },
  heroGlass: {
    display: 'flex', alignItems: 'center', gap: '32px',
    background: 'var(--glass-bg)',
    backdropFilter: 'var(--glass-blur, blur(20px))',
    border: '1px solid var(--glass-border)',
    borderRadius: '24px',
    padding: '40px',
    boxShadow: 'var(--glass-shadow)'
  },
  avatarContainer: {
    position: 'relative',
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  },
  avatarRing: {
    position: 'absolute', width: '110px', height: '110px',
    borderRadius: '50%', border: '2px solid rgba(56, 189, 248, 0.3)',
    animation: 'pulseRing 3s infinite cubic-bezier(0.215, 0.61, 0.355, 1)'
  },
  avatarCore: {
    width: '90px', height: '90px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #0ea5e9, #8b5cf6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontSize: '40px', fontWeight: 800,
    boxShadow: 'inset 0 0 20px rgba(0,0,0,0.2), 0 10px 20px -5px rgba(0,0,0,0.4)',
    textShadow: '0 2px 4px rgba(0,0,0,0.3)'
  },
  heroInfo: {
    display: 'flex', flexDirection: 'column', gap: '12px'
  },
  heroName: { margin: 0, fontSize: '36px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--orion-text-primary)' },
  badgesWrapper: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' },
  roleBadge: {
    display: 'flex', alignItems: 'center', gap: '6px',
    background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8',
    padding: '6px 14px', borderRadius: '16px', fontSize: '12px', fontWeight: 700, 
    border: '1px solid rgba(56, 189, 248, 0.3)'
  },
  adminBadge: {
    display: 'flex', alignItems: 'center', gap: '6px',
    background: 'linear-gradient(90deg, rgba(234, 179, 8, 0.2), rgba(234, 179, 8, 0.05))',
    color: '#facc15', border: '1px solid rgba(234, 179, 8, 0.3)',
    padding: '6px 14px', borderRadius: '16px', fontSize: '12px', fontWeight: 700
  },
  statusBadge: {
    display: 'flex', alignItems: 'center', gap: '6px',
    color: 'var(--orion-text-muted)', fontSize: '12px', fontWeight: 600,
    padding: '6px 10px'
  },
  statusDot: { width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 10px #22c55e' },
  mainContent: {
    display: 'flex', gap: '48px', alignItems: 'flex-start'
  },
  sidebar: {
    width: '260px', flexShrink: 0,
    position: 'sticky', top: '40px'
  },
  sidebarInner: {
    display: 'flex', flexDirection: 'column', gap: '4px'
  },
  sidebarLabel: {
    fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em',
    color: 'var(--orion-text-muted)', marginBottom: '16px', paddingLeft: '12px'
  },
  tabBtn: { 
    position: 'relative',
    display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '12px',
    background: 'transparent', border: '1px solid transparent', color: 'var(--orion-text-secondary)', 
    fontSize: '14px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)', 
    textAlign: 'left'
  },
  tabBtnActive: { 
    background: 'var(--glass-bg-hover)', 
    border: '1px solid var(--glass-border-top)',
    color: 'var(--orion-text-primary)',
    boxShadow: 'var(--orion-shadow-sm)'
  },
  tabIconWrapper: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: '24px', height: '24px', transition: 'color 0.2s'
  },
  activeIndicator: {
    position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
    width: '3px', height: '20px', background: '#38bdf8', borderRadius: '0 4px 4px 0',
    boxShadow: '0 0 10px rgba(56,189,248,0.5)'
  },
  contentArea: { 
    flex: 1, minWidth: 0, transition: 'opacity 0.15s ease-out, transform 0.15s ease-out'
  },
  loadingState: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px',
    height: '300px', color: 'var(--orion-text-muted)', fontSize: '15px', fontWeight: 500
  },
  sectionHeader: { marginBottom: '24px' },
  sectionTitle: { margin: '0 0 8px 0', fontSize: '22px', fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--orion-text-primary)' },
  sectionDesc: { margin: 0, fontSize: '14px', color: 'var(--orion-text-muted)', lineHeight: 1.6 },
  glassCard: { 
    background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur, blur(12px))',
    border: '1px solid var(--glass-border)', borderRadius: '16px',
    padding: '32px', boxShadow: 'var(--glass-shadow)',
    marginBottom: '24px'
  },
  glassCardNested: {
    background: 'var(--orion-bg-card)',
    border: '1px solid var(--orion-border-light)', borderRadius: '12px',
    padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px'
  },
  profileRow: { 
    display: 'flex', flexDirection: 'column', gap: '6px', 
    padding: '20px 0', borderBottom: '1px solid var(--orion-border)' 
  },
  profileLabel: { color: 'var(--orion-text-muted)', fontSize: '13px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' },
  profileValue: { color: 'var(--orion-text-primary)', fontWeight: 600, fontSize: '16px' },
  cardTitle: { margin: '0 0 12px 0', fontSize: '17px', fontWeight: 600, color: 'var(--orion-text-primary)' },
  accessHeading: { margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--orion-text-primary)' },
  chipContainer: { display: 'flex', flexWrap: 'wrap', gap: '10px' },
  premiumChip: {
    display: 'inline-flex', alignItems: 'center',
    padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
    backdropFilter: 'blur(4px)'
  },
  blueChip: { background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.2)' },
  purpleChip: { background: 'rgba(168, 85, 247, 0.1)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.2)' },
  greenChip: { background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80', border: '1px solid rgba(34, 197, 94, 0.2)' },
  noData: { color: 'var(--orion-text-muted)', fontSize: '13px', fontStyle: 'italic' },
  activeBadge: { 
    display: 'flex', alignItems: 'center', gap: '6px',
    background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80', 
    padding: '6px 12px', borderRadius: '16px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em' 
  },
  themeToggleBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    background: 'var(--orion-bg-input)', color: 'var(--orion-text-primary)', border: '1px solid var(--orion-border)',
    padding: '10px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 600,
    cursor: 'pointer', transition: 'all 0.2s',
  }
};
