'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    const role = localStorage.getItem('orion_role');
    if (!role) {
      router.replace('/login');
      return;
    }
    const baseRole = role.replace(/_admin$/, '');
    
    const roleMap: Record<string, string> = {
      reservoir_engineer: 'reservoir',
      production_engineer: 'production',
      exploration_geologist: 'exploration',
      drilling_engineer: 'drilling',
      maintenance_engineer: 'maintenance',
      hse_officer: 'hse',
      asset_manager: 'executive',
    };

    const path = roleMap[baseRole] || 'reservoir';
    // Redirect to home if they hit the root dashboard endpoint, 
    // but typically they will be sent to /home anyway.
    router.replace('/home');
  }, [router]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--orion-text-muted)' }}>
      Loading dashboard...
    </div>
  );
}
