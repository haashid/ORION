'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import DashboardNav from '../components/DashboardNav';
import FloatingHeader from '../components/FloatingHeader';
import PageTransition from '../components/PageTransition';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [token, setToken] = useState('');
  const [role, setRole] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
    setRole(localStorage.getItem('orion_role') || 'reservoir_engineer');
    setIsAdmin(localStorage.getItem('orion_is_admin') === 'true');
  }, [router]);

  const handleLogout = () => {
    ['orion_token', 'orion_role', 'orion_is_admin', 'orion_username'].forEach(k => localStorage.removeItem(k));
    router.push('/login');
  };

  if (!token) return null;

  return (
    <div style={styles.root}>
      <DashboardNav
        isAdmin={isAdmin}
        onLogout={handleLogout}
        activeSection={pathname}
      />
      <div style={styles.main}>
        <div style={{ paddingTop: 16 }}>
          <FloatingHeader role={role} />
        </div>
        <div style={styles.content}>
          <PageTransition>
            {children}
          </PageTransition>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { 
    display: 'flex', 
    minHeight: '100vh', 
    background: 'radial-gradient(ellipse at top, var(--orion-slate-700) 0%, var(--orion-midnight) 70%)' 
  },
  main: { 
    flex: 1, 
    display: 'flex', 
    flexDirection: 'column', 
    minWidth: 0, 
    overflowY: 'auto' 
  },
  content: {
    flex: 1,
    padding: '24px'
  }
};
