'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';
import {
  Monitor, Shield, FlaskConical, Globe, Archive, Box, Lock, LogOut, Hexagon, Cpu, Grid, Bot
} from 'lucide-react';

interface DashboardNavProps {
  isAdmin: boolean;
  onLogout: () => void;
  activeSection?: string;
}

const NAV_LINKS = [
  { href: '/home',                labelKey: 'nav.app_hub',       Icon: Grid },
  { href: '/dashboard/copilot',   labelKey: 'nav.my_copilot',    Icon: Bot },
  { href: '/dashboard/reservoir', labelKey: 'nav.command_center', Icon: Monitor },
  { href: '/dashboard/hse',       labelKey: 'nav.hse_monitor',   Icon: Shield },
  { href: '/investigate',         labelKey: 'nav.investigate',   Icon: FlaskConical },
  { href: '/mission-control',     labelKey: 'nav.mission_control', Icon: Globe },
  { href: '/vault',               labelKey: 'nav.knowledge_vault', Icon: Archive },
  { href: '/brain',               labelKey: 'nav.enterprise_brain', Icon: Cpu },
] as const;

const TOOL_LINKS = [
  { href: '/viewer', labelKey: 'nav.3d_asset_viewer', Icon: Box },
] as const;

export default function DashboardNav({ isAdmin, onLogout }: DashboardNavProps) {
  const router = useRouter();
  const { lang } = useOrionStore();
  const t = useTranslation(lang);
  const [isHovered, setIsHovered] = useState(false);
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';

  const accent = '#8EB69B';
  const width = isHovered ? 240 : 64;

  return (
    <nav
      className="orion-sidebar"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        width, minWidth: width,
        background: 'var(--orion-bg-nav)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRight: lang === 'ar' ? 'none' : '1px solid var(--orion-border)',
        borderLeft: lang === 'ar' ? '1px solid var(--orion-border)' : 'none',
        display: 'flex', flexDirection: 'column',
        padding: '24px 12px', gap: 16,
        overflowY: 'auto', overflowX: 'hidden', flexShrink: 0,
        height: '100vh', position: 'sticky', top: 0,
        transition: 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        zIndex: 100
      }}
      id="dashboard-nav"
    >
      {/* Brand Icon */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '4px 6px', marginBottom: 12 }}>
        <Hexagon size={22} strokeWidth={2} style={{ color: 'var(--orion-indigo)', fill: 'var(--orion-indigo)', fillOpacity: 0.15, flexShrink: 0 }} />
        <div style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s', whiteSpace: 'nowrap' }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--orion-text-primary)', letterSpacing: '0.12em' }}>ORION</div>
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--orion-border)', margin: '0 4px' }} />

      {/* Main Nav */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV_LINKS.map(({ href, labelKey, Icon }) => {
          const isActive = currentPath === href || currentPath.startsWith(href + '/');
          return (
            <a
              key={href}
              href={href}
              title={t(labelKey as any)}
              style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '10px 12px', borderRadius: 10, textDecoration: 'none',
                background: isActive ? `rgba(142, 182, 155, 0.15)` : 'transparent',
                color: isActive ? accent : 'var(--orion-text-secondary)',
                fontWeight: isActive ? 600 : 500, fontSize: 14,
                transition: 'all 0.2s', 
                border: '1px solid transparent',
                borderColor: isActive ? `rgba(142, 182, 155, 0.25)` : 'transparent',
                boxShadow: isActive ? 'inset 2px 0 0 var(--orion-indigo)' : 'none'
              }}
            >
              <Icon size={18} strokeWidth={isActive ? 2 : 1.5} style={{ flexShrink: 0 }} />
              <span style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s', whiteSpace: 'nowrap' }}>
                {t(labelKey as any)}
              </span>
            </a>
          );
        })}
      </div>

      <div style={{ height: 1, background: 'var(--orion-border)', margin: '4px' }} />

      {/* Tools */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {TOOL_LINKS.map(({ href, labelKey, Icon }) => (
          <a key={href} href={href} title={t(labelKey as any)} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 12px', borderRadius: 10, textDecoration: 'none', color: 'var(--orion-text-secondary)', fontWeight: 500, fontSize: 14, transition: 'all 0.2s', border: '1px solid transparent' }}>
            <Icon size={18} strokeWidth={1.5} style={{ flexShrink: 0 }} />
            <span style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s', whiteSpace: 'nowrap' }}>
              {t(labelKey as any)}
            </span>
          </a>
        ))}
        {isAdmin && (
          <a href="/admin" title={t('nav.admin_panel')} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 12px', borderRadius: 10, textDecoration: 'none', color: '#e4572e', background: 'rgba(228,87,46,0.1)', fontWeight: 500, fontSize: 14, transition: 'all 0.2s', border: '1px solid transparent' }}>
            <Lock size={18} strokeWidth={1.5} style={{ flexShrink: 0 }} />
            <span style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s', whiteSpace: 'nowrap' }}>
              {t('nav.admin_panel')}
            </span>
          </a>
        )}
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ height: 1, background: 'var(--orion-border)', margin: '4px' }} />

      {/* Logout */}
      <button
        id="logout-btn"
        title={t('dashboard.logout')}
        style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid transparent', background: 'transparent', color: 'var(--orion-text-muted)', fontSize: 14, fontWeight: 600, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
        onClick={onLogout}
        onMouseOver={e => e.currentTarget.style.background = 'rgba(218,241,222,0.05)'}
        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
      >
        <LogOut size={18} strokeWidth={1.5} style={{ flexShrink: 0 }} />
        <span style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s', whiteSpace: 'nowrap' }}>
          {t('dashboard.logout')}
        </span>
      </button>
    </nav>
  );
}
