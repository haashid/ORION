'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getWells } from '../../lib/api';
import DashboardNav from '../components/DashboardNav';

export default function ViewerIndexPage() {
  const router = useRouter();
  const [wells, setWells] = useState<{ id: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Authentication and role data
  const [role, setRole] = useState('production_engineer');
  const [username, setUsername] = useState('demo');
  const [isAdmin, setIsAdmin] = useState(false);
  
  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    const r = localStorage.getItem('orion_role');
    const u = localStorage.getItem('orion_username');
    const a = localStorage.getItem('orion_is_admin') === 'true';
    if (r) setRole(r);
    if (u) setUsername(u);
    setIsAdmin(a);

    // Fetch available wells
    getWells(t)
      .then((data) => {
        if (data) {
          const mappedWells = data.map((w: any) => ({ id: w.well_id }));
          setWells(mappedWells);
        }
      })
      .catch((err) => console.error("Failed to fetch wells:", err))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--orion-bg-main)' }}>
      <DashboardNav 
        isAdmin={isAdmin}
        onLogout={() => { localStorage.clear(); router.replace('/login'); }}
        activeSection="3D Asset Viewer"
      />
      
      <div style={{ flex: 1, padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: 'var(--orion-bg-panel)', padding: '40px', borderRadius: '16px', border: '1px solid var(--orion-border)', textAlign: 'center', maxWidth: '500px' }}>
          <h2 style={{ color: 'var(--orion-text-primary)', marginBottom: '16px' }}>Select 3D Asset</h2>
          <p style={{ color: 'var(--orion-text-secondary)', marginBottom: '32px' }}>
            Choose an asset from the list below to view its 3D digital twin and spatial telemetry.
          </p>
          
          {loading ? (
            <div style={{ color: 'var(--orion-text-muted)' }}>Loading assets...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {wells.map(well => (
                <button 
                  key={well.id}
                  onClick={() => router.push(`/viewer/${encodeURIComponent(well.id)}`)}
                  style={{
                    background: 'var(--orion-bg-input)',
                    border: '1px solid var(--orion-border)',
                    padding: '16px',
                    borderRadius: '8px',
                    color: 'var(--orion-text-primary)',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--orion-indigo)'}
                  onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--orion-border)'}
                >
                  {well.id}
                  <span style={{ color: 'var(--orion-indigo)' }}>→</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
