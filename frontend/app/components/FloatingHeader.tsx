'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Bell, Globe, Sun, Moon, User, ChevronDown } from 'lucide-react';
import { useOrionStore } from '../../lib/store';

interface FloatingHeaderProps {
  role: string;
}

export default function FloatingHeader({ role }: FloatingHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const { theme, lang, toggleTheme, toggleLang } = useOrionStore();
  const router = useRouter();

  useEffect(() => {
    const savedTheme = localStorage.getItem('orion_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      useOrionStore.setState({ theme: savedTheme });
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div style={{
      position: 'sticky',
      top: scrolled ? 8 : 12,
      zIndex: 50,
      margin: '0 16px',
      padding: scrolled ? '8px 16px' : '12px 20px',
      transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      background: 'var(--glass-bg)',
      backdropFilter: 'var(--glass-blur)',
      WebkitBackdropFilter: 'var(--glass-blur)',
      border: '1px solid var(--glass-border)',
      borderTopColor: 'var(--glass-border-top)',
      borderRadius: '16px',
      boxShadow: scrolled ? '0 8px 32px rgba(5,31,32,0.35)' : '0 4px 16px rgba(5,31,32,0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      
      {/* Left: Brand & Role */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: 'var(--orion-indigo)', fontSize: scrolled ? 20 : 24, transition: 'all 0.3s' }}>⬡</span>
          <span style={{ fontWeight: 800, fontSize: scrolled ? 16 : 18, color: 'var(--orion-text-primary)', letterSpacing: '0.1em', transition: 'all 0.3s' }}>ORION</span>
        </div>
        
        <div style={{ width: 1, height: 24, background: 'var(--orion-border)' }} />
        
        <button style={{ 
          display: 'flex', alignItems: 'center', gap: 6, 
          background: 'transparent', border: 'none', cursor: 'pointer',
          color: 'var(--orion-text-secondary)', fontSize: 13, fontWeight: 500
        }}>
          {role.replace(/_engineer|_geologist|_officer|_manager/, '').toUpperCase()}
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Center: Search */}
      <div style={{
        flex: 1, maxWidth: 400, position: 'relative',
        display: 'flex', alignItems: 'center',
        margin: '0 24px'
      }}>
        <Search size={16} style={{ position: 'absolute', left: 12, color: 'var(--orion-text-muted)' }} />
        <input 
          type="text" 
          placeholder={lang === 'ar' ? 'ابحث في ORION (Cmd+K)...' : 'Search ORION (Cmd+K)...'}
          style={{
            width: '100%',
            background: 'var(--orion-bg-input)',
            border: '1px solid var(--orion-border)',
            borderRadius: '20px',
            padding: '6px 12px 6px 36px',
            color: 'var(--orion-text-primary)',
            fontSize: 13,
            outline: 'none',
            transition: 'all 0.2s'
          }}
        />
        <div style={{
          position: 'absolute', right: 12,
          background: 'var(--orion-border)',
          padding: '2px 6px', borderRadius: 4,
          fontSize: 10, color: 'var(--orion-text-muted)',
          fontWeight: 600
        }}>⌘K</div>
      </div>

      {/* Right: Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        
        <button style={controlBtnStyle}>
          <Bell size={18} />
          <div style={{ position: 'absolute', top: 2, right: 2, width: 8, height: 8, background: 'var(--orion-red)', borderRadius: '50%', border: '2px solid var(--glass-bg)' }} />
        </button>

        <button onClick={toggleLang} style={{...controlBtnStyle, width: 44, fontSize: 12, fontWeight: 700, color: 'var(--orion-text-primary)'}}>
          {lang === 'ar' ? 'عربي' : 'EN'}
        </button>

        <button onClick={toggleTheme} style={controlBtnStyle}>
          {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div style={{ width: 1, height: 24, background: 'var(--orion-border)', margin: '0 4px' }} />

        <button 
          onClick={() => router.push('/settings')}
          style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--orion-slate-400), var(--orion-indigo))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#051F20', border: 'none', cursor: 'pointer'
          }}
        >
          <User size={16} />
        </button>

      </div>
    </div>
  );
}

const controlBtnStyle: React.CSSProperties = {
  width: 36, height: 36,
  borderRadius: '50%',
  border: '1px solid var(--orion-border-light)',
  background: 'var(--orion-bg-input)',
  color: 'var(--orion-text-secondary)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer',
  position: 'relative',
  transition: 'all 0.2s'
};
