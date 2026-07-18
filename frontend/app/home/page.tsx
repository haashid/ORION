'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth';
import DashboardNav from '../components/DashboardNav';
import { Monitor, Shield, FlaskConical, Globe, Archive, Box, Cpu, Mic, Bot, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

const APPS = [
  {
    id: 'my-copilot',
    title: 'My Copilot',
    desc: 'Personalized AI assistant scoped to your role',
    icon: Bot,
    href: '/dashboard/copilot',
    color: '#8EB69B',
    bgLight: 'rgba(142, 182, 155, 0.1)',
  },
  {
    id: 'command-center',
    title: 'Command Center',
    desc: 'Real-time telemetry and domain-specific dashboards',
    icon: Monitor,
    href: '/dashboard', // Will redirect to role-specific dashboard
    color: '#8EB69B',
    bgLight: 'rgba(142, 182, 155, 0.1)',
  },
  {
    id: 'hse-monitor',
    title: 'HSE Monitor',
    desc: 'Health, Safety, and Environment monitoring and compliance',
    icon: Shield,
    href: '/dashboard/hse',
    color: '#8B5CF6',
    bgLight: 'rgba(139, 92, 246, 0.1)',
  },
  {
    id: 'brain',
    title: 'Enterprise Brain',
    desc: 'Omniscient knowledge access & physics-gated chat',
    icon: Cpu,
    href: '/brain',
    color: '#10B981',
    bgLight: 'rgba(16, 185, 129, 0.1)',
  },
  {
    id: 'vault',
    title: 'Knowledge Vault',
    desc: 'Document repository with semantic search and extraction',
    icon: Archive,
    href: '/vault',
    color: '#3B82F6',
    bgLight: 'rgba(59, 130, 246, 0.1)',
  },
  {
    id: 'investigate',
    title: 'Investigate',
    desc: 'Multi-agent collaborative investigation and reasoning',
    icon: FlaskConical,
    href: '/investigate',
    color: '#F59E0B',
    bgLight: 'rgba(245, 158, 11, 0.1)',
  },
  {
    id: 'mission-control',
    title: 'Mission Control',
    desc: 'Geospatial asset overview and well mapping',
    icon: Globe,
    href: '/mission-control',
    color: '#8B5CF6',
    bgLight: 'rgba(139, 92, 246, 0.1)',
  },
  {
    id: 'viewer',
    title: 'Asset Viewer',
    desc: '3D visualization of well trajectories and facilities',
    icon: Box,
    href: '/viewer',
    color: '#EC4899',
    bgLight: 'rgba(236, 72, 153, 0.1)',
  },
  {
    id: 'voice',
    title: 'Voice Copilot',
    desc: 'Hands-free conversational engineering intelligence',
    icon: Mic,
    href: '/voice',
    color: '#06B6D4',
    bgLight: 'rgba(6, 182, 212, 0.1)',
  }
];

export default function HomePage() {
  const { auth, logout, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--orion-bg)', color: 'var(--orion-text-secondary)' }}>Loading...</div>;
  }

  if (!auth.isAuthenticated) {
    if (typeof window !== 'undefined') router.replace('/login');
    return null;
  }

  const visibleApps = [...APPS];
  if (auth.isAdmin) {
    visibleApps.push({
      id: 'admin',
      title: 'Admin Panel',
      desc: 'System administration and role management',
      icon: Lock,
      href: '/admin',
      color: '#ef4444',
      bgLight: 'rgba(239, 68, 68, 0.1)',
    });
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: 'var(--orion-bg)', overflow: 'hidden' }}>
      <DashboardNav isAdmin={auth.isAdmin} onLogout={logout} />

      <main style={{ flex: 1, padding: '48px', overflowY: 'auto' }} className="orion-hero-bg">
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          <header style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <div style={{ width: 40, height: 40, borderRadius: '10px', background: 'var(--orion-indigo-dim)', border: '1px solid var(--orion-indigo-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 20 }}>🌌</span>
                </div>
                <div>
                  <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--orion-text-primary)', margin: 0, letterSpacing: '0.02em' }}>ORION App Hub</h1>
                  <p style={{ margin: 0, color: 'var(--orion-text-secondary)', fontSize: 14 }}>Welcome back, {auth.username || 'Engineer'}</p>
                </div>
              </div>
            </motion.div>
          </header>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '24px',
          }}>
            {visibleApps.map((app, idx) => (
              <motion.a
                key={app.id}
                href={app.href}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                style={{
                  textDecoration: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  background: 'var(--glass-bg)',
                  backdropFilter: 'var(--glass-blur)',
                  WebkitBackdropFilter: 'var(--glass-blur)',
                  border: '1px solid var(--glass-border)',
                  borderTopColor: 'var(--glass-border-top)',
                  borderRadius: 20,
                  padding: 24,
                  gap: 16,
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: 'var(--glass-shadow)',
                }}
                className="app-card"
              >
                <div style={{
                  width: 56, height: 56,
                  borderRadius: 14,
                  background: app.bgLight,
                  border: `1px solid ${app.color}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: app.color,
                  marginBottom: 8
                }}>
                  <app.icon size={28} strokeWidth={1.5} />
                </div>

                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--orion-text-primary)', margin: '0 0 6px 0' }}>{app.title}</h3>
                  <p style={{ fontSize: 13, color: 'var(--orion-text-secondary)', margin: 0, lineHeight: 1.5 }}>{app.desc}</p>
                </div>
              </motion.a>
            ))}
          </div>

        </div>

        {/* Global style for app card hover effects */}
        <style dangerouslySetInnerHTML={{__html: `
          .app-card {
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
          }
          .app-card:hover {
            transform: translateY(-4px) scale(1.02) !important;
            box-shadow: 0 20px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.15) !important;
            border-color: rgba(255,255,255,0.2) !important;
            background: rgba(255,255,255,0.06) !important;
          }
        `}} />
      </main>
    </div>
  );
}
